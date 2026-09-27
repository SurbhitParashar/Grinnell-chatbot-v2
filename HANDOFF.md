# Persona Campus — working status

Updated: 2026-09-27. Read this file first when resuming. Full runbook: `GRINNELL_SYSTEM.md`.

## Grinnell implementation checkpoint

- **Implemented:** persistent sitemap/link discovery, resumable polite HTML/PDF crawler, official-domain/robots/noindex restrictions, chunked SQLite FTS5 search, ranked URL discovery, optional page embeddings with rank fusion, change detection and conditional refresh, scheduled recrawling, and deletion/opt-out invalidation.
- **Implemented:** server-side Responses API research loop using GPT-6 Astra, official-domain web search, local search/read tools, strict structured answers, source provenance checks, current-date instructions, bounded research, and follow-up context.
- **Implemented:** Grinnell campus choice, 45 live-question prompts, streamed progress, per-section source links and check times, explicit partial/unknown answers, retry/connection UI, source matches on provider failure, cancellation, and official visitor-guide map behavior. Demo answers never substitute for Grinnell answers.
- **Implemented:** local-only server default, origin checks, optional access code required for LAN/public binding, rate/concurrency/body limits, Dockerfile (not built), tests, and evaluation questions.
- **Actual local corpus after two crawl batches:** 267 pages / 832 chunks; 7,543 URLs discovered; 48 failed/skipped URLs. This is partial coverage, not the complete site. Data is retained in ignored `.data/grinnell.sqlite`; use `npm run index:status` for newer numbers. A server refresh may advance these counts.
- **Blocking external condition:** user's key is saved with explicit permission in ignored `.env.local`. Model metadata request authenticated and confirmed access to `gpt-6-astra`. The actual Responses request returned HTTP 429, `credit_balance_exhausted`. Do not misreport this as a transient rate limit, authentication failure, or a passed live answer test. No repeated paid retries until billing changes.
- **Not yet verified:** generated-answer quality and full live tool-loop/schema behavior; no embeddings generated (billing blocked). Browser AI answers are fixtures. Live smoke command is ready for after billing is funded.
- **Validation:** 44 unit/controller/backend tests (27 original + 17 Grinnell), 11 browser tests, mobile lint and typecheck passed. Latest backend run includes opt-out invalidation and deep-page passage retrieval. Grinnell browser responses are mocked fixtures; funded live generation remains unverified.
- Local web server started at http://127.0.0.1:3000 with default hourly refresh enabled. It may need restarting in a later session (`npm start`). Logs are ignored under `artifacts/server.log` and `artifacts/server-errors.log`. No public deployment.
- **Native app:** latest source handles Grinnell connections and opens official citations in the system browser. The downloadable APK below is still the PRE-Grinnell demo build. No new APK or public deployment has been produced.

## Resume in this order

1. Check `git status`, this file, and `GRINNELL_SYSTEM.md`. Do not redo the baseline demo or recreate the API key. Never print `.env.local`.
2. User should rotate the chat-exposed key and add API credits at https://platform.openai.com/settings/organization/billing. Current key creation/reuse decision is already resolved; do not ask it again. A replacement can be configured locally.
3. Run `npm run test:live` after funding. Inspect `artifacts/live-answer.json`; verify source facts, dates and tool/schema compatibility. Then evaluate `evals/grinnell.json`, including privacy, unknown events, followups, and adversarial cases.
4. Resume coverage with `npm run crawl -- --limit=500` (no AI cost); run `npm run index:embed -- --limit=200` after billing is funded. Do not confuse discovered URLs with indexed pages or call this complete website coverage.
5. Dynamic/embedded calendars (including `/25-live-calendar`, which opts out of indexing), authenticated records, scanned PDFs, and third-party systems need source-specific work; never invent missing information.
6. For hosted mobile use, deploy backend with HTTPS and persistent storage, configure access code, rebuild Expo APK, and physically test speech. Public multi-user launch also needs per-user auth, shared rate limits, cost monitoring and operational checks.

Useful commands: `npm start`; `npm run index:status`; `npm test`; `npm run mobile:bundle`; `npm run test:browser`; `npm --prefix mobile run lint`; `npm --prefix mobile run typecheck`.

## Current app checkpoint

- Mobile-friendly demo campus chat with student/guest onboarding, college selection, campus map, and 59 FAQ topics (203 example questions).
- Expo SDK 57 Android shell embeds the web app. Native microphone input uses expo-speech-recognition; Expo Go does not contain this module.
- Voice includes permissions, interim transcripts, stop/cancel, background cancellation, and actionable errors. Users review the transcript before sending.
- Baseline validation before Grinnell work: 27 logic tests, 7 browser tests, mobile lint, mobile typecheck.
- Baseline Git checkpoint: `be36ba5`. The old mobile starter Git history is preserved in ignored `artifacts/mobile-starter-git`; all application sources are now tracked in the root repository.
- Cloud APK build: `6becf770-ce6e-474a-a8f3-6419f904f7bf` for `@surbhit/persona-campus` **FINISHED successfully** (verified 2026-09-26).
- Download: https://expo.dev/artifacts/eas/C-DhpLe160LcTg0HZA_qKK1mTZpWSPh8GOhmVz0K62k.apk
- Local APK: `artifacts/persona-campus.apk`, 98,510,641 bytes; SHA256 `64B2A345322B12E7E94911EB09781AE00695770B7EF999F28F86AA5AFE928006`.
- `apksigner verify --verbose` passed (v2 signature). Package `com.personacampus.app`, version 1.0.0, min SDK 24, target SDK 36, ARM and x86 architectures.
- Build page: https://expo.dev/accounts/surbhit/projects/persona-campus/builds/6becf770-ce6e-474a-a8f3-6419f904f7bf
- APK installation and real-audio transcription verification are pending. Synthetic audio injection crashed the installed Android emulator; mocked tests do not prove real microphone transcription.
- Existing emulator could not start on 2026-09-26 due to C: free-space limits. A fresh test AVD was created under ignored `artifacts/test-avds/PersonaTest.avd` on D:, leaving the existing AVD intact.
- Local Gradle fallback hit C: disk exhaustion. The newly created Gradle 9.3.1 cache was moved into ignored `artifacts/gradle-cache-9.3.1`; `C:\Users\LENOVO\.gradle\caches\9.3.1` is a junction to it. Do not delete this target without removing/replacing that junction first. Remaining old cache files are retained in `artifacts/gradle-cache-leftover`.
