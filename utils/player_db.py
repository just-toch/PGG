"""
player_db.py — хранилище данных игроков в SQLite.

Заменяет листы игроков в Google Sheets. Лист 'games' остаётся в Sheets.

Таблицы:
  players  — имя + состояние поля (JSON) + токены
  records  — история игр каждого игрока
"""

import sqlite3
import json
import threading
from pathlib import Path
from contextvars import ContextVar
from board import Player, GameSquare

DATA_DIR = Path(__file__).parent.parent / 'data'
DB_PATH = DATA_DIR / 'pgg_players.db'

# '2026' — запрос пришёл через /archive_2026 (ставится в main_api.py), None — обычный
archive_year = ContextVar('archive_year', default=None)

# SQLite соединения не thread-safe — используем local storage
_local = threading.local()


def archive_dir(year: str) -> Path:
    return DATA_DIR / f'archive_{year}'


def _conn() -> sqlite3.Connection:
    year = archive_year.get()
    attr = f'conn_{year}' if year else 'conn'
    con = getattr(_local, attr, None)
    if con is None:
        if year:
            # mode=ro: любая попытка записи падает с ошибкой
            path = archive_dir(year) / f'pgg_{year}_players.db'
            con = sqlite3.connect(f'{path.as_uri()}?mode=ro', uri=True, check_same_thread=False)
        else:
            con = sqlite3.connect(DB_PATH, check_same_thread=False)
            con.execute('PRAGMA journal_mode=WAL')
            con.execute('PRAGMA foreign_keys=ON')
        con.row_factory = sqlite3.Row
        setattr(_local, attr, con)
    return con

def init_db():
    """Создать таблицы если их нет. Вызывается при старте приложения."""
    with _conn() as con:
        con.executescript("""
            CREATE TABLE IF NOT EXISTS players (
                name    TEXT PRIMARY KEY,
                tokens  INTEGER NOT NULL DEFAULT 3,
                field   TEXT NOT NULL DEFAULT '{}'
            );

            CREATE TABLE IF NOT EXISTS records (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                player_name TEXT NOT NULL REFERENCES players(name),
                game_name   TEXT NOT NULL DEFAULT '',
                review      TEXT NOT NULL DEFAULT '',
                status      TEXT NOT NULL DEFAULT '',
                appid       INTEGER,
                square_key  TEXT NOT NULL DEFAULT '',
                created_at  TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at  TEXT DEFAULT CURRENT_TIMESTAMP
            );
        """)
        _migrate_records_timestamps(con)


def _migrate_records_timestamps(con: sqlite3.Connection):
    """
    Добавляет created_at/updated_at в БД, созданные до этого изменения.

    SQLite не разрешает ADD COLUMN с NOT NULL DEFAULT CURRENT_TIMESTAMP
    (это не-константное выражение) — поэтому колонка добавляется как
    NULLABLE с дефолтом NULL, а существующим строкам значение проставляется
    отдельным UPDATE. Новые строки получают CURRENT_TIMESTAMP через
    INSERT в add_record (см. ниже).
    """
    cols = {row['name'] for row in con.execute('PRAGMA table_info(records)').fetchall()}
    if 'created_at' not in cols:
        con.execute("ALTER TABLE records ADD COLUMN created_at TEXT")
        con.execute("UPDATE records SET created_at=CURRENT_TIMESTAMP WHERE created_at IS NULL")
    if 'updated_at' not in cols:
        con.execute("ALTER TABLE records ADD COLUMN updated_at TEXT")
        con.execute("UPDATE records SET updated_at=CURRENT_TIMESTAMP WHERE updated_at IS NULL")
    con.commit()


# ──────────────────────────────────────────────
# Игроки
# ──────────────────────────────────────────────

def get_player_names() -> list[str]:
    rows = _conn().execute('SELECT name FROM players ORDER BY name').fetchall()
    return [r['name'] for r in rows]


def player_exists(name: str) -> bool:
    row = _conn().execute('SELECT 1 FROM players WHERE name=?', (name.lower(),)).fetchone()
    return row is not None


def create_player(name: str):
    """Создать запись игрока с пустым полем. Ничего не делает если уже есть."""
    _conn().execute(
        'INSERT OR IGNORE INTO players (name, tokens, field) VALUES (?, 3, ?)',
        (name.lower(), '{}')
    )
    _conn().commit()


# ──────────────────────────────────────────────
# Сохранение / загрузка состояния игры
# ──────────────────────────────────────────────

def save_player(player: Player):
    data = player.save()
    _conn().execute(
        'UPDATE players SET tokens=?, field=? WHERE name=?',
        (player.tokens, json.dumps(data['field'], ensure_ascii=False), player.name.lower())
    )
    _conn().commit()


def load_player(name: str) -> Player | None:
    row = _conn().execute(
        'SELECT name, tokens, field FROM players WHERE name=?',
        (name.lower(),)
    ).fetchone()
    if row is None:
        return None

    field_data = json.loads(row['field'])
    if not field_data:
        return None  # игрок есть, но поле ещё не создавалось

    player = Player(row['name'], [], row['tokens'])
    for row_data in field_data:
        r = []
        for sq in row_data:
            square = GameSquare(sq['column'], sq['row'], sq['name'], sq['description'], difficulty=sq.get('difficulty', 'hard'))
            square.status = sq['status']
            square.mark = sq['mark']
            square.current_game = sq.get('current_game')
            square.close_reason = sq.get('close_reason')
            r.append(square)
        player.field.append(r)
    return player


# ──────────────────────────────────────────────
# Записи (история игр)
# ──────────────────────────────────────────────

def add_record(
    player_name: str,
    game_name: str,
    appid: int | None = None,
    review: str = '',
    status: str = '',
    square_key: str = '',
):
    _conn().execute(
        'INSERT INTO records (player_name, game_name, review, status, appid, square_key, created_at, updated_at) '
        'VALUES (?,?,?,?,?,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)',
        (player_name.lower(), game_name, review, status, appid, square_key)
    )
    _conn().commit()


def finish_record(player_name: str, game_name: str, review: str, status: str):
    """
    Обновить последнюю запись in_progress (status='') для данной игры.
    Если не нашли — добавляем новую строку как fallback.

    updated_at проставляется на момент завершения — это и есть момент
    события для общей ленты активности (а не момент активации клетки).
    """
    row = _conn().execute(
        """SELECT id FROM records
           WHERE player_name=? AND game_name=? AND status=''
           ORDER BY id DESC LIMIT 1""",
        (player_name.lower(), game_name)
    ).fetchone()

    if row:
        _conn().execute(
            'UPDATE records SET review=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?',
            (review, status, row['id'])
        )
    else:
        add_record(player_name, game_name, None, review, status)

    _conn().commit()


def get_records(player_name: str) -> list[dict]:
    rows = _conn().execute(
        'SELECT id, game_name, review, status, appid, square_key, created_at, updated_at '
        'FROM records WHERE player_name=? ORDER BY id',
        (player_name.lower(),)
    ).fetchall()
    return [dict(r) for r in rows]


def get_records_by_square(player_name: str, square_key: str) -> list[dict]:
    rows = _conn().execute(
        'SELECT id, game_name, review, status, appid, square_key, created_at, updated_at '
        'FROM records WHERE player_name=? AND square_key=? ORDER BY id',
        (player_name.lower(), square_key)
    ).fetchall()
    return [dict(r) for r in rows]


# ──────────────────────────────────────────────
# Статистика всех игроков (без N+1 запросов)
# ──────────────────────────────────────────────

def get_all_players_stats() -> list[dict]:
    """
    Вернуть данные всех игроков за минимум запросов к БД.
    """
    players_rows = _conn().execute(
        'SELECT name, tokens, field FROM players ORDER BY name'
    ).fetchall()

    if not players_rows:
        return []

    names = [r['name'] for r in players_rows]
    placeholders = ','.join('?' * len(names))
    records_rows = _conn().execute(
        f'SELECT id, player_name, game_name, review, status, appid, square_key, created_at, updated_at '
        f'FROM records WHERE player_name IN ({placeholders}) ORDER BY id',
        names
    ).fetchall()

    # Группируем записи по игроку
    records_by_player: dict[str, list[dict]] = {n: [] for n in names}
    for rec in records_rows:
        records_by_player[rec['player_name']].append(dict(rec))

    result = []
    for p_row in players_rows:
        name = p_row['name']
        field_data = json.loads(p_row['field'])
        player = None
        if field_data:
            player = Player(name, [], p_row['tokens'])
            for row_data in field_data:
                r = []
                for sq in row_data:
                    square = GameSquare(sq['column'], sq['row'], sq['name'], sq['description'], difficulty=sq.get('difficulty', 'hard'))
                    square.status = sq['status']
                    square.mark = sq['mark']
                    square.current_game = sq.get('current_game')
                    square.close_reason = sq.get('close_reason')
                    r.append(square)
                player.field.append(r)

        result.append({
            'name': name,
            'records': records_by_player.get(name, []),
            'player': player,
        })
    return result