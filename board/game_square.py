from .square_status import SquareStatus


class GameSquare:

    def __init__(self, column, row, name, description):
        self.column = column
        self.row = row
        self.name = name
        self.description = description
        self.status = SquareStatus.CLOSED
        self.mark = 'x'
        self.current_game = None   # dict с полями игры пока клетка IN_PROGRESS
        self.close_reason = None   # CloseReason последнего закрытия

    def start_position(self):
        self.status = SquareStatus.CLEARED
        self.mark = '!!'
        self.name = 0
        self.description = 0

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

    def save(self):
        return {
            'row': self.row,
            'column': self.column,
            'name': self.name,
            'description': self.description,
            'status': self.status,
            'mark': self.mark,
            'current_game': self.current_game,
            'close_reason': self.close_reason,
        }