# Your Journey in Persona

Open the **Journey** tab to keep your college story in one place. Everything you enter is saved in this browser on this device. Clearing browser data removes it; it does not follow you to another device.

## Getting started

1. Choose **Edit profile**. Add your major, college year, interests and goals. The next-step suggestions change by year and broad major area.
2. Choose **Add experience** after research, an internship, service learning, a project, hackathon or another achievement. Record your contribution and an evidence link. For LeetCode, enter how many additional problems this entry represents; Persona adds these counts, without connecting to LeetCode.
3. Select **Include in faculty brief** only for experiences you want to share. New notes are private by default.
4. Open **Faculty brief** to review, edit and download a text document. Give this to a professor before discussing a recommendation or referral. It is your account of your work, not a letter written by your professor or a verified transcript.

HIP means High-Impact Practice experiences, such as research, internships and service learning.

## Dates, resources and notes

Bookmark the resource cards or save a URL or tip yourself. Choose **Remind me** beside a bookmark, or **Add important date**. You can also save a 9:00–9:15 AM calendar block in Grinnell time. Due and overdue reminders appear in Daily Do's; the right arrow marks them done. Left postpones review without completing them. These are in-app reminders, not background phone notifications.

**Collect notes** turns each pasted line into a private timeline entry. Edit an entry to refine its date, type, skills and sharing choice. Teams and iMessage are future connections, not active integrations.

**P-card** stores a balance you check and enter yourself, along with its update date. Persona cannot access your real card balance.

## Try typing or speaking

- “Show my timeline.”
- “Help me prepare a LOR.”
- “Log a hackathon project.”
- “Record solved 5 LeetCode problems.”
- “Show my bookmarks.”
- “Remind me about my scholarship deadline tomorrow.”
- “What is my P-card balance?”
- “Personalize my support.”

Review forms before saving dates or experiences. Scholarship eligibility and actual deadlines must be checked on the linked official pages.

## AI and privacy

Profile personalization is off by default. Enable **Use my profile and selected experiences** to send your profile and up to three selected experiences to Groq with a chat question. Unselected timeline notes and the P-card record are excluded from this context. Direct Journey answers are displayed locally and excluded from later AI chat history. Content you explicitly type into an ordinary AI question is still sent as that question. Downloading a briefing does not send it to anyone.

## Technology and maintenance

The interface uses HTML, CSS and JavaScript modules. `student-journey.js` handles browser localStorage, profile suggestions, the timeline, forms, briefing and reminders. `daily-dos.js` displays pending Journey reminders. `mvp-app.js` routes chat and calendar actions. `agent-chat.js` sends compact opt-in context to the existing `/api/persona` endpoint; `backend/persona-api.js` uses Groq `openai/gpt-oss-120b`. The Sites Worker packages the allowed public assets through `scripts/prepare-agent-site.mjs`. No new account service, database, external messaging or card connection was added.

Tests cover persistence, brief download, sharing choices, AI opt-in and history privacy, manual balances, calendar blocks and completing reminders through Daily Do's. Future work: authenticated cross-device storage, consented integrations and background notifications.
