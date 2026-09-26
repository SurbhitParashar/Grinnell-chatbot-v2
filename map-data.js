// Schematic coordinates only: no GPS positions or real college geography.
export function campusPlaces(campus = '') {
  const city = campus.includes('Northbridge') && campus.includes('City Campus');
  return [
    { id: 'gate', name: city ? 'City Campus entrance' : 'Main Gate', short: 'Entrance', category: 'Essentials', x: 300, y: 390, symbol: '↥', description: 'Start here for visitor passes and the Welcome Desk.', hours: 'Welcome Desk · 9 AM–6 PM', query: 'What can parents do on campus?' },
    { id: 'orientation', name: city ? 'City Hall · Block A' : 'Founders Auditorium', short: 'Orientation', category: 'Events', x: 460, y: 270, symbol: '◎', description: 'New-student orientation, with volunteers at the entrance.', hours: 'Orientation · today, 10 AM–12:30 PM', query: 'Where is the orientation program?' },
    { id: 'library', name: city ? 'City Learning Commons' : 'Central Library', short: 'Library', category: 'Study', x: 140, y: 160, symbol: '▤', description: 'Quiet study desks, books, and group study rooms.', hours: 'Mon–Sat · 8 AM–10 PM', query: 'Where is the library?' },
    { id: 'coffee', name: city ? 'Corner Cup · Block B' : 'The Daily Grind', short: 'Coffee & food', category: 'Food', x: 140, y: 270, symbol: '☕', description: 'Coffee, snacks, and a nearby food court with vegetarian options.', hours: 'Coffee · 8 AM–8 PM', query: 'Where can I get coffee and food?' },
    { id: 'acoustic', name: city ? 'Rooftop Garden · Block C' : 'The Green', short: 'Live music', category: 'Events', x: 300, y: 160, symbol: '♫', description: 'Unplugged on the lawn: acoustic sets and student bands.', hours: 'Today · 5:30–7 PM', query: 'Any music events tonight?' },
    { id: 'design', name: city ? 'Design Studio · Level 2' : 'Innovation Hub · Room 204', short: 'Workshop', category: 'Events', x: 460, y: 160, symbol: '✳', description: 'A beginner-friendly design thinking workshop.', hours: 'Today · 6–7:30 PM', query: 'Any workshops tonight?' },
    { id: 'cinema', name: city ? 'Screening Room · Block A' : 'Open-air Amphitheatre', short: 'Film night', category: 'Events', x: 460, y: 60, symbol: '▷', description: 'Meet the film club for a relaxed campus movie night.', hours: 'Today · 7:30–9:30 PM', query: 'Any movies tonight?' },
    { id: 'parking', name: city ? 'Visitor parking · B1' : 'Visitor Parking P1', short: 'Parking', category: 'Essentials', x: 140, y: 350, symbol: 'P', description: 'Demo visitor parking. Ask at the entrance about accessible bays.', hours: 'Visitors · 9 AM–6 PM', query: 'Where can visitors park?' },
    { id: 'services', name: city ? 'Student Services · Block A' : 'Administration Building', short: 'Student services', category: 'Essentials', x: 140, y: 60, symbol: 'i', description: 'Help with admissions, fees, scholarships, and general questions.', hours: 'Mon–Fri · 9 AM–5 PM', query: 'Tell me about admissions' },
  ];
}

export function walkingRoute(places, originId, destinationId) {
  const from = places.find(p => p.id === originId);
  const to = places.find(p => p.id === destinationId);
  if (!from || !to) return null;
  const raw = from.y === to.y ? [[from.x, from.y], [to.x, to.y]] : [[from.x, from.y], [300, from.y], [300, to.y], [to.x, to.y]];
  const points = raw.filter((point, i) => !i || point[0] !== raw[i - 1][0] || point[1] !== raw[i - 1][1]);
  const distance = points.reduce((total, point, i) => i ? total + Math.abs(point[0] - points[i - 1][0]) + Math.abs(point[1] - points[i - 1][1]) : 0, 0);
  return { from, to, points, meters: distance, minutes: Math.ceil(distance / 80) };
}

export function placeForQuestion(question) {
  const q = question.toLowerCase();
  if (/orient|first day|induction|fresh/.test(q)) return 'orientation';
  if (/coffee|food|eat|lunch|cafe|canteen/.test(q)) return 'coffee';
  if (/park/.test(q)) return 'parking';
  if (/parent|guest|visit/.test(q)) return 'gate';
  if (/admiss|fees|scholar|office|contact/.test(q)) return 'services';
  if (/librar|study|book/.test(q)) return 'library';
  return null;
}
