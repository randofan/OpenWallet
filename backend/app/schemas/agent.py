from typing import Literal
from pydantic import BaseModel


class AgentCardInfo(BaseModel):
    cardholder_name: str
    pan: str
    expiry: str
    cvv: str
    last_four: str
    card_type: str


class AgentSpendingLimit(BaseModel):
    scope: str
    category: str | None
    period: str
    limit_amount: float


class SpendingTotals(BaseModel):
    global_today: float
    global_this_month: float
    by_category_today: dict[str, float]
    by_category_this_month: dict[str, float]


class AgentConfigResponse(BaseModel):
    card: AgentCardInfo | None
    whitelisted_categories: list[str]
    spending_limits: list[AgentSpendingLimit]
    spending_totals: SpendingTotals


class AgentLogRequest(BaseModel):
    merchant_name: str
    amount: float
    category: str
    outcome: Literal["approved", "denied"]
    deny_reason: str | None = None
    context_note: str | None = None


class AgentLogResponse(BaseModel):
    transaction_id: str
    ap2_mandate_ref: str
