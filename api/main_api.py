"""
Точка входа FastAPI.

Запуск локально:
    uvicorn api.main_api:app --reload --port 8000

Запуск на сервере (через systemd):
    uvicorn api.main_api:app --host 0.0.0.0 --port 8000 --workers 1
"""
import re
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.deps_api import get_google_sheets
from api.routes import players_api, game_api, stats_api
from utils.player_db import init_db, archive_year


@asynccontextmanager
async def lifespan(app: FastAPI):
    # SQLite — создаём таблицы если нет
    init_db()
    # Google Sheets — подключение идёт в фоне (только лист 'games')
    get_google_sheets()
    yield


app = FastAPI(
    title='PGG API',
    version='2.0.0',
    lifespan=lifespan,
)


class ArchiveMiddleware:
    """/archive_<год>/... → те же роуты, но данные из data/archive_<год>/ (только чтение)."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        match = scope['type'] == 'http' and re.match(r'/archive_(\d{4})(/.*)', scope['path'])
        if not match:
            return await self.app(scope, receive, send)
        year, path = match.groups()
        token = archive_year.set(year)
        try:
            await self.app({**scope, 'path': path}, receive, send)
        finally:
            archive_year.reset(token)


app.add_middleware(ArchiveMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_methods=['*'],
    allow_headers=['*'],
)

app.include_router(players_api.router)
app.include_router(game_api.router)
app.include_router(stats_api.router)


@app.get('/')
def root():
    return {'status': 'ok', 'docs': '/docs'}


@app.get('/health')
def health():
    gs = get_google_sheets()
    return {
        'status': 'ok',
        'sheets_ready': gs.is_ready(),
    }
