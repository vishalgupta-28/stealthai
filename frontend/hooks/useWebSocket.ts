"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type AssistantStatus = "idle" | "listening" | "auto_triggered" | "thinking" | "streaming";

type ServerMessage =
  | { type: "auto_trigger" }
  | { type: "thinking"; content?: string }
  | { type: "chunk"; content: string }
  | { type: "done" }
  | { type: "continuous_mode"; enabled: boolean };

export function useWebSocket(url: string) {
  const wsRef = useRef<WebSocket | null>(null);
  const [lastMessage, setLastMessage] = useState<string | null>(null);
  const [parsedMessage, setParsedMessage] = useState<ServerMessage | null>(null);
  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState<AssistantStatus>("idle");

  const sendMessage = useCallback((message: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(message);
    }
  }, []);

  useEffect(() => {
    const ws = new WebSocket(url);
    wsRef.current = ws;
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onerror = () => setConnected(false);
    ws.onmessage = (event) => {
      setLastMessage(event.data);
      const msg = JSON.parse(event.data) as ServerMessage;
      setParsedMessage(msg);

      if (msg.type === "auto_trigger") {
        setStatus("auto_triggered");
        sendMessage(JSON.stringify({ action: "capture_and_respond" }));
      } else if (msg.type === "thinking") {
        setStatus("thinking");
      } else if (msg.type === "chunk") {
        setStatus("streaming");
      } else if (msg.type === "done") {
        setStatus("idle");
      }
    };
    return () => ws.close();
  }, [url, sendMessage]);

  return { sendMessage, lastMessage, parsedMessage, connected, status, setStatus };
}
