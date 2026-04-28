"""
gsheets.py — только лист 'games' (клетки поля).

Данные игроков перенесены в SQLite (player_db.py).
Этот модуль читает только служебный лист 'games':
  col A — название клетки
  col B — человекочитаемое условие
  col C — JSON roll_config
"""

from queue import Queue
from threading import Thread

import gspread


class GoogleSheets:
    def __init__(self):
        self._names_cache: list[str] | None = None
        self._human_conditions_cache: list[str] | None = None
        self._conditions_cache: list[str] | None = None
        self.gc = None
        self.sh = None
        print('Начинаю авторизацию Google Sheets')
        self._connect()

    def _connect(self):
        def _thread():
            gc = gspread.service_account(filename='credentials.json')
            self.sh = gc.open('pgg test')
            self.gc = gc
            # Сразу прогреваем кэш — один раз при старте
            self.get_conditions()
            self._get_names()
            self._get_human_conditions()
            print('Google Sheets: авторизация завершена, данные загружены')
        Thread(target=_thread, daemon=True).start()

    def is_ready(self) -> bool:
        return self.sh is not None

    # ──────────────────────────────────────────────
    # Внутренние методы с кэшом
    # ──────────────────────────────────────────────

    def _get_col(self, col: int) -> list[str]:
        """Читаем колонку листа 'games'. Результат хранится вечно — лист меняется редко."""
        ws = self.sh.worksheet('games')
        return ws.col_values(col)

    def _get_names(self) -> list[str]:
        if self._names_cache is None:
            self._names_cache = self._get_col(1)
        return self._names_cache

    def _get_human_conditions(self) -> list[str]:
        if self._human_conditions_cache is None:
            self._human_conditions_cache = self._get_col(2)
        return self._human_conditions_cache

    def get_conditions(self) -> list[str]:
        if self._conditions_cache is None:
            self._conditions_cache = self._get_col(3)
        return self._conditions_cache

    # ──────────────────────────────────────────────
    # Публичный API
    # ──────────────────────────────────────────────

    def get_condition_by_index(self, index: int) -> str:
        conditions = self.get_conditions()
        return conditions[index] if 0 <= index < len(conditions) else ''

    def get_square_info(self, index: int) -> dict:
        names = self._get_names()
        conditions = self._get_human_conditions()
        return {
            'name':      names[index]      if 0 <= index < len(names)      else '',
            'condition': conditions[index] if 0 <= index < len(conditions) else '',
        }

    def get_all_square_info(self) -> list[dict]:
        names = self._get_names()
        conditions = self._get_human_conditions()
        count = max(len(names), len(conditions))
        return [
            {
                'index':     i,
                'name':      names[i]      if i < len(names)      else '',
                'condition': conditions[i] if i < len(conditions) else '',
            }
            for i in range(count)
        ]

    def get_names_count(self) -> int:
        return len(self._get_names())

    def reload_games(self):
        """Принудительно перечитать лист 'games' из Sheets (если изменили вручную)."""
        self._names_cache = None
        self._human_conditions_cache = None
        self._conditions_cache = None
        self._get_names()
        self._get_human_conditions()
        self.get_conditions()
        print('Google Sheets: данные листа games перезагружены')
