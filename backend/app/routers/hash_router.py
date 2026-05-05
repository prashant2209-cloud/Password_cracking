"""
hash_router.py — Password hashing endpoints.
POST /hash → Hash any text with the selected algorithm.
GET  /hash/algorithms → List supported algorithms with security info.
"""
import logging
from fastapi import APIRouter, HTTPException

from app.schemas.hash import HashRequest, HashResponse
from app.services import hash_service

logger = logging.getLogger("playground.hash")
router = APIRouter(prefix="/hash", tags=["Hashing"])

# Educational info about each algorithm
ALGORITHM_INFO = {
    "md5": {
        "name": "MD5",
        "secure": False,
        "salted": False,
        "speed": "Very Fast",
        "note": "Broken — collision attacks exist since 2004. Never use for passwords.",
    },
    "sha1": {
        "name": "SHA-1",
        "secure": False,
        "salted": False,
        "speed": "Fast",
        "note": "Deprecated by NIST in 2011. Vulnerable to collision attacks.",
    },
    "sha256": {
        "name": "SHA-256",
        "secure": False,
        "salted": False,
        "speed": "Fast",
        "note": "Good for data integrity, NOT for passwords. GPU can crack billions/second.",
    },
    "sha512": {
        "name": "SHA-512",
        "secure": False,
        "salted": False,
        "speed": "Moderate",
        "note": "Same issue as SHA-256 — no salting, still fast enough for GPU attacks.",
    },
    "bcrypt": {
        "name": "bcrypt",
        "secure": True,
        "salted": True,
        "speed": "Intentionally Slow",
        "note": "Industry standard for password hashing. Automatically salted. Cost factor scales with hardware.",
    },
    "argon2": {
        "name": "Argon2id",
        "secure": True,
        "salted": True,
        "speed": "Intentionally Slow + Memory-Hard",
        "note": "Winner of the Password Hashing Competition (2015). Resistant to GPU and ASIC attacks.",
    },
}


@router.post("", response_model=HashResponse)
async def create_hash(data: HashRequest):
    """
    Hash the provided text using the chosen algorithm.
    For bcrypt, `cost_factor` controls the work factor (rounds).
    """
    try:
        result = hash_service.hash_text(
            text=data.text,
            algorithm=data.algorithm.lower(),
            cost_factor=data.cost_factor or 12,
        )
        logger.info(f"Hash created: algorithm={data.algorithm}")
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/algorithms")
async def list_algorithms():
    """Return all supported hashing algorithms with their security properties."""
    return {"algorithms": ALGORITHM_INFO}
