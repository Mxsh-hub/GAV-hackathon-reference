from contextlib import asynccontextmanager
from pathlib import Path
import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from backend.config import settings
from backend.database import get_engine
from backend.models import Base, LEDGER_TRIGGER_DDL
from backend.routers import orders, rescue, qa, ledger, payouts, webhooks, demo, sutra_v1


@asynccontextmanager
async def lifespan(app: FastAPI):
    engine = get_engine()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        if engine.dialect.name == 'postgresql':
            await conn.exec_driver_sql(
                "CREATE OR REPLACE FUNCTION reject_ledger_mutation() RETURNS trigger AS $$ "
                "BEGIN RAISE EXCEPTION 'ledger_entries is append-only; insert a linked ADJUSTMENT row instead'; END; "
                "$$ LANGUAGE plpgsql"
            )
            await conn.exec_driver_sql('DROP TRIGGER IF EXISTS ledger_entries_immutable ON ledger_entries')
            await conn.exec_driver_sql(
                'CREATE TRIGGER ledger_entries_immutable BEFORE UPDATE OR DELETE ON ledger_entries '
                'FOR EACH ROW EXECUTE FUNCTION reject_ledger_mutation()'
            )
    yield
    await engine.dispose()


app = FastAPI(title='SAKHIFLOW API', version='1.0.0', lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allow_headers=['*'],
)
Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
app.mount('/uploads', StaticFiles(directory=settings.UPLOAD_DIR), name='uploads')

for r in (
    orders.router,
    rescue.router,
    qa.router,
    ledger.router,
    payouts.router,
    webhooks.router,
    webhooks.speaker_router,
    demo.router,
    sutra_v1.router,
):
    app.include_router(r)


@app.get('/health')
async def health():
    try:
        engine = get_engine()
        async with engine.connect() as conn:
            await conn.execute(text('SELECT 1'))
        database = 'connected'
    except Exception:
        database = 'disconnected'
    reachable = False
    try:
        async with httpx.AsyncClient(timeout=1.5) as client:
            r = await client.get(settings.LOCAL_LLM_BASE_URL.rsplit('/v1', 1)[0] + '/api/tags')
            reachable = r.is_success
    except Exception:
        pass
    return {
        'status': 'ok',
        'database': database,
        'ollama_model': settings.LOCAL_LLM_MODEL,
        'ollama_reachable': reachable,
        'openrouter_configured': bool(settings.OPENROUTER_API_KEY),
        'gemini_configured': bool(settings.GEMINI_API_KEY),
        'mock_mode': settings.MOCK_MODE,
        'public_base_url': settings.PUBLIC_BASE_URL,
    }
