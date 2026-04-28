from enum import StrEnum


class SquareStatus(StrEnum):
    CLOSED = 'closed'
    AVAILABLE = 'available'
    OPENED = 'opened'
    IN_PROGRESS = 'in_progress'
    CLEARED = 'cleared'
    DROPPED = 'dropped'   # игра брошена, клетка закрыта навсегда


class CloseReason(StrEnum):
    COMPLETED = 'completed'    # игра пройдена
    DROPPED = 'dropped'        # игра брошена
    REROLL = 'reroll'          # не подходит по техническим причинам
