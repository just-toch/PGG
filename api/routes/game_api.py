"""
Роуты игрового процесса.
"""
from fastapi import APIRouter, Depends, HTTPException
from api.deps_api import get_google_sheets
from api.schemas_api import PlayerOut, RollRequest, RollResult, ActivateRequest, RerollRequest, CloseRequest, SquareOut
from api.routes.players_api import _player_to_out
from utils.gsheets import GoogleSheets
from utils.game import activate_square, reroll_square, close_square, drop_square, check_victory, save_game, open_squares, load_game
from utils import player_db
from utils.db import get_games_for_roll, get_all_tags
from board.square_status import CloseReason, SquareStatus
from pydantic import BaseModel
import json
import sqlite3
from pathlib import Path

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
    db_path = Path(__file__).parent.parent / 'games.db'
    try:
        with sqlite3.connect(db_path) as conn:
            rows = conn.execute('SELECT name FROM genres_dict ORDER BY name').fetchall()
        return [r[0] for r in rows]
    except Exception as e:
        print(f'[meta_genres] Ошибка: {e}')
        return []


@router.post('/free_roll')
def free_roll(body: FreeRollRequest) -> RollResult:
    """Ролл без привязки к игроку — для FreeWheelScreen."""
    result = get_games_for_roll(body.roll_config)
    return RollResult(**result)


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


@router.post('/reload_games')
def reload_games(gs: GoogleSheets = Depends(get_google_sheets)):
    """Перечитать лист 'games' из Google Sheets (если изменили вручную)."""
    _ready(gs)
    gs.reload_games()
    return {'status': 'ok'}