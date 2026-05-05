"""experiment.py — Stores each crack attempt as a historical experiment record."""
from datetime import datetime
from typing import Optional
from sqlalchemy import String, DateTime, Integer, Boolean, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func
from app.database import Base


class Experiment(Base):
    __tablename__ = "experiments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Optional FK — anonymous users have user_id=None
    user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )

    # Attack metadata
    attack_type: Mapped[str] = mapped_column(String(20), nullable=False)  # dict|brute|hybrid|mask
    algorithm: Mapped[str] = mapped_column(String(20), nullable=False)   # md5|sha1|sha256|bcrypt
    hash_value: Mapped[str] = mapped_column(Text, nullable=False)

    # Result
    found: Mapped[bool] = mapped_column(Boolean, default=False)
    result_password: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    time_taken_ms: Mapped[int] = mapped_column(Integer, default=0)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    def __repr__(self) -> str:
        return f"<Experiment id={self.id} type={self.attack_type} found={self.found}>"
