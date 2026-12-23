// "איפה היית ביחס לשאר השחקנים": שליחת התוצאה היומית (פעם אחת) + כרטיס התפלגות במסך הסיום.
// נכנס למסך הסיום של כל משחק מבחוץ (main.js) – בלי לגעת בקבצי המשחקים.
import { h } from './ui.js';
import { israelDate } from './daily.js';
import * as store from './storage.js';
import { submitResult, fetchSummary, bucketOf, keyOf, BUCKETS } from './firebase.js';

const FADE = 30;   // עד כמה שחקנים אמיתיים ההערכה ההתחלתית מתמזגת איתם (ונעלמת בהדרגה)
// התפלגות התחלתית משוערת לכל משחק (עשרה עשירוני ציון, מנמוך לגבוה) – משמשת רק להצגה, לא נשמרת בענן
const PRIOR = {
  northsouth: [1, 1, 2, 3, 5, 8, 12, 16, 18, 34],
  emblem: [0, 2, 3, 4, 6, 9, 13, 16, 20, 27],
  jerusalem: [8, 1, 2, 3, 5, 9, 14, 18, 22, 18],
  whereami: [3, 5, 8, 12, 15, 17, 16, 12, 8, 4],
};
export function blend(real, game) {
  const n = real.reduce((a, b) => a + b, 0), mass = Math.max(0, FADE - n), pr = PRIOR[game] || PRIOR.whereami, tot = pr.reduce((a, b) => a + b, 0);
  return real.map((c, i) => c + pr[i] * mass / tot);
}
const MODE_NAME = { cities: 'ערים', extended: 'ערים + מועצות', all: 'הכל' };

// אחוז השחקנים האחרים שהתוצאה שלי טובה מהם (שוויון נחשב חצי)
export function percentile(hist, mine) {
  const n = hist.reduce((a, b) => a + b, 0), others = n - 1;
  if (others <= 0) return 0;
  const below = hist.slice(0, mine).reduce((a, b) => a + b, 0), same = hist[mine] - 1;
  return Math.round(100 * (below + same / 2) / others);
}

// צבע העמודה שלי: מאדום (0%) דרך כתום לירוק (100%) לפי אחוזי ההצלחה
const successColor = t => `hsl(${Math.round(8 + t * 122)} 55% ${Math.round(58 - Math.sin(t * Math.PI) * 4)}%)`;

export function buildCard({ hist, real, mine, mode }) {
  const n = real.reduce((a, b) => a + b, 0), est = n < FADE;
  const pct = percentile(hist, mine), max = Math.max(...hist);
  const bars = hist.map((c, i) => h('div', { class: 'bar-col', title: est ? '' : `${c} שחקנים` },
    h('div', { class: `bar${i === mine ? ' me' : ''}${est && i !== mine ? ' est' : ''}`,
      style: `height:${Math.max(4, Math.round(100 * c / max))}%${i === mine ? `;background:${successColor((i + 0.5) / BUCKETS)}` : ''}` })));
  return h('div', { class: 'panel cloud-card' },
    h('b', { class: 'pct' }, `${est ? 'בערך ' : ''}הצלחתם יותר מ-${pct}% מהשחקנים${pct >= 50 ? ' 🎉' : ''}`),
    h('div', { class: 'bars', role: 'img', 'aria-label': 'התפלגות הציונים של השחקנים' }, bars),
    h('div', { class: 'bar-axis' }, h('span', {}, '0%'), h('span', {}, '100%')),
    h('p', { class: 'hint' }, est
      ? `הערכה ראשונית – עד כה ${n === 1 ? 'שחקן אחד' : n + ' שחקנים'} במצב "${MODE_NAME[mode]}". ככל שיצטרפו עוד שחקנים התמונה תהיה מדויקת יותר. העמודה הצבעונית – אתם.`
      : `${n} שחקנים השלימו את האתגר היום (מצב "${MODE_NAME[mode]}"). העמודה הצבעונית – אתם.`));
}

// איפה להכניס את הכרטיס: בתוך מסך הסיכום של "איפה אני" (שכבה מלאה), אחרת בתוך תיבת התוצאה, אחרת בסוף המשחק
function place(root, card) {
  const gg = root.querySelector('.gg-result');
  if (gg) return gg.append(card);
  const res = [...root.querySelectorAll('.result')].find(r => !r.hidden);
  res ? res.append(card) : root.append(card);   // בתוך תיבת התוצאה: בנייד – גלילה אחת, במחשב – בקובייה הצדדית
}

let seq = 0;
// קוראים אחרי סיום משחק יומי (או כשחוזרים למשחק שהסתיים). מחזיר פונקציית ניקוי.
export function showCloudStats(ctx, score) {
  if (ctx.practice || typeof score !== 'number') return () => {};
  const { mode, root } = ctx, game = ctx.game?.id ?? ctx.game, date = israelDate(), key = keyOf(date, game, mode), mine = bucketOf(game, score);
  const my = ++seq; let card = null, obs = null, dead = false;
  (async () => {
    let q = store.getQueue();
    const queued = q.find(x => x.key === key);
    if (!store.hasPct(key) || queued) {
      // שולחים (פעם אחת). 'denied' = כבר נשלח קודם / החוקים עוד לא פורסמו – לא מנסים שוב ושוב
      const r = await submitResult({ date, game, mode, score });
      q = store.getQueue().filter(x => x.key !== key);
      if (r === 'fail') q.push({ key, date, game, mode, score, tries: (queued?.tries || 0) + 1 });
      store.setQueue(q.filter(x => x.tries < 5));
      if (r === 'ok') store.setPct(key, -1);                   // סימון "נשלח"; האחוזון האמיתי יעודכן אחרי הקריאה
    }
    const sum = await fetchSummary({ date, game, mode });
    if (!sum || dead || my !== seq) return;
    if (sum.n === 0 || sum.h[mine] === 0) { sum.h[mine]++; sum.n++; }  // התוצאה שלי עוד לא נספרה (שליחה נכשלה) – מציגים כאילו כן
    if (sum.n >= FADE) store.setPct(key, percentile(sum.h, mine));   // אחוזון אישי נשמר רק מנתונים אמיתיים
    card = buildCard({ hist: blend(sum.h, game), real: sum.h, mine, mode });
    place(root, card);
    // המשחק יכול לצייר מחדש את מסך הסיום אחרי שהכרטיס נכנס – מוודאים שהוא נשאר
    let raf = 0;
    obs = new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (!dead && !card.isConnected) place(root, card); }); });
    obs.observe(root, { childList: true, subtree: true });
  })().catch(() => {});
  return () => { dead = true; obs?.disconnect(); card?.remove(); };
}

// בכניסה לאתר: שולח תוצאות שהמתינו בתור (למשל כי לא הייתה רשת)
export async function flushQueue() {
  for (const x of store.getQueue()) {
    const r = await submitResult(x);
    if (r !== 'fail') store.setQueue(store.getQueue().filter(y => y.key !== x.key));
    else break;
  }
}
