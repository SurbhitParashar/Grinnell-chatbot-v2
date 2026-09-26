export const campuses = ['Northbridge · Main Campus', 'Northbridge · City Campus'];
export const events = [
  { id: 'acoustic', title: 'Unplugged on the lawn', category: 'MUSIC & COMMUNITY', time: 'Today · 5:30–7:00 PM', place: 'The Green, beside the Student Centre', cityPlace: 'Rooftop Garden, Block C', description: 'Live music, lawn hangs, and your next favourite student band. Bring your crew or come solo.', host: 'Northbridge Music Society', price: 'Free entry', seats: '42 demo spots left', emoji: '♫' },
  { id: 'design', title: 'Make something that matters', category: 'WORKSHOP', time: 'Today · 6:00–7:30 PM', place: 'Innovation Hub · Room 204', cityPlace: 'Design Studio · Level 2', description: 'Got an idea? Let’s build on it. A hands-on workshop with zero experience needed — just bring a notebook.', host: 'Innovation & Entrepreneurship Cell', price: 'Free · registration required', seats: '18 demo spots left', emoji: '✳' },
  { id: 'cinema', title: 'Cinema under the stars', category: 'FILM NIGHT', time: 'Today · 7:30–9:30 PM', place: 'Open-air Amphitheatre · East Lawn', cityPlace: 'Screening Room · Block A', description: 'Movie night + popcorn = evening sorted. The film club reveals the pick at the venue.', host: 'Northbridge Film Club', price: 'Free entry', seats: '65 demo spots left', emoji: '▻' },
];

function coreAnswer(question, campus, role) {
  const q = question.toLowerCase();
  const city = campus === campuses[1];
  if (/orient|first day|induction|fresh(er|man)/.test(q)) return { type: 'place', title: 'First-day chaos? I got you.', text: `You’re headed to ${city ? 'City Hall, Block A' : 'Founders Auditorium, Academic Block A'}. ${role === 'Guest / Parent' ? 'Parents and guests are welcome too.' : 'The student crew will help you check in.'}`, details: [['When', 'Today · 10:00 AM–12:30 PM'], ['Check-in', 'From 9:30 AM at the auditorium entrance'], ['Bring along', 'Your admission confirmation and a photo ID'], ['Contact', 'Welcome Desk · at the main gate']], direction: city ? 'From the City Campus entrance, head straight into Block A. City Hall is on the ground floor, to your left. Allow 3 minutes on foot.' : 'From the Main Gate, follow the blue welcome signs past the fountain. Academic Block A is on your right; the auditorium is on the ground floor. Allow 5 minutes on foot.', followups: ['What can parents do on campus?', 'Where can I get lunch?'] };
  if (/coffee|food|eat|lunch|canteen|cafe|cafeteria|breakfast/.test(q)) return { type: 'place', title: 'Coffee break? Say less.', text: city ? 'Visit Corner Cup in Block B for coffee, or the Level 1 Food Court for a full meal.' : 'Try The Daily Grind beside the library for coffee, or head to the Student Centre food court for a full meal.', details: [['Coffee shop', '8:00 AM–8:00 PM · demo menu ₹60–₹180'], ['Food court', '8:00 AM–9:00 PM · vegetarian options available'], ['Payment', 'Cash and UPI accepted']], direction: city ? 'Enter Block B through the central courtyard. Corner Cup is just inside the entrance; take the lift to Level 1 for the food court.' : 'Walk from the Main Gate to the central fountain. Turn left for the library and coffee shop, or right for the Student Centre food court.', followups: ['What’s happening this evening?', 'Where is the library?'] };
  if (/parent|guest|visit|park/.test(q)) return { type: 'place', title: 'New here? You’re in good hands.', text: 'Start at the Welcome Desk by the campus entrance. Our demo visitor team can help with a visitor pass, accessibility needs, and a campus tour.', details: [['Visitor hours', 'Today · 9:00 AM–6:00 PM'], ['Campus tour', '11:00 AM and 3:00 PM · meet at the Welcome Desk'], ['Parking', city ? 'Visitor bays · Basement B1' : 'Visitor Parking P1 · beside the Main Gate'], ['Accessibility', 'Step-free entry and wheelchair support at the Welcome Desk']], direction: 'Use the main campus entrance and look for the Welcome Desk immediately after the security checkpoint. Carry a photo ID for your visitor pass.', followups: ['Where is the orientation program?', 'Where can I get coffee?'] };
  if (/admiss|fees|scholar|help desk|office|contact/.test(q)) return { type: 'place', title: 'Admin stuff? Let’s make it easy.', text: 'Student Services is your go-to for admissions, fees, and scholarships. Bring your questions — they’ve got you.', details: [['Location', city ? 'Block A · Student Services · Ground floor' : 'Administration Building · Counter 3'], ['Hours', 'Monday–Friday · 9:00 AM–5:00 PM'], ['Bring along', 'Application number or student ID, if you have one'], ['Demo contact', 'help@northbridge.example (illustrative only)']], direction: city ? 'Student Services is on the ground floor of Block A, opposite reception.' : 'From the Main Gate, take the first path left. The Administration Building is next to the visitor parking area.', followups: ['What can parents do on campus?', 'Where is orientation?'] };
  if (/librar|study|book/.test(q)) return { type: 'place', title: 'Time to lock in.', text: city ? 'The City Learning Commons has quiet desks, group rooms, and a small lending library.' : 'The Central Library offers quiet study floors, group study rooms, and a digital learning lab.', details: [['Location', city ? 'Block B · Levels 2–3' : 'Central Library · beside the fountain'], ['Hours', 'Monday–Saturday · 8:00 AM–10:00 PM'], ['Access', 'Student ID required; guests can request a day pass']], direction: city ? 'Take the Block B lift to Level 2. The library entrance is opposite the lifts.' : 'Follow the main walkway to the fountain. The library is the large building on the left, with a step-free entrance facing the lawn.', followups: ['Where can I get coffee?', 'What events are happening today?'] };
  if (/event|tonight|evening|happen|music|workshop|movie|cinema|activity|activities/.test(q)) return { type: 'events', title: 'Tonight’s plans? Sorted.', text: `Here’s a sample evening lineup for ${campus}. Bring your crew — these demo events are open to ${role === 'Guest / Parent' ? 'students and registered guests' : 'students'}.`, events: events.filter(e => /music/.test(q) ? e.id === 'acoustic' : /workshop/.test(q) ? e.id === 'design' : /movie|cinema/.test(q) ? e.id === 'cinema' : true), followups: ['Where is the orientation program?', 'Where can I eat before the events?'] };
  if (/where|map|direction|place|way|building|campus/.test(q)) return { type: 'text', title: 'Lost on campus? I got you.', text: 'I have demo directions for orientation, the library, coffee and food, visitor parking, and Student Services. Which place are you looking for?', followups: ['Where is orientation?', 'Where is the library?', 'Where can visitors park?'] };
  if (/^(hi|hello|hey|thanks|thank you)[!. ]*$/.test(q)) return { type: 'text', title: /thank/.test(q) ? 'Anytime. You’re all set.' : 'Hey! What’s the campus plan?', text: 'Ask me about today’s events, orientation, campus directions, food, admissions, or visiting as a parent.', followups: ['What’s happening tonight?', 'Where is orientation?'] };
  return { type: 'text', title: 'Okay, that one’s outside my campus notes.', text: 'I don’t have a verified answer to that question, and I’m not going to guess. I can help with demo events, orientation, food, study spots, admissions, or parent visits. Pick a topic below.', followups: ['What events are happening today?', 'Tell me about admissions', 'Help me find my way around campus'] };
}

function resolveTopicAnswer(topic, campus, role, context, question) {
  let result;
  if (topic.baseQuery) result = coreAnswer(topic.baseQuery, campus, role);
  else {
    const repeat = context.topicIds?.includes(topic.id) ? (context.repeat || 0) + 1 : 0;
    result = { type: 'text', title: topic.titles[repeat % topic.titles.length], text: topic.text, details: topic.details.map(row => [...row]), followups: topic.followups };
    if (campus === campuses[1]) {
      result.details = result.details.map(([label, value]) => [label, value.replaceAll('Administration Building', 'City Campus · Block A').replaceAll('Academic Block B', 'City Campus · Block B').replaceAll('Innovation Hub', 'City Campus · Design Block').replaceAll('Library Ground Floor', 'City Learning Commons · reception')]);
    }
  }
  const q = normalizeQuestion(question);
  if (result.events && /\b(tomorrow|weekend|next week|yesterday|last week)\b/.test(q)) {
    result = { type: 'text', title: 'I’ve only got today’s sample lineup.', text: 'I don’t have a verified schedule for that date. The events in this demo are tagged “today”; I won’t relabel them as another day.', followups: ['What events are happening today evening?', 'What clubs can I join?'] };
  } else if (result.events && /\b(register|registration|sign up|book|join|link)\b/.test(q)) {
    result.title = 'Save a spot? Here’s how.';
    result.text = 'Tap Register on the event below to try the in-app demo registration. It won’t create a real booking or send an email.';
  } else if (result.events && /\b(free|cost|price|paid|ticket)\b/.test(q)) {
    result.title = 'Good plans. Zero entry fee.';
    result.text = 'These sample events are free. The workshop needs a demo registration; each card has the time, location, and registration action.';
  } else if (result.events && /\b(parents|guests)\b/.test(q)) {
    result.title = 'They can join the demo plans too.';
    result.text = 'These sample events welcome students and registered guests. For a real visit, confirm the event’s guest policy and collect a visitor pass at the entrance.';
  }
  // Follow-up questions focus the answer without inventing new facts.
  if (result.details && /\b(when|time|timing|timings|hours|open|close)\b/.test(q)) {
    const timeRows = result.details.filter(([key]) => /when|hours|timing|schedule|session|departures|check.in|demo processing|am|pm/i.test(key));
    if (timeRows.length && context.topicIds?.includes(topic.id)) result = { ...result, title: 'Here’s the timing.', details: timeRows };
  }
  if (context.followup && result.details && /\b(where|location)\b/.test(q)) {
    const locationRows = result.details.filter(([key]) => /location|office|desk|board at|ask|contact|nearest/i.test(key));
    if (locationRows.length) result = { ...result, title: 'Here’s where to go.', details: locationRows };
  }
  if (context.followup && !result.events && /\b(cost|price|fees|free|how much)\b/.test(q)) {
    const priceRows = result.details?.filter(([key, value]) => /cost|price|fees|room|mess|deposit/i.test(key) || /₹|free/i.test(value));
    if (priceRows?.length) result = { ...result, title: 'Here’s the sample cost.', details: priceRows };
    else result = { ...result, title: 'I don’t have a confirmed price for that.', text: 'The sample notes don’t list a cost for this service. Check with the team below before paying; I won’t assume it’s free.' };
  }
  const mapPlace = { orientation: 'orientation', coffee: 'coffee', library: 'library', visitors: 'gate', parking: 'parking', services: 'services' }[topic.id];
  return { ...result, topicId: topic.id, mapPlace };
}

export function answerFor(question, campus = campuses[0], role = 'Student', context = {}) {
  const q = normalizeQuestion(question);
  const urgent = /\b(suicide|suicidal|kill myself|hurt myself|end my life|cant breathe|cannot breathe|chest pain|unconscious|severe bleeding|fire in|being attacked|im in danger)\b/;
  if (urgent.test(q)) return { type: 'text', title: 'Your safety comes first.', text: 'I’m sorry you’re dealing with this. Please contact local emergency services or real campus security now, and tell someone nearby you trust. If you can, move to a safer place and stay with someone. This demo cannot contact help, track your location, or provide emergency care.', followups: [], topicIds: [], repeat: 0 };
  if (/\b(world cup|premier league|stock price|weather forecast|capital of|prime minister|president of)\b/.test(q)) return { type: 'text', title: 'That’s beyond my campus notes.', text: 'I don’t have a verified answer or live general-information access. This demo covers student life and campus services; I can help with those instead.', followups: ['What can I ask you?', 'What events are happening today evening?'], topicIds: [], repeat: 0 };
  if (/^(hi|hey|hello|yo|sup|good morning|good evening)$/.test(q)) return { type: 'text', title: 'Hey! What do you need today?', text: 'Campus plans, class stuff, hostel life, or career questions — pick a starting point. I’ve got sample answers ready.', followups: ['Show my timetable', 'What is the mess menu?', 'How do I find internships?'], topicIds: context.topicIds || [], repeat: context.repeat || 0 };
  if (/^(thanks|thank you|ty|thx|ok|okay|cool|nice|great)$/.test(q)) return { type: 'text', title: 'You got it.', text: 'Anything else on your campus list?', followups: ['What events are happening today evening?', 'How does attendance work?', 'What clubs can I join?'], topicIds: context.topicIds || [], repeat: context.repeat || 0 };
  if (/\b(what can you|what can i ask|all topics|question bank|help me with|what do you know)\b/.test(q)) return { type: 'text', title: 'A lot of campus stuff, actually.', text: 'I can help with classes, exams, fees, scholarships, documents, hostel life, food, transport, tech support, clubs, sports, careers, and student support. Tap “Explore questions” on the home screen for the full list. All answers use fictional demo information.', followups: ['How does attendance work?', 'What are the hostel rules?', 'How do placements work?'], topicIds: [], repeat: 0 };

  const followup = /^(and |what about |how about )?(where( is it| is that| exactly| is it held| do i go)?|when( is it| does it (open|close|start))?|what (time( does it start)?|are the timings|should i bring)|how (much( does it cost)?|do i (register|join|apply|get there))|is it (free|open|paid)|can (i|parents|guests) (join|attend)|registration link|tell me more|more details|what documents|what are the hours|any cost|timings|location|cost|fees|link|how to apply|how to register)( please)?$/;
  let topics = [];
  let isFollowup = false;
  let unanswered = [];
  const wholeTopic = findTopic(question);
  // Keep named phrases such as "lost and found" intact, but support two requests.
  const clauses = /lost and found/.test(q) ? [question] : String(question).split(/\?\s+|;|\s+(?:and also|also|and)\s+/i).filter(Boolean);
  if (clauses.length > 1) {
    const matches = [];
    for (const clause of clauses) {
      const explicit = findTopic(clause);
      matches.push(explicit || (followup.test(normalizeQuestion(clause)) ? matches.at(-1) : null));
    }
    if (matches.some(Boolean)) {
      topics = [...new Map(matches.filter(Boolean).map(t => [t.id, t])).values()];
      unanswered = clauses.filter((_, i) => !matches[i]);
    }
  }
  if (!topics.length && wholeTopic) topics = [wholeTopic];

  if (followup.test(q) && (!topics.length || (q !== 'fees' && context.topicIds?.length))) {
    const previous = context.topicIds || [];
    if (previous.length > 1) return { type: 'text', title: 'Which one do you mean?', text: 'Your last answer covered a few topics. Pick one so I can give you the right details.', followups: previous.map(id => allTopics.find(t => t.id === id)?.questions[0]).filter(Boolean), topicIds: previous, repeat: 0 };
    const last = allTopics.find(t => t.id === previous[0]);
    if (last) { topics = [last]; isFollowup = true; }
  }
  // Standalone short follow-ups like "fees?" should stay with the previous topic.
  if (context.topicIds?.length === 1 && /^(cost|price|how much|how much does it cost|is it free|registration link|how to apply|how to register|fees)$/.test(q) && (q !== 'fees' || ['hostel', 'hostel-fees', 'events', 'music', 'workshop', 'cinema'].includes(context.topicIds[0]))) {
    const previous = allTopics.find(t => t.id === context.topicIds[0]);
    if (previous) { topics = [previous.id === 'hostel' && /cost|fees|price|how much/.test(q) ? allTopics.find(t => t.id === 'hostel-fees') : previous]; isFollowup = true; }
  }
  if (!topics.length) return { type: 'text', title: 'Help me narrow that down.', text: 'I don’t have a verified answer to that question. Try naming a campus topic, like “hostel fees”, “exam timetable”, “Wi-Fi not working”, or “internships”. For personal records or anything outside the sample knowledge base, ask the relevant college team.', followups: ['What can I ask you?', 'Where is Student Services?', 'What events are happening today evening?'], topicIds: [], repeat: 0 };

  // Generic "events" is redundant when a specific event type is also requested.
  if (topics.some(t => ['music', 'workshop', 'cinema'].includes(t.id))) topics = topics.filter(t => t.id !== 'events');
  const answers = topics.map(t => resolveTopicAnswer(t, campus, role, { ...context, followup: isFollowup }, question));
  const topicIds = topics.map(t => t.id);
  const repeat = topicIds.length === 1 && context.topicIds?.[0] === topicIds[0] ? (context.repeat || 0) + 1 : 0;
  const partialNote = unanswered.length ? ` I don’t have a sample answer for “${unanswered.join(' / ')}”. Try rephrasing that part as a campus question.` : '';
  if (answers.length === 1) return { ...answers[0], text: answers[0].text + partialNote, topicIds, repeat };
  return { type: 'text', title: 'Got you — let’s take these one at a time.', text: `Here’s the breakdown for ${campus}.${partialNote}`, sections: answers, followups: [...new Set(answers.flatMap(a => a.followups))].slice(0, 4), topicIds, repeat };
}
import { allTopics, findTopic, normalizeQuestion } from './knowledge.js';
