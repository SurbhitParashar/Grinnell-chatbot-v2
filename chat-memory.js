const sessionKey='persona-chat-session';
const messageLimit=600;
const recentCount=10;
const recallNoise=new Set('about again and any are before chat conversation could did discuss earlier first from give had have how last mentioned more please previous remind said say show some something suggest suggested talk talking tell that the their them then there they this those want was were what when where which with would you your'.split(' '));
const memoryConcepts={
 meals:/\b(?:eat|food|meal|dining|lunch|dinner|breakfast|hungry|bite|allerg\w*|vegetarian|vegan|halal|kosher|gluten|dairy)\b/,
 cost:/\b(?:budget|afford\w*|pay|cost|price|cheap\w*|dollars|spend\w*|spending)\b|\$\d/,
 access:/\b(?:accessib\w*|wheelchair|step.free|stairs|mobility|elevator)\b/,
 focus:/\b(?:study|studying|cram|quiet|silent|library|concentrate|focus)\b/,
 schedule:/\b(?:availability|available|schedule|free time|afternoons?|mornings?|evenings?|time limit)\b/,
 academics:/\b(?:major|majoring|degree|studying|department)\b/,
 career:/\b(?:internship\w*|career|jobs?|resum[eé]|work experience)\b/
};
function memoryWords(value){
  const text=String(value||'').toLowerCase(),words=new Set((text.match(/[a-z0-9]+/g)||[]).filter(w=>w.length>2&&!recallNoise.has(w)));
  for(const [name,pattern] of Object.entries(memoryConcepts))if(pattern.test(text))words.add('@'+name);
  return [...words];
}
const personalStatement=/\b(?:remember (?:that|my)|my (?:name|major|interests?|goal|budget|project|plan|deadline|preference|availability)|i(?:['’]m| am| prefer| like| love| chose| picked| decided| study| can only| have to| need to| avoid)|actually|instead|correction|no longer|changed my mind)\b/i;
const oldPrivateBadges=new Set(["Daily Do's",'Persona inbox','Your calendar','Your journey','Earlier in this chat']);

function excerpt(value,terms,limit){
  const text=String(value||'').replace(/\s+/g,' ').trim();
  if(text.length<=limit)return text;
  const lower=text.toLowerCase();
  const hits=terms.map(term=>lower.indexOf(term)).filter(pos=>pos>=0);
  const start=hits.length?Math.max(0,Math.min(...hits)-Math.floor(limit/4)):0;
  return (start?'…':'')+text.slice(start,start+limit-2)+(start+limit<text.length?'…':'');
}
function exchangeList(turns){
  const list=[];
  for(const [i,turn] of turns.entries()){
    if(turn.role==='user')list.push({index:i,user:turn,answers:[]});
    else if(list.length)list.at(-1).answers.push(turn);
  }
  return list;
}
function exchangeText(exchange){
  return [exchange.user.content,...exchange.answers.map(a=>a.content||a.answer?.title||'')].join(' ');
}
function rankedExchanges(exchanges,question){
  const terms=memoryWords(question);
  const entries=exchanges.map(e=>({e,words:new Set(memoryWords(exchangeText(e))),stated:new Set(memoryWords(e.user.content))}));
  const frequencies=new Map(terms.map(w=>[w,entries.filter(x=>x.words.has(w)).length]));
  return entries.map(({e,words,stated})=>({e,score:terms.reduce((n,w)=>n+(words.has(w)?(stated.has(w)&&personalStatement.test(e.user.content)?1.7:1)*(1+Math.log((entries.length+1)/(frequencies.get(w)+1))):0),0)}))
    .sort((a,b)=>b.score-a.score||b.e.index-a.e.index);
}
function earlierMemory(turns,question){
  const exchanges=exchangeList(turns);
  if(!exchanges.length)return '';
  const terms=memoryWords(question),selected=new Map();
  const ranked=rankedExchanges(exchanges,question);
  const select=(e,includeAnswer)=>{
    if(!e)return;
    selected.set(e.index,{e,includeAnswer:includeAnswer||selected.get(e.index)?.includeAnswer});
  };
  ranked.filter(x=>x.score>0).slice(0,4).forEach(x=>select(x.e,true));
  exchanges.filter(e=>personalStatement.test(e.user.content)).slice(-5).forEach(e=>select(e,false));
  select(exchanges[0],false);
  // Allocate by relevance first, then present the excerpts in conversation order.
  let remaining=3000;
  const notes=[];
  for(const {e,includeAnswer} of selected.values()){
    const user=excerpt(e.user.content,terms,190);
    const reply=includeAnswer?excerpt(e.answers.map(t=>t.content).filter(Boolean).join(' '),terms,280):'';
    const line='Student: '+user+(reply?' | Persona: '+reply:'');
    if(line.length+1<=remaining){notes.push({i:e.index,line});remaining-=line.length+1;}
  }
  return notes.sort((a,b)=>a.i-b.i).map(n=>n.line).join('\n');
}
function localRecall(turns,question){
  const q=question.toLowerCase().replace(/[’']/g,'');
  const first=/\b(?:what (?:was|is) (?:my|the) (?:very )?first (?:question|message)|what did i (?:ask|say) (?:you )?(?:first|at the (?:very )?(?:start|beginning)))\b/.test(q);
  const recap=/\b(?:summari[sz]e|recap|sum up)\s+(?:(?:the|this|our|my|whole|entire)\s+)*(?:chat|conversation|discussion|what we)|\bwhat (?:have|did) we (?:discuss|cover|talk about)(?: so far| earlier)?[?!.]*$/.test(q);
  const about=q.match(/\bwhat (?:did|have) (i|you|we) (?:already )?(?:say|said|ask|suggest|recommend|decide|mention|tell (?:you|me)) (?:earlier )?(?:about|for|on) (.+)/);
  if(!first&&!recap&&!about)return null;
  const exchanges=exchangeList(turns).filter(e=>!e.answers.some(t=>t.answer?.badge==='Earlier in this chat'));
  let selected=[];
  if(first)selected=exchanges.slice(0,1);
  else if(about)selected=rankedExchanges(exchanges,about[2]).filter(r=>r.score>0).slice(0,3).map(r=>r.e);
  else if(exchanges.length){
    const distinct=[...new Map(exchanges.map(e=>[e.user.content.toLowerCase().trim(),e])).values()];
    // Include the beginning, middle and latest topics in long conversations.
    const count=Math.min(6,distinct.length);
    selected=Array.from({length:count},(_,i)=>distinct[Math.round(i*(distinct.length-1)/Math.max(1,count-1))]);
  }
  const terms=about?memoryWords(about[2]):[];
  const sections=selected.sort((a,b)=>a.index-b.index).map(e=>{
    const reply=e.answers.at(-1),card=reply?.answer;
    const detail=reply?.content || [card?.title,...(card?.sections||[]).map(s=>s.body||s.heading)].filter(Boolean).join(' · ');
    return {heading:excerpt(e.user.content,terms,230),body:first||about?.[1]==='i'?undefined:excerpt(detail,terms,320)};
  });
  if(!sections.length)sections.push({body:about?'I couldn’t find an earlier exchange about that in this chat.':'This is the first message I can see in this chat.'});
  return {localOnly:true,badge:'Earlier in this chat',title:first?'Your first message':recap?'Our conversation so far':'From our earlier conversation',sections,placeIds:[],links:[]};
}

// Keep recent cards interactive even on browsers with little session storage.
// Older excerpts still carry the same private flag and can be searched locally.
function compactTurn(turn){
  if(!turn.answer)return {...turn,content:turn.content.slice(0,1000)};
  const a=turn.answer;
  const summary=turn.content||[a.title,...(a.sections||[]).flatMap(s=>[s.body,s.heading,...(s.facts||[]).map(row=>row.join(' '))])].filter(Boolean).join(' · ');
  return {...turn,content:turn.localOnly||a.localOnly?'':summary.slice(0,700),
    answer:{title:a.title,badge:a.badge,localOnly:a.localOnly,profileContext:a.profileContext,topic:a.topic,connectionQuery:a.connectionQuery,placeIds:a.placeIds||[],dailyContext:a.dailyContext,inboxSearch:a.inboxSearch,sections:[{body:summary.slice(0,700)}]}};
}
function keepMessages(list,limit){
  if(list.length<=limit)return list;
  // Preserve the opening exchange, then start the recent window at a user message.
  const next=list.findIndex((t,i)=>i>0 && t.role==='user');
  const head=next>0 && next<limit/2?list.slice(0,next):[];
  let start=list.length-(limit-head.length);
  while(start<list.length-1 && list[start].role==='assistant')start++;
  return [...head,...list.slice(start)];
}
export function openChatSession(storage){
  try{storage??=globalThis.sessionStorage;}catch{}
  let turns=[];
  try{
    const saved=JSON.parse(storage?.getItem(sessionKey)||'[]');
    if(Array.isArray(saved))turns=keepMessages(saved.filter(t=>t && ['user','assistant'].includes(t.role) && typeof t.content==='string'),messageLimit);
  }catch{}
  for(const [i,t] of turns.entries()){
    if(t.answer && (t.answer.localOnly || oldPrivateBadges.has(t.answer.badge))){
      t.localOnly=true;t.answer.localOnly=true;
      if(turns[i-1]?.role==='user')turns[i-1].localOnly=true;
    }
  }
  function persist(){
    if(!storage)return;
    try{storage.setItem(sessionKey,JSON.stringify(turns));return;}catch{}
    let snapshot=turns.map((t,i)=>i<turns.length-20?compactTurn(t):t);
    while(snapshot.length){
      try{storage.setItem(sessionKey,JSON.stringify(snapshot));return;}catch{}
      if(snapshot.length===1)break;
      snapshot=keepMessages(snapshot,Math.max(1,Math.floor(snapshot.length*.75)));
    }
    try{storage.removeItem(sessionKey);}catch{}
  }
  const prior=()=>turns.at(-1)?.role==='user'?turns.slice(0,-1):turns;
  const shareable=allowProfile=>prior().filter(t=>!t.localOnly&&!t.answer?.localOnly && (allowProfile||!t.answer?.profileContext));
  return {
    get turns(){return turns;},
    add(role,content,answer){
      if(answer?.localOnly && turns.at(-1)?.role==='user')turns.at(-1).localOnly=true;
      turns.push({role,content:String(content).slice(0,5000),...(answer?{answer}:{})});
      turns=keepMessages(turns,messageLimit);
      persist();
    },
    clear(){turns=[];try{if(storage?.removeItem)storage.removeItem(sessionKey);else persist();}catch{persist();}},
    recall(question){return localRecall(prior(),question);},
    previousPublic(question,fallback,allowProfile=false){
      const safeFallback=fallback?.profileContext && !allowProfile?null:fallback;
      if(!/\b(?:back to|from earlier|previously|we (?:discussed|talked about)|you (?:mentioned|suggested|recommended))\b/i.test(question))return safeFallback;
      const earlier=rankedExchanges(exchangeList(shareable(allowProfile)),question).find(r=>r.score>0&&r.e.answers.length);
      return earlier?.e.answers.at(-1)?.answer||safeFallback;
    },
    context(question=turns.at(-1)?.content||'',allowProfile=false){
      const eligible=shareable(allowProfile);
      let split=Math.max(0,eligible.length-recentCount);
      if(split && eligible[split]?.role==='assistant')split++;
      const recent=eligible.slice(split),terms=memoryWords(question);
      const history=recent.map(t=>({role:t.role,content:excerpt(t.content,terms,Math.min(850,Math.floor(3600/recent.length)))}));
      const follow=/\b(?:those|that one|it again|them|there again|those called)\b/i.test(question);
      const anchor=follow?recent.filter(t=>t.role==='user').at(-1)?.content.slice(0,200):'';
      return {history,memory:earlierMemory(eligible.slice(0,split),[question,anchor].filter(Boolean).join(' '))};
    }
  };
}
