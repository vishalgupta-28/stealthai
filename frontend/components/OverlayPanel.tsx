"use client";

import CommandBar from "./CommandBar";
import ResponseStream from "./ResponseStream";
import StatusBar from "./StatusBar";

type Props = {
  response: string;
  status: "idle" | "listening" | "auto_triggered" | "thinking" | "streaming";
  onCaptureAction: () => void;
  onToggleContinuousAction: () => void;
  continuousMode: boolean;
  streamCycle: number;
  hotkeys: {
    captureNow: string;
    toggleVisibility: string;
    openHistory: string;
  };
};

export default function OverlayPanel({
  response,
  status,
  onCaptureAction,
  onToggleContinuousAction,
  continuousMode,
  streamCycle,
  hotkeys,
}: Props) {
  return (
    <div className="pointer-events-auto w-[400px] overflow-y-auto rounded-2xl border border-white/10 bg-[rgba(10,10,15,0.82)] p-4 text-[13px] leading-6 text-zinc-200 shadow-[0_8px_32px_rgba(0,0,0,0.6)] backdrop-blur-[20px]">
      <StatusBar status={status} />
      <ResponseStream text={response} status={status} streamCycle={streamCycle} />
      <CommandBar
        onCapture={onCaptureAction}
        onToggleContinuous={onToggleContinuousAction}
        continuousMode={continuousMode}
        hotkeys={hotkeys}
      />
      <div className="mt-3 text-xs text-zinc-400">
        Ctrl+Shift+A Capture | Ctrl+Shift+Space Toggle
      </div>
    </div>
  );
}
