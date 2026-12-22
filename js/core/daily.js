// אתגר יומי ללא שרת: זרע פסאודו-אקראי דטרמיניסטי לפי התאריך בשעון ישראל.
const TZ = 'Asia/Jerusalem';

export function israelDate(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function israelYesterday() {
  const [y, m, d] = israelDate().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - 1));
  return dt.toISOString().slice(0, 10);
}
export function msUntilMidnight(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hourCycle: 'h23',
    hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(now).map(x => [x.type, x.value]));
  const secs = (+p.hour) * 3600 + (+p.minute) * 60 + (+p.second);
  return (86400 - secs) * 1000 - now.getMilliseconds();
}
export const fmtCountdown = ms => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 3600), Math.floor(s % 3600 / 60), s % 60].map(n => String(n).padStart(2, '0')).join(':');
};
// שעה ביום המשחק מס' (לקיצור "ספירת אתגרים" בשיתוף)
export function dayNumber(date = israelDate()) {
  const [y, m, d] = date.split('-').map(Number);
  return Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(2026, 0, 1)) / 86400000) + 1;
}

export function hashString(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909);
  return (h ^= h >>> 16) >>> 0;
}
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
// rng לפי (משחק, מצב) ותאריך; באימון חופשי – זרע אקראי
export function makeRng(game, mode, practice) {
  const seed = practice ? (Math.random() * 2 ** 32) >>> 0 : hashString(`${israelDate()}|${game}|${mode}`);
  const rng = mulberry32(seed);
  rng.int = n => Math.floor(rng() * n);
  rng.pick = arr => arr[rng.int(arr.length)];
  rng.shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = rng.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return rng;
}
