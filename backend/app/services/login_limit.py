"""Slow down password guessing: a few wrong passwords, then a short wait.

The counters are in memory. This is enough because the API runs as one process.
"""

import time

from fastapi import HTTPException

MAX_FAILURES = 5
WINDOW_SECONDS = 300

# email -> times of the recent wrong passwords
_failures: dict[str, list[float]] = {}


def _recent(email: str) -> list[float]:
    limit = time.monotonic() - WINDOW_SECONDS
    return [moment for moment in _failures.get(email, []) if moment > limit]


def check(email: str) -> None:
    """Refuse the sign-in if this email had too many wrong passwords."""
    recent = _recent(email)
    if len(recent) >= MAX_FAILURES:
        wait = int(recent[0] + WINDOW_SECONDS - time.monotonic()) + 1
        raise HTTPException(
            status_code=429,
            detail="Too many wrong passwords. Try again in a few minutes.",
            headers={"Retry-After": str(wait)},
        )


def add_failure(email: str) -> None:
    # Forget the old emails, so the dictionary doesn't grow forever.
    for key in list(_failures):
        if not _recent(key):
            del _failures[key]
    _failures[email] = _recent(email) + [time.monotonic()]


def reset(email: str) -> None:
    _failures.pop(email, None)
