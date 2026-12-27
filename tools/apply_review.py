#!/usr/bin/env python3
"""מחיל את הסימונים מ-data/photo-review.json על data/photos.json: מסיר תמונות 'לא טובות' (ואת 'ככה ככה' עם --no-meh),
ומוריד מקומות שנשארו להם פחות מ-3 זוויות. שומר גיבוי ב-data/photos.before-review.json.
שימוש: python3 tools/apply_review.py [--no-meh] [--dry]"""
import json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
P, RV = ROOT / 'data/photos.json', ROOT / 'data/photo-review.json'
spots = json.loads(P.read_text(encoding='utf-8')); rv = json.loads(RV.read_text(encoding='utf-8'))
drop = {'bad'} | ({'meh'} if '--no-meh' in sys.argv else set())
out = []
for s in spots:
    ph = [p for p in s['photos'] if rv.get(p['title']) not in drop]
    if len(ph) >= 3: out.append({**s, 'photos': ph})
print(f"מקומות: {len(spots)} -> {len(out)} | תמונות: {sum(len(s['photos']) for s in spots)} -> {sum(len(s['photos']) for s in out)}"
      f" | לא מסומנות נשארות: {sum(1 for s in out for p in s['photos'] if p['title'] not in rv)}")
if '--dry' not in sys.argv:
    (ROOT / 'data/photos.before-review.json').write_text(P.read_text(encoding='utf-8'), encoding='utf-8')
    for i, s in enumerate(out): s['id'] = i
    P.write_text(json.dumps(out, ensure_ascii=False), encoding='utf-8'); print('נשמר')
