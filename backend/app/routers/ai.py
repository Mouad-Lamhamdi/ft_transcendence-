import json
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.ai.deps import get_current_user_id
from app.ai.llm_client import LLMError, is_online, stream_chat
from app.core.database import get_db
from app.schemas.ai import AssistantRequest, ChatRequest, PromptRequest
from app.services import rag, rate_limit, recommendations

router = APIRouter(tags=["ai"])
Database = Annotated[Session, Depends(get_db)]
STREAM_HEADERS = {"Cache-Control": "no-cache", "X-Accel-Buffering": "no"}


def check_quota(db: Session, user_id: int) -> None:
    rate_limit.check_daily_budget(db, user_id)
    rate_limit.check_requests_per_minute(db, user_id)


ChatUser = Annotated[int, Depends(get_current_user_id)]


@router.get("/ollama/health")
async def ollama_health() -> dict[str, str]:
    """Used by the status page."""
    if not await is_online():
        raise HTTPException(status_code=503, detail="Ollama is not available.")
    return {"status": "ok"}


def sse(event: str, data) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


async def reply(user_id: int, prompt: str | list[dict], *, plain: bool, sources=None):
    """The frontend consumes text. The original AI routes consume named SSE events."""
    async def events():
        if sources is not None:
            if not plain:
                yield sse("sources", sources)
            if not sources:
                yield rag.NO_ANSWER if plain else sse("token", rag.NO_ANSWER)
                if not plain:
                    yield sse("done", "")
                return

        usage = {}
        pieces = 0
        system = rag.SYSTEM_PROMPT if sources is not None else None
        try:
            async for token in stream_chat(prompt, usage, system=system):
                pieces += 1
                yield token if plain else sse("token", token)
            if not plain:
                yield sse("done", "")
        except LLMError as error:
            if plain and not pieces:
                raise HTTPException(503, str(error)) from error
            yield str(error) if plain else sse("error", str(error))
        finally:
            tokens = usage.get("input_tokens", 0) + usage.get("output_tokens", 0)
            if not tokens and pieces:
                tokens = len(str(prompt)) // 4 + pieces
            rate_limit.add_tokens(user_id, tokens)

    if not plain:
        return StreamingResponse(events(), media_type="text/event-stream", headers=STREAM_HEADERS)

    # Detect an unavailable model before committing a 200 response to the browser.
    stream = events()
    first = await anext(stream, "")

    async def text():
        try:
            yield first
            async for token in stream:
                yield token
        finally:
            await stream.aclose()

    return StreamingResponse(text(), media_type="text/plain", headers=STREAM_HEADERS)


async def grounded_reply(db: Session, user_id: int, message: str, *, plain: bool):
    check_quota(db, user_id)
    try:
        results = await rag.retrieve(db, message)
    except LLMError as error:
        raise HTTPException(503, str(error)) from error

    prompt = rag.build_prompt(message, results)
    sources = rag.to_sources(results)
    recommendations.save_interests(db, user_id, results)
    db.close()
    return await reply(user_id, prompt, plain=plain, sources=sources)


@router.post("/ai/playground")
async def playground(body: PromptRequest, db: Database, user_id: ChatUser):
    check_quota(db, user_id)
    return await reply(user_id, body.message, plain=False)


@router.post("/ai/ask")
async def ask(body: PromptRequest, db: Database, user_id: ChatUser):
    return await grounded_reply(db, user_id, body.message, plain=False)


@router.post("/chat/stream")
async def chat(body: ChatRequest, db: Database, user_id: ChatUser):
    return await grounded_reply(db, user_id, body.prompt, plain=True)


@router.post("/assistant/chat/stream")
async def assistant(body: AssistantRequest, db: Database, user_id: ChatUser):
    check_quota(db, user_id)
    return await reply(user_id, [turn.model_dump() for turn in body.messages], plain=True)
