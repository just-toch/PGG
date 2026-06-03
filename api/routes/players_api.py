"""
Роуты игроков: список, смена активного игрока, новая игра / продолжить.
"""
from fastapi import APIRouter, Depends, HTTPException
from api.deps_api import get_google_sheets
from api.schemas_api import PlayerOut, NewGameRequest, SquareOut
from utils.gsheets import GoogleSheets
from utils.game import new_game, check_victory, load_game
from utils import player_db

router = APIRouter(prefix='/players', tags=['players'])

print("NEW CODE VERSION 123")

def _player_to_out(player) -> PlayerOut:
    field_out = []
    for row in player.field:
        row_out = []
        for sq in row:
            row_out.append(SquareOut(
                row=sq.row,
                column=sq.column,
                name=sq.name,
                description=sq.description,
                difficulty=getattr(sq, 'difficulty', 'hard'),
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
def list_players() -> list[str]:
    """Список всех игроков из SQLite."""
    return player_db.get_player_names()


@router.post('/start')
def start_or_continue(
    body: NewGameRequest,
    gs: GoogleSheets = Depends(get_google_sheets),
) -> PlayerOut:
    if not gs.is_ready():
        raise HTTPException(503, 'Google Sheets ещё не подключён, подождите пару секунд')

    name = body.player_name.strip().lower()
    if not name:
        raise HTTPException(400, 'Имя игрока не может быть пустым')

    is_new = not player_db.player_exists(name)

    if is_new:
        player = new_game(name, gs)
    else:
        player = load_game(name)
        if player is None:
            player = new_game(name, gs)
            is_new = True

    out = _player_to_out(player)
    out.is_new = is_new
    return out