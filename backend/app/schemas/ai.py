from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints, field_validator

Prompt = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]


class PromptRequest(BaseModel):
    message: Prompt


class ChatRequest(BaseModel):
    prompt: Prompt


class AssistantTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: Prompt


class AssistantRequest(BaseModel):
    messages: list[AssistantTurn] = Field(min_length=1, max_length=50)

    @field_validator("messages")
    @classmethod
    def last_turn_is_user(cls, messages: list[AssistantTurn]) -> list[AssistantTurn]:
        if messages[-1].role != "user":
            raise ValueError("The last message must be from the user")
        return messages
