"""Thin provider layer so the bot can use Claude or OpenAI."""

import os
from typing import List, Protocol

import httpx

SYSTEM_PROMPT = (
    "You are a friendly support assistant for a small business. Answer only from the "
    "provided context. If the context does not contain the answer, say you are not sure "
    "and that a team member will follow up. Keep answers short. Cite sources as [1], [2]."
)


class ChatModel(Protocol):
    def answer(self, question: str, context: List[str]) -> str: ...


def build_prompt(question: str, context: List[str]) -> str:
    numbered = "\n\n".join(f"[{i + 1}] {c}" for i, c in enumerate(context))
    return f"Context:\n{numbered}\n\nCustomer question: {question}"


class AnthropicModel:
    def __init__(self, api_key: str, model: str = "claude-sonnet-5-5") -> None:
        self.api_key = api_key
        self.model = model

    def answer(self, question: str, context: List[str]) -> str:
        r = httpx.post(
            "https://api.anthropic.com/v1/messages",
            headers={"x-api-key": self.api_key, "anthropic-version": "2023-06-01"},
            json={
                "model": self.model,
                "max_tokens": 500,
                "system": SYSTEM_PROMPT,
                "messages": [{"role": "user", "content": build_prompt(question, context)}],
            },
            timeout=30,
        )
        r.raise_for_status()
        return "".join(b["text"] for b in r.json()["content"] if b["type"] == "text")


class OpenAIModel:
    def __init__(self, api_key: str, model: str = "gpt-4o-mini") -> None:
        self.api_key = api_key
        self.model = model

    def answer(self, question: str, context: List[str]) -> str:
        r = httpx.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {self.api_key}"},
            json={
                "model": self.model,
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": build_prompt(question, context)},
                ],
            },
            timeout=30,
        )
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"]


def model_from_env() -> ChatModel:
    provider = os.getenv("AI_PROVIDER", "anthropic")
    if provider == "openai":
        return OpenAIModel(os.environ["OPENAI_API_KEY"])
    return AnthropicModel(os.environ["ANTHROPIC_API_KEY"])
