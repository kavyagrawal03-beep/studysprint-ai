# StudySprint

**Make Every Minute Move You Forward.**

StudySprint is a full-stack, offline-first study productivity and AI learning platform built with React 19, Vite, TypeScript, Tailwind CSS v4, Express, and server-side Google Gemini integration. All core study tools work offline using browser `localStorage`, while AI coaching and generation run safely through server-side `/api/ai/*` endpoints.

---

## Architecture Overview

- **Frontend:** React 19 + TypeScript + Vite SPA styled with Tailwind CSS v4 (AETHER X monochrome design system, dark Obsidian/Carbon and Porcelain light themes, English & Hindi/Devanagari typography).
- **Backend:** Express 4 server (`server.ts`) that:
  - Serves Vite middleware in development (`NODE_ENV !== 'production'`).
  - Serves the compiled `dist/` bundle with SPA fallback routing in production (`NODE_ENV === 'production'`).
  - Proxies all Gemini AI requests through `/api/ai/*` so `GEMINI_API_KEY` never reaches the browser.
  - Exposes `GET /api/health` for uptime checks and returns JSON `404` for unknown `/api/*` paths.
- **Authentication:** Optional Google Sign-In via Firebase Auth (`firebase/auth`) with popup OAuth and in-memory access tokens only. Guest mode works without any account setup.
- **Data Persistence:** Offline-first browser `localStorage` for study logs, subjects, schedules, notes, flashcards, tests, marksheets, streaks, and student profiles. No server database is required.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 4 |
| Motion & Graphics | Framer Motion, Lucide React, Three.js, `@paper-design/shaders-react` |
| Backend | Node.js, Express 4, `tsx`, `dotenv` |
| AI SDK | `@google/genai` (server-side only; `gemini-4-hydrogen` default, `gemini-3.5-flash-lite` fallback) |
| Auth | Firebase Authentication (Google Sign-In, optional) |

---

## Key Features (27 Modules)

- **Workspace & Core:** Dashboard, Subjects, Planner, Timetable, Calendar, Focus Center, Study History, Notifications, Profile, Settings
- **Notes & Practice:** Notes Studio (drawing + writing), Homework, Revision Center, Worksheet Center, Daily Quiz, Mistake Notebook
- **Assessments & Insights:** Test Center, Test Analytics, Test History, Exams Center, Marksheets, Analytics
- **Interactive Labs & AI:** AI Assistant, Learning Center (career/stream explorer), DSA Lab, Periodic Table, Calculator

---

## Server API Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health status & AI configuration check |
| `GET` | `/api/ai/status` | Active Gemini model availability |
| `POST` | `/api/ai/onboarding-analyze` | Student onboarding goal & priority plan |
| `POST` | `/api/ai/chat` | Context-aware AI study tutor chat |
| `POST` | `/api/ai/study-plan` | Basic study schedule generation |
| `POST` | `/api/ai/advanced-study-plan` | Detailed multi-subject plan |
| `POST` | `/api/ai/adaptive-rebalance` | Rebalance schedule around missed work |
| `POST` | `/api/ai/analyze-performance` | Study performance insights |
| `POST` | `/api/ai/generate-quiz` | Structured quiz generation |
| `POST` | `/api/ai/evaluate-subjective` | Written answer evaluation & feedback |
| `POST` | `/api/ai/notes-assist` | Summaries, key points, and note help |
| `POST` | `/api/ai/revision-coach` | Flashcards and revision coaching |
| `POST` | `/api/ai/exam-prep-plan` | Exam countdown preparation plan |
| `POST` | `/api/ai/homework-breakdown` | Step-by-step homework guidance |
| `POST` | `/api/ai/subject-intelligence` | Subject mastery insights |
| `POST` | `/api/ai/recommend-quiz-subject` | Next recommended quiz subject |
| `POST` | `/api/ai/marksheet-remark` | Report-card remarks grounded in scores |
| `POST` | `/api/ai/mistake-coach` | Missed-question remediation coaching |
| `POST` | `/api/ai/career-explore` | Academic stream & career exploration |

---

## Local Development

### Prerequisites
- Node.js 22+ (recommended)
- npm

### Installation
```bash
npm install
```

### Environment Variables
Copy `.env.example` to `.env` and fill in your values (never commit `.env`):

```env
GEMINI_API_KEY="your_gemini_api_key"
APP_URL="http://localhost:3000"
```

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | For AI features | Google Gemini API key read strictly on the server in `server.ts`. Core offline study tools work without it. |
| `APP_URL` | Optional | Public origin URL of the deployed app. |
| `PORT` | Optional | Server port (defaults to `3000`). |
| `NODE_ENV` | Production | Set to `production` to serve built static files from `dist/`. |

### Scripts
```bash
npm run dev      # Start full-stack Express + Vite dev server on port 3000
npm run lint     # Type-check with tsc --noEmit
npm run build    # Build production frontend bundle to dist/ (copies src/assets/)
npm run start    # Start server entry point (server.ts)
npm run preview  # Preview built dist/ frontend with Vite
npm run clean    # Remove dist/ and server.js
```

> **Asset Build Note:** `vite.config.ts` includes the `copy-unbundled-src-assets` plugin to copy `src/assets/` into `dist/src/assets/` during `npm run build` so welcome-page imagery continues resolving in production.

---

## Production Deployment

Because StudySprint is a **full-stack Express + React/Vite app** with server-side `/api/ai/*` endpoints, deploy it to a Node.js-capable host rather than a static-only host.

### Option 1: Google Cloud Run via AI Studio (Recommended)
1. Click **Publish** in the AI Studio workspace to deploy the full-stack server with HTTPS automatically enabled.
2. Ensure `GEMINI_API_KEY` is configured in the AI Studio **Secrets** panel so server-side AI features remain active.
3. Verify `GET /api/health` returns `{ "status": "ok" }` on the live URL.

### Option 2: External Node Host (Render, Railway, Cloud Run CLI)
1. Set environment variables: `NODE_ENV=production`, `GEMINI_API_KEY`, and `APP_URL`.
2. Build command: `npm install && npm run build`.
3. Start command: `npm run start` (requires Node.js with TypeScript execution support) or `npx tsx server.ts` on Node runtimes that do not run `.ts` files natively.
4. Confirm HTTPS, `dist/` static serving, and SPA fallback on refresh (e.g., reloading any route serves `dist/index.html`).

> **Why not static-only hosting?** Deploying only `dist/` to GitHub Pages or static Netlify without a backend will disable all `/api/ai/*` features unless you host `server.ts` separately and proxy `/api/*` requests to it.

---

## Security & Privacy Notes

- `GEMINI_API_KEY` is read exclusively in `server.ts` and never bundled into frontend JavaScript.
- `.gitignore` excludes `.env*` (keeping only `.env.example`), `node_modules/`, `dist/`, `build/`, and logs.
- `server.ts` sets `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`, and limits JSON payloads to `2mb`.
- `firebase-applet-config.json` contains public Firebase Web SDK configuration identifiers for optional Google Sign-In (not private server credentials). When deploying to a custom domain, add that domain under **Firebase Console → Authentication → Settings → Authorized domains** so Google OAuth popups work.

---

## Known Limitations

- **Browser-local persistence:** Study history, plans, notes, and profile settings are stored in browser `localStorage` and do not automatically sync across different devices or browsers unless exported/backed up.
- **AI dependency:** All `/api/ai/*` routes return HTTP `503` with a helpful message if `GEMINI_API_KEY` is not set; non-AI study tools continue functioning normally.
- **Google OAuth domain restriction:** Popups require the active deployment hostname to be authorized in Firebase Auth; Guest mode remains available everywhere.
- **Node `.ts` execution:** `"start": "node server.ts"` relies on the target runtime supporting native TypeScript execution; use `npx tsx server.ts` if deploying to an older Node.js LTS environment.

---

## Updating the Deployed App

1. Edit and verify changes locally with `npm run lint && npm run build`.
2. Sync your updates to GitHub using the AI Studio **GitHub** panel (or `git push`).
3. Re-deploy via the AI Studio **Publish** panel (or your connected host's auto-deploy pipeline) and verify `GET /api/health` on the live URL.
