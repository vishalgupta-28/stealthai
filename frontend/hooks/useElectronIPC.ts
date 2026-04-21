"use client";

import { useCallback, useEffect, useState } from "react";

type ElectronAPI = {
  onTriggerCapture: (cb: () => void) => void;
  setIgnoreMouse: (ignore: boolean) => void;
  updateOverlayPosition: (position: string) => void;
  setSecret: (key: string, value: string) => Promise<boolean>;
  getSecret: (key: string) => Promise<string | null>;
  setContinuousListening: (enabled: boolean) => Promise<boolean>;
  getHotkeys: () => Promise<{
    toggleVisibility: string;
    captureNow: string;
    openHistory: string;
  }>;
  onContinuousListeningUpdated: (cb: (enabled: boolean) => void) => void;
};

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export function useElectronIPC() {
  const [isContinuous, setIsContinuous] = useState(false);
  const [hotkeys, setHotkeys] = useState({
    toggleVisibility: "CommandOrControl+Shift+Space",
    captureNow: "CommandOrControl+Shift+A",
    openHistory: "CommandOrControl+Shift+H",
  });

  useEffect(() => {
    window.electronAPI?.getHotkeys().then((keys) => {
      if (keys) setHotkeys(keys);
    });
    window.electronAPI?.onContinuousListeningUpdated((enabled) => {
      setIsContinuous(enabled);
    });
  }, []);

  const toggleContinuous = useCallback(async () => {
    const next = !isContinuous;
    const confirmed = await window?.electronAPI?.setContinuousListening(next);
    if (typeof confirmed === "boolean") {
      setIsContinuous(confirmed);
      return confirmed;
    }
    return isContinuous;
  }, [isContinuous]);

  const electronAPI = typeof window !== "undefined" ? window.electronAPI : undefined;

  return {
    electronAPI,
    isContinuous,
    toggleContinuous,
    setIsContinuous,
    hotkeys,
  };
}
