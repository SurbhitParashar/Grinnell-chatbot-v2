import { campusDay, dayLabel, overlap, sampleClasses, shiftDay, validEvent, weekStart } from './calendar-model.js';
import { officialLinks } from './mvp-data.js';
import { findCampusPlaces } from './campus-navigation.js';

// All matching is local. Evidence is the received message, never its suggested reply.
const interestFamilies = {
  coding: 'coding|code|programming|python|javascript|software|hackathons?|hack nights?|computer science|cse?|robotics?|leetcode|machine learning|artificial intelligence',
  music: 'music|gigs?|concerts?|jams?|guitar|singing|choir|bands?|jazz|orchestra|piano',
  outdoors: 'outdoors?|hiking|hikes?|trails?|birding|prairie|nature|gardening',
  volunteering: 'volunteer(?:ing)?|service learning|community service|mutual aid|food pantry',
  arts: 'arts?|drawing|design|paint(?:ing)?|photography|photo walks?|collage|illustration',
  writing: 'writing|poetry|literature|fiction|zines?|creative writing',
  film: 'films?|movies?|cinema|screenings?',
  sports: 'sports?|athletics?|basketball|soccer|fitness|intramurals?|volleyball',
  research: 'research|laboratory|labs?|fieldwork|experiments?',
  careers: 'careers?|internships?|résumés?|resumes?|networking|mentorship',
  gaming: 'gaming|video games?|esports|board games?'
};
const interestMatchers = Object.entries(interestFamilies).map(([name, words]) => [name, new RegExp('\\b(?:' + words + ')\\b', 'i')]);
const normalizeMail = value => String(value || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').replace(/(?<=[a-z])[-_/](?=[a-z])/g, ' ').replace(/\s+/g, ' ').trim();
const interestNoise = new Set('a an all am and any are as at be best both by class classes club clubs college campus check do else email emails event events find for from get going i id im in inbox interested interests interest into invite invites is it like love mail match matches me my of on one only or please really related see show some something stuff that the there things this to today tomorrow tonight want which with workshop workshops would too instead anything upcoming sent have you your could can'.split(' '));
const familyNames = text => interestMatchers.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
const uniqueInterest = values => [...new Set(values)].slice(0, 15);
const mailWords = text => (normalizeMail(text).match(/[a-z0-9]+/g) || []).filter(word => word.length > 2 && !interestNoise.has(word));
const specificTerms = text => {
  const normalized = normalizeMail(text);
  return uniqueInterest([...familyNames(normalized), ...mailWords(normalized).filter(word => !familyNames(word).length)]);
};
const avoids = /\b(?:not(?: into| interested in)?|dislike|hate|except(?: for)?|skip|no|anything but|dont (?:like|want)|other than|apart from)\s+([^.!?,;]+?)(?=\s+(?:but|instead|though)\b|[.!?,;]|$)/g;

function interestsIn(text, freeText = false) {
  const avoid = [];
  const positive = normalizeMail(text).replace(/\bwriting (?:to (?:me|us)|in my inbox)\b/g,'').replace(avoids, (_, part) => {
    avoid.push(...specificTerms(part));
    return ' ';
  });
  const stated = positive.match(/\b(?:i(?:m| am)? (?:really )?(?:into|like|love|prefer|enjoy)|i(?:m| am) interested in|my interests? (?:is|are|include)|invites? (?:about|for)|events? (?:about|related to))\s+([^.!?;]+)/)?.[1];
  const adjective=positive.match(/\b([a-z]{3,})\s+(?:events?|workshops?|invites?)\b/)?.[1] || '';
  const generic=/^(?:any|anyone|someone|did|got|receive|received|another|which|that|the|these|those|new|upcoming|unread|more|other|likely|anymore|my|social|campus|college|student|interesting|fun|free|evening|weekend|find|some|all|email|about|potential|sent|first|second|third|last|latest)$/;
  const want = freeText ? specificTerms(positive) : uniqueInterest([...familyNames(positive), ...specificTerms(stated || ''), ...specificTerms(generic.test(adjective)?'':adjective)]);
  return {want: want.filter(term => !avoid.includes(term)), avoid: uniqueInterest(avoid)};
}

const mailCue = /\b(?:e?mails?|e mails?|emials?|inbox|inbx|mailbox|gmail|outlook|messages?|dms?|sent (?:to )?me|i (?:got|received)|anyone (?:send|invite)|invited me|my invites?|my invitations?)\b/;
const eventCue = /\b(?:events?|evnts?|evnets?|invites?|invitations?|invited|rsvp|meetups?|workshops?|sessions?|talks?|gatherings?|going on|attend|show(?:ing)? up|turn(?:ing)? up|go to|happening|worth going)\b/;
const fitCue = /\b(?:interest\w*|align\w*|match\w*|my (?:thing|vibe|speed|kind|taste|scene)|up my (?:alley|street)|for me|(?:id|i might|i would) (?:like|enjoy)|vibe with|worthwhile|worth (?:my time|checking out))\b/;
const priorPreference = /\b(?:i (?:like|love|prefer|enjoy|dislike|hate|dont like)|i(?:m| am) (?:really )?(?:into|interested in|not into)|my interests? (?:include|are|is))\b/;
const eventFollow = /^(?:(?:and|but|okay|ok|please|just|only|actually|show me|what about|how about)\s+)*(?:first|second|third|last|any|no|more|yes|why|when|where|which|details?|reply|draft|book|save|add|schedule|open|read|free|unread|tomorrow|today|tonight|after|before|next week|this week|those|the |that |it |does (?:it|that)|is (?:it|that)|would (?:it|that)|can i (?:go|make)|will (?:it|that)|will i|do i have|all (?:interests|invites))/;
const topicSwitch = /\b(?:directions? (?:from|to)|take me to|how (?:do|can) i get to|my p ?card|my balance|my timeline|my grades|my bookmarks|my timetable|my class schedule|all (?:my )?(?:mail|messages)|password|email address|address of|how (?:do|can) i (?:connect|set up|access))\b/;
const weekdayNames = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const monthNames=['january','february','march','april','may','june','july','august','september','october','november','december'];

function writtenDates(text,reference){
  const dates=new Set(text.match(/\b\d{4}-\d{2}-\d{2}\b/g) || []);
  const monthDate=/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/gi;
  for(const match of text.matchAll(monthDate)){
    const month=String(monthNames.findIndex(m=>m.startsWith(match[1].toLowerCase()))+1).padStart(2,'0');
    let year=Number(match[3] || reference.slice(0,4));
    if(!match[3] && month==='01' && reference.slice(5,7)==='12')year++;
    dates.add(year+'-'+month+'-'+match[2].padStart(2,'0'));
  }
  return [...dates];
}

function invitationWindow(q, day) {
  const explicit=writtenDates(q,day);
  if(explicit.length===1)return [explicit[0],explicit[0]];
  if (/\btomorrow\b/.test(q)) return [shiftDay(day, 1), shiftDay(day, 1)];
  if (/\b(?:today|tonight|this evening)\b/.test(q)) return [day, day];
  const monday = weekStart(day);
  if (/\bnext week\b/.test(q)) return [shiftDay(monday, 7), shiftDay(monday, 13)];
  if (/\bweekend\b/.test(q)) return [shiftDay(monday, 5), shiftDay(monday, 6)];
  if (/\bthis week\b/.test(q)) return [day, shiftDay(monday, 6)];
  if (/\byesterday\b/.test(q)) return [shiftDay(day, -1), shiftDay(day, -1)];
  const weekday = weekdayNames.findIndex(name => q.includes(name));
  if (weekday >= 0) {
    const date = shiftDay(day, (weekday - new Date(day + 'T12:00Z').getUTCDay() + 7) % 7);
    return [date, date];
  }
  return null;
}

function clockFromText(value) {
  const clock = String(value || '').match(/\b(\d{1,2})(?::(\d\d))?\s*([ap])\.?m\.?\b/i);
  if(!clock)return String(value || '').match(/\b(?:[01]\d|2[0-3]):[0-5]\d\b/)?.[0] || '';
  if (!clock || +clock[1] < 1 || +clock[1] > 12 || +(clock[2] || 0) > 59) return '';
  return String(+clock[1] % 12 + (clock[3].toLowerCase() === 'p' ? 12 : 0)).padStart(2, '0') + ':' + (clock[2] || '00');
}

export function invitationFrom(item) {
  if (!item || !['email','message'].includes(item.kind)) return null;
  const text = normalizeMail(item.subject + ' ' + (item.body || ''));
  if (/\b(?:cancell?ed|called off|postponed|recap|thanks for (?:attending|coming)|not an invitation|no event scheduled)\b/.test(text)) return null;
  const stated = item.invitation || {};
  if (!item.invitation && item.action !== 'reply-book' && !/\b(?:you(?:re| are) invited|join us|come along|rsvp|we are gathering|were gathering|please attend|invite you|meet us|invitation to|sign up for|open mic)\b/.test(text)) return null;
  const body = String(item.body || ''),received=item.date || campusDay();
  const dateText=normalizeMail((item.subject || '')+' '+body);
  const dated=writtenDates(dateText,received).length<=1?invitationWindow(dateText,received):null;
  const date=stated.date || (dated && dated[0]===dated[1]?dated[0]:'');
  const range = body.match(/\b(\d{1,2}(?::\d{2})?\s*(?:[ap]\.?m\.?)?)\s*(?:to|until|[-–])\s*(\d{1,2}(?::\d{2})?\s*[ap]\.?m\.?)\b/i);
  const startTime = stated.startTime || item.startTime || (range ? clockFromText(range[1].match(/[ap]/i) ? range[1] : range[1] + range[2].match(/[ap]\.?m\.?/i)[0]) : clockFromText(body));
  const military=body.match(/\b((?:[01]\d|2[0-3]):[0-5]\d)\s*(?:to|until|[-–])\s*((?:[01]\d|2[0-3]):[0-5]\d)\b/i);
  const endTime = stated.endTime || item.endTime || (range ? clockFromText(range[2]) : military?.[2] || '');
  const venue=body.match(/\b(?:at|in)\s+([A-Z][^.!?;\n]{1,75}?)(?=[.!?;\n]|\s+(?:from|on|at)\s+\d|$)/)?.[1]?.trim();
  const event = {id:'daily-' + item.id, title:stated.title || item.subject, date, startTime, endTime, location:stated.location || item.location || venue || '', kind:'personal', sample:false};
  return {item, event, text, terms:[...new Set([...familyNames(text),...mailWords(text)])]};
}

function officialEventLinks() {
  return [{label:'Grinnell events calendar', url:officialLinks.events}, {label:'Student organizations', url:'https://www.grinnell.edu/life/organizations'}];
}
const importAction = {id:'inbox:add',type:'inbox-add',label:'Add an email to Persona',data:{}};
const inboxBase = (title, sections, search, extras = {}) => ({localOnly:true, badge:'Persona inbox', title, sections, inboxSearch:search, links:[], placeIds:[], agentActions:[], ...extras});
const sourceAction = item => ({id:'inbox:read-' + item.id,type:'inbox-read',label:'Read email from ' + item.sender,data:{itemId:item.id}});
const calendarAction = invite => ({id:'inbox:calendar-' + invite.item.id,type:'inbox-save',label:'Block time for ' + invite.event.title,data:{itemId:invite.item.id}});

function eventClock(time) {
  if (!time) return '';
  const [hour, minute] = time.split(':').map(Number);
  return (hour % 12 || 12) + (minute ? ':' + String(minute).padStart(2, '0') : '') + (hour >= 12 ? ' pm' : ' am');
}
function invitationWhen(event) {
  return [event.date ? dayLabel(event.date) : 'Date to confirm', event.startTime && (eventClock(event.startTime) + (event.endTime ? ' – ' + eventClock(event.endTime) : '') + ' Grinnell time')].filter(Boolean).join(' · ');
}
function calendarStatus(event, calendar) {
  if (!validEvent(event)) return 'Ask the sender for a date and start and end times before booking.';
  if (calendar.some(other => other.id === event.id)) return 'Already in your Persona calendar.';
  const conflict = [...calendar, ...sampleClasses(event.date)].find(other => overlap(other, event));
  return conflict ? 'Overlaps ' + conflict.title + ' (' + eventClock(conflict.startTime) + ' – ' + eventClock(conflict.endTime) + ').' : 'No overlap in your Persona calendar.';
}

export function invitationReply(invite){
  if(invite.item.reply)return invite.item.reply;
  const {event}=invite,missing=[];
  if(!event.date)missing.push('the date');
  if(!event.startTime||!event.endTime)missing.push('the start and end times');
  if(!event.location)missing.push('the meeting place');
  return 'Thanks for inviting me to '+event.title+'! '+(missing.length?'Could you confirm '+missing.join(' and ')+'?':'Is there anything I should bring or do to sign up beforehand?');
}

function rankByInterest(invites, preferences) {
  const shares = (invite, term) => invite.terms.includes(term);
  return invites.filter(invite => !preferences.avoid.some(term => shares(invite, term))).map(invite => ({
    ...invite, matched: preferences.want.filter(term => shares(invite, term))
  })).filter(invite => !preferences.want.length || invite.matched.length)
    .sort((a,b) => b.matched.length - a.matched.length || (a.event.date || '9999').localeCompare(b.event.date || '9999') || a.event.startTime.localeCompare(b.event.startTime));
}

function restateInterests(q, input, previous, follow) {
  const freeText = follow && previous.awaitingInterest && q.split(' ').length <= 8 && !eventFollow.test(q) && !mailCue.test(q);
  const current = interestsIn(q, freeText);
  const filters=input.filters;
  if(Array.isArray(filters?.interests)){
    const mentioned=specificTerms(filters.interests.join(' ')).filter(term=>current.want.includes(term) || mailWords(q).includes(term));
    if(mentioned.length)current.want=mentioned;
  }
  if(Array.isArray(filters?.exclude))current.avoid=uniqueInterest([...current.avoid,...specificTerms(filters.exclude.join(' '))]);
  if (/\b(?:all interests|all invites|any interest|show everything|anything at all)\b/.test(q)) return {want:[],avoid:[],source:''};
  const last = (input.turns || []).filter(t => t.role === 'user' && priorPreference.test(normalizeMail(t.content))).slice(-1)[0];
  const profile = input.journey?.profile;
  const savedText = profile?.interests?.trim() || profile?.major?.trim() || profile?.goals?.trim() || '';
  let preferences = {want:[], avoid:[], source:''};
  if (follow && (previous.preferences.source!=='your Journey profile' || savedText)) preferences = previous.preferences;
  else if ((fitCue.test(q) || filters?.matchProfile) && last) preferences = {...interestsIn(last.content), source:'what you mentioned in chat'};
  else if ((fitCue.test(q) || filters?.matchProfile) && savedText) preferences = {...interestsIn(savedText, true), source:'your Journey profile'};
  if (current.want.length) return {want:current.want,avoid:uniqueInterest([...(preferences?.avoid || []).filter(t=>!current.want.includes(t)), ...current.avoid]),source:'your request'};
  const avoid = uniqueInterest([...(preferences?.avoid || []), ...current.avoid]);
  return {want:(preferences?.want || []).filter(t=>!avoid.includes(t)),avoid,source:preferences?.source || ''};
}

function wantsInboxSearch(q) {
  const delivered=/\b(?:cross(?:ed)? my desk|(?:land(?:ed)?|come|came|sent|send|drop(?:ped)?) (?:in my lap|my way|by email)|reach(?:ed)? out to me)\b/.test(q);
  if(delivered && (eventCue.test(q)||fitCue.test(q)||/\b(?:plans?|gig|gigs|worthwhile|worth my while|things to do)\b/.test(q)))return true;
  if(/\binvitations? from\b|\b(?:get|got|receive|received) (?:any |an? )?(?:invites?|invitations?)\b/.test(q))return true;
  return (mailCue.test(q) && (eventCue.test(q) || fitCue.test(q) || /\b(?:anything fun|stuff to do|somewhere to go|things to do)\b/.test(q))) ||
    /\b(?:my invites?|invited me|did anyone invite|was i invited)\b/.test(q) ||
    /\binvitations?\b/.test(q) && fitCue.test(q);
}

function inboxFollowup(q, previous) {
  if (!previous || topicSwitch.test(q)) return false;
  if(/^(?:show|open|read) (?:me )?(?:the )?(?:first|second|third|last) (?:invitation|one)\b|^show (?:me )?all (?:invites|invitations)\b/.test(q))return true;
  if(/\b(?:my calendar|my schedule)\b/.test(q) && !/\b(?:it|that|one|ones|book|save|clash|conflict|fit|invites?|events?)\b/.test(q))return false;
  if(/\b(?:scholarships?|dean|transcript|tuition|cafeteria|dining|lunch|dinner|wifi|library hours|courses?|heater|my tasks)\b/.test(q) && !eventCue.test(q) && !/\b(?:this|that|one)\b/.test(q))return false;
  if(/^(?:where|how|who|what)\b/.test(q) && !/\b(?:it|that|this|they|these|one|reply|say|time|about|more|conflicts?)\b/.test(q) && !/^(?:when|why|where|details?)\??$/.test(q))return false;
  if(/^(?:can|could|would|will) you (?:book|block|save|add|put|read|show|draft|schedule)\b/.test(q))return /\b(?:it|that|this|one|first|second|third|last|reply|invitation)\b/.test(q);
  return eventFollow.test(q) || /\b(?:clash|conflict|fit my schedule|second one|first one|add it to my calendar|what should i say|what should i reply)\b/.test(q) ||
    (q.split(' ').length <= 10 && (familyNames(q).length > 0 || previous.awaitingInterest) && !/^(?:how|where|who|whats?|tell me|take me|can|could|do|is|find|help)\b/.test(q));
}

function referencedInvite(q, ordered) {
  const ordinal = q.match(/\b(first|1st|second|2nd|third|3rd|last)\b/)?.[1];
  if (ordinal) return ordered[{first:0,'1st':0,second:1,'2nd':1,third:2,'3rd':2,last:ordered.length-1}[ordinal]];
  const named = ordered.filter(i => mailWords(i.event.title).some(word => word.length > 3 && mailWords(q).includes(word)));
  return named.length === 1 ? named[0] : ordered.length === 1 ? ordered[0] : null;
}

function describeInvite(invite, preferences, calendar, checkTime) {
  const {item, event, matched} = invite;
  const facts = [['From',item.sender],['When',invitationWhen(event)]];
  if (event.location) facts.push(['Where',event.location]);
  if (matched?.length) facts.push(['Why it fits',matched.slice(0,3).join(', ') + ' · ' + preferences.source]);
  if (checkTime) facts.push(['Your calendar',calendarStatus(event, calendar)]);
  return {heading:event.title, body:item.body?.split(/(?<=[.!?])\s/)[0]?.slice(0,240), facts};
}

function earlierInvitation(question,input){
  const q=normalizeMail(question);
  if(!/\b(?:earlier|again|back to|from before|previously|we discussed|you (?:found|showed|suggested|mentioned))\b/.test(q) || !/\b(?:invite|invitation|email|message|event|jam|workshop)\b/.test(q))return null;
  const past=(input.turns||[]).filter(t=>t.role==='assistant' && t.answer?.inboxSearch?.ids?.length).reverse();
  if(!past.length)return null;
  const current=new Map(input.items.map(item=>[item.id,item]));
  const terms=mailWords(q).filter(w=>!['earlier','again','back','previously','discussed','mentioned','found','showed','before','first','second','last'].includes(w));
  const ids=[...new Set(past.flatMap(t=>t.answer.inboxSearch.ids))];
  const scored=ids.map(id=>{
    const item=current.get(id);
    const words=new Set(mailWords([item?.subject,item?.invitation?.title,item?.sender].filter(Boolean).join(' ')));
    return {id,score:terms.filter(w=>words.has(w)).length};
  });
  const best=Math.max(0,...scored.map(i=>i.score));
  const matches=best?scored.filter(i=>i.score===best).map(i=>i.id):past[0].answer.inboxSearch.ids;
  if(!best && (!/\b(?:that|those|the first|the second|the third|last)\b/.test(q) ||
    terms.some(term=>!['book','save','block','put','calendar','read','draft','reply','discussed','about','invitation','invitations','third','second','last','time'].includes(term))))return null;
  const old=past.find(t=>t.answer.inboxSearch.ids.includes(matches[0])).answer.inboxSearch;
  const search={...old,ids:matches.slice(0,3)};
  if(matches.length>1 && !/\b(?:first|second|third|last)\b/.test(q)){
    return inboxBase('Which earlier invitation?', [{body:'I found more than one in our conversation. Pick the one you meant.'}],search,{
      followups:search.ids.map((id,i)=>'Show the '+['first','second','third'][i]+' invitation'),
      agentActions:search.ids.map(id=>current.get(id)).filter(Boolean).map(sourceAction)});
  }
  const ordinal=q.match(/\b(first|second|third|last)\b/)?.[1]||'first';
  const draft=/\b(?:draft|reply)\b/.test(q);
  let verb=draft?'Draft a reply to':'Show';
  const command=q.match(/^(?:(?:please|can you|could you|would you)\s+)*(?:book|block|add|save|schedule)\s+(.+)/);
  if(command){
    // Carry a booking across topics only for a plain reference to an earlier
    // invite. Extra conditions or changed dates go through review.
    const allowed=new Set('a an the first second third last it that this one my to calendar time on from earlier previously again email invite invitation event you found showed mentioned me we discussed please'.split(' '));
    for(const id of search.ids){
      const item=current.get(id);
      for(const word of normalizeMail([item?.subject,item?.sender,item?.invitation?.title].join(' ')).match(/[a-z0-9]+/g)||[])allowed.add(word);
    }
    if((command[1].match(/[a-z0-9]+/g)||[]).every(word=>allowed.has(word)))verb='Book';
  }
  // Resolve the selected ID against the live workspace and run the normal conflict checks.
  return inboxEventAnswer(verb+' the '+ordinal+' invitation',{...input,turns:[],previous:{inboxSearch:search}},true);
}

export function inboxEventAnswer(question, input, force = false) {
  const q = normalizeMail(question), previous = input.previous?.inboxSearch;
  if (topicSwitch.test(q) || /^(?:show |list |check )?(?:my |all )?unread (?:emails?|messages?)\??$/.test(q)) return null;
  const recalled=earlierInvitation(question,input);
  if(recalled)return recalled;
  const newSearch=/^(?:please )?(?:show|list) (?:me )?all (?:my )?(?:invites|invitations)\b/.test(q);
  const follow = !newSearch && inboxFollowup(q, previous);
  if (!wantsInboxSearch(q) && !follow && !force && !newSearch) return null;
  const day = input.day || campusDay(), calendar = input.calendar || [], items = input.items || [];
  const invites = items.filter(item=>!item.date || item.date<=day).map(invitationFrom).filter(Boolean);
  const booking=/^(?:(?:please|can you|could you|would you|yes)[, ]+)*(?:book|block|save|add|put|schedule)\b/.test(q);
  if(follow && booking && !wantsInboxSearch(q)){
    const refers=/\b(?:it|that|this|first|second|third|last|1st|2nd|3rd)\b/.test(q) ||
      invites.some(invite=>previous.ids.includes(invite.item.id) && q.includes(normalizeMail(invite.event.title)));
    if(!refers || /\b(?:instead at|between|from \d|at \d|tomorrow at|for \d+ minutes)\b/.test(q))return null;
  }
  const preferences = restateInterests(q, input, previous, follow);
  const selection = follow && !/\b(?:ones|only|which (?:invites|events))\b/.test(q) && (/\b(?:first|second|third|last|1st|2nd|3rd|that one|this one|why that|why this|does it|is it|where is it|what time|tell me more|more details|draft|reply|should i say|book|block|save it|put it|add it|read it|will it|clash|conflict)\b/.test(q) || /^(?:when|where|why|details)\??$/.test(q));
  if (selection && previous.ids.length) {
    const ordered = previous.ids.map(id => invites.find(i => i.item.id === id)).filter(Boolean);
    const chosen = referencedInvite(q, ordered);
    if (!chosen) return inboxBase('Which invitation?', [{body:ordered.length?'Pick the message you mean.':'Those invitations are no longer in this inbox.'}], previous, {followups:ordered.map((_,i)=>'Show the ' + ['first','second','third'][i] + ' invitation'),agentActions:ordered.map(i=>sourceAction(i.item))});
    const selected = {...previous,ids:[chosen.item.id],awaitingInterest:false};
    const match = {...chosen,matched:preferences.want.filter(t=>chosen.terms.includes(t))};
    const sections = [describeInvite(match,preferences,calendar,true)];
    const drafting = /\b(reply|draft|say|respond)\b/.test(q);
    if (drafting) sections.push({heading:'Suggested reply',body:invitationReply(chosen)});
    const canBook = validEvent(chosen.event) && chosen.event.date >= day;
    return inboxBase(chosen.event.title, sections, selected, {
      placeIds:chosen.event.location?findCampusPlaces(chosen.event.location).slice(0,1).map(p=>p.id):[],
      agentActions:[...(drafting && chosen.item.status==='pending'?[{id:'daily:'+chosen.item.id,type:'daily',label:'Edit reply in Daily Do’s',data:{itemId:chosen.item.id}}]:[]),sourceAction(chosen.item), ...(canBook ? [calendarAction(chosen)] : [])],
      requestedBooking:!!(canBook && booking && !/\b(?:not|dont|maybe|if)\b/.test(q) && !/overlaps /i.test(calendarStatus(chosen.event,calendar)))
    });
  }
  const window = invitationWindow(q, day) || invitationWindow(input.filters?.period||'',day) || (follow ? previous.window : null);
  const unread = input.filters?.unread===true || /\b(?:unread|unseen)\b/.test(q) || !!(follow && previous.unread && !/\b(?:all|read too)\b/.test(q));
  const evening = /\b(?:tonight|evening)\b/.test(q) || !!(follow && previous.evening && !invitationWindow(q,day));
  const cutoff = q.match(/\bafter\s+(\d{1,2}(?::\d\d)?\s*[ap]\.?m\.?)\b/i);
  const after = cutoff ? clockFromText(cutoff[1]) : follow ? previous.after : '';
  const onlyAvailable=/\b(?:i can (?:attend|make)|i(?:m| am) free|fit (?:in )?my (?:schedule|calendar)|without (?:a )?(?:clash|conflict)|dont (?:clash|conflict)|after class)\b/.test(q) || !!(follow && previous.onlyAvailable && !/show all/.test(q));
  const fitSchedule = onlyAvailable || /\b(?:clash|conflict|my schedule)\b/.test(q);
  const filtered = invites.filter(({event,item}) => (!unread || (!item.read && item.status !== 'done')) &&
    (window ? event.date && event.date >= window[0] && event.date <= window[1] : !event.date || event.date >= day) &&
    (!evening || event.startTime >= '17:00') && (!after || event.startTime > after) &&
    (!onlyAvailable || validEvent(event) && !calendarStatus(event,calendar).startsWith('Overlaps')) &&
    (!/\bafter class\b/.test(q) || sampleClasses(event.date).filter(c=>c.date===event.date).every(c=>c.endTime<=event.startTime)));
  const distinct=new Set();
  const ranked = rankByInterest(filtered, preferences).filter(({item,event})=>{
    const key=[item.sender,event.title,event.date,event.startTime].join('|');
    if(distinct.has(key))return false;
    distinct.add(key);return true;
  });
  const awaitingInterest = !preferences.want.length && (fitCue.test(q) || input.filters?.matchProfile || follow && previous.awaitingInterest);
  if(awaitingInterest)ranked.sort((a,b)=>Number(!!familyNames(b.text).length)-Number(!!familyNames(a.text).length));
  const offset=follow && /\b(?:more invitations|next (?:three|invites|invitations))\b/.test(q)?(previous.offset||0)+3:0;
  const shown = ranked.slice(offset,offset+3);
  const search = {query:question,ids:shown.map(i=>i.item.id),preferences,window,unread,evening,after,onlyAvailable,awaitingInterest,offset};
  if (!shown.length) {
    const target = preferences.want.slice(0,3).join(' or '), dates = window ? ' for '+dayLabel(window[0])+(window[1] !== window[0]?' through '+dayLabel(window[1]):'') : '';
    return inboxBase('No matching invitation', [
      {body:'I checked the emails and messages in Daily Do’s. I couldn’t find '+(unread?'an unread':'an upcoming')+' invitation'+(target?' about '+target:'')+dates+' that fits those filters.'},
      {heading:'An idea',body:target?'Try the student organization directory for '+target+' and ask the organizer about the next open meeting.':'Try the college events calendar, or paste an invitation here so I can check it with you.'}
    ], search, {links:officialEventLinks(),agentActions:[importAction],followups:invites.length && !newSearch?['Show all invites']:[]});
  }
  const externalMailbox=q.match(/\b(gmail|outlook)\b/)?.[1];
  const scope=externalMailbox?'I searched the messages saved in Daily Do’s. To include more from '+(externalMailbox==='gmail'?'Gmail':'Outlook')+', paste an email into Persona. ':'';
  const intro = scope+(awaitingInterest ? 'These invitations are in Daily Do’s. Which interest should I narrow them to?' : preferences.want.length ? 'These are the closest matches in your Persona inbox.' : 'Here’s what the invitations in Daily Do’s say.');
  const actions = shown.map(invite=>sourceAction(invite.item));
  if (shown.length === 1 && validEvent(shown[0].event) && shown[0].event.date >= day) actions.push(calendarAction(shown[0]));
  if(externalMailbox)actions.push(importAction);
  const choices = uniqueInterest(ranked.flatMap(i=>familyNames(i.text).slice(0,1))).slice(0,4);
  const followups=awaitingInterest ? choices.map(t=>'I’m into '+t) : [shown.length>1?'Does the first one fit my calendar?':'Does it fit my calendar?',shown.length>1?'Draft a reply to the first one':'Draft a reply'];
  if(offset+shown.length<ranked.length)followups.push('Show me more invitations');
  return inboxBase(shown.length === 1 ? 'One invitation to look at' : 'Invitations worth a look', [
    {body:intro}, ...shown.map(invite=>describeInvite(invite,preferences,calendar,fitSchedule))
  ],search,{placeIds:shown.length===1&&shown[0].event.location?findCampusPlaces(shown[0].event.location).slice(0,1).map(p=>p.id):[],agentActions:actions,followups});
}
