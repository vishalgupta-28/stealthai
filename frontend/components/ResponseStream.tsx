"use client";

import { motion } from "framer-motion";

type Props = {
  text: string;
  status: "idle" | "listening" | "auto_triggered" | "thinking" | "streaming";
  streamCycle: number;
};

export default function ResponseStream({ text, status, streamCycle }: Props) {
  return (
    <motion.div
      key={streamCycle}
      initial={{ opacity: 0.4 }}
      animate={{
        opacity: 1,
        x: status === "streaming" ? [18, 0] : 0,
      }}
      transition={{ duration: 0.28, ease: "easeOut" }}
      className="response-stream"
    >
      {status === "thinking" ? "Thinking..." : text || "Press Ctrl+Shift+A to capture context."}
    </motion.div>
  );
}
