import json

from fastapi.responses import StreamingResponse
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.ai.deps import get_current_user_id
from app.core.database import get_db
from app.services import rate_limit

from app.ai.llm_client import LLMError, stream_chat
from app.schemas.ai import PromptRequest

router = APIRouter(prefix="/ai", tags=["ai"])


def sse(event: str, data: str) -> str:
    """Format one Server-Sent Event."""
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


@router.post("/playground")
async def playground(
    body: PromptRequest,
    db: Session = Depends(get_db), #temp
    user_id: int = Depends(get_current_user_id), #TODO: replace with real auth on the user_id line
):
    rate_limit.check_daily_budget(db, user_id)
    rate_limit.check_requests_per_minute(db, user_id)

    async def events():
        usage = {}
        pieces = 0
        try:
            async for text in stream_chat(body.message, usage):
                pieces += 1
                yield sse("token", text)
            yield sse("done", "")
        except LLMError as error:
            yield sse("error", str(error))
        finally:
            tokens = usage.get("input_tokens", 0) + usage.get("output_tokens", 0)
            if tokens == 0 and pieces > 0:
                tokens = len(body.message) // 4 + pieces
            rate_limit.add_tokens(user_id, tokens)

    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )