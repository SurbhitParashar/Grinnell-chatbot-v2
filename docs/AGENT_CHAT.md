# Contextual Persona chat

Updated 22 October 2026.

Chat now uses Groq's `openai/gpt-oss-120b` for flexible questions and follow-ups. The model is fixed in `backend/persona-api.js`; it uses the existing Groq credential. No OpenAI API calls or paid-provider fallback were added. Provider availability and the account's free-plan limits still apply.

## Try a conversation

1. "I am vegetarian and only have 40 minutes."
2. "Where could I grab a bite?"
3. "And somewhere quieter after that?"
4. "I fancy a music evening. Can you help me sign up?"

The chat remembers turns within the current tab session and restores them on reload. New chat clears only chat memory, not calendar blocks, Daily Do's, or saved map pins. Up to 60 turns are retained locally. The AI gets up to 8 recent compact messages plus a bounded earlier-user-context note. This is bounded memory, not unlimited recall.

## Actions

- Map: opens a real known campus destination in the app, with location permission or manual start.
- Calendar: saves the chosen time block in the local calendar and reports conflicts.
- Daily Do's: opens the selected current card for review/edit/action.
- Registration preparation: saves interest and blocks time after review. Suggested events are not confirmed college events; actual registration must be completed through the official listing. No external registration is submitted.
- Official page: opens a locally allowlisted college link.

Model output can select only actions offered by app code. The model does not execute code, issue arbitrary links, send messages, or mutate records. Deterministic calendar/map/inbox commands still work directly.

## Efficiency and privacy

One provider call per flexible question, with no autonomous tool loop or automatic retry. Relevant topic excerpts, up to 5 places, suggested events, and matching local inbox/calendar snippets are selected in the browser. The full landmark list, geometry, directory, and inbox are never sent. Large prompts trim older messages and excerpts. Typical smoke checks used roughly 800-1,100 input tokens and 150-240 output tokens; these are examples, not fixed costs. Output is capped at 1,100 tokens including reasoning. Timeout: 14 seconds server / 16 seconds browser.

The provider receives the question, compact conversation and relevant local workspace details. The app retains chat in sessionStorage, with no new server-side chat database. Groq's own data policies apply. The key is a Sites runtime secret, never a browser asset. Rate limits are per process/isolate (8 requests/minute/IP, 3 concurrent); this is not a globally distributed abuse-control service.

If AI is unavailable, the app provides relevant local campus information and available actions, or a focused clarification acknowledging the gap. It does not claim an unknown fact is verified. Generative wording can still be imperfect; official dates, hours, menus and registration availability should be checked at the source.

## Files and deployment

`agent-chat.js`: retrieval, compact memory and browser API client. `backend/persona-api.js`: portable server-only Groq endpoint. `mvp-app.js`: rendering and action handling. `scripts/prepare-agent-site.mjs`: explicit asset allowlist and Worker source preparation. `server.js` exposes the same endpoint on localhost. The hosted Site preserves its project ID and audience, using a Worker with embedded static assets and the `GROQ_API_KEY` runtime secret. The legacy crawl/research backend is unchanged and is not deployed with this lightweight chat endpoint.

Mobile HTML is regenerated; a new APK is not built. The embedded offline HTML has no hosted AI connection configured and uses local fallback until a backend URL is wired into the native shell.
