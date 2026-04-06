from datetime import datetime
from pydantic import BaseModel


class RuleCreateRequest(BaseModel):
    category: str


class RuleUpdateRequest(BaseModel):
    is_active: bool


class RuleResponse(BaseModel):
    id: str
    category: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}
