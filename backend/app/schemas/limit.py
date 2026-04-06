from datetime import datetime
from typing import Literal
from pydantic import BaseModel


class LimitCreateRequest(BaseModel):
    scope: Literal["global", "per_category"]
    category: str | None = None
    period: Literal["daily", "monthly"]
    limit_amount: float


class LimitUpdateRequest(BaseModel):
    limit_amount: float


class LimitResponse(BaseModel):
    id: str
    scope: str
    category: str | None
    period: str
    limit_amount: float
    created_at: datetime

    model_config = {"from_attributes": True}
