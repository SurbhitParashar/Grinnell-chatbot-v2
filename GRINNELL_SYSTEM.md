# Grinnell Persona

## Run locally

Requires Node.js 24. The existing Android APK remains the earlier demo checkpoint; the updated source includes the Grinnell connection but has not been rebuilt into that APK.

```powershell
npm ci
npm start
```

Open http://127.0.0.1:3000, choose Student or Guest / Parent, then **Grinnell College**. The server loads `.env.local` automatically. Provider keys stay on the server and never enter the browser or mobile bundle. Gemini is now the default; the previously saved OpenAI key is ignored unless explicitly selected.

### Gemini setup (default)

Create a key at https://aistudio.google.com/apikey and add it locally to the ignored file:

```dotenv
AI_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-2.5-flash
```

Restart the server after changing configuration. The user has saved a Gemini key; model discovery authenticated successfully. The free tier has project/model quotas and uses content to improve Google's products; use public campus questions, not private student records. This integration uses its own Grinnell index and live page tools; Google Search grounding is not enabled. See https://ai.google.dev/gemini-api/docs/pricing.

Optional legacy mode: set `AI_PROVIDER=openai`, `OPENAI_API_KEY`, and `OPENAI_MODEL`. This is never an automatic fallback. The old OpenAI account returned `credit_balance_exhausted`; no OpenAI calls are made in Gemini mode.

## What is implemented

1. **Discovery and ingestion.** Read Grinnell's public sitemap and linked pages. A persistent SQLite queue supports resuming in bounded batches. Crawl only official HTTPS domains, respect robots rules and noindex, verify redirect destinations, reject private IP destinations, limit download sizes/timeouts, and extract readable HTML/PDF content.
2. **Retrieval.** Chunked SQLite FTS5/BM25, title weighting, a searchable catalogue of discovered URLs, student-service query aliases, optional 512-dimensional `text-embedding-3-small` page vectors, and reciprocal-rank fusion. Gemini uses full-text retrieval and live page reads without OpenAI dependencies. Optional embedding generation is available only in explicitly selected OpenAI mode; no embeddings have been generated. Page embeddings use the title and first 10,000 characters, so long-document recall still depends on full-text chunks and live reads.
3. **Research.** Gemini can call `search_campus`, read official pages/PDFs, and follow links. Current questions force local search and refresh retrieved pages before using them as evidence. The Gemini adapter preserves parallel function-call IDs and thought signatures, then performs a separate JSON synthesis call. In optional OpenAI mode, hosted `web_search` is restricted to `grinnell.edu`. Top local matches are refreshed before synthesis. Research is bounded to five rounds, ten local tool calls, and a 150-second HTTP deadline. Gemini may use one extra API call for final structured synthesis.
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

The sitemap contains thousands of URLs; discovery is not the same as indexing. Use `npm run index:status` for actual coverage. The Gemini path supplements the partial index with ranked sitemap URLs and on-demand page reads. It does not search the whole web. The optional OpenAI path additionally has hosted search. Refresh runs only while the server process is alive; this local setup does not provide hosted uptime.

## Tests and evaluation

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
- Semantic search is OpenAI-only and inactive until embeddings are built. Gemini uses keyword retrieval. Full answer-quality evaluation remains required; smoke tests are not a guarantee of correctness.
- No outgoing actions: the assistant cannot register a student, email staff, or book a room.

Gemini references: [pricing](https://ai.google.dev/gemini-api/docs/pricing), [keys](https://ai.google.dev/gemini-api/docs/api-key), [generateContent](https://ai.google.dev/api/generate-content), [function calling](https://ai.google.dev/gemini-api/docs/function-calling).

Other references: [Grinnell](https://www.grinnell.edu/), [Responses web search](https://developers.openai.com/api/docs/guides/tools-web-search), [function calling](https://developers.openai.com/api/docs/guides/function-calling), [structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [API errors](https://developers.openai.com/api/docs/guides/error-codes).
