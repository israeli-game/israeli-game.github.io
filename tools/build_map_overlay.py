#!/usr/bin/env python3
"""בונה את data/map-overlay.json: כבישים ראשיים וגבולות בינלאומיים לשכבה שמעל מפת הרקע של "איפה אני בארץ?".
מקור: OpenStreetMap דרך Overpass API (רישיון ODbL – © OpenStreetMap contributors). פשטות: Douglas-Peucker, קואורדינטות ב-3 ספרות.
גבולות: לבנון, ירדן, מצרים, סוריה (קו הפרדת הכוחות) ורצועת עזה. לא נכללים הקו הירוק, קו שביתת הנשק, גבולות ירושלים וגבולות ימיים.
שימוש: python3 tools/build_map_overlay.py   (מנסה שוב כשהשרת עמוס; עשוי לקחת כמה דקות)"""
import json, math, pathlib, sys, time, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
UA = 'IsraeliGameDev/0.1 (educational hobby project)'
B = (29.3, 33.7, 33.5, 36.3)                      # גבולות תמונת הרקע (דרום, מערב, צפון, מזרח)
MAJOR = {'1', '2', '4', '5', '6', '10', '12', '20', '25', '31', '35', '40', '60', '65', '85', '89', '90', '99'}   # כבישים שנראים גם בזום רחוק

def overpass(q):
    for i in range(8):
        try:
            req = urllib.request.Request('https://overpass-api.de/api/interpreter', data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=240) as r:
                return json.load(r)['elements']
        except Exception as e:
            print('  retry', e); time.sleep(20 * (i + 1))
    sys.exit('Overpass לא זמין')

def dp(pts, tol):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; dx, dy = b[1] - a[1], b[0] - a[0]; L = math.hypot(dx, dy); best, bi = -1, 0
    for i in range(1, len(pts) - 1):
        p = pts[i]; d = abs(dy * (p[1] - a[1]) - dx * (p[0] - a[0])) / L if L else math.hypot(p[0] - a[0], p[1] - a[1])
        if d > best: best, bi = d, i
    return [a, b] if best <= tol else dp(pts[:bi + 1], tol)[:-1] + dp(pts[bi:], tol)

def conv(geom, tol):
    pts = dp([(p['lat'], p['lon']) for p in geom], tol)
    return [round(v, 3) for p in pts for v in p]

inb = lambda g: any(B[0] <= p['lat'] <= B[2] and B[1] <= p['lon'] <= B[3] for p in g)
borders = []
for e in overpass('[out:json][timeout:200];(relation(1473946);way(r););out geom qt;'):
    t = e.get('tags', {}); n = t.get('name:en', '')
    if not e.get('geometry') or t.get('border_type') in ('armistice line', 'territorial') or t.get('maritime') or 'Jerusalem' in n: continue
    borders.append(conv(e['geometry'], 0.0006))
mw, major, minor = [], [], []
for e in overpass('[out:json][timeout:240];(way["highway"~"^(motorway|trunk)$"](%s,%s,%s,%s););out geom qt;' % B):
    g = e.get('geometry'); t = e.get('tags', {})
    if not g or not inb(g): continue
    c = conv(g, 0.0012)
    if len(c) < 4: continue
    if t.get('highway') == 'motorway': mw.append(c)
    elif t.get('ref'): (major if t['ref'] in MAJOR else minor).append(c)
out = dict(borders=borders, motorway=mw, major=major, minor=minor)
(ROOT / 'data/map-overlay.json').write_text(json.dumps(out, separators=(',', ':')), encoding='utf-8')
print('borders', len(borders), 'motorway', len(mw), 'major', len(major), 'minor', len(minor))
