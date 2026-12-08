# Asking Grinnell Persona

Start with the thing you want to do. For example, ask “Check my email for an event I’d like.” If you mentioned your interests in this chat, Persona uses them. You can also allow chat to use the interests in your Journey profile. If it needs an interest, it asks once. “Music, please” is enough.

An invitation shows the sender, the reason it matched, and the date, time and place available in the message. Open the email to see the original wording. Ask “Does it fit my calendar?” or “Book the first one.” A successful booking appears in the Calendar tab. If two events overlap, Persona shows the conflict. If the sender left out a time, ask for a draft reply to get it confirmed.

## What information is available?

- **Daily Do’s** includes starter messages for trying the experience. You can add an email by asking “Add an email to Persona,” then pasting the sender, subject and message. This inbox and its reply drafts live on this device. Gmail and Outlook synchronization and external sending are outside this version.
- **Calendar** contains a starter class plan and the blocks you save. Times use Grinnell’s time zone. A block reserves time in Persona. To register for a college event, use the organizer’s listing. [Grinnell events](https://events.grinnell.edu/)
- **Campus questions** draw on selected college resources, directory information, and campus landmarks. Official links let you verify changing hours, eligibility and availability. Journey personalization is optional.

## How a campus assistant should answer

| Principle | What the student experiences |
| --- | --- |
| Understand the task behind the wording | “My radiator is dead” leads to housing help. “A quiet corner to cram?” leads to study spaces. |
| Combine information for one decision | An inbox search can use interests, the original invitation and a calendar conflict in the same conversation. |
| Remember just enough | “The second one,” “instead,” and “tomorrow” refine a search. A new campus topic starts a different answer. |
| Show the reason and the evidence | Each recommendation points to its sender. Campus answers offer the relevant college resource or map destination. |
| Clarify where a choice matters | If two invitations could be booked, the student picks one. A missing event time stays open until the sender confirms it. |
| Help when information runs out | A failed inbox search can lead to the college calendar or student organizations. For an unverified campus question, Persona can draft a specific inquiry or offer a suggested next step. |
| Make the next step work | Read the original message, edit a reply, open directions, or save a block. Booking the same invitation twice gives one calendar entry. |

Georgia State’s Pounce informed the focus on helping a student finish a concrete task. ASU’s Experience Center informed the use of college sources and pathways to human help. Grinnell’s organizations and events pages give students somewhere to continue when the inbox has no match. [Georgia State](https://success.gsu.edu/reduction-of-summer-melt/) · [Arizona State](https://tech.asu.edu/features/experience-center-chatbot) · [Grinnell student organizations](https://www.grinnell.edu/life/organizations)

## How the web app works

The browser handles recognized inbox, calendar, Journey and map requests directly. For flexible wording, it can make one request to the server-side Groq model `openai/gpt-oss-120b`. The model can select a read operation such as searching invitations. The browser performs that search, applies filters, and builds the answer from local records. Only the app can save a calendar block. Common searches continue to work during provider outages.

Chat can retain up to 600 messages in the same browser tab, counting both sides. Reloading opens the latest part of your conversation. Use **Show earlier messages** to page back. At the limit, Persona keeps the opening exchange and the most recent messages. Browsers with very little session storage can restore a shorter transcript.

Try “What was my first question?”, “What did you suggest about my research project?”, or “Back to the music invitation from earlier.” Persona can recap the conversation on your device. When you return to an invitation, it checks the current message and calendar before offering or making a booking.

For a model-assisted reply, Persona sends up to ten recent eligible messages and a short selection of older student statements and assistant suggestions relevant to the new question. The selection considers preferences, corrections and topic changes, and adds no extra model call. Inbox records, calendar details and private exchanges stay on the device. New chat clears the conversation memory. Calendar blocks and Daily Do’s items remain in their own workspaces.

The main files are `chat-memory.js` for same-chat recall, `inbox-events.js` for invitation matching, `chat-retrieval.js` for campus search, `agent-chat.js` for model requests, `backend/persona-api.js` for model configuration, and `mvp-app.js` for actions. The hosted web app and localhost use the same chat logic.

The model must select a source in a structured response before the app displays an answer. Campus facts about specific floors, rooms, times, prices and opening hours ("24 hours", "open late", "extended hours") are checked against the supplied evidence when a campus topic matches; unsupported claims fall back to stored topic facts. Email addresses and phone numbers that are not in the evidence are replaced with a pointer to the campus directory. [Groq structured outputs](https://console.groq.com/docs/structured-outputs)

Greetings and thanks are answered on the device without a model call. When a prepared answer exists (for example the Dean of Students route), it is sent to the model as `preparedAnswer` evidence and its official links are offered as actions. "Sign me up for the first one" or "register me for it" after event cards opens registration preparation for that event directly.

The free Groq tier has a per-minute token cap. If it answers 429 with a short wait (10 seconds or less), the chat shows "Persona is busy. Trying again…" and retries once. Otherwise the reply uses saved campus information and says so in a highlighted notice. Answers with a list from the model render as a numbered list.
