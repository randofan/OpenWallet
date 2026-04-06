from datetime import datetime
from pydantic import BaseModel


class CardCreateRequest(BaseModel):
    nickname: str
    card_number: str
    expiry: str
    cvv: str
    cardholder_name: str


class CardUpdateRequest(BaseModel):
    nickname: str | None = None
    is_default: bool | None = None


class CardResponse(BaseModel):
    id: str
    nickname: str
    last_four: str
    card_type: str
    is_default: bool
    created_at: datetime

    model_config = {"from_attributes": True}
