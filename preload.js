const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  setIgnoreMouse: (ignore) => ipcRenderer.send("set-ignore-mouse", ignore),
  onTriggerCapture: (callback) => {
    ipcRenderer.removeAllListeners("trigger-capture");
    ipcRenderer.on("trigger-capture", callback);
  },
  updateOverlayPosition: (position) => ipcRenderer.send("update-overlay-position", position),
  setSecret: (key, value) => ipcRenderer.invoke("keytar:set", key, value),
  getSecret: (key) => ipcRenderer.invoke("keytar:get", key),
  setContinuousListening: (enabled) => ipcRenderer.invoke("set-continuous-listening", enabled),
  getHotkeys: () => ipcRenderer.invoke("get-hotkeys"),
  onContinuousListeningUpdated: (callback) => {
    ipcRenderer.removeAllListeners("continuous-listening-updated");
    ipcRenderer.on("continuous-listening-updated", (_, enabled) => callback(Boolean(enabled)));
  },
});
