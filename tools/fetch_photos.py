#!/usr/bin/env python3
"""בונה את data/photos.json: צילומים אמיתיים מ-Wikimedia Commons לפי קואורדינטות (geosearch).
ברירת מחדל: רק רישיונות ללא זכויות יוצרים (Public domain / CC0). עם --allow-cc גם CC BY / CC BY-SA עם שמירת יוצר ורישיון להצגה."""
import json, math, pathlib, re, sys, time, urllib.parse, urllib.request, html

ROOT = pathlib.Path(__file__).resolve().parent.parent
UA = 'IsraeliGameDev/0.1 (educational hobby project)'
ALLOW_CC = '--allow-cc' in sys.argv
MIN_ANGLES = 3
OUT = pathlib.Path(sys.argv[sys.argv.index('--out') + 1]) if '--out' in sys.argv else ROOT / 'data/photos.json'

def api(params):
    url = 'https://commons.wikimedia.org/w/api.php?format=json&' + urllib.parse.urlencode(params)
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=40) as r:
                return json.load(r)
        except Exception as e:
            print('  retry', e); time.sleep(2 + 3 * i)
    return {}

def km(a, b, c, d):
    p = math.pi / 180
    x = math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(x))

EXTRAS = [  # אתרי טבע ותצפיות, כבישים ויישובים - למצב המורחב
 ('מצדה',31.3157,35.3536),('עין גדי',31.4614,35.3868),('מכתש רמון',30.5900,34.8000),('בניאס',33.2490,35.6940),
 ('תל דן',33.2487,35.6522),('ראש הנקרה',33.0905,35.1087),('קיסריה',32.5000,34.8918),('הר תבור',32.6868,35.3903),
 ('החרמון',33.3100,35.7700),('גמלא',32.9050,35.7430),('בית גוברין',31.6100,34.8970),('תמנע',29.7870,34.9560),
 ('מבצר נמרוד',33.2560,35.7150),('בלוואר',32.5997,35.5314),('מגידו',32.5846,35.1844),('הר הגלבוע',32.4700,35.4100),
 ('שילה',32.0555,35.2991),('מערת המכפלה חברון',31.5246,35.1105),('הרודיון',31.6656,35.2411),('קומראן',31.7415,35.4590),
 ('עין בוקק',31.2000,35.3600),('שדה בוקר',30.8700,34.7800),('עין עבדת',30.7940,34.7650),('תל חצור',33.0170,35.5680),
 ('כפר נחום',32.8803,35.5750),('לטרון',31.8370,34.9780),('יטבתה',29.8860,35.0640),('הכנרת',32.8000,35.5600),
 ('נחל קלט',31.8300,35.3300),('מעלה עקרבים',30.6200,35.1800),('הר כרכום',30.0000,34.7500),('חוף דור',32.6100,34.9170),
 ('הר מירון',32.9990,35.4090),('מעיין חרוד',32.5570,35.3570),('הר ארבל',32.8250,35.4860),('חורשת טל',33.2400,35.6500),
 ('בית שערים',32.7040,35.1450),('ים המלח',31.4500,35.4000),('גוש עציון',31.6500,35.1000),('נחל עמוד',32.9300,35.4800),
 ('תל אביב נמל',32.0980,34.7740),('רמת הגולן כביש',33.0500,35.7500),('מכתש גדול',30.9500,35.1500),('חולות ניצנה',30.8800,34.4300),
 ('שדות הנגב',31.4000,34.5000),('הר נבו',31.7680,35.7250),
]

EXTRAS2 = [  # פארקים, יערות, כבישים מהירים, מחלפים, נמלים ותשתיות (נוספו בשלב 2; מופעלים עם --only-extras2 ומתווספים למאגר הקיים)
 ('פארק הירקון',32.1000,34.8000),('פארק אריאל שרון',32.0100,34.8200),('פארק רעננה',32.1850,34.8700),('פארק לאומי אפולוניה',32.1930,34.8040),
 ('פארק קנדה',31.8400,35.0000),('פארק לאומי ברעם',33.0500,35.4000),('פארק לאומי ציפורי',32.7470,35.2780),('פארק לאומי נחל תנינים',32.5500,34.9000),
 ('פארק לאומי אשקלון',31.6700,34.5550),('פארק נחל אלכסנדר',32.3900,34.8500),('יער בן שמן',31.9400,34.9300),('יער הקדושים',31.7600,35.1400),
 ('יער ביריה',33.0000,35.5000),('פארק הר הרצל',31.7740,35.1780),('גן הבהאים חיפה',32.8140,34.9870),('הגנים הבהאיים',32.9430,35.0920),
 ('כביש 6 ואדי ערה',32.4700,35.0300),('כביש 1 שער הגיא',31.8160,35.0640),('כביש 90 ים המלח',31.5000,35.4000),('כביש 40 להבים',31.3700,34.8300),
 ('כביש 2 עתלית',32.7000,34.9500),('כביש 90 ערבה',30.5000,35.1500),('מחלף גהה',32.0600,34.8300),('מחלף השלום תל אביב',32.0720,34.7930),
 ('מחלף קסם',32.0900,34.9300),('מנהרות הכרמל',32.8000,34.9900),('כביש 4 גן יבנה',31.7900,34.7100),('כביש 65 עמק יזרעאל',32.6000,35.2500),
 ('נמל חיפה',32.8230,34.9990),('נמל אשדוד',31.8200,34.6500),('נמל התעופה בן גוריון',32.0114,34.8867),('גשר המיתרים ירושלים',31.7880,35.2030),
 ('מגדלי עזריאלי',32.0745,34.7919),('הכותל המערבי',31.7767,35.2345),('מוזיאון ישראל',31.7727,35.2043),('תחנת רכבת סבידור',32.0830,34.7970),
 ('מרינה הרצליה',32.1650,34.7950),('טיילת תל אביב',32.0800,34.7650),('נמל יפו',32.0520,34.7500),('גשר בנות יעקב',33.0050,35.6200),
 ('מפלי סער',33.2500,35.6900),('נחל עיון',33.3140,35.5790),('אגם המולה',33.1000,35.6000),('בריכות הדגים מעגן מיכאל',32.5600,34.9100),
 ('הר הכרמל מצפור',32.7300,35.0400),('כרמיאל מצפה',32.9100,35.2900),('עמק האלה',31.6900,34.9600),('ערד מצוק',31.2600,35.2100),
]

ents = json.loads((ROOT / 'data/entities.json').read_text(encoding='utf-8'))
seeds = [dict(name=e['name'], lat=e['lat'], lng=e['lng'], kind='city' if e['type'] == 'city' else 'extra',
              radius=2500 if e['type'] == 'city' else 4000, district=e['district']) for e in ents]
seeds += [dict(name=n, lat=a, lng=b, kind='extra', radius=2500, district='') for n, a, b in EXTRAS]
spots, seen = [], set()
GROUP_KM = 0.3
if '--wide-missing' in sys.argv:   # רדיוס חיפוש וקיבוץ גדולים, רק למקומות מ-EXTRAS2 שחסרים במאגר (מתווספים לקיים)
    spots = json.loads((ROOT / 'data/photos.json').read_text(encoding='utf-8'))
    have = {sp['seed'] for sp in spots}
    seeds = [dict(name=n, lat=a, lng=b, kind='extra', radius=7000, district='') for n, a, b in EXTRAS2 if n not in have]
    seen = {'File:' + p['title'] for sp in spots for p in sp['photos']}
    GROUP_KM = 1.2
elif '--only-extras2' in sys.argv:   # הוספה למאגר קיים: רק מקומות חדשים, בלי לאבד את הקיים
    seeds = [dict(name=n, lat=a, lng=b, kind='extra', radius=3000, district='') for n, a, b in EXTRAS2]
    spots = json.loads((ROOT / 'data/photos.json').read_text(encoding='utf-8'))
    seen = {'File:' + p['title'] for sp in spots for p in sp['photos']}
else:
    seeds += [dict(name=n, lat=a, lng=b, kind='extra', radius=3000, district='') for n, a, b in EXTRAS2]

def clean(s):
    return html.unescape(re.sub(r'<[^>]+>', '', s or '')).strip()

def license_class(md):
    short = (md.get('LicenseShortName', {}).get('value') or '').lower()
    copyrighted = (md.get('Copyrighted', {}).get('value') or '').lower()
    if 'cc0' in short or 'public domain' in short or short.startswith('pd') or copyrighted == 'false':
        return 'pd'
    if short.startswith('cc by') or short.startswith('cc-by'):
        return 'cc'
    return None

for si, s in enumerate(seeds):
    g = api(dict(action='query', list='geosearch', gscoord=f"{s['lat']}|{s['lng']}", gsradius=s['radius'],
                 gsnamespace=6, gslimit=200))
    hits = g.get('query', {}).get('geosearch', [])
    hits = [h for h in hits if h['title'].lower().endswith(('.jpg', '.jpeg'))
            and h['title'] not in seen and 'panoramio' not in h['title'].lower()]
    # צילומים שתויגו בדיוק על מרכז העיר (תיוג גס) - מוציאים
    from collections import Counter
    cc = Counter((round(h['lat'], 4), round(h['lon'], 4)) for h in hits)
    hits = [h for h in hits if cc[(round(h['lat'], 4), round(h['lon'], 4))] <= 2 and h['dist'] > 40]
    if not hits: continue
    infos = {}
    for i in range(0, len(hits), 40):
        batch = hits[i:i + 40]
        r = api(dict(action='query', prop='imageinfo', iiprop='extmetadata|size|url', iiurlwidth=1280,
                     titles='|'.join(h['title'] for h in batch)))
        for p in r.get('query', {}).get('pages', {}).values():
            if 'imageinfo' in p: infos[p['title']] = p['imageinfo'][0]
        time.sleep(0.3)
    good = []
    for h in hits:
        ii = infos.get(h['title'])
        if not ii or ii.get('width', 0) < 1000 or ii.get('width', 0) < ii.get('height', 1): continue
        lc = license_class(ii.get('extmetadata', {}))
        if lc is None or (lc == 'cc' and not ALLOW_CC): continue
        md = ii['extmetadata']
        good.append(dict(title=h['title'][5:], lat=h['lat'], lng=h['lon'], url=ii['thumburl'],
                         page=ii['descriptionurl'], author=clean(md.get('Artist', {}).get('value'))[:80],
                         license=md.get('LicenseShortName', {}).get('value', ''), lc=lc))
    # קיבוץ לפי קרבה (עד 250 מ'): תמונה ראשית + זוויות נוספות
    used = set()
    for a in good:
        if a['title'] in used: continue
        grp = [b for b in good if b['title'] not in used and km(a['lat'], a['lng'], b['lat'], b['lng']) < GROUP_KM]
        for b in grp: used.add(b['title']); seen.add('File:' + b['title'])
        for b in grp: used.add(b['title']); seen.add('File:' + b['title'])
        if len(grp) < MIN_ANGLES: continue          # רק מקומות עם לפחות 3 זוויות
        grp = grp[:5]
        spots.append(dict(id=len(spots), seed=s['name'], kind=s['kind'], district=s['district'],
                          lat=round(sum(x['lat'] for x in grp) / len(grp), 6),
                          lng=round(sum(x['lng'] for x in grp) / len(grp), 6),
                          photos=[{k: x[k] for k in ('title', 'url', 'page', 'author', 'license', 'lc')} for x in grp]))
        if sum(1 for x in spots if x['seed'] == s['name']) >= 4: break
    print(f"[{si+1}/{len(seeds)}] {s['name']}: {len(hits)} hits, {sum(1 for x in spots if x['seed']==s['name'])} spots")
OUT.write_text(json.dumps(spots, ensure_ascii=False), encoding='utf-8')
print('total spots', len(spots), '| city', sum(1 for x in spots if x['kind'] == 'city'))
