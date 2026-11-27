"use client";

import { FormEvent, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

type Props = {
  open: boolean;
  onCloseAction: () => void;
  model: string;
  setModelAction: (value: string) => void;
  overlayPosition: string;
  setOverlayPositionAction: (value: string) => void;
  whisperModel: string;
  setWhisperModelAction: (value: string) => void;
  apiKey: string;
  setApiKeyAction: (value: string) => void;
  onSaveApiKeyAction: () => Promise<void>;
  onDocUploadAction: (file: File) => Promise<void>;
  uploadedDocName: string;
  aiProfile: string;
  setAiProfileAction: (value: string) => void;
  additionalContext: string;
  setAdditionalContextAction: (value: string) => void;
  connected: boolean;
  hotkeys: {
    captureNow: string;
    toggleVisibility: string;
    openHistory: string;
  };
};

export default function SettingsPanel({
  open,
  onCloseAction,
  model,
  setModelAction,
  overlayPosition,
  setOverlayPositionAction,
  whisperModel,
  setWhisperModelAction,
  apiKey,
  setApiKeyAction,
  onSaveApiKeyAction,
  onDocUploadAction,
  uploadedDocName,
  aiProfile,
  setAiProfileAction,
  additionalContext,
  setAdditionalContextAction,
  connected,
  hotkeys,
}: Props) {
  const [uploading, setUploading] = useState(false);

  async function handleUpload(event: FormEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    setUploading(true);
    await onDocUploadAction(file);
    setUploading(false);
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="pointer-events-auto w-[400px] rounded-[28px] border border-white/10 bg-[rgba(10,12,16,0.82)] p-4 text-zinc-100 shadow-[0_20px_80px_rgba(0,0,0,0.5)] backdrop-blur-2xl"
          initial={{ opacity: 0, y: -10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
        >
          <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <div className="text-sm font-semibold">Settings</div>
              <div className="text-[11px] text-zinc-400">
                Configure your overlay, AI model, and context inputs.
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseAction}
              className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-300 transition hover:bg-white/10"
            >
              Done
            </button>
          </div>

          <div className="space-y-4 text-sm">
            <section className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                Updates
              </div>
              <div className="flex items-center justify-between rounded-xl border border-emerald-400/15 bg-emerald-500/5 px-3 py-2">
                <div>
                  <div className="text-sm font-medium">v1.0.15</div>
                  <div className="text-[11px] text-zinc-400">Latest local build. Status: stable.</div>
                </div>
                <div className="text-xs font-medium text-emerald-300">You are up to date</div>
              </div>
            </section>

            <section className="space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                  Model
                </label>
                <select
                  value={model}
                  onChange={(e) => setModelAction(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-zinc-100 outline-none transition focus:border-cyan-400/40"
                >
                  <option value="claude-sonnet-4-20250514">Claude Sonnet 4</option>
                  <option value="gpt-4o">GPT-4o</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                  AI Profile
                </label>
                <select
                  value={aiProfile}
                  onChange={(e) => setAiProfileAction(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-zinc-100 outline-none transition focus:border-cyan-400/40"
                >
                  <option value="job-interview">Job Interview</option>
                  <option value="sales-call">Sales Call</option>
                  <option value="meeting-notes">Meeting Notes</option>
                  <option value="coding-assistant">Coding Assistant</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                    Overlay Corner
                  </label>
                  <select
                    value={overlayPosition}
                    onChange={(e) => setOverlayPositionAction(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-zinc-100 outline-none transition focus:border-cyan-400/40"
                  >
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                    Whisper Model
                  </label>
                  <select
                    value={whisperModel}
                    onChange={(e) => setWhisperModelAction(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-zinc-100 outline-none transition focus:border-cyan-400/40"
                  >
                    <option value="tiny">Tiny</option>
                    <option value="base">Base</option>
                    <option value="small">Small</option>
                  </select>
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                  Resume / Knowledge Base
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-2">
                  <label className="cursor-pointer rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-xs font-medium text-cyan-200 transition hover:bg-cyan-400/20">
                    Upload PDF
                    <input type="file" accept=".pdf,.doc,.docx" className="hidden" onInput={handleUpload} />
                  </label>
                  <span className="truncate text-xs text-zinc-400">
                    {uploading ? "Indexing document..." : uploadedDocName || "No resume uploaded"}
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                  Additional Context
                </label>
                <textarea
                  value={additionalContext}
                  onChange={(e) => setAdditionalContextAction(e.target.value)}
                  rows={4}
                  placeholder="e.g. Use C++ for DSA problems. My target company is Google."
                  className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-cyan-400/40"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                  API Key
                </label>
                <div className="flex gap-2">
                  <input
                    value={apiKey}
                    type="password"
                    placeholder="Paste provider API key"
                    onChange={(e) => setApiKeyAction(e.target.value)}
                    className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-cyan-400/40"
                  />
                  <button
                    type="button"
                    onClick={onSaveApiKeyAction}
                    className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs font-medium text-emerald-200 transition hover:bg-emerald-400/20"
                  >
                    Save
                  </button>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                How To Use
              </div>
              <ul className="space-y-1 text-xs leading-5 text-zinc-300">
                <li>1. Click <span className="font-medium text-zinc-100">Login / Signup</span> to prepare your profile flow.</li>
                <li>2. Choose a model and AI profile that matches your use case.</li>
                <li>3. Upload a PDF resume or notes so the assistant can ground its answers.</li>
                <li>4. Press <span className="font-medium text-zinc-100">Capture now</span> or enable live listening for automatic triggers.</li>
                <li>5. Keep the overlay in your preferred corner and use the global hotkeys below.</li>
              </ul>
            </section>

            <section className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
              <div className="mb-2 flex items-center justify-between">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                  Global Shortcuts
                </div>
                <div
                  className={`rounded-full px-2 py-1 text-[10px] font-semibold ${
                    connected
                      ? "bg-emerald-400/15 text-emerald-200"
                      : "bg-amber-400/15 text-amber-200"
                  }`}
                >
                  {connected ? "Connected" : "Waiting for backend"}
                </div>
              </div>
              <div className="space-y-2 text-xs text-zinc-300">
                <div className="flex items-center justify-between rounded-xl border border-white/8 px-3 py-2">
                  <span>Capture now</span>
                  <span className="rounded-lg bg-white/5 px-2 py-1 text-zinc-100">{hotkeys.captureNow}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/8 px-3 py-2">
                  <span>Toggle overlay</span>
                  <span className="rounded-lg bg-white/5 px-2 py-1 text-zinc-100">{hotkeys.toggleVisibility}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/8 px-3 py-2">
                  <span>History panel</span>
                  <span className="rounded-lg bg-white/5 px-2 py-1 text-zinc-100">{hotkeys.openHistory}</span>
                </div>
              </div>
            </section>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
