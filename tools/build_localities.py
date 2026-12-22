#!/usr/bin/env python3
"""בונה את data/localities.json – כל היישובים ברשימה הרשמית (data.gov.il, ~1,300) שאינם כבר ב-entities.json.
שמות/מחוז/מועצה: רשימת הישובים הרשמית. קואורדינטות וסוג (קיבוץ/מושב/יישוב קהילתי): Wikidata.
דורש אינטרנט. תוצאות הורדה נשמרות ב-tools/.cache כדי שהרצה חוזרת תהיה מהירה.
הרצה: python3 tools/build_localities.py"""
import json, pathlib, re, time, math, urllib.request, urllib.parse, collections

ROOT = pathlib.Path(__file__).resolve().parent.parent
CACHE = pathlib.Path(__file__).resolve().parent / '.cache'; CACHE.mkdir(exist_ok=True)
UA = {'User-Agent': 'israeli-game-data/1.0'}
BBOX = (29.4, 33.4, 34.2, 35.95)   # lat0, lat1, lon0, lon1
GOV = 'https://data.gov.il/api/3/action/datastore_search?resource_id=5c78e9fa-c2e2-4771-93ff-7f400a12f7ba&limit=3000'
WD = 'https://query.wikidata.org/sparql'
TYPES = {'Q161387': 'kibbutz', 'Q917146': 'moshav', 'Q7886462': 'moshav', 'Q1501046': 'community',
         'Q582706': 'community', 'Q486972': 'village', 'Q532': 'village'}
PRIO = {'kibbutz': 0, 'moshav': 0, 'community': 1, 'village': 2}

def norm(s): return re.sub(r'[\s\-־"\'׳״`’()]', '', s or '').replace('קריית', 'קרית').replace('וו', 'ו')
def get(url, name, data=None):
    f = CACHE / name
    if f.exists(): return json.loads(f.read_text())
    for attempt in range(1):
        try:
            req = urllib.request.Request(url, data=data, headers={**UA, 'Accept': 'application/sparql-results+json'})
            txt = urllib.request.urlopen(req, timeout=150).read().decode()
            j = json.loads(txt); f.write_text(txt); time.sleep(2); return j
        except Exception as e:
            print('retry', name, e); time.sleep(65)
    return None
def sparql(q, name):
    j = get(WD + '?' + urllib.parse.urlencode({'query': q}), name)
    return j['results']['bindings'] if j else []
def inbox(lat, lon): return BBOX[0] < lat < BBOX[1] and BBOX[2] < lon < BBOX[3]
def pt(b):
    m = re.match(r'Point\(([-\d.]+) ([-\d.]+)\)', b['c']['value'])
    return (float(m[2]), float(m[1])) if m else None
def km(a, b): return math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 94)

official = [r for r in get(GOV, 'gov.json')['result']['records']]
existing = json.loads((ROOT / 'data' / 'entities.json').read_text())
ex_keys = {}
for e in existing:
    for k in [e['name'], *e.get('aliases', [])]: ex_keys.setdefault(norm(k), e)

# --- Wikidata: לפי סוג (בלי סינון מדינה לסוגים המתמחים; עם סינון לגנריים) ---
cands = collections.defaultdict(dict)   # שם מנורמל -> {item: (lat, lon, kind)}
for t, kind in TYPES.items():
    flt = 'wdt:P17 wd:Q801;' if t in ('Q486972', 'Q532', 'Q1501046') else ''
    q = f'SELECT ?i ?he ?c WHERE {{ ?i wdt:P31 wd:{t}; {flt} wdt:P625 ?c; rdfs:label ?he . FILTER(LANG(?he)="he") }}'
    for b in sparql(q, f'wd_{t}.json'):
        p = pt(b)
        if p and inbox(*p):
            d = cands[norm(b['he']['value'])]
            if b['i']['value'] not in d or PRIO[kind] < PRIO[d[b['i']['value']][2]]: d[b['i']['value']] = (*p, kind)

# --- מעבר שני: שמות שלא נמצאו – חיפוש לפי תווית בלבד ---
skip_re = re.compile(r'כפר נוער|בי"ס|פנימיה|מכינה|ישיבה|מוסד')
todo = [r for r in official if not skip_re.search(r['שם_ישוב']) and norm(r['שם_ישוב']) not in cands and norm(r['שם_ישוב']) not in ex_keys]
names = sorted({re.sub(r'\s*\(.*?\)', '', r['שם_ישוב']).strip() for r in todo} | {r['שם_ישוב'] for r in todo})
for i in range(0, len(names), 60):
    vals = ' '.join('"%s"@he' % n.replace('"', '\\"') for n in names[i:i + 60])
    q = f'SELECT ?i ?he ?c WHERE {{ VALUES ?he {{ {vals} }} ?i rdfs:label ?he; wdt:P625 ?c; wdt:P17 ?cn . FILTER(?cn IN (wd:Q801, wd:Q219060)) }}'
    for b in sparql(q, f'wd2_{i}.json'):
        p = pt(b)
        if p and inbox(*p): cands[norm(b['he']['value'])].setdefault(b['i']['value'], (*p, 'village'))

# --- בניית הרשימה ---
out, dropped, ambiguous, dup = [], [], [], []
for r in official:
    raw = r['שם_ישוב'].strip(); code = str(r['סמל_ישוב']).strip()
    if skip_re.search(raw): continue
    k = norm(raw)
    if k in ex_keys: continue
    base = re.sub(r'\s*\(.*?\)', '', raw).strip()
    c = cands.get(k) or cands.get(norm(base))
    if not c: dropped.append(raw); continue
    items = sorted(c.values(), key=lambda v: PRIO[v[2]])
    if len(items) > 1 and PRIO[items[0][2]] == PRIO[items[1][2]] and km(items[0][:2], items[1][:2]) > 3: ambiguous.append(raw)
    lat, lon, kind = items[0]
    if '(שבט)' in raw: kind = 'bedouin'
    near = [e for e in existing if km((lat, lon), (e['lat'], e['lng'])) < 1 and norm(e['name'])[:4] == k[:4]]
    if near: dup.append((raw, near[0]['name'])); continue
    district = (r.get('שם_נפה') or '').strip()
    council = (r.get('שם_מועצה') or '').strip()
    aliases = [base] if base != raw else []
    out.append(dict(id='loc-' + code, name=raw, aliases=aliases, type=kind, district=district, council=council,
                    lat=round(lat, 4), lng=round(lon, 4), core=False))
ids = [o['id'] for o in out]; assert len(ids) == len(set(ids))
(ROOT / 'data' / 'localities.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(len(out), 'localities;', collections.Counter(o['type'] for o in out))
print('dropped (no coords)', len(dropped), dropped[:40])
print('possible dups skipped', dup[:20]); print('ambiguous', len(ambiguous), ambiguous[:20])
