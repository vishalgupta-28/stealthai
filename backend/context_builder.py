from __future__ import annotations

from audio_capture import AudioCapture
from rag_store import RagStore
from screen_capture import ScreenCapture


class ContextBuilder:
    def __init__(self):
        self.screen = ScreenCapture()
        self.audio = AudioCapture()
        self.rag = RagStore()
        self.audio.start_continuous_capture()

    async def get_screen_text(self) -> str:
        return await self.screen.get_screen_text_async()

    async def get_audio_transcript(self) -> str:
        return self.audio.get_transcript()

    def build_prompt(
        self,
        screen_text: str,
        audio_text: str,
        custom_docs: str = "",
        rag_context: str = "",
    ) -> str:
        prompt = f"""
=== AUDIO TRANSCRIPT (what was said) ===
{audio_text or "No audio captured yet"}

=== SCREEN CONTENT (what's visible) ===
{screen_text[:3000] if screen_text else "No screen content"}

=== CUSTOM KNOWLEDGE BASE ===
{custom_docs[:2000] if custom_docs else "None uploaded"}

=== RETRIEVED LOCAL DOC CHUNKS ===
{rag_context[:2500] if rag_context else "No matching chunks"}

=== TASK ===
Based on the above context, what is the best response or action I should take?
Analyze if there's a question being asked, a problem to solve, or context to react to.
"""
        return prompt
