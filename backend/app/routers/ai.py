import json

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.ai.deps import get_current_user_id
from app.ai.llm_client import LLMError, stream_chat
from app.core.database import get_db
from app.schemas.ai import PromptRequest
from app.services import rag, rate_limit, recommendations
router = APIRouter(prefix="/ai", tags=["ai"])


def sse(event: str, data) -> str:
    """Format one Server-Sent Event."""
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


@router.post("/playground")
async def playground(
    body: PromptRequest,
    db: Session = Depends(get_db), #temp
    user_id: int = Depends(get_current_user_id), #TODO: replace with real auth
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

@router.post("/ask")
async def ask(
    body: PromptRequest, db: Session = Depends(get_db), user_id: int = Depends(get_current_user_id)) :  # TODO: replace with real auth
    rate_limit.check_daily_budget(db, user_id)
    rate_limit.check_requests_per_minute(db, user_id)

    try:
        results = await rag.retrieve(db, body.message)
    except LLMError as error:
        raise HTTPException(status_code=503, detail=str(error))

    prompt = rag.build_prompt(body.message, results)
    sources = rag.to_sources(results)
    recommendations.save_interests(db, user_id, results)
    db.close()

    async def events():
        usage = {}
        pieces = 0
        yield sse("sources", sources)
        if not results:
            yield sse("token", rag.NO_ANSWER)
            yield sse("done", "")
            return
        try:
            async for text in stream_chat(prompt, usage, system=rag.SYSTEM_PROMPT):
                pieces += 1
                yield sse("token", text)
            yield sse("done", "")
        except LLMError as error:
            yield sse("error", str(error))
        finally:
            tokens = usage.get("input_tokens", 0) + usage.get("output_tokens", 0)
            if tokens == 0 and pieces > 0:
                tokens = len(prompt) // 4 + pieces
            rate_limit.add_tokens(user_id, tokens)

    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )