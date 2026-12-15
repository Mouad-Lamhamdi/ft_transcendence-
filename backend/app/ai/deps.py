from fastapi import Header


def get_current_user_id(x_user_id: int = Header(default=1)) -> int:
    """TEMPORARY until real auth exists: read the user id from the X-User-Id header."""
    return x_user_id