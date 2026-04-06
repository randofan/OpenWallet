from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import String, DateTime, Float, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class TransactionLog(Base):
    __tablename__ = "transaction_logs"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid4()))
    user_id: Mapped[str] = mapped_column(String, ForeignKey("users.id"), nullable=False, index=True)
    card_id: Mapped[str | None] = mapped_column(String, ForeignKey("cards.id"), nullable=True)
    merchant_name: Mapped[str] = mapped_column(String, nullable=False)
    amount: Mapped[float] = mapped_column(Float, nullable=False)
    category: Mapped[str] = mapped_column(String, nullable=False)
    context_note: Mapped[str | None] = mapped_column(String, nullable=True)
    outcome: Mapped[str] = mapped_column(String, nullable=False)  # "approved" or "denied"
    deny_reason: Mapped[str | None] = mapped_column(String, nullable=True)
    timestamp: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False, index=True
    )
    agent_ip: Mapped[str | None] = mapped_column(String, nullable=True)
    ap2_mandate_ref: Mapped[str] = mapped_column(
        String, default=lambda: str(uuid4()), nullable=False
    )
