# Daily Do's — localhost feature

Updated: 16 October 2026. This feature is available locally and has not been published to the shared website.

Open http://127.0.0.1:3000 and select **Daily Do's**.

Daily Do's brings email-style messages, notifications, tasks, and today's calendar into one workspace. It demonstrates how an assistant can turn a message into a reply, a task, or a calendar block without asking the user to switch applications.

The main screen is a compact list. Select an item to expand its message and actions; select it again to collapse it. Tasks also have a one-click completion control. Summary panels, the activity feed, and the duplicate calendar timeline have been removed from this view. Workspace information is available through the small information button at the bottom.

## Try the flow

1. Select an inbox message. Read its contents, suggested reply, and action plan.
2. Edit the reply if needed, then choose **Reply & handle**. The assistant shows progress, records the reply locally, performs the listed actions, and moves the message to **Handled**.
3. The adviser invitation adds a 15:30–16:00 calendar block. If that time conflicts with an existing entry, the invitation stays pending and no reply is recorded.
4. The project message creates a task to prepare slides. The library notification creates a return-or-renew task. Creating tasks does not claim that the underlying work is complete.
5. Choose **Handle inbox** to process pending messages and alerts in sequence. Personal tasks remain pending until you mark them complete.
6. Enable **Auto-reply**, then select the envelope-plus button at the bottom. A new message arrives and the assistant handles its reply inside the workspace.
7. Use **Tomorrow** to defer an item, **Later** to see deferred items, or the task input to add your own work.
8. Check **Handled** for replies and completed items, and open the Calendar tab for booked time. Reload to confirm that your local work remains saved.

At the bottom, **Generate more** adds two emails with editable suggested replies, two university-style alerts, and one task for today without clearing existing items or history. Each click rotates through different departments and topics. Added items persist after reload. Auto-reply also handles generated emails when enabled.

## What is connected?

Calendar integration uses the app's working local calendar. Messages, senders, and agent execution are simulated for this feature. No Gmail/Outlook account is connected, no real email is read or sent, and no device notifications are imported. The interface states this explicitly. “Handled” replies are stored in a local outbox represented by the Handled list.

The Auto-reply setting applies to newly added messages in this workspace. It does not grant access to a real email account or automatically process all previously pending messages.

## Storage and technology

The feature uses browser JavaScript, HTML, and CSS. Its state lives in `localStorage` under `persona-daily-dos-v1`; the existing calendar uses `grinnell-calendar-v1`. State includes items, edited replies, completion/defer status, the auto-reply preference, and the most recent 100 activity records. It is browser/device-specific and can be lost if site data is cleared.

`daily-dos.js` owns the seeded inbox, rendering, local persistence, and action workflow. `mvp-app.js` provides calendar access and tab navigation. `mvp.css` defines the responsive layout. No LLM or external mail API runs in this flow.

## Before connecting a real mailbox

Real email requires a separate implementation: account sign-in and permissions, server-side credential protection, actual inbox synchronization and send APIs, delivery/error tracking, and clearly scoped automatic-reply rules. Those features are not part of this localhost simulation.

The public Sites checkout and deployment were left unchanged. Publish only after the user requests that next step.
