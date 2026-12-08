import { mvpTopics } from './mvp-data.js';

// Search concepts and example questions as well as office names. Words only
// vote for topics that contain them; e.g. "theater" never matches "eat".
const campusExpressions = {
  dining:['grab a bite','starving','hungry','a cuppa','caffeine','lunch','dinner','breakfast','plant based','meatless','some grub','eat out','fuel up'],
  courses:['switch sections','change my classes','drop a class','add a class','credit load','class clashes','degree requirements','course overlap','registrar','transcript','enrollment verification','declare a major','declare my major','academic calendar','final exam schedule','grades'],
  library:['quiet corner','cram','hit the books','quiet','somewhere to focus','study','cite a source','find a paper','check out a book','study late','late night study','printing'],
  aid:['broke','make ends meet','cover tuition','afford college','pay for school','money for college','funding','financial help','fees'],
  housing:['leaking','leak','heater','freezing','roomie','housing lottery','locked out of my room','radiator','move out','room swap'],
  technology:['wifi','wi fi','no signal','keeps disconnecting','wont connect','locked out of my account','forgot my login','wireless','internet down'],
  career:['cv','summer gig','work experience','resume feedback','mock interview','looking for work','placement','intern','job','jobs','campus job','work study','part time work'],
  clubs:['meet people','find my people','make friends','get involved','student orgs','join a group','meet folks','club fair'],
  health:['homesick','stressed','overwhelmed','need to talk to someone','feeling anxious','exam stress','counseling','counselling','therapist','mental health','feeling sick','see a doctor','burnt out','burned out'],
  safety:['emergency','feel unsafe','safety escort','walk me home','lost my id'],
  transport:['airport','shuttle','park my car','bus to'],
  sports:['work out','shoot hoops','pick up game','lift weights','rec center'],
  admission:['campus tour','bring my parents','visit campus','open day'],
  access:['step free','extra exam time','exam accommodations','accessible materials'],
  international:['study permit','international adviser','student visa'],
  arts:['watch a play','see a show','gallery','open mic']
};
const trivial = new Set('a an and are as at be by can college could do does for from get grinnell has have help how i in is it me my of on or some the there this to what where which who with would you your im id like need about really want today tomorrow project application program'.split(' '));
export function normalizeCampusText(value) {
  return String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}
const campusTerms = text => normalizeCampusText(text).split(' ').filter(s=>s.length>1 && !trivial.has(s)).map(s=>s.length>4 && s.endsWith('s') && !s.endsWith('ss') ? s.slice(0,-1) : s);
const searchIndex = mvpTopics.map(topic=>{
  const phrases = [...topic.patterns,...(campusExpressions[topic.id] || [])].map(normalizeCampusText);
  const keywords = new Set(phrases.flatMap(campusTerms));
  return {topic,phrases,keywords,examples:new Set(topic.questions.flatMap(campusTerms))};
});
const wordWeight = new Map();
for (const entry of searchIndex) for (const word of entry.keywords) wordWeight.set(word,(wordWeight.get(word)||0)+1);
const typoCache = new Map();
function oneEditApart(a,b) {
  if(Math.abs(a.length-b.length)>1) return false;
  let i=0;
  while(i<a.length && a[i]===b[i])i++;
  if(a.length===b.length) return a.slice(i+1)===b.slice(i+1) ||
    (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
  return a.length>b.length ? a.slice(i+1)===b.slice(i) : a.slice(i)===b.slice(i+1);
}
function campusSpelling(word) {
  if(word.length<5 || wordWeight.has(word))return word;
  if(typoCache.has(word))return typoCache.get(word);
  const alternatives=[...wordWeight.keys()].filter(candidate=>candidate.length>=5 && oneEditApart(candidate,word));
  const result=alternatives.length===1?alternatives[0]:word;
  if(typoCache.size>1000)typoCache.clear();
  typoCache.set(word,result);
  return result;
}
export function campusFollowup(question) {
  const q=normalizeCampusText(question);
  return q.split(' ').length<=14 && /^(?:and\b|what about\b|how about\b|more\b|anything else\b|where exactly\b|which one\b|cheaper\b|closer\b|whats the cost\b|how much\b|what time\b|what are (?:the|their) hours\b|who (?:do i|should i|can i) (?:ask|contact)\b|where do i go\b|can (?:i|you) (?:do|book) (?:it|that)\b)|\b(?:it|there|that one|their|those)\b/.test(q);
}
export function retrieveCampusTopics(question, previous, history=[]) {
  const phrase=' '+normalizeCampusText(question)+' ';
  const terms=[...new Set(campusTerms(question).map(campusSpelling))];
  const scored=searchIndex.map(({topic,phrases,keywords,examples})=>{
    const exact=phrases.reduce((total,p)=>total+(phrase.includes(' '+p+' ')?p.includes(' ')?6:2:0),0);
    const words=terms.reduce((sum,t)=>sum+(keywords.has(t)?3/Math.sqrt(wordWeight.get(t)):examples.has(t)?0.65:0),0);
    return {topic,score:exact+words};
  }).sort((a,b)=>b.score-a.score);
  const best=scored[0]?.score || 0;
  const hits=scored.filter(hit=>hit.score>=Math.max(2.2,best*.48)).slice(0,3).map(hit=>hit.topic);
  if(!campusFollowup(question))return hits;
  const prior=mvpTopics.find(topic=>topic.id===previous?.topic);
  if(prior && !hits.includes(prior))hits.push(prior);
  if(!hits.length){
    const lastUser=history.filter(turn=>turn.role==='user').at(-1);
    if(lastUser && !campusFollowup(lastUser.content))return retrieveCampusTopics(lastUser.content,null).slice(0,1);
  }
  return hits.slice(0,3);
}

export function topicResponse(topics, question) {
  const sections=topics.slice(0,2).map((topic,index)=>{
    const terms=campusTerms(question);
    const facts=topic.details.filter(([key])=>key!=='Availability').map(row=>({
      row, score:terms.filter(t=>campusTerms(row.join(' ')).includes(t)).length
    })).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.row);
    return {heading:index||topics.length>1?topic.title:undefined,body:topic.body,facts};
  });
  return {sample:false,badge:'Campus guide',title:topics[0].title,topic:topics[0].id,map:topics.some(t=>t.map),sections,
    links:topics.slice(0,2).map(topic=>({label:topic.title+' at Grinnell',url:topic.url})),followups:topics[0].questions.filter(q=>normalizeCampusText(q)!==normalizeCampusText(question)).slice(0,2)};
}
