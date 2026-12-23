#!/usr/bin/env python3
"""משלים מקומות שהחיפוש לפי קואורדינטות לא מצא: שולף צילומים מקטגוריות ב-Wikimedia Commons ומוסיף ל-data/photos.json.
שימוש: python3 -u tools/fetch_by_category.py [--dry]   (רק רישיונות PD/CC0/CC BY/CC BY-SA, עם קרדיט)."""
import json, pathlib, re, sys, time, urllib.parse, urllib.request, html, math

ROOT = pathlib.Path(__file__).resolve().parent.parent
UA = 'IsraeliGameDev/0.1 (educational hobby project)'
OUT = ROOT / 'data/photos.json'
# שם עברי, קואורדינטה של האתר, קטגוריות מועמדות ב-Commons (נבדקות לפי הסדר; גם תתי-קטגוריות ברמה אחת)
PLACES = [
 ('נמל התעופה בן גוריון', 32.0114, 34.8867, ['Ben Gurion Airport', 'Ben Gurion International Airport']),
 ('מגדלי עזריאלי', 32.0745, 34.7919, ['Azrieli Center', 'Azrieli Center, Tel Aviv']),
 ('הכותל המערבי', 31.7767, 35.2345, ['Western Wall', 'Western Wall plaza']),
 ('מוזיאון ישראל', 31.7727, 35.2043, ['Israel Museum', 'Israel Museum, Jerusalem']),
 ('מרינה הרצליה', 32.1650, 34.7950, ['Herzliya Marina', 'Marina Herzliya']),
 ('מפלי סער', 33.2500, 35.6900, ["Sa'ar Falls", 'Saar Falls', 'Banias Nature Reserve']),
 ('פארק קנדה', 31.8400, 35.0000, ['Canada Park']),
 ('פארק הר הרצל', 31.7740, 35.1780, ['Mount Herzl', 'Mount Herzl National Cemetery']),
 ('מנהרות הכרמל', 32.8000, 34.9900, ['Carmel Tunnels']),
 ('בריכות הדגים מעגן מיכאל', 32.5600, 34.9100, ['Ma\'agan Michael', 'Maagan Michael']),
]

def api(params):
    url = 'https://commons.wikimedia.org/w/api.php?format=json&' + urllib.parse.urlencode(params)
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=40) as r:
                return json.load(r)
        except Exception as e:
            print('  retry', e); time.sleep(3 + 4 * i)
    return {}

def clean(v): return html.unescape(re.sub(r'<[^>]+>', '', v or '')).strip()
def license_class(md):
    short = (md.get('LicenseShortName', {}).get('value') or '').lower()
    cp = (md.get('Copyrighted', {}).get('value') or '').lower()
    if 'cc0' in short or 'public domain' in short or short.startswith('pd') or cp == 'false': return 'pd'
    if short.startswith('cc by') or short.startswith('cc-by'): return 'cc'
    return None

def members(cat, kind):
    r = api(dict(action='query', list='categorymembers', cmtitle='Category:' + cat, cmtype=kind, cmlimit=500))
    return [m['title'] for m in r.get('query', {}).get('categorymembers', [])]

def files_of(cat):
    titles = members(cat, 'file')
    if not titles: return []
    for sub in members(cat, 'subcat')[:12]:
        titles += members(sub[9:], 'file')[:60]
    return list(dict.fromkeys(t for t in titles if t.lower().endswith(('.jpg', '.jpeg')) and 'panoramio' not in t.lower()))

spots = json.loads(OUT.read_text(encoding='utf-8'))
seen = {'File:' + p['title'] for sp in spots for p in sp['photos']}
have = {sp['seed'] for sp in spots}
added = 0
for name, lat, lng, cats in PLACES:
    if name in have: continue
    titles = []
    for c in cats:
        titles = [t for t in files_of(c) if t not in seen]
        if len(titles) >= 3: break
    good = []
    for i in range(0, len(titles), 40):
        r = api(dict(action='query', prop='imageinfo|coordinates', iiprop='extmetadata|size|url', iiurlwidth=1280, titles='|'.join(titles[i:i + 40])))
        for p in r.get('query', {}).get('pages', {}).values():
            ii = (p.get('imageinfo') or [None])[0]
            if not ii or ii.get('width', 0) < 1000 or ii['width'] < ii.get('height', 1): continue
            lc = license_class(ii.get('extmetadata', {}))
            if not lc: continue
            md = ii['extmetadata']; co = (p.get('coordinates') or [None])[0]
            good.append(dict(title=p['title'][5:], lat=co['lat'] if co else lat, lng=co['lon'] if co else lng, url=ii['thumburl'],
                             page=ii['descriptionurl'], author=clean(md.get('Artist', {}).get('value'))[:80],
                             license=md.get('LicenseShortName', {}).get('value', ''), lc=lc, geo=bool(co)))
        time.sleep(0.5)
    # תמונות עם קואורדינטה רחוקה מהאתר (>1.5 ק"מ) לא נחשבות; בלי קואורדינטה - מניחים את האתר עצמו
    def far(g): return math.hypot((g['lat'] - lat) * 111, (g['lng'] - lng) * 94) > 1.5
    good = [g for g in good if not far(g)]
    print(f"{name}: {len(titles)} files, {len(good)} usable")
    if len(good) < 3: continue
    grp = good[:5]; added += 1
    spots.append(dict(id=len(spots), seed=name, kind='extra', district='', lat=round(sum(x['lat'] for x in grp) / len(grp), 6),
                      lng=round(sum(x['lng'] for x in grp) / len(grp), 6),
                      photos=[{k: x[k] for k in ('title', 'url', 'page', 'author', 'license', 'lc')} for x in grp]))
if '--dry' not in sys.argv: OUT.write_text(json.dumps(spots, ensure_ascii=False), encoding='utf-8')
print('added', added, 'total', len(spots))
