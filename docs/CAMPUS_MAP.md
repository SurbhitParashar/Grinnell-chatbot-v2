# Campus explorer: sources, coverage, and maintenance

## Interaction (December 2026)

**Moving the map**
- Drag to pan; a fast drag keeps gliding.
- Pinch zooms around your fingers.
- Scroll, double-tap or double-click, or use + and − to zoom.
- The frame button returns to the whole campus.
- Camera moves are eased unless the device asks for reduced motion.
- Keyboard: arrows pan, +/− zoom, Home resets, and Escape closes the open card or list.

**Finding and opening places**
- Search highlights matches, and Enter opens the first result.
- A selected place is centered in the area the card leaves visible.

**Directions**
- The directions card shows the walking time first, then the start (A) and destination (B) pickers.
- Next to A, the target button uses your location.
- The swap button appears when A is a campus place.
- The step list derives left and right turns from the bearing change between mapped path segments. Turns inside one long unnamed path are split at sharp bends.
- On phones the card is a bottom sheet. Its handle minimizes it to the time summary.

**Showing your location**
- "Show my location" places a blue dot with an accuracy ring without starting directions. The position is kept only in memory.


User-defined starting pins: an unknown starting name with a known destination opens a map picker. Tap/click or use the map center after panning. The destination selector handles library ambiguity. Named coordinates persist only in browser localStorage (`persona-campus-start-pins`); they are user-selected, not official landmarks. Move pin edits them. A/B endpoints stay labeled in 2D/3D; routes fit above the directions panel. Browser location remains separate and is not persisted by this feature.

Prepared 19 October 2026. The Map tab is a custom geographic SVG map, not an iframe or a copy of Concept3D's rendered map artwork. Chat's smaller inline maps still use Leaflet/OpenStreetMap tiles.

## What was compared

- Grinnell Maps and Directions: https://www.grinnell.edu/campus-life/grinnell/maps
- The official interactive map linked there: https://map.concept3d.com/?id=1232
- The college accessibility map: https://www.grinnell.edu/accessibility-map (the same map, with accessibility layers selected).
- Visitor access guidance: https://www.grinnell.edu/about/leadership/offices-services/accessibility-disability/visitors
- HSSC: https://www.grinnell.edu/spaces/humanities-social-studies-center
- Renfrow Hall: https://www.grinnell.edu/campus-life/grinnell/renfrow
- Older campus-plan, residence-plan, and tree-map search results were considered historical context. Their old building labels, planned construction, and tree inventories were not treated as current campus geometry. The current public map is the location authority for this version.

## Coverage

The public visible category tree yielded 36 categories and 290 unique location records (deduplicated by official marker ID). Of these, 274 are in the campus/neighborhood extent and 16 are off campus. These are map records, not 290 separate buildings: the set includes parking, entrances, restrooms, outdoor art, natural areas, services and advisories. An entrance record can contain many points; these individual points are preserved and rendered.

Layers: academic/administrative buildings, residences, athletics, student/visitor services, outdoor spaces, art, parking, accessibility, restrooms and facilities, sustainability, and map advisories. The default Campus layer shows the main destinations; Everything and the individual layers expose the remaining records. The college's public names and coordinates are retained. Addresses and college-page links are extracted where the official entry supplies them. Descriptions are concise, independently written orientation notes for selected major landmarks, not copied source articles.

Building footprints, public roads, footpaths, service roads and recreation polygons come from an OpenStreetMap geographic extract. It contains 2,532 ways, including 426 building footprints in the surrounding area. These include neighboring town buildings, not exclusively college-owned property. The two datasets remain separate modules.

The campus view has a bounded main-campus overview, search, clickable markers, scalable labels, pan, pinch, keyboard controls, zoom/reset, layer filters, a desktop place list, a phone Places drawer, and detail cards. Off-campus records are searchable and link to external directions rather than pretending this campus-scale scene covers remote sites. Directions now stay inside the app; see the chat navigation section below.

## 2D and 3D

2D uses geographic coordinates in a local projection. The 3D button applies an angled projection and uniform illustrative extrusion to the mapped footprints. Heights, roof forms, facade details, building ownership styling, and construction completion are not surveyed. It is a 3D-style campus illustration, not a measured digital twin. This limitation is stated in the map and source-information panel.

The map is a dated snapshot, not a live facilities feed. Accessibility markers reproduce college-listed locations; they do not guarantee an accessible route or currently open entrance. Construction entries are explicitly identified as snapshot advisories and link to the official entry for current status. No interior floor plans or room-level routing were collected.

## Files and refresh

- campus-explorer.js: map rendering and controls.
- campus-landmarks.js: factual public location snapshot and per-record source links.
- campus-geometry.js: OSM extract, distributed under ODbL 1.0. Attribution and a data-download link are visible in the map. License: https://www.openstreetmap.org/copyright
- mvp-map.js: full-map explorer dispatch, existing inline Leaflet map.
- scripts/fetch-campus-map.mjs: optional public snapshot refresh. Discovers the public web client's API parameter in memory, follows only visible/non-private/non-restricted categories, caches records locally. No account sign-in or secret is used or saved.
- scripts/prepare-campus-map.py: converts research cache into the two frontend modules. Prepared output is tracked; raw cache under artifacts/map-research is ignored.

To refresh, run `node scripts/fetch-campus-map.mjs`, then `python scripts/prepare-campus-map.py`. Review category changes, sources, and geographic coverage before publishing. Network failure stops refresh; do not publish partial data. Refresh and packaging are deliberately manual, not a background scraper.

The deployed static site includes all geometry and location records, so the full campus map does not need live tiles or a map API key to render after its files load. Source links need internet; location acquisition depends on browser/device services. No copied photographs, Concept3D tiles, or branded map artwork are bundled.

## Validation

14 browser tests passed, then all four dedicated map tests passed after adding two-finger touch coverage: map search, 2D/3D switching, official links, address display, accessibility multi-point geometry, off-campus behavior, empty searches, pointer selection, zoom/keyboard controls, and existing chat/calendar/voice regressions. Phone and desktop screenshots reviewed. Expo HTML bundle updated; no new APK was built. Mobile gestures use Pointer Events; physical-device testing remains separate from browser emulation.


## Chat-to-map navigation - 19 October 2026

Location questions such as "where is Burling Library", "take me to JRC", and "directions from Noyce to Burling" now open the selected destination in the Map tab. Ambiguous names such as "the library" offer choices. Informational answers and calendar event cards can also include internal directions buttons.

The browser requests location access only after a directions action. If permission is already granted, a recent usable position can be reused for up to one minute. No position is written to localStorage, sent to the app server, or submitted to a routing provider. Coordinates remain in tab memory. This is a current-position route preview, not continuous GPS tracking or spoken turn-by-turn navigation.

Denied, unavailable, timed-out, inaccurate (>100 m), or outside-campus positions show a campus starting-place selector. A named starting place in chat avoids a GPS request. Switching destinations or choosing a manual start invalidates an outstanding location result.

campus-navigation.js matches names/aliases and computes a shortest weighted path over connected OpenStreetMap ways in the bundled snapshot. Roads receive a higher weight than paths. Known private/no-access/customer-only ways are excluded unless explicit pedestrian access allows use. The data builder retains this derived walking-permission flag. Endpoint connectors can be up to 85 m and are dotted because building-centre markers are not surveyed entrances. The UI identifies the route as approximate; real closures, path conditions, step-free access, and building access remain unverified. Routes that cannot be connected are not invented. Estimates use 75 m/min walking speed.

Five browser cases cover permitted/denied/inaccurate/far-away location, ambiguous names, a named starting place, and the internal Directions action. Unit checks verify alias matching, calendar/negation exclusions, connected allowed route edges, and off-campus refusal. Physical GPS testing remains pending.


### Broader chat map questions

campusMapQuestion handles map perspective changes, category searches, named-landmark and current-location proximity searches, construction advisories, accessibility requests, and indoor-routing limits. Nearby results are ranked by straight-line distance, labeled accordingly, and can open internal walking previews. Accessibility multi-point entries use the actual nearest point for the selected preview. See MAP_QUESTIONS.md for example coverage. About includes map question suggestions. Unknown/live conditions are not invented. Verification: 22 browser tests and 3 routing/question tests passed. Route strokes are scaled explicitly to remain visible in the SVG viewport.
