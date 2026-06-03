"""
Точка входа FastAPI.

Запуск локально:
    uvicorn api.main_api:app --reload --port 8000

Запуск на сервере (через systemd):
    uvicorn api.main_api:app --host 0.0.0.0 --port 8000 --workers 1

Админка доступна по адресу:
    http://localhost:8000/admin
    (файл static/admin.html, токен из env PGG_ADMIN_TOKEN или 'pgg-admin-2025')
"""
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from api.deps_api import get_google_sheets
from api.routes import players_api, game_api, stats_api
from api.routes.admin_api import router as admin_router
from utils.player_db import init_db

# Путь к папке static/ рядом с этим файлом (api/static/)
STATIC_DIR = Path(__file__).parent / 'static'
STATIC_DIR.mkdir(exist_ok=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    get_google_sheets()
    yield


app = FastAPI(
    title='PGG API',
    version='2.0.0',
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_methods=['*'],
    allow_headers=['*'],
)

app.include_router(players_api.router)
app.include_router(game_api.router)
app.include_router(stats_api.router)
app.include_router(admin_router)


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


@app.get('/admin', include_in_schema=False)
def serve_admin():
    """Отдаёт HTML-файл админки."""
    admin_file = STATIC_DIR / 'admin.html'
    if not admin_file.exists():
        from fastapi.responses import JSONResponse
        return JSONResponse(
            status_code=404,
            content={'detail': 'admin.html не найден. Положи файл в api/static/admin.html'},
        )
    return FileResponse(admin_file, media_type='text/html')


# Статические ассеты (JS, CSS если будут рядом)
if STATIC_DIR.exists():
    app.mount('/static', StaticFiles(directory=str(STATIC_DIR)), name='static')