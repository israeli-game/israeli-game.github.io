// חלון "הגדרות ומידע" (לשוניות): מדיניות פרטיות, עוגיות ואחסון מקומי, הצהרת נגישות וקרדיטים. נפתח מכפתור ההגדרות ומקישורי התחתית; הכתובת #/info/<לשונית> פותחת אותו מעל מסך הבית/<privacy|cookies|accessibility|credits>
import { h, toast, modal } from './core/ui.js';
import * as store from './core/storage.js';
import { feedbackPanel } from './feedback.js';

const UPDATED = '29 בדצמבר 2026';
export const SECTIONS = [['settings', 'הגדרות'], ['privacy', 'פרטיות'], ['cookies', 'עוגיות'], ['accessibility', 'הנגשה'], ['credits', 'קרדיטים'], ['feedback', 'פנייה']];
let go = () => {};   // מעבר ללשונית אחרת בחלון הפתוח
const tabLink = (k, text) => h('button', { type: 'button', class: 'linkbtn', onclick: () => go(k) }, text);

const ext = (href, text) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
const ul = items => h('ul', {}, items.map(i => h('li', {}, i)));
const contact = () => h('p', {}, 'שאלות, בקשות או הערות: ', tabLink('feedback', 'שליחת פנייה באתר'), '. אין צורך להזדהות או לכתוב פרטים אישיים.');

// מוחק את כל מה שהאתר שמר במכשיר הזה: נתוני המשחק, העדפות, ומזהה ההתחברות האנונימית של Firebase
async function wipeDevice() {
  try { Object.keys(localStorage).filter(k => k.startsWith('israeli') || k.startsWith('firebase')).forEach(k => localStorage.removeItem(k)); } catch { /* מצב פרטי */ }
  try { sessionStorage.clear(); } catch { /* מצב פרטי */ }
  try { await Promise.all(['firebaseLocalStorageDb', 'firebase-heartbeat-database', 'firebase-installations-database'].map(n => new Promise(r => { const q = indexedDB.deleteDatabase(n); q.onsuccess = q.onerror = q.onblocked = () => r(); }))); } catch { /* אין IndexedDB */ }
}

const PAGES = {
  settings: () => [
    h('h2', {}, 'הגדרות'),
    h('p', {}, 'ההתקדמות, הסטטיסטיקות, הרצף והבולים נשמרים בדפדפן שלכם בלבד. פרטים נוספים בלשונית ', tabLink('cookies', 'עוגיות'), '.'),
    h('p', {}, 'איפוס מוחק את כל ההתקדמות, הסטטיסטיקות, הרצף והבולים מהמכשיר הזה.'),
    h('div', { class: 'info-act' }, h('button', { type: 'button', class: 'btn', onclick: () => {
      if (confirm('למחוק את כל ההתקדמות, הסטטיסטיקות והרצף?')) { store.resetAll(); toast('הנתונים נמחקו'); location.hash = '#/'; location.reload(); }
    } }, 'איפוס כל הנתונים')),
    h('p', { class: 'hint' }, 'בלשוניות שלמעלה: מדיניות פרטיות, עוגיות, הנגשה, קרדיטים ושליחת פנייה.'),
  ],
  feedback: () => [
    h('h2', {}, 'שליחת פנייה'),
    h('p', {}, 'נתקלתם בתקלה, מצאתם יישוב או מידע שחסרים, או יש לכם רעיון? כתבו לנו.'),
    feedbackPanel({ onDone: () => closeInfo() }),
  ],
  privacy: () => [
    h('h2', {}, 'מדיניות פרטיות'),
    h('p', { class: 'upd' }, `עודכן לאחרונה: ${UPDATED}`),
    h('p', {}, '"ישראלי" הוא אתר משחקי גיאוגרפיה יומיים, ללא פרסומות וללא הרשמה. אין צורך ליצור משתמש, ואנחנו לא מבקשים שם, כתובת דוא"ל, טלפון, מיקום או כל פרט מזהה אחר (למעט פרטי קשר שתבחרו לכתוב בפנייה).'),
    h('h3', {}, 'איזה מידע נשמר במכשיר שלכם'),
    h('p', {}, 'ההתקדמות במשחקים, הסטטיסטיקות, הרצף, אלבום הבולים והעדפות (מצב משחק, בחירת עיצוב) נשמרים בדפדפן שלכם בלבד. הם לא נשלחים אלינו, ואם תנקו את נתוני הדפדפן או תלחצו על "מחיקת הנתונים מהמכשיר" למטה, הם יימחקו. פרטים בלשונית "עוגיות".'),
    h('h3', {}, 'איזה מידע נשלח לשרת'),
    h('p', {}, 'בסיום משחק יומי (לא באימון) נשלחת תוצאה אנונימית, כדי להראות לכם איך הצלחתם ביחס לשחקנים אחרים. נשלחים רק:'),
    ul(['התאריך, שם המשחק ומצב המשחק (ערים / ערים + מועצות / הכל).', 'הציון, ועשירון הציון (מספר בין 0 ל-9).', 'מזהה אנונימי אקראי של הדפדפן, שנוצר אוטומטית ואינו מכיל שם או פרט מזהה. המזהה נחוץ כדי שלא תיספר אותה תוצאה פעמיים.']),
    h('p', {}, 'את כל זה אנחנו שומרים בבסיס נתונים של Firebase (שירות של Google). בנוסף, האתר שומר מוני סיכום (כמה שחקנים קיבלו כל טווח ציונים), והם מוצגים לכולם בגרף בסיום המשחק. התוצאה האישית עצמה אינה מוצגת לאף אחד, ואין דרך לקשר אותה לאדם מסוים.'),
    h('h3', {}, 'פניות ששלחתם אלינו'),
    h('p', {}, 'דרך "שליחת פנייה" אפשר לדווח על תקלה, על פער בתוכן או להציע שיפור. הפנייה נשמרת בבסיס הנתונים עם: סוג הפנייה, הטקסט שכתבתם, שם הדף שבו הייתם, גודל המסך, סוג העיצוב, המזהה האנונימי ושעת השליחה. פרטי קשר (דוא"ל או טלפון) נשמרים רק אם בחרתם לכתוב אותם. הפניות גלויות רק לבעלת האתר, ונשמרות כל עוד הן נחוצות לטיפול בהן. מי שמסר פרטי קשר ומבקש למחוק את הפנייה, יכול לפנות שוב ולציין את תוכנה, ונמחק אותה.'),
    h('p', {}, 'כדאי לא לכתוב בפנייה מידע אישי שאינו נחוץ.'),
    h('h3', {}, 'מה אנחנו לא עושים'),
    ul(['לא אוספים מידע מזהה, מיקום, אנשי קשר או תכנים מהמכשיר. החריג היחיד הוא פרטי קשר שבחרתם לכתוב בפנייה.', 'לא מציגים פרסומות, לא משתמשים בכלי מעקב או ניתוח התנהגות (אנליטיקס), ולא מעבירים מידע לאחרים לצרכי שיווק.', 'לא מוכרים ולא משתפים נתונים.']),
    h('h3', {}, 'שירותים חיצוניים ומה הם רואים'),
    h('p', {}, 'כמו בכל אתר, כשהדפדפן שלכם פונה לשרת חיצוני, השרת הזה רואה את כתובת ה-IP שלכם ואת סוג הדפדפן. באתר זה מעורבים:'),
    ul([
      h('span', {}, h('b', {}, 'GitHub Pages '), '(GitHub / Microsoft): אחסון האתר.'),
      h('span', {}, h('b', {}, 'Firebase '), '(Google): התחברות אנונימית ושמירת התוצאות האנונימיות. הספרייה נטענת מ-gstatic.com של Google. השרתים עשויים להימצא מחוץ לישראל.'),
      h('span', {}, h('b', {}, 'וואטסאפ '), '(Meta): רק אם לחצתם על "שיתוף בוואטסאפ". הטקסט המשותף כולל את התוצאה בלבד, בלי ספוילרים ובלי פרטים אישיים.'),
    ]),
    h('p', {}, 'לכל אחד מהשירותים האלה יש מדיניות פרטיות משלו, ואין לנו שליטה בה.'),
    h('h3', {}, 'ילדים'),
    h('p', {}, 'האתר מתאים לכל הגילאים, ואינו אוסף מידע אישי מאף אחד, כולל קטינים.'),
    h('h3', {}, 'הזכויות שלכם'),
    h('p', {}, 'מכיוון שאין לנו מידע שמזהה אתכם, אין לנו דרך לדעת איזו תוצאה שייכת למי. אפשר למחוק את כל מה שנשמר במכשיר שלכם בכל רגע (הכפתור למטה). אחרי המחיקה המזהה האנונימי נעלם מהמכשיר, והתוצאות שנשלחו קודם נשארות בסיכום הכללי בלי קשר אליכם. אם יש לכם שאלה או בקשה בנושא, אפשר לפנות אלינו.'),
    contact(),
    h('h3', {}, 'שינויים במדיניות'),
    h('p', {}, 'אם נוסיף יכולת שאוספת מידע נוסף, נעדכן את הדף הזה לפני כן, ותאריך העדכון בראשו יתחלף.'),
    h('div', { class: 'info-act' }, h('button', { type: 'button', class: 'btn', onclick: async () => {
      if (!confirm('למחוק את כל הנתונים שהאתר שמר במכשיר הזה (התקדמות, רצף, בולים ומזהה אנונימי)?')) return;
      await wipeDevice(); toast('הנתונים נמחקו מהמכשיר'); setTimeout(() => { location.hash = '#/'; location.reload(); }, 700);
    } }, 'מחיקת הנתונים מהמכשיר')),
  ],

  cookies: () => [
    h('h2', {}, 'מדיניות עוגיות ואחסון מקומי'),
    h('p', { class: 'upd' }, `עודכן לאחרונה: ${UPDATED}`),
    h('p', {}, h('b', {}, 'האתר עצמו אינו יוצר קובצי עוגיות (cookies).'), ' הוא משתמש באחסון מקומי של הדפדפן, שנחוץ לפעולת המשחקים. לכן אין באתר חלון אישור עוגיות: אין עוגיות פרסום, מעקב או ניתוח שימוש.'),
    h('h3', {}, 'מה נשמר במכשיר ולמה'),
    h('div', { class: 'info-store' }, [
      ['israeli.v1', 'localStorage', 'ההתקדמות היומית, תוצאות, סטטיסטיקות, רצף, בולים, מצב המשחק שנבחר ותוצאות שמחכות לשליחה', 'עד שתמחקו'],
      ['israeli.design', 'localStorage', 'בחירת העיצוב (חדש או קודם)', 'עד שתמחקו'],
      ['israeli.fb, israeli.fb.last', 'localStorage', 'מונה פניות ושעת הפנייה האחרונה, למניעת שליחה חוזרת בטעות', 'עד שתמחקו'],
      ['israeli-refreshed', 'sessionStorage', 'סימון שמונע רענון חוזר אם האתר לא נטען', 'עד סגירת הלשונית'],
      ['firebaseLocalStorageDb ואחרים', 'IndexedDB', 'המזהה האנונימי של Firebase, שנחוץ לשליחת תוצאות לסטטיסטיקה', 'עד שתמחקו'],
    ].map(([n, t, w, u]) => h('div', { class: 'row' }, h('b', { dir: 'ltr' }, n), h('small', {}, `${t} · ${u}`), h('span', {}, w)))),
    h('h3', {}, 'עוגיות של צדדים שלישיים'),
    h('p', {}, 'האתר אינו טוען מערכות פרסום, אנליטיקס או רשתות חברתיות. הפניות לשרתים חיצוניים (GitHub, Google) הן לצורך אחסון האתר והתחברות אנונימית. כל התמונות, הסמלים, המפות והגופנים נשמרים באתר עצמו. ייתכן שחלק מהשרתים האלה מציבים עוגיות טכניות משלהם, ואין לנו שליטה בכך.'),
    h('h3', {}, 'איך מוחקים'),
    ul(['דרך הכפתור למטה (מוחק הכול מהמכשיר הזה).', 'דרך הגדרות הדפדפן: "מחיקת נתוני אתרים" עבור israeli-game.github.io.', 'דרך "איפוס כל הנתונים" בחלון ההגדרות של האתר (מוחק את ההתקדמות והבולים).']),
    h('p', {}, 'שימו לב: מחיקה תאפס את הרצף והבולים, וגם לא תוכלו להמשיך משחק יומי שהתחלת.'),
    h('div', { class: 'info-act' }, h('button', { type: 'button', class: 'btn', onclick: async () => {
      if (!confirm('למחוק את כל הנתונים שהאתר שמר במכשיר הזה?')) return;
      await wipeDevice(); toast('הנתונים נמחקו מהמכשיר'); setTimeout(() => { location.hash = '#/'; location.reload(); }, 700);
    } }, 'מחיקת הנתונים מהמכשיר')),
    h('p', {}, 'פרטים נוספים על המידע שנשלח לשרת: ', tabLink('privacy', 'מדיניות הפרטיות'), '.'),
  ],

  accessibility: () => [
    h('h2', {}, 'הצהרת נגישות'),
    h('p', { class: 'upd' }, `עודכן לאחרונה: ${UPDATED}`),
    h('p', {}, 'אנחנו רוצים שכמה שיותר אנשים יוכלו לשחק ב"ישראלי", ופועלים להנגיש את האתר לפי הנחיות WCAG 2.1 ברמה AA ותקן ישראלי ת"י 5568. האתר טרם עבר בדיקה מקצועית חיצונית, ולכן ייתכנו עדיין חלקים שאינם נגישים במלואם.'),
    h('h3', {}, 'מה כבר קיים'),
    ul(['האתר בעברית, בכיוון ימין לשמאל, ושפת הדף מוגדרת לקוראי מסך.', 'התאמה לטלפון, לטאבלט ולמחשב, ואפשר להגדיל את הטקסט בהגדרות הדפדפן.', 'לחצנים עם תוויות לקוראי מסך, חלונות עם תפקיד מתאים, וסגירת חלונות במקש Esc.', 'סימון בולט של האלמנט הפעיל בניווט במקלדת (Tab).', 'הודעות קצרות באתר מוכרזות לקוראי מסך.', 'כיבוד ההגדרה "הפחתת תנועה" של מערכת ההפעלה: האנימציות, הקונפטי והדוכיפת מושבתים או מופחתים כשהיא פעילה.', 'ללא שמע וללא פרסומות.']),
    h('h3', {}, 'מגבלות ידועות'),
    ul(['המשחקים מבוססים על מפות, תמונות וסמלים, ולכן חלקם מסתמכים על ראייה. במשחק "איפה אני בארץ?" ובמשחק "סמל הרשות" אין חלופה טקסטואלית לתמונה עצמה.', 'מפות המשחקים (גרירה, התקרבות ובחירת נקודה) נוחות יותר בעכבר או במגע, ופחות במקלדת בלבד.', 'בצילומים מאתר Wikimedia Commons אין תיאור טקסטואלי מלא.', 'חלק מהאיורים בעיצוב החדש, כמו הבולים והדוכיפת, הם קישוטיים בלבד.']),
    h('h3', {}, 'נתקלתם בבעיה?'),
    h('p', {}, 'נשמח לשמוע על כל קושי, ונשתדל לטפל בו בהקדם. אפשר לבחור "תקלה" ולכתוב מה הבעיה, באיזה עמוד, ובאיזו טכנולוגיה מסייעת.'),
    contact(),
    h('p', {}, 'אם נדרשת התאמה נגישות שאינה מתאפשרת באתר, נשתדל להציע חלופה סבירה.'),
  ],

  credits: () => [
    h('h2', {}, 'קרדיטים ורישיונות'),
    h('p', { class: 'upd' }, `עודכן לאחרונה: ${UPDATED}`),
    h('p', {}, 'האתר נבנה בעזרת תוכן חופשי של אנשים רבים. תודה לכולם.'),
    h('h3', {}, 'מפות ומידע גיאוגרפי'),
    ul([
      h('span', {}, 'מפת רקע (איפה אני בארץ?): ', ext('https://commons.wikimedia.org/wiki/File:Israel_relief_location_map-blank.jpg', 'Eric Gaba'), ', רישיון CC BY-SA 3.0, Wikimedia Commons.'),
      h('span', {}, 'כבישים וגבולות על המפה: © ', ext('https://www.openstreetmap.org/copyright', 'תורמי OpenStreetMap'), ', רישיון ODbL.'),
      h('span', {}, 'רשימת היישובים, המחוזות והמועצות: רשימת הישובים הרשמית של מדינת ישראל (data.gov.il). קואורדינטות וסיווג יישובים: Wikidata (CC0).'),
    ]),
    h('h3', {}, 'צילומים וסמלים'),
    ul([
      h('span', {}, 'הצילומים במשחק "איפה אני בארץ?" נלקחו מ-', ext('https://commons.wikimedia.org/', 'Wikimedia Commons'), ' ונשמרים באתר עצמו (הדפדפן שלכם לא פונה ל-Wikimedia בזמן המשחק). הצילומים הוקטנו וכווצו לצורך האתר, ללא שינוי אחר. שם הצלם, הרישיון (בעיקר CC BY, CC BY-SA ו-CC0) וקישור למקור מוצגים לצד כל צילום בסיום הסבב. תמונות ברישיון CC BY-SA מופצות כאן באותו רישיון. ', ext('photo-credits.html', 'רשימה מלאה של כל הצילומים, הצלמים והרישיונות'), '.'),
      h('span', {}, 'סמלי הרשויות מ-Wikimedia Commons ומ-Wikidata. הרישיון והמקור של כל סמל מוצגים בסיום המשחק "סמל הרשות". הסמלים הם סמלים רשמיים של הרשויות, והשימוש בהם כאן לצורך חינוכי ומידעי.'),
    ]),
    h('p', {}, 'אם אתם בעלי זכויות בתוכן ומבקשים הסרה או תיקון של קרדיט, פנו אלינו (בחרו "פער בתוכן"):'),
    contact(),
    h('h3', {}, 'תוכנות וגופנים'),
    ul([
      h('span', {}, ext('https://leafletjs.com', 'Leaflet 1.9.4'), ' (Vladimir Agafonkin), רישיון BSD-2-Clause: תצוגת המפות.'),
      h('span', {}, ext('https://firebase.google.com', 'Firebase'), ' (Google), רישיון Apache 2.0: התחברות אנונימית ושמירת התוצאות האנונימיות.'),
      h('span', {}, 'גופנים Assistant, Suez One ו-Gveret Levin מ-', ext('https://fonts.google.com', 'Google Fonts'), ', רישיון SIL Open Font License 1.1. הגופנים מאוחסנים באתר עצמו.'),
    ]),
  ],
};

let sheet = null;
export function closeInfo() { sheet?.close(); }

export function openInfo(tab = 'settings') {
  closeInfo();
  const panel = h('section', { class: 'info-body', role: 'tabpanel', tabindex: '-1' });
  const tabs = h('div', { class: 'info-tabs', role: 'tablist', 'aria-label': 'הגדרות ומידע' }, SECTIONS.map(([k, t]) =>
    h('button', { type: 'button', role: 'tab', 'data-k': k, onclick: () => show(k) }, t)));
  function show(k) {
    if (!Object.hasOwn(PAGES, k)) k = 'settings';
    tabs.querySelectorAll('button').forEach(b => { const on = b.dataset.k === k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on) b.scrollIntoView({ inline: 'center', block: 'nearest' }); });
    panel.replaceChildren(...PAGES[k]());
    panel.closest('.modal-body')?.scrollTo(0, 0);
  }
  const m = modal('הגדרות ומידע', h('div', {}, tabs, panel));
  const back = m.body.closest('.modal-back'), dlg = m.body.closest('.modal');
  back.classList.add('sheet');
  go = show; sheet = { close: () => { m.close(); go = () => {}; sheet = null; } };
  show(tab);
  // ידית גרירה (בטלפון): גוררים את החלון למטה כדי לסגור אותו
  const grip = h('div', { class: 'sheet-grip', 'aria-hidden': 'true' }, h('i', {}));
  dlg.prepend(grip);
  let y0 = null;
  const head = dlg.querySelector('.modal-head');
  for (const el of [grip, head]) {
    el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; y0 = e.clientY; el.setPointerCapture(e.pointerId); dlg.style.transition = 'none'; });
    el.addEventListener('pointermove', e => { if (y0 == null) return; dlg.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; });
    const end = e => {
      if (y0 == null) return; const dy = e.clientY - y0; y0 = null; dlg.style.transition = '';
      if (dy > 90) sheet?.close(); else dlg.style.transform = '';
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  tabs.querySelector('[aria-selected=true]')?.focus({ preventScroll: true });
}

// שורת קישורים קטנה: בתחתית דף הבית. כל קישור פותח את החלון בלשונית המתאימה
export const infoLinks = (cls = 'info-links') => h('nav', { class: cls, 'aria-label': 'מידע משפטי' },
  SECTIONS.filter(([k]) => k !== 'settings').flatMap(([k, t], i) => [i ? h('span', { 'aria-hidden': 'true' }, ' · ') : null,
    h('a', { href: `#/info/${k}`, onclick: e => { e.preventDefault(); openInfo(k); } }, t)]));
