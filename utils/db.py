"""
Модуль работы с SQLite БД игр.

Теги хранятся на русском языке (Steam ru-локаль).

Типы roll_config:
  auto           — фильтры: tags (AND), tags_or (OR), genres, год, оценка, цена, hltb
  preset         — именованный пресет; list-пресеты возвращают список названий игр,
                   manual-пресеты возвращают текст-инструкцию для игрока
  developer_roll — рандомный разработчик из списка → его игры из БД
  publisher_roll — рандомный издатель → его игры из БД (+ доп. фильтры)
  multi          — несколько независимых роллов

Логика выборки:
  - Кандидатов берётся limit * 3 штук через ORDER BY RANDOM()
  - Затем _bad_luck_protection перемешивает их так, чтобы ≥ ⌊N/3⌋ игр
    имели review_percent >= 80 (при наличии таких кандидатов)
  - hltb_max — строгий фильтр (NULL не проходит)
  - hltb_min — мягкий (NULL проходит, данные могут отсутствовать)
  - release_year IS NOT NULL — обязательное условие во всех авто-роллах
"""

import json
import random
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent.parent / 'games.db'

# ──────────────────────────────────────────────────────────────────────────────
# Пресеты
# ──────────────────────────────────────────────────────────────────────────────

# list-пресеты: просто список названий, показывается игроку как колесо.
# БД не используется — большинство этих игр слишком старые или нишевые.
LIST_PRESETS: dict[str, list[str]] = {
    'Я ХОЧУ СОСА(ть)ЛИК': [
        'Bright Memory: Infinite',
        'Rune Classic',
        'Little Witch Nobeta',
        "Tyrant's Realm",
        "Death's Door",
        'ENDER LILIES',
        'Loot River',
        'Tails of Iron',
        'UNSIGHTED',
        'Bloodborne PSX',
        'Northern Journey',
        'TUNIC',
        'Nine Sols',
        'Wo Long: Fallen Dynasty',
        'Mandragora: Whispers of the Witch Tree',
        'Lunacid',
        'The Last Hero of Nostalgaia',
        'Steelrising',
        'Lies of P',
        'Pseudoregalia',
        'En Garde!',
        "Another Crab's Treasure",
        'Thymesia',
        'FlyKnight',
        'Laika: Aged Through Blood',
        'Star Wars Jedi: Fallen Order',
        'Star Wars Jedi: Survivor',
        'The Surge',
        'The Surge 2',
        'Remnant: From the Ashes',
        'Remnant II',
        'Severance: Blade of Darkness',
        'DARKSIDERS III',
        'CODE VEIN',
        'Nioh',
        'Nioh 2',
        'Salt and Sanctuary',
        'Salt and Sacrifice',
        'Mortal Shell',
    ],
    'Le Spook': [
        'Alien: Isolation',
        'Amnesia: A Machine For Pigs',
        'Amnesia: Rebirth',
        'Amnesia: The Bunker',
        'Amnesia: The Dark Sescent',
        'Cry Of Fear',
        'Darkwood',
        'From the Darkness',
        'Hollow Cocoon',
        'Layers Of Fear',
        'Layers Of Fear 2',
        'Little Nightmares',
        'Little Nightmares II',
        'Lost in Vivo',
        'MADiSON',
        'Observer: System Redux',
        'Penumbra: Black Plague',
        'Penumbra: Overture',
        'SOMA',
        'Tormented Souls',
        'Visage',
    ],
    'Зулин без бороды ЧТО': [
        'Pathologic 2',
        'Star Wars: Jedi Knight II - Jedi Outcast',
        'Syberia',
        'The Evil Within',
        'Observer',
        'Blasphemous',
        'Call of Cthulhu: Dark Corners of the Earth',
        'Grim Fandango',
        'Pirate Hunter: Сомалийский Капкан',
        'BloodRayne',
        'The Path',
        'Dreamkiller',
        'Kreed',
        'Mighty No. 9',
        'Will Rock',
        'Devil May Cry 5',
    ],
    'Бумерок': [
        'Doom II',
        'Hexen',
        'Hexen II',
        'Heretic',
        'Serious Sam: First encounter',
        'Serious Sam: Second encounter',
        'Quake',
        'Quake II',
        'Blood',
        'Painkiller',
        'Duke Nukem 3d',
        'Cultic',
        'ULTRAKILL',
        'Dusk',
        'Wh40k: Boltgun',
        'Forgive me father',
        'Anger foot',
        'Turbo overkill',
        'Serious Sam: Siberian Mayhem',
        'Serious Sam 4',
        'Doom 2016',
        'Doom Eternal',
        'Unreal 1998',
        'Project Warlock',
        'Project Warlock II',
        'Beyond Citadel',
        'Will Rock',
        'Mullet Madjack',
        'Prodeus',
        'HROT',
        'Ion Fury',
    ],
    'Игры по фильмам и мультфильмам': [
        'James Cameron’s Avatar: The Game',
        'Iron Man',
        'Enter the Matrix',
        'The Matrix: Path of Neo',
        'Ghostbusters: The Video Game',
        'Pirates of the Caribbean: The Legend of Jack Sparrow',
        'Pirates of the Caribbean: At World’s End',
        'РобоКоп (2003)',
        'RoboCop: Rogue City',
        'Star Wars Episode I: Jedi Power Battles',
        'Star Wars: Empire at War',
        'Star Wars: Republic Commando',
        'Star Wars: The Clone Wars - Republic Heroes',
        'Fast & Furious Crossroads',
        'Terminator: Dark Fate - Defiance',
        'Terminator: Salvation',
        'Terminator: Resistance',
        'Fantastic Four',
        'The Chronicles of Narnia: Prince Caspian',
        'The Chronicles of Narnia: The Lion, The Witch and The Wardrobe',
        'Spider-Man',
        'Spider-Man 2: The Game',
        'Spider-Man 3',
        'Aliens: Colonial Marines',
        'Alien: Isolation',
        'Aliens: Dark Descent',
        '007: Quantum of Solace',
        '007 Legends',
        'Kick-Ass 2',
        'A Quiet Place: The Road Ahead',
        'Планета обезьян: Последний рубеж',
        'Alice in Wonderland',
        'The Amazing Spider-Man',
        'The Amazing Spider-Man 2',
        'Arthur and the Invisibles',
        'Beowulf',
        'Blair Witch',
        'Catwoman',
        'The Chronicles of Riddick: Assault on Dark Athena',
        'The Chronicles of Riddick: Escape From Butcher Bay',
        'Die Hard: Nakatomi Plaza',
        'The Godfather: The Game',
        'The Godfather II',
        'Eragon',
        'G-Force',
        'The Incredible Hulk',
        'Jaws Unleashed',
        'Peter Jackson’s King Kong: The Official Game of the Movie',
        'Reservoir Dogs',
        'Saw',
        'Scarface: The World Is Yours',
        'Starship Troopers',
        'Disney Tangled: The Video Game',
        'The Thing',
        'Transformers: The Game',
        'Transformers: Revenge of the Fallen',
        'Tron: Evolution',
        'Wanted: Weapons of Fate',
        'X-Men Origins: Wolverine',
        'X-Men: The Official Game',
        'Shrek 2: The Game',
        'Shrek the Third',
        'Shrek Forever After',
        'Ice Age 2: The Meltdown',
        'Ice Age: Dawn of the Dinosaurs',
        'Cars: The Video Game',
        'Cars 2: The Video Game',
        'The Incredibles',
        'Incredibles: Rise of the Underminer',
        'Ratatouille',
        'Up: The Video Game',
        'Kung Fu Panda',
        'Over the Hedge',
        'The Adventures of Tintin: The Secret of the Unicorn',
        'Bee Movie Game',
        'Bolt',
        'Brave',
        'Chicken Little',
        'Happy Feet',
        'Open Season',
        'Monsters, Inc. Scream Team',
        'Shark Tale',
        "Surf's up!",
        'Treasure Planet: Battle at Procyon',
        'WALL-E',
        'Prince of Persia: The Forgotten Sands',
        'The Lord of the Rings: The Fellowship of the Ring',
        'The Lord of the Rings: The Return of the King',
        'Stranglehold',
        'Tron 2.0',
        'Mad Max',
        'Madagascar',
        'Alvin and the Chipmunks',
        'Indiana Jones and the Great Circle',
        'Гарри Поттер и философский камень',
        'Гарри Поттер и Тайная комната',
        'Гарри Поттер и узник Азкабана',
        'Гарри Поттер и Кубок огня',
        'Гарри Поттер и Орден Феникса',
        'Гарри Поттер и Принц-полукровка',
        'Гарри Поттер и Дары Смерти: Часть 1',
        'Гарри Поттер и Дары Смерти: Часть 2',
    ],
    'Ха-ха, я в это играл': [
        'Deus Ex: Game of the Year Edition',
        'I.G.I. 2: Covert Strike',
        'Prey (2017)',
        'Troll and I',
        'Not For Broadcast',
        'Swapper',
        'Katana ZERO',
        'F.E.A.R.',
        'Sumatra: Fate of Yandi',
        "Joe Dever's Lone Wolf HD Remastered",
        'Mafia 2',
        'Mgr:R',
        'Legend of Grimrock',
        'Furi',
        'Fallout',
        'Will rock',
        'Dark sector',
        'ObsCure',
        'Magicka',
        'Alan Wake’s American Nightmare',
        'Bomb Rush Cyberfunk',
        'Nancy Drew: Secret of the Scarlet Hand',
        'Unmechanical: Extended',
        "Disney's Chicken Little",
        'Sifu (макс сложность конечно же (нет))',
        'Noch (плиз купите!)',
        'The Darkness 2',
    ],
    'Первые игры': [
        'Turok',
        'Need for Speed 3: Hot Pursuit',
        'Sonic 3 & Knuckles',
        'Carmageddon',
        'GTA: Vice City',
        'Need For Speed Underground 2',
        'Doom II',
        'Red Faction',
        'Republic Commando',
        'Lode Runner: The Legend Returns',
        'Zanzarah: The Hidden Portal',
        'Fallen Lords: Condemnation',
        'Демиурги',
        'Hugo: Bukkazoom!',
    ],
    'Выбор редакции': [
        'Troll and I',
        'Ghostrunner',
        'OMORI',
        'Вовочка (Bonzo: Escape from Olympus)',
        'Вангеры',
        'Quake 1',
        'Half Life 2',
        'STALKER: Clear Sky',
        'Bioshock Infinite',
        'Typical Nightmare',
        'Metal Gear Rising',
        'LEGO Indiana Jones',
        'Warcraft 2',
        'Commandos: Behind Enemy Lines',
    ],
    'Сос мыслом': [],  # пресет без списка — внешнее колесо
}

# manual-пресеты: текст-инструкция, что именно должен сделать игрок.
MANUAL_PRESETS: dict[str, str] = {
    'Игры по фильмам и мультфильмам': (
        'Зайди в своё колесо фортуны и выбери пресет '
        '"Игры по фильмам и мультфильмам". Крути колесо.'
    ),
    'Ха-ха, я в это играл': (
        'Зайди в своё колесо фортуны и выбери пресет '
        '"Ха-ха, я в это играл". Крути колесо.'
    ),
    'Бумерок': (
        'Зайди в своё колесо фортуны и выбери пресет '
        '"Бумерок". Крути колесо.'
    ),
    'Le Spook': (
        'Зайди в своё колесо фортуны и выбери пресет '
        '"Le Spook". Крути колесо.'
    ),
    'Зулин без бороды ЧТО?': (
        'Зайди в своё колесо фортуны и выбери пресет '
        '"Зулин без бороды ЧТО?". Крути колесо.'
    ),
    'Я ХОЧУ СОСА(ть)ЛИК': (
        'Зайди в своё колесо фортуны и выбери пресет '
        '"Я ХОЧУ СОСА(ть)ЛИК". Крути колесо.'
    ),
    'Сос мыслом': (
        'Зайди в своё колесо фортуны и выбери пресет '
        '"Сос мыслом". Крути колесо.'
    ),
}

# ──────────────────────────────────────────────────────────────────────────────
# Алиасы разработчиков (нестандартные имена в БД)
# ──────────────────────────────────────────────────────────────────────────────

DEVELOPER_ALIASES: dict[str, str | None] = {
    'arkane studios':  None,  # нет в БД
    'platinumgames':   'PlatinumGames Inc. / Team NINJA / KOEI TECMO GAMES CO., LTD.',
    'ice-peak lodge':  'Ice-Pick Lodge',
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

def _bad_luck_protection(games: list[dict]) -> list[dict]:
    """
    Перемешивает список так, чтобы «хорошие» игры (review_percent >= 80)
    были распределены равномерно по колесу, а не скучились в одном месте.
    Возвращает ровно _WHEEL_SIZE игр (или меньше если не хватает).
    """
    # Обрезаем до нужного размера уже здесь
    pool = games[:_WHEEL_SIZE * 3]  # берём с запасом для перемешивания

    good = [g for g in pool if g.get('review_percent') and g['review_percent'] >= 80]
    rest = [g for g in pool if not (g.get('review_percent') and g['review_percent'] >= 80)]

    random.shuffle(good)
    random.shuffle(rest)

    n = min(len(pool), _WHEEL_SIZE)
    if not good:
        return (rest)[:n]

    # Гарантируем минимум треть хороших
    min_good = max(1, n // 3)
    picked_good = good[:min_good]
    filler = (good[min_good:] + rest)[:n - min_good]

    combined = picked_good + filler
    random.shuffle(combined)  # финальное перемешивание чтобы хорошие не стояли блоком
    return combined[:n]


def get_games_for_roll(roll_config: dict | str, limit: int = _WHEEL_SIZE) -> dict:
    """
    Принимает roll_config (dict или JSON-строку).
    Возвращает:
      {
        "type":  str,
        "rolls": [
          {
            "games":      list[dict],  # игры из БД (для auto/developer/publisher)
            "game_names": list[str],   # названия для колеса (для list-пресетов)
            "note":       str | None,  # инструкция или подсказка для игрока
          },
          ...
        ]
      }
    """
    if isinstance(roll_config, str):
        roll_config = json.loads(roll_config)

    t = roll_config.get('type', 'auto')

    if t == 'auto':
        return {'type': 'auto', 'rolls': [_make_roll(games=_bad_luck_protection(_roll_auto(roll_config, limit * 3)))]}

    if t == 'preset':
        return _handle_preset(roll_config)

    if t == 'developer_roll':
        devs_raw = roll_config['developers']
        available = [d for d in devs_raw if DEVELOPER_ALIASES.get(d.lower(), d) is not None]
        dev_raw = random.choice(available or devs_raw)
        dev_db  = DEVELOPER_ALIASES.get(dev_raw.lower(), dev_raw)
        games   = _bad_luck_protection(_roll_by_developer(dev_db, limit * 3)) if dev_db else []
        return {'type': 'developer_roll', 'rolls': [_make_roll(games=games, note=f'Разработчик: {dev_raw}')]}

    if t == 'publisher_roll':
        pub   = random.choice(roll_config['publishers'])
        extra = {k: v for k, v in roll_config.items() if k not in ('type', 'publishers')}
        return {'type': 'publisher_roll', 'rolls': [_make_roll(games=_bad_luck_protection(_roll_by_publisher(pub, extra, limit * 3)), note=f'Издатель: {pub}')]}

    if t == 'multi':
        sub_rolls = roll_config.get('rolls', [{}])
        count     = roll_config.get('count', len(sub_rolls))
        note      = roll_config.get('note')
        rolls = []
        for i in range(count):
            tmpl  = sub_rolls[min(i, len(sub_rolls) - 1)]
            rolls.append(_make_roll(games=_bad_luck_protection(_roll_auto(tmpl, limit * 3)), note=note if i == 0 else None))
        return {'type': 'multi', 'rolls': rolls}

    return {'type': t, 'rolls': [_make_roll()]}


def _make_roll(
    games: list[dict] | None = None,
    game_names: list[str] | None = None,
    note: str | None = None,
) -> dict:
    return {'games': games or [], 'game_names': game_names or [], 'note': note}


def _handle_preset(cfg: dict) -> dict:
    name = cfg.get('preset', '')

    if name in LIST_PRESETS:
        games = LIST_PRESETS[name].copy()
        random.shuffle(games)
        return {'type': 'preset_list', 'rolls': [_make_roll(game_names=games)]}

    if name in MANUAL_PRESETS:
        return {'type': 'preset_manual', 'rolls': [_make_roll(note=MANUAL_PRESETS[name])]}

    # Неизвестный пресет
    return {'type': 'preset_manual', 'rolls': [_make_roll(note=f'Пресет: {name}')]}


# ──────────────────────────────────────────────────────────────────────────────
# Auto ролл
# ──────────────────────────────────────────────────────────────────────────────

def _roll_auto(cfg: dict, limit: int) -> list[dict]:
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

    # genres — AND
    for genre in cfg.get('genres', []):
        wheres.append(
            'EXISTS (SELECT 1 FROM genres_games gg'
            ' JOIN genres_dict gd ON gd.id=gg.genre_id'
            ' WHERE gg.appid=g.appid AND LOWER(gd.name)=?)'
        )
        params.append(genre.lower())

    # hltb_min — мягкий: NULL проходит (данные могут отсутствовать)
    if cfg.get('hltb_min') is not None:
        wheres.append('(g.hltb_main IS NULL OR g.hltb_main >= ?)')
        params.append(cfg['hltb_min'])

    # hltb_max — строгий: NULL не проходит (нельзя гарантировать что игра укладывается)
    if cfg.get('hltb_max') is not None:
        wheres.append('(g.hltb_main IS NOT NULL AND g.hltb_main <= ?)')
        params.append(cfg['hltb_max'])

    # год
    if cfg.get('year_min') is not None:
        wheres.append('g.release_year >= ?')
        params.append(cfg['year_min'])
    if cfg.get('year_max') is not None:
        wheres.append('g.release_year <= ?')
        params.append(cfg['year_max'])

    # оценка
    if cfg.get('review_min') is not None:
        wheres.append('g.review_percent >= ?')
        params.append(cfg['review_min'])
    if cfg.get('review_max') is not None:
        wheres.append('g.review_percent <= ?')
        params.append(cfg['review_max'])

    # цена
    if cfg.get('price_min') is not None:
        wheres.append('g.price_usd >= ?')
        params.append(cfg['price_min'])
    if cfg.get('price_max') is not None:
        wheres.append('(g.price_usd IS NULL OR g.price_usd <= ?)')
        params.append(cfg['price_max'])

    where_clause = 'WHERE ' + ' AND '.join(wheres)
    sql = f'''
        SELECT g.appid, g.name, g.price_usd, g.short_description,
               g.header_image, g.release_year, g.release_month, g.release_day,
               g.total_reviews, g.review_percent,
               g.hltb_id, g.hltb_main, g.hltb_extra, g.hltb_completion
        FROM games g {where_clause}
        ORDER BY RANDOM() LIMIT ?
    '''
    params.append(limit)
    return _fetch(sql, params)


# ──────────────────────────────────────────────────────────────────────────────
# Developer / publisher ролл
# ──────────────────────────────────────────────────────────────────────────────

def _roll_by_developer(developer: str, limit: int) -> list[dict]:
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
        ORDER BY RANDOM() LIMIT ?
    '''
    return _fetch(sql, [developer, limit])


def _roll_by_publisher(publisher: str, extra: dict, limit: int) -> list[dict]:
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
        ORDER BY RANDOM() LIMIT ?
    '''
    params.append(limit)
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

def get_all_developers() -> list[str]:
    with get_connection() as conn:
        return [r[0] for r in conn.execute('SELECT name FROM developers_dict ORDER BY name')]

def get_all_publishers() -> list[str]:
    with get_connection() as conn:
        return [r[0] for r in conn.execute('SELECT name FROM publishers_dict ORDER BY name')]