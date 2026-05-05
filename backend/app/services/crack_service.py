"""
crack_service.py — All four password attack engines plus support utilities.

Attack engines:
  1. dictionary_attack  — tries each word from a provided list
  2. brute_force_attack — exhaustive character combination search
  3. hybrid_attack      — dictionary words + numeric/symbol suffixes
  4. mask_attack        — pattern-based attack (?l ?u ?d ?s tokens)

Safety limits:
  - Brute force max length: 4 characters
  - Max attempts per session: 10,000,000
"""
import hashlib
import itertools
import string
import time
from typing import Any, Dict, List, Optional


# ─── Constants ────────────────────────────────────────────────────────────────

MAX_BRUTE_LENGTH = 4          # Hard cap to prevent abuse
MAX_ATTEMPTS = 10_000_000     # Safety bail-out

CHARSET_MAP: Dict[str, str] = {
    "lower":       string.ascii_lowercase,
    "upper":       string.ascii_uppercase,
    "digit":       string.digits,
    "lower_digit": string.ascii_lowercase + string.digits,
    "all":         string.ascii_letters + string.digits + "!@#$%^&*",
}

# Simulated benchmark data (from publicly available Hashcat benchmarks)
HASHCAT_SPEEDS: Dict[str, str] = {
    "md5":    "70+ Billion H/s (RTX 4090)",
    "sha1":   "22+ Billion H/s (RTX 4090)",
    "sha256": "9+ Billion H/s (RTX 4090)",
    "sha512": "3+ Billion H/s (RTX 4090)",
    "bcrypt": "~184,000 H/s  (RTX 4090)",
    "argon2": "~800 H/s       (RTX 4090)",
}

PYTHON_SPEEDS: Dict[str, str] = {
    "md5":    "~2,000,000 H/s",
    "sha1":   "~1,500,000 H/s",
    "sha256": "~900,000 H/s",
    "sha512": "~500,000 H/s",
    "bcrypt": "~15 H/s",
    "argon2": "~5 H/s",
}


# ─── Internal Helpers ─────────────────────────────────────────────────────────

def _compute_hash(text: str, algorithm: str) -> str:
    """Fast unsalted hash for crack comparisons (bcrypt/argon2 not crackable here)."""
    raw = text.encode("utf-8")
    if algorithm == "md5":
        return hashlib.md5(raw).hexdigest()
    if algorithm == "sha1":
        return hashlib.sha1(raw).hexdigest()
    if algorithm == "sha256":
        return hashlib.sha256(raw).hexdigest()
    if algorithm == "sha512":
        return hashlib.sha512(raw).hexdigest()
    return ""


def _estimate_time(remaining: int, rate: float) -> str:
    """Human-readable time estimate given remaining candidates and current rate."""
    if rate <= 0:
        return "unknown"
    secs = remaining / rate
    if secs < 60:
        return f"~{secs:.1f} seconds"
    if secs < 3600:
        return f"~{secs / 60:.1f} minutes"
    if secs < 86400:
        return f"~{secs / 3600:.1f} hours"
    return f"~{secs / 86400:.1f} days"


def _build_result(
    found: bool,
    password: Optional[str],
    attempts: int,
    start: float,
    attack_type: str,
    algorithm: str,
    total: Optional[int] = None,
    estimated_full_time: Optional[str] = None,
) -> Dict[str, Any]:
    elapsed_ms = int((time.perf_counter() - start) * 1000)
    rate = attempts / max(elapsed_ms / 1000, 0.001)

    if not found and total and not estimated_full_time:
        remaining = max(total - attempts, 0)
        estimated_full_time = _estimate_time(remaining, rate)

    return {
        "found": found,
        "password": password,
        "attempts": attempts,
        "time_taken_ms": elapsed_ms,
        "estimated_full_time": estimated_full_time,
        "attack_type": attack_type,
        "algorithm": algorithm,
    }


# ─── Attack Engine 1: Dictionary Attack ──────────────────────────────────────

def dictionary_attack(
    hash_value: str,
    algorithm: str,
    wordlist: List[str],
) -> Dict[str, Any]:
    """
    Try each word in the wordlist sequentially.
    This is the fastest attack when the password is a common word.
    """
    start = time.perf_counter()
    target = hash_value.lower().strip()
    attempts = 0

    for word in wordlist:
        word = word.strip()
        if not word:
            continue
        attempts += 1
        if _compute_hash(word, algorithm) == target:
            return _build_result(True, word, attempts, start, "dictionary", algorithm)

    return _build_result(False, None, attempts, start, "dictionary", algorithm, len(wordlist))


# ─── Attack Engine 2: Brute Force ─────────────────────────────────────────────

def brute_force_attack(
    hash_value: str,
    algorithm: str,
    charset_key: str,
    min_len: int,
    max_len: int,
) -> Dict[str, Any]:
    """
    Try every possible combination of characters up to max_len.
    Capped at MAX_BRUTE_LENGTH (4) and MAX_ATTEMPTS for safety.
    """
    start = time.perf_counter()
    target = hash_value.lower().strip()
    attempts = 0

    charset = CHARSET_MAP.get(charset_key, CHARSET_MAP["lower"])
    max_len = min(max_len, MAX_BRUTE_LENGTH)
    min_len = max(min_len, 1)

    # Calculate total candidate space for time estimation
    total = sum(len(charset) ** l for l in range(min_len, max_len + 1))

    for length in range(min_len, max_len + 1):
        for combo in itertools.product(charset, repeat=length):
            word = "".join(combo)
            attempts += 1

            if _compute_hash(word, algorithm) == target:
                return _build_result(True, word, attempts, start, "brute_force", algorithm, total)

            if attempts >= MAX_ATTEMPTS:
                break
        else:
            continue
        break  # Exit outer loop too if MAX_ATTEMPTS hit

    return _build_result(False, None, attempts, start, "brute_force", algorithm, total)


# ─── Attack Engine 3: Hybrid Attack ──────────────────────────────────────────

def hybrid_attack(
    hash_value: str,
    algorithm: str,
    wordlist: List[str],
) -> Dict[str, Any]:
    """
    Combine dictionary words with common numeric/symbol suffixes.
    Simulates how users modify simple passwords (password → password123).
    """
    start = time.perf_counter()
    target = hash_value.lower().strip()
    attempts = 0

    # Common suffixes that real users append
    suffixes = (
        [""] +
        [str(i) for i in range(0, 1000)] +
        ["!", "@", "#", "$", "123", "1234", "2023", "2024", "2025",
         "!", "!!", "123!", "@123", "#1", "1!", "abc", "xyz"]
    )

    for word in wordlist:
        word = word.strip()
        if not word:
            continue

        for suffix in suffixes:
            # Try: word+suffix, Word+suffix, WORD+suffix
            for candidate in (word + suffix, word.capitalize() + suffix, word.upper() + suffix):
                attempts += 1
                if _compute_hash(candidate, algorithm) == target:
                    return _build_result(True, candidate, attempts, start, "hybrid", algorithm)

                if attempts >= MAX_ATTEMPTS:
                    return _build_result(False, None, attempts, start, "hybrid", algorithm)

    return _build_result(False, None, attempts, start, "hybrid", algorithm)


# ─── Attack Engine 4: Mask Attack ─────────────────────────────────────────────

def mask_attack(
    hash_value: str,
    algorithm: str,
    mask: str,
) -> Dict[str, Any]:
    """
    Pattern-based attack using a mask string.
    Tokens: ?l=lowercase, ?u=uppercase, ?d=digit, ?s=symbol, ?a=all
    Example mask: '?u?l?l?l?d?d' = Capital + 3 lower + 2 digits
    """
    start = time.perf_counter()
    target = hash_value.lower().strip()
    attempts = 0

    # Parse mask string into a list of character sets
    charsets: List[str] = []
    i = 0
    TOKEN_MAP = {
        "l": string.ascii_lowercase,
        "u": string.ascii_uppercase,
        "d": string.digits,
        "s": "!@#$%^&*",
        "a": string.ascii_letters + string.digits + "!@#$%",
    }

    while i < len(mask):
        if mask[i] == "?" and i + 1 < len(mask):
            token = mask[i + 1]
            if token in TOKEN_MAP:
                charsets.append(TOKEN_MAP[token])
            i += 2
        else:
            charsets.append(mask[i])  # Literal character — only one possibility
            i += 1

    if not charsets:
        return _build_result(False, None, 0, start, "mask", algorithm)

    # Total candidates = product of each charset size
    total = 1
    for cs in charsets:
        total *= len(cs)

    for combo in itertools.product(*charsets):
        word = "".join(combo)
        attempts += 1

        if _compute_hash(word, algorithm) == target:
            return _build_result(True, word, attempts, start, "mask", algorithm, total)

        if attempts >= MAX_ATTEMPTS:
            break

    return _build_result(False, None, attempts, start, "mask", algorithm, total)


# ─── Mutation Engine ──────────────────────────────────────────────────────────

def apply_mutations(words: List[str]) -> List[str]:
    """
    Apply common password mutation rules to a list of base words.
    Simulates how users "strengthen" weak passwords (admin → @dm1n).
    """
    mutated: set[str] = set()
    for w in words:
        w = w.strip()
        if not w:
            continue
        leet = w.lower().replace("a", "@").replace("e", "3").replace("o", "0").replace("i", "1").replace("s", "$")
        mutated.update([
            w,
            w.lower(),
            w.upper(),
            w.capitalize(),
            w[::-1],           # reversed
            w + "123",
            w + "1",
            w + "!",
            w + "2024",
            w + "2025",
            w + "@",
            "1" + w,
            w + "1234",
            leet,
            leet + "123",
            leet + "!",
        ])
    return sorted(list(mutated))[:100]  # cap at 100 mutations


# ─── Wordlist Generator Preview ───────────────────────────────────────────────

def generate_wordlist_preview(
    charset_key: str,
    min_len: int,
    max_len: int,
    limit: int = 30,
) -> List[str]:
    """Generate a preview of wordlist combinations (capped at `limit` words)."""
    charset = CHARSET_MAP.get(charset_key, CHARSET_MAP["lower"])
    max_len = min(max_len, MAX_BRUTE_LENGTH)
    results: List[str] = []
    for length in range(max(min_len, 1), max_len + 1):
        for combo in itertools.product(charset, repeat=length):
            results.append("".join(combo))
            if len(results) >= limit:
                return results
    return results


# ─── Speed Comparison ─────────────────────────────────────────────────────────

def get_speed_comparison() -> Dict[str, Any]:
    return {
        "python": PYTHON_SPEEDS,
        "hashcat": HASHCAT_SPEEDS,
        "note": (
            "Hashcat leverages GPU parallelism (thousands of cores). "
            "Python runs on a single CPU thread. "
            "bcrypt/Argon2 remain slow even on GPUs by design."
        ),
    }
