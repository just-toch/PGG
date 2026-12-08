"""
Модуль работы с SQLite БД игр.

Теги хранятся на русском языке (Steam ru-локаль).

Типы roll_config:
  auto           — фильтры: tags (AND), tags_or (OR), genres, год, оценка, цена, hltb
  preset         — именованный пресет; list-пресеты возвращают список записей игр
                   с метаданными (name, appid, hltb_id, image),
                   manual-пресеты возвращают текст-инструкцию для игрока
  developer_roll — рандомный разработчик из списка → его игры из БД
  publisher_roll — рандомный издатель → его игры из БД (+ доп. фильтры)
  multi          — несколько независимых роллов
  date           — игрок вводит день и месяц → игры, вышедшие в этот день/месяц
                   без selected_day/selected_month → пустой ответ (сигнал фронту показать UI)

Логика выборки:
  - Кандидатов берётся limit * 3 штук через ORDER BY RANDOM()
  - Затем _bad_luck_protection перемешивает их так, чтобы ≥ ⌊N/3⌋ игр
    имели review_percent >= 80 (при наличии таких кандидатов)
  - hltb_max — строгий фильтр (NULL не проходит)
  - hltb_min — мягкий (NULL проходит, данные могут отсутствовать)
  - release_year IS NOT NULL — обязательное условие во всех авто-роллах

Пресеты вынесены в presets.py.
"""

import json
import random
import sqlite3
from pathlib import Path

from .presets import (
    LIST_PRESETS_RAW,
    MANUAL_PRESETS,
    get_list_preset_entries,
)

DB_PATH = Path(__file__).parent.parent / 'data' / 'games.db'

# ──────────────────────────────────────────────────────────────────────────────
# Алиасы разработчиков (нестандартные имена в БД)
# ──────────────────────────────────────────────────────────────────────────────

DEVELOPER_ALIASES: dict[str, str | list[str] | None] = {
    # None  — разработчика нет в БД (будет пропущен при фильтрации кандидатов)
    # str   — одно точное имя в БД
    # list  — несколько имён в БД (игры ищутся по любому из них — OR)

    'arkane studios':  None,  # нет в БД
    'platinumgames':   'PlatinumGames Inc. / Team NINJA / KOEI TECMO GAMES CO., LTD.',
    'ice-peak lodge':  'Ice-Pick Lodge',

    # Группы студий — одно имя на колесе, несколько имён в БД
    'rockstar': [
        'Rockstar North',
        'Rockstar New England',
        'Rockstar Toronto',
        'Rockstar North / Toronto',
        'Rockstar Leeds',
        'Rockstar Studios',
        'Rockstar Games',
    ],
    'io interactive': [
        'IO Interactive',
        'IO Interactive A/S',
        'Io-Interactive',
    ],
    'monolith productions': [
        'Monolith Productions',
        'Monolith Productions, Inc',
    ],
}


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


# ──────────────────────────────────────────────────────────────────────────────
# Главная точка входа
# ──────────────────────────────────────────────────────────────────────────────

_WHEEL_SIZE = 16  # итоговое количество игр на колесе

# ──────────────────────────────────────────────────────────────────────────────
# Защита от неудач — перемешивание на бэке
# ──────────────────────────────────────────────────────────────────────────────

def _bad_luck_protection(games: list[dict], n: int = _WHEEL_SIZE) -> list[dict]:
    """
    Собирает колесо из n игр с фиксированными квотами:
      - ~20% отличных  (review_percent >= 80 И total_reviews >= 500)
      - ~20% плохих    (review_percent <  40 И total_reviews >= 50)
      - остальные ~60% — из того что осталось, без разбора
    Если какой-то категории не хватает — слот добирается из общего остатка.
    """
    n = max(1, n)

    def _is_great(g: dict) -> bool:
        return bool(g.get('review_percent')) and g['review_percent'] >= 80 \
               and bool(g.get('total_reviews')) and g['total_reviews'] >= 500

    def _is_bad(g: dict) -> bool:
        return bool(g.get('review_percent')) and g['review_percent'] < 40 \
               and bool(g.get('total_reviews')) and g['total_reviews'] >= 50

    great  = [g for g in games if _is_great(g)]
    bad    = [g for g in games if _is_bad(g)]
    middle = [g for g in games if not _is_great(g) and not _is_bad(g)]

    random.shuffle(great)
    random.shuffle(bad)
    random.shuffle(middle)

    quota_great  = max(1, round(n * 0.20))
    quota_bad    = max(1, round(n * 0.20))
    quota_middle = n - quota_great - quota_bad

    picked_great  = great[:quota_great]
    picked_bad    = bad[:quota_bad]
    picked_middle = middle[:quota_middle]

    shortfall = n - len(picked_great) - len(picked_bad) - len(picked_middle)
    if shortfall > 0:
        # добираем из остатков всех категорий
        leftovers = great[quota_great:] + bad[quota_bad:] + middle[quota_middle:]
        random.shuffle(leftovers)
        picked_middle += leftovers[:shortfall]

    combined = picked_great + picked_bad + picked_middle
    random.shuffle(combined)
    return combined[:n]


def get_games_for_roll(roll_config: dict | str, limit: int = _WHEEL_SIZE) -> dict:
    """
    Принимает roll_config (dict или JSON-строку).
    Возвращает:
      {
        "type":      str,
        "pre_wheel": list[dict] | None,  # для developer_roll/publisher_roll —
                                          # список {name} для первого колеса
        "selected":  str | None,         # имя победителя первого колеса (на бэке)
        "rolls": [
          {
            "games":        list[dict],
            "game_entries": list[dict],
            "game_names":   list[str],
            "note":         str | None,
          },
          ...
        ]
      }
    """
    if isinstance(roll_config, str):
        roll_config = json.loads(roll_config)

    # Позволяем клиенту переопределить размер колеса через roll_config.limit
    if 'limit' in roll_config:
        limit = max(2, min(64, int(roll_config['limit'])))

    t = roll_config.get('type', 'auto')

    if t == 'auto':
        raw = _roll_auto(roll_config)
        games = raw[:limit] if roll_config.get('pure_random') else _bad_luck_protection(raw, limit)
        return {'type': 'auto', 'pre_wheel': None, 'selected': None, 'rolls': [_make_roll(games=games)]}

    if t == 'preset':
        result = _handle_preset(roll_config, limit)
        result.setdefault('pre_wheel', None)
        result.setdefault('selected', None)
        return result

    if t == 'developer_roll':
        devs_raw  = roll_config['developers']
        # Фильтруем кандидатов: None-алиас значит разработчика нет в БД
        available = [d for d in devs_raw if DEVELOPER_ALIASES.get(d.lower(), d) is not None]
        candidates = available or devs_raw
        # pre_wheel — одна запись на каждого кандидата (отображается на колесе)
        pre_wheel = [{'name': d} for d in candidates]
        # Используем выбор фронта если он передан, иначе рандом (fallback)
        _sel = roll_config.get('selected')
        dev_raw = _sel if _sel and _sel in candidates else random.choice(candidates)
        # Алиас может быть: None, str, list[str]
        dev_db = DEVELOPER_ALIASES.get(dev_raw.lower(), dev_raw)
        if dev_db is None:
            games = []
        elif isinstance(dev_db, list):
            # Группа студий — ищем игры по всем именам сразу (OR)
            games = _bad_luck_protection(_roll_by_developer_group(dev_db), limit)
        else:
            games = _bad_luck_protection(_roll_by_developer(dev_db), limit)
        return {
            'type':      'developer_roll',
            'pre_wheel': pre_wheel,
            'selected':  dev_raw,
            'rolls':     [_make_roll(games=games, note=f'Разработчик: {dev_raw}')],
        }

    if t == 'publisher_roll':
        publishers = roll_config['publishers']
        pre_wheel  = [{'name': p} for p in publishers]
        _sel = roll_config.get('selected')
        pub  = _sel if _sel and _sel in publishers else random.choice(publishers)
        extra      = {k: v for k, v in roll_config.items() if k not in ('type', 'publishers')}
        games      = _bad_luck_protection(_roll_by_publisher(pub, extra), limit)
        return {
            'type':      'publisher_roll',
            'pre_wheel': pre_wheel,
            'selected':  pub,
            'rolls':     [_make_roll(games=games, note=f'Издатель: {pub}')],
        }

    if t == 'multi':
        sub_rolls = roll_config.get('rolls', [{}])
        count     = roll_config.get('count', len(sub_rolls))
        note      = roll_config.get('note')
        rolls = []
        for i in range(count):
            tmpl  = sub_rolls[min(i, len(sub_rolls) - 1)]
            rolls.append(_make_roll(games=_bad_luck_protection(_roll_auto(tmpl), limit), note=note if i == 0 else None))
        return {'type': 'multi', 'pre_wheel': None, 'selected': None, 'rolls': rolls}

    if t == 'date':
        day   = roll_config.get('selected_day')
        month = roll_config.get('selected_month')
        # Если дата не выбрана — возвращаем пустой ответ, фронт покажет UI выбора даты
        if day is None or month is None:
            return {'type': 'date', 'pre_wheel': None, 'selected': None, 'rolls': []}
        day, month = int(day), int(month)
        # Собираем фильтры: день+месяц обязательны, остальные поля из roll_config как доп. фильтры
        extra = {k: v for k, v in roll_config.items()
                 if k not in ('type', 'selected_day', 'selected_month')}
        extra['day_min']   = extra['day_max']   = day
        extra['month_min'] = extra['month_max'] = month
        raw   = _roll_auto(extra)
        games = raw[:limit] if roll_config.get('pure_random') else _bad_luck_protection(raw, limit)
        label = f'{day:02d}.{month:02d}'
        return {
            'type':      'date',
            'pre_wheel': None,
            'selected':  label,
            'rolls':     [_make_roll(games=games, note=f'Дата выхода: {label}')],
        }

    if t == 'choice':
        preset_name = roll_config.get('preset', '')
        choice_limit = roll_config.get('limit', limit)

        # List-пресет → отдаём game_entries (карточки с метаданными)
        if preset_name and preset_name in LIST_PRESETS_RAW:
            entries = get_list_preset_entries(preset_name)
            if roll_config.get('all'):
                # Полный список в исходном порядке — для энциклопедии пресетов
                entries = list(entries)
            else:
                entries = list(entries)
                random.shuffle(entries)
                entries = entries[:choice_limit]
            return {'type': 'choice', 'pre_wheel': None, 'selected': None,
                    'rolls': [_make_roll(game_entries=entries)]}

        # Manual-пресет → текстовая инструкция (старое поведение)
        if preset_name and preset_name in MANUAL_PRESETS:
            return {'type': 'choice', 'pre_wheel': None, 'selected': None,
                    'rolls': [_make_roll(note=MANUAL_PRESETS[preset_name])]}

        # Auto-фильтры из roll_config → игры из БД
        sub_cfg = {k: v for k, v in roll_config.items() if k != 'type'}
        if any(k in sub_cfg for k in ('tags', 'tags_or', 'exclude_tags', 'genres', 'genres_or',
                                       'year_min', 'year_max', 'review_min',
                                       'hltb_min', 'hltb_max', 'developer', 'developers', 'publisher',
                                       'total_reviews_min', 'total_reviews_max')):
            raw = _roll_auto(sub_cfg)
            games = _bad_luck_protection(raw, choice_limit)
            return {'type': 'choice', 'pre_wheel': None, 'selected': None,
                    'rolls': [_make_roll(games=games)]}

        # Fallback — пустой ролл с подсказкой
        note = f'Выбери игру из пресета «{preset_name}»' if preset_name else 'Выбери любую игру'
        return {'type': 'choice', 'pre_wheel': None, 'selected': None,
                'rolls': [_make_roll(note=note)]}

    return {'type': t, 'pre_wheel': None, 'selected': None, 'rolls': [_make_roll()]}


def _make_roll(
    games: list[dict] | None = None,
    game_entries: list[dict] | None = None,
    game_names: list[str] | None = None,
    note: str | None = None,
) -> dict:
    # Если переданы game_entries, автоматически вычисляем game_names из них
    if game_entries is not None and game_names is None:
        game_names = [e['name'] for e in game_entries]
    return {
        'games':        games or [],
        'game_entries': game_entries or [],
        'game_names':   game_names or [],
        'note':         note,
    }


def _handle_preset(cfg: dict, limit: int = _WHEEL_SIZE) -> dict:
    name = cfg.get('preset', '')

    if name in LIST_PRESETS_RAW:
        entries = get_list_preset_entries(name)
        if cfg.get('all'):
            # Полный список в исходном порядке — для энциклопедии пресетов
            entries = list(entries)
        else:
            entries = list(entries)
            random.shuffle(entries)
            entries = entries[:limit]
        return {
            'type': 'preset_list',
            'rolls': [_make_roll(game_entries=entries)],
        }

    if name in MANUAL_PRESETS:
        return {'type': 'preset_manual', 'rolls': [_make_roll(note=MANUAL_PRESETS[name])]}

    # Неизвестный пресет
    return {'type': 'preset_manual', 'rolls': [_make_roll(note=f'Пресет: {name}')]}


# ──────────────────────────────────────────────────────────────────────────────
# Auto ролл
# ──────────────────────────────────────────────────────────────────────────────

def _roll_auto(cfg: dict) -> list[dict]:
    wheres: list[str] = ['g.release_year IS NOT NULL']
    params: list = []

    # tags — AND (все теги обязательны)
    for tag in cfg.get('tags', []):
        wheres.append(
            'EXISTS (SELECT 1 FROM tags_games tg'
            ' JOIN tags_dict td ON td.id=tg.tag_id'
            ' WHERE tg.appid=g.appid AND td.name=?)'
        )
        params.append(tag)

    # tags_or — хотя бы один тег
    if cfg.get('tags_or'):
        ph = ','.join('?' * len(cfg['tags_or']))
        wheres.append(
            f'EXISTS (SELECT 1 FROM tags_games tg'
            f' JOIN tags_dict td ON td.id=tg.tag_id'
            f' WHERE tg.appid=g.appid AND td.name IN ({ph}))'
        )
        params.extend(cfg['tags_or'])

    # exclude_tags — исключить игры с этими тегами (каждый тег — NOT EXISTS)
    for tag in cfg.get('exclude_tags', []):
        wheres.append(
            'NOT EXISTS (SELECT 1 FROM tags_games tg'
            ' JOIN tags_dict td ON td.id=tg.tag_id'
            ' WHERE tg.appid=g.appid AND td.name=?)'
        )
        params.append(tag)

    # genres — AND
    for genre in cfg.get('genres', []):
        wheres.append(
            'EXISTS (SELECT 1 FROM genres_games gg'
            ' JOIN genres_dict gd ON gd.id=gg.genre_id'
            ' WHERE gg.appid=g.appid AND LOWER(gd.name)=?)'
        )
        params.append(genre.lower())

    # genres_or — хотя бы один жанр
    if cfg.get('genres_or'):
        ph = ','.join('?' * len(cfg['genres_or']))
        wheres.append(
            f'EXISTS (SELECT 1 FROM genres_games gg'
            f' JOIN genres_dict gd ON gd.id=gg.genre_id'
            f' WHERE gg.appid=g.appid AND LOWER(gd.name) IN ({ph}))'
        )
        params.extend(g.lower() for g in cfg['genres_or'])

    # hltb_min — мягкий: NULL проходит (данные могут отсутствовать)
    if cfg.get('hltb_min') is not None:
        wheres.append('(g.hltb_main IS NULL OR g.hltb_main >= ?)')
        params.append(cfg['hltb_min'])

    # hltb_max — строгий: NULL не проходит (нельзя гарантировать что игра укладывается)
    if cfg.get('hltb_max') is not None:
        wheres.append('(g.hltb_main IS NOT NULL AND g.hltb_main <= ?)')
        params.append(cfg['hltb_max'])

    # дата выпуска — каждый компонент независим, любая комбинация без привязки к другим
    # NULL не проходит когда фильтр задан — если пользователь указал месяц, игры без месяца не нужны
    if cfg.get('year_min') is not None:
        wheres.append('g.release_year >= ?')
        params.append(cfg['year_min'])
    if cfg.get('year_max') is not None:
        wheres.append('g.release_year <= ?')
        params.append(cfg['year_max'])
    if cfg.get('month_min') is not None:
        wheres.append('(g.release_month IS NOT NULL AND g.release_month >= ?)')
        params.append(cfg['month_min'])
    if cfg.get('month_max') is not None:
        wheres.append('(g.release_month IS NOT NULL AND g.release_month <= ?)')
        params.append(cfg['month_max'])
    if cfg.get('day_min') is not None:
        wheres.append('(g.release_day IS NOT NULL AND g.release_day >= ?)')
        params.append(cfg['day_min'])
    if cfg.get('day_max') is not None:
        wheres.append('(g.release_day IS NOT NULL AND g.release_day <= ?)')
        params.append(cfg['day_max'])

    # оценка
    if cfg.get('review_min') is not None:
        wheres.append('g.review_percent >= ?')
        params.append(cfg['review_min'])
    if cfg.get('review_max') is not None:
        wheres.append('g.review_percent <= ?')
        params.append(cfg['review_max'])

    # цена
    # price_min — строгий: NULL не проходит
    if cfg.get('price_min') is not None:
        wheres.append('(g.price_usd IS NOT NULL AND g.price_usd >= ?)')
        params.append(cfg['price_min'])
    if cfg.get('price_max') is not None:
        wheres.append('(g.price_usd IS NOT NULL AND g.price_usd <= ?)')
        params.append(cfg['price_max'])

    # languages — хотя бы один из указанных языков поддерживается
    if cfg.get('languages'):
        ph = ','.join('?' * len(cfg['languages']))
        wheres.append(
            f'EXISTS (SELECT 1 FROM languages_games lg'
            f' JOIN languages_dict ld ON ld.id=lg.language_id'
            f' WHERE lg.appid=g.appid AND ld.name IN ({ph}))'
        )
        params.extend(cfg['languages'])

    # max_language_count — не более N языков (отсев мусора с 40+ языками)
    if cfg.get('max_language_count') is not None:
        wheres.append(
            '(SELECT COUNT(*) FROM languages_games lg WHERE lg.appid=g.appid) <= ?'
        )
        params.append(cfg['max_language_count'])

    # categories — AND: каждая категория обязательна
    for cat in cfg.get('categories', []):
        wheres.append(
            'EXISTS (SELECT 1 FROM categories_games cg'
            ' JOIN categories_dict cd ON cd.id=cg.category_id'
            ' WHERE cg.appid=g.appid AND cd.name=?)'
        )
        params.append(cat)

    # developer — одиночный разработчик (строка, для roll_config из Sheets)
    if cfg.get('developer'):
        wheres.append(
            'EXISTS (SELECT 1 FROM developers_games dg'
            ' JOIN developers_dict dd ON dd.id=dg.developer_id'
            ' WHERE dg.appid=g.appid AND dd.name=?)'
        )
        params.append(cfg['developer'])

    # developers — список разработчиков (OR: игра хотя бы от одного из них)
    if cfg.get('developers'):
        ph = ','.join('?' * len(cfg['developers']))
        wheres.append(
            f'EXISTS (SELECT 1 FROM developers_games dg'
            f' JOIN developers_dict dd ON dd.id=dg.developer_id'
            f' WHERE dg.appid=g.appid AND dd.name IN ({ph}))'
        )
        params.extend(cfg['developers'])

    # publisher — одиночный издатель (строка, для roll_config из Sheets)
    if cfg.get('publisher'):
        wheres.append(
            'EXISTS (SELECT 1 FROM publishers_games pg'
            ' JOIN publishers_dict pd ON pd.id=pg.publisher_id'
            ' WHERE pg.appid=g.appid AND pd.name=?)'
        )
        params.append(cfg['publisher'])

    # total_reviews_min — минимальное число отзывов
    if cfg.get('total_reviews_min') is not None:
        wheres.append('g.total_reviews >= ?')
        params.append(cfg['total_reviews_min'])

    # total_reviews_max — максимальное число отзывов
    if cfg.get('total_reviews_max') is not None:
        wheres.append('g.total_reviews <= ?')
        params.append(cfg['total_reviews_max'])

    # require_hltb — только игры с данными HLTB
    if cfg.get('require_hltb'):
        wheres.append('g.hltb_main IS NOT NULL')

    # require_review — только игры с оценкой Steam
    if cfg.get('require_review'):
        wheres.append('g.review_percent IS NOT NULL')

    # exclude_free — только платные игры (price_usd > 0)
    if cfg.get('exclude_free'):
        wheres.append('(g.price_usd IS NOT NULL AND g.price_usd > 0)')

    where_clause = 'WHERE ' + ' AND '.join(wheres)
    print(f'[_roll_auto] price_min={cfg.get("price_min")!r} price_max={cfg.get("price_max")!r} wheres={[w for w in wheres if "price" in w]}')
    sql = f'''
        SELECT g.appid, g.name, g.price_usd, g.short_description,
               g.header_image, g.release_year, g.release_month, g.release_day,
               g.total_reviews, g.review_percent,
               g.hltb_id, g.hltb_main, g.hltb_extra, g.hltb_completion
        FROM games g {where_clause}
        ORDER BY RANDOM()
    '''
    return _fetch(sql, params)


# ──────────────────────────────────────────────────────────────────────────────
# Developer / publisher ролл
# ──────────────────────────────────────────────────────────────────────────────

def _roll_by_developer(developer: str) -> list[dict]:
    sql = '''
        SELECT g.appid, g.name, g.price_usd, g.short_description,
               g.header_image, g.release_year, g.release_month, g.release_day,
               g.total_reviews, g.review_percent,
               g.hltb_id, g.hltb_main, g.hltb_extra, g.hltb_completion
        FROM games g
        WHERE g.release_year IS NOT NULL
          AND EXISTS (
            SELECT 1 FROM developers_games dg
            JOIN developers_dict dd ON dd.id=dg.developer_id
            WHERE dg.appid=g.appid AND dd.name=?
        )
        ORDER BY RANDOM()
    '''
    return _fetch(sql, [developer])


def _roll_by_developer_group(developers: list[str]) -> list[dict]:
    """Ролл по группе студий (OR): игра подходит если она от любого из разработчиков."""
    ph = ','.join('?' * len(developers))
    sql = f'''
        SELECT g.appid, g.name, g.price_usd, g.short_description,
               g.header_image, g.release_year, g.release_month, g.release_day,
               g.total_reviews, g.review_percent,
               g.hltb_id, g.hltb_main, g.hltb_extra, g.hltb_completion
        FROM games g
        WHERE g.release_year IS NOT NULL
          AND EXISTS (
            SELECT 1 FROM developers_games dg
            JOIN developers_dict dd ON dd.id=dg.developer_id
            WHERE dg.appid=g.appid AND dd.name IN ({ph})
        )
        ORDER BY RANDOM()
    '''
    return _fetch(sql, developers)


def _roll_by_publisher(publisher: str, extra: dict) -> list[dict]:
    wheres = [
        'g.release_year IS NOT NULL',
        'EXISTS (SELECT 1 FROM publishers_games pg'
        ' JOIN publishers_dict pd ON pd.id=pg.publisher_id'
        ' WHERE pg.appid=g.appid AND pd.name=?)'
    ]
    params: list = [publisher]
    if extra.get('hltb_max') is not None:
        wheres.append('(g.hltb_main IS NOT NULL AND g.hltb_main <= ?)')
        params.append(extra['hltb_max'])
    if extra.get('hltb_min') is not None:
        wheres.append('(g.hltb_main IS NULL OR g.hltb_main >= ?)')
        params.append(extra['hltb_min'])
    if extra.get('review_min') is not None:
        wheres.append('g.review_percent >= ?')
        params.append(extra['review_min'])
    sql = f'''
        SELECT g.appid, g.name, g.price_usd, g.short_description,
               g.header_image, g.release_year, g.release_month, g.release_day,
               g.total_reviews, g.review_percent,
               g.hltb_id, g.hltb_main, g.hltb_extra, g.hltb_completion
        FROM games g WHERE {' AND '.join(wheres)}
        ORDER BY RANDOM()
    '''
    return _fetch(sql, params)


# ──────────────────────────────────────────────────────────────────────────────
# Вспомогательные
# ──────────────────────────────────────────────────────────────────────────────

def _fetch(sql: str, params: list) -> list[dict]:
    try:
        with get_connection() as conn:
            return [dict(row) for row in conn.execute(sql.strip(), params).fetchall()]
    except Exception as e:
        print(f'[db] Ошибка: {e}')
        return []


def get_all_tags() -> list[str]:
    with get_connection() as conn:
        return [r[0] for r in conn.execute('SELECT name FROM tags_dict ORDER BY name')]

def get_all_genres() -> list[str]:
    with get_connection() as conn:
        return [r[0] for r in conn.execute('SELECT name FROM genres_dict ORDER BY name')]

def get_all_developers() -> list[str]:
    with get_connection() as conn:
        return [r[0] for r in conn.execute('SELECT name FROM developers_dict ORDER BY name')]

def get_all_publishers() -> list[str]:
    with get_connection() as conn:
        return [r[0] for r in conn.execute('SELECT name FROM publishers_dict ORDER BY name')]

def get_all_languages() -> list[str]:
    with get_connection() as conn:
        return [r[0] for r in conn.execute('SELECT name FROM languages_dict ORDER BY name')]

def get_all_categories() -> list[str]:
    with get_connection() as conn:
        return [r[0] for r in conn.execute('SELECT name FROM categories_dict ORDER BY name')]

def search_developers(query: str, limit: int = 50) -> list[str]:
    """Поиск разработчиков по подстроке (case-insensitive)."""
    with get_connection() as conn:
        rows = conn.execute(
            'SELECT name FROM developers_dict WHERE name LIKE ? ORDER BY name LIMIT ?',
            (f'%{query}%', limit)
        ).fetchall()
    return [r[0] for r in rows]

def search_publishers(query: str, limit: int = 50) -> list[str]:
    """Поиск издателей по подстроке (case-insensitive)."""
    with get_connection() as conn:
        rows = conn.execute(
            'SELECT name FROM publishers_dict WHERE name LIKE ? ORDER BY name LIMIT ?',
            (f'%{query}%', limit)
        ).fetchall()
    return [r[0] for r in rows]