"""
Роуты игрового процесса: ролл, активация, реролл, закрытие клетки.
"""
from fastapi import APIRouter, Depends, HTTPException
from api.deps import get_google_sheets
from api.schemas import (
    PlayerOut, RollRequest, RollResult,
    ActivateRequest, RerollRequest, CloseRequest, SquareOut,
)
from api.routes.players import _player_to_out
from utils.gsheets import GoogleSheets
from utils.game import (
    activate_square, reroll_square, close_square,
    check_victory, save_game,
)
from utils.db import get_games_for_roll
from board.square_status import CloseReason

router = APIRouter(prefix='/game', tags=['game'])


def _load_player_or_404(player_name: str, gs: GoogleSheets):
    player = gs.load_game_from_cloud(player_name)
    if player is None:
        raise HTTPException(404, f'Игрок {player_name!r} не найден или нет сохранения')
    return player


@router.get('/{player_name}')
def get_state(
    player_name: str,
    gs: GoogleSheets = Depends(get_google_sheets),
) -> PlayerOut:
    """Текущее состояние поля игрока."""
    if not gs.is_ready():
        raise HTTPException(503, 'Google Sheets ещё не подключён')
    return _player_to_out(_load_player_or_404(player_name, gs), gs)


@router.post('/{player_name}/roll')
def roll(
    player_name: str,
    body: RollRequest,
    gs: GoogleSheets = Depends(get_google_sheets),
) -> RollResult:
    """
    Получить список игр для клетки (opened или in_progress).
    Не меняет состояние — только возвращает варианты для колеса фортуны.
    """
    if not gs.is_ready():
        raise HTTPException(503, 'Google Sheets ещё не подключён')

    player = _load_player_or_404(player_name, gs)
    square = player.field[body.row][body.col]

    from board.square_status import SquareStatus
    if square.status not in (SquareStatus.OPENED, SquareStatus.IN_PROGRESS):
        raise HTTPException(400, f'Клетка ({body.row},{body.col}) недоступна для ролла')

    # Берём roll_config из условия клетки
    try:
        roll_config_str = gs.get_condition_by_index(int(square.description))
    except (ValueError, TypeError):
        roll_config_str = ''

    if not roll_config_str:
        raise HTTPException(400, 'У клетки нет условия ролла')

    import json
    try:
        roll_config = json.loads(roll_config_str)
    except json.JSONDecodeError:
        raise HTTPException(500, 'Некорректный формат roll_config в Google Sheets')

    result = get_games_for_roll(roll_config, limit=16)
    return RollResult(**result)


@router.post('/{player_name}/activate')
def activate(
    player_name: str,
    body: ActivateRequest,
    gs: GoogleSheets = Depends(get_google_sheets),
) -> PlayerOut:
    """
    Активировать клетку: зафиксировать выбранную игру, перевести в IN_PROGRESS.
    Тратит 1 токен (только при первом открытии из OPENED).
    """
    if not gs.is_ready():
        raise HTTPException(503, 'Google Sheets ещё не подключён')

    player = _load_player_or_404(player_name, gs)

    ok = activate_square(player, body.row, body.col, body.game, gs)
    if not ok:
        sq = player.field[body.row][body.col]
        from board.square_status import SquareStatus
        if player.tokens <= 0 and sq.status == SquareStatus.OPENED:
            raise HTTPException(400, 'Недостаточно токенов')
        raise HTTPException(400, f'Нельзя активировать клетку со статусом {sq.status}')

    return _player_to_out(player, gs)


@router.post('/{player_name}/reroll')
def reroll(
    player_name: str,
    body: RerollRequest,
    gs: GoogleSheets = Depends(get_google_sheets),
) -> PlayerOut:
    """
    Реролл: заменить текущую игру в клетке IN_PROGRESS.
    Старая игра записывается в статистику со статусом reroll.
    Токены не тратятся.
    """
    if not gs.is_ready():
        raise HTTPException(503, 'Google Sheets ещё не подключён')

    player = _load_player_or_404(player_name, gs)

    ok = reroll_square(player, body.row, body.col, body.new_game, gs)
    if not ok:
        sq = player.field[body.row][body.col]
        raise HTTPException(400, f'Нельзя сделать реролл для клетки со статусом {sq.status}')

    return _player_to_out(player, gs)


@router.post('/{player_name}/close')
def close(
    player_name: str,
    body: CloseRequest,
    gs: GoogleSheets = Depends(get_google_sheets),
) -> PlayerOut:
    """
    Закрыть клетку с причиной и отзывом.
    - completed: +3 токена, клетка CLEARED
    - dropped:   клетка CLEARED, токены не меняются
    Записывает финальную строку в Google Sheets.
    """
    if not gs.is_ready():
        raise HTTPException(503, 'Google Sheets ещё не подключён')

    try:
        reason = CloseReason(body.reason)
    except ValueError:
        raise HTTPException(400, f'Неверная причина закрытия: {body.reason!r}. '
                                 'Допустимо: completed, dropped')

    if reason == CloseReason.REROLL:
        raise HTTPException(400, 'Для реролла используйте POST /reroll')

    player = _load_player_or_404(player_name, gs)

    ok = close_square(player, body.row, body.col, reason, body.review, gs)
    if not ok:
        sq = player.field[body.row][body.col]
        raise HTTPException(400, f'Нельзя закрыть клетку со статусом {sq.status}')

    return _player_to_out(player, gs)


@router.post('/{player_name}/open')
def open_square(
    player_name: str,
    body: RollRequest,
    gs: GoogleSheets = Depends(get_google_sheets),
) -> PlayerOut:
    """
    Открыть клетку (available → opened), раскрыть соседей, потратить 1 токен.
    """
    if not gs.is_ready():
        raise HTTPException(503, 'Google Sheets ещё не подключён')

    from board.square_status import SquareStatus
    from utils.game import open_squares

    player = _load_player_or_404(player_name, gs)
    square = player.field[body.row][body.col]

    if square.status != SquareStatus.AVAILABLE:
        raise HTTPException(400, f'Клетка ({body.row},{body.col}) недоступна для открытия')

    if player.tokens <= 0:
        raise HTTPException(400, 'Недостаточно токенов')

    player.tokens -= 1
    square.change_to_opened()
    open_squares(square, player)
    save_game(player, gs)

    return _player_to_out(player, gs)

