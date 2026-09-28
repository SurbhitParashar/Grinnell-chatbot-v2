# Persona Campus - working status

Updated: 2026-09-28. Read this file first when resuming. Full runbook: GRINNELL_SYSTEM.md.

## Detailed answers update (2026-09-28)

- User asked for calendars directly in chat and deeper answers across topics, including restaurant addresses.
- Added structured facts and tables to the model schema, citation-filtered response, mobile web rendering, and follow-up history. Calendar questions should show date/event rows; place questions should include address/contact/hours when published. The research prompt asks for relevant detail-page reads and explicit gaps instead of invented missing fields.
- Expanded evidence excerpts, retained full shorter pages and contact details, added descriptive related links and optional read focus, and preserved year labels/row spans in HTML table extraction. Existing indexed pages with old extraction metadata are reprocessed on their next read.
- Validation: 54 local tests, 12 browser tests, mobile lint/typecheck passed; mobile HTML bundle regenerated. Browser coverage includes escaped facts/tables, mobile width, and follow-up retention.
- Live Gemini 2.5 Flash validation is currently blocked by the confirmed free-tier daily quota: GenerateRequestsPerDayPerProjectPerModel-FreeTier, value 20. Do not keep retrying that model until quota resets. A live Gemini 3.8 Flash calendar answer passed: 4 inline tables / 52 date-event rows with official registrar sources. Artifact: artifacts/detailed-calendar.json. Its rendered mobile view (artifacts/detailed-calendar-mobile.png) fits the viewport. Broad cuisine verification then hit HTTP 503; targeted place and calendar follow-up runs hit quota. Do not report those as passed. No permanent model switch was made: the app remains configured to gemini-2.5-flash and generated answers need its quota to reset.

## Gemini provider migration

- User requested an alternative after OpenAI declined their card. Gemini is now the default provider. User saved GEMINI_API_KEY in ignored .env.local; never print this file or any key. AI_PROVIDER=gemini, GEMINI_MODEL=gemini-2.5-flash. OpenAI credentials are ignored in this mode; there is no automatic paid fallback.
- Google model discovery and basic generation authenticated successfully. Gemini 3.8 Flash repeatedly returned HTTP 503 during longer research calls, so the default was changed to Gemini 2.5 Flash after it completed a real calendar question in 17 seconds with two official sources. Artifact: artifacts/live-answer.json. The cited 2026-27 dates were compared with the fetched five-year calendar text.
- Gemini uses the existing full-text index, URL catalogue, and live HTML/PDF page tools. It preserves function call IDs and opaque thought signatures across rounds, separates tool research from schema-constrained final synthesis, and retries one transient 5xx failure. Quota failures are not automatically retried. Provider error bodies and credentials are not exposed.
- No Gemini hosted Google Search integration or semantic embeddings yet. Gemini does not make OpenAI embedding calls. Legacy OpenAI mode remains explicitly selectable with AI_PROVIDER=openai; its previous account had credit_balance_exhausted.
- Current questions refresh search hits before treating them as evidence. Citation checks reject unknown URLs. Superseded by the detailed-answer work below: answers now include practical information and inline tables rather than favoring brief link summaries.
- Validation: 51 unit/controller/backend tests, 11 mobile browser fixture tests, mobile lint and typecheck passed; mobile HTML bundle regenerated. Real mobile-size Chrome UI test passed with Gemini: calendar answer, official clickable source, and no horizontal overflow. Artifacts: artifacts/gemini-live-browser.json and artifacts/gemini-live-mobile.png. A real private-record question returned not_found and did not invent grades or a roommate phone number (artifacts/gemini-live-privacy.json). One contextual citation was weak (IPOP for academic-record access); source-provenance validation is not entailment validation, and broader citation-quality evaluation remains pending. Fixture tests are not live answer-quality evaluations.

## Grinnell implementation checkpoint

- Persistent sitemap/link discovery, resumable polite HTML/PDF crawler, official-domain/robots/noindex restrictions, SQLite FTS5 chunk search, ranked URL discovery, student-query aliases, content change detection, scheduled refresh, and deletion/opt-out invalidation.
- Research loop with local search/read tools, strict structured answers, source provenance checks, current-date instructions, bounded research, and follow-up context. Legacy OpenAI mode additionally supports official-domain hosted web search.
- Grinnell onboarding, 45 topic prompts, streamed progress, per-section sources and check times, explicit unknown/partial answers, retry/connection UI, source matches on provider failure, cancellation, and official visitor-guide map. Grinnell never falls back to fictional demo answers.
- Local-only server default, origin checks, access code required for LAN/public binding, request/rate/concurrency limits, Dockerfile (not built), and evaluation question bank.
- Local corpus exceeds 328 pages and 7,611 discovered URLs; use npm run index:status for current counts. This is partial coverage, not the complete website. Data is retained in ignored .data/grinnell.sqlite. Zero semantic embeddings.
- Server: http://127.0.0.1:3000, hourly refresh enabled. Logs: artifacts/server.log and artifacts/server-errors.log. Restart with npm start if needed. No public deployment.
- Native source includes Grinnell connections and external citations. The downloadable APK below is still the PRE-Grinnell demo build. No updated APK has been built.

## Resume in this order

1. Check git status, this file, and GRINNELL_SYSTEM.md. Preserve the existing credentials and corpus. Never print .env.local; never ask the user to paste keys into chat.
2. Verify /api/health shows provider=gemini, model=gemini-2.5-flash, configured=true. Gemini free-tier availability and quotas are controlled by Google AI Studio; do not assume unlimited usage or zero provider retention.
3. Inspect the live artifacts, then evaluate evals/grinnell.json with the real provider, including unknown events, private records, follow-ups, archived dates, and adversarial pages. A smoke pass is not a comprehensive quality guarantee.
4. Grow source coverage with npm run crawl -- --limit=500. Crawling has no AI cost. Do not run index:embed in Gemini mode; it explicitly explains that embeddings require the optional OpenAI provider.
5. Embedded calendars (including /25-live-calendar which opts out), authenticated records, scanned PDFs, and third-party sources need dedicated adapters. Never invent missing facts. HTML tables now preserve column labels and spans; complex multi-level or nested tables still warrant manual checks.
6. For hosted mobile access, deploy the backend with HTTPS and persistent storage, configure the assistant access code, rebuild the Expo APK, and physically test speech. Public multi-user launch also needs per-user authentication, shared rate limits, and operational monitoring.

Useful commands: npm start; npm run index:status; npm run test:live; npm test; npm run mobile:bundle; npm run test:browser; npm --prefix mobile run lint; npm --prefix mobile run typecheck.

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
