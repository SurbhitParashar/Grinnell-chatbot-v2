# Persona Campus - working status

## Calendar redesign published - 10 December 2026

Version 23 is live at https://grinnell-persona.surbhitparashar7.chatgpt.site . Sites source `962bd7b07a90b121c279311b20c61cb98dede8a8`, saved version `appgprj_6acdbca6c0208191bd7ca054ee4ef765~appgver_79bfe8ed80b88191ad5127c5320b4f62`, deployment `appgdep_6b1a19031c2c81918347c69e49f10137` succeeded. Existing public audience and runtime secrets preserved. Worker regenerated from root source, built and syntax checked. No APK rebuilt.

Release validation: all 111 unit tests and all 12 MVP browser tests passed with one worker. Production confirmed both changed public assets match local source, the phone week agenda, day strip, desktop week grid and saved events after reload. Using a simulated Chicago time of 14:15, the now line was visible and advanced to 14:16 after one minute. Mobile and desktop had no horizontal overflow or page errors. Screenshots are ignored under `artifacts/production-calendar-*-2026-12-10.png`.

## Calendar tab redesign - 9 December 2026 (included in version 23)

The Calendar tab now uses the same docket style as Daily Do's and Journey. All changes are in `renderCalendar` in `mvp-app.js` plus a `/* Calendar docket */` block at the end of `mvp.css`. Storage, the event form, the event dialog and the chat booking paths are unchanged.

- **Header:** the date range above the month, Add event, then ‹ Today › and the Week/Day switch.
- **Persona note:** the selected day (or today) in serif italic, built on the device: the count of classes and your blocks, what's on now or next, and the first free stretch of 90 minutes or more between 8:00 and 22:00.
- **Legend:** sample classes are drawn outlined and striped ("Sample class plan, not your enrolled courses"), and your blocks are filled lavender. "Grinnell time" is shown.
- **Day shape:** each day header shows a bar from 8 AM to 10 PM with a mark for every event (`calPrint`).
- **Day view:** a 7-day strip above the grid for switching between days.
- **Now line:** shown in today's column in Chicago time (orange). It updates every minute without re-rendering. The grid opens about 1.5 hours before now when today is in view.
- **Phones (640px wide or less), week view:** a day-by-day list (`.cal-agenda`) instead of the grid that scrolled sideways. It starts at today, past days are dimmed, and an empty upcoming day has a "Block some time" button (opens the form at 17:00). It re-renders when the screen crosses that width.
- **Bundle names:** new top-level helpers start with `cal` so they don't clash in the mobile bundle.

Verified:
- 111 unit tests and all 46 existing browser tests pass, plus a new browser test for the phone list and day strip;
- mobile bundle regenerated (1326 KB) and mobile typecheck passed;
- phone and desktop screenshots of week, day and event views reviewed.

Not verified:
- a physical phone, the APK and screen readers.

## Daily Do's and Journey published - 9 December 2026

Version 22 is live at https://grinnell-persona.surbhitparashar7.chatgpt.site . Sites source `6e9dd06c90582a3c4b2aab6cc174f2003f55c4e3`, saved version `appgprj_6acdbca6c0208191bd7ca054ee4ef765~appgver_e2281f80025c819187d4e9af11325f91`, deployment `appgdep_6b190e51140881918637c6ce5850b976` succeeded. Existing public audience and runtime secrets preserved. Worker regenerated from root source, built and syntax checked. No APK rebuilt.

Release validation: all 111 unit tests and all 14 affected Daily Do's, Daily-chat and Journey browser tests passed with one worker. Production confirmed the four changed public assets match local source, Daily Do's menu and List view, Journey quick capture and persistence after reload, the brief builder and backup download. Mobile and desktop had no horizontal overflow or page errors. Screenshots are ignored under `artifacts/production-daily-2026-12-09.png` and `artifacts/production-journey-*-2026-12-09.png`.

## Journey tab redesign, J1-J17 - 9 December 2026 (included in version 22)

`student-journey.js` was rewritten in the Daily Do's docket style. The public API is unchanged: `render`, `answer`, `context`, `reminders`, `completeReminder`, `open`. The storage key is the same (`persona-student-journey-v1`, version 1), and older saves load with defaults for `asks`, `settings` and `reflected`. Details are in `docs/STUDENT_JOURNEY.md`.

**Look and layout**
- Four-year bar with ticks per semester.
- One-line capture that guesses type, date, count and skills (`journeyGuess`, deterministic) and shows a preview to confirm.
- Semester chapters.
- A loose-notes tray with "Make it a moment".
- Starter prompts when the story is empty.

**Features**
- Brief builder: purpose, prepared-for name, include checkboxes, a paper preview, and Copy, Print or Download.
- Recommendation tracker: Drafting → Thanked, with follow-up, check and thank-you items in Daily Do's.
- Early reminders and a chosen calendar block time and length.
- Skills index with filter, count totals and interest gaps.
- A counter with any unit, replacing the LeetCode-only field.
- JSON backup and restore.
- Undo on delete.
- Search and filters.
- AI-visibility line and a "What AI chat can see" dialog.
- P-card moved into the ··· menu, with "checked N days ago".
- Opt-in Friday reflection.
- Three new local chat answers (this or last semester, open recommendations, what to put in a brief).

**Other files**
- `daily-dos.js`: "Ask Persona" uses a reminder's `question` when present.
- `mvp-app.js`: new Explore questions.
- `mvp.css`: new `jr-` block appended; the old `.journey-*` rules are no longer used.
- Tests: two browser tests (the ··· menu, and P-card moved into it) and three unit tests added, plus two new browser specs.

**Validation**
- 111 unit tests passed.
- The full Playwright suite passed: 46 of 46, one worker. Two tests failed first because the machine ran out of memory and passed on re-run.
- The mobile bundle was regenerated and the mobile typecheck passed.
- Phone and desktop screenshots were reviewed: empty, filled, preview, story, skills, menu and brief builder.

**Not verified:** a physical phone, screen readers, printing in the Expo WebView, and file restore in the APK.

**Environment note:** this machine's commit memory was nearly full (about 35.8 of 36.8 GB) during this session, which crashed Playwright workers. Close other apps before long browser runs.

## Daily Do's docket, Phase 2 - 9 December 2026 (included in version 22)

The Daily Do's tab was restyled away from generic card UI. Details are in `docs/DAILY_DOS.md`.
- **Header:** date-led, with a segmented tally strip in place of the progress ring, a Focus/List switch, and a ··· menu (an accessible button and popover) that now holds Generate more and Add an email.
- **Invitation ticket stub:** a date block, the time and place, and a day strip showing existing calendar blocks. **Directions** appears only for verified campus places.
- **Persona's note:** a serif italic margin note.
- **Plan:** shown as hairline rows.
- **Receipt:** now a slim bar with an underlined **Undo**.
- **List view:** grouped rows with a monospaced time and an action word.
- **"Done today" ledger:** styled as a paper till receipt.

**Changes outside the Daily Do's markup**
- `mvp-app.js` passes `placeFor` (`findCampusPlaces`) to `setupDailyDos`.
- In `mvp.css`, the Phase 1 agent block was replaced by the docket block.
- In `test/browser/daily.spec.js`, the Generate more test now opens the ··· menu first, and a new list-view and ledger test was added.

**Validation**
- 108 unit tests passed.
- The full Playwright suite passed: 44 of 44, one worker.
- The mobile bundle was regenerated and the mobile typecheck passed.
- Phone and desktop screenshots were reviewed: Focus, invitation ticket, List, menu and ledger.

**Not verified:** a physical phone, and screen-reader passes.


The Daily Do's card now shows a plan that Persona proposes and the user approves. See `docs/DAILY_DOS.md`.

**Daily Do's (`daily-dos.js`)**
- Briefing header with a progress ring.
- Persona's read, plus a "Persona will" step list with calendar checks.
- Labeled action buttons: "Later" and a main button that names the action ("Send reply & book").
- Step-by-step live progress.
- A receipt with 7-second Undo.
- The accessible button names are unchanged ("Send suggested reply", "Ignore for now", "Mark as read", "Complete task"), and so are swipe and arrow-key behavior and stored data shapes.
- Notices with a suggested task can now optionally create it; this is off by default.
- Invitations can optionally be added to the calendar (event id `daily-event-<itemId>`).

**Calendar hooks (`mvp-app.js`)**
- `saveEvent` gained `quiet` (no toast or tab switch).
- New `removeCalendar` for Undo, passed to `setupDailyDos`.

**Styles (`mvp.css`)**
- New "Daily Do's agent card" block appended at the end; the old rules are untouched.

**Validation**
- 108 unit tests passed.
- All Daily, Daily-chat, inbox-events and student-journey browser tests passed, including a new test for Undo and the optional event step.
- The mobile bundle was regenerated.
- Phone and desktop screenshots reviewed: default card, live progress, receipt and invitation toggle.

**Phase 1 checkpoint:** list view, a "What I did today" feed, invitation directions, and moving "Generate more" into a menu were subsequently completed in Phase 2 above.

## Route failures and directions-card clutter published - 8 December 2026

Version 21 is live at https://grinnell-persona.surbhitparashar7.chatgpt.site . Sites source `df7dd4a55a8a292d19dbf86f3f7e64778d7ae67f`, saved version `appgprj_6acdbca6c0208191bd7ca054ee4ef765~appgver_ae93e058cf708191876fcbd43a7c86e0`, deployment `appgdep_6b1805d1945c8191b4a42bed967afee0` succeeded. Existing public audience and runtime secrets preserved. Worker regenerated from root source, built and syntax checked.

Production checks confirmed all three changed assets match local source, a working route to Baseball Diamond, and the correct art destination in the picker with a working route. Mobile layout had no horizontal overflow or page errors. Screenshots are ignored under `artifacts/production-routes-*-2026-12-08.png`.

- **Unconnected routes:** before this fix, about 17% of campus place pairs (1,394 of 8,372 sampled) returned "The mapped paths do not connect these points." The affected places included Baseball Diamond, Forum, Gale Observatory and Lot Q, which sit beside small path fragments. `campusWalkingRoute` now attaches a route's ends to the nearest main-network nodes (within 400 m, shown as a dotted connector) when no main-network node is within 85 m. The sample now has 0 failures.
- **Wrong destination in the picker:** the B picker showed "1102 Broad St." when the destination was an art or outdoor place outside the picker list. The destination is now always included.
- **Clutter:** removed the "Location stays in this tab…" note. Status messages are now short plain text instead of an amber box.

Validation: 108 unit tests passed. Of 14 map/navigation browser tests, 13 passed initially; the far-away-location case timed out while chat was still processing and passed on a focused retry. Direct route checks passed for Baseball Diamond, Forum, Gale Observatory and Lot Q. The mobile bundle was regenerated during implementation; no APK rebuilt. Publication completed above.

## Map tab redesign published - 8 December 2026

Version 20 is live at https://grinnell-persona.surbhitparashar7.chatgpt.site . Sites source `40033cc72c18b2c591a8cda5dd5152db4498e80b`, saved version `appgprj_6acdbca6c0208191bd7ca054ee4ef765~appgver_5da11ce109a081918c5b9408198d130f`, deployment `appgdep_6b180221290c81919aa1381ec7bb0423` succeeded. Existing public audience and runtime secrets preserved.

Release checks: all 108 unit tests and all 14 map/navigation browser tests passed. Regenerated the Worker from root source, built it and checked its syntax. The three changed public assets match production exactly. Production browser smoke passed map search with Enter, chat-to-map directions, route estimates, mobile sheet minimize/expand, desktop routes and no horizontal overflow or page errors. Screenshots: ignored `artifacts/production-map-mobile-2026-12-08.png` and `artifacts/production-map-desktop-2026-12-08.png`. Packaging used native Windows tar after Git's bundled tar crashed. No APK rebuilt.

`campus-explorer.js` was rewritten, with the same public API (`startNavigation`, `pickStart`, `explore`, `nearby`), so chat-to-map flows are unchanged. The explorer CSS block in `mvp.css` was replaced.

- **Camera:** eased transitions for selecting a place, zoom buttons, Home and route fitting (reduced motion is respected). Pinch zooms around the fingers, double-tap or double-click zooms in, a drag ends with inertia, and panning is bounded to the campus.
- **Overlap-aware framing:** selecting a place or fitting a route centers it in the part of the map that the open card does not cover: right of the card on desktop, above the sheet on phones.
- **Labels:** A/B route endpoints reserve label space first. Street names keep a constant screen size and follow the street angle. Art and outdoor markers are labeled only in their own layers. Routes show only key landmarks unless zoomed in far.
- **Directions card:** shows the minutes and meters, then A/B selectors with a "use my location" button and swap. It includes a step list with turn directions. Turns come from the bearing change between mapped path segments (no new data). Phones get a bottom sheet with a minimize handle. A route line casing improves contrast.
- **Show my location:** a map control that places a blue dot with an accuracy ring, without starting directions. The position stays in memory only, as before. Place cards then show the straight-line distance from you.
- **Search and list:** results show highlighted matches, Enter opens the first result, and Escape clears the search or closes a card. Address-only names sort last, and the count shows correct singular/plural. On phones the list is a full-width dropdown.
- **Layout:** layer chips have color dots and an edge fade. The hint fades after a few seconds. On phones the page heading is hidden to give the map room. Raw coordinates appear only for off-campus places, which now also link to OpenStreetMap.
- **Data:** `campus-navigation.js` route steps now carry `at` (index into `points`) so turns can be computed.

Validation:
- All 108 unit tests passed.
- All 42 browser tests passed. In parallel runs this low-memory machine crashed a worker ("Zone Allocation failed"), so the failed tests were re-run with one worker and passed.
- The mobile bundle was regenerated and the mobile typecheck passed.
- Phone and desktop screenshots were reviewed for the overview, search, place card, route, minimized sheet, 3D view and locate.

Not verified: physical-device gestures and GPS. Publication completed in the release above.

## Chat quality and welcome screen published - 8 December 2026

Version 19 is live at https://grinnell-persona.surbhitparashar7.chatgpt.site . Sites source `eba894094103b4ff507a62db4d31becb49db736d`, saved version `appgprj_6acdbca6c0208191bd7ca054ee4ef765~appgver_febcb479e4c08191be36a6ef8fb87f60`, deployment `appgdep_6b17ed808f9c81919183f834937882d8` succeeded. Existing public audience and runtime secrets preserved.

Release validation: all 108 unit tests and all 42 browser tests passed. Regenerated the Worker from root source, built it and checked its JavaScript syntax. Production browser smoke confirmed HTTP 200, six welcome suggestions, no mobile horizontal overflow, local greeting and New chat behavior, and no page errors. A real `/api/persona` request returned HTTP 200 with an AI answer (1,324 input / 378 output tokens). Screenshot: ignored `artifacts/production-2026-12-08.png`. No APK rebuilt.

Chat opens on a welcome panel with a time-of-day greeting, the open Daily Do's count and six suggested requests. The panel sits next to `#conversation`, so the log stays empty until a message is sent. New chat is a compact icon, so the placeholder and buttons no longer wrap on phones. Model bullets render as a numbered list, and an amber notice marks replies that came from saved information because the AI was busy or unavailable.

Agent fixes in `agent-chat.js`:
- Greetings and thanks are answered locally, with no model call and no "draft a question" button.
- Event cards and map buttons survive topic resolution and grounding, which fixed the flaky `known event booking` browser test.
- Prepared answers, such as the Dean of Students route, are passed to the model as `preparedAnswer` evidence.
- Invented emails and phones are replaced with a directory pointer; claims about opening hours are grounded; `(map:123)` artefacts are stripped.
- "5 pm" matches stored 17:00 event times.
- Duplicate "Directions to" buttons are removed.

`mvp-app.js` handles "sign me up for the first one" and "register me for it" locally. `chat-retrieval.js` gained registrar, transcript, jobs, counseling, safety and airport phrasings.

Server changes in `backend/persona-api.js`:
- The system prompt went from 5,001 to 3,138 characters (about 465 fewer tokens per call), keeping every rule and adding rules against invented contacts and hours, and for follow-ups written in the student's voice.
- Groq's Retry-After is passed through, and the client retries once when the wait is 10 seconds or less.
- The per-IP limit went from 8 to 12 per minute.
- Measured usage is about 1,600-2,000 input tokens and 260-300 output tokens per call. The free tier's 8,000 TPM can still be reached with 4-5 quick questions in a minute.

Implementation validation: 108 unit tests passed, including new tests for small talk, event retention, contact scrubbing, hours grounding, retry/notice and Retry-After. All 42 browser tests passed. Mobile bundle regenerated; mobile typecheck and lint passed. Live Groq checks of food, stress, late-night study, registrar and inbox questions were reviewed by hand. Generated wording is still not exhaustively fact-checked: cuisine descriptors such as "Mexican" can still appear. Worker generation and publication were completed in the release above.

## Longer same-chat memory published on 23 November 2026

Version 18 is live at [Grinnell Persona](https://grinnell-persona.surbhitparashar7.chatgpt.site). Sites source `6febc68de62adf321ddaf167993a97900e817450`, deployment `appgdep_6b041648bc8c8191bc291b828709ca83`.

The tab retains up to 600 messages across reloads. The browser selects relevant older exchanges, preferences and corrections alongside recent conversation. Students can page back, request a recap, or return to an invitation and check the current message. New chat clears the transcript. [Student guide](docs/AGENT_CHAT.md)

In a synthetic production conversation with 105 unrelated exchanges, Persona recovered the early project nickname and the updated budget after reload using one model call. The private invitation stayed out of the request, and New chat cleared the test conversation. The full unit suite passed 104 tests. The full browser suite passed 42 tests, with all seven affected browser cases also passing on the final source.

## Contextual campus chat published on 23 November 2026

The public site runs version 17 from Sites source `d765468a63dee147a94af85be2a50095f3544a0a`. Deployment `appgdep_6b03a99ad9ec81918c2f8623492c9d58` succeeded. [Open Grinnell Persona](https://grinnell-persona.surbhitparashar7.chatgpt.site)

Chat searches invitations in Daily Do’s, matches interests from the current request, chat or enabled Journey profile, checks calendar conflicts, and supports reading the source, editing a reply and blocking time. Students can paste their own emails. Messages, replies and time blocks use browser storage. Connecting an external Gmail or Outlook account remains future work.

For flexible wording, the Groq endpoint selects its information source with a structured response. Matching and calendar updates run on the device. Public campus searches support paraphrases, typos, clarification and source-backed next steps. The student guide covers examples, design principles and research. [Read the chat guide](docs/AGENT_CHAT.md)

Verification included 98 passing unit tests, 41 passing browser tests, mobile lint and typechecking, embedded bundle parsing, and comparison of the web assets to the packaged Worker. The public-site smoke test covered the original inbox question, a calendar booking, an indirect request about catching a gig, and an unfamiliar music invitation request that used one live Groq call. The final navigation cleanup also passed the focused map and inbox tests.

## Visual Journey published - 2026-10-29

Journey is now a compact visual story: profile identity, four progress counters, one next-step card, a chronological milestone rail, horizontal date and saved-resource cards, and a small P-card tile. Existing forms, faculty brief download, privacy controls, reminders, chat integration and local storage remain intact. Mobile browser tests passed for persistence, calendar/Daily Do's, and AI opt-in privacy; focused Journey unit tests passed. Sites version 14, source d72db192e4a77ca008252f111b80a5d8b2770172, deployment appgdep_6ae34aaf4b3481918ad36fa7df3a06e7.

## Chat and map improvements - 2026-10-29

Short-query synonyms, contextual follow-up retrieval and a compact topic guide improve sparse chat requests without another LLM call. Answers get a relevant selected action or a local reminder CTA. Map endpoints can be changed while preserving origin; route graph subdivides existing allowed segments at 15m to avoid missing nearby long road segments. No invented connecting roads. View updates coalesce with requestAnimationFrame, labels defer during dragging, wheel zoom anchors at pointer. Seven unit tests and thirteen browser cases passed. Sites version 13 source: 85912b380a2aaa2cf816fee31ab3c3d42fa9d7ff. No new APK built.


## Student Journey published - 2026-10-22

Version 11 adds Journey: major/year/interests/goals profile, HIP experiences (High-Impact Practice, confirmed by user), private notes, selected faculty briefing with editable text download, hackathon and manually logged LeetCode progress, bookmarks, due reminders linked to Daily Do's and optional calendar blocks, manual P-card balance. Read docs/STUDENT_JOURNEY.md for user instructions and architecture.

Data is browser-local under persona-student-journey-v1. No cross-device account or external Teams/iMessage/LeetCode/card connections. No background push. AI profile use defaults off; opt-in sends profile and at most three selected experiences. Direct Journey answers and paired user turns are excluded from subsequent provider history, including previous-answer context. Briefs do not impersonate faculty or verify achievements. Due reminder card selection and completion work through chat.

Validation: 88 unit tests passed, then 4 affected unit tests passed after privacy refinements. Seven distinct relevant browser cases passed across focused runs (3 Journey, 3 agent-chat, 1 Daily chat); final rerun of Journey and agent-chat: 6/6. Mobile Journey screenshot reviewed and horizontal overflow checked. Worker build and syntax passed. No new APK or Expo binary produced; bundler source includes the module for the next mobile bundle.

Published successfully: version appgprj_6acdbca6c0208191bd7ca054ee4ef765~appgver_448c637520788191990bd2051a5268fc; deployment appgdep_6ad9fb4da4908191a29cf9be9d1c20b0; source 058cb9a09c0c9a17b52fea9c887f25f430ac6304. Existing public URL unchanged. Future work: authenticated storage, authorized integrations and actual notifications; no incomplete requested local Journey feature remains. No local dev server left running.

## Contextual AI and action suggestions published - 2026-10-22

The active UI now uses Groq openai/gpt-oss-120b for flexible questions through /api/persona. This is the lightweight backend/persona-api.js endpoint, separate from the legacy crawling/research agent. Model and caps are fixed there. Existing Groq key reused and stored as a secret in Sites runtime (revision 1); no OpenAI calls or paid-provider fallback. Never print secrets. Hosted Worker accepts CUSTOMER_GROQ_API_KEY or GROQ_API_KEY bindings.

agent-chat.js selects relevant topic/place/event/inbox/calendar snippets, recent 8 messages and bounded older context. Chat sessionStorage retains 60 turns and restores on reload; New chat clears only chat. Natural paraphrases and follow-ups use the LLM; existing direct map/calendar/Daily Do's commands remain deterministic. Model chooses only app-supplied action IDs. Buttons open map destinations, review inbox cards, save calendar blocks, prepare registration interest locally, or open official pages. Completed calendar/registration actions add a chat result to memory. Registration is NOT submitted to the college; events remain suggested plans. AI outages return contextual local guidance/actions or an explicit focused clarification.

Sites migrated from static-only hosting to a dependency-free Worker containing allowlisted public assets. scripts/prepare-agent-site.mjs builds source in sites/grinnell-persona/worker/index.js; scripts/build-agent.mjs in that checkout writes dist/server/index.js and the manifest. Source manifest no longer has static. Preserve the existing project/audience. Do not publish by simply copying old dist assets: regenerate Worker source from root files first. Read docs/AGENT_CHAT.md for architecture, bounded memory, privacy and limitations. Mobile HTML rebuilt, but native offline shell has no new hosted AI connection and no APK was built.

Validation: 86 unit tests passed. Context/action, Daily Do's and navigation browser coverage passed (13 relevant cases across the run and focused fix rerun). Real Groq multi-turn smoke checks returned 200; they retained vegetarian/time preferences and generated usable action IDs. Early smoke answers invented venue details; retrieval and instructions were tightened, but generated factual wording is not exhaustively verified. Use official pages for menus/hours and event availability. Typical smoke input 800-1100 tokens/output 150-240; caps and timeout documented. No automatic API retries. Rate limits are per isolate, not global distributed quotas.

Deployment succeeded: version appgprj_6acdbca6c0208191bd7ca054ee4ef765~appgver_835a2ad6bee88191910434e496b58616; deployment appgdep_6ad9aeacef588191a5f63833cc39438a; Sites source f492b47067860d9192c1bcea9fefaffcde498934. Production page and /api/persona tested after publishing: both HTTP 200, real Groq answer with map/link actions and usage. URL https://grinnell-persona.surbhitparashar7.chatgpt.site . No ongoing local server; test server auto-stopped.

## Daily Do's chat completed - checkpoint 2026-10-22

Daily Do's is connected to chat through dailyChatAnswer in daily-dos.js. Answers read the current workspace items, statuses, edited drafts and recorded replies. Covers pending tasks, unread emails/messages, notices, urgent items, sender/subject details, suggested replies and completed items. Follow-up context supports more details and what should I reply. Open-item buttons select the corresponding card, including skipped cards. Queries never mutate state or send externally. Gmail/Outlook/Slack remain unconnected. Examples are under About and docs/DAILY_DOS.md.

Validation from the implementation turn: one focused unit test and all seven Daily Do's browser tests passed, including chat-to-card opening, draft edits reflected in chat, and completion reflected in unread counts. Mobile bundle refreshed, no new APK. On resumption, local frontend hashes match the published Sites source exactly; only checkpoint documentation and root Git commit remained.

Published successfully on 19 October: version appgprj_6acdbca6c0208191bd7ca054ee4ef765~appgver_bf5f66b01074819190a0b3fa64da6e87; deployment appgdep_6ad641bcf8548191b84c4bd1627530c4; Sites source 62735f633e8ac1fa01f3ac634b24bf689399335c. URL: https://grinnell-persona.surbhitparashar7.chatgpt.site . No additional deployment needed for this checkpoint.

## Saved starting pins and A/B route markers - 2026-10-19

Unknown starting names such as main gate now open a map picker when the destination resolves. Choose among destinations in the panel, tap the map or use its center after panning. The point is user-selected, not an official entrance. Its name/coordinates persist on this device in persona-campus-start-pins; repeated from/to requests reuse it. Main/mian gate spelling normalized. Move pin allows repositioning; browser GPS is still not saved. Map displays labeled A/B markers and fits routes above the panel in 2D/3D. Known-place routing and ambiguous known starts remain supported.

Official-site search did not verify a Main Gate campus landmark. Do not replace the user-selected pin with invented coordinates. Docs updated. Four unit tests and nine navigation browser tests passed; enhanced saved-pin/reload/3D test passed separately after layout refinement. Phone screenshot reviewed at artifacts/campus-saved-start-pin.png. Mobile bundle regenerated, no APK.

Published successfully: version appgprj_6acdbca6c0208191bd7ca054ee4ef765~appgver_fa1d9ca530fc81919a134c50e329ddce; deployment appgdep_6ad63bd8b67481918c76537819f7941f; Sites source 530d7d53158ef1d360309423e565e7eac560a983. Existing public URL unchanged.

## Point-to-point chat clarification published - 2026-10-19

Added singular direction, bare A to B, and library misspellings (libray/libary/libarary). Explicit unknown or ambiguous starting places now ask for clarification instead of using GPS silently. Main Gate is not a landmark in the dataset; ask for an entrance/nearby building or offer explicit current location. Chat remembers the other endpoint while users type a clarification, and library choice buttons retain the named start. Explicit from/to directions take precedence over category browsing. Regression fixed so take me to Noyce remains a current-location request.

Validation: 4 unit tests and all 9 navigation browser tests passed after the fix. Expo HTML regenerated, no new APK. Published version appgprj_6acdbca6c0208191bd7ca054ee4ef765~appgver_aac5427e74048191ac75945deb5d2ab7; deployment appgdep_6ad63380aad08191886b8ee8d55d9ba5 succeeded; Sites source 5f097a183c8b64eaea4751a430bf7937f69c171c. Public URL unchanged. Prior localhost PID is no longer running; test server was automatically stopped by Playwright.

## Chat-to-map directions published - 2026-10-19

Chat now resolves campus places/aliases, asks about ambiguous destinations, and opens the internal Map tab with directions. Named from/to requests skip GPS; other directions request browser location with timeout, accuracy checks, and a manual campus starting point fallback. Coordinates stay in memory. Routes follow the bundled permitted walking network; building connectors and walking times are approximate, not verified entrances or step-free routes. No off-campus route is invented.

Map questions cover nearby parking/libraries/dining, accessibility records, restrooms, residences, sports, public art, sustainability, 2D/3D and whole-campus views. Nearby results use straight-line distance, then offer walking previews. Indoor rooms and current closures explicitly acknowledge missing/live information. Examples are in About and docs/MAP_QUESTIONS.md; architecture and refresh instructions are in docs/CAMPUS_MAP.md.

Validation: 22 browser tests and 3 routing/question unit tests passed. Mobile directions and nearby panels visually reviewed; fixed route strokes so paths remain visible while zooming. Browser location tests use mocks; physical GPS is not verified. Expo HTML refreshed, no new APK. Local server PID 11256 serves port 3000.

Production succeeded at https://grinnell-persona.surbhitparashar7.chatgpt.site . Version appgprj_6acdbca6c0208191bd7ca054ee4ef765~appgver_8d9337a301408191ba59c84f24b15aae; deployment appgdep_6ad60d29e9008191aabe0b43498bcd5a; Sites source commit 1e63379bd1c0f5c1fac4ccba05502e3db8a4f98a. Published static frontend includes campus-navigation.js; existing public audience unchanged.

## Geographic campus explorer - 2026-10-19

Custom 2D/illustrative 3D SVG full map built in campus-explorer.js; mvp-map.js dispatches full-map here and preserves inline Leaflet. 290 public Grinnell location records from 36 visible categories, 274 campus-area/16 off-campus; OSM extract contains 2532 ways/426 neighborhood building footprints. New campus-landmarks.js and campus-geometry.js are static modules. Search, layers, detail cards/source links, geometry-based scene, touch pan/pinch, keyboard/zoom/reset; phone Places drawer. Heights explicitly illustrative; accessibility entries not guaranteed routes; advisory snapshot not live. Read docs/CAMPUS_MAP.md for sources, caveats and refresh scripts. 14 browser tests passed, then four map tests passed including pinch. Expo HTML refreshed, no APK. Local server restarted as PID 32228. Published successfully to the existing public URL. Version appgprj_6acdbca6c0208191bd7ca054ee4ef765~appgver_8a75d7e10cc48191a76e5ac4b32bcd8f; deployment appgdep_6ad5c21fea5c81918be75bcdbb01c489; Sites source commit 4380bd67b781daffc697cc5a5fda76c6ce10be14.


## Shared logo/header published - 2026-10-18

Red college symbol recreated as SVG from user reference, inline in index header and icon.svg favicon. Shared full-width 40px header, 28x22 logo and consistent navigation spacing for all four tabs, replacing calendar-only size override. Verified all four at widths 375 and 1440; mobile HTML refreshed. Production version appgprj_6acdbca6c0208191bd7ca054ee4ef765~appgver_fd229c4069fc8191b7fc0f13426430dc, deployment appgdep_6ad4d3623d4c81919f53e844603ab7cc succeeded, source 2ca70213b52c96e59e91af6b284e850095c52d20.


## Compact calendar published - 2026-10-18

Calendar-only app header/nav compressed; removed slogan, metadata row and footer; smaller month/control/date header. Calendar viewport measured 75% at 375x667, 80% at 390x844, 81% at 1440x900. Day switching and Add event dialog checked in browser. Mobile bundle refreshed. Production version appgprj_6acdbca6c0208191bd7ca054ee4ef765~appgver_e82a017ecfe08191b6e5cc2c93d0b276; deployment appgdep_6ad4d215129881918bb5dc81d2f06725 succeeded; source ac1dcef3ad4d3561a3d913a44a582a9af25341ac. Public URL unchanged.


## Production update - 2026-10-18

Published the single-card Daily Do's flow with user authorization. Existing public URL unchanged: https://grinnell-persona.surbhitparashar7.chatgpt.site . Version appgprj_6acdbca6c0208191bd7ca054ee4ef765~appgver_c5d8519b13a48191a0cd05a6662cea44; deployment appgdep_6ad4be946b5c8191a261392a3954a392 succeeded. Sites source commit a37bbec8bbc75837314b5a2decd3c36071246f86. Six local browser tests passed. Public frontend now includes daily-dos.js and four tabs; replies remain browser-local, accounts unconnected. This supersedes prior local-only deployment notes.


## Single-card Daily Do's - 2026-10-18

Local UI replaced with one rectangular card, source/sender/summary and editable reply. Phone touch swipes, desktop arrow buttons, focused-card keyboard arrows. Right replies/completes/marks notices read; left keeps unread and skips for this session. Review skipped items at queue end. Removed filters, bulk/auto-reply, list, add-task UI. Generate more retained. Notice read no longer creates tasks. Real account integrations remain unconnected; local-only disclosure retained. docs/DAILY_DOS.md is current. No deployment.


## Mixed Daily Do's generator - 2026-10-18

Local Generate more now adds 2 emails with editable suggested replies, 2 university-style alerts, and 1 task per batch. Content rotates among advising, careers, CS, student affairs, library, residence life, registrar and ITS topics. Auto-reply applies to generated emails when enabled. UI remains a compact list; public site unchanged. This was implemented in commit 8009a9d; continued this session with startup and verification. Bulk browser test polling now allows 15 seconds for four sequential animated actions on slower machines.

## Daily Do's simplification - 2026-10-16

Local-only UI now a single list with collapsed per-item details, compact filters/actions, auto-reply, and bottom task generation/incoming/info controls. Removed summary panels, visible activity feed, timeline, headings and instruction copy. Activity records remain stored internally; existing messages/tasks unchanged. Inspect docs/DAILY_DOS.md for current controls.

## Daily Do's - LOCAL ONLY - 2026-10-16

New fourth tab in root app: daily-dos.js, styled in mvp.css, registered by mvp-app.js and server static allowlist. Unified simulated inbox/tasks/alerts, editable locally recorded replies, auto-reply for new incoming messages, bulk inbox handling, task creation/completion, snooze, activity log, and actual local-calendar blocks with conflict checks. Persistence key persona-daily-dos-v1. No external messages sent or accounts connected. User explicitly requested localhost first; DO NOT deploy until asked. Sites checkout/public site unchanged. Read docs/DAILY_DOS.md. Local server PID 11472 started on port 3000 for user review. Mobile bundle refreshed, no APK built. Validation: 79 unit tests passed; existing full 15-browser suite passed, then all 5 Daily Do's tests passed after adding bulk processing coverage/mobile detail scrolling. Desktop and phone layouts inspected, no page overflow.

## Public site - 2026-10-13

URL: https://grinnell-persona.surbhitparashar7.chatgpt.site
Site ID: appgprj_6acdbca6c0208191bd7ca054ee4ef765
Deployment succeeded: appgdep_6acdbd4109a4819198b99db28a398990
Audience: public, requested shareable link. Dedicated Sites checkout: sites/grinnell-persona, manifest .openai/hosting.json. Static dist contains only active app assets plus Leaflet vendor files; no backend or secrets. Keep this identity for updates. Source commit 80720c7e1bd379b3ffced5a3a0a5e7bc2d3d6a57. Windows helper requires D:/Git/bin and D:/Git/usr/bin first on PATH and TAR_OPTIONS=--force-local. Recopy changed public files (index vendor paths differ), synchronize through Sites source helper and redeploy for updates. Hosted calendar storage is separate from localhost. Native deployment result verifies publication; hosted browser/microphone QA not performed.

## Alumni and dean requests - 2026-10-13

Added structured networking answers in mvp-data.js: year/department criteria (CSE/CS maps to Computer Science), context-preserving follow-ups, official alumni/community and careers links, and unsent message drafts. No private alumni search or introductions occur. Dean of College office/name/contact grounded in official dean and leadership pages checked this turn; Dean of Students routes separately to Student Affairs. Added question ideas, regression test; eight focused tests passed, mobile bundle updated.

## Copy cleanup - 2026-10-13

Removed sample/demo/MVP wording from active screens and responses. About explains prepared information and unconfirmed initial class/event plans. Event suggestions remain labeled suggested plans; registration opens official college listings instead of simulating a reservation. Replaced unverified operating hours with source guidance. Internal sample flags/functions remain for provenance. Calendar and voice behavior unchanged. Seven focused tests passed; Expo bundle regenerated.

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


Updated: 2026-10-07. Read this file first when resuming. Full runbook: GRINNELL_SYSTEM.md.

## Active free provider: Groq (2026-10-07)

- User requested a free alternative. Reused the Groq key now present in ignored `.env.local`; set `AI_PROVIDER=groq`, `GROQ_MODEL=openai/gpt-oss-120b`, and made Groq the repository default. No keys were printed, no billing changed, and no paid/provider fallback enabled. GPT-OSS runs directly on Groq; OpenAI billing is not involved.
- The old native-tool Groq path failed HTTP 400 (`tool_use_failed`, phantom JSON tool). Replaced the active path with `backend/groq.js`: strict JSON requests either local research tools or a complete rich answer in one call. Medium reasoning, 3,500-token output ceiling. OpenRouter retains its separate adapter; other providers are explicitly selectable only.
- `backend/research-context.js` bounds history/evidence, removes repeated page payloads, ranks long-page excerpts and retains opening table headings. Focused page reads can obtain omitted details. Initial current sources are fetched live without requiring a redundant search. No OpenAI embedding calls or hosted search run in Groq mode.
- Short 429 Retry-After waits up to 60 seconds get one cancellable retry with visible progress. Long quota waits and auth/billing failures do not retry or switch providers. One JSON-validation rejection can trigger a format repair. Free limits observed/listed: 8,000 TPM, 200,000 TPD, 30 RPM, 1,000 RPD. Complex questions can consume several requests and still reach limits or the HTTP deadline.
- Validation: **64 local tests passed**, including 7 new Groq tests; the 7 passed again after selecting medium reasoning. A live spring-break answer correctly returned March 13 and March 29, 2027 with official citations (`artifacts/groq-live-spring.json`). Mobile Chrome rendered a real Groq calendar with **2 tables / 16 rows**, clickable sources and no page overflow (`artifacts/groq-live-calendar-browser.json`, `artifacts/groq-live-calendar-mobile.png`). This verifies transport/rendering, not every generated claim.
- Quality findings: an initial calendar answer inferred break ranges/closures; added instructions to preserve separate break-start and class-resumption rows. Broad dining answers inferred negative payment acceptance and used Markdown tables; strengthened schema/prompt instructions. Targeted restaurant answers returned correct street addresses, phones and Dining Dollar acceptance, but added unsupported on-campus/cuisine wording (`artifacts/groq-live-places-final.json`). **Do not claim restaurant answers are fully fact-checked or hallucinations solved.** Provenance checks are not entailment checks; stronger grounding and broader factual evaluation remain follow-up work.
- Intermittent HTTP 429 and JSON-validation failures occurred during live testing. App: http://127.0.0.1:3000; health must show Groq / openai/gpt-oss-120b / configured=true. No public deployment or rebuilt APK in this change. Existing uncommitted provider preparation was preserved and completed; keys/corpus stay ignored. This section supersedes historical provider notes below.

## Historical free-tier preference (2026-10-06)

- User explicitly requested free usage. Keep Gemini 3.8 Flash on the existing free-tier project; Google lists free input/output under its Standard free tier. No billing upgrade, paid Pro selection, or automatic provider/model fallback is authorized. Quota exhaustion should surface as a clear error. Removed the optional paid Pro suggestion from .env.example.

## Historical Gemini model selection (2026-10-06)

- User requested the best Gemini model for answering. Set AI_PROVIDER=gemini and GEMINI_MODEL=gemini-3.8-flash in ignored .env.local, backend defaults, and .env.example. Existing Gemini key was reused without exposing or changing it.
- Checked Google's current model catalogue and authenticated discovery. Google describes 3.8 Flash as its most intelligent Flash model. Gemini 3.1 Pro Preview supports advanced reasoning but has no free API tier; its probe returned HTTP 429/free-tier quota violations with this key. Do not claim Pro access is enabled or activate billing without user authorization.
- All 60 local tests passed. A minimal 3.8 Flash probe returned HTTP 503. The full Grinnell spring-break research reached a tool follow-up but also returned HTTP 503 after the existing retry; do not claim a successful live answer for this change. Server restarted and health confirmed Gemini / gemini-3.8-flash / configured=true.
- Other provider integrations were already present as uncommitted work at turn start; preserved them. Do not silently discard or claim those changes as part of this model selection.
- Current-model facts above supersede the historical provider notes below.

## Groq alternative prepared (2026-09-28)

- User requested another free provider for better answers. Added AI_PROVIDER=groq with GROQ_MODEL=openai/gpt-oss-120b, direct Groq chat completions, separate tool research and strict JSON synthesis, provider-specific quota errors, and lower output ceilings (1,200 tool / 3,500 answer tokens) to reduce free-tier token use. No automatic paid fallback.
- Validation: all 60 local tests passed, including research/tool transport, error redaction, and cancellation for both Groq and OpenRouter.
- GROQ_API_KEY was missing; blank setup entries added to ignored .env.local. Active provider remains OpenRouter until a Groq key is saved. Do not claim Groq answer quality or live availability is verified. Groq token/minute limits may constrain long research histories; quota tuning needs a live key.

## OpenRouter switch (2026-09-28)

- User requested OpenRouter instead of Gemini. Active configuration and default provider are now openrouter, model openrouter/free. Set OPENROUTER_API_KEY in ignored .env.local; never print credentials. Free models still have provider quotas.
- Dedicated chat-completions adapter preserves tool calls and reasoning metadata, uses existing campus retrieval, and synthesizes schema-constrained JSON separately. No paid model fallback or OpenAI embeddings. All 57 local tests passed (including 3 OpenRouter adapter tests). Server health confirms OpenRouter configured. Live calendar research ran through multiple tool rounds on openrouter/free but final synthesis returned HTTP 503. Separate live checks of qwen/qwen3.8-27b:free and nvidia/nemotron-3-super-120b-a12b:free returned HTTP 429 and HTTP 503 respectively. No complete live answer passed; retained openrouter/free.
- Prior Gemini status below is historical.

## Detailed answers update (2026-09-28)

- User asked for calendars directly in chat and deeper answers across topics, including restaurant addresses.
- Added structured facts and tables to the model schema, citation-filtered response, mobile web rendering, and follow-up history. Calendar questions should show date/event rows; place questions should include address/contact/hours when published. The research prompt asks for relevant detail-page reads and explicit gaps instead of invented missing fields.
- Expanded evidence excerpts, retained full shorter pages and contact details, added descriptive related links and optional read focus, and preserved year labels/row spans in HTML table extraction. Existing indexed pages with old extraction metadata are reprocessed on their next read.
- Validation: 54 local tests, 12 browser tests, mobile lint/typecheck passed; mobile HTML bundle regenerated. Browser coverage includes escaped facts/tables, mobile width, and follow-up retention.
- Live Gemini 2.5 Flash validation is currently blocked by the confirmed free-tier daily quota: GenerateRequestsPerDayPerProjectPerModel-FreeTier, value 20. Do not keep retrying that model until quota resets. A live Gemini 3.8 Flash calendar answer passed: 4 inline tables / 52 date-event rows with official registrar sources. Artifact: artifacts/detailed-calendar.json. Its rendered mobile view (artifacts/detailed-calendar-mobile.png) fits the viewport. Broad cuisine verification then hit HTTP 503; targeted place and calendar follow-up runs hit quota. Do not report those as passed. Superseded: user requested a model switch; the app now uses gemini-3.5-flash-lite, which is listed by authenticated model discovery. Live checks: 2.5 Flash Lite returned HTTP 404; 3.5 Flash Lite, 3.1 Flash Lite, and 3.8 Flash returned HTTP 503 after the existing single retry. Seven Gemini tests passed, but live generation remains unverified due to provider availability.

## Gemini provider migration

- User requested an alternative after OpenAI declined their card. Gemini is now the default provider. User saved GEMINI_API_KEY in ignored .env.local; never print this file or any key. AI_PROVIDER=gemini, GEMINI_MODEL=gemini-3.5-flash-lite. OpenAI credentials are ignored in this mode; there is no automatic paid fallback.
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
2. Verify /api/health shows provider=groq, model=openai/gpt-oss-120b, configured=true. The Groq key already exists locally. Keep the Free plan and no automatic paid fallback. Do not assume unlimited quota or zero provider retention.
3. Inspect the live artifacts, then evaluate evals/grinnell.json with the real provider, including unknown events, private records, follow-ups, archived dates, and adversarial pages. A smoke pass is not a comprehensive quality guarantee.
4. Grow source coverage with npm run crawl -- --limit=500. Crawling has no AI cost. Do not run index:embed in Groq/Gemini mode; embeddings require the optional OpenAI provider.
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
