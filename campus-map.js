import { campusPlaces, walkingRoute } from './map-data.js';

const mapEscape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function createCampusMap(container, onAsk) {
  let campus = '', selected = 'orientation', origin = 'gate', category = 'All', search = '', routing = false;
  function render() {
    const places = campusPlaces(campus);
    const place = places.find(p => p.id === selected);
    const route = walkingRoute(places, origin, selected);
    const visible = places.filter(p => (category === 'All' || p.category === category) && `${p.name} ${p.short} ${p.description}`.toLowerCase().includes(search.toLowerCase()));
    const path = route.points.map(p => p.join(',')).join(' ');
    container.innerHTML = `<div class="map-heading"><div><div class="eyebrow">A LITTLE DIRECTION GOES A LONG WAY</div><h1>Find your place<span class="accent">.</span></h1><p>${mapEscape(campus || 'Northbridge · Main Campus')} <span class="map-demo">ILLUSTRATIVE MAP</span></p></div><button class="map-chat-back" id="map-back">← Back to chat</button></div>
      <div class="map-search-row"><input type="search" id="map-search" value="${mapEscape(search)}" placeholder="Search library, coffee, orientation…" aria-label="Search campus places" /><span class="map-north">N ↑</span></div>
      <div class="map-filters" aria-label="Filter map places">${['All', 'Events', 'Food', 'Study', 'Essentials'].map(c => `<button data-map-filter="${c}" aria-pressed="${c === category}" class="${c === category ? 'selected' : ''}">${c}</button>`).join('')}</div>
      <div class="campus-map-canvas" aria-label="Illustrative campus map. Select a place to see details and a sample walking route.">
        <svg class="map-paths" viewBox="0 0 600 440" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="map-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M 20 0 L 0 0 0 20" fill="none" stroke="#ffffff04" stroke-width="1"/></pattern></defs><rect width="600" height="440" fill="url(#map-grid)"/><rect x="245" y="10" width="110" height="90" rx="25" fill="#303d29"/><rect x="205" y="210" width="55" height="100" rx="20" fill="#303d29"/><rect x="370" y="310" width="130" height="90" rx="25" fill="#303d29"/><path d="M300 420V40 M110 60H490 M110 160H490 M110 270H490 M110 350H300" stroke="#454b3b" stroke-width="18" fill="none" stroke-linecap="round"/><path d="M300 420V40 M110 60H490 M110 160H490 M110 270H490 M110 350H300" stroke="#777b593d" stroke-width="1" stroke-dasharray="4 5" fill="none"/>${routing ? `<polyline points="${path}" fill="none" stroke="#edb299" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${route.from.x}" cy="${route.from.y}" r="10" fill="#b3c8aa" stroke="#1a2117" stroke-width="4"/>` : ''}<text x="300" y="37" text-anchor="middle" fill="#849474" font-size="10" letter-spacing="2">CAMPUS GARDEN</text><text x="435" y="360" text-anchor="middle" fill="#849474" font-size="10" letter-spacing="2">EAST LAWN</text></svg>
        ${places.map(p => `<button class="map-marker ${p.id === selected ? 'is-selected' : ''} ${visible.includes(p) ? '' : 'is-filtered'}" style="left:${p.x / 6}%;top:${p.y / 4.4}%" data-map-place="${p.id}" aria-label="${mapEscape(p.name)}" aria-pressed="${p.id === selected}" ${visible.includes(p) ? '' : 'hidden'}><span>${p.symbol}</span><small>${p.short}</small></button>`).join('')}
        <div class="map-key"><span></span> Walking paths <span></span> Green spaces</div>
      </div>
      <p class="map-disclaimer">Sample layout, not GPS or a real college map. Routes and walking times are simulated.</p>
      ${visible.length ? '' : '<p class="map-empty" role="status">No places match. Try another search or select All.</p>'}
      <div class="map-place-card"><div class="map-place-symbol">${place.symbol}</div><div class="map-place-info"><span class="event-category">${place.category.toUpperCase()}</span><h2>${mapEscape(place.name)}</h2><p>${place.description}</p><small>${place.hours}</small></div></div>
      <div class="map-route-controls"><label>Start from<select id="map-origin">${places.map(p => `<option value="${p.id}" ${p.id === origin ? 'selected' : ''}>${mapEscape(p.name)}</option>`).join('')}</select></label><button class="primary-button" id="map-directions">${routing ? 'Update route' : 'Show walking route'} ↗</button></div>
      ${routing ? `<div class="map-route-summary" role="status"><strong>${route.meters ? `About ${route.minutes} min · ${route.meters} demo meters` : 'You’re already at this place'}</strong><p>${route.meters ? `From ${mapEscape(route.from.name)}, ${route.from.y === route.to.y ? 'follow the connecting path' : 'join the central walkway, then follow the highlighted path'} to ${mapEscape(route.to.name)}.` : 'Choose a different starting point to preview a route.'}</p><small>Manually selected starting point · no live location tracking</small></div>` : ''}
      <button class="map-ask-button" data-map-ask="${mapEscape(place.query)}">Ask Persona about this place ↗</button>`;
  }
  container.addEventListener('click', event => {
    const marker = event.target.closest('[data-map-place]');
    if (marker) { selected = marker.dataset.mapPlace; render(); }
    const filter = event.target.closest('[data-map-filter]');
    if (filter) { category = filter.dataset.mapFilter; render(); }
    if (event.target.closest('#map-directions')) { routing = true; render(); }
    const ask = event.target.closest('[data-map-ask]');
    if (ask) onAsk(ask.dataset.mapAsk);
  });
  container.addEventListener('change', event => { if (event.target.id === 'map-origin') { origin = event.target.value; render(); } });
  container.addEventListener('input', event => {
    if (event.target.id !== 'map-search') return;
    search = event.target.value;
    const position = event.target.selectionStart;
    render(); const input = container.querySelector('#map-search'); input.focus();
    try { input.setSelectionRange(position, position); } catch { /* Search input selection varies by browser. */ }
  });
  return { show(nextCampus, placeId) { campus = nextCampus; if (placeId && campusPlaces(campus).some(p => p.id === placeId)) { selected = placeId; routing = true; category = 'All'; search = ''; } render(); } };
}
