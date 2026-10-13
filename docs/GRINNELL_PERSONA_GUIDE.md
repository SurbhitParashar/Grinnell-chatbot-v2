# Grinnell Persona

## User guide and technology overview

Prepared: 13 October 2026

App: https://grinnell-persona.surbhitparashar7.chatgpt.site

This guide covers the version currently published at this address. It explains the visible website, rather than earlier experiments or features planned for the future.

## 1. What is Grinnell Persona?

Grinnell Persona is a mobile-friendly campus assistant. Students, parents, and visitors can ask questions about Grinnell College, explore its surroundings, and organize their time in one place.

You open it through a website link; installing an app is not required. The main screen has three tabs: Chat, Map, and Calendar. A line under a tab shows which one is selected. About explains the information available and offers question ideas.

The current release uses prepared campus guidance and public profile information. Suggested activities and the initial class plan are not confirmed college event schedules or a student's enrolled courses. Personal calendar blocks created by the user are saved and can be changed or deleted.

## 2. Getting started

1. Open the app link on your phone or computer.
2. Stay in Chat and type a question, then press the send arrow.
3. Read the answer and use its official links when you need current college details.
4. Select Map to explore campus or Calendar to manage your time.
5. For voice input, tap the microphone and allow microphone access if asked.

No account or college login is required to use this website. Some linked college services, including the alumni directory, require their own sign-in.

## 3. Chat: ask about campus

Answers are organized with headings, details, links, and tables when useful. Some answers include an interactive map or buttons to save a calendar block.

The prepared guidance covers 17 areas: courses, dining, housing, libraries, technology, health, accessibility, financial aid, admissions, careers, international student support, clubs, sports, transportation, safety, research, and arts. There are also event-planning, calendar, faculty, alumni, and dean-contact responses.

| What you want | Example question | What the app provides |
| --- | --- | --- |
| Find food | Where can I eat? | Places, available address information, and official dining links |
| Find a building | Where is Burling Library? | An interactive campus map and an official map link |
| Explore activities | What events are happening tonight? | Suggested plans and a link to confirmed college events |
| Learn about a person | Who is William Rebelsky? | A matching public directory entry and profile link |
| Find an alumni connection | Connect me with someone from the 2021 batch in CSE | Graduation year and subject criteria, official contact routes, and a message draft |
| Reach an office | How do I contact the Dean of the College? | Public office contact details, location, and official links |

For alumni requests, CSE and CS are interpreted as Computer Science. A short follow-up such as “2020 instead” keeps the subject and changes the requested year.

The app includes 761 public faculty/staff directory entries containing names, roles, and profile links, plus several more detailed public profiles. It cannot identify every alumnus by graduation year and subject. When no verified match is available, it provides a route through Alumni Community or college staff instead of inventing a person.

Contact responses do not send an email, make a phone call, arrange an introduction, or book an appointment. A message draft is text you can copy and send yourself. Likewise, saving an event in Calendar does not register you for a college event; registration takes place through the college's website.

## 4. Voice: speak your request

Tap the microphone, allow access, and speak naturally. Your words appear in the input box as they are recognized. The app is configured for English (India).

It waits approximately four seconds after speech/transcript activity stops, then submits the request automatically. You can tap the microphone again to finish sooner. Short pauses are supported, and the browser flow tries to retain your words if the speech service ends early. A voice session is limited to about two minutes.

For example, say: “Block my calendar on seventeenth between four pm and five pm for music class.” The recognized text goes through the same booking process as a typed request.

Microphone access, speech accuracy, and availability depend on the browser, device, internet connection, and speech service. If recognition fails, the app retains the text as a draft rather than automatically submitting an incomplete request. Switching tabs or putting the page in the background cancels active listening.

The app does not upload recordings to its own server. The browser's speech service may process audio online; this is not a promise of offline recognition.

## 5. Calendar: organize and block time

Calendar has Week and Day views. Blue blocks represent the initial class plan; purple blocks represent personal plans. Use Today or the previous/next controls to move through dates. On a small screen, swipe horizontally across the week or choose Day.

### Book through chat

Type or say: “Block my calendar on 17th between 4pm to 5pm for music class.”

When the date and time are understood, the app saves a block and confirms its title, resolved date, and start/end times. A month-free date such as “17th” means the next occurrence of that day of the month. Check the confirmation to see which month was selected.

Supported examples include “tomorrow at 6 pm for 45 minutes,” “17th November from 4 to 5 pm,” and “17th from 16:00 to 17:30.” When only a start time is supplied, a one-hour duration is used. Missing details, invalid dates, or unclear ranges require clarification. Overnight blocks are not currently supported.

### Book or edit in Calendar

1. Tap an empty half-hour slot or Add event.
2. Enter the title, date, start/end times, and optional location.
3. Save the event.
4. Select a personal block to view it, edit it, or delete it.

Overlapping blocks can appear side by side. A new booking can show an overlap warning; it does not automatically move existing plans.

All calendar times use Grinnell's America/Chicago time zone, even when you open the app from India or another country.

### Where your plans are saved

Calendar blocks are stored in this browser on this device. They survive a normal page reload. They do not sync with Google Calendar, Outlook, another phone, or another browser. Clearing site data may remove them. Plans saved on the old localhost address do not automatically appear on the published website.

Chat history is not saved across page reloads in this version.

## 6. Map: explore campus

The map is rendered directly inside the page. Drag to move, use the zoom controls, and select Campus to return to Grinnell. Building and street labels depend on the zoom level and available map data.

The map uses OpenStreetMap geography and keeps a separate link to Grinnell's official campus map. Use that official source for campus-specific accessibility details. The current in-app map has no building-search field, route planning, indoor navigation, or live location tracking. Loading its map images requires an internet connection.

## 7. Technology used in the visible app

| Technology | Plain-language meaning | What it does here |
| --- | --- | --- |
| HTML | The structure of a webpage | Defines the tabs, chat box, buttons, and dialogs |
| CSS | The appearance of a webpage | Creates the dark theme, readable layout, calendar grid, and phone-friendly sizing |
| JavaScript | Instructions that run in the browser | Handles answers, navigation, calendar bookings, and user actions |
| Prepared data and matching rules | Organized information plus rules for recognizing requests | Selects campus answers, searches public names, and extracts dates and times |
| Web Speech API | A browser feature that turns speech into text | Recognizes spoken questions and supports automatic submission |
| Leaflet 1.9.4 | A library for interactive maps | Adds map movement, zoom controls, and on-page rendering |
| OpenStreetMap | An openly maintained map source | Supplies the visible geographic map images and labels |
| localStorage | A small browser storage area | Remembers personal calendar blocks on the same device and site |
| JavaScript Intl date formatting | Built-in date/time formatting | Calculates and displays Grinnell dates using America/Chicago |
| OpenAI Sites | Website publishing and hosting | Provides the public HTTPS address and serves the app files |

### Does this version use an AI model?

The interface looks like an AI chat assistant, but the currently published answers do not call Gemini, OpenAI, Groq, or another large language model. They come from prepared information and matching rules running in the browser. A short processing animation is a visual cue, not evidence of a live AI request.

The published site also does not continuously crawl Grinnell's website. Official links open current college pages, but the prepared answer content and public directory entries need deliberate updates and republication.

### What about the other technologies in the project?

The wider project contains Node.js server code, earlier AI/retrieval integrations, paused Google Calendar code, and an Expo/React Native mobile wrapper. Those are separate from the currently published static website. “Static website” means the host serves app files; the browser still performs interactive tasks such as voice input and calendar changes.

The public hosting package contains the active web assets and map library. It does not contain the earlier backend, private API keys, or the developer's saved calendar blocks. This release does not require visitors to supply an AI API key.

## 8. How a request moves through the app

Typed question or voice transcription → browser checks the request → matching answer or calendar action → structured response on screen.

For a calendar request, the app extracts the date, times, and title, checks whether they are valid, saves the block locally, and shows a confirmation. For a campus question, it selects relevant prepared information and links. Map images come separately from OpenStreetMap.

## 9. Quick help and current verification

| If this happens | What to try |
| --- | --- |
| Voice does not start | Allow microphone access; if speech recognition is unavailable, type the request |
| Voice heard the wrong words | Read the submitted request and booking confirmation; edit or delete the block if needed |
| A booking asks for more details | Include a date, an explicit AM/PM time range, and an activity name |
| A booking appears at an unexpected time | Check the Grinnell time zone and the resolved date shown in the confirmation |
| The map does not load | Check the internet connection or open the official map link |
| Plans are missing on another device | Return to the original browser/device; cross-device synchronization is not implemented |
| A question has no specific answer | Rephrase it or follow the relevant official college link |

Calendar parsing, persistence, contact routing, and voice state handling have automated checks. Earlier mobile browser checks passed, but the updated voice browser tests were blocked by a Windows memory error. Real microphone behavior on each visitor's device and a full hosted browser test remain unverified. Publication itself was confirmed by the hosting service.

## 10. Main files for a future maintainer

| File | Responsibility |
| --- | --- |
| index.html and mvp.css | Screen structure and visual design |
| mvp-app.js | Chat rendering, navigation, calendar UI, and actions |
| mvp-data.js | Campus guidance, suggested plans, and contact-request answers |
| mvp-people.js | Public faculty/staff directory snapshot |
| calendar-model.js | Date interpretation, time validation, and class-plan generation |
| mvp-voice.js | Browser speech handling and automatic submission |
| mvp-map.js | Interactive campus map |
| sites/grinnell-persona/dist | The separately packaged website assets used for publishing |

Changing local source files does not automatically update the public link. The hosting package must be refreshed, checked, and republished. The current site identity and publishing instructions are recorded in HANDOFF.md.
