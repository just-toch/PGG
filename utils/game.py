import json
from random import randrange

from board import GameSquare, Player
from board.square_status import SquareStatus, CloseReason
from utils import player_db


# ──────────────────────────────────────────────────────────────────────────────
# Генерация поля
# ──────────────────────────────────────────────────────────────────────────────

def generate_game_field(game_field: list, google_sheets) -> list:
    """
    Заполнить поле 5×5 случайными клетками из листа 'games'.
    name и description клетки хранят индекс строки в листе 'games'.
    """
    count = google_sheets.get_names_count()
    indexes = list(range(count))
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
    player = Player(player_name.lower(), [], 3)
    generate_game_field(player.field, google_sheets)
    player.field[2][2].start_position()
    open_squares(player.field[2][2], player)
    player_db.create_player(player_name)
    save_game(player)
    return player


# ──────────────────────────────────────────────────────────────────────────────
# Ролл игр для клетки
# ──────────────────────────────────────────────────────────────────────────────

def roll_games_for_square(square: GameSquare, google_sheets, limit: int = 16) -> list[dict]:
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
    player.tokens += 3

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
        player.tokens += 3

    player_db.finish_record(player.name, game.get('name', ''), review, str(reason))
    save_game(player)
    return True


# ──────────────────────────────────────────────────────────────────────────────
# Проверка победы
# ──────────────────────────────────────────────────────────────────────────────

def check_victory(player: Player) -> bool:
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
