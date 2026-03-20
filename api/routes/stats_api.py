"""
Роуты статистики.
"""
from fastapi import APIRouter, Depends, HTTPException
from api.deps_api import get_google_sheets
from api.schemas_api import PlayerStats, GameRecord, SquareOut
from utils.gsheets import GoogleSheets

router = APIRouter(prefix='/stats', tags=['stats'])


def _build_stats(name: str, gs: GoogleSheets) -> PlayerStats:
    records_raw = gs.get_player_records(name)
    player      = gs.load_game_from_cloud(name)
    records     = [GameRecord(**r) for r in records_raw]

    completed   = sum(1 for r in records if r.status == 'completed')
    dropped     = sum(1 for r in records if r.status == 'dropped')
    rerolled    = sum(1 for r in records if r.status == 'reroll')
    # Текущие игры — строки с пустым статусом
    in_progress = [r.game_name for r in records if r.status == '']

    field_out = None
    tokens    = None
    if player:
        tokens = player.tokens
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

    return PlayerStats(
        name=name,
        tokens=tokens,
        completed=completed,
        dropped=dropped,
        rerolled=rerolled,
        in_progress=in_progress,
        records=records,
        field=field_out,
    )


@router.get('/')
def all_stats(gs: GoogleSheets = Depends(get_google_sheets)) -> list[PlayerStats]:
    if not gs.is_ready():
        raise HTTPException(503, 'Google Sheets ещё не подключён')
    return [_build_stats(name, gs) for name in gs.get_player_names()]


@router.get('/{player_name}')
def player_stats(player_name: str, gs: GoogleSheets = Depends(get_google_sheets)) -> PlayerStats:
    if not gs.is_ready():
        raise HTTPException(503, 'Google Sheets ещё не подключён')
    if player_name not in gs.get_player_names():
        raise HTTPException(404, f'Игрок {player_name!r} не найден')
    return _build_stats(player_name, gs)
