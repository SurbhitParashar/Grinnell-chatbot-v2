import { campuses, answerFor, events } from './data.js';
import { createCampusMap } from './campus-map.js';
import { placeForQuestion } from './map-data.js';
import { allTopics } from './knowledge.js';
import { askGrinnell, assistantHealth, connectionSettings, configureConnection } from './api-client.js';
import { grinnellTopics } from './grinnell-questions.js';

const $ = (s) => document.querySelector(s);
const icons = {
  sparkles: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/>',
  calendar: '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M8 3v4m8-4v4M4 11h16m-11 4h2m3 0h2"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1-1.5 3m0 3h.01"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
  coffee: '<path d="M4 8h13v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8Zm13 1h2a3 3 0 0 1 0 6h-2M7 3v2m4-2v2m4-2v2"/>',
  message: '<path d="M21 11a9 9 0 0 1-13 8L3 21l1.5-5A9 9 0 1 1 21 11Z"/>',
  mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/>',
  arrow: '<path d="M12 20V4m-6 6 6-6 6 6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  student: '<path d="m2 8 10-5 10 5-10 5L2 8Zm4 3v6c4 3 8 3 12 0v-6m4-3v8"/>',
  people: '<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m1-17a3 3 0 0 1 0 6m2 5a5 5 0 0 1 3 5"/>',
};
const icon = (name) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.sparkles}</svg>`;
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
const escape = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let saved;
try { saved = JSON.parse(localStorage.getItem('persona-profile')); } catch { /* Storage may be unavailable. */ }
let role = ['Student', 'Guest / Parent'].includes(saved?.role) ? saved.role : '';
let campus = typeof saved?.campus === 'string' ? saved.campus : '';
let busy = false;
let pendingQuestion = '';
let generation = 0;
let recognition;
let listening = false;
let nativeVoiceSession = 0;
let nativeVoiceActive = false;
let voiceDraft = '';
let voiceHasResult = false;
let voiceHadError = false;
function postVoice(action) { window.ReactNativeWebView?.postMessage(JSON.stringify({ channel: 'persona-voice', action, sessionId: nativeVoiceSession })); }
function cancelVoiceInput() {
  recognition?.abort();
  if (window.PERSONA_NATIVE) postVoice('cancel');
  nativeVoiceSession++; nativeVoiceActive = false; listening = false;
  $('#message-input').readOnly = false;
  $('#voice-button').classList.remove('listening');
  $('#voice-button').setAttribute('aria-label', 'Start voice input');
  $('#voice-button').setAttribute('aria-pressed', 'false');
  $('#voice-button span:last-child').textContent = 'Voice';
  $('#voice-status').hidden = true;
}
window.addEventListener('persona-voice', event => {
  const detail = event.detail;
  if (!detail || detail.sessionId !== nativeVoiceSession) return;
  if (detail.type === 'result' && typeof detail.transcript === 'string') {
    voiceHasResult = true;
    $('#message-input').value = [voiceDraft, detail.transcript].filter(Boolean).join(' ').slice(0, 1000);
    $('#message-input').dispatchEvent(new Event('input'));
  }
  if (detail.type === 'error') {
    voiceHadError = true; $('#voice-status').hidden = false;
    $('#voice-status-text').textContent = detail.message || 'Voice stopped. Please try again.';
    $('#voice-settings').hidden = !detail.settings;
  }
  if (detail.type === 'state') {
    const active = detail.state !== 'idle';
    nativeVoiceActive = active; listening = active;
    $('#message-input').readOnly = active;
    $('#voice-button').classList.toggle('listening', active);
    $('#voice-button').setAttribute('aria-label', active ? 'Stop voice input' : 'Start voice input');
    $('#voice-button').setAttribute('aria-pressed', String(active));
    $('#voice-button span:last-child').textContent = active ? 'Stop' : 'Voice';
    $('#voice-status').hidden = false;
    if (active) {
      $('#voice-status-text').textContent = detail.state === 'requesting' ? 'Getting the microphone ready…' : detail.state === 'stopping' ? 'Finishing your question…' : 'Listening… Tap the mic to stop. Your phone’s speech service may use the internet.';
    } else if (!voiceHadError) {
      $('#voice-status-text').textContent = voiceHasResult ? 'Review your words, then tap Send.' : 'No words caught. Tap the mic to try again.';
    }
  }
});
const registrations = new Set();
let activeView = 'chat';
let answerContext = {};
let chatHistory = [];
let pendingRequest;
const isGrinnell = () => /\bgrin+ell\b/i.test(campus);
const grinnellOption = '<button class="campus-option grinnell-option" data-campus="Grinnell College"><span>✦</span><span><strong>Grinnell College</strong><small>Official website sources</small></span><span>↗</span></button>';
const campusMap = createCampusMap($('#campus-map'), question => { showChat(); send(question); });

function showChat() {
  activeView = 'chat';
  $('#campus-map').hidden = true;
  $('#welcome').hidden = $('#conversation').children.length > 0;
  $('#conversation').hidden = !$('#welcome').hidden;
  $('.composer-area').hidden = false;
  $('#chat-tab').classList.add('selected'); $('#chat-tab').setAttribute('aria-pressed', 'true');
  $('#map-tab').classList.remove('selected'); $('#map-tab').setAttribute('aria-pressed', 'false');
}
function showMap(placeId) {
  activeView = 'map'; cancelVoiceInput();
  $('#welcome').hidden = true; $('#conversation').hidden = true;
  $('.composer-area').hidden = true; $('#campus-map').hidden = false;
  $('#chat-tab').classList.remove('selected'); $('#chat-tab').setAttribute('aria-pressed', 'false');
  $('#map-tab').classList.add('selected'); $('#map-tab').setAttribute('aria-pressed', 'true');
  if (isGrinnell()) {
    $('#campus-map').innerHTML = `<div class="official-map"><span class="event-category">GRINNELL COLLEGE</span><h2>Find your way around.</h2><p>Use Grinnell’s official visitor resources for campus maps and directions.</p><a class="official-link" href="https://www.grinnell.edu/visitor-guide" target="_blank" rel="noopener noreferrer">Open Grinnell visitor guide ↗</a><button class="primary-button" data-query="Find the official Grinnell campus map and directions">Ask Persona for the campus map</button><button class="text-button" id="map-back">← Back to chat</button></div>`;
  } else campusMap.show(campus, placeId);
  closeMenu(); $('#scroll-area').scrollTop = 0;
}

function toast(message) { $('#toast').textContent = message; $('#toast').hidden = false; clearTimeout(toast.timer); toast.timer = setTimeout(() => $('#toast').hidden = true, 4500); }
function closeMenu() { $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('visible'); $('#menu-button').setAttribute('aria-expanded', 'false'); }
function saveProfile() { try { localStorage.setItem('persona-profile', JSON.stringify({ role, campus })); } catch { /* Continue without persistence. */ } }
function syncProfile() {
  $('#campus-label').textContent = campus || 'Choose your campus';
  $('#profile-name').textContent = role || 'Your campus journey';
  $('#profile-detail').textContent = campus || 'Let’s get you started';
  $('.live-label').textContent = isGrinnell() ? 'Grinnell sources' : 'Here to help';
  $('.count').hidden = isGrinnell();
  $('#context-line').innerHTML = campus ? `<span class="green-dot"></span> ${escape(campus)} <span class="context-separator">/</span> ${escape(role)}` : '<span class="green-dot"></span> Your campus guide, whenever you need it.';
}
function renderSetup(step = role ? 2 : 1) {
  $('#setup-card').hidden = false;
  $('#step-label').textContent = step === 1 ? '01 / 02' : '02 / 02';
  $('#setup-title').textContent = step === 1 ? 'How are you joining us?' : 'Which campus brings you here?';
  $('#setup-description').textContent = step === 1 ? 'First, tell me who’s here.' : 'Choose Grinnell for website-backed answers, or explore a demo campus.';
  $('#setup-content').innerHTML = step === 1 ? `<div class="role-grid"><button class="role-option" data-role="Student"><span class="role-icon">${icon('student')}</span><span><strong>I’m a student</strong></span><span class="option-arrow">↗</span></button><button class="role-option" data-role="Guest / Parent"><span class="role-icon">${icon('people')}</span><span><strong>I’m a guest or parent</strong></span><span class="option-arrow">↗</span></button></div>` : `<div class="campus-options">${grinnellOption}${campuses.map((c, i) => `<button class="campus-option" data-campus="${escape(c)}">${icon('pin')}<span><strong>${i ? 'City Campus' : 'Main Campus'}</strong><small>Northbridge University · demo</small></span><span>↗</span></button>`).join('')}</div><form id="custom-campus-form" class="custom-campus-form"><input aria-label="College or campus name" id="custom-campus" maxlength="80" placeholder="Or enter any college / campus name" required /><button type="submit" aria-label="Use this college">${icon('arrow')}</button></form><div class="setup-bottom"><button class="text-button" id="back-role">← Change visitor type</button></div>`;
}
function chooseCampus(value) {
  if (value.trim() !== campus && $('#conversation').children.length) resetChat();
  answerContext = {};
  campus = value.trim(); if (!campus) return;
  if (!role) role = 'Student';
  saveProfile(); syncProfile(); $('#setup-card').hidden = true;
  $('#modal').close();
  if (activeView === 'map') showMap();
  toast(`You’re all set. Explore ${campus}.`);
  if (pendingQuestion) { const query = pendingQuestion; pendingQuestion = ''; send(query); }
  $('#message-input').focus();
}
function openCampusModal() {
  cancelVoiceInput();
  $('#modal-content').innerHTML = `<div class="modal-symbol">${icon('pin')}</div><h2>Your campus, your choice.</h2><p>Grinnell uses official website sources. Other colleges use fictional demo information.</p><div class="campus-options">${grinnellOption}${campuses.map(c => `<button class="campus-option" data-campus="${escape(c)}">${icon('pin')}<strong>${escape(c)}</strong><span>↗</span></button>`).join('')}</div><form id="modal-campus-form" class="custom-campus-form"><input id="modal-campus-input" aria-label="Custom college name" maxlength="80" required placeholder="Enter your college or campus" /><button type="submit" aria-label="Use this college">${icon('arrow')}</button></form>`;
  $('#modal').showModal();
}
function addMessage(query) {
  const node = document.createElement('div'); node.className = 'user-message'; node.textContent = query; $('#conversation').append(node);
}
function scrollDown() { if (activeView === 'chat') $('#scroll-area').scrollTo({ top: $('#scroll-area').scrollHeight, behavior: 'smooth' }); }
function eventCard(e) {
  const place = campus === campuses[1] ? e.cityPlace : e.place;
  return `<article class="event-card"><div class="event-art ${e.id}"><span>${e.emoji}</span><small>CAMPUS SOCIAL CLUB</small></div><div class="event-content"><span class="event-category">${e.category}</span><h3>${e.title}</h3><p>${e.description}</p><div class="event-meta">${icon('calendar')} ${e.time}</div><button class="event-meta event-map-link" data-open-map="${e.id}" aria-label="Show ${escape(place)} on campus map">${icon('pin')} ${escape(place)} ↗</button><div class="event-bottom"><span>${e.price}</span><a href="#register-${e.id}" data-register="${e.id}">${registrations.has(e.id) ? 'View registration' : 'Register'} ↗</a></div></div></article>`;
}
async function send(query) {
  query = query.trim(); if (!query || busy) return;
  showChat();
  if (!isGrinnell() && /\bmap\b/.test(query.toLowerCase())) { showMap(placeForQuestion(query)); return; }
  if (!role || !campus) {
    pendingQuestion = query;
    $('#welcome').hidden = false; $('#conversation').hidden = true; renderSetup();
    $('#setup-card').scrollIntoView({ behavior: 'smooth', block: 'center' });
    toast('Choose your visitor type and campus to start.'); return;
  }
  if (listening) cancelVoiceInput();
  busy = true; const currentGeneration = generation;
  $('#send-button').disabled = true; $('#message-input').value = ''; $('#message-input').style.height = '';
  $('#welcome').hidden = true; $('#conversation').hidden = false; closeMenu();
  addMessage(query);
  const response = document.createElement('div'); response.className = 'assistant-message';
  response.innerHTML = `<div class="assistant-avatar">✦</div><div class="answer-body"><div class="assistant-label">persona</div><div class="thinking"><span></span><span></span><span></span><small>One sec, checking the campus…</small></div></div>`;
  $('#conversation').append(response); scrollDown();
  if (isGrinnell()) {
    const request = new AbortController(); pendingRequest = request;
    const timeout = setTimeout(() => request.abort(), 155000);
    try {
      const result = await askGrinnell(query, chatHistory.slice(-8), role, {
        signal: request.signal,
        onStatus: message => { if (currentGeneration === generation) response.querySelector('.thinking small').textContent = message; },
      });
      if (currentGeneration !== generation) return;
      renderGrinnellAnswer(response, result);
      chatHistory.push({role:'user',content:query},{role:'assistant',content:result.sections.map(s=>[s.heading,s.body,...(s.facts||[]).map(f=>`${f.label}: ${f.value}`),s.table?[s.table.caption,s.table.columns.join(' | '),...s.table.rows.map(r=>r.join(' | '))].join('\n'):'',...(s.sourceUrls||[])].join('\n')).join('\n\n').slice(0,7000)});
      chatHistory = chatHistory.slice(-8);
    } catch (error) {
      if (currentGeneration !== generation) return;
      const related=(error.sources||[]).filter(s=>{try{const u=new URL(s.url);return u.protocol==='https:'&&(u.hostname==='grinnell.edu'||u.hostname.endsWith('.grinnell.edu'));}catch{return false;}});
      response.querySelector('.answer-body').innerHTML = `<div class="assistant-label">persona · Grinnell</div><h2>Let’s try that again.</h2><p class="answer-text" role="alert">${escape(error.name === 'AbortError' ? 'The request was stopped or took too long. Try again.' : error.message)}</p>${related.length?`<h3>Related pages from the index</h3><p>These are search matches, not a verified answer.</p><div class="inline-sources">${related.map(s=>`<a href="${escape(s.url)}" target="_blank" rel="noopener noreferrer">${escape(s.title)} ↗</a>`).join('')}</div>`:''}<div class="followups"><button data-query="${escape(query)}">Retry question ↗</button><button data-connection>Connection settings</button></div>`;
    } finally {
      clearTimeout(timeout);
      if (currentGeneration === generation) { busy = false; pendingRequest = null; $('#send-button').disabled = false; response.scrollIntoView({block:'start',behavior:'smooth'}); }
    }
    return;
  }
  await new Promise(r => setTimeout(r, 1350));
  if (currentGeneration !== generation) return;
  const result = answerFor(query, campus, role, answerContext);
  answerContext = { topicIds: result.topicIds, repeat: result.repeat };
  response.querySelector('.answer-body').innerHTML = `<div class="assistant-label">persona</div><h2>${escape(result.title)}</h2><p class="answer-text">${escape(result.text)}</p>${result.events ? `<div class="events-list">${result.events.map(eventCard).join('')}</div>` : ''}${result.details ? `<dl class="detail-list">${result.details.map(([k,v]) => `<div><dt>${escape(k)}</dt><dd>${escape(v)}</dd></div>`).join('')}</dl>` : ''}${result.direction ? `<details class="directions"><summary>${icon('map')} Walking directions <span>⌄</span></summary><p>${escape(result.direction)}</p></details>` : ''}<div class="answer-source"><span class="green-dot"></span> ${escape(campus)} · Illustrative demo information</div><div class="followups">${result.followups.map(q => `<button data-query="${escape(q)}">${escape(q)} <span>↗</span></button>`).join('')}</div>`;
  if (result.sections) {
    const body = response.querySelector('.answer-body');
    const source = body.querySelector('.answer-source');
    result.sections.forEach(section => {
      const block = document.createElement('section'); block.className = 'answer-section';
      block.innerHTML = `<h3>${escape(section.title)}</h3><p class="answer-text">${escape(section.text)}</p>${section.events ? `<div class="events-list">${section.events.map(eventCard).join('')}</div>` : ''}${section.details ? `<dl class="detail-list">${section.details.map(([k,v]) => `<div><dt>${escape(k)}</dt><dd>${escape(v)}</dd></div>`).join('')}</dl>` : ''}${section.direction ? `<details class="directions"><summary>${icon('map')} Walking directions <span>⌄</span></summary><p>${escape(section.direction)}</p></details>` : ''}`;
      source.before(block);
    });
  }
  if (result.direction) {
    const mapButton = document.createElement('button'); mapButton.className = 'answer-map-button';
    mapButton.dataset.openMap = result.mapPlace || placeForQuestion(query) || '';
    mapButton.innerHTML = `${icon('map')} View on campus map ↗`;
    response.querySelector('.directions').after(mapButton);
  }
  busy = false; $('#send-button').disabled = false; scrollDown();
}
function grinnellDetails(section) {
  const facts=(section.facts||[]).length?`<dl class="live-facts">${section.facts.map(f=>`<div><dt>${escape(f.label)}</dt><dd>${escape(f.value)}</dd></div>`).join('')}</dl>`:'';
  const t=section.table;
  const table=t?.columns?.length&&t?.rows?.length?`<div class="answer-table-wrap" role="region" aria-label="${escape(t.caption||section.heading||'Details')}" tabindex="0"><table class="answer-table"><caption>${escape(t.caption||section.heading||'Details')}</caption><thead><tr>${t.columns.map(c=>`<th scope="col">${escape(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(row=>`<tr>${row.map(c=>`<td>${escape(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'';
  return facts+table;
}
function renderGrinnellAnswer(response, result) {
  const allowed = new Map();
  for (const source of result.sources || []) {
    try { const url = new URL(source.url); if (url.protocol === 'https:' && (url.hostname === 'grinnell.edu' || url.hostname.endsWith('.grinnell.edu'))) allowed.set(source.url, source); } catch { /* Invalid source omitted. */ }
  }
  const dateLabel = value => { const date = new Date(value); return !Number.isNaN(date.valueOf()) ? date.toLocaleString([], {dateStyle:'medium',timeStyle:'short'}) : ''; };
  response.querySelector('.answer-body').innerHTML = `<div class="assistant-label">persona · Grinnell <span class="answer-confidence">${result.answerStatus === 'answered' ? 'Sources found' : result.answerStatus === 'partial' ? 'Partial answer' : 'Needs more information'}</span></div><h2>${escape(result.title)}</h2>${(result.sections || []).map(section => `<section class="answer-section">${section.heading ? `<h3>${escape(section.heading)}</h3>` : ''}<p class="answer-text live-answer-text">${escape(section.body)}</p>${grinnellDetails(section)}<div class="inline-sources">${(section.sourceUrls || []).filter(u=>allowed.has(u)).map(url=>`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">[${allowed.get(url).id}] ${escape(allowed.get(url).title)} ↗</a>`).join('')}</div></section>`).join('')}${result.warning ? `<p class="source-note">${escape(result.warning)}</p>` : ''}<details class="source-details"><summary>Sources & freshness · ${allowed.size}</summary>${[...allowed.values()].map(s=>`<div class="source-row"><a href="${escape(s.url)}" target="_blank" rel="noopener noreferrer">${s.id}. ${escape(s.title)} ↗</a><span>${s.checkedAt ? `Page checked ${escape(dateLabel(s.checkedAt))}` : 'Found through web search · page fetch not verified'}${s.stale ? ' · Refresh failed; cached copy' : ''}</span></div>`).join('')}<p>${escape(result.freshness || '')}</p><p>Independent guide. Check official pages before acting on deadlines or policies.</p></details><div class="followups">${(result.followups || []).map(q=>`<button data-query="${escape(q)}">${escape(q)} ↗</button>`).join('')}</div>`;
}
function openConnection() {
  const settings = connectionSettings();
  $('#modal-content').innerHTML = `<h2>Connect Persona</h2><p id="connection-health">Checking the assistant…</p><form id="connection-form" class="registration-form"><label>Persona server URL<input id="server-url" value="${escape(settings.base)}" placeholder="${window.PERSONA_NATIVE ? 'https://your-persona-server.com' : 'Leave blank for this website'}" type="url" /></label><label>Assistant access code<input id="server-access" type="password" autocomplete="off" placeholder="${settings.hasAccess ? 'Enter code again to keep it' : 'Only if your server requires it'}" /></label><p>Use your app’s access code here, never an AI provider API key.</p><button class="primary-button" type="submit">Save connection</button></form>`;
  $('#modal').showModal();
  assistantHealth().then(h=>{const el=$('#connection-health');if(el)el.textContent=h.needsConnection?'Enter your hosted Persona server URL.':`${h.configured ? 'Assistant configured' : 'Server needs an API key'} · ${h.index?.pages || 0} pages indexed · ${h.index?.discovered || 0} URLs discovered. ${h.refresh?.enabled ? 'Scheduled refresh is enabled.' : 'Scheduled refresh is off.'}`;}).catch(()=>{const el=$('#connection-health');if(el)el.textContent='Cannot reach the server. Check the URL and connection.';});
}
document.addEventListener('click', event => {
  if (event.target.closest('[data-connection]')) { closeMenu(); openConnection(); }
  const link = event.target.closest('a[href^="https://"]');
  if (link && window.PERSONA_NATIVE && window.ReactNativeWebView) { event.preventDefault(); window.ReactNativeWebView.postMessage(JSON.stringify({channel:'persona-link',url:link.href})); }
});
document.addEventListener('submit', event => {
  if (event.target.id !== 'connection-form') return;
  event.preventDefault();
  try { const access=$('#server-access').value.trim(); if(/^(sk-|AIza|gsk_)/.test(access)) throw new Error('Do not enter API keys here. They belong only on the server.');configureConnection($('#server-url').value.trim(),access);$('#modal').close();toast('Connection saved.'); }
  catch(error){toast(error.message);}
});
function openRegistration(id) {
  const e = events.find(item => item.id === id); if (!e) return;
  if (registrations.has(id)) { showRegistered(e); return; }
  $('#modal-content').innerHTML = `<span class="event-category">SAVE YOUR SPOT · DEMO</span><h2>${e.title}</h2><p>${e.time}<br>${escape(campus === campuses[1] ? e.cityPlace : e.place)}</p><p class="host-line">Hosted by ${e.host} · ${e.seats}</p><form id="registration-form" data-event="${e.id}" class="registration-form"><label>Your name<input required name="name" maxlength="80" autocomplete="name" placeholder="Alex Morgan" /></label><label>Email address<input required name="email" type="email" maxlength="120" autocomplete="email" placeholder="alex@example.com" /></label><button class="primary-button" type="submit">Confirm demo registration ↗</button><small>This is a simulated registration. Nothing is sent or booked; your name and email are not stored.</small></form>`;
  $('#modal').showModal();
}
function showRegistered(e) {
  $('#modal-content').innerHTML = `<div class="success-symbol">✓</div><span class="event-category">YOU’RE ON THE DEMO LIST</span><h2>A plan to look forward to.</h2><p>Your simulated spot for <strong>${e.title}</strong> is confirmed.</p><dl class="detail-list"><div><dt>When</dt><dd>${e.time}</dd></div><div><dt>Campus</dt><dd>${escape(campus)}</dd></div><div><dt>Demo pass</dt><dd>PERSONA-${e.id.toUpperCase()}</dd></div></dl><p class="small-note">No real booking or email has been created. Registration lasts for this session.</p><button class="primary-button" id="done-registration">Back to exploring</button>`;
  if (!$('#modal').open) $('#modal').showModal();
}
document.addEventListener('click', event => {
  if (event.target.closest('#explore-questions')) {
    const questionTopics = isGrinnell() ? grinnellTopics : allTopics;
    const categories = [...new Set(questionTopics.map(t => t.category))];
    $('#modal-content').innerHTML = `<h2>What’s on your mind?</h2><p>Pick a question, or ask it your way.</p><div class="question-categories">${categories.map(category => `<details><summary>${escape(category)}</summary>${questionTopics.filter(t => t.category === category).map(t => `<div class="question-topic">${t.questions.map(q => `<button data-question-choice="${escape(q)}">${escape(q)} <span>↗</span></button>`).join('')}</div>`).join('')}</details>`).join('')}</div>`;
    $('#modal').showModal();
  }
  const questionChoice = event.target.closest('[data-question-choice]');
  if (questionChoice) { $('#modal').close(); send(questionChoice.dataset.questionChoice); }
  if (event.target.closest('.brand')) { event.preventDefault(); resetChat(); }
  const mapButton = event.target.closest('[data-open-map]'); if (mapButton) showMap(mapButton.dataset.openMap);
  if (event.target.closest('#map-back') || event.target.closest('#chat-tab')) showChat();
  const query = event.target.closest('[data-query]'); if (query) send(query.dataset.query);
  const roleButton = event.target.closest('[data-role]'); if (roleButton) { role = roleButton.dataset.role; renderSetup(2); syncProfile(); }
  const campusButton = event.target.closest('[data-campus]'); if (campusButton) chooseCampus(campusButton.dataset.campus);
  const registration = event.target.closest('[data-register]'); if (registration) { event.preventDefault(); openRegistration(registration.dataset.register); }
  if (event.target.closest('#back-role')) renderSetup(1);
  if (event.target.closest('#done-registration')) $('#modal').close();
});
document.addEventListener('submit', event => {
  if (event.target.id === 'custom-campus-form' || event.target.id === 'modal-campus-form') { event.preventDefault(); chooseCampus(event.target.querySelector('input').value); }
  if (event.target.id === 'registration-form') { event.preventDefault(); const e = events.find(item => item.id === event.target.dataset.event); registrations.add(e.id); showRegistered(e); document.querySelectorAll(`[data-register="${e.id}"]`).forEach(a => a.textContent = 'View registration ↗'); }
});
$('#chat-form').addEventListener('submit', event => { event.preventDefault(); send($('#message-input').value); });
$('#message-input').addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); send(event.target.value); } });
$('#message-input').addEventListener('input', event => { event.target.style.height = 'auto'; event.target.style.height = Math.min(event.target.scrollHeight, 130) + 'px'; });
$('#location-button').addEventListener('click', openCampusModal);
$('#modal-close').addEventListener('click', () => $('#modal').close());
$('#modal').addEventListener('click', event => { if (event.target === $('#modal')) { const r = $('#modal').getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) $('#modal').close(); } });
$('#menu-button').addEventListener('click', () => { $('#sidebar').classList.add('open'); $('#scrim').classList.add('visible'); $('#menu-button').setAttribute('aria-expanded', 'true'); });
$('#scrim').addEventListener('click', closeMenu);
function resetChat() { pendingRequest?.abort(); pendingRequest = null; chatHistory = []; generation++; busy = false; pendingQuestion = ''; answerContext = {}; cancelVoiceInput(); $('#send-button').disabled = false; $('#conversation').innerHTML = ''; showChat(); $('#message-input').value = ''; closeMenu(); $('#scroll-area').scrollTop = 0; }
$('#new-chat').addEventListener('click', () => { resetChat(); if (!role || !campus) renderSetup(); });
$('#edit-profile').addEventListener('click', () => { resetChat(); renderSetup(1); });
$('#voice-button').addEventListener('click', () => {
  if (window.PERSONA_NATIVE) {
    if (!window.ReactNativeWebView) { toast('Open the installed Persona app to use native voice input.'); return; }
    if (nativeVoiceActive) { postVoice('stop'); return; }
    nativeVoiceSession++; nativeVoiceActive = true; voiceHasResult = false; voiceHadError = false;
    voiceDraft = $('#message-input').value.trim(); $('#voice-settings').hidden = true;
    $('#message-input').blur(); postVoice('start'); return;
  }
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) { toast('Voice input isn’t supported in this browser. Try Chrome, or type your question below.'); return; }
  if (listening) { recognition.stop(); return; }
  recognition = new SpeechRecognition(); recognition.lang = 'en-IN'; recognition.interimResults = true;
  recognition.onstart = () => { listening = true; $('#voice-button').classList.add('listening'); $('#voice-button').setAttribute('aria-label', 'Stop voice input'); $('#voice-button span:last-child').textContent = 'Listening'; };
  recognition.onresult = event => { $('#message-input').value = Array.from(event.results).map(r => r[0].transcript).join(' ').slice(0, 1000); };
  recognition.onerror = event => toast(event.error === 'not-allowed' ? 'Microphone access wasn’t allowed. Enable it in your browser settings, or type your question.' : 'Couldn’t catch that. Try voice again, or type your question.');
  recognition.onend = () => { listening = false; $('#voice-button').classList.remove('listening'); $('#voice-button').setAttribute('aria-label', 'Start voice input'); $('#voice-button span:last-child').textContent = 'Voice'; $('#message-input').focus(); };
  try { recognition.start(); } catch { toast('Voice input is unavailable right now. Please type your question.'); }
});
$('#voice-settings').addEventListener('click', () => postVoice('settings'));
document.addEventListener('visibilitychange', () => { if (document.hidden && listening) cancelVoiceInput(); });
syncProfile();
if (role && campus) $('#setup-card').hidden = true; else renderSetup();
