"""
Зависимости FastAPI — клетки поля.
Обычный запрос → Google Sheets (синглтон).
Запрос через /archive_<год> → CSV из data/archive_<год>/.
"""
import csv
from functools import lru_cache

from fastapi import HTTPException

from utils.gsheets import GoogleSheets
from utils.player_db import archive_year, archive_dir


class CsvSheets(GoogleSheets):
    """Тот же интерфейс, что у GoogleSheets, но колонки читаются из CSV-копии листа 'games'."""

    def __init__(self, path):
        # super().__init__ не вызываем — он подключается к Google
        with open(path, encoding='utf-8-sig', newline='') as f:
            self._rows = list(csv.reader(f))
        self._names_cache = None
        self._human_conditions_cache = None
        self._conditions_cache = None
        self._difficulties_cache = None

    def is_ready(self) -> bool:
        return True

    def _get_col(self, col: int) -> list[str]:
        values = [row[col - 1] if len(row) >= col else '' for row in self._rows]
        # как gspread.col_values: хвостовые пустые ячейки отбрасываются
        while values and not values[-1]:
            values.pop()
        return values


@lru_cache(maxsize=1)
def _live_sheets() -> GoogleSheets:
    return GoogleSheets()


@lru_cache
def _archive_sheets(year: str) -> CsvSheets:
    return CsvSheets(archive_dir(year) / f'cells_{year}.csv')


def get_google_sheets() -> GoogleSheets:
    return _live_sheets()
