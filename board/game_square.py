from .square_status import SquareStatus


class GameSquare:

    def __init__(self, column, row, name, description, difficulty: str = 'hard'):
        self.column = column
        self.row = row
        self.name = name
        self.description = description
        self.difficulty = difficulty   # 'easy' / 'medium' / 'hard' / 'start'
        self.status = SquareStatus.CLOSED
        self.mark = 'x'
        self.current_game = None   # dict с полями игры пока клетка IN_PROGRESS
        self.close_reason = None   # CloseReason последнего закрытия

    def start_position(self):
        """Стартовая клетка: сразу открыта для ролла, name/description сохраняются."""
        self.status = SquareStatus.OPENED
        self.mark = 'o'
        # name и description не обнуляем — нужны для roll_config

    def coordinates(self):
        return f'{self.row}{self.column}'

    def data(self):
        return int(self.name), int(self.description)

    def change_to_available(self):
        if self.status == SquareStatus.CLOSED:
            self.status = SquareStatus.AVAILABLE
            self.mark = 'a'

    def change_to_opened(self):
        if self.status == SquareStatus.AVAILABLE:
            self.status = SquareStatus.OPENED
            self.mark = 'o'

    def change_to_in_progress(self, game: dict):
        """
        Активировать клетку: зафиксировать выбранную игру.
        Допустимо из OPENED или при рероле из IN_PROGRESS.
        """
        if self.status not in (SquareStatus.OPENED, SquareStatus.IN_PROGRESS):
            return False
        self.status = SquareStatus.IN_PROGRESS
        self.mark = '~'
        self.current_game = game
        self.close_reason = None
        return True

    def change_to_cleared(self, reason=None):
        """
        Закрыть клетку (пройдена или брошена).
        reason — CloseReason.COMPLETED или CloseReason.DROPPED.
        """
        if self.status != SquareStatus.IN_PROGRESS:
            return False
        self.status = SquareStatus.CLEARED
        self.mark = '!!'
        self.close_reason = reason
        return True

    def tokens_reward(self) -> int:
        """Количество токенов за закрытие клетки (completed или drop)."""
        return {'start': 5, 'easy': 2, 'medium': 3, 'hard': 4}.get(self.difficulty, 3)

    def save(self):
        return {
            'row': self.row,
            'column': self.column,
            'name': self.name,
            'description': self.description,
            'difficulty': self.difficulty,
            'status': self.status,
            'mark': self.mark,
            'current_game': self.current_game,
            'close_reason': self.close_reason,
        }