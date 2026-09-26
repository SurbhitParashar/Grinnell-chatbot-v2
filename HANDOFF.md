# Persona Campus — working status

Updated: 2026-09-26. Read this file first when resuming.

## Current app checkpoint

- Mobile-friendly demo campus chat with student/guest onboarding, college selection, campus map, and 59 FAQ topics (203 example questions).
- Expo SDK 57 Android shell embeds the web app. Native microphone input uses expo-speech-recognition; Expo Go does not contain this module.
- Voice includes permissions, interim transcripts, stop/cancel, background cancellation, and actionable errors. Users review the transcript before sending.
- Last completed validation: 27 logic tests, 7 browser tests, mobile lint, mobile typecheck.
- Baseline Git checkpoint: `be36ba5`. The old mobile starter Git history is preserved in ignored `artifacts/mobile-starter-git`; all application sources are now tracked in the root repository.
- Cloud APK build: `6becf770-ce6e-474a-a8f3-6419f904f7bf` for `@surbhit/persona-campus` **FINISHED successfully** (verified 2026-09-26).
- Download: https://expo.dev/artifacts/eas/C-DhpLe160LcTg0HZA_qKK1mTZpWSPh8GOhmVz0K62k.apk
- Local APK: `artifacts/persona-campus.apk`, 98,510,641 bytes; SHA256 `64B2A345322B12E7E94911EB09781AE00695770B7EF999F28F86AA5AFE928006`.
- `apksigner verify --verbose` passed (v2 signature). Package `com.personacampus.app`, version 1.0.0, min SDK 24, target SDK 36, ARM and x86 architectures.
- Build page: https://expo.dev/accounts/surbhit/projects/persona-campus/builds/6becf770-ce6e-474a-a8f3-6419f904f7bf
- APK installation and real-audio transcription verification are pending. Synthetic audio injection crashed the installed Android emulator; mocked tests do not prove real microphone transcription.
- Existing emulator could not start on 2026-09-26 due to C: free-space limits. A fresh test AVD was created under ignored `artifacts/test-avds/PersonaTest.avd` on D:, leaving the existing AVD intact.
- Local Gradle fallback hit C: disk exhaustion. The newly created Gradle 9.3.1 cache was moved into ignored `artifacts/gradle-cache-9.3.1`; `C:\Users\LENOVO\.gradle\caches\9.3.1` is a junction to it. Do not delete this target without removing/replacing that junction first. Remaining old cache files are retained in `artifacts/gradle-cache-leftover`.

## Requested next stage

Build a Grinnell College website-backed assistant with deep coverage, cited answers, and fresh information. Preserve the current MVP in Git first. Keep implementation progress and remaining limitations here so a later session can resume accurately.

Credential decision requested: no OPENAI_API_KEY was detected in the environment or usual local env files. Waiting for user to choose secure creation or locally configured existing key. No AI API implementation or live API verification has been completed yet. Never place keys in this file or Git.
