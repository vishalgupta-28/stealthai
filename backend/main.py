from __future__ import annotations

import asyncio
import os
from pathlib import Path

from fastapi import FastAPI, File, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
from dotenv import load_dotenv

from ai_engine import AIEngine
from context_builder import ContextBuilder
from session_store import SessionStore

load_dotenv()

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
DEEPGRAM_API_KEY = os.getenv("DEEPGRAM_API_KEY")
USE_DEEPGRAM = os.getenv("USE_DEEPGRAM", "true").lower() == "true"
DEFAULT_MODEL = os.getenv("DEFAULT_MODEL", "claude-sonnet-4-5")
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", 8000))
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000")

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in ALLOWED_ORIGINS.split(",") if origin.strip()],
    allow_methods=["*"],
    allow_headers=["*"],
)

ai_engine = AIEngine()
context_builder = ContextBuilder()
store = SessionStore()
UPLOAD_DIR = Path("./uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@app.get("/")
def root_status():
    return {"status": "ok", "service": "stealthai-backend"}


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "stealthai-backend",
        "use_deepgram": USE_DEEPGRAM,
        "default_model": DEFAULT_MODEL,
    }


@app.get("/api/v1/health")
def health_v1():
    return {
        "status": "healthy",
        "service": "stealthai-backend",
        "use_deepgram": USE_DEEPGRAM,
        "default_model": DEFAULT_MODEL,
    }


@app.post("/upload-doc")
async def upload_doc(file: UploadFile = File(...)):
    ext = Path(file.filename).suffix.lower()
    if ext not in {".pdf", ".docx"}:
        return JSONResponse(status_code=400, content={"error": "Only PDF/DOCX supported"})

    destination = UPLOAD_DIR / file.filename
    destination.write_bytes(await file.read())
    chunks = context_builder.rag.add_file(str(destination))
    return {"status": "ok", "filename": file.filename, "chunks_indexed": chunks}


@app.get("/history")
def get_history():
    rows = store.get_recent_entries(limit=100)
    return [
        {
            "id": row.id,
            "prompt": row.prompt,
            "response": row.response,
            "model": row.model,
            "created_at": row.created_at.isoformat(),
        }
        for row in rows
    ]


@app.websocket("/ws/assist")
async def websocket_assist(websocket: WebSocket):
    await websocket.accept()
    send_lock = asyncio.Lock()

    async def run_capture_and_stream(data: dict):
        screen_text = await context_builder.get_screen_text()
        audio_text = await context_builder.get_audio_transcript()
        retrieved = context_builder.rag.retrieve(f"{audio_text}\n{screen_text}", top_k=4)
        rag_context = "\n---\n".join(retrieved)

        full_context = context_builder.build_prompt(
            screen_text=screen_text,
            audio_text=audio_text,
            custom_docs=data.get("docs", ""),
            rag_context=rag_context,
        )
        selected_model = data.get("model") or ai_engine.default_model

        async with send_lock:
            await websocket.send_json({"type": "thinking", "content": ""})
        chunks = []
        async for chunk in ai_engine.stream_response(full_context, model=selected_model):
            chunks.append(chunk)
            async with send_lock:
                await websocket.send_json({"type": "chunk", "content": chunk})

        response_text = "".join(chunks)
        store.add_entry(prompt=full_context, response=response_text, model=selected_model)
        async with send_lock:
            await websocket.send_json({"type": "done"})

    async def continuous_auto_trigger_loop():
        while True:
            await asyncio.sleep(1.0)
            if not context_builder.audio.continuous_mode_enabled:
                continue
            if not context_builder.audio.detect_silence_after_speech():
                continue
            async with send_lock:
                await websocket.send_json({"type": "auto_trigger"})
            await run_capture_and_stream({"action": "capture_and_respond"})

    auto_task = asyncio.create_task(continuous_auto_trigger_loop())
    try:
        while True:
            data = await websocket.receive_json()
            action = data.get("action")

            if action == "capture_and_respond":
                await run_capture_and_stream(data)

            if action == "set_continuous_mode":
                context_builder.audio.continuous_mode_enabled = bool(data.get("enabled", False))
                await websocket.send_json(
                    {
                        "type": "continuous_mode",
                        "enabled": context_builder.audio.continuous_mode_enabled,
                    }
                )

    except WebSocketDisconnect:
        print("Client disconnected")
    finally:
        auto_task.cancel()
        try:
            await auto_task
        except asyncio.CancelledError:
            pass


async def _continuous_trigger_loop():
    while True:
        await asyncio.sleep(1.0)
        if not context_builder.audio.continuous_mode_enabled:
            continue
        if context_builder.audio.estimate_voice_activity():
            continue


if __name__ == "__main__":
    uvicorn.run("main:app", host=HOST, port=PORT, reload=False)
