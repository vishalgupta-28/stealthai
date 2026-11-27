"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import OverlayPanel from "../components/OverlayPanel";
import SettingsPanel from "../components/SettingsPanel";
import { useElectronIPC } from "../hooks/useElectronIPC";
import { AssistantStatus, useWebSocket } from "../hooks/useWebSocket";

export default function OverlayPage() {
  const [response, setResponse] = useState("");
  const [status, setStatus] = useState<AssistantStatus>("idle");
  const [showAutoToast, setShowAutoToast] = useState(false);
  const [streamCycle, setStreamCycle] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [model, setModel] = useState("claude-sonnet-4-20250514");
  const [overlayPosition, setOverlayPosition] = useState("top-right");
  const [whisperModel, setWhisperModel] = useState("base");
  const [apiKey, setApiKey] = useState("");
  const [uploadedDocName, setUploadedDocName] = useState("");
  const [aiProfile, setAiProfile] = useState("job-interview");
  const [additionalContext, setAdditionalContext] = useState("");
  const { sendMessage, parsedMessage, connected, status: wsStatus } = useWebSocket(
    "ws://localhost:8000/ws/assist",
  );
  const { isContinuous, toggleContinuous, hotkeys } = useElectronIPC();

  useEffect(() => {
    if (!parsedMessage) return;
    if (parsedMessage.type === "auto_trigger") {
      setStatus("auto_triggered");
      setShowAutoToast(true);
      setTimeout(() => setShowAutoToast(false), 2000);
      return;
    }
    if (parsedMessage.type === "thinking") {
      setStatus("thinking");
      setResponse("");
      setStreamCycle((prev) => prev + 1);
    } else if (parsedMessage.type === "chunk") {
      setStatus("streaming");
      setResponse((prev) => prev + parsedMessage.content);
    } else if (parsedMessage.type === "done") {
      setStatus(isContinuous ? "listening" : "idle");
    } else if (parsedMessage.type === "continuous_mode") {
      setStatus(parsedMessage.enabled ? "listening" : "idle");
    }
  }, [parsedMessage, isContinuous]);

  useEffect(() => {
    if (wsStatus === "auto_triggered") {
      setStatus("auto_triggered");
      setShowAutoToast(true);
      setTimeout(() => setShowAutoToast(false), 2000);
      return;
    }
    if (status === "idle" && isContinuous) {
      setStatus("listening");
    } else if (status === "listening" && !isContinuous) {
      setStatus("idle");
    }
  }, [wsStatus, isContinuous, status]);

  const payload = useMemo(
    () =>
      JSON.stringify({
        action: "capture_and_respond",
        model,
        whisper_model: whisperModel,
        docs: `AI Profile: ${aiProfile}\nAdditional Context: ${additionalContext}`.trim(),
      }),
    [model, whisperModel, aiProfile, additionalContext],
  );

  useEffect(() => {
    if (typeof window !== "undefined" && window.electronAPI) {
      window.electronAPI.onTriggerCapture(() => {
        sendMessage(payload);
      });
    }
  }, [sendMessage, payload]);

  async function handleUpload(file: File) {
    const form = new FormData();
    form.append("file", file);
    await fetch("http://localhost:8000/upload-doc", { method: "POST", body: form });
    setUploadedDocName(file.name);
  }

  function onCapture() {
    sendMessage(payload);
  }

  function onToggleContinuous() {
    toggleContinuous();
    sendMessage(
      JSON.stringify({
        action: "set_continuous_mode",
        enabled: !isContinuous,
      }),
    );
  }

  async function saveApiKey() {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      return;
    }
    await window.electronAPI?.setSecret("provider_api_key", trimmed);
    setApiKey("");
  }

  useEffect(() => {
    window.electronAPI?.updateOverlayPosition(overlayPosition);
  }, [overlayPosition]);

  return (
    <div className="overlay-root">
      <motion.div
        className="pointer-events-auto grid h-11 w-[400px] grid-cols-[1fr_auto_1fr] items-center rounded-full border border-white/10 bg-[rgba(12,12,16,0.78)] px-3 shadow-[0_10px_26px_rgba(0,0,0,0.45)] backdrop-blur-xl"
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      >
        <div className="flex items-center gap-2 justify-self-start">
          <div
            aria-hidden="true"
            className="h-[18px] w-[18px] rounded-md bg-[radial-gradient(circle_at_30%_30%,#8b5cf6_0%,#22c55e_55%,#0ea5e9_100%)] shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_10px_20px_rgba(0,0,0,0.35)]"
          />
          <div className="text-sm font-bold tracking-[0.2px] text-zinc-100">StealthAI</div>
        </div>

        <div className="justify-self-center">
          <button
            className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold text-zinc-100 transition hover:bg-white/10"
            type="button"
          >
            Login / Signup
          </button>
        </div>

        <div className="flex gap-2 justify-self-end">
          <button
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/5 text-sm text-zinc-100 transition hover:bg-white/10"
            type="button"
            aria-label="Settings"
            title="Settings"
            onClick={() => setShowSettings((prev) => !prev)}
          >
            ⚙
          </button>
          <button
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/5 text-sm text-zinc-100 transition hover:bg-white/10"
            type="button"
            aria-label="Close"
            title="Close"
            onClick={() => window.close()}
          >
            ✕
          </button>
        </div>
      </motion.div>

      <SettingsPanel
        open={showSettings}
        onCloseAction={() => setShowSettings(false)}
        model={model}
        setModelAction={setModel}
        overlayPosition={overlayPosition}
        setOverlayPositionAction={setOverlayPosition}
        whisperModel={whisperModel}
        setWhisperModelAction={setWhisperModel}
        apiKey={apiKey}
        setApiKeyAction={setApiKey}
        onSaveApiKeyAction={saveApiKey}
        onDocUploadAction={handleUpload}
        uploadedDocName={uploadedDocName}
        aiProfile={aiProfile}
        setAiProfileAction={setAiProfile}
        additionalContext={additionalContext}
        setAdditionalContextAction={setAdditionalContext}
        connected={connected}
        hotkeys={hotkeys}
      />

      {(status === "listening" || status === "auto_triggered") && (
        <div className="waveform" aria-label="Listening waveform">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
      )}
      <AnimatePresence>
        {showAutoToast && (
          <motion.div
            className="toast"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.25 }}
          >
            Auto-triggered from voice end
          </motion.div>
        )}
      </AnimatePresence>
      <OverlayPanel
        response={response}
        status={status}
        onCaptureAction={onCapture}
        onToggleContinuousAction={onToggleContinuous}
        continuousMode={isContinuous}
        streamCycle={streamCycle}
        hotkeys={hotkeys}
      />
    </div>
  );
}
