import json

from fastapi import APIRouter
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
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    rate_limit.check_requests_per_minute(db, user_id)

    async def events():
        try:
            async for text in stream_chat(body.message):
                yield sse("token", text)
            yield sse("done", "")
        except LLMError as error:
            yield sse("error", str(error))

    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )