from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user
from app.models.transaction_log import TransactionLog
from app.models.user import User
from app.schemas.transaction import PaginatedTransactionResponse, TransactionResponse

router = APIRouter(prefix="/transactions", tags=["transactions"])


@router.get("", response_model=PaginatedTransactionResponse)
async def list_transactions(
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=50, ge=1, le=500),
    outcome: str | None = Query(default=None),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    base_query = select(TransactionLog).where(TransactionLog.user_id == current_user.id)

    if outcome is not None:
        base_query = base_query.where(TransactionLog.outcome == outcome)

    if start_date is not None:
        start_dt = datetime(start_date.year, start_date.month, start_date.day, tzinfo=timezone.utc)
        base_query = base_query.where(TransactionLog.timestamp >= start_dt)

    if end_date is not None:
        end_dt = datetime(end_date.year, end_date.month, end_date.day, 23, 59, 59, tzinfo=timezone.utc)
        base_query = base_query.where(TransactionLog.timestamp <= end_dt)

    count_query = select(func.count()).select_from(base_query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    items_query = (
        base_query.order_by(TransactionLog.timestamp.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
    )
    items_result = await db.execute(items_query)
    items = items_result.scalars().all()

    return PaginatedTransactionResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
    )
