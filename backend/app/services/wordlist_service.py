"""
wordlist_service.py — CRUD operations for user wordlists stored in the database.
Words are serialized to/from JSON text since SQLite lacks a native array type.
"""
import json
from typing import List, Optional

from sqlalchemy.orm import Session

from app.models.wordlist import Wordlist
from app.schemas.wordlist import WordlistCreate


def create_wordlist(
    db: Session,
    data: WordlistCreate,
    user_id: Optional[int] = None,
) -> Wordlist:
    """Persist a new named wordlist for the given user (or anonymous)."""
    wl = Wordlist(
        user_id=user_id,
        name=data.name,
        words=json.dumps(data.words),
    )
    db.add(wl)
    db.commit()
    db.refresh(wl)
    return wl


def get_user_wordlists(db: Session, user_id: int) -> List[Wordlist]:
    """Return all wordlists belonging to a specific user."""
    return db.query(Wordlist).filter(Wordlist.user_id == user_id).all()


def get_wordlist_by_id(db: Session, wordlist_id: int) -> Optional[Wordlist]:
    return db.query(Wordlist).filter(Wordlist.id == wordlist_id).first()


def delete_wordlist(db: Session, wordlist_id: int, user_id: int) -> bool:
    """Delete a wordlist only if it belongs to the requesting user."""
    wl = (
        db.query(Wordlist)
        .filter(Wordlist.id == wordlist_id, Wordlist.user_id == user_id)
        .first()
    )
    if not wl:
        return False
    db.delete(wl)
    db.commit()
    return True


def parse_words(wordlist: Wordlist) -> List[str]:
    """Deserialize the JSON words column into a Python list."""
    try:
        return json.loads(wordlist.words)
    except (json.JSONDecodeError, TypeError):
        return []


def wordlist_to_dict(wl: Wordlist) -> dict:
    """Convert a Wordlist ORM instance to a serializable dict."""
    return {
        "id": wl.id,
        "name": wl.name,
        "words": parse_words(wl),
        "created_at": wl.created_at.isoformat() if wl.created_at else None,
    }
