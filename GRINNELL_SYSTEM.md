# Grinnell Persona

## Run locally

Requires Node.js 24. The existing Android APK remains the earlier demo checkpoint; the updated source includes the Grinnell connection but has not been rebuilt into that APK.

```powershell
npm ci
npm start
```

Open http://127.0.0.1:3000, choose Student or Guest / Parent, then **Grinnell College**. The server loads `.env.local` automatically. It never sends `OPENAI_API_KEY` to the browser or mobile bundle. The current key was saved to that ignored file with the user's explicit approval. It should be rotated because it was shared in chat.

The last live request authenticated but failed with `429 / credit_balance_exhausted`. Add API credit at https://platform.openai.com/settings/organization/billing before running paid verification. ChatGPT subscription billing is separate. `OPENAI_MODEL` defaults to `gpt-6-astra`; access to that model was verified. `gpt-5.4-mini` is a configurable starter option for simpler experiments; it has not been live-tested here.

## What is implemented

1. **Discovery and ingestion.** Read Grinnell's public sitemap and linked pages. A persistent SQLite queue supports resuming in bounded batches. Crawl only official HTTPS domains, respect robots rules and noindex, verify redirect destinations, reject private IP destinations, limit download sizes/timeouts, and extract readable HTML/PDF content.
2. **Retrieval.** Chunked SQLite FTS5/BM25, title weighting, a searchable catalogue of discovered URLs, student-service query aliases, optional 512-dimensional `text-embedding-3-small` page vectors, and reciprocal-rank fusion. Embedding generation is an explicit paid command; no embeddings have been generated while credit is exhausted. Page embeddings use the title and first 10,000 characters, so long-document recall still depends on full-text chunks and live reads.
3. **Research.** The Responses API can call `search_campus`, read official pages/PDFs, follow links, and use hosted `web_search` restricted to `grinnell.edu`. Current questions force a web search. Top local matches are refreshed before synthesis. Research is bounded to five model rounds, ten local tool calls, and a 150-second HTTP deadline.
4. **Grounded presentation.** Structured answers identify sources per section. Unknown/non-official citation URLs are rejected; unsupported sections are removed or replaced with an explicit limitation. Sources distinguish directly checked pages, cached evidence, and search-only references. This checks provenance, not logical entailment; factual answer quality still needs live evaluation.
5. **Freshness.** ETag/Last-Modified conditional requests, content hashes, stale-vector invalidation, changed sitemap entries, removal of HTTP 404/410 pages, and scheduled recrawls. A portion of each batch is reserved for old pages so new discovery does not consume every slot. Fetched-at is never presented as an event date. The server refreshes 30 pages hourly by default; active questions also trigger fresh reads. Set `REFRESH_BATCH` / `REFRESH_MINUTES` for a larger service.
6. **App integration.** Grinnell onboarding choice, 45 topic prompts, streamed research status, follow-up conversation context, clickable sources, cancellation, distinct billing/network errors, and source search matches when AI is unavailable. Demo colleges remain separate. Grinnell's map tab links to official visitor information rather than showing fictional map pins.
7. **Basic server controls.** Server-side key, same-origin checks, optional bearer access code, input limits, per-IP request limits, three concurrent answers, constrained static file serving, and no stored chat transcript. OpenAI requests use `store:false`; this is not a claim of zero provider retention.

## Index management

```powershell
npm run index:status
npm run crawl -- --limit=200
# Continue known URLs without downloading the sitemap again:
npm run crawl -- --limit=500 --no-discover
# After API billing is available; this makes paid embedding requests:
npm run index:embed -- --limit=200
```

Data is in `.data/grinnell.sqlite` with WAL sidecars and is excluded from Git. Preserve it on a persistent disk. Run a single server instance and avoid overlapping manual crawls for now. Crawling does not consume OpenAI tokens; generated answers, hosted search, and embeddings do. Failed pages remain in the queue for later retry. Nothing bypasses login, paywalls, site access controls, or indexing restrictions.

The sitemap contains thousands of URLs; discovery is not the same as indexing. Use `npm run index:status` for actual coverage. A partial index is supplemented by official-domain web search and on-demand page reads. Refresh runs only while the server process is alive; this local setup does not provide hosted uptime.

## Tests and evaluation

```powershell
npm test
npm run mobile:bundle
npm run test:browser
npm --prefix mobile run lint
npm --prefix mobile run typecheck
# Paid end-to-end check, after funding the API account:
npm run test:live -- "Where can I find the current academic calendar?"
```

Offline tests cover source boundaries, redirect/size constraints, extraction, sitemap parsing, indexing updates/deletions, refresh fairness, citation filtering, tool continuation, forced live search, HTTP protection, billing failures, mobile UI, source links, followups, cancellation, demo isolation, and voice-controller/bridge behavior. Browser Grinnell responses are fixtures, not live AI quality results. The latest live answer test failed due to billing; do not count it as passed.

Before calling this production-ready, evaluate the questions in `evals/grinnell.json` with real credit, inspect every citation against its page, verify dates in America/Chicago, and test unknown/private questions. Include adversarial page instructions and conflicting/archived information. Availability and provenance checks cannot guarantee correct answers to every student question.

## Mobile and hosting

The web app works locally now. For phone access, run the server behind HTTPS, set a strong `PERSONA_API_TOKEN`, and set `HOST=0.0.0.0`. Startup refuses non-loopback exposure without the access code. `PUBLIC_ORIGIN` may name a separate frontend origin; the native WebView's `null` origin is accepted only when an access code is configured. Configure the server URL and **assistant access code** in the app's Connection settings; never enter an OpenAI key there. Access codes are held in browser session storage, not built into the APK.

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
- Semantic search is implemented but inactive until embeddings are built. Provider/tool-schema compatibility and answer quality still require the funded live smoke/evaluation run.
- No outgoing actions: the assistant cannot register a student, email staff, or book a room.

Official references: [Grinnell](https://www.grinnell.edu/), [Responses web search](https://developers.openai.com/api/docs/guides/tools-web-search), [function calling](https://developers.openai.com/api/docs/guides/function-calling), [structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [API errors](https://developers.openai.com/api/docs/guides/error-codes).
