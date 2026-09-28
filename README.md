# Grinnell website-backed assistant

The app now offers **Grinnell College** for official-source research alongside the original demo campuses. Run `npm start` with Node 24, then open http://127.0.0.1:3000. Read [GRINNELL_SYSTEM.md](GRINNELL_SYSTEM.md) for setup, indexing, freshness, tests, hosting, and current limitations; [HANDOFF.md](HANDOFF.md) tracks exactly where to resume.

**AI provider:** Gemini Flash is now the default, with a free API tier subject to quotas. Configure `GEMINI_API_KEY` in server-only `.env.local`; see the runbook for setup and latest verification. Grinnell crawling and live page reads work independently of OpenAI billing. The downloadable APK below remains the earlier demo build.

---

# Persona — campus chat MVP

A mobile-friendly web app with a dark chat interface, student/guest onboarding, campus selection, custom college names, animated responses, event cards, directions, and simulated event registration.

## Run

Requires Node.js 24. Run `npm ci` first. Grinnell AI answers require a server API key; the demo campus does not.

```sh
npm start
```

Open http://127.0.0.1:3000. For phone/hosted access, follow the HTTPS, host, and access-code instructions in `GRINNELL_SYSTEM.md`. Voice input generally requires HTTPS or localhost, microphone permission, and a browser with Web Speech recognition support. Typed chat works without voice support.

```sh
npm test
```

## Try it

1. Choose Student or Guest / Parent.
2. Choose either Northbridge demo campus, or enter any college name.
3. Ask “What events are happening this evening?” or “Where is orientation?”
4. Select Register on an event and complete the simulated registration.
5. Try questions about coffee, the library, admissions, visitor parking, or parent visits.

## Demo boundaries

- Answers use local keyword matching and fictional data, not a live AI model or a college database.
- Custom colleges reuse sample locations and events. They are not factual information about the named institution. The City Campus preset demonstrates different locations.
- “Today” is an illustrative demo schedule; no actual event availability is checked.
- Registration is an in-app simulation, with no real booking, registration URL, or email delivery. Form information is not stored or transmitted by the app. Registration status lasts for the session.
- Visitor type and campus are saved in local browser storage. Chats are kept only in memory.
- Voice recognition uses browser speech recognition on the web and the phone’s native speech service in the APK. Speech may be processed remotely by that service. Recognized text stays in the composer for review; the app does not save audio recordings or automatically send a question.
- The demo frontend uses no framework. The Grinnell backend has runtime dependencies; run `npm ci`. System fonts work without a network connection. The Expo wrapper has separate dependencies in `mobile/`.

Edit `data.js` to extend the sample information, `app.js` for interactions, and `styles.css` for visual design.

## Student knowledge base

`knowledge.js` contains 59 campus topics and 203 example questions covering academics, money and documents, hostel life, technology, transport, events, careers, and student support. [QUESTION_BANK.md](QUESTION_BANK.md) lists the prepared questions and sample answers for review. Regenerate it with `node scripts/build-question-bank.mjs` after updating the knowledge base.

Use **Explore questions** on the chat home to browse categories and send a prepared question. You can also ask in your own words. The local matcher supports aliases, common spelling mistakes, a limited set of Hindi-English phrases, multi-topic questions, and short contextual followups. For example: ask about hostel rooms, then ask “How much does it cost?”. New conversations and campus changes reset followup context.

This is a deterministic FAQ demo, not an unrestricted language model. It cannot answer every wording, verify real college policy, fetch personal records, or provide live schedules. Unsupported questions and unavailable facts receive an explicit fallback. Support and emergency responses direct users to real services; the app does not contact them.

## Campus map

Open the visible **Campus map** tab above the chat, or tap a location in an event card. The interactive schematic has nine places, search, category filters, location details, and simulated walking routes. Choose a starting point to preview a route. Campus selection updates the place labels; custom colleges reuse the fictional layout. This is not a real geographic map or GPS navigation.

## Open on your phone with Expo Go

The `mobile/` project bundles this app into an Expo Go compatible WebView, including the map and sample data. Demo campuses work without a backend. Grinnell answers need a hosted Persona server configured in Connection settings.

```sh
# First-time setup (already installed in this workspace)
npm --prefix mobile install

# From the project root
npm run mobile
```

Use an Expo Go release compatible with **SDK 57** from https://expo.dev/go. Scan the QR code shown by Expo in your terminal. Keep your phone and computer on the same Wi-Fi and allow the development server through your firewall. If prompted by SDK 57, sign in to the same Expo account in the CLI and Expo Go. For SDK mismatch instructions, see https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/.

The mobile preview is a native WebView shell around the existing interface. In-app voice requires the installed APK because Expo Go does not contain the speech-recognition native module. The mic explains this limitation in Expo Go; keyboard dictation is still available through the phone keyboard. No map service key, real GPS permission, or AI API key is required.

`npm run mobile` refreshes the embedded app before starting. After changing root web files while Expo is running, run `npm run mobile:bundle` to refresh the mobile preview. Generated HTML is excluded from source control.

Validation:

```sh
npm test
npm run mobile:bundle
npx playwright test
npm --prefix mobile run lint
npm --prefix mobile run typecheck
npm --prefix mobile run export:preview
```

Browser tests use installed Google Chrome. Mobile exports check bundling; they do not replace a physical device check. The WebView integration follows https://docs.expo.dev/versions/v57.0.0/sdk/webview/.

## Android APK and voice

Download the signed MVP APK: [Persona Campus 1.0.0](https://expo.dev/artifacts/eas/C-DhpLe160LcTg0HZA_qKK1mTZpWSPh8GOhmVz0K62k.apk). A local copy is saved as `artifacts/persona-campus.apk` (ignored by Git). See `HANDOFF.md` for build verification, remaining work, and the Grinnell assistant checkpoint.

`mobile/eas.json` defines a standalone, signed `preview` APK. It bundles chat, maps, and the FAQ data and does not need Metro or a laptop connection after installation. The native speech service may need internet access.

Rebuild from the project root:

```powershell
npm run mobile:bundle
cd mobile
# Needed only when this workspace has no Git repository:
$env:EAS_NO_VCS = '1'
npx eas-cli@latest build --platform android --profile preview
```

`mobile/.easignore` explicitly includes `generated/campus-html.ts`; rebuild it before submitting an APK. Android signing credentials are managed by EAS. Nothing is submitted to the Play Store.

Voice uses `expo-speech-recognition` and the operating system’s installed recognizer, with English (India) selected. Tap the mic, grant microphone access, speak, then review the text and tap Send. Tap the mic again to stop; moving to the map, starting a new conversation, or backgrounding the app cancels recording. Permission-denied messages offer app settings when access is blocked. No speech service, network problems, unsupported language, and no speech have separate error messages. Recording has a 30-second limit and is not persisted.

For a device check: install the APK, test both Allow and Deny on the microphone prompt, say “Where is orientation?”, verify the transcript before sending, and check that backgrounding the app ends microphone use. This requires a working Android speech-recognition service (often provided by the Google app) with the selected language enabled. Automated bridge/controller tests are not a substitute for this real-audio check.

References: https://docs.expo.dev/build-reference/apk/ and https://github.com/jamsch/expo-speech-recognition.
