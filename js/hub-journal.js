// מסך הבית בעיצוב "גלויות ובולים". כל המידות ביחידות u (1/424 מרוחב המסך), לפי התמונה המאושרת.
import { h } from './core/ui.js';
import * as store from './core/storage.js';
import { msUntilMidnight, fmtCountdown } from './core/daily.js';
import { MODES } from './core/entities.js';
import { openHelp, openStats, openSettings } from './dialogs.js';
import { ORDER, gameOf, stampEl, stampOf, stampCount, peekStamps } from './stamps.js';
import { headBird } from './hoopoe.js';
import { infoLinks } from './legal.js';

const IC = {
  gear: '<path d="M12 3h4l.8 3.2 2.3 1 2.9-1.7 2.8 2.8-1.7 2.9 1 2.3 3.2.8v4l-3.2.8-1 2.3 1.7 2.9-2.8 2.8-2.9-1.7-2.3 1L16 28h-4l-.8-3.2-2.3-1-2.9 1.7-2.8-2.8 1.7-2.9-1-2.3L1.2 17v-4l3.2-.8 1-2.3L3.7 7l2.8-2.8 2.9 1.7 2.3-1z" transform="translate(2.300 1.200) scale(.9)"/><circle cx="15" cy="15" r="4.3"/>',
  chart: '<path d="M5 16h5v11H5zM14 11h5v16h-5zM23 5h5v22h-5z"/>',
  help: '<circle cx="15" cy="15" r="12"/><path d="M11.500 12a3.600 3.600 0 1 1 5.200 3.200c-1.200.7-1.600 1.300-1.600 2.600M15.100 21.300v.1"/>',
};
const btn = (k, label, onclick) => h('button', { type: 'button', class: 'j-ic', 'aria-label': label, onclick, html: `<svg viewBox="0 0 30 30">${IC[k]}</svg>` });
export const journalHeader = () => h('header', { class: 'j-head' }, h('a', { class: 'j-logo', href: '#/' }, 'ישראלי'), headBird(),
  h('div', { class: 'j-ics' }, btn('gear', 'הגדרות', openSettings), btn('chart', 'סטטיסטיקות', openStats), btn('help', 'איך משחקים', () => openHelp())));

const HINT = { cities: 'כ-80 ערים ברחבי הארץ', extended: 'ערים ומועצות, לחובבי ידיעת הארץ', all: 'כל היישובים בארץ, למומחים בלבד' };
const TAG = { whereami: '2 סבבים של זיהוי מיקום • ציוני דרך', emblem: 'זיהוי לפי הסמל הרשמי • ציוני דרך' };

// במחשב: במה רחבה של 1180x650 יחידות, והשביל עובר בין הגלויות שבשורה ויורד לאלבום
const wide = matchMedia('(min-width:900px)');
function wideTrail([A, B, C, D], E) {
  const link = (p, q) => [[p.x - 11, p.y + p.k * .5], [p.x - 50, p.y + p.k * .5], [q.r + 50, q.y + q.k * .5], [q.r + 13, q.y + q.k * .5]];
  const L = [link(A, B), link(B, C), link(C, D), [[D.cx - 20, D.b + 10], [D.cx - 26, D.b + 40], [E.cx + 6, E.y - 50], [E.cx + 4, E.y - 13]]];
  return `<svg viewBox="0 0 1180 650" fill="none" stroke="#34618a" stroke-width="3" stroke-dasharray="9 7"><path d="${L.map(([p, a, b, q]) => `M${p}C${a} ${b} ${q}`).join('')}"/><g fill="#34618a" stroke="none">${L.map(([, , , [x, y]]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join('')}</g></svg>`;
}

export function mountJournal(root) {
  let mode = store.getMode();
  const seg = h('div', { class: 'j-tabs', role: 'group', 'aria-label': 'מצב משחק' }, MODES.map(([m, t]) =>
    h('button', { type: 'button', 'data-m': m, onclick: () => { mode = m; store.setMode(m); render(); } }, t)));
  const hint = h('p', { class: 'j-hint' }), cards = h('div', {}), trail = h('div', { class: 'trail', 'aria-hidden': 'true' }), end = h('div', { class: 'end end-a' });
  let cd;
  function render() {
    seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === mode)));
    hint.textContent = HINT[mode];
    const { games } = store.dayProgress(mode), done = ORDER.filter(id => games[id]?.done).length, n = stampCount();
    cards.replaceChildren(...ORDER.map(id => {
      const g = gameOf(id), st = games[id];
      return h('a', { class: `pc pc-${id}`, href: `#/${id}` }, h('i', { class: 'ph', style: `background-image:url(assets/journal/photo-${id}.webp)` }),
        h('b', {}, g.title), h('small', {}, st?.done && st.summary ? `הושלם • ${st.summary}` : TAG[id] || g.tagline),
        st?.done ? h('span', { class: 'mini' }, stampEl(id, st.stamp || {}, '2026-01-01', { tilt: 6, plain: true })) : null);
    }));
    cd = h('b', { class: 'n' }, fmtCountdown(msUntilMidnight()));
    const stops = h('span', { class: 'stops', role: 'img', 'aria-label': `${done} מתוך 4 הושלמו` }, ORDER.map(id => h('u', { class: games[id]?.done ? 'on' : '' })));
    const book = h('a', { class: 'bk', href: '#/album', 'aria-label': `לאלבום הבולים שלי, ${n} בולים` },
      peekStamps().map(({ id, st }, i) => h('span', { class: 'peek', style: `--i:${i}` }, stampEl(id, stampOf(id, st), '2026-01-01', { plain: true }))),
      h('span', { class: 'bk-cover' }, h('b', {}, 'הבולים שלי'), h('small', {}, n === 0 ? 'לאלבום' : n === 1 ? 'בול אחד' : `${n} בולים`)));
    const streak = h('b', {}, `רצף: ${store.streak()}`), flame = h('i', { class: 'flame' }), nextT = h('span', {}, 'האתגר הבא בעוד');
    end.replaceChildren(book, h('div', { class: 'note' }, h('div', {}, flame, streak), h('div', {}, nextT, cd)), h('div', { class: 'today4' }, h('b', {}, `${done}/4 היום`), stops));
  }
  // השביל המקווקו: נמתח בין הגלויות לפי המקום האמיתי שלהן, בכל גודל מסך
  function drawTrail() {
    if (wide.matches) {
      const v = trail.clientWidth / 1180; if (!v) return;
      const box = e => { const x = e.offsetLeft / v, y = e.offsetTop / v, w = e.offsetWidth / v, k = e.offsetHeight / v; return { x, y, r: x + w, b: y + k, cx: x + w / 2, k }; };
      trail.innerHTML = wideTrail([...cards.children].map(box), box(end.querySelector('.bk'))); return;
    }
    const u = trail.clientWidth / 424, H = trail.clientHeight / u; if (!u) return;
    const [A, B, C, D] = [...cards.children].map(e => { const x = e.offsetLeft / u, y = e.offsetTop / u, w = e.offsetWidth / u, k = e.offsetHeight / u; return { x, y, r: x + w, b: y + k, cx: x + w / 2, k }; });
    const dots = [], line = (p, c1, c2, q) => { dots.push(q); return `M${p}C${c1} ${c2} ${q}`; };
    const roomy = C.y - A.b > 34;
    const d = [
      line([A.r + 8, A.y + A.k * .42], [A.r + 45, A.y + A.k * .2], [B.cx + 2, A.y + A.k * .1], [B.cx + 5, B.y - 12]),
      roomy ? line([B.x - 6, B.y + B.k * .62], [B.x - 45, B.y + B.k * .8], [C.cx + 5, C.y - 50], [C.cx, C.y - 11])
        : line([B.x - 5, B.y + B.k * .55], [B.x - 34, B.y + B.k * .56], [C.r + 34, C.y + 6], [C.r + 9, C.y + 30]),
      roomy ? line([B.cx - 5, B.b + 8], [B.cx - 20, B.b + 62], [C.r + 40, C.y + C.k * .5], [C.r + 11, C.y + C.k * .47])
        : line([B.x + 26, B.b + 7], [B.x + 6, B.b + 26], [C.r + 30, C.y + C.k * .5], [C.r + 9, C.y + C.k * .62]),
      roomy ? line([C.r - 30, C.b + 7], [C.r - 6, C.b + 30], [D.x - 34, D.b - 30], [D.x - 10, D.b - D.k * .36])
        : line([C.r + 6, C.b - 26], [C.r + 26, C.b - 22], [D.x - 30, D.y + D.k * .42], [D.x - 9, D.y + D.k * .36])];
    d.push(line([D.x + 16, D.b + 8], [D.x - 4, D.b + 34], [D.x - 20, H - 62], [198, H - 74]));                // השביל מסתיים באלבום
    trail.innerHTML = `<svg viewBox="0 0 424 ${H}" fill="none" stroke="#34618a" stroke-width="3" stroke-dasharray="8 6"><path d="${d.join('')}"/><g fill="#34618a" stroke="none">${dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5"/>`).join('')}</g></svg>`;
  }
  root.replaceChildren(journalHeader(), h('main', { class: 'scene' }, h('i', { class: 'brush', 'aria-hidden': 'true' }), seg, hint,
    trail, cards, end), infoLinks());
  render(); drawTrail();
  const ro = new ResizeObserver(drawTrail); ro.observe(trail);
  const t = setInterval(() => { cd.textContent = fmtCountdown(msUntilMidnight()); if (msUntilMidnight() > 86399000) render(); }, 1000);
  return () => { clearInterval(t); ro.disconnect(); };
}
