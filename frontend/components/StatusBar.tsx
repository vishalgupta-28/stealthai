"use client";

import { motion } from "framer-motion";

type Props = {
  status: "idle" | "listening" | "auto_triggered" | "thinking" | "streaming";
};

export default function StatusBar({ status }: Props) {
  if (status === "thinking") {
    return (
      <div className="status-bar flex items-center gap-2">
        <motion.span
          className="inline-block h-3 w-3 rounded-full border-2 border-blue-300 border-t-blue-600"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
        />
        <span>Thinking...</span>
      </div>
    );
  }

  if (status === "listening") {
    return (
      <div className="status-bar flex items-center gap-2">
        <motion.span
          className="inline-block h-2.5 w-2.5 rounded-full bg-green-400"
          animate={{ scale: [1, 1.3, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ repeat: Infinity, duration: 1 }}
        />
        <span>Listening...</span>
      </div>
    );
  }

  if (status === "auto_triggered") {
    return (
      <div className="status-bar status-auto-triggered flex items-center gap-2 rounded px-2 py-1">
        <motion.span
          className="inline-block h-2.5 w-2.5 rounded-full bg-yellow-300"
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 0.6 }}
        />
        <span>Voice detected - capturing</span>
      </div>
    );
  }

  if (status === "streaming") {
    return (
      <div className="status-bar flex items-center gap-2">
        <motion.span
          className="inline-block h-2.5 w-2.5 rounded-full bg-blue-400"
          animate={{ scale: [1, 1.2, 1], opacity: [0.6, 1, 0.6] }}
          transition={{ repeat: Infinity, duration: 0.8 }}
        />
        <span>Responding...</span>
      </div>
    );
  }

  return (
    <div className="status-bar flex items-center gap-2">
      <span className="inline-block h-2.5 w-2.5 rounded-full bg-gray-400" />
      <span>Ready</span>
    </div>
  );
}
