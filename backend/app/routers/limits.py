from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user
from app.models.spending_limit import SpendingLimit
from app.models.user import User
from app.schemas.limit import LimitCreateRequest, LimitResponse, LimitUpdateRequest

router = APIRouter(prefix="/limits", tags=["limits"])


@router.get("", response_model=list[LimitResponse])
async def list_limits(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(SpendingLimit).where(SpendingLimit.user_id == current_user.id)
    )
    return result.scalars().all()


@router.post("", response_model=LimitResponse, status_code=status.HTTP_201_CREATED)
async def create_limit(
    body: LimitCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    limit = SpendingLimit(
        id=str(uuid4()),
        user_id=current_user.id,
        scope=body.scope,
        category=body.category,
        period=body.period,
        limit_amount=body.limit_amount,
    )
    db.add(limit)
    await db.flush()
    await db.refresh(limit)
    return limit


@router.patch("/{limit_id}", response_model=LimitResponse)
async def update_limit(
    limit_id: str,
    body: LimitUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(SpendingLimit).where(
            SpendingLimit.id == limit_id, SpendingLimit.user_id == current_user.id
        )
    )
    limit = result.scalar_one_or_none()
    if limit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Limit not found")
    limit.limit_amount = body.limit_amount
    await db.flush()
    await db.refresh(limit)
    return limit


@router.delete("/{limit_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_limit(
    limit_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(SpendingLimit).where(
            SpendingLimit.id == limit_id, SpendingLimit.user_id == current_user.id
        )
    )
    limit = result.scalar_one_or_none()
    if limit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Limit not found")
    await db.delete(limit)
