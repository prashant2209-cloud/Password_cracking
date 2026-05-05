"""crack.py — Pydantic schemas for password cracking endpoints."""
from typing import Literal, Optional, List
from pydantic import BaseModel, Field


CRACKABLE_ALGORITHMS = Literal["md5", "sha1", "sha256", "sha512"]
ATTACK_TYPES = Literal["dictionary", "brute_force", "hybrid", "mask"]
CHARSET_OPTIONS = Literal["lower", "upper", "digit", "lower_digit", "all"]


class CrackRequest(BaseModel):
    hash_value: str = Field(..., min_length=8, max_length=512)
    algorithm: CRACKABLE_ALGORITHMS
    attack_type: ATTACK_TYPES

    # Dictionary / Hybrid
    wordlist: Optional[List[str]] = Field(default=[], max_length=10000)

    # Brute Force
    charset: Optional[CHARSET_OPTIONS] = "lower"
    min_len: Optional[int] = Field(default=1, ge=1, le=4)
    max_len: Optional[int] = Field(default=4, ge=1, le=4)

    # Mask Attack (e.g. "?l?l?d?d")
    mask: Optional[str] = Field(default="", max_length=32)


class CrackResponse(BaseModel):
    found: bool
    password: Optional[str] = None
    attempts: int
    time_taken_ms: int
    estimated_full_time: Optional[str] = None
    attack_type: str
    algorithm: str


class MutationRequest(BaseModel):
    words: List[str] = Field(..., min_length=1, max_length=50)


class SpeedComparisonResponse(BaseModel):
    python: dict
    hashcat: dict
    note: str
