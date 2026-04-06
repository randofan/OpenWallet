from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.services.api_key import generate_agent_key

router = APIRouter(prefix="/settings", tags=["settings"])


@router.post("/agent-key/generate")
async def generate_key(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    raw_key, key_hash, prefix = generate_agent_key()
    current_user.agent_api_key_hash = key_hash
    current_user.agent_api_key_prefix = prefix
    await db.flush()
    return {"raw_key": raw_key, "prefix": prefix}


@router.get("/agent-key")
async def get_key_info(
    current_user: User = Depends(get_current_user),
):
    return {
        "prefix": current_user.agent_api_key_prefix,
        "has_key": current_user.agent_api_key_hash is not None,
    }
