import json

import httpx
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.core.config import get_settings

router = APIRouter()
settings = get_settings()


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    prompt: str | None = None
    messages: list[Message] | None = None


def _messages(request: ChatRequest) -> list[dict[str, str]]:
    if request.messages:
        return [message.model_dump() for message in request.messages]
    if request.prompt:
        return [{"role": "user", "content": request.prompt}]
    raise HTTPException(status_code=400, detail="A prompt or messages list is required.")


async def _stream(messages: list[dict[str, str]]):
    payload = {
        "model": settings.OLLAMA_MODEL,
        "messages": messages,
        "stream": True,
    }

    async with httpx.AsyncClient(timeout=None) as client:
        async with client.stream(
            "POST",
            f"{settings.OLLAMA_URL}/api/chat",
            json=payload,
        ) as response:
            response.raise_for_status()
            async for line in response.aiter_lines():
                if not line:
                    continue
                chunk = json.loads(line)
                content = chunk.get("message", {}).get("content", "")
                if content:
                    yield content
                if chunk.get("done"):
                    break


@router.post("/chat/stream")
@router.post("/assistant/chat/stream")
async def stream_chat(request: ChatRequest) -> StreamingResponse:
    return StreamingResponse(_stream(_messages(request)), media_type="text/plain")


@router.get("/ollama/health")
async def ollama_health() -> dict[str, str]:
    async with httpx.AsyncClient(timeout=5) as client:
        response = await client.get(f"{settings.OLLAMA_URL}/api/tags")
        response.raise_for_status()

    models = response.json().get("models", [])
    model_names = {model.get("name") for model in models}
    if settings.OLLAMA_MODEL not in model_names:
        raise HTTPException(
            status_code=503,
            detail=f"Ollama model '{settings.OLLAMA_MODEL}' is not available.",
        )

    return {
        "status": "ok",
        "ollama": "connected",
        "model": settings.OLLAMA_MODEL,
    }
