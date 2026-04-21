"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import OverlayPanel from "../components/OverlayPanel";
import { useElectronIPC } from "../hooks/useElectronIPC";
import { AssistantStatus, useWebSocket } from "../hooks/useWebSocket";

export default function OverlayPage() {
  const [response, setResponse] = useState("");
  const [status, setStatus] = useState<AssistantStatus>("idle");
  const [showAutoToast, setShowAutoToast] = useState(false);
  const [streamCycle, setStreamCycle] = useState(0);
  const [model, setModel] = useState("claude-sonnet-4-20250514");
  const [overlayPosition, setOverlayPosition] = useState("top-right");
  const [whisperModel, setWhisperModel] = useState("base");
  const [apiKey, setApiKey] = useState("");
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
    () => JSON.stringify({ action: "capture_and_respond", model, whisper_model: whisperModel }),
    [model, whisperModel],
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
      <div className="settings-row">
        <select value={model} onChange={(e) => setModel(e.target.value)}>
          <option value="claude-sonnet-4-20250514">Claude Sonnet 4</option>
          <option value="gpt-4o">GPT-4o</option>
        </select>
        <select value={overlayPosition} onChange={(e) => setOverlayPosition(e.target.value)}>
          <option value="top-right">Top Right</option>
          <option value="top-left">Top Left</option>
          <option value="bottom-right">Bottom Right</option>
          <option value="bottom-left">Bottom Left</option>
        </select>
        <select value={whisperModel} onChange={(e) => setWhisperModel(e.target.value)}>
          <option value="tiny">Whisper tiny</option>
          <option value="base">Whisper base</option>
          <option value="small">Whisper small</option>
        </select>
        <input
          value={apiKey}
          type="password"
          placeholder="API key"
          onChange={(e) => setApiKey(e.target.value)}
        />
        <button onClick={saveApiKey}>Save key</button>
        <span>{connected ? "WS connected" : "WS disconnected"}</span>
      </div>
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
        onCapture={onCapture}
        onToggleContinuous={onToggleContinuous}
        continuousMode={isContinuous}
        streamCycle={streamCycle}
        hotkeys={hotkeys}
        onDocUpload={handleUpload}
      />
    </div>
  );
}
