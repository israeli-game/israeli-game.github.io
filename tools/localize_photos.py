#!/usr/bin/env python3
"""מוריד את תמונות "איפה אני בארץ?" מ-Wikimedia לתוך האתר (assets/photos/*.webp), כך שהאתר לא יפנה ל-Wikimedia בזמן ריצה.
כל תמונה מכווצת ל-WebP (צלע ארוכה עד 1000px). שם הצלם, הרישיון והקישור לדף המקור נשמרים ב-data/photos.json.
שימוש:
  python3 -I tools/localize_photos.py            # מוריד מה שחסר (אפשר להפסיק ולהמשיך; מוריד לאט כדי לא להעמיס)
  python3 -I tools/localize_photos.py --apply    # מעדכן את data/photos.json כך שיצביע לקבצים המקומיים (אחרי שהכול ירד)
המקור של כל תמונה נשמר בשדה "src" (הכתובת המקורית ב-Wikimedia), כדי שאפשר יהיה להוריד מחדש."""
import hashlib, io, json, pathlib, sys, time, urllib.request, urllib.error
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent
P, OUT = ROOT / 'data/photos.json', ROOT / 'assets/photos'
MAXSIDE, Q = 1000, 72
UA = 'IsraeliGeoGameImageMirror/1.0 (educational static site; one-time download)'
LIC = {'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/', 'Public domain': 'https://creativecommons.org/publicdomain/mark/1.0/'}
def lic_url(l):
    if l in LIC: return LIC[l]
    p = l.split()                                   # "CC BY-SA 4.0"
    if p[0] == 'CC' and len(p) == 3: return f'https://creativecommons.org/licenses/{p[1].lower()}/{p[2]}/'
    return ''
def name(title): return hashlib.sha1(title.encode()).hexdigest()[:12] + '.webp'
def fetch(url):
    for t in range(6):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=40).read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 503): time.sleep(20 * (t + 1)); continue
            raise
        except Exception: time.sleep(5 * (t + 1))
    raise RuntimeError('נכשל: ' + url)
spots = json.loads(P.read_text(encoding='utf-8'))
photos = [x for s in spots for x in s['photos']]
OUT.mkdir(parents=True, exist_ok=True)
if '--apply' in sys.argv:
    miss = [x['title'] for x in photos if not (OUT / name(x['title'])).exists()]
    if miss: sys.exit(f'חסרות {len(miss)} תמונות, מריצים קודם בלי --apply')
    for x in photos:
        if not x['url'].startswith('assets/'): x['src'] = x['url']
        x['url'] = 'assets/photos/' + name(x['title']); x['licenseUrl'] = lic_url(x['license'])
        x['author'] = ' '.join(x['author'].split()) or 'Wikimedia Commons'
    P.write_text(json.dumps(spots, ensure_ascii=False), encoding='utf-8'); print('עודכן', len(photos)); sys.exit()
todo = [x for x in photos if not (OUT / name(x['title'])).exists()]
print('להורדה:', len(todo), 'מתוך', len(photos), flush=True)
for i, x in enumerate(todo, 1):
    try:
        im = Image.open(io.BytesIO(fetch(x.get('src') or x['url']))); im.draft('RGB', (MAXSIDE * 2, MAXSIDE * 2))
        im = im.convert('RGB'); im.thumbnail((MAXSIDE, MAXSIDE), Image.LANCZOS)
        im.save(OUT / name(x['title']), 'WEBP', quality=Q, method=6)
    except Exception as e: print('שגיאה:', x['title'], e, flush=True)
    if i % 50 == 0: print(i, flush=True)
    time.sleep(0.7)
print('סיום', flush=True)
