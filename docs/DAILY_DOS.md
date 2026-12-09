# Daily Do's - local card flow

## Docket layout (Phase 2, 9 December 2026)

**Header**
- Shows the Chicago date and the title.
- A **Focus / List** switch and a **···** menu (an accessible button with a popover; Escape closes it). The menu holds Generate more, Add an email and the on-device note.
- A segmented **tally strip** has one segment per item:
  - filled: done today;
  - outlined: the current card;
  - grey: open;
  - hatched: set aside.

**Invitation ticket**
- Any card with a calendar event shows a ticket stub: a date block, the time and place, and a 7 am–11 pm day strip.
- The day strip shows existing calendar blocks in grey and the invitation outlined, green when free and amber on a clash.
- **Directions** appears only when the location matches a known campus place (`findCampusPlaces`). It opens the Map route through the existing `data-campus-destination` handler.

**Persona's note**
- An italic serif margin note replaces the boxed "Persona's read".

**List view**
- Items are grouped under Invitations, Needs a reply, Notices, Tasks & reminders and Set aside.
- Each row shows a monospaced time (or the item type), the subject and sender, and an action word (RSVP, Reply, Read, Complete).
- Tapping a row opens it in Focus. Arrow-key shortcuts work only in Focus.

**Done today**
- A paper-receipt ledger of today's activity entries, shown in List view and on the all-caught-up screen.

## Agent card (Phase 1, 9 December 2026)

**Briefing header**
- A progress ring shows how many items have been handled today out of today's total.
- A summary line reads, for example, "8 left · 2 urgent · 6 replies drafted · 5 with calendar times · 3 for later".

**The card**
- The header shows the sender's initials, a type color (email, event, notice, task or reminder) and an Urgent badge for high-priority items.
- **Persona's read** is one sentence built from the item's own data. For event invitations it includes a calendar check ("You are free then" or "That overlaps X").
- **Persona will** is the action plan:
  - The main action can't be switched off. For emails it holds the editable reply.
  - Optional steps can be switched on or off:
    - Block the adviser time: on by default.
    - Add an invitation's event to the calendar: off by default.
    - Add the suggested task: on for emails, off for notices.

**Buttons**
- The main button names the action, for example "Send reply & book".
- Next to it are **Later**, **Open email** and **Ask Persona**. Ask Persona continues the item in Chat.

**Approving**
- The plan turns into live progress. Calendar steps run first, so a conflict stops everything before the reply is recorded.
- A green receipt then lists what changed. **Undo** stays available for 7 seconds and restores the item, removes any created task and calendar blocks, and deletes the activity entry.

No model call is made, and nothing is sent outside the device.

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
