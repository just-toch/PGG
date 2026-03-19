from queue import Queue
from threading import Thread

import gspread
import json

from board import GameSquare, Player

# Колонки в листе игрока (Google Sheets)
# A(1): название игры
# B(2): текст отзыва
# C(3): статус закрытия  (completed / dropped / reroll)
# D(4): appid игры
# Z1000 (col 26): JSON-сохранение состояния игры

COL_GAME_NAME  = 1
COL_REVIEW     = 2
COL_STATUS     = 3
COL_APPID      = 4
COL_SAVE       = 26
ROW_SAVE       = 1000


class GoogleSheets:
    def __init__(self):
        self.players_cache = {}
        self.worksheet_list_cache = None
        self.conditions_cache = None   # кэш условий клеток (лист 'games', col 2)
        self.gc = None
        self.sh = None
        print('Начинаю авторизацию')
        self.connect_to_google()

    # ──────────────────────────────────────────────
    # Подключение
    # ──────────────────────────────────────────────

    def connect_to_google(self):
        def connect_thread(q: Queue):
            gc_inner = gspread.service_account(filename='credentials.json')
            sh_inner = gc_inner.open('pgg test')
            self.gc = gc_inner
            self.sh = sh_inner
            print('Авторизация завершена')
        q = Queue()
        Thread(target=connect_thread, daemon=True, args=(q,)).start()

    def is_ready(self) -> bool:
        return self.sh is not None

    # ──────────────────────────────────────────────
    # Игроки
    # ──────────────────────────────────────────────

    def get_worksheet_list(self):
        """Все листы кроме первого (первый — служебный 'games')."""
        if self.worksheet_list_cache is None:
            self.worksheet_list_cache = self.sh.worksheets()
        return self.worksheet_list_cache

    def get_player_names(self) -> list[str]:
        """Список имён всех игроков (все листы кроме 'games')."""
        return [ws.title for ws in self.get_worksheet_list() if ws.title != 'games']

    def create_player_worksheet(self, name: str) -> bool:
        """Создать лист для нового игрока. Возвращает True если создан, False если уже был."""
        try:
            self.sh.worksheet(name.lower())
            return False
        except gspread.WorksheetNotFound:
            self.sh.add_worksheet(title=name.lower(), rows=ROW_SAVE, cols=COL_SAVE)
            self.worksheet_list_cache = None   # сбросить кэш
            return True

    # ──────────────────────────────────────────────
    # Сохранение / загрузка игры
    # ──────────────────────────────────────────────

    def save_to_cloud(self, name: str, data: dict):
        worksheet = self.sh.worksheet(name.lower())
        worksheet.update_cell(ROW_SAVE, COL_SAVE, json.dumps(data, ensure_ascii=False))

    def load_game_from_cloud(self, name: str) -> Player | None:
        try:
            worksheet = self.sh.worksheet(name.lower())
            raw = worksheet.cell(ROW_SAVE, COL_SAVE).value
            if not raw:
                return None
            data = json.loads(raw)
            player = Player.load_from_data(data)
            return player
        except (gspread.WorksheetNotFound, TypeError, json.JSONDecodeError):
            return None

    # ──────────────────────────────────────────────
    # Отзывы и статистика
    # ──────────────────────────────────────────────

    def add_game_record(
        self,
        player_name: str,
        game_name: str,
        appid: int | None,
        review: str,
        status: str,          # CloseReason value: completed / dropped / reroll
    ):
        """
        Записать строку в лист игрока:
          col A — название игры
          col B — текст отзыва
          col C — статус (completed / dropped / reroll)
          col D — appid
        """
        worksheet = self.sh.worksheet(player_name.lower())
        # Определяем первую пустую строку по колонке A
        values = worksheet.col_values(COL_GAME_NAME)
        next_row = len(values) + 1
        worksheet.update(
            f'A{next_row}:D{next_row}',
            [[game_name, review, status, appid or '']],
        )

    def get_player_records(self, player_name: str) -> list[dict]:
        """
        Вернуть все записи игрока как список словарей:
          [{game_name, review, status, appid}, ...]
        """
        try:
            worksheet = self.sh.worksheet(player_name.lower())
            rows = worksheet.get('A1:D999')
            return [
                {
                    'game_name': row[0] if len(row) > 0 else '',
                    'review':    row[1] if len(row) > 1 else '',
                    'status':    row[2] if len(row) > 2 else '',
                    'appid':     int(row[3]) if len(row) > 3 and row[3] else None,
                }
                for row in rows
            ]
        except gspread.WorksheetNotFound:
            return []

    def get_all_players_stats(self) -> list[dict]:
        """
        Вернуть статистику всех игроков для экрана статистики:
          [{name, records: [...], game_state: Player | None}, ...]
        """
        result = []
        for name in self.get_player_names():
            player = self.load_game_from_cloud(name)
            records = self.get_player_records(name)
            result.append({
                'name': name,
                'records': records,
                'player': player,
            })
        return result

    # ──────────────────────────────────────────────
    # Условия клеток (кэш при старте)
    # ──────────────────────────────────────────────

    def get_conditions(self) -> list[str]:
        """
        Загрузить и закэшировать все условия клеток из листа 'games' (col C).
        Вызывается один раз при старте FastAPI.
        """
        if self.conditions_cache is None:
            self.conditions_cache = self.get_column('games', 3)
        return self.conditions_cache

    def get_condition_by_index(self, index: int) -> str:
        conditions = self.get_conditions()
        if 0 <= index < len(conditions):
            return conditions[index]
        return ''

    # ──────────────────────────────────────────────
    # Вспомогательные
    # ──────────────────────────────────────────────

    def get_column(self, worksheet_name: str, column_number: int) -> list[str]:
        worksheet = self.sh.worksheet(worksheet_name)
        return worksheet.col_values(column_number)