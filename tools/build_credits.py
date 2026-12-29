#!/usr/bin/env python3
"""בונה את photo-credits.html: רשימה מלאה של כל הצילומים עם שם הצלם, הרישיון והקישור לדף המקור (דרישת הרישיונות של Wikimedia Commons).
שימוש (אחרי localize_photos.py --apply):  python3 -I tools/build_credits.py"""
import html, json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
spots = json.loads((ROOT / 'data/photos.json').read_text(encoding='utf-8'))
e = html.escape
rows = []
for s in sorted(spots, key=lambda s: s['seed']):
    items = ''.join(
        f'<li><a href="{e(p["page"])}" rel="noopener noreferrer">{e(p["title"])}</a> · {e(p["author"])} · '
        + (f'<a href="{e(p["licenseUrl"])}" rel="noopener noreferrer">{e(p["license"])}</a>' if p.get('licenseUrl') else e(p['license'])) + '</li>'
        for p in s['photos'])
    rows.append(f'<h2>{e(s["seed"])}</h2><ul>{items}</ul>')
n = sum(len(s['photos']) for s in spots)
page = f'''<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>קרדיטים לצילומים – ישראלי</title><meta name="robots" content="noindex">
<style>body{{font:16px/1.6 system-ui,sans-serif;max-width:46rem;margin:0 auto;padding:1rem;background:#0f2a44;color:#e8f1fa}}a{{color:#9fd0ff;word-break:break-word}}h2{{font-size:1.05rem;margin:1.4rem 0 .3rem}}ul{{margin:0;padding-inline-start:1.2rem;font-size:.85rem}}</style></head>
<body><p><a href="./">← חזרה לאתר</a></p><h1>קרדיטים לצילומים</h1>
<p>{n} צילומים מ-<a href="https://commons.wikimedia.org/" rel="noopener noreferrer">Wikimedia Commons</a> במשחק "איפה אני בארץ?". הצילומים הוקטנו וכווצו לצורך האתר, ללא שינוי אחר. לכל צילום מצוינים שם הקובץ (עם קישור לדף המקור, שם מופיעים הצלם והפרטים המלאים), הצלם והרישיון. תמונות ברישיון CC BY-SA מופצות כאן באותו רישיון.</p>
{''.join(rows)}</body></html>'''
(ROOT / 'photo-credits.html').write_text(page, encoding='utf-8'); print('נבנה', n)
