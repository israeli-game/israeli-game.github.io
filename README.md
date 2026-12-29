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
data/photos.json        צילומים (נבנה ע"י tools/fetch_photos.py)
assets/emblems/         סמלי רשויות (tools/fetch_emblems.py)
tools/                  סקריפטי Python להכנת הנתונים (לא נטענים באתר)
```

## עדכון נתונים
```bash
python3 tools/build_entities.py     # אחרי עריכת רשימת הרשויות
python3 tools/fetch_emblems.py      # סמלים מ-Wikidata/Commons
python3 tools/fetch_photos.py       # צילומים (ברירת מחדל: Public Domain / CC0 בלבד)
```

## סטטיסטיקות מול שחקנים אחרים (Firebase)
`js/core/firebase.js` (חיבור, טעינה מ-CDN, כשל שקט) · `js/core/cloudstats.js` (שליחה + כרטיס התפלגות במסך הסיום) · `firestore.rules` (חוקי אבטחה – מדביקים ב-Firebase Console › Firestore › Rules › Publish).
מבנה: `summaries/{תאריך}_{משחק}_{מצב}` = `{n, b0..b9}` (מסמך אחד לקריאה), ו-`results/{…}_{uid}` = תוצאה אחת לשחקן (מונע כפילות).

## תיבת פניות
`js/feedback.js` (טופס: תקלה / פער בתוכן / הצעה) · `submitFeedback` ב-`js/core/firebase.js` · אוסף `feedback` ב-Firestore. הכתיבה פתוחה רק ליצירה (ראו `firestore.rules`), והקריאה רק דרך Firebase Console › Firestore Database › feedback.
