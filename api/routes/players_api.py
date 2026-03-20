"""
Роуты игроков: список, смена активного игрока, новая игра / продолжить.
"""
from fastapi import APIRouter, Depends, HTTPException
from api.deps_api import get_google_sheets
from api.schemas_api import PlayerOut, NewGameRequest, SquareOut
from utils.gsheets import GoogleSheets
from utils.game import new_game, check_victory
from board.square_status import SquareStatus

router = APIRouter(prefix='/players', tags=['players'])


def _player_to_out(player, gs: GoogleSheets) -> PlayerOut:
    field_out = []
    for row in player.field:
        row_out = []
        for sq in row:
            row_out.append(SquareOut(
                row=sq.row,
                column=sq.column,
                name=sq.name,
                description=sq.description,
                status=str(sq.status),
                mark=sq.mark,
                current_game=sq.current_game,
                close_reason=str(sq.close_reason) if sq.close_reason else None,
            ))
        field_out.append(row_out)
    return PlayerOut(
        name=player.name,
        tokens=player.tokens,
        field=field_out,
        victory=check_victory(player),
    )


@router.get('/')
def list_players(gs: GoogleSheets = Depends(get_google_sheets)) -> list[str]:
    """Список всех игроков (имена листов в Google Sheets)."""
    return gs.get_player_names()


@router.post('/start')
def start_or_continue(
    body: NewGameRequest,
    gs: GoogleSheets = Depends(get_google_sheets),
) -> PlayerOut:
    """
    Начать или продолжить игру для игрока.
    Если игрок новый — создаём лист и новую игру.
    Если уже есть сохранение — загружаем его.
    Если лист есть, но сохранения нет — создаём новую игру.
    """
    if not gs.is_ready():
        raise HTTPException(503, 'Google Sheets ещё не подключён, подождите пару секунд')

    name = body.player_name.strip()
    if not name:
        raise HTTPException(400, 'Имя игрока не может быть пустым')

    is_new = gs.create_player_worksheet(name)

    if is_new:
        player = new_game(name, gs)
    else:
        player = gs.load_game_from_cloud(name)
        if player is None:
            player = new_game(name, gs)

    return _player_to_out(player, gs)
