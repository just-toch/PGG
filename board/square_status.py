from enum import StrEnum


class SquareStatus(StrEnum):
    CLOSED = 'closed'
    AVAILABLE = 'available'
    OPENED = 'opened'
    IN_PROGRESS = 'in_progress'
    CLEARED = 'cleared'


class CloseReason(StrEnum):
    COMPLETED = 'completed'
    DROPPED = 'dropped'
    REROLL = 'reroll'
