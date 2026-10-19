import test from 'node:test';
import assert from 'node:assert/strict';
import {findCampusPlaces,campusNavigationRequest,campusWalkingRoute} from '../campus-navigation.js';
import {CAMPUS_GEOMETRY} from '../campus-geometry.js';
test('place matching favors the destination over facility markers and understands aliases',()=>{
 assert.equal(findCampusPlaces('where is Noyce')[0].name,'Noyce Science Center');assert.equal(findCampusPlaces('take me to JRC')[0].name,'Rosenfield Center');assert.equal(findCampusPlaces('where is Main Hall')[0].name,'Main Hall');assert.equal(findCampusPlaces('where is the library').length,2);
 assert.equal(campusNavigationRequest('block my calendar at Noyce tomorrow'),null);assert.equal(campusNavigationRequest("don't take me to Burling"),null);
 const r=campusNavigationRequest('directions from Noyce to Burling');assert.equal(r.start.name,'Noyce Science Center');assert.equal(r.places[0].name,'Burling Library');
});
test('computed path uses only permitted connected ways and refuses remote coordinates',()=>{
 const a=findCampusPlaces('Noyce')[0],b=findCampusPlaces('Burling')[0],r=campusWalkingRoute(a,b);assert.ok(!r.error);assert.ok(r.meters>100);assert.ok(r.connectors.every(d=>d<=85));
 const edges=new Set();for(const w of CAMPUS_GEOMETRY.filter(w=>w.walkAllowed))for(let i=1;i<w.points.length;i++){edges.add(JSON.stringify([w.points[i-1],w.points[i]]));edges.add(JSON.stringify([w.points[i],w.points[i-1]]));}
 for(let i=1;i<r.points.length;i++)assert.ok(edges.has(JSON.stringify([r.points[i-1],r.points[i]])));
 assert.ok(campusWalkingRoute({lat:0,lng:0},b).error);assert.ok(campusWalkingRoute(b,b).arrived);
});
import {campusMapQuestion,nearestCampusPlaces} from '../campus-navigation.js';
test('map question coverage routes categories, modes, nearby anchors and limits appropriately',()=>{
 for(const [q,type,group] of [
 ['show visitor parking','explore','parking'],['where can I park','explore','parking'],['find parking near Burling','nearby','parking'],['where is the nearest library','nearby','buildings'],['where is the nearest cafe','nearby','buildings'],['show accessible entrances','explore','access'],['where are restrooms','explore','facilities'],['show all residence halls','explore','residences'],['show outdoor sculptures','explore','art'],['show campus in 3D','explore','places'],['where am I','nearby','places'],['show campus construction closures','explore','updates'],['where is a wheelchair accessible route','explore','access']]){
  const r=campusMapQuestion(q);assert.equal(r?.type,type,q);assert.equal(r?.group,group,q);
 }
 assert.equal(campusMapQuestion('where is room 101 inside Noyce').type,'answer');assert.equal(campusMapQuestion('parking near the library').type,'answer');assert.equal(campusMapQuestion('where is Global Cafe'),null);
 const anchor=findCampusPlaces('Burling')[0];const n=nearestCampusPlaces(anchor,'parking');assert.ok(n.length);assert.ok(n.every((p,i)=>!i||p.distance>=n[i-1].distance));const entry=nearestCampusPlaces(anchor,'access','entrance')[0];assert.ok(entry.distance<100);assert.ok(entry.shape.latlngs.some(p=>p[0]===entry.lat&&p[1]===entry.lng));
});
