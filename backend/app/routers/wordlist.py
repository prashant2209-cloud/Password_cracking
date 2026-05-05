"""
wordlist.py — Wordlist CRUD router.
Authenticated users can save, list, and delete personal wordlists.
"""
import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.wordlist import WordlistCreate, WordlistOut
from app.routers.auth import get_current_user
from app.services import wordlist_service

logger = logging.getLogger("playground.wordlist")
router = APIRouter(prefix="/wordlists", tags=["Wordlists"])


@router.post("", response_model=WordlistOut, status_code=201)
def create_wordlist(
    data: WordlistCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Save a named wordlist to the database (requires login)."""
    wl = wordlist_service.create_wordlist(db, data, user_id=current_user.id)
    return wordlist_service.wordlist_to_dict(wl)


@router.get("", response_model=list[WordlistOut])
def list_wordlists(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """List all wordlists saved by the current user."""
    wordlists = wordlist_service.get_user_wordlists(db, current_user.id)
    return [wordlist_service.wordlist_to_dict(wl) for wl in wordlists]


@router.delete("/{wordlist_id}", status_code=204)
def delete_wordlist(
    wordlist_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Delete a wordlist (only if it belongs to the requesting user)."""
    deleted = wordlist_service.delete_wordlist(db, wordlist_id, current_user.id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Wordlist not found or not owned by you.")
