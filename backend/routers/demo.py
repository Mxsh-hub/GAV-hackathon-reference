from fastapi import APIRouter,Depends
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
router=APIRouter(prefix='/api/demo',tags=['demo'])
@router.post('/reset')
async def reset(db:AsyncSession=Depends(get_db)):
    from scripts.seed_demo import seed
    return await seed(db)
