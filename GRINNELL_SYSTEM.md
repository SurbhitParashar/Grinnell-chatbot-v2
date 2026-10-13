> Active provider (2026-10-07): **Groq**, model **openai/gpt-oss-120b**, using the existing locally saved Groq key. Requests go directly to Groq; no OpenAI or Gemini billing is needed. Keep the account on its Free plan. There is no automatic paid fallback or billing upgrade.

## Follow-up: automatic booking and voice submission - 2026-10-13

- Parser now handles ordinal dates (17th / seventeenth / on 17), named months, explicit time ranges (4pm to 5pm, 4 to 5 pm, 16:00 to 17:30), and spoken number hours. Preserves titles placed after the date/range and corrects `clas` to `class`. A day without month means its next occurrence; confirmation shows the resolved date and Chicago time. Invalid/ambiguous dates or ranges still ask for details.
- Browser voice uses continuous recognition, retains phrases across early recognition endings, and submits automatically after four seconds without speech/results. Tap mic again to finish immediately. Maximum session two minutes. Errors, tab changes, and background cancellation do not submit partial drafts.
- Native voice also uses continuous recognition, accumulates finalized phrases, and stops after four seconds without transcript updates before automatic submission. OS speech-service behavior can vary; physical microphone testing remains pending. Expo bundle updated; existing installed APK not rebuilt.
- Validation: all 78 unit tests passed in one process (`node --test --test-isolation=none test/*.test.js`); 18 targeted parser/native/browser-voice tests passed again after final fixes. Native lint and typecheck passed. Browser integration tests updated but this run was blocked before execution by Windows memory failures / worker exit 3221226505; do not claim the updated browser suite passed. Previous checkpoint's eight browser tests were for the prior voice behavior.


## Current MVP checkpoint - 2026-10-13

This section supersedes the historical provider/UI notes below.

- Active UI: Grinnell only, blank chat with voice/composer, underlined Chat / Map / Calendar navigation. Entry points: index.html, mvp-app.js, mvp.css. Old app.js/RAG APIs are retained but not called by this MVP chat.
- Answers: prepared sample data in mvp-data.js (17 topics, fictional events/classes), plus 761 public faculty/staff directory name/role/profile snapshots in mvp-people.js and four richer public profiles. No paid LLM calls. Unknown/private questions do not fabricate details. Directory refresh script: scripts/prepare-mvp-people.mjs.
- Calendar: localStorage grinnell-calendar-v1; Chicago time; sample classes; Week/Day time grid; Today/period navigation; click half-hour slots; create/edit/delete personal blocks; chat booking; overlapping blocks display side by side. Device/origin-local storage, not cloud backup. Open http://127.0.0.1:3000 consistently to retain the same saved blocks.
- Google Calendar PAUSED by explicit user request. UI makes no OAuth/calendar API calls; server returns 410 for /api/calendar/*. backend/google-calendar.js and its unit tests retained for later. Credentials stay ignored in .env.local. No successful real OAuth/Google booking was verified; Google tester access had blocked consent. Do not resume integration without a new user request.
- Map: native-to-page Leaflet 1.9.4, locally served JS/CSS, live OpenStreetMap tiles/attribution. No iframe. Pan/zoom and Campus reset. Official Grinnell map remains an external reference link. No custom routing or building search; tile labels depend on zoom. Internet needed for tiles, error notice on tile failures. Follow OSM tile policy before scaling deployment.
- Voice: existing browser/native recognition bridge preserved; browser mocked draft-only voice test passes. Physical microphone/Android build not reverified here. Expo HTML bundle updated; no new APK built.
- Validation: 73 unit tests passed; 8 mobile Chromium browser tests passed (booking persistence, edit/delete, sample registration, map rendering, voice draft and XSS handling); native expo lint and tsc --noEmit passed. Real map loaded 15 tiles in Chromium. Desktop/mobile visual inspection completed. Screenshots in ignored artifacts/.
- Local server running on port 3000. Start: npm start. Browser tests: npm run test:browser. Bundle: npm run mobile:bundle.


# Grinnell Persona

## Run locally

Requires Node.js 24. The existing Android APK remains the earlier demo checkpoint; the updated source includes the Grinnell connection but has not been rebuilt into that APK.

```powershell
npm ci
npm start
```

Open http://127.0.0.1:3000, choose Student or Guest / Parent, then **Grinnell College**. The server loads `.env.local` automatically. Provider keys stay on the server and never enter the browser or mobile bundle. Groq is the default; saved keys for other providers are ignored unless explicitly selected.

### Groq setup (default)

The existing project already has a working key. For a new installation, create a Free-plan key at https://console.groq.com/keys and add it to the ignored `.env.local`:

```dotenv
AI_PROVIDER=groq
GROQ_API_KEY=your_key_here
GROQ_MODEL=openai/gpt-oss-120b
```

Restart `npm start` after configuration changes. Verify `/api/health` reports `provider=groq`, `model=openai/gpt-oss-120b`, and `configured=true`. The model name is set in `backend/config.js` and overridden by `GROQ_MODEL` in `.env.local`. The Groq transport is `backend/groq.js`.

Groq currently lists 30 requests/minute, 1,000 requests/day, 8,000 tokens/minute, and 200,000 tokens/day for GPT-OSS 120B on Free. Account limits can change; check [Groq's limits](https://console.groq.com/docs/rate-limits). Several model requests may be needed per question. This is a limited free API, not unlimited service. The app cannot inspect or change account billing; do not upgrade the account for this free-only setup.

The Groq adapter requests either a research action or a complete structured answer in one JSON response, avoiding incompatible native tool/strict-output combinations and discarded draft answers. It uses the existing local index and live official-page reader, including PDFs. Evidence is deduplicated and bounded between rounds, with focused excerpts for long pages; missing details can trigger another read. Already-fetched current sources do not require a redundant search. A short explicit 429 Retry-After (up to 60 seconds) is retried once, with a visible status and cancellation support; long quota waits and authentication/billing errors surface without fallback. A provider JSON-validation rejection gets one format repair. No OpenAI embeddings or hosted search run in Groq mode.

### Optional Gemini setup

Create a key at https://aistudio.google.com/apikey and add it locally to the ignored file:

```dotenv
AI_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.8-flash
```

Restart the server after changing configuration. The user has saved a Gemini key; model discovery authenticated successfully. The free tier has project/model quotas and uses content to improve Google's products; use public campus questions, not private student records. This integration uses its own Grinnell index and live page tools; Google Search grounding is not enabled. See https://ai.google.dev/gemini-api/docs/pricing.

Optional legacy mode: set `AI_PROVIDER=openai`, `OPENAI_API_KEY`, and `OPENAI_MODEL`. This is never an automatic fallback. The old OpenAI account returned `credit_balance_exhausted`; no OpenAI calls are made in Groq or Gemini mode. OpenRouter is also explicitly selectable with `AI_PROVIDER=openrouter`, `OPENROUTER_API_KEY`, and `OPENROUTER_MODEL=openrouter/free`; its live availability was unreliable in earlier checks.

## What is implemented

1. **Discovery and ingestion.** Read Grinnell's public sitemap and linked pages. A persistent SQLite queue supports resuming in bounded batches. Crawl only official HTTPS domains, respect robots rules and noindex, verify redirect destinations, reject private IP destinations, limit download sizes/timeouts, and extract readable HTML/PDF content.
2. **Retrieval.** Chunked SQLite FTS5/BM25, title weighting, a searchable catalogue of discovered URLs, student-service query aliases, optional 512-dimensional `text-embedding-3-small` page vectors, and reciprocal-rank fusion. Gemini uses full-text retrieval and live page reads without OpenAI dependencies. Optional embedding generation is available only in explicitly selected OpenAI mode; no embeddings have been generated. Page embeddings use the title and first 10,000 characters, so long-document recall still depends on full-text chunks and live reads.
3. **Research.** Groq requests `search_campus` and `read_campus_page` through structured research decisions. It reads official pages/PDFs and follows links. Current questions refresh retrieved pages before using them as evidence. The optional Gemini adapter preserves parallel function-call IDs and thought signatures, then performs a separate JSON synthesis call. In optional OpenAI mode, hosted `web_search` is restricted to `grinnell.edu`. Top local matches are refreshed before synthesis. Research is bounded to five rounds, ten local tool calls, and a 150-second HTTP deadline; free-provider throttling can consume that deadline. Gemini may use one extra API call for final structured synthesis.
4. **Grounded presentation.** Answers now bring details into chat with calendar/schedule tables and labeled facts for addresses, hours, contacts, costs, eligibility, and requirements. The assistant reads relevant detail pages and uses broader page context instead of returning a link-only summary. Calendar extraction preserves year-column labels and row spans; old extracted pages are refreshed automatically on their next read. Follow-up history includes tables, facts, and source URLs. Structured answers identify sources per section. Unknown/non-official citation URLs are rejected; unsupported sections are removed or replaced with an explicit limitation. Sources distinguish directly checked pages, cached evidence, and search-only references. This checks provenance, not logical entailment; factual answer quality still needs live evaluation.
5. **Freshness.** ETag/Last-Modified conditional requests, content hashes, stale-vector invalidation, changed sitemap entries, removal of HTTP 404/410 pages, and scheduled recrawls. A portion of each batch is reserved for old pages so new discovery does not consume every slot. Fetched-at is never presented as an event date. The server refreshes 30 pages hourly by default; active questions also trigger fresh reads. Set `REFRESH_BATCH` / `REFRESH_MINUTES` for a larger service.
6. **App integration.** Grinnell onboarding choice, 45 topic prompts, streamed research status, follow-up conversation context, clickable sources, cancellation, distinct billing/network errors, and source search matches when AI is unavailable. Demo colleges remain separate. Grinnell's map tab links to official visitor information rather than showing fictional map pins.
7. **Basic server controls.** Server-side key, same-origin checks, optional bearer access code, input limits, per-IP request limits, three concurrent answers, constrained static file serving, and no stored chat transcript. OpenAI requests use `store:false`; Gemini uses stateless generateContent with history resent per request. Neither is a claim of zero provider retention.

## Index management

```powershell
npm run index:status
npm run crawl -- --limit=200
# Continue known URLs without downloading the sitemap again:
npm run crawl -- --limit=500 --no-discover
# Optional OpenAI mode only, with funded API billing:
npm run index:embed -- --limit=200
```

Data is in `.data/grinnell.sqlite` with WAL sidecars and is excluded from Git. Preserve it on a persistent disk. Run a single server instance and avoid overlapping manual crawls for now. Crawling needs no AI key or tokens. AI research and answer generation consume provider quota. Hosted search and optional embeddings in OpenAI mode incur separate usage. Failed pages remain in the queue for later retry. Nothing bypasses login, paywalls, site access controls, or indexing restrictions.

The sitemap contains thousands of URLs; discovery is not the same as indexing. Use `npm run index:status` for actual coverage. Groq and Gemini supplement the partial index with ranked sitemap URLs and on-demand page reads. They do not search the whole web. The optional OpenAI path additionally has hosted search. Refresh runs only while the server process is alive; this local setup does not provide hosted uptime.

## Tests and evaluation

Current Groq checkpoint: 64 local tests passed. A live spring-break answer returned the verified start/resumption dates, and mobile Chrome rendered a real calendar as 2 tables / 16 rows with no page overflow. Restaurant answers included correct published street addresses and phones but also unsupported descriptive wording; the calendar smoke likewise does not validate every generated date interpretation. Medium reasoning is enabled, but these observations still require a broader grounding evaluation. See `HANDOFF.md` for artifacts, provider errors, and remaining quality work.

```powershell
npm test
npm run mobile:bundle
npm run test:browser
npm --prefix mobile run lint
npm --prefix mobile run typecheck
# End-to-end provider check, after configuring a working key:
npm run test:live -- "Where can I find the current academic calendar?"
```

Offline tests cover source boundaries, redirect/size constraints, extraction, sitemap parsing, indexing updates/deletions, refresh fairness, citation filtering, tool continuation, forced live search, HTTP protection, billing failures, mobile UI, source links, followups, cancellation, demo isolation, and voice-controller/bridge behavior. Browser Grinnell responses are fixtures, not live AI quality results. Before the detail update, live Gemini 2.5 Flash checks passed for academic-calendar retrieval through CLI and mobile-size Chrome. After the update, a real Gemini 3.8 Flash response produced 4 calendar tables with 52 date/event rows, rendered successfully on mobile. Gemini 2.5 Flash then had a confirmed 20-request daily free quota exhaustion; further detailed restaurant and follow-up generation checks were blocked by provider errors/quota. A private-record check returned not_found without inventing personal records, though one contextual citation was weak. See HANDOFF.md for artifacts and remaining quality work.

Before calling this production-ready, evaluate the questions in `evals/grinnell.json` with a working provider key, inspect every citation against its page, verify dates in America/Chicago, and test unknown/private questions. Include adversarial page instructions and conflicting/archived information. Availability and provenance checks cannot guarantee correct answers to every student question.

## Mobile and hosting

The web app works locally now. For phone access, run the server behind HTTPS, set a strong `PERSONA_API_TOKEN`, and set `HOST=0.0.0.0`. Startup refuses non-loopback exposure without the access code. `PUBLIC_ORIGIN` may name a separate frontend origin; the native WebView's `null` origin is accepted only when an access code is configured. Configure the server URL and **assistant access code** in the app's Connection settings; never enter a provider API key there. Access codes are held in browser session storage, not built into the APK.

The Dockerfile is provided for deployment, with `.data` on a persistent volume and secrets supplied at runtime. The container build has not been tested and no public server has been deployed. Add real per-user authentication, shared rate limits, spend monitoring, backups, HTTPS/proxy configuration, and operations monitoring before a public launch. For multiple replicas, replace SQLite and in-memory rate limiting with shared services.

Rebuild the mobile app after the backend has a usable HTTPS address:

```powershell
npm run mobile:bundle
cd mobile
npx eas-cli@latest build --platform android --profile preview
```

Public source links open in the system browser in the updated native wrapper. Real speech recognition still requires a physical-phone test; the previous emulator environment was unreliable.

## Known coverage limits

- No authenticated student records, individual schedules, grades, private calendars, or form submission.
- Dynamic embedded calendars and third-party systems need dedicated source adapters. `/25-live-calendar` explicitly opted out of indexing; it is skipped. Do not infer today's events from archived articles.
- No OCR for scanned PDFs, general JavaScript rendering, or off-domain crawling. The public HTML/PDF reader explains unreadable content rather than inventing it.
- Semantic search is OpenAI-only and inactive until embeddings are built. Groq and Gemini use keyword retrieval. Full answer-quality evaluation remains required; smoke tests are not a guarantee of correctness.
- No outgoing actions: the assistant cannot register a student, email staff, or book a room.

Gemini references: [pricing](https://ai.google.dev/gemini-api/docs/pricing), [keys](https://ai.google.dev/gemini-api/docs/api-key), [generateContent](https://ai.google.dev/api/generate-content), [function calling](https://ai.google.dev/gemini-api/docs/function-calling).

Other references: [Grinnell](https://www.grinnell.edu/), [Responses web search](https://developers.openai.com/api/docs/guides/tools-web-search), [function calling](https://developers.openai.com/api/docs/guides/function-calling), [structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [API errors](https://developers.openai.com/api/docs/guides/error-codes).
