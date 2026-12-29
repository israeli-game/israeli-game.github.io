// הבולים: בכל סיום משחק יומי מקבלים בול עם המקום של המשחק. מסך "קיבלת בול", ואלבום. (רק בעיצוב journal)
import { h } from './core/ui.js';
import * as store from './core/storage.js';
import { israelDate } from './core/daily.js';
import { GAMES } from './games/registry.js';

export const ORDER = ['whereami', 'jerusalem', 'emblem', 'northsouth'];
export const gameOf = id => GAMES.find(g => g.id === id);
const FALLBACK = { jerusalem: 'ירושלים', whereami: 'אי שם בארץ', emblem: 'סמל הרשות', northsouth: 'מצפון לדרום' };
export const dm = date => { const [, m, d] = date.split('-').map(Number); return `${d}.${m}`; };

// שם המקום והמספר שעל הבול, מתוך מה שהמשחק כבר שמר
function describe(id, st, world) {
  const name = x => world.byId[x]?.name;
  if (id === 'jerusalem') return { place: 'ירושלים', mark: st.win ? String(st.guesses?.length ?? '') : '–' };
  if (id === 'emblem') return { place: name(st.target), mark: String(st.guesses?.length ?? '') };
  if (id === 'northsouth') return { place: name([...(st.items || [])].sort((a, b) => world.byId[b].lat - world.byId[a].lat)[0]), mark: st.summary || '' };   // המקום הצפוני ביותר
  const best = (st.guesses || []).reduce((b, g, i, a) => g.score > a[b].score ? i : b, 0);                                          // הסבב המוצלח יותר
  return { place: st.spots?.[best]?.seed, mark: (st.score ?? 0).toLocaleString('he') };
}

const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
// כל הטקסט שעל הבול מצויר ב-SVG אחד (600x740), כך שהוא מתכווץ יחד עם הבול בכל גודל
const overprint = (place, mark, date) => {
  const c = place.length > 10 ? 'ישראל' : place, fs = c.length < 8 ? 30 : 23, m = String(mark), pf = Math.min(52, 660 / place.length), w = Math.min(270, Math.max(130, place.length * pf * .43));
  return `<svg class="ov" viewBox="0 0 600 740" aria-hidden="true"><image href="assets/journal/stamp-pink.webp" x="452" y="34" width="110" height="129"/>
<g fill="none" stroke="#a9604a" stroke-width="3.5"><rect x="465" y="48" width="84" height="101"/>${m && m.length < 3 ? '<circle cx="507" cy="98" r="27"/>' : ''}</g><text x="507" y="${m.length < 3 ? 112 : 108}" text-anchor="middle" direction="ltr" font-size="${m.length < 3 ? 40 : m.length < 5 ? 30 : 25}" font-weight="600" fill="#a9604a">${esc(m)}</text>
<text class="hand" x="60" y="640" text-anchor="end" direction="rtl" font-size="${pf.toFixed(1)}" fill="#43342a">${esc(place)}</text><path d="M56 662q${w / 3} -6 ${w} -3" stroke="#43342a" stroke-width="2.5" opacity=".55" fill="none"/>
<g transform="rotate(-11 446 622)"><g filter="url(#ink)" stroke="#2f466b" fill="none"><circle cx="446" cy="622" r="84" stroke-width="6.5"/><circle cx="446" cy="622" r="66" stroke-width="3"/><path d="M530 590q14-10 28 0t28 0M532 618q14-10 28 0t28 0M530 646q14-10 28 0t28 0" stroke-width="5"/></g><g fill="#2f466b" opacity=".9" text-anchor="middle" font-weight="600"><text x="446" y="616" font-size="${fs}">${esc(c)}</text><text x="446" y="652" font-size="32">${esc(date)}</text></g></g></svg>`;
};
function ensureInk() {
  if (document.getElementById('ink')) return;
  document.body.append(h('div', { class: 'ink-defs', 'aria-hidden': 'true', html: '<svg width="0" height="0"><filter id="ink" x="-5%" y="-5%" width="115%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".11" numOctaves="3" seed="2" result="n"/><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 5" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter></svg>' }));
}
export function stampEl(id, { place, mark }, date, { tilt = 0, plain = false } = {}) {
  ensureInk();
  const p = place || FALLBACK[id];
  return h('div', { class: `stamp${plain ? ' plain' : ''}`, role: 'img', 'aria-label': `בול: ${p}`, style: `--tilt:${tilt}deg;background-image:url(assets/journal/stamp-${id}.webp)` },
    plain ? null : h('span', { html: overprint(p, mark, dm(date)) }));
}

export const stampOf = (id, st) => st.stamp || { place: null, mark: '' };
export const stampCount = () => Object.values(store.allDays()).reduce((n, day) => n + Object.values(day).reduce((k, g) => k + Object.values(g).filter(x => x.done).length, 0), 0);

// הבולים שמציצים מהאלבום: מכל הימים ומכל מצבי המשחק, מהחדש לישן, ובולים שונים קודם
export function peekStamps(max = 3) {
  const all = Object.entries(store.allDays()).sort(([a], [b]) => b.localeCompare(a)).flatMap(([, day]) => Object.values(day).flatMap(g => ORDER.filter(id => g[id]?.done).map(id => ({ id, st: g[id] }))));
  const first = all.filter((x, i) => all.findIndex(y => y.id === x.id) === i);
  return [...first, ...all.filter(x => !first.includes(x))].slice(0, max);
}

// ---------- סוף משחק ----------
let overlay = null;
export function closeStamp() { overlay?.remove(); overlay = null; document.documentElement.classList.remove('no-scroll'); }
export function saveStamp(ctx) {
  const st = store.getGame(ctx.game.id, ctx.mode);
  store.saveGame(ctx.game.id, ctx.mode, { stamp: describe(ctx.game.id, st, ctx.world) });
}
export function openStamp(ctx, header) {
  closeStamp();
  const { mode, game } = ctx, date = israelDate(), { games } = store.dayProgress(mode), st = games[game.id];
  const from = ORDER.indexOf(game.id), next = [1, 2, 3].map(i => ORDER[(from + i) % 4]).find(id => !games[id]?.done);
  overlay = h('div', { class: 'stamp-screen', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'קיבלת בול חדש' }, header,
    h('div', { class: 'j-col' },
      h('h2', {}, 'קיבלת בול חדש!'), h('p', { class: 'j-sub' }, `${game.title} • ${st.summary || ''}`),
      h('div', { class: 'big-stamp' }, stampEl(game.id, stampOf(game.id, st), date, { tilt: -2.5 })),
      h('div', { class: 'j-btns' },
        next ? h('a', { class: 'j-btn', href: `#/${next}` }, 'למשחק הבא') : h('a', { class: 'j-btn', href: '#/' }, 'למסך הבית'),
        h('a', { class: 'j-btn alt', href: '#/album' }, 'לאלבום שלי')),
      h('button', { class: 'j-link', type: 'button', onclick: closeStamp }, 'לתוצאה ולשיתוף'),
      h('p', { class: 'j-sub' }, 'הבולים של היום'),
      h('div', { class: 'today' }, ORDER.map((id, i) => games[id]?.done ? stampEl(id, stampOf(id, games[id]), date, { tilt: i % 2 ? 2 : -2, plain: true })
          : h('a', { class: 'slot', href: `#/${id}`, 'aria-label': `עוד לא שוחק: ${gameOf(id).title}` }, '?')))));
  document.body.append(overlay);
  document.documentElement.classList.add('no-scroll');
  overlay.querySelector('.j-btn').focus({ preventScroll: true });
}
// שורה קטנה בתוך מסך התוצאה, לפתיחת הבול שוב
export function attachStampLink(ctx, open) {
  const box = document.querySelector('.gg.gg-res .gg-result .result') || [...ctx.root.querySelectorAll('.result')].find(r => !r.hidden);
  if (!box || box.querySelector('.stamp-row')) return;
  const st = store.getGame(ctx.game.id, ctx.mode);
  box.append(h('button', { class: 'stamp-row', type: 'button', onclick: open }, stampEl(ctx.game.id, stampOf(ctx.game.id, st), israelDate(), { tilt: -3, plain: true }), 'לבול שקיבלת'));
}
