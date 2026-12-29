// שמירה מקומית (localStorage): הגדרות, התקדמות יומית, סטטיסטיקות ורצף.
// שלב 2 (Supabase): אפשר להחליף את load/save במימוש שמסנכרן לענן מבלי לגעת במשחקים.
import { israelDate, israelYesterday } from './daily.js';
const KEY = 'israeli.v1';
const fresh = () => ({ settings: { mode: 'cities' }, days: {}, stats: {}, streak: { cur: 0, best: 0, last: null }, pcts: {}, queue: [] });
let data;
try { data = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { data = fresh(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* מצב פרטי/מלא */ } };

export const getMode = () => data.settings.mode;
export const setMode = m => { data.settings.mode = m; save(); };

const slot = (game, mode, date = israelDate()) => ((data.days[date] ??= {})[mode] ??= {})[game] ??= {};
export const getGame = (game, mode) => slot(game, mode);
export function saveGame(game, mode, patch) { Object.assign(slot(game, mode), patch); save(); }

export const allDays = () => data.days;   // לאלבום הבולים
export function dayProgress(mode, date = israelDate()) {
  const d = data.days[date]?.[mode] || {};
  return { done: Object.values(d).filter(g => g.done).length, games: d };
}

// רושם סיום משחק יומי (לא אימון): סטטיסטיקות + רצף
export function recordResult(game, mode, { win, score = 0 }) {
  const s = ((data.stats[mode] ??= {})[game] ??= { played: 0, won: 0, scoreSum: 0, best: 0 });
  s.played++; if (win) s.won++; s.scoreSum += score; s.best = Math.max(s.best, score);
  const today = israelDate(), st = data.streak;
  if (st.last !== today) {
    st.cur = st.last === israelYesterday() ? st.cur + 1 : 1;
    st.best = Math.max(st.best, st.cur); st.last = today;
  }
  save();
}
export function streak() {
  const st = data.streak;
  return (st.last === israelDate() || st.last === israelYesterday()) ? st.cur : 0;
}
// אחוזון אישי (מול שחקנים אחרים) – נשמר פעם אחת לכל יום/משחק/מצב
// -1 = נשלח אבל עדיין אין אחוזון (מעט שחקנים); מספר אמיתי נשמר פעם אחת
export function setPct(key, pct) { const c = data.pcts[key]; if (c === undefined || (c === -1 && pct >= 0)) { data.pcts[key] = pct; save(); } }
export const hasPct = key => data.pcts[key] !== undefined;
// תור שליחה לענן: תוצאות שעוד לא נשלחו (אין רשת וכו') – מנסים שוב בכניסה הבאה
export const getQueue = () => data.queue;
export function setQueue(q) { data.queue = q; save(); }
export function stats() {
  const p = Object.values(data.pcts).filter(x => x >= 0);
  return { stats: data.stats, streak: { ...data.streak, cur: streak() }, pct: p.length ? { avg: Math.round(p.reduce((a, b) => a + b, 0) / p.length), n: p.length } : null };
}
export function resetAll() { data = fresh(); save(); }
