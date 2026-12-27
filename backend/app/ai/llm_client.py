
#this is ollama expects a prompt 

# post to -> http://host.docker.internal:11434/api/chat
# {
#   "model": "qwen3:4b-instruct-2507-q4_K_M",
#   "messages": [{"role": "user", "content": "salam"}],
#   "stream": true
# }

import json
from collections.abc import AsyncIterator

import httpx

from app.core.config import get_settings

settings = get_settings()

class LLMError(Exception):
    """Raised when the model can't be reached or answers with an error."""

CHAT_URL = f"{settings.OLLAMA_BASE_URL}/api/chat"


async def is_online() -> bool:
    """True if Ollama answers."""
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            response = await client.get(f"{settings.OLLAMA_BASE_URL}/api/tags")
    except httpx.HTTPError:
        return False
    return response.status_code == 200


def check_for_error(status_code: int, body: dict) -> None:
    """Turn an Ollama error response into an LLMError."""
    if status_code != 200:
        message = body.get("error", f"status {status_code}")
        raise LLMError(f"Ollama error: {message}")

    if "error" in body:
        raise LLMError(f"Ollama error: {body['error']}")

def build_payload(prompt: str | list[dict], system: str | None = None) -> dict:
    """The JSON body Ollama expects."""
    messages = []
    if system:
        messages.append({"role": "system", "content": system})
    if isinstance(prompt, list):
        messages.extend(prompt)
    else:
        messages.append({"role": "user", "content": prompt})

    return {
        "model": settings.OLLAMA_MODEL,
        "messages": messages,
        "stream": True,
    }


async def stream_chat(prompt: str | list[dict], usage: dict | None = None, system: str | None = None) -> AsyncIterator[str]:
    """Send a prompt and yield the answer piece by piece."""
    payload = build_payload(prompt, system)

    try:
        async with httpx.AsyncClient(timeout=settings.LLM_TIMEOUT_SECONDS) as client:
            async with client.stream("POST", CHAT_URL, json=payload) as response:

                if response.status_code != 200:
                    await response.aread()
                    check_for_error(response.status_code, response.json())

                async for line in response.aiter_lines():
                    if line == "":
                        continue

                    chunk = json.loads(line)
                    check_for_error(200, chunk)

                    text = chunk["message"]["content"]
                    is_last = chunk["done"]

                    if text:
                        yield text

                    if is_last:
                        if usage is not None:
                            usage["input_tokens"] = chunk.get("prompt_eval_count", 0)
                            usage["output_tokens"] = chunk.get("eval_count", 0)
                        break

    except httpx.ConnectError:
        raise LLMError("Cannot reach Ollama. Is the Ollama app running?")
    except httpx.TimeoutException:
        raise LLMError("The model took too long to answer.")


EMBED_URL = f"{settings.OLLAMA_BASE_URL}/api/embed"


async def embed(texts: list[str]) -> list[list[float]]:
    """Turn each text into a vector of numbers"""
    payload = {"model": settings.EMBEDDING_MODEL, "input": texts}

    try:
        async with httpx.AsyncClient(timeout=settings.LLM_TIMEOUT_SECONDS) as client:
            response = await client.post(EMBED_URL, json=payload)
    except httpx.ConnectError:
        raise LLMError("Cannot reach Ollama. Is the Ollama app running?")
    except httpx.TimeoutException:
        raise LLMError("The embedding model took too long to answer.")

    body = response.json()
    check_for_error(response.status_code, body)
    return body["embeddings"]



async def chat_json(prompt: str, system: str, schema: dict, usage: dict | None = None) -> str:
    """Send a prompt and return one complete answer that follows a JSON schema."""
    payload = build_payload(prompt, system)
    payload["stream"] = False
    payload["format"] = schema
    payload["options"] = {"temperature": 0}

    try:
        async with httpx.AsyncClient(timeout=settings.LLM_TIMEOUT_SECONDS) as client:
            response = await client.post(CHAT_URL, json=payload)
    except httpx.ConnectError:
        raise LLMError("Cannot reach Ollama. Is the Ollama app running?")
    except httpx.TimeoutException:
        raise LLMError("The model took too long to answer.")

    body = response.json()
    check_for_error(response.status_code, body)
    if usage is not None:
        usage["input_tokens"] = body.get("prompt_eval_count", 0)
        usage["output_tokens"] = body.get("eval_count", 0)
    return body["message"]["content"]
