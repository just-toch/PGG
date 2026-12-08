"""
Роуты игрового процесса.
"""
from fastapi import APIRouter, Depends, HTTPException
from api.deps_api import get_google_sheets
from api.schemas_api import PlayerOut, RollRequest, RollResult, ActivateRequest, RerollRequest, CloseRequest
from api.routes.players_api import _player_to_out
from utils.gsheets import GoogleSheets
from utils.game import activate_square, reroll_square, close_square, drop_square, save_game, open_squares, load_game
from utils import player_db
from utils.db import (
    get_games_for_roll, get_all_tags, get_all_genres, get_all_languages,
    get_all_categories, search_developers, search_publishers,
)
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

class FreeRollRequest(BaseModel):
    roll_config: dict


# ──────────────────────────────────────────────────────────────────────────────
# Статические роуты (должны быть ДО /{player_name}, иначе FastAPI их съедает)
# ──────────────────────────────────────────────────────────────────────────────

@router.get('/meta/tags')
def meta_tags() -> list[str]:
    """Все теги из БД (на русском языке)."""
    return get_all_tags()


@router.get('/meta/genres')
def meta_genres() -> list[str]:
    """Все жанры из БД (на английском языке)."""
    return get_all_genres()


@router.get('/meta/languages')
def meta_languages() -> list[str]:
    """Все языки из БД."""
    return get_all_languages()


@router.get('/meta/categories')
def meta_categories() -> list[str]:
    """Все категории Steam из БД."""
    return get_all_categories()


@router.get('/meta/search_developers')
def meta_search_developers(q: str = '', limit: int = 50) -> list[str]:
    """Поиск разработчиков по подстроке."""
    if not q.strip():
        return []
    return search_developers(q.strip(), limit)


@router.get('/meta/search_publishers')
def meta_search_publishers(q: str = '', limit: int = 50) -> list[str]:
    """Поиск издателей по подстроке."""
    if not q.strip():
        return []
    return search_publishers(q.strip(), limit)


@router.post('/free_roll')
def free_roll(body: FreeRollRequest) -> RollResult:
    """Ролл без привязки к игроку — для FreeWheelScreen."""
    result = get_games_for_roll(body.roll_config)
    return RollResult(**result)


@router.post('/reload_games')
def reload_games(gs: GoogleSheets = Depends(get_google_sheets)):
    """Перечитать лист 'games' из Google Sheets (если изменили вручную)."""
    _ready(gs)
    gs.reload_games()
    return {'status': 'ok'}


# ──────────────────────────────────────────────────────────────────────────────

def _load_player_or_404(player_name: str):
    player = load_game(player_name)
    if player is None:
        raise HTTPException(404, f'Игрок {player_name!r} не найден или нет сохранения')
    return player


def _ready(gs):
    if not gs.is_ready():
        raise HTTPException(503, 'Google Sheets ещё не подключён')


@router.get('/{player_name}')
def get_state(player_name: str, gs: GoogleSheets = Depends(get_google_sheets)) -> PlayerOut:
    _ready(gs)
    return _player_to_out(_load_player_or_404(player_name))


@router.get('/{player_name}/square_info')
def square_info(
    player_name: str,
    row: int,
    col: int,
    gs: GoogleSheets = Depends(get_google_sheets),
) -> SquareInfoResponse:
    _ready(gs)
    player = _load_player_or_404(player_name)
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
    _ready(gs)
    player = _load_player_or_404(player_name)
    all_info = gs.get_all_square_info()
    result = []
    for ri, row in enumerate(player.field):
        for ci, sq in enumerate(row):
            try:
                idx = int(sq.description)
                info = all_info[idx] if idx < len(all_info) else {'name': '', 'condition': ''}
            except (TypeError, ValueError):
                info = {'name': '', 'condition': ''}
            result.append({'row': ri, 'col': ci, 'name': info.get('name', ''), 'condition': info.get('condition', '')})
    return result


@router.post('/{player_name}/open')
def open_square(player_name: str, body: RollRequest, gs: GoogleSheets = Depends(get_google_sheets)) -> PlayerOut:
    _ready(gs)
    player = _load_player_or_404(player_name)
    sq = player.field[body.row][body.col]

    if sq.status != SquareStatus.AVAILABLE:
        raise HTTPException(400, f'Клетка ({body.row},{body.col}) недоступна для открытия')
    if player.tokens <= 0:
        raise HTTPException(400, 'Недостаточно токенов')

    player.tokens -= 1
    sq.change_to_opened()
    open_squares(sq, player)
    save_game(player)
    return _player_to_out(player)


@router.post('/{player_name}/roll')
def roll(player_name: str, body: RollRequest, gs: GoogleSheets = Depends(get_google_sheets)) -> RollResult:
    _ready(gs)
    player = _load_player_or_404(player_name)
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

    # Если фронт уже выбрал победителя первого колеса — передаём его в конфиг
    if body.selected:
        roll_config['selected'] = body.selected
        print(f'[roll] selected from frontend: {body.selected!r}')

    # Для type=date — передаём выбранную дату
    if body.selected_day is not None:
        roll_config['selected_day'] = body.selected_day
    if body.selected_month is not None:
        roll_config['selected_month'] = body.selected_month

    print(f'[roll] roll_config type={roll_config.get("type")}, selected={roll_config.get("selected")!r}')
    result = get_games_for_roll(roll_config)
    return RollResult(**result)


@router.post('/{player_name}/activate')
def activate(player_name: str, body: ActivateRequest, gs: GoogleSheets = Depends(get_google_sheets)) -> PlayerOut:
    _ready(gs)
    player = _load_player_or_404(player_name)
    ok, err = activate_square(player, body.row, body.col, body.game)
    if not ok:
        raise HTTPException(400, err)
    return _player_to_out(player)


@router.post('/{player_name}/reroll')
def reroll(player_name: str, body: RerollRequest, gs: GoogleSheets = Depends(get_google_sheets)) -> PlayerOut:
    _ready(gs)
    player = _load_player_or_404(player_name)
    ok = reroll_square(player, body.row, body.col, body.new_game, review=body.review)
    if not ok:
        sq = player.field[body.row][body.col]
        raise HTTPException(400, f'Нельзя сделать реролл для клетки со статусом {sq.status}')
    return _player_to_out(player)


@router.post('/{player_name}/drop')
def drop(player_name: str, body: DropRequest, gs: GoogleSheets = Depends(get_google_sheets)) -> PlayerOut:
    _ready(gs)
    player = _load_player_or_404(player_name)
    ok = drop_square(player, body.row, body.col, body.review)
    if not ok:
        sq = player.field[body.row][body.col]
        raise HTTPException(400, f'Нельзя дропнуть клетку со статусом {sq.status}')
    return _player_to_out(player)


@router.get('/{player_name}/square_history')
def square_history(player_name: str, row: int, col: int, gs: GoogleSheets = Depends(get_google_sheets)) -> list:
    _ready(gs)
    return player_db.get_records_by_square(player_name, f'{row},{col}')


@router.post('/{player_name}/close')
def close(player_name: str, body: CloseRequest, gs: GoogleSheets = Depends(get_google_sheets)) -> PlayerOut:
    _ready(gs)
    try:
        reason = CloseReason(body.reason)
    except ValueError:
        raise HTTPException(400, f'Неверная причина: {body.reason!r}. Допустимо: completed')

    if reason != CloseReason.COMPLETED:
        raise HTTPException(400, 'Для дропа используйте POST /drop')

    player = _load_player_or_404(player_name)
    ok = close_square(player, body.row, body.col, reason, body.review)
    if not ok:
        sq = player.field[body.row][body.col]
        raise HTTPException(400, f'Нельзя закрыть клетку со статусом {sq.status}')
    return _player_to_out(player)