"""Build the public campus snapshot from research cache; see docs/CAMPUS_MAP.md."""
from pathlib import Path
import json,re,html,datetime
ROOT=Path(__file__).resolve().parents[1]
cache=ROOT/'artifacts/map-research'
cats=json.loads((cache/'all-categories.json').read_text(encoding='utf-8'))
bycat={c['catId']:c for c in cats}
def group(c):
 id=c['catId']; parent=c.get('parent')
 if id in [32327,32675,34615,53739,48847]:return 'access'
 if id==45514:return 'facilities'
 if id==107213:return 'updates'
 if parent==34265:return 'residences' if id==34337 else 'athletics' if id==34335 else 'buildings'
 if parent==34268:return 'parking'
 if id==34267:return 'athletics'
 if id in [34269,34270]:return 'services'
 if id==49626 or parent==49626:return 'art'
 if parent==45590:return 'sustainability'
 return 'outdoors'
def text(s):return html.unescape(re.sub('<[^>]+>',' ',s)).strip()
items={}
for c in cats:
 for i in c.get('children',{}).get('locations',[]):
  key=str(i['mrkId']);g=group(c)
  if key in items:
   if g not in items[key]['groups']:items[key]['groups'].append(g)
   if c['name'].strip() not in items[key]['categories']:items[key]['categories'].append(c['name'].strip())
   continue
  d=json.loads((cache/f'location-{key}.json').read_text(encoding='utf-8'));desc=d.get('description','');lines=[text(x) for x in re.split(r'</(?:div|p)>|<br\s*/?>',desc)]
  addr=next((x for x in lines if re.match(r'^\d{3,5}\s',x) and len(x)<130),'')
  links=list(dict.fromkeys(html.unescape(x) for x in re.findall(r'href=[\"\'](https://[^\"\']+)',desc) if 'grinnell.edu' in x))[:4]
  shape=i.get('shape') or None
  # Retain public geometries, including the multi-point accessible entrances.
  items[key]={'id':key,'name':html.unescape(i['name'].strip()),'lat':i['lat'],'lng':i['lng'],'groups':[g],'categories':[c['name'].strip()],'address':addr,'links':links,'keywords':text(d.get('keywords','')),'shape':shape,'source':f'https://map.concept3d.com/?id=1232#!m/{key}'}
for i in items.values():i['onCampus']=41.741<i['lat']<41.758 and -92.730<i['lng']<-92.710
retrieved=json.loads((cache/'retrieved.json').read_text(encoding='utf-8'))['date'] if (cache/'retrieved.json').exists() else '2026-10-19'
meta={'updated':retrieved,'source':'https://www.grinnell.edu/campus-life/grinnell/maps','categoryCount':len(cats),'locations':len(items),'onCampus':sum(i['onCampus'] for i in items.values())}
(ROOT/'campus-landmarks.js').write_text('/* Public Grinnell map locations; factual snapshot, not a live feed. */\nexport const CAMPUS_META='+json.dumps(meta,separators=(',',':'))+';\nexport const CAMPUS_PLACES='+json.dumps(list(items.values()),separators=(',',':'))+';\n',encoding='utf-8')
ways=[]
for w in json.loads((cache/'osm.json').read_text(encoding='utf-8'))['elements']:
 t=w.get('tags',{});geo=w.get('geometry',[])
 if not geo:continue
 kind='building' if 'building' in t else 'green' if 'leisure' in t else 'path' if t.get('highway') in ['footway','path','steps','pedestrian','cycleway'] else 'road'
 ways.append({'id':w['id'],'kind':kind,'name':t.get('name',''),'type':t.get('highway',t.get('leisure','')),'walkAllowed':('highway' in t and t.get('highway') not in ['motorway','motorway_link','trunk','trunk_link','construction','proposed'] and t.get('foot') not in ['no','private'] and (t.get('access') not in ['no','private','customers','delivery'] or t.get('foot') in ['yes','designated','permissive'])),'points':[[round(p['lat'],7),round(p['lon'],7)] for p in geo]})
(ROOT/'campus-geometry.js').write_text('/* OpenStreetMap extract, ODbL 1.0. https://www.openstreetmap.org/copyright\n Geographic snapshot; coordinates rounded to 7 decimals. */\nexport const CAMPUS_GEOMETRY='+json.dumps(ways,separators=(',',':'))+';\n',encoding='utf-8')
print(meta,'geometry',len(ways))

