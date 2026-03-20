"""
Зависимости FastAPI — Google Sheets синглтон.
Инициализируется один раз при старте, переиспользуется во всех запросах.
"""
from functools import lru_cache
from utils.gsheets import GoogleSheets


@lru_cache(maxsize=1)
def get_google_sheets() -> GoogleSheets:
    return GoogleSheets()
