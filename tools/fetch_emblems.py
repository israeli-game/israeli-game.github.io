#!/usr/bin/env python3
"""מושך סמלי רשויות מ-Wikidata (P94) / Wikimedia Commons, מוריד לתיקיית assets/emblems
ומעדכן את data/entities.json בשדות emblem / emblemLicense. רשויות ללא סמל לא ישתתפו במשחק הסמלים."""
import json, math, pathlib, re, time, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
UA = 'IsraeliGameDev/0.1 (educational hobby project)'

def get(url, binary=False):
    for i in range(4):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                d = r.read()
                return d if binary else json.loads(d)
        except Exception as e:
            print('  retry', i, e); time.sleep(2 + 3 * i)
    return None

def norm(s):
    s = re.sub(r'[\u0591-\u05C7"\'׳״\-־–\s]', '', s)
    return s.replace('קריית', 'קרית').replace('תקווה', 'תקוה').replace('ו', '').replace('י', '')

def km(a, b, c, d):
    p = math.pi / 180
    x = math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(x))

q = 'SELECT ?item ?l ?img ?c WHERE { ?item wdt:P17 wd:Q801; wdt:P94 ?img; wdt:P625 ?c. ?item rdfs:label ?l FILTER(lang(?l)="he") }'
res = get('https://query.wikidata.org/sparql?format=json&query=' + urllib.parse.quote(q))['results']['bindings']
cands = []
for b in res:
    m = re.match(r'Point\(([-\d.]+) ([-\d.]+)\)', b['c']['value'])
    if not m: continue
    cands.append(dict(label=b['l']['value'], lng=float(m[1]), lat=float(m[2]),
                      file=urllib.parse.unquote(b['img']['value'].split('Special:FilePath/')[-1])))
print(len(cands), 'wikidata candidates')

ents = json.loads((ROOT / 'data/entities.json').read_text(encoding='utf-8'))
out = ROOT / 'assets/emblems'; out.mkdir(parents=True, exist_ok=True)
found = 0
for e in ents:
    keys = {norm(e['name'])} | {norm(a) for a in e['aliases']}
    best = None
    for c in cands:
        if norm(c['label']) in keys or any(k and (k in norm(c['label']) or norm(c['label']) in k) and len(norm(c['label'])) >= 4 for k in keys):
            d = km(e['lat'], e['lng'], c['lat'], c['lng'])
            if d < 25 and (best is None or d < best[0]): best = (d, c)
    if not best:
        e['emblem'] = None; continue
    f = best[1]['file']
    # רישיון
    info = get('https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata&titles=' + urllib.parse.quote('File:' + f))
    lic = ''
    try:
        page = next(iter(info['query']['pages'].values()))
        md = page['imageinfo'][0]['extmetadata']
        lic = md.get('LicenseShortName', {}).get('value', '')
    except Exception: pass
    data = get('https://commons.wikimedia.org/wiki/Special:FilePath/' + urllib.parse.quote(f) + '?width=480', binary=True)
    if not data:
        e['emblem'] = None; continue
    ext = 'png'
    (out / f"{e['id']}.{ext}").write_bytes(data)
    e['emblem'] = f"assets/emblems/{e['id']}.{ext}"
    e['emblemLicense'] = lic
    e['emblemSource'] = 'https://commons.wikimedia.org/wiki/File:' + urllib.parse.quote(f.replace(' ', '_'))
    found += 1
    print(f"{e['name']:25s} <- {f} [{lic}]")
    time.sleep(0.4)
(ROOT / 'data/entities.json').write_text(json.dumps(ents, ensure_ascii=False, indent=0), encoding='utf-8')
print('emblems found:', found, 'of', len(ents))
