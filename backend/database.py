from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from backend.config import settings

_engine = None
SessionLocal = async_sessionmaker(expire_on_commit=False, class_=AsyncSession)

def get_engine():
    """Create the async engine on first use so importing the app needs no live DB driver."""
    global _engine
    if _engine is None:
        _engine = create_async_engine(settings.DATABASE_URL, pool_pre_ping=True)
    return _engine

async def get_db():
    async with SessionLocal(bind=get_engine()) as session:
        yield session
