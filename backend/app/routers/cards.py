from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.dependencies import get_current_user
from app.models.card import Card
from app.models.user import User
from app.schemas.card import CardCreateRequest, CardResponse, CardUpdateRequest
from app.services.crypto import encrypt_field

router = APIRouter(prefix="/cards", tags=["cards"])


def _detect_card_type(card_number: str) -> str:
    first = card_number.strip()[0]
    mapping = {"4": "Visa", "5": "Mastercard", "3": "Amex", "6": "Discover"}
    return mapping.get(first, "Unknown")


@router.get("", response_model=list[CardResponse])
async def list_cards(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Card).where(Card.user_id == current_user.id))
    return result.scalars().all()


@router.post("", response_model=CardResponse, status_code=status.HTTP_201_CREATED)
async def create_card(
    body: CardCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    card_number = body.card_number.replace(" ", "").replace("-", "")
    last_four = card_number[-4:]
    card_type = _detect_card_type(card_number)
    enc_key = settings.ENCRYPTION_KEY

    card = Card(
        id=str(uuid4()),
        user_id=current_user.id,
        nickname=body.nickname,
        last_four=last_four,
        card_type=card_type,
        encrypted_pan=encrypt_field(enc_key, "pan", card_number),
        encrypted_expiry=encrypt_field(enc_key, "expiry", body.expiry),
        encrypted_cvv=encrypt_field(enc_key, "cvv", body.cvv),
        encrypted_cardholder_name=encrypt_field(enc_key, "cardholder_name", body.cardholder_name),
        is_default=False,
    )
    db.add(card)
    await db.flush()
    await db.refresh(card)
    return card


@router.patch("/{card_id}", response_model=CardResponse)
async def update_card(
    card_id: str,
    body: CardUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Card).where(Card.id == card_id, Card.user_id == current_user.id)
    )
    card = result.scalar_one_or_none()
    if card is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Card not found")

    if body.nickname is not None:
        card.nickname = body.nickname

    if body.is_default is True:
        # Unset all other defaults for this user first
        all_cards_result = await db.execute(
            select(Card).where(Card.user_id == current_user.id, Card.id != card_id)
        )
        for other in all_cards_result.scalars().all():
            other.is_default = False
        card.is_default = True
    elif body.is_default is False:
        card.is_default = False

    await db.flush()
    await db.refresh(card)
    return card


@router.delete("/{card_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_card(
    card_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Card).where(Card.id == card_id, Card.user_id == current_user.id)
    )
    card = result.scalar_one_or_none()
    if card is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Card not found")
    await db.delete(card)
