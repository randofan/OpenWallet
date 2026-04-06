from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, Request
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.dependencies import verify_agent_key
from app.models.card import Card
from app.models.rule import CategoryRule
from app.models.spending_limit import SpendingLimit
from app.models.transaction_log import TransactionLog
from app.models.user import User
from app.schemas.agent import (
    AgentCardInfo,
    AgentConfigResponse,
    AgentLogRequest,
    AgentLogResponse,
    AgentSpendingLimit,
    SpendingTotals,
)
from app.services.crypto import decrypt_field

router = APIRouter(prefix="/agent", tags=["agent"])


def _utc_today_start() -> datetime:
    now = datetime.now(timezone.utc)
    return now.replace(hour=0, minute=0, second=0, microsecond=0)


def _utc_month_start() -> datetime:
    now = datetime.now(timezone.utc)
    return now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)


@router.get("/config", response_model=AgentConfigResponse)
async def get_agent_config(
    current_user: User = Depends(verify_agent_key),
    db: AsyncSession = Depends(get_db),
):
    # 1. Get default card (or first if none marked default)
    card_info: AgentCardInfo | None = None

    default_result = await db.execute(
        select(Card).where(Card.user_id == current_user.id, Card.is_default == True)
    )
    card = default_result.scalar_one_or_none()

    if card is None:
        first_result = await db.execute(
            select(Card).where(Card.user_id == current_user.id).order_by(Card.created_at).limit(1)
        )
        card = first_result.scalar_one_or_none()

    if card is not None:
        enc_key = settings.ENCRYPTION_KEY
        card_info = AgentCardInfo(
            cardholder_name=decrypt_field(enc_key, "cardholder_name", card.encrypted_cardholder_name),
            pan=decrypt_field(enc_key, "pan", card.encrypted_pan),
            expiry=decrypt_field(enc_key, "expiry", card.encrypted_expiry),
            cvv=decrypt_field(enc_key, "cvv", card.encrypted_cvv),
            last_four=card.last_four,
            card_type=card.card_type,
        )

    # 2. Active category rules
    rules_result = await db.execute(
        select(CategoryRule).where(
            CategoryRule.user_id == current_user.id,
            CategoryRule.is_active == True,
        )
    )
    whitelisted_categories = [r.category for r in rules_result.scalars().all()]

    # 3. Spending limits
    limits_result = await db.execute(
        select(SpendingLimit).where(SpendingLimit.user_id == current_user.id)
    )
    spending_limits = [
        AgentSpendingLimit(
            scope=lim.scope,
            category=lim.category,
            period=lim.period,
            limit_amount=lim.limit_amount,
        )
        for lim in limits_result.scalars().all()
    ]

    # 4. Calculate spending totals from approved transactions
    today_start = _utc_today_start()
    month_start = _utc_month_start()

    # global_today
    global_today_result = await db.execute(
        select(func.coalesce(func.sum(TransactionLog.amount), 0.0)).where(
            TransactionLog.user_id == current_user.id,
            TransactionLog.outcome == "approved",
            TransactionLog.timestamp >= today_start,
        )
    )
    global_today: float = global_today_result.scalar_one()

    # global_this_month
    global_month_result = await db.execute(
        select(func.coalesce(func.sum(TransactionLog.amount), 0.0)).where(
            TransactionLog.user_id == current_user.id,
            TransactionLog.outcome == "approved",
            TransactionLog.timestamp >= month_start,
        )
    )
    global_this_month: float = global_month_result.scalar_one()

    # by_category_today
    cat_today_result = await db.execute(
        select(TransactionLog.category, func.coalesce(func.sum(TransactionLog.amount), 0.0))
        .where(
            TransactionLog.user_id == current_user.id,
            TransactionLog.outcome == "approved",
            TransactionLog.timestamp >= today_start,
        )
        .group_by(TransactionLog.category)
    )
    by_category_today: dict[str, float] = {row[0]: row[1] for row in cat_today_result.all()}

    # by_category_this_month
    cat_month_result = await db.execute(
        select(TransactionLog.category, func.coalesce(func.sum(TransactionLog.amount), 0.0))
        .where(
            TransactionLog.user_id == current_user.id,
            TransactionLog.outcome == "approved",
            TransactionLog.timestamp >= month_start,
        )
        .group_by(TransactionLog.category)
    )
    by_category_this_month: dict[str, float] = {row[0]: row[1] for row in cat_month_result.all()}

    return AgentConfigResponse(
        card=card_info,
        whitelisted_categories=whitelisted_categories,
        spending_limits=spending_limits,
        spending_totals=SpendingTotals(
            global_today=global_today,
            global_this_month=global_this_month,
            by_category_today=by_category_today,
            by_category_this_month=by_category_this_month,
        ),
    )


@router.post("/log", response_model=AgentLogResponse, status_code=201)
async def log_transaction(
    body: AgentLogRequest,
    request: Request,
    current_user: User = Depends(verify_agent_key),
    db: AsyncSession = Depends(get_db),
):
    # Get client IP
    agent_ip: str | None = None
    forwarded_for = request.headers.get("X-Forwarded-For")
    if forwarded_for:
        agent_ip = forwarded_for.split(",")[0].strip()
    elif request.client:
        agent_ip = request.client.host

    # Get user's default card id (nullable)
    default_result = await db.execute(
        select(Card).where(Card.user_id == current_user.id, Card.is_default == True)
    )
    card = default_result.scalar_one_or_none()

    if card is None:
        first_result = await db.execute(
            select(Card).where(Card.user_id == current_user.id).order_by(Card.created_at).limit(1)
        )
        card = first_result.scalar_one_or_none()

    ap2_mandate_ref = str(uuid4())
    transaction = TransactionLog(
        id=str(uuid4()),
        user_id=current_user.id,
        card_id=card.id if card is not None else None,
        merchant_name=body.merchant_name,
        amount=body.amount,
        category=body.category,
        context_note=body.context_note,
        outcome=body.outcome,
        deny_reason=body.deny_reason,
        timestamp=datetime.now(timezone.utc),
        agent_ip=agent_ip,
        ap2_mandate_ref=ap2_mandate_ref,
    )
    db.add(transaction)
    await db.flush()

    return AgentLogResponse(
        transaction_id=transaction.id,
        ap2_mandate_ref=ap2_mandate_ref,
    )
