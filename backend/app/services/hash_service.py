"""
hash_service.py — Implements all hashing algorithms:
  - Fast/insecure: MD5, SHA-1, SHA-256, SHA-512
  - Secure/slow: bcrypt (passlib), Argon2 (argon2-cffi)

Returns a unified dict with hash, metadata, and timing.
"""
import hashlib
import time
from typing import Any, Dict

from passlib.hash import bcrypt as bcrypt_hasher
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError  # noqa: F401 (imported for consumers)


# Argon2 hasher with recommended OWASP settings
_ph = PasswordHasher(time_cost=2, memory_cost=65536, parallelism=2)


def hash_text(text: str, algorithm: str, cost_factor: int = 12) -> Dict[str, Any]:
    """
    Hash the given text using the specified algorithm.

    Args:
        text: Plain-text input to hash.
        algorithm: One of md5 | sha1 | sha256 | sha512 | bcrypt | argon2.
        cost_factor: Work factor for bcrypt (rounds). Default 12.

    Returns:
        dict with keys: hash, algorithm, salt_used, cost_factor, time_ms
    """
    start = time.perf_counter()

    raw = text.encode("utf-8")
    salt_used = False
    cf = None
    result: str

    if algorithm == "md5":
        # ⚠️ MD5 is broken — collision attacks exist. Never use for passwords.
        result = hashlib.md5(raw).hexdigest()

    elif algorithm == "sha1":
        # ⚠️ SHA-1 is deprecated — NIST deprecated it in 2011.
        result = hashlib.sha1(raw).hexdigest()

    elif algorithm == "sha256":
        # ⚠️ SHA-256 is fast — good for data integrity, NOT for passwords.
        result = hashlib.sha256(raw).hexdigest()

    elif algorithm == "sha512":
        # ⚠️ SHA-512 is also fast — same caveat as SHA-256.
        result = hashlib.sha512(raw).hexdigest()

    elif algorithm == "bcrypt":
        # ✅ bcrypt is slow by design. cost_factor controls the number of rounds.
        # Each +1 doubles the time — cost 12 ≈ 250ms, cost 14 ≈ 1s.
        result = bcrypt_hasher.using(rounds=cost_factor).hash(text)
        salt_used = True
        cf = cost_factor

    elif algorithm == "argon2":
        # ✅ Argon2id is the winner of the Password Hashing Competition (2015).
        # Memory-hard: resistant to GPU/ASIC attacks.
        result = _ph.hash(text)
        salt_used = True

    else:
        raise ValueError(
            f"Unsupported algorithm: '{algorithm}'. "
            "Supported: md5, sha1, sha256, sha512, bcrypt, argon2"
        )

    elapsed_ms = int((time.perf_counter() - start) * 1000)

    return {
        "hash": result,
        "algorithm": algorithm,
        "salt_used": salt_used,
        "cost_factor": cf,
        "time_ms": max(elapsed_ms, 1),  # ensure at least 1ms for display
    }
