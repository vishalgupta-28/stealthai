"use client";

import { motion } from "framer-motion";

type Props = {
  onCapture: () => void;
  onToggleContinuous: () => void;
  continuousMode: boolean;
  hotkeys: {
    captureNow: string;
    toggleVisibility: string;
    openHistory: string;
  };
};

export default function CommandBar({
  onCapture,
  onToggleContinuous,
  continuousMode,
  hotkeys,
}: Props) {
  return (
    <div className="command-bar flex flex-col gap-2">
      <div className="flex gap-2">
        <button onClick={onCapture}>Capture now</button>
        <button onClick={onToggleContinuous}>
          {continuousMode ? "Disable continuous listening" : "Enable continuous listening"}
        </button>
        {continuousMode ? (
          <motion.span
            className="live-badge rounded-full px-2 py-0.5 text-xs font-semibold text-black"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ repeat: Infinity, duration: 1.2 }}
          >
            ● LIVE
          </motion.span>
        ) : (
          <span className="rounded-full bg-gray-700 px-2 py-0.5 text-xs text-gray-300">○ PAUSED</span>
        )}
      </div>
      <div className="text-[11px] text-zinc-400">
        Hotkeys: Capture ({hotkeys.captureNow}) | Toggle Overlay ({hotkeys.toggleVisibility}) |
        History ({hotkeys.openHistory})
      </div>
    </div>
  );
}
