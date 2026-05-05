"""wordlist.py — User-created or system-generated wordlists stored as JSON text."""
from datetime import datetime
from typing import Optional
from sqlalchemy import String, DateTime, Integer, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func
from app.database import Base


class Wordlist(Base):
    __tablename__ = "wordlists"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Optional — anonymous wordlists allowed
    user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )

    name: Mapped[str] = mapped_column(String(100), nullable=False)

    # Words stored as a JSON array string: '["password","admin","test"]'
    words: Mapped[str] = mapped_column(Text, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    def __repr__(self) -> str:
        return f"<Wordlist id={self.id} name={self.name!r}>"
