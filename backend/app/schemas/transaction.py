from datetime import datetime
from typing import Literal
from pydantic import BaseModel


class TransactionResponse(BaseModel):
    id: str
    card_id: str | None
    merchant_name: str
    amount: float
    category: str
    context_note: str | None
    outcome: str
    deny_reason: str | None
    timestamp: datetime
    agent_ip: str | None
    ap2_mandate_ref: str

    model_config = {"from_attributes": True}


class PaginatedTransactionResponse(BaseModel):
    items: list[TransactionResponse]
    total: int
    page: int
    per_page: int
