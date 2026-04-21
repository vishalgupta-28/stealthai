require("dotenv").config();

const { app, BrowserWindow, globalShortcut, ipcMain, screen } = require("electron");
const path = require("path");
const log = require("electron-log");
const keytar = require("keytar");

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8000";
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

let overlayWindow;
let historyWindow;

const DEFAULT_SETTINGS = {
  model: "claude-sonnet-4-20250514",
  overlayPosition: "top-right",
  whisperModel: "base",
  continuousListening: false,
  hotkeys: {
    toggleVisibility: "CommandOrControl+Shift+Space",
    captureNow: "CommandOrControl+Shift+A",
    openHistory: "CommandOrControl+Shift+H",
  },
};

let continuousListening = DEFAULT_SETTINGS.continuousListening;

function positionOverlay(window, position) {
  const display = screen.getPrimaryDisplay();
  const { width, height } = display.workAreaSize;
  const windowWidth = 420;
  const windowHeight = 600;
  const margin = 20;

  const map = {
    "top-left": [margin, margin],
    "top-right": [width - windowWidth - margin, margin],
    "bottom-left": [margin, height - windowHeight - margin],
    "bottom-right": [width - windowWidth - margin, height - windowHeight - margin],
  };

  const [x, y] = map[position] || map["top-right"];
  window.setPosition(x, y);
}

function createOverlay() {
  overlayWindow = new BrowserWindow({
    width: 420,
    height: 600,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    focusable: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
  });

  overlayWindow.setContentProtection(true);
  positionOverlay(overlayWindow, DEFAULT_SETTINGS.overlayPosition);
  overlayWindow.loadURL(FRONTEND_URL);
  overlayWindow.setIgnoreMouseEvents(false);
}

function createHistoryWindow() {
  historyWindow = new BrowserWindow({
    width: 700,
    height: 620,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
  });
  historyWindow.loadURL(`${FRONTEND_URL}/history`);
}

function registerHotkeys(settings = DEFAULT_SETTINGS) {
  globalShortcut.unregisterAll();
  globalShortcut.register(settings.hotkeys.toggleVisibility, () => {
    if (!overlayWindow) return;
    if (overlayWindow.isVisible()) {
      overlayWindow.hide();
    } else {
      overlayWindow.show();
    }
  });

  globalShortcut.register(settings.hotkeys.captureNow, () => {
    overlayWindow?.webContents.send("trigger-capture");
  });

  globalShortcut.register(settings.hotkeys.openHistory, () => {
    if (!historyWindow) return;
    if (historyWindow.isVisible()) {
      historyWindow.hide();
    } else {
      historyWindow.show();
      historyWindow.focus();
    }
  });
}

app.whenReady().then(() => {
  createOverlay();
  createHistoryWindow();
  registerHotkeys();
});

ipcMain.on("set-ignore-mouse", (_, ignore) => {
  overlayWindow?.setIgnoreMouseEvents(ignore, { forward: true });
});

ipcMain.on("update-overlay-position", (_, position) => {
  positionOverlay(overlayWindow, position);
});

ipcMain.handle("keytar:set", async (_, key, value) => {
  try {
    if (!key || typeof key !== "string") {
      return false;
    }
    if (typeof value !== "string" || !value.trim()) {
      return false;
    }
    await keytar.setPassword("stealthai", key, value);
    return true;
  } catch (error) {
    log.error("Failed to set keytar secret", error);
    return false;
  }
});

ipcMain.handle("keytar:get", async (_, key) => {
  try {
    return await keytar.getPassword("stealthai", key);
  } catch (error) {
    log.error("Failed to get keytar secret", error);
    return null;
  }
});

ipcMain.handle("set-continuous-listening", async (_, enabled) => {
  continuousListening = Boolean(enabled);
  overlayWindow?.webContents.send("continuous-listening-updated", continuousListening);
  return continuousListening;
});

ipcMain.handle("get-hotkeys", async () => {
  return DEFAULT_SETTINGS.hotkeys;
});

ipcMain.handle("get-config", () => ({
  backendUrl: process.env.BACKEND_URL,
  defaultModel: process.env.DEFAULT_AI_MODEL,
  useDeepgram: process.env.USE_DEEPGRAM,
}));

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});
