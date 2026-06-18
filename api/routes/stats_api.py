"""
Роуты статистики.
"""
from fastapi import APIRouter, Depends, HTTPException
from utils.game import new_game, check_victory, load_game, count_bingo
from api.deps_api import get_google_sheets
from api.schemas_api import PlayerStats, GameRecord, SquareOut
from utils.gsheets import GoogleSheets
from utils import player_db

router = APIRouter(prefix='/stats', tags=['stats'])


def _build_stats_from_data(name: str, records_raw: list, player) -> PlayerStats:
    records = [GameRecord(**r) for r in records_raw]

    completed   = sum(1 for r in records if r.status == 'completed')
    dropped     = sum(1 for r in records if r.status == 'dropped')
    rerolled    = sum(1 for r in records if r.status == 'reroll')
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
                    difficulty=getattr(sq, 'difficulty', 'hard'),
                    status=str(sq.status),
                    mark=sq.mark,
                    current_game=sq.current_game,
                    close_reason=str(sq.close_reason) if sq.close_reason else None,
                ))
            field_out.append(row_out)
    bingo_count = count_bingo(player) if player else 0

    return PlayerStats(
        name=name,
        tokens=tokens,
        completed=completed,
        dropped=dropped,
        rerolled=rerolled,
        in_progress=in_progress,
        records=records,
        field=field_out,
        bingo_count=bingo_count,
    )


@router.get('/')
def all_stats(gs: GoogleSheets = Depends(get_google_sheets)) -> list[PlayerStats]:
    if not gs.is_ready():
        raise HTTPException(503, 'Google Sheets ещё не подключён')
    all_data = player_db.get_all_players_stats()
    return [_build_stats_from_data(e['name'], e['records'], e['player']) for e in all_data]


@router.get('/{player_name}')
def player_stats(player_name: str, gs: GoogleSheets = Depends(get_google_sheets)) -> PlayerStats:
    if not gs.is_ready():
        raise HTTPException(503, 'Google Sheets ещё не подключён')
    if not player_db.player_exists(player_name):
        raise HTTPException(404, f'Игрок {player_name!r} не найден')
    records = player_db.get_records(player_name)
    player  = player_db.load_player(player_name)
    return _build_stats_from_data(player_name, records, player)