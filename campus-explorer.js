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
const explorerSvg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
const explorerIcons={
 search:explorerSvg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
 list:explorerSvg('<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>'),
 plus:explorerSvg('<path d="M12 5v14M5 12h14"/>'),
 minus:explorerSvg('<path d="M5 12h14"/>'),
 fit:explorerSvg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
 locate:explorerSvg('<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
 close:explorerSvg('<path d="M6 6l12 12M18 6 6 18"/>'),
 swap:explorerSvg('<path d="M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0-3 3m3-3 3 3"/>'),
 walk:explorerSvg('<circle cx="13" cy="4" r="2"/><path d="m9 21 2.5-7M14.5 21 13 14l-2-3 1-4 3 3 3 1M11 7l-3 2-1 4"/>'),
 straight:explorerSvg('<path d="M12 20V4m-5 5 5-5 5 5"/>'),
 right:explorerSvg('<path d="M6 20v-7a4 4 0 0 1 4-4h9m-4-4 4 4-4 4"/>'),
 left:explorerSvg('<path d="M18 20v-7a4 4 0 0 0-4-4H5m4-4L5 9l4 4"/>'),
 'slight-right':explorerSvg('<path d="M8 20v-6l9-9m-6 0h6v6"/>'),
 'slight-left':explorerSvg('<path d="M16 20v-6L7 5m6 0H7v6"/>'),
 arrive:explorerSvg('<path d="M12 21s-6-5.5-6-10.5a6 6 0 0 1 12 0C18 15.5 12 21 12 21Z"/><circle cx="12" cy="10.5" r="2"/>'),
};
const explorerBearing=(a,b)=>(Math.atan2((b[1]-a[1])*83100,(b[0]-a[0])*111320)*180/Math.PI+360)%360;
const explorerHeading=b=>['north','northeast','east','southeast','south','southwest','west','northwest'][Math.round(b/45)%8];
// Turn wording is derived from the bearing change between mapped path segments:
// a new instruction starts where the path name changes or the path turns sharply.
function explorerSteps(route,destinationName){
 const pts=route?.points||[],steps=route?.steps||[];if(!steps.length||pts.length<2)return [];
 const where=s=>s.name==='Campus path'?'the campus path':s.name==='Steps'?'the steps':s.name;
 const edges=[];
 for(let i=0;i<pts.length-1;i++){
  const step=[...steps].reverse().find(s=>(s.at??0)<=i)||steps[0];
  edges.push({step,bearing:explorerBearing(pts[i],pts[i+1]),meters:Math.hypot((pts[i+1][0]-pts[i][0])*111320,(pts[i+1][1]-pts[i][1])*83100)});
 }
 const out=[];let current=null,lastBearing=0;
 for(const e of edges){
  if(!e.meters)continue;
  const delta=current?((e.bearing-lastBearing+540)%360)-180:0,turn=Math.abs(delta),side=delta>0?'right':'left';
  const renamed=current&&e.step.name!==current.step.name,sharp=current&&turn>=45&&current.meters>=20;
  if(!current||renamed||sharp){
   const [icon,verb]=!current?['straight',`Head ${explorerHeading(e.bearing)} on`]:turn<25?['straight','Continue onto']:turn<60?['slight-'+side,`Bear ${side} onto`]:[side,`Turn ${side} onto`];
   const same=current&&!renamed&&verb!=='Continue onto';
   current={icon,text:same?verb.replace(' onto',''):`${verb} ${where(e.step)}`,meters:0,stairs:false,step:e.step};out.push(current);
  }
  current.meters+=e.meters;current.stairs=current.stairs||!!e.step.stairs;lastBearing=e.bearing;
 }
 // Fold very short legs into the previous instruction so the list stays readable.
 const tidy=[];for(const s of out){if(tidy.length&&s.meters<12){tidy.at(-1).meters+=s.meters;tidy.at(-1).stairs=tidy.at(-1).stairs||s.stairs;}else tidy.push(s);}
 return [...tidy.map(s=>({icon:s.icon,text:s.text,meters:Math.round(s.meters),stairs:s.stairs})),{icon:'arrive',text:`Arrive at ${destinationName}`,meters:0}];
}
export function mountCampusExplorer(element){
 if(explorerInstances.has(element)){const api=explorerInstances.get(element);api.resize();return api;}
 let mode='2d',group='places',query='',selected=null,view=null,viewTarget=null,home=null,gesture=null,dragged=false;
 const pointers=new Map();
 let navigation=null,locationRequest=0,recentLocation=null,userLocation=null,locateToken=0;
 let animation=0,lastTap=null,moves=[],streetAnchors=[],pinNodes=[],toastTimer=0,hintTimer=0,stageSize={width:0,height:0};
 const project=(lat,lng)=>{const x=(lng+92.721)*83100,y=(41.750-lat)*111320;return mode==='3d'?[x+.28*y,.66*y-.13*x]:[x,y];};
 const color=p=>MAP_GROUPS.find(g=>p.groups.includes(g[0]))?.[2]||'#b4513e';
 const inGroup=p=>group==='all'||(group==='places'?p.groups.some(g=>['buildings','residences','outdoors','athletics','art','services'].includes(g)):p.groups.includes(group));
 const matches=p=>inGroup(p)&&(!query||campusSearchText(p).includes(query));
 const updated=(()=>{const d=new Date(`${CAMPUS_META.updated}T12:00:00`);return isNaN(d)?CAMPUS_META.updated:d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});})();
 element.classList.add('campus-explorer');
 element.innerHTML=`<div class="explorer-toolbar"><label class="explorer-search">${explorerIcons.search}<input type="search" placeholder="Search places" aria-label="Search campus landmarks" enterkeyhint="search" autocomplete="off" spellcheck="false"></label><button class="explorer-list-toggle" aria-expanded="false">${explorerIcons.list}<span>Places</span></button><div class="explorer-modes" role="group" aria-label="Map perspective"><button data-mode="2d" aria-pressed="true">2D</button><button data-mode="3d" aria-pressed="false">3D</button></div></div><div class="explorer-filters" role="group" aria-label="Campus layers">${MAP_GROUPS.map(([id,label,c])=>`<button data-layer="${id}" aria-pressed="${id===group}" style="--chip:${c}">${label}</button>`).join('')}</div><div class="explorer-body"><aside class="explorer-sidebar" aria-label="Places list"><div class="explorer-results-count" role="status"></div><div class="explorer-results"></div></aside><div class="explorer-stage"><svg class="campus-scene" role="group" aria-label="Interactive campus map. Drag to pan; scroll, pinch, double-tap or use the zoom buttons to zoom. Use the places list to select a landmark." tabindex="0"><g class="scene-content"></g></svg><div class="explorer-compass" title="North points toward the arrow"><span>&#8593;</span>N</div><div class="explorer-controls"><div class="explorer-zoom"><button data-zoom="in" aria-label="Zoom in" title="Zoom in">${explorerIcons.plus}</button><button data-zoom="out" aria-label="Zoom out" title="Zoom out">${explorerIcons.minus}</button><button data-zoom="home" aria-label="Show whole campus" title="Show whole campus">${explorerIcons.fit}</button></div><button class="explorer-locate" data-locate aria-label="Show my location" title="Show my location">${explorerIcons.locate}</button></div><div class="explorer-hint"></div><div class="explorer-toast" role="status" hidden></div><div class="explorer-detail" hidden></div><div class="explorer-route" hidden aria-label="Campus directions"></div><div class="explorer-attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · ODbL</a><span> · </span><a href="https://www.grinnell.edu/campus-life/grinnell/maps" target="_blank" rel="noopener">Grinnell locations</a><button class="explorer-info" aria-label="Map sources and accuracy">&#9432;</button></div></div></div>`;
 const $=s=>element.querySelector(s),svg=$('.campus-scene'),stage=$('.explorer-stage');
 // ---- Places list -------------------------------------------------------
 function filtered(){const q=query;return CAMPUS_PLACES.filter(matches).sort((a,b)=>Number(b.onCampus)-Number(a.onCampus)||(q?Number(b.name.toLowerCase().startsWith(q))-Number(a.name.toLowerCase().startsWith(q)):0)||Number(/^\d/.test(a.name))-Number(/^\d/.test(b.name))||a.name.localeCompare(b.name));}
 function highlight(name){const safe=mapEscape(name);if(!query)return safe;const i=name.toLowerCase().indexOf(query);if(i<0)return safe;return mapEscape(name.slice(0,i))+'<mark>'+mapEscape(name.slice(i,i+query.length))+'</mark>'+mapEscape(name.slice(i+query.length));}
 function listing(){
  const places=filtered(),n=places.length;
  $('.explorer-results-count').textContent=`${n} ${n===1?'place':'places'}${query?` matching “${query}”`:` · Updated ${updated}`}`;
  $('.explorer-results').innerHTML=n?places.map(p=>`<button class="explorer-place ${selected?.id===p.id?'selected':''}" data-place="${p.id}"><i style="background:${color(p)}"></i><span><strong>${highlight(p.name)}</strong><small>${mapEscape(p.categories[0])}${p.onCampus?'':' · Off campus'}</small></span><span aria-hidden="true">&#8250;</span></button>`).join(''):'<p class="explorer-no-results">No matching places. Try another name or switch to <strong>Everything</strong>.</p>';
 }
 function setDrawer(open){element.classList.toggle('show-places',open);$('.explorer-list-toggle').setAttribute('aria-expanded',String(open));}
 // ---- Camera ------------------------------------------------------------
 function size(){if(!stageSize.width||!stageSize.height){const r=stage.getBoundingClientRect();stageSize={width:r.width,height:r.height};}return stageSize;}
 const scaleOf=v=>{const s=size();return v&&s.width&&s.height?Math.min(s.width/v.w,s.height/v.h):1;};
 function clampView(v){
  if(!home)return v;const w=Math.min(home.w*2,Math.max(130,v.w)),h=w*home.h/home.w;
  const cx=Math.min(home.x+home.w*1.5,Math.max(home.x-home.w*.5,v.x+v.w/2)),cy=Math.min(home.y+home.h*1.5,Math.max(home.y-home.h*.5,v.y+v.h/2));
  return {x:cx-w/2,y:cy-h/2,w,h};
 }
 function paint(){if(view)svg.setAttribute('viewBox',`${view.x} ${view.y} ${view.w} ${view.h}`);updateScale();}
 let viewFrame=0;
 function applyView(){if(viewFrame)return;viewFrame=requestAnimationFrame(()=>{viewFrame=0;paint();if(!pointers.size&&!animation)updateLabels();});}
 function stopAnimation(){if(animation)cancelAnimationFrame(animation);animation=0;viewTarget=null;}
 function setView(target,animate=false){
  target=clampView(target);stopAnimation();
  if(!animate||!view||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches){view=target;applyView();return;}
  const from={...view},start=performance.now(),duration=380,fc=[from.x+from.w/2,from.y+from.h/2],tc=[target.x+target.w/2,target.y+target.h/2];viewTarget=target;
  const step=now=>{
   const k=Math.min(1,(now-start)/duration),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
   const w=from.w*Math.pow(target.w/from.w,e),h=w*target.h/target.w;
   view={x:fc[0]+(tc[0]-fc[0])*e-w/2,y:fc[1]+(tc[1]-fc[1])*e-h/2,w,h};paint();
   if(k<1)animation=requestAnimationFrame(step);else{animation=0;viewTarget=null;view=target;applyView();}
  };
  animation=requestAnimationFrame(step);
 }
 function fit(animate=false){
  const points=[[41.7557,-92.7257],[41.7448,-92.7162],[41.7557,-92.7162],[41.7448,-92.7257]].map(p=>project(...p));const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const r=size();if(!r.width||!r.height)return;const aspect=r.width/r.height;let w=Math.max(...xs)-Math.min(...xs)+90,h=Math.max(...ys)-Math.min(...ys)+70;if(w/h<aspect)w=h*aspect;else h=w/aspect;
  home={x:(Math.min(...xs)+Math.max(...xs)-w)/2,y:(Math.min(...ys)+Math.max(...ys)-h)/2,w,h};
  if(animate)setView({...home},true);else{stopAnimation();view={...home};applyView();}
 }
 // Screen area hidden by the open card: a side card on wide maps, a bottom sheet on phones.
 function coveredInsets(){
  const s=size(),ins={left:0,top:58,right:58,bottom:28},st=stage.getBoundingClientRect();
  for(const panel of [$('.explorer-detail'),$('.explorer-route')]){
   if(panel.hidden)continue;const r=panel.getBoundingClientRect();if(!r.width)continue;
   if(r.width<s.width*.6)ins.left=Math.max(ins.left,r.right-st.left+12);else ins.bottom=Math.max(ins.bottom,st.bottom-r.top+12);
  }
  return ins;
 }
 function focusOn(x,y,w,animate=true){
  const s=size();if(!s.width||!home)return;const ins=coveredInsets(),scale=s.width/w;
  setView({x:x-(ins.left+(s.width-ins.left-ins.right)/2)/scale,y:y-(ins.top+(s.height-ins.top-ins.bottom)/2)/scale,w,h:w*home.h/home.w},animate);
 }
 function fitBounds(latlngs,animate=true){
  const s=size();if(!s.width||!home||!latlngs.length)return;const pts=latlngs.map(p=>project(...p)),ins=coveredInsets();
  ins.left+=36;ins.right+=24;ins.top+=16;ins.bottom+=24;
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),dx=Math.max(60,Math.max(...xs)-Math.min(...xs)),dy=Math.max(60,Math.max(...ys)-Math.min(...ys));
  const aw=Math.max(80,s.width-ins.left-ins.right),ah=Math.max(60,s.height-ins.top-ins.bottom),scale=Math.min(aw/dx,ah/dy,s.width/170),w=s.width/scale;
  const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
  setView({x:cx-(ins.left+aw/2)/scale,y:cy-(ins.top+ah/2)/scale,w,h:w*home.h/home.w},animate);
 }
 function zoom(factor,anchor,animate=false){
  if(!view||!home)return;const base=viewTarget||view,w=Math.min(home.w*2,Math.max(130,base.w*factor)),h=w*home.h/home.w;
  const ax=anchor?.x??base.x+base.w/2,ay=anchor?.y??base.y+base.h/2;
  setView({x:ax-(ax-base.x)*w/base.w,y:ay-(ay-base.y)*h/base.h,w,h},animate);
 }
 function fling(v){
  stopAnimation();let last=performance.now(),vx=v.x,vy=v.y;const scale=scaleOf(view);
  const step=now=>{const dt=Math.min(32,now-last);last=now;const decay=Math.pow(.994,dt);vx*=decay;vy*=decay;
   if(Math.hypot(vx,vy)<.03){animation=0;applyView();return;}
   view=clampView({...view,x:view.x-vx*dt/scale,y:view.y-vy*dt/scale});paint();animation=requestAnimationFrame(step);};
  animation=requestAnimationFrame(step);
 }
 // ---- Drawing -----------------------------------------------------------
 function path(points,up=0){return points.map((p,i)=>{const [x,y]=project(...p);return `${i?'L':'M'}${x.toFixed(1)} ${(y-up).toFixed(1)}`;}).join(' ');}
 function polygon(points,up=0){return path(points,up)+'Z';}
 function shapePoints(s){if(!s?.latlngs)return [];const pts=s.latlngs;if(s.type==='rectangle'&&pts.length===2&&typeof pts[0][0]==='number'){const [a,b]=pts;return [a,[a[0],b[1]],b,[b[0],a[1]],a];}return typeof pts[0]?.[0]==='number'?pts:pts[0]||[];}
 const sameSpot=(a,b)=>a&&b&&Math.abs(a.lat-b.lat)<1e-7&&Math.abs(a.lng-b.lng)<1e-7;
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
  const streets=new Set();streetAnchors=[];
  for(const w of ways.filter(w=>w.kind==='road'&&w.name&&w.type!=='service')){if(streets.has(w.name))continue;const pts=w.points.filter(p=>p[0]>41.7448&&p[0]<41.7558&&p[1]>-92.726&&p[1]<-92.715);if(pts.length<2)continue;streets.add(w.name);const m=Math.floor(pts.length/2),a=project(...pts[Math.max(0,m-1)]),b=project(...pts[Math.min(pts.length-1,m)]),[x,y]=project(...pts[m]);let angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;if(angle>90)angle-=180;if(angle<-90)angle+=180;streetAnchors.push({name:w.name,x:(a[0]+b[0])/2||x,y:(a[1]+b[1])/2||y,angle});}
  const places=filtered().filter(p=>p.onCampus);for(const p of places){if(p.shape&&['parking','access','outdoors','sustainability','updates'].includes(group)&&p.shape.type!=='polymarker'){const pts=shapePoints(p.shape);if(pts.length>2)out+=`<path d="${polygon(pts)}" fill="${color(p)}" fill-opacity=".20" stroke="${color(p)}" stroke-width="1.5"/>`;}}
  for(const p of places){const positions=p.shape?.type==='polymarker'?p.shape.latlngs:[[p.lat,p.lng]];for(const pos of positions){const [x,y]=project(...pos);const active=selected?.id===p.id;out+=`<g class="scene-pin ${active?'active':''}" data-place="${p.id}" transform="translate(${x} ${y})"><title>${mapEscape(p.name)}</title>${active?'<circle class="halo" fill="#ac4935" fill-opacity=".2"/>':''}<circle class="hit" fill="transparent"/><circle class="dot" fill="${color(p)}" stroke="#fffaf0"/></g>`;}}
  if(navigation?.origin){
   const origin=navigation.origin,r=navigation.route;
   if(r&&!r.error&&!r.arrived){out+=`<path class="campus-route-casing" d="${path(r.points)}" fill="none" stroke="#ffffff" stroke-opacity=".9" stroke-linejoin="round" stroke-linecap="round"/><path class="campus-route-line" d="${path(r.points)}" fill="none" stroke="#2476b6" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;
    const connectors=[[[origin.lat,origin.lng],r.points[0]],[r.points.at(-1),[selected.lat,selected.lng]]];
    out+=connectors.map(points=>`<path class="campus-route-connector" d="${path(points)}" fill="none" stroke="#2476b6" stroke-width="2" stroke-dasharray="4 4"/>`).join('');
   }
  }
  if(userLocation&&!sameSpot(userLocation,navigation?.origin)){const [x,y]=project(userLocation.lat,userLocation.lng);out+=`<g class="campus-user-dot" transform="translate(${x} ${y})"><circle class="accuracy" r="${Math.max(8,userLocation.accuracy||0)}" fill="#2f80ed" fill-opacity=".13" stroke="#2f80ed" stroke-opacity=".4" vector-effect="non-scaling-stroke"/><circle class="dot" fill="#2f80ed" stroke="#ffffff"/><title>Your location</title></g>`;}
  if(navigation?.origin)out+=routeMarker(navigation.origin,'A','campus-origin','#2476b6');
  if(navigation&&selected)out+=routeMarker(selected,'B','campus-destination','#b4513e');
  out+='<g class="scene-labels"></g>';
  $('.scene-content').innerHTML=out;pinNodes=[...svg.querySelectorAll('.scene-pin')];
  stage.classList.toggle('picking',!!navigation?.picking);
  $('.explorer-compass span').style.transform=mode==='3d'?'rotate(-23deg)':'';
  updateScale();updateLabels();
 }
 function routeMarker(p,letter,cls,fill){const [x,y]=project(p.lat,p.lng);return `<g class="${cls}" transform="translate(${x} ${y})"><g class="route-pin-symbol"><circle r="12" fill="${fill}" stroke="white" stroke-width="2.5"/><text text-anchor="middle" y="4" fill="white" font-size="12" font-weight="700">${letter}</text><text class="route-pin-label" x="17" y="4" font-size="12" font-weight="700" fill="#182c37" stroke="white" stroke-width="3" paint-order="stroke">${mapEscape(p.name||'Your location')}</text></g><title>${letter}: ${mapEscape(p.name||'Your location')}</title></g>`;}
 // Keeps markers, strokes and hit targets the same size on screen at every zoom.
 function updateScale(){
  const scale=scaleOf(view);if(!scale)return;
  svg.querySelectorAll('.route-pin-symbol').forEach(g=>g.setAttribute('transform',`scale(${1/scale})`));
  svg.querySelectorAll('.campus-route-line').forEach(p=>p.setAttribute('stroke-width',5/scale));
  svg.querySelectorAll('.campus-route-casing').forEach(p=>p.setAttribute('stroke-width',9/scale));
  svg.querySelectorAll('.campus-route-connector').forEach(p=>{p.setAttribute('stroke-width',2.2/scale);p.setAttribute('stroke-dasharray',`${4/scale} ${4/scale}`);});
  svg.querySelectorAll('.campus-user-dot .dot').forEach(c=>{c.setAttribute('r',7/scale);c.setAttribute('stroke-width',2.5/scale);});
  const big=scale>1.6;
  for(const g of pinNodes){const active=g.classList.contains('active'),dot=g.querySelector('.dot');dot.setAttribute('r',(active?6:big?4:3)/scale);dot.setAttribute('stroke-width',(active?1.6:1)/scale);g.querySelector('.hit').setAttribute('r',11/scale);g.querySelector('.halo')?.setAttribute('r',16/scale);}
 }
 function updateLabels(){
  const layer=$('.scene-labels');if(!layer||!view)return;
  const scale=scaleOf(view);if(!scale)return;
  const size=11.5/scale,pad=6/scale,occupied=[],labels=[];
  const collides=box=>occupied.some(o=>box[0]<o[0]+o[2]&&box[0]+box[2]>o[0]&&box[1]<o[1]+o[3]&&box[1]+box[3]>o[1]);
  const visible=(x,y)=>x>=view.x&&x<=view.x+view.w&&y>=view.y&&y<=view.y+view.h;
  // Route endpoints and their names claim space first so nothing is drawn over them.
  const markers=[];if(navigation?.origin)markers.push(navigation.origin);if(navigation&&selected)markers.push(selected);
  for(const m of markers){const [x,y]=project(m.lat,m.lng),name=m.name||'Your location';occupied.push([x-14/scale,y-14/scale,(31+name.length*7)/scale,28/scale]);}
  if(userLocation){const [x,y]=project(userLocation.lat,userLocation.lng);occupied.push([x-9/scale,y-9/scale,18/scale,18/scale]);}
  // Busy views label fewer places: key landmarks first, buildings when zoomed, art and outdoor markers only in their own layers.
  const major=p=>p.groups.some(g=>['buildings','residences','athletics','services'].includes(g));
  const places=filtered().filter(p=>p.onCampus&&(p.id===selected?.id||keyPlaces.some(k=>p.name.includes(k))||(navigation?view.w<380&&major(p):view.w<650&&(group!=='places'||major(p)))));
  for(const p of places.filter(p=>!navigation||!markers.some(m=>mapDistance(p,m)<25)).sort((a,b)=>Number(b.id===selected?.id)-Number(a.id===selected?.id)||Number(keyPlaces.some(k=>b.name.includes(k)))-Number(keyPlaces.some(k=>a.name.includes(k))))){
   const [px,py]=project(p.lat,p.lng);if(!visible(px,py))continue;
   const label=p.name.replace('Humanities and Social Studies Center','Humanities & Social Studies').replace('Admission and Student Financial Services','Admission & Financial Services').replace('Bear Recreation and Athletic Center','Bear Athletic Center');
   const width=label.length*size*.54,y=py-size*.65,box=[px+pad,y-size,width,size+pad];
   if(box[0]+width>view.x+view.w)box[0]=px-width-pad;
   box[0]=Math.max(view.x+pad,Math.min(box[0],view.x+view.w-width-pad));
   if(collides(box))continue;
   occupied.push(box);labels.push(`<text class="scene-label${p.id===selected?.id?' selected':''}" style="font-size:${size}px;stroke-width:${3.5/scale}px" x="${box[0]}" y="${y}" data-place="${p.id}">${mapEscape(label)}</text>`);
  }
  const streetSize=9.5/scale;
  for(const s of streetAnchors){
   if(!visible(s.x,s.y))continue;const w=s.name.length*streetSize*.68,h=streetSize*1.3,rad=Math.abs(s.angle)*Math.PI/180;
   const bw=w*Math.cos(rad)+h*Math.sin(rad),bh=w*Math.sin(rad)+h*Math.cos(rad),box=[s.x-bw/2,s.y-bh/2,bw,bh];
   if(collides(box))continue;occupied.push(box);
   labels.push(`<text class="scene-street" text-anchor="middle" dominant-baseline="central" style="font-size:${streetSize}px;stroke-width:${3/scale}px;letter-spacing:${.8/scale}px" transform="translate(${s.x} ${s.y}) rotate(${s.angle.toFixed(1)})">${mapEscape(s.name)}</text>`);
  }
  layer.innerHTML=labels.join('');
 }
 // ---- Panels ------------------------------------------------------------
 function detail(p){
  const d=$('.explorer-detail');d.hidden=false;const source=mapEscape(p.source),categories=[...new Set(p.categories)].slice(0,3).join(' · ');
  const away=userLocation&&p.onCampus?Math.round(mapDistance(userLocation,p)):null;
  d.innerHTML=`<button class="explorer-detail-close" aria-label="Close place details">${explorerIcons.close}</button><small>${mapEscape(categories)}</small><h3>${mapEscape(p.name)}</h3>${away!==null?`<p class="explorer-away">${away<30?'You are here':`${away} m from you · straight line`}</p>`:''}${summaries[p.name]?`<p>${mapEscape(summaries[p.name])}</p>`:''}${p.address?`<p class="explorer-address">${mapEscape(p.address)}</p>`:''}${p.onCampus?'':`<p class="explorer-coordinate">${p.lat.toFixed(5)}, ${p.lng.toFixed(5)} · Beyond the campus view</p>`}${p.groups.includes('access')?'<p>College-listed accessibility feature. Check the official entry for current access details; this view does not certify an accessible route.</p>':''}${p.groups.includes('updates')?'<p>Advisory in the college map snapshot. Check the official entry for current dates and status.</p>':''}<div class="explorer-detail-links">${p.onCampus?`<button class="explorer-primary" data-navigate="${p.id}">${explorerIcons.walk}<span>Directions here</span></button>`:''}<a href="${source}" target="_blank" rel="noopener">Official details &#8599;</a>${p.links.length?`<a href="${mapEscape(p.links[0])}" target="_blank" rel="noopener">College page &#8599;</a>`:''}${p.onCampus?'':`<a href="https://www.openstreetmap.org/?mlat=${p.lat}&amp;mlon=${p.lng}#map=17/${p.lat}/${p.lng}" target="_blank" rel="noopener">Open in OpenStreetMap &#8599;</a>`}</div>`;
 }
 function select(id,{keepNavigation=false}={}){
  if(navigation?.origin&&!keepNavigation){const destination=CAMPUS_PLACES.find(p=>p.id===id);if(destination?.onCampus){selected=destination;useOrigin({...navigation.origin});listing();return;}}
  if(!keepNavigation){locationRequest++;navigation=null;$('.explorer-route').hidden=true;}
  const p=CAMPUS_PLACES.find(p=>p.id===id);if(!p)return;selected=p;listing();draw();detail(p);setDrawer(false);
  $('.explorer-results .selected')?.scrollIntoView({block:'nearest'});
  if(p.onCampus){const [x,y]=project(p.lat,p.lng);focusOn(x,y,Math.min(home.w,Math.max(330,Math.min(view?.w||550,550))));}else setView({...home},true);
 }
 const campusOrigins=()=>CAMPUS_PLACES.filter(p=>p.onCampus&&p.groups.some(g=>['buildings','residences','services','athletics','outdoors'].includes(g))).sort((a,b)=>a.name.localeCompare(b.name));
 function originSelect(n,origins){
  const own=n.origin&&!n.origin.id?mapEscape(n.origin.name||'Your location'):'Choose a starting place…';
  return `<div class="route-field"><span class="route-dot a" aria-hidden="true">A</span><select aria-label="Starting campus place"><option value="">${own}</option>${origins.map(p=>`<option value="${p.id}" ${n.origin?.id===p.id?'selected':''}>${mapEscape(p.name)}</option>`).join('')}</select><button type="button" class="route-locate ${n.busy?'busy':''}" data-location="current" aria-label="Use my location" title="Use my location" ${n.busy?'disabled':''}>${explorerIcons.locate}</button></div>`;
 }
 const panelHead=(kicker,title,closeLabel='Close directions')=>`<button class="sheet-handle" data-sheet aria-label="${navigation?.minimized?'Expand':'Minimize'} panel" aria-expanded="${!navigation?.minimized}"></button><div class="route-head"><div><small>${kicker}</small><h3>${mapEscape(title)}</h3></div><button class="explorer-detail-close" data-location="clear" aria-label="${closeLabel}">${explorerIcons.close}</button></div>`;
 function routePanel(){
  const panel=$('.explorer-route');if(!navigation){panel.hidden=true;stage.classList.remove('picking');return;}if(navigation.kind==='nearby'){nearbyPanel();return;}if(!selected){panel.hidden=true;return;}panel.hidden=false;$('.explorer-detail').hidden=true;
  const n=navigation;panel.classList.toggle('picking-start',!!n.picking);panel.classList.toggle('minimized',!!n.minimized&&!n.picking);
  if(n.picking){panel.innerHTML=`${panelHead('Set a starting pin','Mark '+n.pinLabel)}<p class="route-status">Tap the map to place A: ${mapEscape(n.pinLabel)}. It will be saved on this device as your own starting pin.</p><label class="pin-destination"><span class="route-dot b" aria-hidden="true">B</span><select aria-label="Route destination">${n.destinations.map(p=>`<option value="${p.id}" ${p.id===selected.id?'selected':''}>${mapEscape(p.name)}</option>`).join('')}</select></label><button class="explorer-secondary" data-location="center">Use map center as starting point</button><p class="route-privacy">Drag or zoom so the crosshair is on your spot. Your pin is not a verified college entrance.</p>`;return;}
  const r=n.route,ok=r&&!r.error,origins=campusOrigins(),steps=ok&&!r.arrived?explorerSteps(r,selected.name):[];
  const canSwap=!!n.origin?.id&&selected.onCampus,wide=size().width>760;
  panel.innerHTML=`${panelHead('Walking directions',selected.name)}${ok?`<div class="route-summary"><strong class="route-estimate">${r.arrived?'You are near this place':`${r.minutes} min`}</strong>${r.arrived?'':`<span>${r.meters} m · approximate walk</span>`}</div><p class="route-origin-name">From ${mapEscape(n.origin.name||'your location')}${n.origin.accuracy?` · accuracy ±${Math.round(n.origin.accuracy)} m`:''}</p>`:''}<p class="route-status" role="status">${mapEscape(n.message||'')}</p><div class="route-endpoints">${originSelect(n,origins)}${canSwap?`<button type="button" class="route-swap" data-route-swap aria-label="Swap start and destination" title="Swap start and destination">${explorerIcons.swap}</button>`:''}<div class="route-field"><span class="route-dot b" aria-hidden="true">B</span><select aria-label="Route destination">${origins.map(p=>`<option value="${p.id}" ${p.id===selected.id?'selected':''}>${mapEscape(p.name)}</option>`).join('')}</select></div></div>${n.pinLabel?`<div class="route-pin-tools"><button class="explorer-secondary" data-location="repin">Move ${mapEscape(n.pinLabel)} pin</button><span class="route-privacy">Your starting pin${n.savedPin?' · saved on this device':' · not saved'}</span></div>`:''}${steps.length?`<details class="route-notes" ${wide?'open':''}><summary>${steps.length} steps</summary><ol class="route-steps">${steps.map(s=>`<li><span class="step-icon">${explorerIcons[s.icon]||explorerIcons.straight}</span><span class="step-text">${mapEscape(s.text)}${s.stairs?' <em>(stairs)</em>':''}</span><small>${s.meters?`${s.meters} m`:''}</small></li>`).join('')}</ol><p class="route-disclaimer">Approximate path preview from mapped paths. Dotted ends connect to place markers, not verified entrances. Follow posted signs; closures and accessibility are not verified.</p></details>`:''}${ok?'':'<p class="route-privacy">Location stays in this tab. You can pick a campus starting place without sharing it.</p>'}`;
 }
 function fitRoute(animate=true){
  if(!navigation?.origin||!selected||!home)return;
  fitBounds([...(navigation.route?.points||[]),[navigation.origin.lat,navigation.origin.lng],[selected.lat,selected.lng]],animate);
 }
 function useOrigin(origin){
  if(!navigation||(!selected&&navigation.kind!=='nearby'))return;
  navigation.picking=false;navigation.busy=false;navigation.origin=null;navigation.route=null;if(navigation.kind==='nearby')navigation.matches=[];
  if(!withinCampusView(origin)){navigation.message='Your location is outside this campus map. Choose a campus starting place below.';routePanel();draw();return;}
  if(origin.accuracy>100){navigation.message='Location accuracy is too low for campus directions. Try again outdoors or choose a starting place.';routePanel();draw();return;}
  if(!origin.custom){navigation.pinLabel=null;navigation.savedPin=false;}
  navigation.origin=origin;
  if(navigation.kind==='nearby'){navigation.matches=nearestCampusPlaces(origin,group,query);navigation.message=`Near ${origin.name||'your location'} · straight-line distances`;routePanel();draw();const [x,y]=project(origin.lat,origin.lng);focusOn(x,y,Math.min(home.w,650));return;}
  navigation.route=campusWalkingRoute(origin,selected);navigation.message=navigation.route.error||'';
  routePanel();draw();fitRoute();
 }
 function locate(){
  if(!navigation||(!selected&&navigation.kind!=='nearby'))return;
  const request=++locationRequest;navigation.busy=true;navigation.message='Allow location access in your browser, or choose a campus starting place.';routePanel();
  const fail=message=>{if(request!==locationRequest||!navigation)return;locationRequest++;navigation.busy=false;navigation.message=message;routePanel();};
  if(!navigator.geolocation){fail('Location is unavailable in this browser. Choose a campus starting place.');return;}
  if(recentLocation&&Date.now()-recentLocation.time<60000){useOrigin(recentLocation);return;}
  const timer=setTimeout(()=>fail('Location is taking too long. Try again or choose a campus starting place.'),15000);
  navigator.geolocation.getCurrentPosition(position=>{clearTimeout(timer);if(request!==locationRequest||!navigation)return;const origin={lat:position.coords.latitude,lng:position.coords.longitude,accuracy:position.coords.accuracy,name:'Your current location',time:Date.now()};recentLocation=withinCampusView(origin)&&origin.accuracy<=100?origin:null;if(recentLocation)userLocation=origin;useOrigin(origin);},error=>{clearTimeout(timer);fail(error.code===1?'Location permission was not granted. Choose a campus starting place or allow location in browser settings.':'Could not get a reliable location. Try again or choose a campus starting place.');},{enableHighAccuracy:true,timeout:12000,maximumAge:30000});
 }
 function toast(message){const t=$('.explorer-toast');t.textContent=message;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true;},3800);}
 // Map-only "where am I": shows a blue dot without starting directions. Position stays in memory.
 function locateMe(){
  const button=$('.explorer-locate'),token=++locateToken;
  const show=origin=>{if(token!==locateToken)return;button.classList.remove('busy');
   if(!withinCampusView(origin)){toast('You appear to be outside the campus map.');return;}
   if(origin.accuracy>100){toast('Location accuracy is too low to place you on campus. Try again outdoors.');return;}
   userLocation=origin;recentLocation=origin;button.classList.add('active');draw();if(selected&&!$('.explorer-detail').hidden)detail(selected);
   const [x,y]=project(origin.lat,origin.lng);focusOn(x,y,Math.min(view?.w||520,520));toast(`Showing your location · accuracy ±${Math.round(origin.accuracy)} m`);};
  if(recentLocation&&Date.now()-recentLocation.time<60000){show(recentLocation);return;}
  if(!navigator.geolocation){toast('Location is unavailable in this browser.');return;}
  button.classList.add('busy');
  navigator.geolocation.getCurrentPosition(p=>show({lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy,name:'Your current location',time:Date.now()}),error=>{if(token!==locateToken)return;button.classList.remove('busy');toast(error.code===1?'Location permission was not granted. You can allow it in browser settings.':'Could not get a reliable location. Try again.');},{enableHighAccuracy:true,timeout:12000,maximumAge:30000});
 }
 function setLayer(id){group=id;element.querySelectorAll('[data-layer]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.layer===group)));element.querySelector(`[data-layer="${group}"]`)?.scrollIntoView({block:'nearest',inline:'nearest'});}
 function startNavigation(id,start=null,override=null){
  query='';const destination=CAMPUS_PLACES.find(p=>p.id===id);$('.explorer-search input').value='';setLayer(destination?.groups.some(g=>['buildings','residences','services','athletics','outdoors','art'].includes(g))?'places':destination?.groups[0]||'all');
  select(id);if(!selected)return;if(override)selected={...selected,lat:override.lat,lng:override.lng};navigation={origin:null,route:null,busy:false,message:''};
  if(!selected.onCampus){navigation.message='This destination is beyond the campus walking map. Its location and official details are available in the place list.';routePanel();return;}
  if(start?.custom){navigation.pinLabel=start.name;navigation.savedPin=true;navigation.destinations=[selected];}
  routePanel();if(start)useOrigin({...start,name:start.name});else{const [x,y]=project(selected.lat,selected.lng);focusOn(x,y,Math.min(home.w,550));locate();}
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
  query=options.filter||'';$('.explorer-search input').value=query;setLayer(options.group||'places');
  if(options.mode&&options.mode!==mode){mode=options.mode;showHint();}
  element.querySelectorAll('[data-mode]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.mode===mode)));
  draw();listing();fit();setDrawer(!!options.showList);
 }
 function nearby(options={}){explore(options);navigation={kind:'nearby',matches:[],origin:null,busy:false,message:'Choose a starting place or share your location.'};routePanel();if(options.anchor)useOrigin(options.anchor);else locate();}
 function nearbyPanel(){
  const n=navigation,panel=$('.explorer-route');panel.classList.remove('picking-start');panel.classList.toggle('minimized',!!n.minimized);panel.hidden=false;$('.explorer-detail').hidden=true;
  const title=MAP_GROUPS.find(g=>g[0]===group)?.[1]||'Places';
  panel.innerHTML=`${panelHead('Nearby on campus',title)}<p class="route-status" role="status">${mapEscape(n.message)}</p>${n.matches?.length?`<div class="nearby-places">${n.matches.map((p,i)=>`<button data-nearby-place="${p.id}"><b>${i+1}</b><span>${mapEscape(p.name)}</span><small>${p.distance} m &#8250;</small></button>`).join('')}</div>`:''}<div class="route-endpoints">${originSelect(n,campusOrigins())}</div>`;
 }
 function closeRoute(){locationRequest++;navigation=null;$('.explorer-route').hidden=true;draw();if(selected)detail(selected);}
 function showHint(){const hint=$('.explorer-hint');hint.textContent=mode==='3d'?'Illustrative heights · Actual mapped footprints':'Drag to explore · Pinch, scroll or double-tap to zoom';hint.classList.remove('faded');clearTimeout(hintTimer);hintTimer=setTimeout(()=>hint.classList.add('faded'),4500);}
 // ---- Events ------------------------------------------------------------
 element.addEventListener('change',e=>{
  if(e.target.matches('[aria-label="Route destination"]')&&navigation){selected=CAMPUS_PLACES.find(p=>p.id===e.target.value);if(navigation.origin)useOrigin({...navigation.origin});else draw();return;}
  if(e.target.matches('[aria-label="Starting campus place"]')){const p=CAMPUS_PLACES.find(p=>p.id===e.target.value);if(p){locationRequest++;useOrigin({...p,name:p.name});}}
 });
 // Opening or closing the step list changes the sheet height, so keep the whole route in view.
 element.addEventListener('toggle',e=>{if(e.target.matches?.('.route-notes'))fitRoute();},true);
 const search=$('.explorer-search input');
 search.addEventListener('input',e=>{query=e.target.value.trim().toLowerCase();listing();draw();if(query)setDrawer(true);});
 search.addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();const first=filtered()[0];if(first){select(first.id);search.blur();}}
  if(e.key==='Escape'&&search.value){e.preventDefault();e.stopPropagation();search.value='';query='';listing();draw();}
 });
 element.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(!$('.explorer-route').hidden&&navigation){e.preventDefault();closeRoute();}
  else if(!$('.explorer-detail').hidden){e.preventDefault();$('.explorer-detail').hidden=true;selected=null;draw();listing();}
  else if(element.classList.contains('show-places')){e.preventDefault();setDrawer(false);}
 });
 element.addEventListener('click',e=>{
  const place=e.target.closest('[data-place]');if(place&&svg.contains(place))return;// map taps are handled by the pointer handlers
  if(place&&!navigation?.picking){select(place.dataset.place);return;}const b=e.target.closest('button');if(!b)return;
  if(b.dataset.mode&&b.dataset.mode!==mode){mode=b.dataset.mode;element.querySelectorAll('[data-mode]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));showHint();draw();fit();if(selected?.onCampus){select(selected.id,{keepNavigation:true});if(navigation){$('.explorer-detail').hidden=true;fitRoute(false);}}}
  if(b.dataset.layer){setLayer(b.dataset.layer);draw();listing();if(!view)fit();}
  if(b.dataset.zoom){if(b.dataset.zoom==='home'){locationRequest++;navigation=null;$('.explorer-route').hidden=true;selected=null;$('.explorer-detail').hidden=true;draw();listing();fit(true);}else zoom(b.dataset.zoom==='in'?.6:1.65,null,true);}
  if(b.hasAttribute('data-locate'))locateMe();
  if(b.classList.contains('explorer-list-toggle'))setDrawer(!element.classList.contains('show-places'));
  if(b.classList.contains('explorer-detail-close')&&!b.dataset.location){$('.explorer-detail').hidden=true;selected=null;draw();listing();}
  if(b.hasAttribute('data-sheet')&&navigation){navigation.minimized=!navigation.minimized;routePanel();if(navigation.origin&&navigation.kind!=='nearby')fitRoute();}
  if(b.hasAttribute('data-route-swap')&&navigation?.origin?.id){const from=selected,to=CAMPUS_PLACES.find(p=>p.id===navigation.origin.id);if(to){selected=to;locationRequest++;useOrigin({...from,name:from.name});}}
  if(b.dataset.nearbyPlace){const destination=navigation?.matches?.find(p=>p.id===b.dataset.nearbyPlace),origin=navigation?.origin;if(destination)startNavigation(destination.id,origin,destination);}
  if(b.dataset.navigate)startNavigation(b.dataset.navigate);
  if(b.dataset.location==='repin'){locationRequest++;navigation.picking=true;navigation.origin=null;navigation.route=null;navigation.destinations=navigation.destinations||[selected];routePanel();draw();}
  if(b.dataset.location==='center')pinAt(view.x+view.w/2,view.y+view.h/2);
  if(b.dataset.location==='current')locate();
  if(b.dataset.location==='clear')closeRoute();
  if(b.classList.contains('explorer-info')){locationRequest++;navigation=null;$('.explorer-route').hidden=true;const d=$('.explorer-detail');d.hidden=false;d.innerHTML=`<button class="explorer-detail-close" aria-label="Close place details">${explorerIcons.close}</button><small>Map sources</small><h3>About this campus view</h3><p>${CAMPUS_META.locations} public locations across ${CAMPUS_META.categoryCount} college map categories. ${CAMPUS_META.onCampus} are in the campus area; the others remain searchable.</p><p>Snapshot: ${mapEscape(updated)}. Names, coordinates, parking, art, outdoor areas and access markers come from Grinnell's official map. Building footprints, streets and paths come from OpenStreetMap.</p><p>3D is an illustrative extrusion, not a measured building model. No indoor floor plans or live closures are provided. Walking previews use mapped paths and are not verified step-free routes.</p><div class="explorer-detail-links"><a href="https://www.grinnell.edu/campus-life/grinnell/maps" target="_blank" rel="noopener">Official campus map</a><a href="https://www.grinnell.edu/accessibility-map" target="_blank" rel="noopener">Official accessibility map</a><a href="/campus-geometry.js" target="_blank" rel="noopener">OSM geometry · ODbL</a></div>`;draw();}
 });
 const toScene=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
 svg.addEventListener('wheel',e=>{e.preventDefault();$('.explorer-hint').classList.add('faded');stopAnimation();zoom(Math.exp(Math.max(-100,Math.min(100,e.deltaY))*(e.ctrlKey?.01:.002)),toScene(e));},{passive:false});
 const midpoint=a=>({x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2}),spread=a=>Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);
 function newGesture(place=null,pinched=false){return {view:{...view},points:[...pointers.values()],scale:scaleOf(view),place,pinched};}
 svg.addEventListener('pointerdown',e=>{
  if(!view)return;stopAnimation();svg.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});dragged=false;moves=[{t:performance.now(),x:e.clientX,y:e.clientY}];
  $('.explorer-hint').classList.add('faded');if(element.classList.contains('show-places'))setDrawer(false);
  gesture=newGesture(pointers.size===1?e.target.closest('[data-place]')?.dataset.place:null,pointers.size>1||gesture?.pinched);
 });
 svg.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId)||!gesture)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const ps=[...pointers.values()];
  if(ps.length===2&&gesture.points.length===2){
   // Pinch zooms around the fingers and follows them as they move.
   const rect=svg.getBoundingClientRect(),m0=midpoint(gesture.points),m1=midpoint(ps),f=spread(gesture.points)/Math.max(1,spread(ps));
   const w=Math.min(home.w*2,Math.max(130,gesture.view.w*f)),h=w*home.h/home.w,s1=size().width/w;
   const sx=gesture.view.x+(m0.x-rect.left)/gesture.scale,sy=gesture.view.y+(m0.y-rect.top)/gesture.scale;
   view=clampView({x:sx-(m1.x-rect.left)/s1,y:sy-(m1.y-rect.top)/s1,w,h});dragged=true;
  }else if(ps.length===1){
   const dx=ps[0].x-gesture.points[0].x,dy=ps[0].y-gesture.points[0].y;if(Math.hypot(dx,dy)>5)dragged=true;
   view=clampView({...gesture.view,x:gesture.view.x-dx/gesture.scale,y:gesture.view.y-dy/gesture.scale});
   const now=performance.now();moves.push({t:now,x:e.clientX,y:e.clientY});while(moves.length>2&&now-moves[0].t>100)moves.shift();
  }
  applyView();
 });
 function velocity(){const now=performance.now(),last=moves.at(-1),first=moves[0];if(!last||!first||now-last.t>60)return null;const dt=last.t-first.t;if(dt<12)return null;const v={x:(last.x-first.x)/dt,y:(last.y-first.y)/dt};return Math.hypot(v.x,v.y)>.25?v:null;}
 const end=e=>{
  if(!pointers.has(e.pointerId))return;
  const tapped=!dragged&&e.type==='pointerup'&&gesture?.place,pinched=!!gesture?.pinched;
  pointers.delete(e.pointerId);
  if(!dragged&&e.type==='pointerup'&&navigation?.picking){pinAt(...(p=>[p.x,p.y])(toScene(e)));dragged=true;}
  else if(tapped)select(tapped);
  else if(!dragged&&e.type==='pointerup'&&!pinched&&!pointers.size){
   const now=performance.now();
   if(lastTap&&now-lastTap.t<320&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<30){lastTap=null;zoom(.5,toScene(e),true);}else lastTap={t:now,x:e.clientX,y:e.clientY};
  }
  if(!pointers.size){const v=dragged&&!pinched&&e.type==='pointerup'?velocity():null;gesture=null;if(v)fling(v);else applyView();}
  else gesture=newGesture(null,true);
  setTimeout(()=>dragged=false,0);
 };
 svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
 svg.addEventListener('keydown',e=>{
  if(e.key==='+'||e.key==='='){e.preventDefault();zoom(.6,null,true);}
  if(e.key==='-'||e.key==='_'){e.preventDefault();zoom(1.65,null,true);}
  if(e.key==='Home'){e.preventDefault();fit(true);}
  if(e.key.startsWith('Arrow')){e.preventDefault();const d=view.w*.1;setView({...view,x:view.x+(e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0),y:view.y+(e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0)});}
 });
 new ResizeObserver(entries=>{
  const r=entries[0].contentRect;stageSize={width:r.width,height:r.height};
  if(stage.clientWidth&&stage.clientHeight){stopAnimation();const old=view&&{...view};fit();if(old){const h=old.w*home.h/home.w;view=clampView({...old,y:old.y+(old.h-h)/2,h});applyView();}}
 }).observe(stage);
 showHint();draw();listing();fit();
 const api={resize:()=>{stageSize={width:0,height:0};if(!view)fit();showHint();},startNavigation,pickStart,explore,nearby};explorerInstances.set(element,api);return api;
}
