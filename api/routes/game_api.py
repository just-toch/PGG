"""
Роуты игрового процесса.
"""
from fastapi import APIRouter, Depends, HTTPException
from api.deps_api import get_google_sheets
from api.schemas_api import PlayerOut, RollRequest, RollResult, ActivateRequest, RerollRequest, CloseRequest, SquareOut
from api.routes.players_api import _player_to_out
from utils.gsheets import GoogleSheets
from utils.game import activate_square, reroll_square, close_square, drop_square, check_victory, save_game, open_squares
from utils.db import get_games_for_roll
from board.square_status import CloseReason, SquareStatus
from pydantic import BaseModel
import json

router = APIRouter(prefix='/game', tags=['game'])


class DropRequest(BaseModel):
    row: int
    col: int
    review: str = ''

class SquareInfoResponse(BaseModel):
    name: str
    condition: str


def _load_player_or_404(player_name: str, gs: GoogleSheets):
    player = gs.load_game_from_cloud(player_name)
    if player is None:
        raise HTTPException(404, f'Игрок {player_name!r} не найден или нет сохранения')
    return player


def _ready(gs):
    if not gs.is_ready():
        raise HTTPException(503, 'Google Sheets ещё не подключён')


@router.get('/{player_name}')
def get_state(player_name: str, gs: GoogleSheets = Depends(get_google_sheets)) -> PlayerOut:
    _ready(gs)
    return _player_to_out(_load_player_or_404(player_name, gs), gs)


@router.get('/{player_name}/square_info')
def square_info(
    player_name: str,
    row: int,
    col: int,
    gs: GoogleSheets = Depends(get_google_sheets),
) -> SquareInfoResponse:
    """Название (col A) и условие (col B) клетки из листа games."""
    _ready(gs)
    player = _load_player_or_404(player_name, gs)
    sq = player.field[row][col]
    try:
        info = gs.get_square_info(int(sq.description))
    except Exception:
        info = {'name': '', 'condition': ''}
    return SquareInfoResponse(**info)


@router.get('/{player_name}/all_square_info')
def all_square_info(
    player_name: str,
    gs: GoogleSheets = Depends(get_google_sheets),
) -> list:
    """
    Вернуть название и условие для всех клеток поля одним запросом.
    Ответ: [{row, col, name, condition}, ...]
    """
    _ready(gs)
    player = _load_player_or_404(player_name, gs)
    all_info = gs.get_all_square_info()
    result = []
    for ri, row in enumerate(player.field):
        for ci, sq in enumerate(row):
            try:
                idx = int(sq.description)
                info = all_info[idx] if idx < len(all_info) else {'name':'','condition':''}
            except (TypeError, ValueError):
                info = {'name':'','condition':''}
            result.append({
                'row': ri, 'col': ci,
                'name': info.get('name',''),
                'condition': info.get('condition',''),
            })
    return result


@router.post('/{player_name}/open')
def open_square(player_name: str, body: RollRequest, gs: GoogleSheets = Depends(get_google_sheets)) -> PlayerOut:
    """Открыть клетку (available → opened), потратить токен."""
    _ready(gs)
    player = _load_player_or_404(player_name, gs)
    sq = player.field[body.row][body.col]

    if sq.status != SquareStatus.AVAILABLE:
        raise HTTPException(400, f'Клетка ({body.row},{body.col}) недоступна для открытия')
    if player.tokens <= 0:
        raise HTTPException(400, 'Недостаточно токенов')

    player.tokens -= 1
    sq.change_to_opened()
    open_squares(sq, player)
    save_game(player, gs)
    return _player_to_out(player, gs)


@router.post('/{player_name}/roll')
def roll(player_name: str, body: RollRequest, gs: GoogleSheets = Depends(get_google_sheets)) -> RollResult:
    """Получить список игр для клетки."""
    _ready(gs)
    player = _load_player_or_404(player_name, gs)
    sq = player.field[body.row][body.col]

    if sq.status not in (SquareStatus.OPENED, SquareStatus.IN_PROGRESS):
        raise HTTPException(400, f'Клетка ({body.row},{body.col}) недоступна для ролла')

    try:
        roll_config_str = gs.get_condition_by_index(int(sq.description))
    except (ValueError, TypeError):
        roll_config_str = ''

    if not roll_config_str:
        raise HTTPException(400, 'У клетки нет условия ролла')

    try:
        roll_config = json.loads(roll_config_str)
    except json.JSONDecodeError:
        raise HTTPException(500, 'Некорректный формат roll_config в Google Sheets')

    result = get_games_for_roll(roll_config, limit=16)
    return RollResult(**result)


@router.post('/{player_name}/activate')
def activate(player_name: str, body: ActivateRequest, gs: GoogleSheets = Depends(get_google_sheets)) -> PlayerOut:
    """Зафиксировать выбранную игру → IN_PROGRESS. Пишет запись в Sheets."""
    _ready(gs)
    player = _load_player_or_404(player_name, gs)

    ok, err = activate_square(player, body.row, body.col, body.game, gs)
    if not ok:
        raise HTTPException(400, err)
    return _player_to_out(player, gs)


@router.post('/{player_name}/reroll')
def reroll(player_name: str, body: RerollRequest, gs: GoogleSheets = Depends(get_google_sheets)) -> PlayerOut:
    """Реролл: заменить игру, старую пометить как reroll."""
    _ready(gs)
    player = _load_player_or_404(player_name, gs)

    ok = reroll_square(player, body.row, body.col, body.new_game, gs, review=body.review)
    if not ok:
        sq = player.field[body.row][body.col]
        raise HTTPException(400, f'Нельзя сделать реролл для клетки со статусом {sq.status}')
    return _player_to_out(player, gs)


@router.post('/{player_name}/drop')
def drop(player_name: str, body: DropRequest, gs: GoogleSheets = Depends(get_google_sheets)) -> PlayerOut:
    """Дроп: записать dropped, вернуть клетку в opened."""
    _ready(gs)
    player = _load_player_or_404(player_name, gs)

    ok = drop_square(player, body.row, body.col, body.review, gs)
    if not ok:
        sq = player.field[body.row][body.col]
        raise HTTPException(400, f'Нельзя дропнуть клетку со статусом {sq.status}')
    return _player_to_out(player, gs)


@router.get('/{player_name}/square_history')
def square_history(
    player_name: str,
    row: int,
    col: int,
    gs: GoogleSheets = Depends(get_google_sheets),
) -> list:
    """История игр для конкретной клетки (по square_key)."""
    _ready(gs)
    key = f'{row},{col}'
    records = gs.get_player_records(player_name)
    return [r for r in records if r.get('square_key') == key]


@router.post('/{player_name}/close')
def close(player_name: str, body: CloseRequest, gs: GoogleSheets = Depends(get_google_sheets)) -> PlayerOut:
    """Закрыть клетку как пройденную (+3 токена)."""
    _ready(gs)
    try:
        reason = CloseReason(body.reason)
    except ValueError:
        raise HTTPException(400, f'Неверная причина: {body.reason!r}. Допустимо: completed')

    if reason != CloseReason.COMPLETED:
        raise HTTPException(400, 'Для дропа используйте POST /drop')

    player = _load_player_or_404(player_name, gs)
    ok = close_square(player, body.row, body.col, reason, body.review, gs)
    if not ok:
        sq = player.field[body.row][body.col]
        raise HTTPException(400, f'Нельзя закрыть клетку со статусом {sq.status}')
    return _player_to_out(player, gs)