import test from 'node:test';
import assert from 'node:assert/strict';
import { campusPlaces, walkingRoute, placeForQuestion } from '../map-data.js';
import { events, campuses } from '../data.js';

test('each event has a matching destination on both campus maps', () => {
  for (const campus of campuses) {
    const places = campusPlaces(campus);
    for (const event of events) {
      const place = places.find(p => p.id === event.id);
      assert.ok(place);
      assert.equal(place.category, 'Events');
    }
  }
});
test('walking routes connect every pair with valid axis-aligned paths', () => {
  const places = campusPlaces();
  for (const from of places) for (const to of places) {
    const route = walkingRoute(places, from.id, to.id);
    assert.deepEqual(route.points[0], [from.x, from.y]);
    assert.deepEqual(route.points.at(-1), [to.x, to.y]);
    assert.equal(route.meters === 0, from.id === to.id);
    assert.equal(route.meters, walkingRoute(places, to.id, from.id).meters);
    for (let i = 1; i < route.points.length; i++) assert.ok(route.points[i][0] === route.points[i - 1][0] || route.points[i][1] === route.points[i - 1][1]);
  }
});
test('invalid destinations do not create routes', () => {
  assert.equal(walkingRoute(campusPlaces(), 'gate', 'missing'), null);
});
test('campus selection changes location names while custom colleges reuse the demo', () => {
  assert.equal(campusPlaces(campuses[1]).find(p => p.id === 'orientation').name, 'City Hall · Block A');
  assert.equal(campusPlaces('My College').find(p => p.id === 'orientation').name, 'Founders Auditorium');
});
test('chat directions link to the appropriate map pin', () => {
  assert.equal(placeForQuestion('Where is orientation?'), 'orientation');
  assert.equal(placeForQuestion('Where can parents park?'), 'parking');
  assert.equal(placeForQuestion('Where is the library?'), 'library');
});
