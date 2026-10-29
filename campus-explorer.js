import { CAMPUS_PLACES, CAMPUS_META } from './campus-landmarks.js';
import { CAMPUS_GEOMETRY } from './campus-geometry.js';
import { campusWalkingRoute, withinCampusView, nearestCampusPlaces, campusSearchText, saveCampusStart } from './campus-navigation.js';
const explorerInstances=new WeakMap();
const mapEscape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MAP_GROUPS=[['places','Campus','#b4513e'],['buildings','Academic & offices','#b4513e'],['residences','Living','#bd8a56'],['outdoors','Outdoors','#4f8764'],['athletics','Athletics','#66858f'],['art','Art','#9a789c'],['services','Services','#b4513e'],['parking','Parking','#8c8063'],['access','Accessibility','#4b7ba4'],['facilities','Restrooms & more','#8d739d'],['sustainability','Sustainability','#4f8764'],['updates','Map advisories','#a36038'],['all','Everything','#b4513e']];
const keyPlaces=['Burling Library','Noyce Science Center','Humanities and Social Studies Center','Bucksbaum Arts Center','Rosenfield Center','Harris Center','Bear','MacEachron Field','Renfrow Hall','Herrick Chapel','Gale Observatory','Admission and Student'];
const summaries={
 'Burling Library':'The main campus library, with study spaces, archives, and special collections.',
 'Humanities and Social Studies Center':'Academic center connecting Alumni Recitation Hall and Carnegie Hall with newer teaching and collaboration spaces.',
 'Renfrow Hall':'A residence hall and civic engagement destination linking the College with downtown Grinnell.',
 'Noyce Science Center':'Science teaching and research facilities. Use the official location entry for departments and visitor information.',
 'Bucksbaum Arts Center':'A destination for the arts on the south side of campus.',
 'MacEachron Field':'An open campus gathering and recreation space, also known as Mac Field.',
};
const mapDistance=(a,b)=>Math.hypot((a.lat-b.lat)*111320,(a.lng-b.lng)*83100);
export function mountCampusExplorer(element){
 if(explorerInstances.has(element)){const api=explorerInstances.get(element);api.resize();return api;}
 let mode='2d',group='places',query='',selected=null,view=null,home=null,gesture=null,dragged=false;
 const pointers=new Map();
 let navigation=null,locationRequest=0,recentLocation=null;
 const project=(lat,lng)=>{const x=(lng+92.721)*83100,y=(41.750-lat)*111320;return mode==='3d'?[x+.28*y,.66*y-.13*x]:[x,y];};
 const color=p=>MAP_GROUPS.find(g=>p.groups.includes(g[0]))?.[2]||'#b4513e';
 const inGroup=p=>group==='all'||(group==='places'?p.groups.some(g=>['buildings','residences','outdoors','athletics','art','services'].includes(g)):p.groups.includes(group));
 const matches=p=>inGroup(p)&&(!query||campusSearchText(p).includes(query));
 element.classList.add('campus-explorer');
 element.innerHTML=`<div class="explorer-toolbar"><label class="explorer-search"><span aria-hidden="true">&#9906;</span><input type="search" placeholder="Find a building, hall, or place" aria-label="Search campus landmarks"></label><button class="explorer-list-toggle" aria-expanded="false">Places</button><div class="explorer-modes" aria-label="Map perspective"><button data-mode="2d" aria-pressed="true">2D</button><button data-mode="3d" aria-pressed="false">3D</button></div></div><div class="explorer-filters" role="group" aria-label="Campus layers">${MAP_GROUPS.map(([id,label])=>`<button data-layer="${id}" aria-pressed="${id===group}">${label}</button>`).join('')}</div><div class="explorer-body"><aside class="explorer-sidebar"><div class="explorer-results-count" role="status"></div><div class="explorer-results"></div></aside><div class="explorer-stage"><svg class="campus-scene" role="group" aria-label="Interactive campus map. Drag to pan; use zoom buttons or pinch. Use the places list to select a landmark." tabindex="0"><g class="scene-content"></g></svg><div class="explorer-compass" title="North points toward the arrow"><span>&#8593;</span>N</div><div class="explorer-zoom"><button data-zoom="in" aria-label="Zoom in">+</button><button data-zoom="out" aria-label="Zoom out">-</button><button data-zoom="home" aria-label="Show whole campus">&#8962;</button></div><div class="explorer-hint">Drag to explore · Pinch to zoom</div><div class="explorer-detail" hidden></div><div class="explorer-route" hidden aria-label="Campus directions"></div><div class="explorer-attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · ODbL</a><span> · </span><a href="https://www.grinnell.edu/campus-life/grinnell/maps" target="_blank" rel="noopener">Grinnell locations</a><button class="explorer-info" aria-label="Map sources and accuracy">&#9432;</button></div></div></div>`;
 const $=s=>element.querySelector(s),svg=$('.campus-scene'),stage=$('.explorer-stage');
 function filtered(){return CAMPUS_PLACES.filter(matches).sort((a,b)=>Number(b.onCampus)-Number(a.onCampus)||a.name.localeCompare(b.name));}
 function listing(){const places=filtered();$('.explorer-results-count').textContent=`${places.length} places · ${CAMPUS_META.updated}`;$('.explorer-results').innerHTML=places.length?places.map(p=>`<button class="explorer-place ${selected?.id===p.id?'selected':''}" data-place="${p.id}"><i style="background:${color(p)}"></i><span><strong>${mapEscape(p.name)}</strong><small>${mapEscape(p.categories[0])}${p.onCampus?'':' · Off campus'}</small></span><span aria-hidden="true">&#8599;</span></button>`).join(''):'<p class="explorer-no-results">No matching places. Try another name or layer.</p>';}
 function fit(){const points=[[41.7557,-92.7257],[41.7448,-92.7162],[41.7557,-92.7162],[41.7448,-92.7257]].map(p=>project(...p));const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;const aspect=r.width/r.height;let w=Math.max(...xs)-Math.min(...xs)+90,h=Math.max(...ys)-Math.min(...ys)+70;if(w/h<aspect)w=h*aspect;else h=w/aspect;home={x:(Math.min(...xs)+Math.max(...xs)-w)/2,y:(Math.min(...ys)+Math.max(...ys)-h)/2,w,h};view={...home};applyView();}
 let viewFrame=0;function applyView(){if(viewFrame)return;viewFrame=requestAnimationFrame(()=>{viewFrame=0;if(view)svg.setAttribute('viewBox',`${view.x} ${view.y} ${view.w} ${view.h}`);if(!pointers.size)updateLabels();});}
 function path(points,up=0){return points.map((p,i)=>{const [x,y]=project(...p);return `${i?'L':'M'}${x.toFixed(1)} ${(y-up).toFixed(1)}`;}).join(' ');}
 function polygon(points,up=0){return path(points,up)+'Z';}
 function shapePoints(s){if(!s?.latlngs)return [];const pts=s.latlngs;if(s.type==='rectangle'&&pts.length===2&&typeof pts[0][0]==='number'){const [a,b]=pts;return [a,[a[0],b[1]],b,[b[0],a[1]],a];}return typeof pts[0]?.[0]==='number'?pts:pts[0]||[];}
 function draw(){
  const ways=CAMPUS_GEOMETRY;let out='<rect x="-20000" y="-20000" width="40000" height="40000" fill="#e5eadc"/>';
  // Geometry is geographic. Extrusions in the angled view are deliberately uniform, not surveyed heights.
  for(const w of ways.filter(w=>w.kind==='green'))out+=`<path d="${polygon(w.points)}" fill="#c7d9b7" stroke="#acc69e" stroke-width="1"/>`;
  for(const w of ways.filter(w=>w.kind==='road'||w.kind==='path')){const major=w.kind==='road'&&w.type!=='service';out+=`<path d="${path(w.points)}" fill="none" stroke="${major?'#cbd0c7':'#d3d7cb'}" stroke-width="${major?13:w.kind==='path'?3:7}" stroke-linecap="round"/><path d="${path(w.points)}" fill="none" stroke="${major?'#f8f7ef':'#f5f3e8'}" stroke-width="${major?10:w.kind==='path'?2:5}" stroke-linecap="round"/>`;}
  const buildings=ways.filter(w=>w.kind==='building').sort((a,b)=>project(...a.points[0])[1]-project(...b.points[0])[1]);
  for(const w of buildings){const ps=w.points,center={lat:ps.reduce((n,p)=>n+p[0],0)/ps.length,lng:ps.reduce((n,p)=>n+p[1],0)/ps.length};const onCampus=CAMPUS_PLACES.some(p=>p.onCampus&&p.groups.some(g=>['buildings','residences','services','athletics'].includes(g))&&mapDistance(center,p)<55);const active=selected&&mapDistance(center,selected)<35;const h=mode==='3d'?(onCampus?14:7):0;
   if(h){for(let i=0;i<ps.length-1;i++){const a=project(...ps[i]),b=project(...ps[i+1]);out+=`<path d="M${a[0]},${a[1]}L${b[0]},${b[1]}L${b[0]},${b[1]-h}L${a[0]},${a[1]-h}Z" fill="${active?'#a14c3b':onCampus?'#bda58e':'#c7c2b4'}" stroke="#a99b89" stroke-width=".5"/>`;}}
   out+=`<path d="${polygon(ps,h)}" fill="${active?'#df8c70':onCampus?'#f0debf':'#e7e3d6'}" stroke="${active?'#9c4736':onCampus?'#ad9479':'#c5bfae'}" stroke-width="${active?2:1}"/>`;
  }
  // Use named street geometry once per street; no invented roads or connecting routes.
  const streets=new Set();for(const w of ways.filter(w=>w.kind==='road'&&w.name&&w.type!=='service')){if(streets.has(w.name))continue;const pts=w.points.filter(p=>p[0]>41.7448&&p[0]<41.7558&&p[1]>-92.726&&p[1]<-92.715);if(!pts.length)continue;streets.add(w.name);const [x,y]=project(...pts[Math.floor(pts.length/2)]);out+=`<text class="scene-street" x="${x}" y="${y-5}">${mapEscape(w.name)}</text>`;}
  const places=filtered().filter(p=>p.onCampus);for(const p of places){if(p.shape&&['parking','access','outdoors','sustainability','updates'].includes(group)&&p.shape.type!=='polymarker'){const pts=shapePoints(p.shape);if(pts.length>2)out+=`<path d="${polygon(pts)}" fill="${color(p)}" fill-opacity=".20" stroke="${color(p)}" stroke-width="1.5"/>`;}}
  for(const p of places){const positions=p.shape?.type==='polymarker'?p.shape.latlngs:[[p.lat,p.lng]];for(const pos of positions){const [x,y]=project(...pos);const active=selected?.id===p.id;out+=`<g class="scene-pin ${active?'active':''}" data-place="${p.id}" transform="translate(${x} ${y})"><title>${mapEscape(p.name)}</title>${active?'<circle r="16" fill="#ac4935" fill-opacity=".2"/>':''}<circle r="${active?6:3.6}" fill="${color(p)}" stroke="#fffaf0" stroke-width="1.4"/></g>`;}}
  if(navigation?.origin){
   const origin=navigation.origin,[x,y]=project(origin.lat,origin.lng),r=navigation.route;
   if(r&&!r.error&&!r.arrived){out+=`<path class="campus-route-line" d="${path(r.points)}" fill="none" stroke="#2476b6" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;
    const connectors=[[[origin.lat,origin.lng],r.points[0]],[r.points.at(-1),[selected.lat,selected.lng]]];
    out+=connectors.map(points=>`<path class="campus-route-connector" d="${path(points)}" fill="none" stroke="#2476b6" stroke-width="2" stroke-dasharray="4 4"/>`).join('');
   }
   out+=routeMarker(origin,'A','campus-origin','#2476b6');
  }
  if(navigation&&selected)out+=routeMarker(selected,'B','campus-destination','#b4513e');
  out+='<g class="scene-labels"></g>';
  $('.scene-content').innerHTML=out;updateLabels();$('.explorer-compass span').style.transform=mode==='3d'?'rotate(-23deg)':'';$('.explorer-hint').textContent=mode==='3d'?'Illustrative heights · Actual mapped footprints':'Drag to explore · Pinch to zoom';
 }
 function routeMarker(p,letter,cls,fill){const [x,y]=project(p.lat,p.lng);return `<g class="${cls}" transform="translate(${x} ${y})"><g class="route-pin-symbol"><circle r="12" fill="${fill}" stroke="white" stroke-width="2"/><text text-anchor="middle" y="4" fill="white" font-size="12" font-weight="700">${letter}</text><text class="route-pin-label" x="17" y="4" font-size="12" font-weight="700" fill="#182c37" stroke="white" stroke-width="3" paint-order="stroke">${mapEscape(p.name||'Your location')}</text></g><title>${letter}: ${mapEscape(p.name||'Your location')}</title></g>`;}
 function updateLabels(){
  const layer=$('.scene-labels');if(!layer||!view)return;
  const scale=svg.getScreenCTM()?.a||1;if(!scale)return;
  const size=11/scale,pad=6/scale,occupied=[];
  const places=filtered().filter(p=>p.onCampus&&(p.id===selected?.id||view.w<650||keyPlaces.some(k=>p.name.includes(k))));
  const labels=[];
  for(const p of places.filter(p=>!navigation||(!selected||mapDistance(p,selected)>45)&&(!navigation.origin||mapDistance(p,navigation.origin)>45)).sort((a,b)=>Number(b.id===selected?.id)-Number(a.id===selected?.id))){
   const [px,py]=project(p.lat,p.lng);if(px<view.x||px>view.x+view.w||py<view.y||py>view.y+view.h)continue;
   const label=p.name.replace('Humanities and Social Studies Center','Humanities & Social Studies').replace('Admission and Student Financial Services','Admission & Financial Services').replace('Bear Recreation and Athletic Center','Bear Athletic Center');
   const width=label.length*size*.52,x=px+pad,y=py-size*.65,box=[x,y-size,width,size+pad];
   if(x+width>view.x+view.w)box[0]=px-width-pad;
   box[0]=Math.max(view.x+pad,Math.min(box[0],view.x+view.w-width-pad));
   if(occupied.some(o=>box[0]<o[0]+o[2]&&box[0]+box[2]>o[0]&&box[1]<o[1]+o[3]&&box[1]+box[3]>o[1]))continue;
   occupied.push(box);labels.push(`<text class="scene-label" style="font-size:${size}px;stroke-width:${3/scale}px" x="${box[0]}" y="${y}" data-place="${p.id}">${mapEscape(label)}</text>`);
  }
  layer.innerHTML=labels.join('');svg.querySelectorAll('.route-pin-symbol').forEach(g=>g.setAttribute('transform',`scale(${1/scale})`));svg.querySelectorAll('.campus-route-line').forEach(p=>p.setAttribute('stroke-width',5/scale));svg.querySelectorAll('.campus-route-connector').forEach(p=>{p.setAttribute('stroke-width',2/scale);p.setAttribute('stroke-dasharray',`${4/scale} ${4/scale}`);});svg.querySelectorAll('.scene-pin').forEach(g=>{g.querySelector('circle:last-child').setAttribute('r',(g.classList.contains('active')?5:2.8)/scale);g.querySelector('circle:last-child').setAttribute('stroke-width',1/scale);});
 }
 function detail(p){const d=$('.explorer-detail');d.hidden=false;const source=mapEscape(p.source);d.innerHTML=`<button class="explorer-detail-close" aria-label="Close place details">×</button><small>${mapEscape(p.categories.join(' · '))}</small><h3>${mapEscape(p.name)}</h3>${summaries[p.name]?`<p>${mapEscape(summaries[p.name])}</p>`:''}${p.address?`<p>${mapEscape(p.address)}</p>`:''}<p class="explorer-coordinate">${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}${p.onCampus?'':' · Beyond the campus view'}</p>${p.groups.includes('access')?'<p>College-listed accessibility feature. Check the official entry for current access details; this view does not certify an accessible route.</p>':''}${p.groups.includes('updates')?'<p>Advisory in the college map snapshot. Check the official entry for current dates and status.</p>':''}<div class="explorer-detail-links"><a href="${source}" target="_blank" rel="noopener">Official details &#8599;</a>${p.links.length?`<a href="${mapEscape(p.links[0])}" target="_blank" rel="noopener">College page &#8599;</a>`:''}<button data-navigate="${p.id}">Directions here</button></div>`;}
 function select(id,{keepNavigation=false}={}){if(navigation?.origin&&!keepNavigation){const destination=CAMPUS_PLACES.find(p=>p.id===id);if(destination?.onCampus){selected=destination;useOrigin({...navigation.origin});listing();return;}}if(!keepNavigation){locationRequest++;navigation=null;$('.explorer-route').hidden=true;}const p=CAMPUS_PLACES.find(p=>p.id===id);if(!p)return;selected=p;listing();draw();detail(p);element.classList.remove('show-places');$('.explorer-list-toggle').setAttribute('aria-expanded','false');if(p.onCampus){const [x,y]=project(p.lat,p.lng);const w=Math.min(home.w,550),h=w*home.h/home.w;view={x:x-w/2,y:y-h*.38,w,h};applyView();}else {view={...home};applyView();}}
 function routePanel(){
  const panel=$('.explorer-route');if(!navigation){panel.hidden=true;return;}if(navigation.kind==='nearby'){nearbyPanel();return;}if(!selected){panel.hidden=true;return;}panel.hidden=false;$('.explorer-detail').hidden=true;
  const n=navigation;panel.classList.toggle('picking-start',!!n.picking);
  if(n.picking){panel.innerHTML=`<button data-location="clear" aria-label="Close directions">Close</button><h3>Mark ${mapEscape(n.pinLabel)}</h3><p class="route-status">Tap the map to place A: ${mapEscape(n.pinLabel)}. It will be saved on this device as your own starting pin.</p><label class="pin-destination">Destination B<select aria-label="Route destination">${n.destinations.map(p=>`<option value="${p.id}" ${p.id===selected.id?'selected':''}>${mapEscape(p.name)}</option>`).join('')}</select></label><button data-location="center">Use map center as starting point</button><p>Drag or zoom to position the map. Your pin is not a verified college entrance.</p>`;return;}
  const r=n.route,origins=CAMPUS_PLACES.filter(p=>p.onCampus&&p.groups.some(g=>['buildings','residences','services','athletics','outdoors'].includes(g))).sort((a,b)=>a.name.localeCompare(b.name));
  panel.innerHTML=`<button class="explorer-detail-close" data-location="clear" aria-label="Close directions">×</button><small>Walking on campus</small><h3>${mapEscape(selected.name)}</h3><p class="route-status" role="status">${mapEscape(n.message||'Choose where to start.')}</p>${r&&!r.error?`<strong class="route-estimate">${r.arrived?'You are near this place':`About ${r.minutes} min · ${r.meters} m`}</strong><p class="route-origin-name">From ${mapEscape(n.origin.name||'your location')}${n.origin.accuracy?` · accuracy ±${Math.round(n.origin.accuracy)} m`:''}</p>`:''}${n.pinLabel?`<button data-location="repin">Move ${mapEscape(n.pinLabel)} pin</button><p class="route-privacy">Your selected starting pin${n.savedPin?" - saved on this device":" - not saved on this device"}.</p>`:""}<div class="route-start-controls"><label><span>Destination B</span><select aria-label="Route destination">${origins.map(p=>`<option value="${p.id}" ${p.id===selected.id?'selected':''}>${mapEscape(p.name)}</option>`).join('')}</select></label><button data-location="current" ${n.busy?'disabled':''}>${n.busy?'Finding your location…':'Use my location'}</button><label><span>Or start from</span><select aria-label="Starting campus place"><option value="">Choose a campus place</option>${origins.map(p=>`<option value="${p.id}" ${n.origin?.id===p.id?'selected':''}>${mapEscape(p.name)}</option>`).join('')}</select></label></div>${r&&!r.error?`<details class="route-notes"><summary>Path details</summary><p>Approximate path preview from the mapped network. Dotted ends connect to place markers, not verified entrances. Follow posted signs; closures and accessibility are not verified.</p>${r.steps?.length?`<ol>${r.steps.map(s=>`<li>${mapEscape(s.name)} · ${Math.round(s.meters)} m${s.stairs?' (stairs)':''}</li>`).join('')}</ol>`:''}</details>`:'<p class="route-privacy">Location stays in this tab. You can use a campus starting place without sharing it.</p>'}`;
 }
 function fitRoute(){
  if(!navigation?.origin||!selected||!home)return;
  const points=[...(navigation.route?.points||[]),[navigation.origin.lat,navigation.origin.lng],[selected.lat,selected.lng]].map(p=>project(...p));
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),rect=stage.getBoundingClientRect();
  const available=Math.max(100,rect.height-$('.explorer-route').offsetHeight-65);
  const dx=Math.max(100,Math.max(...xs)-Math.min(...xs)),dy=Math.max(100,Math.max(...ys)-Math.min(...ys));
  const scale=Math.min(Math.max(80,rect.width-110)/dx,Math.max(50,available-65)/dy);
  const w=rect.width/scale,h=rect.height/scale;
  view={x:(Math.min(...xs)+Math.max(...xs)-w)/2,y:(Math.min(...ys)+Math.max(...ys))/2-(available/2+10)/scale,w,h};applyView();
 }
 function useOrigin(origin){
  if(!navigation||(!selected&&navigation.kind!=='nearby'))return;
  navigation.picking=false;navigation.busy=false;navigation.origin=null;navigation.route=null;if(navigation.kind==='nearby')navigation.matches=[];
  if(!withinCampusView(origin)){navigation.message='Your location is outside this campus map. Choose a campus starting place below.';routePanel();draw();return;}
  if(origin.accuracy>100){navigation.message='Location accuracy is too low for campus directions. Try again outdoors or choose a starting place.';routePanel();draw();return;}
  if(!origin.custom){navigation.pinLabel=null;navigation.savedPin=false;}
  navigation.origin=origin;
  if(navigation.kind==='nearby'){navigation.matches=nearestCampusPlaces(origin,group,query);navigation.message=`Near ${origin.name||'your location'} · straight-line distances`;routePanel();draw();const [x,y]=project(origin.lat,origin.lng);const w=650,h=w*home.h/home.w;view={x:x-w/2,y:y-h*.3,w,h};applyView();return;}
  navigation.route=campusWalkingRoute(origin,selected);navigation.message=navigation.route.error||'Blue line: mapped walking path.';
  routePanel();draw();fitRoute();
 }
 function locate(){
  if(!navigation||(!selected&&navigation.kind!=='nearby'))return;
  const request=++locationRequest;navigation.busy=true;navigation.message='Allow location access in your browser, or choose a campus starting place.';routePanel();
  const fail=message=>{if(request!==locationRequest||!navigation)return;locationRequest++;navigation.busy=false;navigation.message=message;routePanel();};
  if(!navigator.geolocation){fail('Location is unavailable in this browser. Choose a campus starting place.');return;}
  if(recentLocation&&Date.now()-recentLocation.time<60000){useOrigin(recentLocation);return;}
  const timer=setTimeout(()=>fail('Location is taking too long. Try again or choose a campus starting place.'),15000);
  navigator.geolocation.getCurrentPosition(position=>{clearTimeout(timer);if(request!==locationRequest||!navigation)return;const origin={lat:position.coords.latitude,lng:position.coords.longitude,accuracy:position.coords.accuracy,name:'Your current location',time:Date.now()};recentLocation=withinCampusView(origin)&&origin.accuracy<=100?origin:null;useOrigin(origin);},error=>{clearTimeout(timer);fail(error.code===1?'Location permission was not granted. Choose a campus starting place or allow location in browser settings.':'Could not get a reliable location. Try again or choose a campus starting place.');},{enableHighAccuracy:true,timeout:12000,maximumAge:30000});
 }
 function startNavigation(id,start=null,override=null){
  query='';const destination=CAMPUS_PLACES.find(p=>p.id===id);group=destination?.groups.some(g=>['buildings','residences','services','athletics','outdoors','art'].includes(g))?'places':destination?.groups[0]||'all';$('.explorer-search input').value='';element.querySelectorAll('[data-layer]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.layer===group)));
  select(id);if(!selected)return;if(override)selected={...selected,lat:override.lat,lng:override.lng};navigation={origin:null,route:null,busy:false,message:''};
  if(!selected.onCampus){navigation.message='This destination is beyond the campus walking map. Its location and official details are available in the place list.';routePanel();return;}
  if(start?.custom){navigation.pinLabel=start.name;navigation.savedPin=true;navigation.destinations=[selected];}
  routePanel();if(start)useOrigin({...start,name:start.name});else locate();
 }
 function pickStart(label,destinations){
  label=label.replace(/\bmian\b/gi,'main');startNavigation(destinations[0].id,{...destinations[0],name:label});locationRequest++;
  navigation={picking:true,pinLabel:label,destinations,origin:null,route:null,busy:false};routePanel();fit();draw();
 }
 function pinAt(x,y){
  if(!navigation?.picking)return;
  if(mode==='3d'){const originalY=(y+.13*x)/.6964;x=x-.28*originalY;y=originalY;}
  const point={lat:41.750-y/111320,lng:x/83100-92.721,name:navigation.pinLabel,custom:true};
  if(!withinCampusView(point)){navigation.message='Choose a point within campus.';$('.route-status').textContent=navigation.message;return;}
  navigation.savedPin=saveCampusStart(navigation.pinLabel,point);useOrigin(point);
 }
 function explore(options={}){
  locationRequest++;navigation=null;selected=null;$('.explorer-route').hidden=true;$('.explorer-detail').hidden=true;
  group=options.group||'places';query=options.filter||'';$('.explorer-search input').value=query;
  if(options.mode)mode=options.mode;
  element.querySelectorAll('[data-layer]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.layer===group)));
  element.querySelectorAll('[data-mode]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.mode===mode)));
  draw();listing();fit();element.classList.toggle('show-places',!!options.showList);$('.explorer-list-toggle').setAttribute('aria-expanded',String(!!options.showList));
 }
 function nearby(options={}){explore(options);navigation={kind:'nearby',matches:[],origin:null,busy:false,message:'Choose a starting place or share your location.'};routePanel();if(options.anchor)useOrigin(options.anchor);else locate();}
 function nearbyPanel(){
  const n=navigation,panel=$('.explorer-route');panel.classList.remove('picking-start');panel.hidden=false;$('.explorer-detail').hidden=true;
  const origins=CAMPUS_PLACES.filter(p=>p.onCampus&&p.groups.some(g=>['buildings','residences','services','athletics','outdoors'].includes(g))).sort((a,b)=>a.name.localeCompare(b.name));
  const title=MAP_GROUPS.find(g=>g[0]===group)?.[1]||'Places';
  panel.innerHTML=`<button class="explorer-detail-close" data-location="clear" aria-label="Close directions">×</button><small>Nearby on campus</small><h3>${mapEscape(title)}</h3><p class="route-status" role="status">${mapEscape(n.message)}</p>${n.matches?.length?`<div class="nearby-places">${n.matches.map(p=>`<button data-nearby-place="${p.id}"><span>${mapEscape(p.name)}</span><small>${p.distance} m &#8594;</small></button>`).join('')}</div>`:''}<div class="route-start-controls"><button data-location="current" ${n.busy?'disabled':''}>${n.busy?'Finding your location…':'Use my location'}</button><label><span>Or start from</span><select aria-label="Starting campus place"><option value="">Choose a campus place</option>${origins.map(p=>`<option value="${p.id}" ${n.origin?.id===p.id?'selected':''}>${mapEscape(p.name)}</option>`).join('')}</select></label></div>`;
 }
 element.addEventListener('change',e=>{if(e.target.matches('[aria-label="Route destination"]')&&navigation){selected=CAMPUS_PLACES.find(p=>p.id===e.target.value);if(navigation.origin)useOrigin({...navigation.origin});else draw();return;}if(e.target.matches('[aria-label="Starting campus place"]')){const p=CAMPUS_PLACES.find(p=>p.id===e.target.value);if(p){locationRequest++;useOrigin({...p,name:p.name});}}});
 function zoom(factor,anchor){if(!view||!home)return;const w=Math.min(home.w*2,Math.max(130,view.w*factor)),h=w*home.h/home.w;const ax=anchor?.x??view.x+view.w/2,ay=anchor?.y??view.y+view.h/2;view={x:ax-(ax-view.x)*w/view.w,y:ay-(ay-view.y)*h/view.h,w,h};applyView();}
 function redraw(){draw();listing();if(!view)fit();}
 $('.explorer-search input').addEventListener('input',e=>{query=e.target.value.trim().toLowerCase();listing();draw();element.classList.add('show-places');$('.explorer-list-toggle').setAttribute('aria-expanded','true');});
 element.addEventListener('click',e=>{const place=e.target.closest('[data-place]');if(place&&!dragged&&!navigation?.picking){select(place.dataset.place);return;}const b=e.target.closest('button');if(!b)return;
  if(b.dataset.mode){mode=b.dataset.mode;element.querySelectorAll('[data-mode]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));draw();fit();if(selected?.onCampus){select(selected.id,{keepNavigation:true});if(navigation){$('.explorer-detail').hidden=true;fitRoute();}}}
  if(b.dataset.layer){group=b.dataset.layer;element.querySelectorAll('[data-layer]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));redraw();}
  if(b.dataset.zoom){if(b.dataset.zoom==='home'){locationRequest++;navigation=null;$('.explorer-route').hidden=true;selected=null;$('.explorer-detail').hidden=true;fit();draw();listing();}else zoom(b.dataset.zoom==='in'?.72:1.4);}
  if(b.classList.contains('explorer-list-toggle')){element.classList.toggle('show-places');b.setAttribute('aria-expanded',String(element.classList.contains('show-places')));}
  if(b.classList.contains('explorer-detail-close')){$('.explorer-detail').hidden=true;selected=null;draw();listing();}
  if(b.dataset.nearbyPlace){const destination=navigation?.matches?.find(p=>p.id===b.dataset.nearbyPlace),origin=navigation?.origin;if(destination)startNavigation(destination.id,origin,destination);}
  if(b.dataset.navigate)startNavigation(b.dataset.navigate);
  if(b.dataset.location==='repin'){locationRequest++;navigation.picking=true;navigation.origin=null;navigation.route=null;routePanel();draw();}
  if(b.dataset.location==='center')pinAt(view.x+view.w/2,view.y+view.h/2);
  if(b.dataset.location==='current')locate();
  if(b.dataset.location==='clear'){locationRequest++;navigation=null;$('.explorer-route').hidden=true;draw();if(selected)detail(selected);}
  if(b.classList.contains('explorer-info')){locationRequest++;navigation=null;$('.explorer-route').hidden=true;const d=$('.explorer-detail');d.hidden=false;d.innerHTML=`<button class="explorer-detail-close" aria-label="Close place details">×</button><h3>About this campus view</h3><p>${CAMPUS_META.locations} public locations across ${CAMPUS_META.categoryCount} college map categories. ${CAMPUS_META.onCampus} are in the campus area; the others remain searchable.</p><p>Snapshot: ${CAMPUS_META.updated}. Names, coordinates, parking, art, outdoor areas and access markers come from Grinnell's official map. Building footprints, streets and paths come from OpenStreetMap.</p><p>3D is an illustrative extrusion, not a measured building model. No indoor floor plans or live closures are provided. Walking previews use mapped paths and are not verified step-free routes.</p><div class="explorer-detail-links"><a href="https://www.grinnell.edu/campus-life/grinnell/maps" target="_blank" rel="noopener">Official campus map</a><a href="https://www.grinnell.edu/accessibility-map" target="_blank" rel="noopener">Official accessibility map</a><a href="/campus-geometry.js" target="_blank" rel="noopener">OSM geometry · ODbL</a></div>`;}
 });
 svg.addEventListener('wheel',e=>{e.preventDefault();const anchor=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());zoom(Math.exp(Math.max(-100,Math.min(100,e.deltaY))*.002),anchor);},{passive:false});
 svg.addEventListener('pointerdown',e=>{if(!view)return;svg.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});dragged=false;gesture={view:{...view},points:[...pointers.values()],scale:svg.getScreenCTM()?.a||1,place:pointers.size===1?e.target.closest('[data-place]')?.dataset.place:null};});
 svg.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId)||!gesture)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const ps=[...pointers.values()];if(ps.length===2&&gesture.points.length===2){const distance=a=>Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);const f=distance(gesture.points)/Math.max(1,distance(ps));const w=Math.min(home.w*2,Math.max(130,gesture.view.w*f)),h=w*home.h/home.w;view={x:gesture.view.x+(gesture.view.w-w)/2,y:gesture.view.y+(gesture.view.h-h)/2,w,h};dragged=true;}else if(ps.length===1){const dx=ps[0].x-gesture.points[0].x,dy=ps[0].y-gesture.points[0].y;if(Math.hypot(dx,dy)>5)dragged=true;view={...gesture.view,x:gesture.view.x-dx/gesture.scale,y:gesture.view.y-dy/gesture.scale};}applyView();});
 const end=e=>{const tapped=!dragged&&e.type==='pointerup'&&gesture?.place;pointers.delete(e.pointerId);if(!dragged&&e.type==='pointerup'&&navigation?.picking){const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());pinAt(point.x,point.y);dragged=true;}else if(tapped)select(tapped);if(!pointers.size){gesture=null;applyView();}else gesture={view:{...view},points:[...pointers.values()],scale:svg.getScreenCTM()?.a||1};setTimeout(()=>dragged=false,0);};svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
 svg.addEventListener('keydown',e=>{if(e.key==='+'||e.key==='='){e.preventDefault();zoom(.72);}if(e.key==='-'){e.preventDefault();zoom(1.4);}if(e.key==='Home'){e.preventDefault();fit();}if(e.key.startsWith('Arrow')){e.preventDefault();const d=view.w*.1;view.x+=e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0;view.y+=e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0;applyView();}});
 new ResizeObserver(()=>{if(stage.clientWidth&&stage.clientHeight){const old=view&&{...view};fit();if(old){const h=old.w*home.h/home.w;view={...old,y:old.y+(old.h-h)/2,h};applyView();}}}).observe(stage);
 draw();listing();fit();const api={resize:()=>{if(!view)fit();},startNavigation,pickStart,explore,nearby};explorerInstances.set(element,api);return api;
}

