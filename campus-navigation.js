import { CAMPUS_PLACES } from './campus-landmarks.js';
import { CAMPUS_GEOMETRY } from './campus-geometry.js';

const navNormalize=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim().replace(/\bcentre\b/g,'center');
const pointName=s=>navNormalize(s).replace(/\bmian\b/g,'main').replace(/^(the )/,'');
export function savedCampusStart(name){try{const p=JSON.parse(localStorage.getItem('persona-campus-start-pins')||'{}')[pointName(name)];return p&&withinCampusView(p)?{...p,custom:true}:null;}catch{return null;}}
export function saveCampusStart(name,point){if(!withinCampusView(point))return false;try{const pins=JSON.parse(localStorage.getItem('persona-campus-start-pins')||'{}');pins[pointName(name)]={name:pointName(name),lat:point.lat,lng:point.lng};localStorage.setItem('persona-campus-start-pins',JSON.stringify(pins));return true;}catch{return false;}}
const navAliases=[['jrc','Rosenfield Center'],['joe rosenfield center','Rosenfield Center'],['hssc','Humanities and Social Studies Center'],['gym','Bear Recreation and Athletic Center'],['sports center','Bear Recreation and Athletic Center'],['pool','Osgood Natatorium'],['bear','Bear Recreation and Athletic Center'],['dining hall','Rosenfield Center'],['marketplace','Rosenfield Center'],['spencer grill','Rosenfield Center'],['global cafe','Humanities and Social Studies Center'],['bucksbaum center for the arts','Bucksbaum Arts Center'],['mac field','MacEachron Field'],['admissions','Admission and Student Financial Services']];
export function findCampusPlaces(question){
 const q=navNormalize(question).replace(/\b(libray|libary|libarary)\b/g,'library');if(!q)return [];
 const scores=new Map();
 for(const [alias,name] of navAliases)if((' '+q+' ').includes(' '+alias+' ')){const p=CAMPUS_PLACES.find(p=>p.name===name);if(p)scores.set(p.id,100+alias.length);}
 const stop=new Set(['where','is','are','the','a','an','to','from','me','my','current','location','please','show','find','on','map','campus','college','grinnell','how','do','i','get','go','take','navigate','directions','can','you','tell','about','of','in','at','near','nearby','here','now','walk','walking','way','want','need','reach']);
 const terms=q.split(' ').filter(t=>!stop.has(t));
 for(const p of CAMPUS_PLACES){const name=navNormalize(p.name),words=name.split(' ');let score=0;
  if((' '+q+' ').includes(' '+name+' '))score=150+name.length;
  else if(terms.length&&terms.every(t=>words.includes(t)))score=70+terms.join(' ').length;
  else if(terms.length>=2&&terms.filter(t=>words.includes(t)).length>=2)score=20+terms.filter(t=>words.includes(t)).length;
  if(score>0){if(!p.groups.some(g=>['buildings','residences','services','athletics','outdoors','art'].includes(g))&&!/\b(parking|lot|charging|restroom|restrooms|entrance|ada|accessible|closure)\b/.test(q))score-=30;scores.set(p.id,Math.max(score,scores.get(p.id)||0));}
 }
 const found=CAMPUS_PLACES.filter(p=>scores.has(p.id)).sort((a,b)=>scores.get(b.id)-scores.get(a.id)||a.name.localeCompare(b.name));
 const best=found.length?scores.get(found[0].id):0;
 return found.filter(p=>scores.get(p.id)>=Math.max(60,best-8)).slice(0,6);
}
export function campusNavigationRequest(question,previousPlaces=[]){
 const q=navNormalize(question);
 if(/\b(dont|don t|do not|never)\b/.test(q)||/\b(block|book|schedule|calendar|cancel)\b/.test(q))return null;
 const intent=/\b(where|map me|directions?|navigate|navigation|locate|location of|take me|show me|how (do|can) i (get|go|reach)|how to (get|go|reach)|go to|walk to|route)\b/.test(q);
 const between=q.match(/\bbetween (.+?) and (.+)$/),reverse=q.match(/(?:how far is|how long (?:is the walk )?to|distance to) (.+?) from (.+)$/);
 const fromTo=q.match(/\bfrom (.+?) to (.+)$/)||(between?[null,between[1],between[2]]:reverse?[null,reverse[2],reverse[1]]:!intent?q.match(/^(.+?) to (.+)$/):null);
 const candidates=findCampusPlaces(fromTo?fromTo[2]:q);
 const direct=candidates.some(p=>q.split(' ').every(word=>navNormalize(p.name).split(' ').includes(word)))||navAliases.some(([a])=>a===q);
 if(!intent&&!direct&&!fromTo&&!/\b(how far|how long|walking time|walk time|distance|route)\b/.test(q))return null;
 const places=candidates.length?candidates:/\b(there|that place|it)\b/.test(q)?previousPlaces:[];
 const saved=fromTo?savedCampusStart(fromTo[1]):null;
 const starts=saved?[saved]:fromTo?findCampusPlaces(fromTo[1]):[];
 const current=fromTo&&/^(?:here|me|my (?:current )?location|current location)$/.test(fromTo[1]);
 if(fromTo && !intent && !reverse){
   const hasEndpoint=current || starts.length>0 || candidates.length>0;
   const phrasedAsRequest=/\b(?:want|need|trying|looking|supposed|prefer|help|apply|write|register|interested)\b/.test(fromTo[1]);
   if(!hasEndpoint || phrasedAsRequest)return null;
 }
 return {places,start:starts.length===1?starts[0]:null,starts,startText:fromTo?.[1]||'',destinationText:fromTo?.[2]||'',needsStart:!!fromTo&&!current&&starts.length!==1};
}

export function campusMapQuestion(question){
 const q=navNormalize(question);if(/\b(block|book|schedule|calendar|dont|don t|do not)\b/.test(q))return null;
 if(/\bfrom .+ to .+/.test(q))return null;
 if(/\b(3d|2d)\b/.test(q)&&/\b(map|view|campus|show|switch)\b/.test(q))return {type:'explore',group:'places',mode:q.includes('3d')?'3d':'2d',title:'Campus map',body:'Switching the campus map view. The 3D heights are illustrative.'};
 if(/\b(where am i|my (?:current )?location|locate me)\b/.test(q)&&!findCampusPlaces(q).length)return {type:'nearby',group:'places',title:'Your location on campus',body:'Use browser location or choose a campus starting place to see nearby landmarks.'};
 if(/\b(wheelchair|step free|accessible route|accessible path)\b/.test(q))return {type:'explore',group:'access',title:'Campus accessibility',body:'The map shows college-listed accessible entrances, parking, and restrooms. The walking preview is not a verified step-free route and may include stairs. Check the official accessibility map for access details.'};
 if(/\b(closed|closure|construction|closures)\b/.test(q)&&/\b(path|map|road|campus|street|construction|closure)\b/.test(q))return {type:'explore',group:'updates',title:'Map advisories',body:'These advisories are from the dated college-map snapshot, not a live closure feed. Open an entry for its official details before relying on it.'};
 if(/\b(inside|floor|room|classroom)\b/.test(q)&&/\b(map|directions|where|find|navigate)\b/.test(q))return {type:'answer',title:'Building-level directions',body:'I can locate campus buildings, but I do not have indoor floor plans or verified room-to-room directions. Tell me the building name to open its campus location.'};
 const spatial=/\b(where|near|nearby|closest|nearest|find|show|map|locate|all|parking|entrance|restroom|restrooms|toilet|toilets)\b/.test(q);
 if(!spatial)return null;
 const categories=[
  [/\b(libraries|nearest library|closest library|nearby library|study spaces)\b/,'buildings','Libraries','library'],
  [/\b(dining|cafes|cafe|coffee|food)\b/,'buildings','Campus dining','food'],
  [/\b(accessible parking|ada parking|disabled parking)\b/,'access','Accessible parking','parking'],
  [/\b(accessible entrance|accessible entrances|ada entrance|ada entrances|entrances|entrance)\b/,'access','Accessible entrances','entrance'],
  [/\b(accessible restroom|accessible restrooms|ada restroom)\b/,'access','Accessible restrooms','restroom'],
  [/\b(ev|electric vehicle|charging|charger|chargers)\b/,'parking','EV charging','charging'],
  [/\b(visitor parking|visitors park|visitor park)\b/,'parking','Visitor parking','visitor'],
  [/\b(parking|park my car|can i park|parking lots|car park)\b/,'parking','Campus parking',''],
  [/\b(restroom|restrooms|toilet|toilets|bathroom|bathrooms)\b/,'facilities','Restrooms and facilities',''],
  [/\b(residence halls|residences|dorms|dormitories)\b/,'residences','Residence halls',''],
  [/\b(sculpture|sculptures|public art|artworks)\b/,'art','Campus art',''],
  [/\b(sports fields|athletic facilities|athletics|sports facilities)\b/,'athletics','Athletics',''],
  [/\b(outdoor spaces|green spaces|gardens|nature|trees)\b/,'outdoors','Outdoor spaces',''],
  [/\b(sustainability|sustainable|solar|recycling)\b/,'sustainability','Sustainable campus',''],
  [/\b(academic buildings|campus buildings|buildings)\b/,'buildings','Campus buildings',''],
 ];
 const category=categories.find(([pattern])=>pattern.test(q));
 if(category){const [,group,title,filter]=category;const near=q.match(/\b(?:near|nearest to|closest to|close to) (.+)$/);const anchors=near?findCampusPlaces(near[1]):[];const nearby=/\b(near|nearby|nearest|closest|close to)\b/.test(q);
  if(!nearby&&findCampusPlaces(q).length===1)return null;
  if(near&&!/^(me|here|my location|my current location)$/.test(near[1])&&anchors.length!==1)return {type:'answer',title:'Choose a starting landmark',body:anchors.length?'Which starting place do you mean?':'Name a campus landmark so I can find nearby places.',questions:(anchors.length?anchors.slice(0,3):findCampusPlaces('Burling')).map(p=>`Show ${title.toLowerCase()} near ${p.name}`)};
  return {type:nearby?'nearby':'explore',group,filter,title,anchor:anchors.length===1?anchors[0]:null,body:nearby?'Finding the closest listed places. Distances in the list are straight-line estimates; choose a place for a walking-path preview.':'Opening the matching campus map layer. Choose a place to view its details or directions.'};
 }
 if(/^(show |open |explore |view )?(the )?(whole |full )?(campus |grinnell )?map$/.test(q))return {type:'explore',group:'places',title:'Explore campus',body:'Search places, switch layers, or choose a destination for directions inside the app.'};
 return null;
}

export function campusSearchText(p){
 const food=p.name==='Rosenfield Center'?'food dining marketplace spencer grill':p.name==='Humanities and Social Studies Center'?'food coffee global cafe':'';
 return [p.name,p.address,p.keywords,...p.categories,food].join(' ').toLowerCase();
}

export function nearestCampusPlaces(origin,group='places',filter=''){
 const primary=['buildings','residences','services','athletics','outdoors','art'];
 return CAMPUS_PLACES.filter(p=>p.onCampus&&(group==='places'?p.groups.some(g=>primary.includes(g)):p.groups.includes(group))&&(!filter||campusSearchText(p).includes(filter))).map(p=>{
  const positions=p.shape?.type==='polymarker'?p.shape.latlngs:[[p.lat,p.lng]];
  const location=positions.map(([lat,lng])=>({lat,lng})).sort((a,b)=>campusMeters(origin,a)-campusMeters(origin,b))[0];
  return {...p,...location,distance:Math.round(campusMeters(origin,location))};
 }).sort((a,b)=>a.distance-b.distance).slice(0,6);
}

export const campusMeters=(a,b)=>Math.hypot((a.lat-b.lat)*111320,(a.lng-b.lng)*83100);
export const withinCampusView=p=>Number.isFinite(p?.lat)&&Number.isFinite(p?.lng)&&p.lat>=41.741&&p.lat<=41.758&&p.lng>=-92.730&&p.lng<=-92.710;
let walkingGraph;
function graph(){
 if(walkingGraph)return walkingGraph;
 const nodes=[],ids=new Map();
 const node=point=>{const key=point.join(',');if(!ids.has(key)){ids.set(key,nodes.length);nodes.push({lat:point[0],lng:point[1],edges:[]});}return ids.get(key);};
 for(const w of CAMPUS_GEOMETRY){if(!w.walkAllowed||!['road','path'].includes(w.kind))continue;
  const points=[w.points[0]];for(let i=1;i<w.points.length;i++){const a=w.points[i-1],b=w.points[i],parts=Math.max(1,Math.ceil(campusMeters({lat:a[0],lng:a[1]},{lat:b[0],lng:b[1]})/15));for(let j=1;j<=parts;j++)points.push(j===parts?b:[a[0]+(b[0]-a[0])*j/parts,a[1]+(b[1]-a[1])*j/parts]);}
  for(let i=1;i<points.length;i++){const a=node(points[i-1]),b=node(points[i]),distance=campusMeters(nodes[a],nodes[b]);if(!distance)continue;const edge={distance,weight:distance*(w.kind==='road'?1.35:1),name:w.name|| (w.type==='steps'?'Steps':'Campus path'),steps:w.type==='steps'};nodes[a].edges.push({...edge,to:b});nodes[b].edges.push({...edge,to:a});}
 }
 let component=0;const sizes=[];for(let i=0;i<nodes.length;i++){if(nodes[i].component!==undefined)continue;const stack=[i];nodes[i].component=component;sizes[component]=1;while(stack.length){const id=stack.pop();for(const e of nodes[id].edges)if(nodes[e.to].component===undefined){nodes[e.to].component=component;sizes[component]++;stack.push(e.to);}}component++;}
 nodes.main=sizes.indexOf(Math.max(...sizes));
 walkingGraph=nodes;return nodes;
}
// The route follows connected mapped ways. Dotted endpoint connectors are not surveyed entrances.
export function campusWalkingRoute(start,destination){
 if(!withinCampusView(start)||!withinCampusView(destination))return {error:'This walking map covers campus. Choose a starting place on campus.'};
 if(campusMeters(start,destination)<20)return {points:[[start.lat,start.lng],[destination.lat,destination.lng]],meters:Math.round(campusMeters(start,destination)),minutes:1,arrived:true,steps:[]};
 const nodes=graph();
 // Nearby mapped nodes, plus the closest points on the main path network so places beside
 // small unconnected path fragments still join the campus network (drawn as a dotted connector).
 function nearby(p){const all=nodes.map((n,id)=>({id,distance:campusMeters(p,n),main:n.component===nodes.main}));const close=all.filter(n=>n.distance<=85);if(close.some(n=>n.main))return close;return [...close,...all.filter(n=>n.main&&n.distance<=400).sort((a,b)=>a.distance-b.distance).slice(0,3)];}
 const starts=nearby(start),ends=nearby(destination),targets=new Map(ends.map(e=>[e.id,e.distance]));
 if(!starts.length||!ends.length)return {error:'No connected mapped walking path was found nearby. Choose another starting place or check the college map.'};
 let winner=-1,best=Infinity;
 const distances=new Float64Array(nodes.length).fill(Infinity),previous=new Int32Array(nodes.length).fill(-1),heap=[];
 const push=(id,cost)=>{let i=heap.length;heap.push({id,cost});while(i){const p=(i-1)>>1;if(heap[p].cost<=cost)break;[heap[i],heap[p]]=[heap[p],heap[i]];i=p;}};
 const pop=()=>{const first=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;while(true){let child=i*2+1;if(child>=heap.length)break;if(child+1<heap.length&&heap[child+1].cost<heap[child].cost)child++;if(heap[i].cost<=heap[child].cost)break;[heap[i],heap[child]]=[heap[child],heap[i]];i=child;}}return first;};
 for(const startNode of starts){distances[startNode.id]=startNode.distance*2;push(startNode.id,distances[startNode.id]);}
 while(heap.length){const {id,cost}=pop();if(cost!==distances[id])continue;if(cost>=best)break;if(targets.has(id)&&cost+targets.get(id)*2<best){best=cost+targets.get(id)*2;winner=id;}for(const edge of nodes[id].edges){const next=cost+edge.weight;if(next<distances[edge.to]){distances[edge.to]=next;previous[edge.to]=id;push(edge.to,next);}}}
 if(winner===-1)return {error:'The mapped paths do not connect these points. No route has been drawn; choose another starting place.'};
 const chain=[];for(let id=winner;id!==-1;id=previous[id])chain.push(id);chain.reverse();
 const a={distance:campusMeters(start,nodes[chain[0]])},b={distance:campusMeters(destination,nodes[winner])};
 let meters=a.distance+b.distance;const steps=[];
 for(let i=1;i<chain.length;i++){const edge=nodes[chain[i-1]].edges.find(e=>e.to===chain[i]);meters+=edge.distance;const last=steps.at(-1);if(last?.name===edge.name){last.meters+=edge.distance;last.stairs=last.stairs||edge.steps;}else steps.push({name:edge.name,meters:edge.distance,stairs:edge.steps,at:i-1});}
 return {points:chain.map(id=>[nodes[id].lat,nodes[id].lng]),meters:Math.round(meters),minutes:Math.max(1,Math.ceil(meters/75)),steps,connectors:[a.distance,b.distance]};
}
