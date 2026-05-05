"""hash.py — Pydantic schemas for hash generation endpoints."""
from typing import Literal, Optional
from pydantic import BaseModel, Field


SUPPORTED_ALGORITHMS = Literal["md5", "sha1", "sha256", "sha512", "bcrypt", "argon2"]


class HashRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=1000)
    algorithm: SUPPORTED_ALGORITHMS
    cost_factor: Optional[int] = Field(default=12, ge=4, le=14)  # bcrypt rounds


class HashResponse(BaseModel):
    hash: str
    algorithm: str
    salt_used: bool
    cost_factor: Optional[int]
    time_ms: int
