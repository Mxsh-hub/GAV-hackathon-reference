from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.pool import StaticPool
from backend.config import settings

_engine = None
SessionLocal = async_sessionmaker(expire_on_commit=False, class_=AsyncSession)


def normalize_database_url(url: str) -> str:
    """Ensure PostgreSQL and SQLite URLs use async SQLAlchemy drivers."""
    clean = url.strip()
    if clean.startswith('postgres://'):
        return 'postgresql+asyncpg://' + clean[len('postgres://'):]
    if clean.startswith('postgresql://'):
        return 'postgresql+asyncpg://' + clean[len('postgresql://'):]
    if clean.startswith('sqlite:///') and '+aiosqlite' not in clean:
        return 'sqlite+aiosqlite:///' + clean[len('sqlite:///'):]
    if clean == 'sqlite://' or clean == 'sqlite:///:memory:':
        return 'sqlite+aiosqlite://'
    return clean


def get_engine():
    """Create the async engine on first use so importing the app needs no live DB driver."""
    global _engine
    if _engine is None:
        db_url = normalize_database_url(settings.DATABASE_URL)
        kwargs: dict = {'pool_pre_ping': True}
        if db_url.startswith('sqlite'):
            kwargs['connect_args'] = {'check_same_thread': False}
            if db_url in {'sqlite+aiosqlite://', 'sqlite+aiosqlite:///:memory:'}:
                kwargs['poolclass'] = StaticPool
        _engine = create_async_engine(db_url, **kwargs)
    return _engine


async def get_db():
    async with SessionLocal(bind=get_engine()) as session:
        yield session
