# StealthAI

Invisible real-time AI assistant overlay for desktop workflows.

## Stack

- Electron desktop shell with transparent always-on-top overlay
- Next.js 14 overlay UI with WebSocket streaming
- FastAPI backend for OCR, audio transcript, AI streaming, and history
- SQLite local session persistence
- Local document upload + vector retrieval (Chroma)

## Run locally

1. Install root dependencies: `npm install`
2. Install frontend dependencies: `npm --prefix frontend install`
3. Install backend dependencies: `pip install -r backend/requirements.txt`
4. Start all services: `npm run dev`
5. In a separate terminal run Electron shell: `npm start`

## Hotkeys

- `Ctrl/Cmd + Shift + A`: capture and ask assistant
- `Ctrl/Cmd + Shift + Space`: show/hide overlay
- `Ctrl/Cmd + Shift + H`: toggle history window

## Notes

- The overlay is protected using `setContentProtection(true)`.
- Uploaded docs are indexed locally into `backend/chroma_store`.
- API keys are saved in OS keychain through `keytar`.

## Packaging

### macOS code sign + notarize

Set the environment variables before build:

- `APPLE_ID`
- `APPLE_APP_SPECIFIC_PASSWORD`
- `APPLE_TEAM_ID`
- `CSC_LINK`
- `CSC_KEY_PASSWORD`

Then run:

```bash
npm run build
```

### Windows NSIS + auto-start

- NSIS installer config is in root `package.json`.
- To auto-start on login, add `app.setLoginItemSettings({ openAtLogin: true })` per environment policy.
