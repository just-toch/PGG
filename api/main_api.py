"""
Точка входа FastAPI.

Запуск локально:
    uvicorn api.main_api:app --reload --port 8000

Запуск на сервере (через systemd):
    uvicorn api.main_api:app --host 0.0.0.0 --port 8000 --workers 1
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.deps_api import get_google_sheets
from api.routes import players_api, game_api, stats_api


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Инициализируем Google Sheets при старте — подключение идёт в фоне
    get_google_sheets()
    yield


app = FastAPI(
    title='PGG API',
    version='1.0.0',
    lifespan=lifespan,
)

# CORS — разрешаем фронтенду обращаться к API
app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],   # на проде заменить на конкретный домен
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
