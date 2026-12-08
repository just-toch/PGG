"""
gsheets.py — клетки поля из локального файла cells_2026.csv (раньше — Google Sheets).

Колонки:
  A — название клетки
  B — человекочитаемое условие
  C — JSON roll_config
  D — сложность: easy / medium / hard / start

Имя класса оставлено прежним, чтобы не менять остальной код.
"""
import csv
from pathlib import Path

CELLS_PATH = Path(__file__).parent.parent / 'data' / 'archive_2026' / 'cells_2026.csv'


class GoogleSheets:
    def __init__(self):
        self.reload_games()

    def reload_games(self):
        """Перечитать файл. Номер строки = индекс клетки, поэтому строки не пропускаем."""
        with open(CELLS_PATH, encoding='utf-8-sig', newline='') as f:
            self._rows = [(row + [''] * 4)[:4] for row in csv.reader(f)]
        print(f'Клетки загружены из {CELLS_PATH.name}: {len(self._rows)} строк')

    def is_ready(self) -> bool:
        return True

    def get_conditions(self) -> list[str]:
        return [row[2] for row in self._rows]

    def get_condition_by_index(self, index: int) -> str:
        return self._rows[index][2] if 0 <= index < len(self._rows) else ''

    def get_square_info(self, index: int) -> dict:
        name, condition = self._rows[index][:2] if 0 <= index < len(self._rows) else ('', '')
        return {'name': name, 'condition': condition}

    def get_all_square_info(self) -> list[dict]:
        return [{'index': i, 'name': row[0], 'condition': row[1]} for i, row in enumerate(self._rows)]

    def get_names_count(self) -> int:
        return len(self._rows)

    def get_indexes_by_difficulty(self) -> dict[str, list[int]]:
        result: dict[str, list[int]] = {'easy': [], 'medium': [], 'hard': [], 'start': []}
        for i, row in enumerate(self._rows):
            difficulty = row[3].strip().lower()
            result[difficulty if difficulty in result else 'hard'].append(i)
        return result