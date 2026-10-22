# Daily Do's - local card flow

## Ask in Chat (19 October 2026)

Chat reads the current in-memory Daily Do's workspace, including generated items, edited drafts, skipped unread items, and completed items. Try: "What are my daily do's?", "Show unread emails", "What are my pending tasks?", "Any university notices?", "Anything urgent?", "What did music club say?", "Suggested reply to music club", or "What have I completed?". Follow up with "What should I reply?" or "More details". Example questions are also under About.

Answers show summaries/tables, dates, sender, message body and available replies. Open buttons select the corresponding pending card, including skipped cards. Chat questions do not mutate items or send messages; use the existing card controls to act. The answer uses local app records, not a connected external inbox. No LLM/API is required. Results are capped at 20 with a count when more exist.

Updated 18 October 2026. Open http://127.0.0.1:3000 and choose Daily Do's.

One rectangular card shows the sender, source type, short message summary, and an editable suggested reply when relevant.

- Phone: swipe the card right to reply, complete a task, or mark a notice read. Swipe left to leave it unread for now.
- Desktop: use the left and right arrow buttons. Keyboard arrow keys also work when the card is focused. Editing a reply does not trigger gestures or keyboard actions.
- Skipped items remain pending. Review skipped items brings them back after the queue ends; reloading also restores them.
- The adviser reply also blocks the displayed calendar time, with overlap protection. Message-related task creation is shown before acting. A notice only becomes read; it does not create a task.
- Generate more adds two emails, two notices, and one task. Nothing is automatically replied to; each right action is deliberate.

Replies and read states persist in this browser. No Gmail, Outlook, Slack, or other messaging account is connected; no external messages are sent. Source/summary fields and the message type are supported for future integrations, but those require separate authentication and inbox/send APIs. The information button explains this limitation.

Implementation: daily-dos.js, mvp.css, and the existing mvp-app.js local calendar integration. HTML/CSS/JavaScript, Pointer Events, and localStorage (persona-daily-dos-v1). No LLM calls in this flow. Published on 18 October 2026 at https://grinnell-persona.surbhitparashar7.chatgpt.site . Replies remain browser-local on the published site too.
