"""
Pydantic-схемы запросов и ответов.
"""
from pydantic import BaseModel
from typing import Any


# ──────────────────────────────────────────────────────────────────────────────
# Игра (из БД)
# ──────────────────────────────────────────────────────────────────────────────

class GameCard(BaseModel):
    appid: int
    name: str
    price_usd: float | None
    short_description: str | None
    header_image: str | None
    release_year: int | None
    release_month: int | None
    release_day: int | None
    total_reviews: int | None
    review_percent: int | None
    hltb_id: int | None
    hltb_main: float | None
    hltb_extra: float | None
    hltb_completion: float | None


# ──────────────────────────────────────────────────────────────────────────────
# Клетка поля
# ──────────────────────────────────────────────────────────────────────────────

class SquareOut(BaseModel):
    row: int
    column: int
    name: Any                   # индекс условия в листе games
    description: Any
    difficulty: str             # easy / medium / hard / start
    status: str                 # closed / available / opened / in_progress / cleared
    mark: str
    current_game: dict | None   # GameCard-поля если in_progress
    close_reason: str | None


# ──────────────────────────────────────────────────────────────────────────────
# Игрок
# ──────────────────────────────────────────────────────────────────────────────

class PlayerOut(BaseModel):
    name: str
    tokens: int
    field: list[list[SquareOut]]
    victory: bool
    is_new: bool = False


# ──────────────────────────────────────────────────────────────────────────────
# Ролл
# ──────────────────────────────────────────────────────────────────────────────

class RollResult(BaseModel):
    type: str                           # auto / preset_list / preset_manual / developer_roll / ...
    rolls: list[dict]                   # [{games: [...], game_names: [...], note: ...}]
    pre_wheel: list[dict] | None = None # для developer_roll/publisher_roll — список {name} для первого колеса
    selected: str | None = None         # победитель первого колеса (выбранный на бэке)


# ──────────────────────────────────────────────────────────────────────────────
# Запросы
# ──────────────────────────────────────────────────────────────────────────────

class NewGameRequest(BaseModel):
    player_name: str

class ActivateRequest(BaseModel):
    row: int
    col: int
    game: dict                          # GameCard-поля выбранной игры

class RerollRequest(BaseModel):
    row: int
    col: int
    new_game: dict
    review: str = ''

class CloseRequest(BaseModel):
    row: int
    col: int
    reason: str                         # completed / dropped / reroll
    review: str = ''

class RollRequest(BaseModel):
    row: int
    col: int
    selected: str | None = None       # выбранный победитель первого колеса (developer/publisher)
    selected_day: int | None = None   # для type=date: выбранный день (1–31)
    selected_month: int | None = None # для type=date: выбранный месяц (1–12)


# ──────────────────────────────────────────────────────────────────────────────
# Статистика
# ──────────────────────────────────────────────────────────────────────────────

class GameRecord(BaseModel):
    id: int = 0
    game_name: str
    review: str
    status: str        # completed / dropped / reroll / '' (in_progress)
    appid: int | None
    square_key: str = ''  # "row,col"
    created_at: str | None = None  # момент активации клетки
    updated_at: str | None = None  # момент завершения (completed/dropped/reroll) — используется лентой активности

class PlayerStats(BaseModel):
    name: str
    tokens: int | None
    completed: int
    dropped: int
    rerolled: int
    in_progress: list[str]      # названия игр сейчас в процессе
    records: list[GameRecord]
    field: list[list[SquareOut]] | None
    bingo_count: int = 0