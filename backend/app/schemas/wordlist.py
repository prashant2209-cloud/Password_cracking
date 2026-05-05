"""wordlist.py — Pydantic schemas for wordlist management."""
from datetime import datetime
from typing import List
from pydantic import BaseModel, Field


class WordlistCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    words: List[str] = Field(..., min_length=1, max_length=5000)


class WordlistOut(BaseModel):
    id: int
    name: str
    words: List[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class WordlistGenerateRequest(BaseModel):
    charset: str = Field(..., pattern=r"^(lower|upper|digit|lower_digit|all)$")
    min_len: int = Field(..., ge=1, le=4)
    max_len: int = Field(..., ge=1, le=4)


class MutationRequest(BaseModel):
    words: List[str] = Field(..., min_length=1, max_length=50)
