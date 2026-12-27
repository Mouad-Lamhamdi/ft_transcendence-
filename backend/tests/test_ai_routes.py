from unittest.mock import patch

from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.ai.llm_client import LLMError, build_payload
from app.core.config import get_settings
from app.models import AIDocument, AIUsage
from app.services import rag, rate_limit
from test_api import API, ApiCase


class ChatTests(ApiCase):
    def setUp(self):
        super().setUp()
        self.enterContext(patch.object(rate_limit, "SessionLocal", sessionmaker(self.engine)))
        _, self.headers = self.register("reader")

    def test_chat_contracts(self):
        calls = []

        async def stream(prompt, usage, system=None):
            calls.append(build_payload(prompt, system))
            usage["output_tokens"] = 2
            yield "hello"
            yield " world"

        doc = AIDocument(source="vehicle", source_id="test-ev", title="EV", content="test car")
        turns = [{"role": "user", "content": "Hi"}, {"role": "assistant", "content": "Hello"},
                 {"role": "user", "content": "Show me cars"}]
        with patch("app.routers.ai.stream_chat", stream), patch.object(
            rag, "retrieve", return_value=[(doc, 0.9)]
        ):
            for path in ("/ai/ask", "/ai/playground"):
                r = self.client.post(API + path, headers=self.headers, json={"message": "cars"})
                self.assertTrue(r.headers["content-type"].startswith("text/event-stream"))
                self.assertIn("event: token", r.text)
                self.assertIn("event: done", r.text)
                self.assertEqual("event: sources" in r.text, path == "/ai/ask")
            for path, data in [("/chat/stream", {"prompt": "cars"}),
                               ("/assistant/chat/stream", {"messages": turns})]:
                self.assertEqual(self.client.post(API + path, json=data).status_code, 401)
                r = self.client.post(API + path, headers=self.headers, json=data)
                self.assertTrue(r.headers["content-type"].startswith("text/plain"))
                self.assertEqual(r.text, "hello world")
            self.assertEqual(calls[-1]["messages"], turns)
            self.assertIn("test car", calls[-2]["messages"][-1]["content"])

        with Session(self.engine) as db:
            self.assertEqual(db.scalar(select(AIUsage.tokens).where(AIUsage.window == "day")), 8)

    def test_chat_validation_limits_and_unavailable_model(self):
        def post(path, **data):
            return self.client.post(API + path, headers=self.headers, json=data)

        assistant = "/assistant/chat/stream"
        self.assertEqual(post("/ai/ask", message="   ").status_code, 422)
        self.assertEqual(post(assistant, messages=[{"role": "system", "content": "hi"}]).status_code, 422)
        with patch.object(rag, "retrieve", return_value=[]):
            self.assertEqual(post("/chat/stream", prompt="cars").text, rag.NO_ANSWER)

        async def offline(*args, **kwargs):
            raise LLMError("offline")
            yield

        with patch("app.routers.ai.stream_chat", offline):
            self.assertEqual(post(assistant, messages=[{"role": "user", "content": "hi"}]).status_code, 503)
            self.assertIn("event: error", post("/ai/playground", message="cars").text)
        with patch.object(get_settings(), "AI_REQUESTS_PER_MINUTE", 1):
            self.assertEqual(post("/chat/stream", prompt="cars").status_code, 429)
