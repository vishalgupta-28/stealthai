from __future__ import annotations

import os
import threading
import time
from typing import Optional

import numpy as np
from dotenv import load_dotenv

load_dotenv()

USE_DEEPGRAM = os.getenv("USE_DEEPGRAM", "true").lower() == "true"
DEEPGRAM_API_KEY = os.getenv("DEEPGRAM_API_KEY")

if USE_DEEPGRAM:
    from deepgram import DeepgramClient, LiveOptions, LiveTranscriptionEvents

    class AudioCapture:
        def __init__(self):
            self.dg_client = DeepgramClient(DEEPGRAM_API_KEY)
            self.transcript = ""
            self.is_recording = False
            self.connection = None
            self.last_utterance_ts = 0.0
            self.last_auto_trigger_ts = 0.0
            self.silence_duration_trigger = float(os.getenv("SILENCE_DURATION_TRIGGER", "1.5"))

        def start_continuous_capture(self):
            if self.connection is not None:
                return
            self.is_recording = True
            self.connection = self.dg_client.listen.live.v("1")

            def on_transcript(client, result, **kwargs):
                sentence = result.channel.alternatives[0].transcript
                if sentence:
                    self.transcript = sentence
                    self.last_utterance_ts = time.time()

            self.connection.on(LiveTranscriptionEvents.Transcript, on_transcript)

            options = LiveOptions(
                model=os.getenv("DEEPGRAM_MODEL", "nova-2"),
                language=os.getenv("DEEPGRAM_LANGUAGE", "en-IN"),
                smart_format=True,
                interim_results=True,
                utterance_end_ms="1000",
                vad_events=True,
            )
            self.connection.start(options)

        def get_transcript(self) -> str:
            return self.transcript

        def estimate_voice_activity(self) -> bool:
            if not self.last_utterance_ts:
                return False
            return (time.time() - self.last_utterance_ts) < self.silence_duration_trigger

        def detect_silence_after_speech(self) -> bool:
            if not self.last_utterance_ts:
                return False
            now = time.time()
            silent_long_enough = (now - self.last_utterance_ts) >= self.silence_duration_trigger
            cooldown_elapsed = (now - self.last_auto_trigger_ts) >= self.silence_duration_trigger
            if silent_long_enough and cooldown_elapsed and self.transcript.strip():
                self.last_auto_trigger_ts = now
                return True
            return False

        def stop(self):
            self.is_recording = False
            if self.connection is not None:
                self.connection.finish()
                self.connection = None

else:
    import sounddevice as sd
    import whisper
    import torch
    from silero_vad import get_speech_timestamps, load_silero_vad

    class AudioCapture:
        def __init__(self, whisper_model: Optional[str] = None):
            model_name = whisper_model or os.getenv("WHISPER_MODEL_SIZE", "base")
            self.model = whisper.load_model(model_name)
            self.transcript = ""
            self.is_recording = False
            self.sample_rate = int(os.getenv("SAMPLE_RATE", "16000"))
            self.audio_channels = int(os.getenv("AUDIO_CHANNELS", "1"))
            self.buffer = []
            self.capture_thread: Optional[threading.Thread] = None
            self.continuous_mode_enabled = False
            self.vad_model = load_silero_vad()
            self.last_had_speech = False
            self.last_auto_trigger_ts = 0.0
            self.silence_seconds_required = float(os.getenv("SILENCE_DURATION_TRIGGER", "1.5"))
            self.auto_trigger_cooldown_seconds = 6.0
            self.min_speech_seconds = 0.8
            self.vad_threshold = float(os.getenv("VAD_THRESHOLD", "0.5"))
            self.question_words = (
                "who",
                "what",
                "when",
                "where",
                "why",
                "how",
                "can",
                "could",
                "would",
            )

        def start_continuous_capture(self) -> None:
            if self.capture_thread and self.capture_thread.is_alive():
                return
            self.is_recording = True

            def callback(indata, frames, time_info, status):
                if not self.is_recording:
                    return
                self.buffer.extend(indata[:, 0].tolist())
                max_samples = self.sample_rate * 30
                if len(self.buffer) > max_samples:
                    self.buffer = self.buffer[-max_samples:]

            def _worker():
                with sd.InputStream(
                    samplerate=self.sample_rate,
                    channels=self.audio_channels,
                    callback=callback,
                    dtype="float32",
                ):
                    while self.is_recording:
                        sd.sleep(100)

            self.capture_thread = threading.Thread(target=_worker, daemon=True)
            self.capture_thread.start()

        def get_transcript(self) -> str:
            if len(self.buffer) < self.sample_rate * 2:
                return ""
            audio_data = np.array(self.buffer[-self.sample_rate * 15 :], dtype=np.float32)
            result = self.model.transcribe(audio_data, language="en", fp16=False)
            self.transcript = result["text"].strip()
            return self.transcript

        def estimate_voice_activity(self) -> bool:
            if len(self.buffer) < self.sample_rate:
                return False
            latest = np.array(self.buffer[-self.sample_rate :], dtype=np.float32)
            rms = float(np.sqrt(np.mean(latest**2)))
            return rms > 0.01

        def _latest_window_tensor(self, seconds: int = 6):
            required = self.sample_rate * seconds
            if len(self.buffer) < required:
                return None
            window = np.array(self.buffer[-required:], dtype=np.float32)
            return torch.from_numpy(window)

        def _looks_like_question(self, transcript: str) -> bool:
            text = transcript.strip().lower()
            if not text:
                return False
            if text.endswith("?"):
                return True
            return text.split(" ", 1)[0] in self.question_words

        def detect_silence_after_speech(self) -> bool:
            now = time.time()
            if now - self.last_auto_trigger_ts < self.auto_trigger_cooldown_seconds:
                return False

            waveform = self._latest_window_tensor(seconds=6)
            if waveform is None:
                return False

            speech_segments = get_speech_timestamps(
                waveform,
                self.vad_model,
                sampling_rate=self.sample_rate,
                threshold=self.vad_threshold,
                min_speech_duration_ms=int(self.min_speech_seconds * 1000),
                min_silence_duration_ms=int(self.silence_seconds_required * 1000),
                return_seconds=True,
            )

            has_speech = len(speech_segments) > 0
            if has_speech:
                self.last_had_speech = True
                return False
            if not self.last_had_speech:
                return False

            self.last_had_speech = False
            transcript = self.get_transcript()
            if not self._looks_like_question(transcript):
                return False

            self.last_auto_trigger_ts = now
            return True

        def stop(self):
            self.is_recording = False
