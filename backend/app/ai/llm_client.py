
#this is ollama expects a prompt 

# post to -> http://host.docker.internal:11434/api/chat
# {
#   "model": "qwen3:4b-instruct-2507-q4_K_M",
#   "messages": [{"role": "user", "content": "salam"}],
#   "stream": false
# }

import httpx

from app.core.config import get_settings

settings = get_settings()


def ask(prompt: str) -> str:
    payload = {
        "model": settings.OLLAMA_MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "stream": False,
    }
    resp = httpx.post(
        f"{settings.OLLAMA_BASE_URL}/api/chat",
        json=payload,
        timeout=settings.LLM_TIMEOUT_SECONDS,
    )
    data = resp.json()
    return data["message"]["content"]