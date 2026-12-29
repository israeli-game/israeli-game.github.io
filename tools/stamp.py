#!/usr/bin/env python3
"""מדביק לכל קובץ JS/CSS גרסה לפי התוכן שלו (import map ב-index.html), כך שאחרי כל שינוי הדפדפן חייב לטעון את הגרסה החדשה
ולא יתכן מצב של קבצים "מעורבים" (חדשים וישנים) שגורם למסך ריק או שגיאות. רץ אוטומטית מתוך publish.sh; אפשר גם ידנית:
python3 tools/stamp.py"""
import hashlib, json, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
h = lambda p: hashlib.sha1(p.read_bytes()).hexdigest()[:8]
files = sorted(p for p in (root / 'js').rglob('*.js') if 'vendor' not in p.parts and p.name != 'main.js')   # main.js נטען ישירות ב-<script>
imports = {f'./{p.relative_to(root).as_posix()}': f'./{p.relative_to(root).as_posix()}?v={h(p)}' for p in files}
block = '<!--importmap--><script type="importmap">' + json.dumps({'imports': imports}, ensure_ascii=False, separators=(',', ':')) + '</script><!--/importmap-->'
idx = root / 'index.html'; s = idx.read_text(encoding='utf-8')
s = re.sub(r'js/main\.js(\?v=\w+)?"', f'js/main.js?v={h(root / "js/main.js")}"', s)
s = re.sub(r'css/style\.css(\?v=\w+)?"', f'css/style.css?v={h(root / "css/style.css")}"', s)
s = re.sub(r'css/journal\.css(\?v=\w+)?"', f'css/journal.css?v={h(root / "css/journal.css")}"', s)
if '<!--importmap-->' in s: s = re.sub(r'<!--importmap-->.*?<!--/importmap-->', lambda m: block, s, flags=re.S)
else: s = s.replace('  <link rel="stylesheet"', '  ' + block + '\n  <link rel="stylesheet"', 1)
idx.write_text(s, encoding='utf-8')
print(f'stamped {len(files)} modules')
