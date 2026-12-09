# Your Journey in Persona

Open the **Journey** tab to keep your college story in one place. Everything you enter is saved in this browser on this device. Clearing browser data removes it, and it does not follow you to another device unless you move a backup yourself (see below).

## The page at a glance

- **Header:** your major, year and the current semester, plus **Faculty brief** and a **···** menu.
- **Four-year bar:** eight segments (Fall and Spring for each year). Each tick is a moment you recorded. The outlined segment is the current semester. Summer work counts toward the spring before it. Set your year in the profile to see the bar.
- **AI line:** shows whether AI chat can see your Journey. **What would it see?** lists exactly what is sent and lets you turn it on or off.

## Logging what happened

Type one line in **What happened?**, for example "Presented my poster at the symposium yesterday", and choose **Log it**. Persona reads the line on your device, with no AI call, and works out:

- the type, such as Research, Internship, Project, Coursework, Presentation, Hackathon, LeetCode, Service learning, Leadership or Creative work;
- the date ("yesterday", "on Monday", "Nov 20", "3 days ago");
- a count ("5 leetcode problems", "3 hours");
- likely skills.

Check the preview, then **Save**, **Edit details** or **Cancel**.

You can also use these:
- **Add experience:** the full form, with notes, skills, an evidence link and a count. The count is "Counting what?": problems, hours, pages and so on.
- **Collect notes:** paste many lines. Each line becomes a private **loose note**. Loose notes sit in a dashed tray above your story. **Make it a moment** opens the full form with a suggested type and skills.

## Story, search and skills

- Moments are grouped into semester chapters (Fall 2026, Spring 2026 and so on).
- Search the story or filter it by type, semester, or **In brief**.
- **Skills index** counts how many moments show each skill tag. Tap a skill to filter the story.
- The skills index also totals your counts and lists interests from your profile that no moment covers yet.
- Delete shows an **Undo** bar for 7 seconds.

## Dates

**Add important date** saves a reminder.

- Optional early reminder: 1, 3 or 7 days before.
- Optional calendar block at a time and length you choose, in Grinnell time.
- Each date shows a countdown ("in 6 days", "2 days late").
- Due reminders and early reminders appear in Daily Do's. These are in-app reminders, not phone notifications.

## Recommendations

**Ask a professor** tracks a letter request with a purpose, a deadline and a status: Drafting → Asked → Agreed → Submitted → Thanked. Persona adds items to Daily Do's:

- a follow-up 7 days before the deadline while you are still drafting or have asked;
- a reminder to check 3 days before, once the professor has agreed;
- a reminder to send a thank-you once the letter is submitted. Marking it done sets the status to Thanked.

The tracker is your own record. It does not contact or check with professors.

## Faculty brief

**Faculty brief** opens a builder:
- **Purpose:** General, Research, Internship or job, Graduate school or Scholarship. The purpose sets which moments come first and how the request is worded.
- **Prepared for:** an optional name.
- **Include:** checkboxes. Moments marked "include in brief" are ticked to start with.

The text is an editable page. Use **Copy**, **Print or save PDF**, or **Download briefing**. Ticks in the builder do not change what AI chat can see.

The brief is your own account, not a letter from your professor or a verified transcript.

## ··· menu

- **Edit profile**
- **P-card balance:** a balance you check and enter yourself, with "checked N days ago". After 14 days it suggests checking again. Persona cannot read your real card balance.
- **Download backup / Restore from backup:** a JSON file of your whole Journey. Restoring shows what will be replaced before it does it. Nothing is uploaded.
- **Friday reflection in Daily Do's:** off by default. From Friday to Sunday it adds "Anything worth logging from this week?".

## Try typing or speaking

- "Show my timeline."
- "What did I do this semester?" or "…last semester?"
- "Who still owes me a recommendation?"
- "What should go in my brief for research?"
- "Help me prepare a LOR."
- "Log a hackathon project."
- "Remind me about my scholarship deadline tomorrow."
- "What is my P-card balance?"

These are answered on your device from your own records.

## AI and privacy

Profile personalization is off by default. When it is on, a chat question also sends:
- your profile (name, major, year, interests, goals);
- up to three moments marked "in brief" that best match the question.

Loose notes, unselected moments, dates, recommendation requests, saved links and the P-card record are never sent. Direct Journey answers stay local and are excluded from later AI chat history.

## Technology and maintenance

`student-journey.js` handles:
- localStorage, using the same `persona-student-journey-v1` key. Older saves load with defaults for the new fields `asks`, `settings` and `reflected`;
- the one-line parser `journeyGuess`;
- the semester helpers;
- the brief builder;
- reminders for Daily Do's (ids `lead:`, `ask:<id>:<follow|check|thanks>`, `reflect:<friday>`).

`daily-dos.js` shows them. `mvp-app.js` routes chat and calendar actions. No new services, accounts or connections were added.
