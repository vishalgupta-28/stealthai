"use client";

import { FormEvent, useState } from "react";
import CommandBar from "./CommandBar";
import ResponseStream from "./ResponseStream";
import StatusBar from "./StatusBar";

type Props = {
  response: string;
  status: "idle" | "listening" | "auto_triggered" | "thinking" | "streaming";
  onCapture: () => void;
  onToggleContinuous: () => void;
  continuousMode: boolean;
  streamCycle: number;
  hotkeys: {
    captureNow: string;
    toggleVisibility: string;
    openHistory: string;
  };
  onDocUpload: (file: File) => Promise<void>;
};

export default function OverlayPanel({
  response,
  status,
  onCapture,
  onToggleContinuous,
  continuousMode,
  streamCycle,
  hotkeys,
  onDocUpload,
}: Props) {
  const [uploading, setUploading] = useState(false);

  async function handleUpload(event: FormEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    setUploading(true);
    await onDocUpload(file);
    setUploading(false);
  }

  return (
    <div className="glass-panel">
      <StatusBar status={status} />
      <ResponseStream text={response} status={status} streamCycle={streamCycle} />
      <div className="upload-row">
        <input type="file" accept=".pdf,.doc,.docx" onInput={handleUpload} />
        <span>{uploading ? "Indexing..." : "Upload docs for RAG"}</span>
      </div>
      <CommandBar
        onCapture={onCapture}
        onToggleContinuous={onToggleContinuous}
        continuousMode={continuousMode}
        hotkeys={hotkeys}
      />
      <div className="hotkey-hint">Ctrl+Shift+A Capture | Ctrl+Shift+Space Toggle</div>
    </div>
  );
}
