import json
import random
from random import randrange

from board import GameSquare, Player
from board.square_status import SquareStatus, CloseReason
from utils import player_db


# ──────────────────────────────────────────────────────────────────────────────
# Константы сложности
# ──────────────────────────────────────────────────────────────────────────────

SIZE = 5

EASY   = 'easy'
MEDIUM = 'medium'
HARD   = 'hard'
START  = 'start'


# ──────────────────────────────────────────────────────────────────────────────
# Генерация поля
# ──────────────────────────────────────────────────────────────────────────────

def _all_lines() -> list[list[tuple[int, int]]]:
    """Все 12 линий бинго: 5 строк + 5 столбцов + 2 диагонали."""
    lines: list[list[tuple[int, int]]] = []
    for r in range(SIZE):
        lines.append([(r, c) for c in range(SIZE)])
    for c in range(SIZE):
        lines.append([(r, c) for r in range(SIZE)])
    lines.append([(i, i) for i in range(SIZE)])
    lines.append([(i, SIZE - 1 - i) for i in range(SIZE)])
    return lines


def _pick(pool: list[int], used: set[int]) -> int | None:
    """Выбрать случайный индекс из pool, которого нет в used."""
    available = [i for i in pool if i not in used]
    if not available:
        return None
    return random.choice(available)


def generate_game_field(game_field: list, google_sheets) -> list:
    """
    Заполнить поле 5×5 клетками согласно новой логике сложности.

    Алгоритм:
      1. Выбрать стартовую клетку (не угол) — берётся из пула 'start'.
      2. Выбрать «лёгкую» линию (не проходит через старт) — клетки E/M.
      3. Выбрать «тяжёлую» линию (не проходит через старт, не та же что лёгкая) — клетки H/M.
      4. Остальные клетки заполнить рандомно (E 20% / M 50% / H 30%).

    Каждый индекс листа 'games' используется не более одного раза.
    """
    # Получаем пулы индексов по сложности
    if hasattr(google_sheets, 'get_indexes_by_difficulty'):
        by_diff = google_sheets.get_indexes_by_difficulty()
    else:
        # Fallback для старого gsheets без колонки difficulty:
        # все клетки считаются hard
        count = google_sheets.get_names_count()
        by_diff = {START: [], EASY: [], MEDIUM: [], HARD: list(range(count))}

    start_pool  = by_diff.get(START,  [])
    easy_pool   = by_diff.get(EASY,   [])
    medium_pool = by_diff.get(MEDIUM, [])
    hard_pool   = by_diff.get(HARD,   [])

    # Общий пул для «остаточного» заполнения (easy + medium + hard без start)
    rest_pool = easy_pool + medium_pool + hard_pool

    # Абсолютный резерв — все индексы (защита от пустых пулов)
    all_pool = start_pool + rest_pool

    # Отслеживаем уже использованные индексы
    used: set[int] = set()

    # ── 1. Позиция стартовой клетки — не угол ──────────────────────────────
    corner_positions = {(0, 0), (0, SIZE-1), (SIZE-1, 0), (SIZE-1, SIZE-1)}
    non_corner = [
        (r, c)
        for r in range(SIZE)
        for c in range(SIZE)
        if (r, c) not in corner_positions
    ]
    start_pos = random.choice(non_corner)
    sr, sc = start_pos

    # Индекс для стартовой клетки
    if start_pool:
        start_idx = random.choice(start_pool)
    elif rest_pool:
        start_idx = random.choice(rest_pool)
    else:
        start_idx = random.choice(all_pool) if all_pool else 0
    used.add(start_idx)

    # ── Инициализируем сетку ───────────────────────────────────────────────
    # grid[r][c] = индекс строки в листе 'games', None = ещё не заполнено
    grid: list[list[int | None]] = [[None] * SIZE for _ in range(SIZE)]
    grid[sr][sc] = start_idx

    # ── 2. Лёгкая линия ────────────────────────────────────────────────────
    all_lines = _all_lines()
    valid_for_easy = [l for l in all_lines if (sr, sc) not in l]
    easy_line = random.choice(valid_for_easy) if valid_for_easy else []

    for r, c in easy_line:
        # Клетки лёгкой линии: 70% easy, 30% medium
        pool = random.choices([easy_pool, medium_pool], weights=[0.7, 0.3])[0]
        idx = _pick(pool, used)
        if idx is None:
            idx = _pick(rest_pool, used)
        if idx is None:
            idx = _pick(all_pool, used)
        if idx is not None:
            grid[r][c] = idx
            used.add(idx)

    # ── 3. Тяжёлая линия ───────────────────────────────────────────────────
    valid_for_hard = [l for l in all_lines if (sr, sc) not in l and l != easy_line]
    hard_line = random.choice(valid_for_hard) if valid_for_hard else []

    for r, c in hard_line:
        if grid[r][c] is not None:
            # Клетка уже заполнена лёгкой линией — повышаем сложность
            current_idx = grid[r][c]
            if current_idx in easy_pool:
                # easy → medium
                idx = _pick(medium_pool, used)
                if idx is None:
                    idx = _pick(rest_pool, used)
                if idx is None:
                    idx = _pick(all_pool, used)
                if idx is not None:
                    used.discard(current_idx)
                    grid[r][c] = idx
                    used.add(idx)
            # medium и hard оставляем как есть (пересечение уже достаточно сложно)
            continue

        # Незаполненная клетка: 70% hard, 30% medium
        pool = random.choices([hard_pool, medium_pool], weights=[0.7, 0.3])[0]
        idx = _pick(pool, used)
        if idx is None:
            idx = _pick(rest_pool, used)
        if idx is None:
            idx = _pick(all_pool, used)
        if idx is not None:
            grid[r][c] = idx
            used.add(idx)

    # ── 4. Остальные клетки ────────────────────────────────────────────────
    for r in range(SIZE):
        for c in range(SIZE):
            if grid[r][c] is not None:
                continue
            # Веса: easy 20% / medium 50% / hard 30%
            pool = random.choices(
                [easy_pool, medium_pool, hard_pool],
                weights=[0.2, 0.5, 0.3]
            )[0]
            idx = _pick(pool, used)
            if idx is None:
                idx = _pick(rest_pool, used)
            if idx is None:
                idx = _pick(all_pool, used)
            if idx is not None:
                grid[r][c] = idx
                used.add(idx)

    # ── Индекс → difficulty (обратный маппинг) ────────────────────────────
    idx_to_diff: dict[int, str] = {}
    for diff, pool in by_diff.items():
        for i in pool:
            idx_to_diff[i] = diff

    # ── Собираем game_field из grid ────────────────────────────────────────
    for r in range(SIZE):
        row = []
        for c in range(SIZE):
            idx = grid[r][c]
            if idx is None:
                idx = 0  # не должно случиться, но защита от None
            diff = idx_to_diff.get(idx, 'hard')
            row.append(GameSquare(c, r, idx, idx, difficulty=diff))
        game_field.append(row)

    return game_field


# ──────────────────────────────────────────────────────────────────────────────
# Соседние клетки
# ──────────────────────────────────────────────────────────────────────────────

def open_squares(square: GameSquare, player: Player):
    coords = square.coordinates()
    r, c = int(coords[0]), int(coords[1])
    for i in range(max(0, r - 1), min(5, r + 2)):
        for j in range(max(0, c - 1), min(5, c + 2)):
            player.field[i][j].change_to_available()


# ──────────────────────────────────────────────────────────────────────────────
# Сохранение / загрузка
# ──────────────────────────────────────────────────────────────────────────────

def save_game(player: Player, _gs=None):
    """Сохранить состояние игрока в SQLite. Параметр _gs оставлен для совместимости."""
    player_db.save_player(player)


def load_game(name: str) -> Player | None:
    return player_db.load_player(name)


# ──────────────────────────────────────────────────────────────────────────────
# Новая игра
# ──────────────────────────────────────────────────────────────────────────────

def new_game(player_name: str, google_sheets) -> Player:
    player = Player(player_name.lower(), [], 0)  # начинаем без токенов
    generate_game_field(player.field, google_sheets)

    # Находим стартовую клетку (та, чей индекс принадлежит пулу 'start')
    start_sq = None
    if hasattr(google_sheets, 'get_indexes_by_difficulty'):
        by_diff = google_sheets.get_indexes_by_difficulty()
        start_indexes = set(by_diff.get('start', []))
        for row in player.field:
            for sq in row:
                try:
                    if int(sq.name) in start_indexes:
                        start_sq = sq
                        break
                except (TypeError, ValueError):
                    pass
            if start_sq:
                break

    # Fallback: центр поля
    if start_sq is None:
        start_sq = player.field[2][2]

    start_sq.start_position()
    # Соседей не открываем сразу — они откроются когда игрок закроет стартовую клетку

    player_db.create_player(player_name)
    save_game(player)
    return player


# ──────────────────────────────────────────────────────────────────────────────
# Ролл игр для клетки
# ──────────────────────────────────────────────────────────────────────────────

def roll_games_for_square(square: GameSquare, google_sheets, limit: int = 16) -> list[dict]:
    from utils.db import get_games_for_roll

    try:
        roll_config_str = google_sheets.get_condition_by_index(int(square.description))
        roll_config = json.loads(roll_config_str) if roll_config_str else {}
    except (ValueError, TypeError, json.JSONDecodeError):
        roll_config = {}

    if not roll_config:
        return []

    result = get_games_for_roll(roll_config, limit=limit)
    return result['rolls'][0]['games'] if result['rolls'] else []


# ──────────────────────────────────────────────────────────────────────────────
# Активная клетка
# ──────────────────────────────────────────────────────────────────────────────

def get_in_progress_square(player: Player):
    for row in player.field:
        for sq in row:
            if sq.status == SquareStatus.IN_PROGRESS:
                return sq
    return None


# ──────────────────────────────────────────────────────────────────────────────
# Активация клетки (opened → in_progress)
# ──────────────────────────────────────────────────────────────────────────────

def activate_square(player: Player, row: int, col: int, game: dict, _gs=None) -> tuple[bool, str]:
    active = get_in_progress_square(player)
    if active and not (active.row == row and active.column == col):
        name = active.current_game.get('name', '?') if active.current_game else '?'
        return False, f'Уже есть активная игра: {name} [{active.row},{active.column}]. Сначала дропни или заверши её.'

    square = player.field[row][col]
    if not square.change_to_in_progress(game):
        return False, f'Нельзя активировать клетку со статусом {square.status}'

    player_db.add_record(
        player_name=player.name,
        game_name=game.get('name', ''),
        appid=game.get('appid'),
        review='',
        status='',
        square_key=f'{row},{col}',
    )
    save_game(player)
    return True, ''


# ──────────────────────────────────────────────────────────────────────────────
# Реролл
# ──────────────────────────────────────────────────────────────────────────────

def reroll_square(player: Player, row: int, col: int, new_game_dict: dict, _gs=None, review: str = '') -> bool:
    square = player.field[row][col]
    if square.status != SquareStatus.IN_PROGRESS:
        return False

    old_game = square.current_game or {}
    player_db.finish_record(player.name, old_game.get('name', ''), review, 'reroll')

    square.change_to_in_progress(new_game_dict)

    player_db.add_record(
        player_name=player.name,
        game_name=new_game_dict.get('name', ''),
        appid=new_game_dict.get('appid'),
        review='',
        status='',
        square_key=f'{row},{col}',
    )
    save_game(player)
    return True


# ──────────────────────────────────────────────────────────────────────────────
# Дроп
# ──────────────────────────────────────────────────────────────────────────────

def drop_square(player: Player, row: int, col: int, review: str, _gs=None) -> bool:
    square = player.field[row][col]
    if square.status != SquareStatus.IN_PROGRESS:
        return False

    game = square.current_game or {}
    player_db.finish_record(player.name, game.get('name', ''), review, 'dropped')

    square.status = SquareStatus.DROPPED
    square.mark = 'x'
    square.current_game = None
    square.close_reason = CloseReason.DROPPED
    player.tokens += 2  # дроп всегда 2 токена независимо от сложности

    open_squares(square, player)
    save_game(player)
    return True


# ──────────────────────────────────────────────────────────────────────────────
# Закрытие клетки (completed)
# ──────────────────────────────────────────────────────────────────────────────

def close_square(player: Player, row: int, col: int, reason: CloseReason, review: str, _gs=None) -> bool:
    square = player.field[row][col]
    if square.status != SquareStatus.IN_PROGRESS:
        return False

    game = square.current_game or {}
    if not square.change_to_cleared(reason):
        return False

    if reason == CloseReason.COMPLETED:
        player.tokens += square.tokens_reward()

    open_squares(square, player)
    player_db.finish_record(player.name, game.get('name', ''), review, str(reason))
    save_game(player)
    return True


# ──────────────────────────────────────────────────────────────────────────────
# Проверка победы
# ──────────────────────────────────────────────────────────────────────────────

def check_victory(player: Player) -> bool:
    cleared = lambda r, c: player.field[r][c].status == SquareStatus.CLEARED

    for row in range(SIZE):
        if all(cleared(row, col) for col in range(SIZE)):
            return True
    for col in range(SIZE):
        if all(cleared(row, col) for row in range(SIZE)):
            return True
    if all(cleared(i, i) for i in range(SIZE)):
        return True
    if all(cleared(i, SIZE - 1 - i) for i in range(SIZE)):
        return True
    return False

def count_bingo(player: Player) -> int:
    """Количество закрытых линий бинго (строки + столбцы + диагонали)."""
    cleared = lambda r, c: player.field[r][c].status == SquareStatus.CLEARED

    count = 0
    for row in range(SIZE):
        if all(cleared(row, col) for col in range(SIZE)):
            count += 1
    for col in range(SIZE):
        if all(cleared(row, col) for row in range(SIZE)):
            count += 1
    if all(cleared(i, i) for i in range(SIZE)):
        count += 1
    if all(cleared(i, SIZE - 1 - i) for i in range(SIZE)):
        count += 1
    return count