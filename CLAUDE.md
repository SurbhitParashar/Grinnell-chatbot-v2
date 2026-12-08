# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Grinnell Persona, a mobile-first campus assistant with five areas: Chat, Map, Calendar, Daily Do's and Journey. It is a framework-free ES-module web frontend served by a small Node 24 server. An Expo shell in `mobile/` embeds the same frontend, and a hosted Worker in `sites/` is generated from the same files.

**Read `HANDOFF.md` first when resuming.** It is a dated log, newest entry at the top, that records what is live, what is local-only, and what has not been verified. `GRINNELL_SYSTEM.md` is the runbook for the legacy crawler and research backend. Feature docs are in `docs/`: AGENT_CHAT, CAMPUS_MAP, MAP_QUESTIONS, DAILY_DOS and STUDENT_JOURNEY.

## Commands

```sh
npm ci                       # Node 24 required
npm start                    # http://127.0.0.1:3000 (local-only bind by default)
npm test                     # unit tests: node --test test/*.test.js
node --test test/chat-memory.test.js            # one unit test file
node --test --test-name-pattern="pattern" test/x.test.js
npm run test:browser         # Playwright: test/browser/*.spec.js
npx playwright test test/browser/daily.spec.js  # one browser spec
npm run mobile:bundle        # regenerate mobile/generated/campus-html.ts
npm --prefix mobile run lint
npm --prefix mobile run typecheck
node scripts/prepare-agent-site.mjs             # regenerate hosted Worker source in sites/grinnell-persona
```

- Playwright starts its own `node server.js` on port 3001 (override with `PERSONA_TEST_PORT`) and sets `AUTO_REFRESH=false`. It emulates a Pixel 7 and uses installed Google Chrome (`channel: 'chrome'`).
- On low-memory Windows runs, a full unit run in one process can be steadier: `node --test --test-isolation=none test/*.test.js`.
- Crawler and index commands for the legacy backend: `npm run crawl -- --limit=500`, `npm run index:status`. Don't run `index:embed` unless the provider is OpenAI.

## Architecture

### Active frontend (the MVP)
`index.html` loads Leaflet from `node_modules` and then `mvp-app.js` as an ES module. `mvp-app.js` is the orchestrator. It imports the feature modules: `agent-chat.js` (LLM chat, memory, actions), `chat-memory.js`/`chat-retrieval.js`, `campus-navigation.js`/`campus-explorer.js`/`campus-landmarks.js`/`campus-geometry.js`/`mvp-map.js` (map and routing), `calendar-model.js`, `daily-dos.js`, `inbox-events.js`, `student-journey.js`, `mvp-data.js`/`mvp-people.js` (prepared Grinnell data) and `mvp-voice.js`. Styles are in `mvp.css`.

Legacy files are kept but not used by the active UI: `app.js`, `api-client.js`, `data.js`, `knowledge.js`, `campus-map.js`, `map-data.js`, `styles.css`, `map.css` and `grinnell-questions.js`. They come from the earlier fictional Northbridge demo and the RAG UI.

All user state is stored in the browser: localStorage/sessionStorage keys such as `grinnell-calendar-v1`, `persona-daily-dos-v1`, `persona-student-journey-v1` and `persona-campus-start-pins`. There are no accounts and no real Gmail, Outlook or Google Calendar connections.

### Chat flow
Direct map, calendar and Daily Do's commands are handled on the device without a model call. Flexible questions go to `POST /api/persona` (`backend/persona-api.js`), which calls Groq `openai/gpt-oss-120b` with a fixed model and fixed caps. The client sends only selected snippets and bounded history. The model may choose only action IDs that the app supplies. Calendar and registration actions run locally, and registration is never submitted to the college. Journey profile data is sent to the model only if the user opts in.

### Three delivery targets from one source. Keep them in sync.
1. **Node server** (`server.js`): serves static files from a hard-coded **allowlist** (the `files` set, plus assets added in `createApp`). It also hosts `/api/persona`, `/api/health` and the legacy `/api/chat`. `/api/calendar/*` returns 410 because Google Calendar integration is paused on purpose. Don't resume it unless the user asks.
2. **Hosted Worker** (`scripts/prepare-agent-site.mjs`): inlines `backend/persona-api.js` and a second explicit asset allowlist into `sites/grinnell-persona/worker/index.js`. `sites/` is a separately versioned checkout and is gitignored. `persona-api.js` must therefore stay dependency-free, with no imports. Always regenerate the Worker from the root files; never copy old dist assets.
3. **Expo bundle** (`scripts/bundle-mobile.mjs`): concatenates the modules in a fixed order into one inline script. It **strips `import` lines and `export` keywords**, so every top-level name across modules shares one scope and must be unique. It sets `window.PERSONA_NATIVE = true`.

**When you add a new frontend module, register it in all three lists**: the server allowlist, the `files` array in `prepare-agent-site.mjs`, and the `modules` order in `bundle-mobile.mjs`. Place it after its dependencies in that order.

### Legacy research backend (`backend/`)
`config.js` (env and provider selection), `crawler.js` + `sources.js` (polite crawling of official domains, honoring robots), `store.js` (SQLite FTS5 in `.data/grinnell.sqlite`), `retrieval.js`, `research-context.js`, `agent.js`, and the provider adapters `groq.js`, `gemini.js` and `openrouter.js`. Together these serve `/api/chat`, which the active UI does not call. Evaluation questions are in `evals/grinnell.json`, and `npm run test:live` runs a live smoke test.

### Mobile (`mobile/`)
Expo SDK 57 with Expo Router. It is a WebView shell around the generated HTML, plus native speech via `expo-speech-recognition`. Expo Go does not include that module, so voice works only in the APK. See `mobile/AGENTS.md`: check versioned Expo docs before touching Expo APIs, use `npx expo install`, and never hand-edit `ios/` or `android/`. `mobile/generated/` is gitignored; rebuild it after changing any root web file.

## Project constraints (from HANDOFF.md)
- Never print or commit `.env.local` (it holds API keys). Never ask the user to paste keys into chat. The Worker reads `CUSTOMER_GROQ_API_KEY` or `GROQ_API_KEY`.
- Use free tiers only. Add no automatic paid-provider fallback and no automatic API retries in `/api/persona`.
- Never invent campus facts, coordinates or landmarks. For example, "Main Gate" is not a verified landmark, so it is a user-selected pin. Answers about unknown or private information should say so explicitly.
- Don't deploy to the public site unless the user asks. When reporting status, keep "verified" separate from "not verified" (for example live answer quality, physical microphone or GPS checks). Add a dated entry to the top of `HANDOFF.md` after significant work.
