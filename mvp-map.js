import { mountCampusExplorer } from './campus-explorer.js';
const campusMaps = new WeakMap();
export function mountCampusMap(element) {
  if(element.id==='full-map'){mountCampusExplorer(element);return;}
  if(campusMaps.has(element)){requestAnimationFrame(()=>campusMaps.get(element).invalidateSize());return;}
  if(!window.L){element.textContent='Map could not load. Use the official campus map link above.';return;}
  const map=window.L.map(element,{scrollWheelZoom:false}).setView([41.7494,-92.7205],16);
  campusMaps.set(element,map);
  const tiles=window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'}).addTo(map);
  const reset=window.L.control({position:'topright'});
  reset.onAdd=()=>{const button=window.L.DomUtil.create('button','map-reset');button.textContent='Campus';button.title='Return to Grinnell campus';window.L.DomEvent.disableClickPropagation(button);button.onclick=()=>map.setView([41.7494,-92.7205],16);return button;};reset.addTo(map);
  let failure;
  tiles.on('tileerror',()=>{if(failure)return;failure=window.L.control({position:'bottomleft'});failure.onAdd=()=>{const note=window.L.DomUtil.create('div','map-error');note.textContent='Some map tiles are unavailable. Check your connection.';return note;};failure.addTo(map);});
  new ResizeObserver(()=>map.invalidateSize()).observe(element);
}
