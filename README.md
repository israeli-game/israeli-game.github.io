# ישראלי – משחקי גיאוגרפיה יומיים

אתר סטטי (HTML + JS מודולרי, ללא build וללא שרת). עברית מלאה, RTL, Mobile-First.

## הרצה מקומית
```bash
cd israeli
python3 -m http.server 8765
# ואז לפתוח http://localhost:8765
```
(חייבים שרת – לא לפתוח את index.html ישירות מהדיסק, כי הדפדפן חוסם מודולי JS ו-fetch מ-file://)

## מבנה הקוד
```
index.html              דף יחיד
css/style.css           עיצוב (פלטת ישראלי)
js/main.js              נתב (#/jerusalem וכו') + הזרקת "ctx" לכל משחק
js/hub.js               מסך הבית
js/dialogs.js           עזרה / סטטיסטיקות / הגדרות
js/games/registry.js    רשימת המשחקים (שם, איור, עזרה)
js/games/jerusalem.js   משחק 1 – כל הדרכים מובילות לירושלים
js/games/whereami.js    משחק 2 – איפה אני בארץ?
js/games/emblem.js      משחק 3 – סמל הרשות
js/games/northsouth.js  משחק 4 – מצפון לדרום
js/core/                daily (זרע יומי) · storage · search · map · voronoi · geo · share · confetti · ui
data/entities.json      רשויות (נבנה ע"י tools/build_entities.py)
data/photos.json        צילומים: מקום, צלם, רישיון, קישור למקור (נבנה ע"י tools/fetch_photos.py)
assets/photos/          קבצי הצילומים עצמם (WebP), מורדים מ-Wikimedia ע"י tools/localize_photos.py
photo-credits.html      רשימת קרדיטים מלאה (נבנית ע"י tools/build_credits.py)
assets/emblems/         סמלי רשויות (tools/fetch_emblems.py)
tools/                  סקריפטי Python להכנת הנתונים (לא נטענים באתר)
```

## עדכון נתונים
```bash
python3 tools/build_entities.py     # אחרי עריכת רשימת הרשויות
python3 tools/fetch_emblems.py      # סמלים מ-Wikidata/Commons
python3 tools/fetch_photos.py       # צילומים (ברירת מחדל: Public Domain / CC0 בלבד)
python3 -I tools/localize_photos.py          # מוריד ומכווץ את הצילומים החדשים אל assets/photos (איטי בכוונה)
python3 -I tools/localize_photos.py --apply  # מכוון את data/photos.json לקבצים המקומיים (חובה אחרי fetch_photos)
python3 -I tools/build_credits.py            # מרענן את photo-credits.html
python3 tools/stamp.py
```

## עצמאות מהמחשב האישי ומשירותים חיצוניים
- האתר לא טוען כלום מ-Wikimedia בזמן ריצה: כל הצילומים, הסמלים, המפות והגופנים הם קבצים באתר. השרתים החיצוניים היחידים הם GitHub Pages (אחסון) ו-Firebase (התחברות אנונימית וסטטיסטיקה), וה-CSP ב-`index.html` מאפשר רק אותם.
- נתונים סטטיים (יישובים, רשויות, צילומים) הם קבצי JSON באתר ולא מסמכים ב-Firestore, כדי לא לצרוך קריאות ממכסת Spark. ב-Firestore נשארים רק מונים אנונימיים ופניות.
- Firebase Storage לא בשימוש (דורש תוכנית Blaze בתשלום).
- לא לשמור בפרויקט נתיבים מוחלטים, שם משתמש, דוא"ל או טוקנים. תיקיות העבודה המקומיות (`tools/.cache`, `data/photo-review.json`, `data/*.before-review.json`, `*.bak`, `.env`) מוחרגות ב-`.gitignore`; גיבויים נשמרים מחוץ לתיקיית הפרויקט.
- כשמוסיפים צילום: חובה לשמור את שם הצלם, הרישיון והקישור לדף המקור (השדות author, license, page) – הכלים עושים זאת אוטומטית.
```

## סטטיסטיקות מול שחקנים אחרים (Firebase)
`js/core/firebase.js` (חיבור, טעינה מ-CDN, כשל שקט) · `js/core/cloudstats.js` (שליחה + כרטיס התפלגות במסך הסיום) · `firestore.rules` (חוקי אבטחה – מדביקים ב-Firebase Console › Firestore › Rules › Publish).
מבנה: `summaries/{תאריך}_{משחק}_{מצב}` = `{n, b0..b9}` (מסמך אחד לקריאה), ו-`results/{…}_{uid}` = תוצאה אחת לשחקן (מונע כפילות).

## תיבת פניות
`js/feedback.js` (טופס: תקלה / פער בתוכן / הצעה) · `submitFeedback` ב-`js/core/firebase.js` · אוסף `feedback` ב-Firestore. הכתיבה פתוחה רק ליצירה (ראו `firestore.rules`), והקריאה רק דרך Firebase Console › Firestore Database › feedback.
