"""
crack.py — Password cracking endpoints with rate limiting.
All endpoints are rate-limited to 10 requests/minute per IP.
Crack results are saved to the experiments table for history.
"""
import logging
from fastapi import APIRouter, Depends, Request, HTTPException
from sqlalchemy.orm import Session
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.database import get_db
from app.schemas.crack import CrackRequest, CrackResponse, MutationRequest, SpeedComparisonResponse
from app.models.experiment import Experiment
from app.services import crack_service

logger = logging.getLogger("playground.crack")
limiter = Limiter(key_func=get_remote_address)
router = APIRouter(prefix="/crack", tags=["Password Cracking"])


def _save_experiment(db: Session, result: dict, user_id=None):
    """Persist a crack result to the experiments table."""
    exp = Experiment(
        user_id=user_id,
        attack_type=result["attack_type"],
        algorithm=result["algorithm"],
        hash_value=result.get("hash_value", ""),
        found=result["found"],
        result_password=result.get("password"),
        attempts=result["attempts"],
        time_taken_ms=result["time_taken_ms"],
    )
    db.add(exp)
    db.commit()


@router.post("", response_model=CrackResponse)
@limiter.limit("10/minute")
async def crack_hash(
    request: Request,
    data: CrackRequest,
    db: Session = Depends(get_db),
):
    """
    Run a password cracking attack. Choose from:
    - **dictionary**: wordlist-based
    - **brute_force**: exhaustive charset search (max 4 chars)
    - **hybrid**: wordlist + numeric/symbol suffixes
    - **mask**: pattern-based (?l=lower, ?u=upper, ?d=digit, ?s=symbol)

    **Note:** bcrypt and Argon2 hashes are intentionally not crackable here —
    this teaches students WHY slow hashing algorithms work.
    """
    if data.algorithm in ("bcrypt", "argon2"):
        raise HTTPException(
            status_code=400,
            detail=(
                f"⚠️ {data.algorithm} hashes cannot be cracked by this tool — "
                "that's the point! bcrypt and Argon2 are designed to be computationally "
                "expensive even with GPUs. This is the core lesson: use slow hashing for passwords."
            ),
        )

    attack = data.attack_type
    result: dict

    if attack == "dictionary":
        if not data.wordlist:
            raise HTTPException(status_code=400, detail="Provide a wordlist for dictionary attack.")
        result = crack_service.dictionary_attack(data.hash_value, data.algorithm, data.wordlist)

    elif attack == "brute_force":
        result = crack_service.brute_force_attack(
            data.hash_value, data.algorithm,
            data.charset or "lower",
            data.min_len or 1,
            data.max_len or 4,
        )

    elif attack == "hybrid":
        if not data.wordlist:
            raise HTTPException(status_code=400, detail="Provide a wordlist for hybrid attack.")
        result = crack_service.hybrid_attack(data.hash_value, data.algorithm, data.wordlist)

    elif attack == "mask":
        if not data.mask:
            raise HTTPException(status_code=400, detail="Provide a mask pattern (e.g. ?l?l?d?d).")
        result = crack_service.mask_attack(data.hash_value, data.algorithm, data.mask)

    else:
        raise HTTPException(status_code=400, detail=f"Unknown attack type: {attack}")

    # Attach hash_value for persistence
    result["hash_value"] = data.hash_value

    # Save to history (user_id is None for anonymous sessions)
    try:
        _save_experiment(db, result)
    except Exception as e:
        logger.warning(f"Failed to save experiment: {e}")

    logger.info(
        f"Crack attempt: type={attack} algo={data.algorithm} "
        f"found={result['found']} attempts={result['attempts']}"
    )
    return result


@router.post("/mutate")
async def mutate_words(data: MutationRequest):
    """Apply common password mutation rules to base words (leet speak, suffixes, etc.)."""
    mutations = crack_service.apply_mutations(data.words)
    return {"mutations": mutations, "count": len(mutations)}


@router.get("/speed-comparison", response_model=SpeedComparisonResponse)
async def speed_comparison():
    """
    Compare Python CPU cracking speed vs estimated Hashcat GPU speed
    for each supported algorithm.
    """
    return crack_service.get_speed_comparison()


@router.post("/wordlist/generate")
async def generate_wordlist(charset: str = "lower", min_len: int = 1, max_len: int = 3):
    """Generate a preview of wordlist combinations (max 30 shown)."""
    if max_len > 4:
        raise HTTPException(status_code=400, detail="max_len cannot exceed 4 for safety.")
    preview = crack_service.generate_wordlist_preview(charset, min_len, max_len)
    return {"preview": preview, "count": len(preview)}
