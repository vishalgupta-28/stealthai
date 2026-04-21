from __future__ import annotations

import os
from typing import AsyncGenerator

from dotenv import load_dotenv
import anthropic
import openai

load_dotenv()


class AIEngine:
    def __init__(self):
        self.anthropic_client = None
        self.openai_client = None
        try:
            self.anthropic_client = anthropic.Anthropic(
                api_key=os.getenv("ANTHROPIC_API_KEY")
            )
        except Exception:
            self.anthropic_client = None

        try:
            self.openai_client = openai.OpenAI(
                api_key=os.getenv("OPENAI_API_KEY")
            )
        except Exception:
            self.openai_client = None
        self.anthropic_model = os.getenv("ANTHROPIC_MODEL", "claude-sonnet-4-5")
        self.openai_model = os.getenv("OPENAI_MODEL", "gpt-4o")
        self.max_tokens = int(os.getenv("MAX_TOKENS", 500))
        self.default_model = os.getenv("DEFAULT_MODEL", self.anthropic_model)

    async def stream_response(self, context: str, model: str | None = None) -> AsyncGenerator[str, None]:
        selected_model = model or self.default_model
        system_prompt = """You are a real-time AI assistant helping during a live
conversation/interview/meeting. Based on the screen content and audio
transcript provided, give a concise, helpful response.

Rules:
- Be brief and scannable (bullet points preferred)
- Lead with the most important point
- If it's a coding question, provide the solution directly
- If it's a behavioral question, give a structured STAR answer
- Max 150 words unless code is needed
- Never mention you are an AI assistant in the response itself"""

        if selected_model.startswith("gpt"):
            if self.openai_client is None:
                raise RuntimeError("OpenAI client initialization failed. Check OPENAI_API_KEY and dependencies.")
            stream = self.openai_client.responses.create(
                model=selected_model or self.openai_model,
                stream=True,
                instructions=system_prompt,
                input=context,
                max_output_tokens=self.max_tokens,
            )
            for event in stream:
                if event.type == "response.output_text.delta":
                    yield event.delta
            return

        if self.anthropic_client is not None:
            with self.anthropic_client.messages.stream(
                model=selected_model or self.anthropic_model,
                max_tokens=self.max_tokens,
                system=system_prompt,
                messages=[{"role": "user", "content": context}],
            ) as stream:
                for text in stream.text_stream:
                    yield text
            return

        if self.openai_client is None:
            raise RuntimeError("No AI client available. Install compatible dependencies and set API keys.")

        stream = self.openai_client.responses.create(
            model=self.openai_model,
            stream=True,
            instructions=system_prompt,
            input=context,
            max_output_tokens=self.max_tokens,
        )
        for event in stream:
            if event.type == "response.output_text.delta":
                yield event.delta
