# Persona Campus — working status

Updated: 2026-09-26. Read this file first when resuming.

## Current app checkpoint

- Mobile-friendly demo campus chat with student/guest onboarding, college selection, campus map, and 59 FAQ topics (203 example questions).
- Expo SDK 57 Android shell embeds the web app. Native microphone input uses expo-speech-recognition; Expo Go does not contain this module.
- Voice includes permissions, interim transcripts, stop/cancel, background cancellation, and actionable errors. Users review the transcript before sending.
- Last completed validation: 27 logic tests, 7 browser tests, mobile lint, mobile typecheck.
- Cloud APK build: `6becf770-ce6e-474a-a8f3-6419f904f7bf` for `@surbhit/persona-campus`. Check its current result; do not assume it succeeded.
- Build page: https://expo.dev/accounts/surbhit/projects/persona-campus/builds/6becf770-ce6e-474a-a8f3-6419f904f7bf
- APK installation and real-audio transcription verification are pending. Synthetic audio injection crashed the installed Android emulator; mocked tests do not prove real microphone transcription.
- Local Gradle fallback hit C: disk exhaustion. The newly created Gradle 9.3.1 cache was moved into ignored `artifacts/gradle-cache-9.3.1`; `C:\Users\LENOVO\.gradle\caches\9.3.1` is a junction to it. Do not delete this target without removing/replacing that junction first. Remaining old cache files are retained in `artifacts/gradle-cache-leftover`.

## Requested next stage

Build a Grinnell College website-backed assistant with deep coverage, cited answers, and fresh information. Preserve the current MVP in Git first. Keep implementation progress and remaining limitations here so a later session can resume accurately.

Credential decision requested: no OPENAI_API_KEY was detected in the environment or usual local env files. Waiting for user to choose secure creation or locally configured existing key. No AI API implementation or live API verification has been completed yet. Never place keys in this file or Git.
