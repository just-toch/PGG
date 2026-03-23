import json
from pathlib import Path
from random import randrange

from board import GameSquare, Player, CloseReason
from board.square_status import SquareStatus


# ──────────────────────────────────────────────────────────────────────────────
# Генерация поля
# ──────────────────────────────────────────────────────────────────────────────

def generate_game_field(game_field: list, google_sheets) -> list:
    """
    Заполнить поле 5×5 случайными клетками из листа 'games'.
    name и description клетки хранят индекс строки в листе 'games'
    (используется для получения условия ролла).
    """
    names = google_sheets.get_column('games', 1)
    indexes = list(range(len(names)))
    for row in range(5):
        rows = []
        for column in range(5):
            index = randrange(1, len(indexes) - 1)
            cell_index = indexes.pop(index)
            rows.append(GameSquare(column, row, cell_index, cell_index))
        game_field.append(rows)
    return game_field


# ──────────────────────────────────────────────────────────────────────────────
# Соседние клетки
# ──────────────────────────────────────────────────────────────────────────────

def open_squares(square: GameSquare, player: Player):
    """Сделать соседние клетки доступными после открытия данной."""
    coords = square.coordinates()
    r, c = int(coords[0]), int(coords[1])
    for i in range(max(0, r - 1), min(5, r + 2)):
        for j in range(max(0, c - 1), min(5, c + 2)):
            player.field[i][j].change_to_available()


# ──────────────────────────────────────────────────────────────────────────────
# Сохранение / загрузка
# ──────────────────────────────────────────────────────────────────────────────

def save_game(player: Player, google_sheets):
    data = player.save()
    filename = Path(f'savegame_{player.name.lower()}.json')
    filename.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
    google_sheets.save_to_cloud(player.name.lower(), data)


def load_game_local(savegame_index: int, files: list) -> Player | None:
    """Загрузить из локального JSON-файла (для CLI)."""
    data = json.loads(Path(files[savegame_index]).read_text(encoding='utf-8'))
    return Player.load_from_data(data)


# ──────────────────────────────────────────────────────────────────────────────
# Новая игра
# ──────────────────────────────────────────────────────────────────────────────

def new_game(player_name: str, google_sheets) -> Player:
    player = Player(player_name, [], 3)
    generate_game_field(player.field, google_sheets)
    player.field[2][2].start_position()
    open_squares(player.field[2][2], player)
    save_game(player, google_sheets)
    return player


# ──────────────────────────────────────────────────────────────────────────────
# Ролл игр для клетки
# ──────────────────────────────────────────────────────────────────────────────

def roll_games_for_square(square: GameSquare, google_sheets, limit: int = 16) -> list[dict]:
    """
    Получить список случайных игр из SQLite по условию клетки.
    Условие берётся из Google Sheets по индексу клетки (square.description).
    """
    from utils.db import get_games_for_roll
    import json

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
# Активация клетки (opened → in_progress)
# ──────────────────────────────────────────────────────────────────────────────

def get_in_progress_square(player: Player):
    """Вернуть клетку IN_PROGRESS если она есть, иначе None."""
    for row in player.field:
        for sq in row:
            if sq.status == SquareStatus.IN_PROGRESS:
                return sq
    return None


def activate_square(
    player: Player,
    row: int,
    col: int,
    game: dict,
    google_sheets,
) -> tuple[bool, str]:
    """
    Перевести клетку в IN_PROGRESS с выбранной игрой.
    Токен уже потрачен на этапе open.
    Сразу пишет запись в Sheets с пустым статусом (= in_progress).
    Возвращает (success, error_message).
    """
    # Нельзя активировать если уже есть активная клетка
    active = get_in_progress_square(player)
    if active and not (active.row == row and active.column == col):
        return False, f'Уже есть активная игра: {active.current_game.get("name", "?") if active.current_game else "?"} [{active.row},{active.column}]. Сначала дропни или заверши её.'

    square = player.field[row][col]
    if not square.change_to_in_progress(game):
        return False, f'Нельзя активировать клетку со статусом {square.status}'


    google_sheets.add_game_record(
        player_name=player.name,
        game_name=game.get('name', ''),
        appid=game.get('appid'),
        review='',
        status='',   # пустой статус = in_progress
        square_key=f'{row},{col}',
    )

    save_game(player, google_sheets)
    return True, ''


# ──────────────────────────────────────────────────────────────────────────────
# Реролл — меняет игру, старую помечает как reroll
# ──────────────────────────────────────────────────────────────────────────────

def reroll_square(
    player: Player,
    row: int,
    col: int,
    new_game_dict: dict,
    google_sheets,
    review: str = '',
) -> bool:
    """
    Заменить текущую игру на новую.
    Закрывает старую запись как reroll, добавляет новую с пустым статусом.
    """
    square = player.field[row][col]
    if square.status != SquareStatus.IN_PROGRESS:
        return False

    old_game = square.current_game or {}

    google_sheets.finish_game_record(
        player_name=player.name,
        game_name=old_game.get('name', ''),
        review=review,
        status='reroll',
    )

    square.change_to_in_progress(new_game_dict)

    google_sheets.add_game_record(
        player_name=player.name,
        game_name=new_game_dict.get('name', ''),
        appid=new_game_dict.get('appid'),
        review='',
        status='',
        square_key=f'{row},{col}',
    )

    save_game(player, google_sheets)
    return True


# ──────────────────────────────────────────────────────────────────────────────
# Дроп — игра не пошла, клетка возвращается в opened
# ──────────────────────────────────────────────────────────────────────────────

def drop_square(
    player: Player,
    row: int,
    col: int,
    review: str,
    google_sheets,
) -> bool:
    """
    Дропнуть игру: записать dropped в Sheets,
    вернуть клетку в статус OPENED (можно роллить снова без траты токена).
    """
    square = player.field[row][col]
    if square.status != SquareStatus.IN_PROGRESS:
        return False

    game = square.current_game or {}

    google_sheets.finish_game_record(
        player_name=player.name,
        game_name=game.get('name', ''),
        review=review,
        status='dropped',
    )

    square.status = SquareStatus.OPENED
    square.mark = 'o'
    square.current_game = None
    square.close_reason = None

    save_game(player, google_sheets)
    return True


# ──────────────────────────────────────────────────────────────────────────────
# Закрытие клетки (completed)
# ──────────────────────────────────────────────────────────────────────────────

def close_square(
    player: Player,
    row: int,
    col: int,
    reason: CloseReason,
    review: str,
    google_sheets,
) -> bool:
    """
    Закрыть клетку как пройденную: клетка CLEARED, +3 токена.
    Обновляет запись in_progress в Sheets.
    """
    square = player.field[row][col]
    if square.status != SquareStatus.IN_PROGRESS:
        return False

    game = square.current_game or {}

    if not square.change_to_cleared(reason):
        return False

    if reason == CloseReason.COMPLETED:
        player.tokens += 3

    google_sheets.finish_game_record(
        player_name=player.name,
        game_name=game.get('name', ''),
        review=review,
        status=str(reason),
    )

    save_game(player, google_sheets)
    return True


# ──────────────────────────────────────────────────────────────────────────────
# Проверка победы
# ──────────────────────────────────────────────────────────────────────────────

def check_victory(player: Player) -> bool:
    """Победа — линия из 5 CLEARED клеток (строка, столбец или диагональ)."""
    cleared = lambda r, c: player.field[r][c].status == SquareStatus.CLEARED

    for row in range(5):
        if all(cleared(row, col) for col in range(5)):
            return True
    for col in range(5):
        if all(cleared(row, col) for row in range(5)):
            return True
    if all(cleared(i, i) for i in range(5)):
        return True
    if all(cleared(i, 4 - i) for i in range(5)):
        return True
    return False