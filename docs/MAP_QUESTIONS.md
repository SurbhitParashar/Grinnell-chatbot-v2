# Map questions you can ask

These use the official landmark snapshot and the app's own map. They do not require an LLM or a paid map API.

| What you want | Example questions | What happens |
| --- | --- | --- |
| Find a named place | Where is Burling Library? / Take me to JRC / Locate Renfrow Hall / Noyce / Where is the pool? | Opens the destination under Map and asks the browser for location, with a manual campus start available. |
| Route between places | Directions from Noyce to Burling / How far is Renfrow Hall from Burling Library? / Walking time from JRC to Renfrow | Uses the named start without GPS; shows a mapped-path preview and approximate distance/time when connected. |
| Ambiguous name | Where is the library? | Offers Burling and Kistle rather than guessing. |
| Point-to-point shorthand | Noyce to Burling / Direction from Noyce to libray | Accepts singular direction and common library misspellings. Library choices retain the starting point; click a choice or type its name. |
| Unrecognized starting point | Map me from main gate to library / Map me from mian gate to libray | Opens Map to mark your own starting point. Choose the destination, then tap the map or use its center. Saves the named pin on this device and reuses it later. No official Main Gate position is assumed. A/B pins label both endpoints. |
| Whole map and views | Open campus map / Show campus in 3D / Switch map to 2D | Opens the map or changes perspective. |
| Find yourself | Where am I? / Show my current location | Requests location and shows nearby campus landmarks. Outside-campus or poor accuracy offers a manual start. |
| Nearby parking | Find parking near Burling Library / Nearest parking near me | Ranks listed parking by straight-line distance; select an item for a mapped walking preview. This does not show space availability or parking eligibility. |
| Visitor parking | Show visitor parking / Where can visitors park? | Filters to college-listed visitor parking. |
| Charging | Show EV charging / Find the nearest charger | Opens or ranks listed charging locations, without claiming they are available. |
| Libraries | Show all libraries / Where is the nearest library? / Show study spaces | Shows the mapped library locations. No seat-availability information. |
| Dining | Where is Global Cafe? / Take me to Spencer Grill / Find the nearest cafe / Show campus dining | Uses HSSC and Rosenfield Center as mapped buildings for those dining destinations; not live menus or hours. |
| Residences | Show all residence halls / Where is Main Hall? / Take me to Rose Hall | Opens the residence layer or named hall. |
| Athletics | Show athletic facilities / Where is the gym? / Where is the pool? | Opens athletics, Bear, or Osgood Natatorium. |
| Art and outdoors | Show outdoor sculptures / Show green spaces / Show nature on campus | Opens the relevant snapshot layer. |
| Accessibility | Show accessible entrances / Find accessible entrances near Noyce / Show accessible parking | Displays official access markers; nearby entrance distance uses the nearest individual point in the multi-point entry. |
| Restrooms | Where are restrooms? / Find the nearest restroom / Show accessible restrooms | Opens or ranks the mapped restroom entries. |
| Step-free needs | Where is a wheelchair-accessible route? | Shows accessibility markers and explains that walking previews are not verified step-free routes. |
| Advisories | Are there campus road closures? / Show campus construction | Shows dated advisories with official links, not a live road-status claim. |
| Indoor questions | Where is room 101 inside Noyce? | Explains that indoor floor plans and room routing are unavailable and asks for a building-level destination. |
| Follow-up | How do I get there? | Reuses the last chat destination or offers the prior choices. |

Question variants use place-name matching, common aliases, and intent patterns. Unknown buildings, live occupancy, parking availability, indoor room positions, and verified accessibility routes are not fabricated. If a landmark cannot be identified, name it more specifically or use the map search. This is broad prepared coverage, not a promise to answer every possible map question.

Nearby distance is straight-line distance. Walking distance/time follows the connected permitted ways in the bundled map; dotted endpoint links are not surveyed entrances. Check signs, closures, and access on site. Location remains in tab memory; no continuous background tracking occurs.
