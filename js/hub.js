// מסך הבית (Hub): לוגו, מתג מצב, מטריצת 2×2 של המשחקים, פס סטטוס יומי.
import { h, svgEl } from './core/ui.js';
import * as store from './core/storage.js';
import { msUntilMidnight, fmtCountdown } from './core/daily.js';
import { GAMES } from './games/registry.js';
import { MODES } from './core/entities.js';
import { openHelp, openStats, openSettings } from './dialogs.js';
import { infoLinks } from './legal.js';

const I = {
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M6 20V11M12 20V4M18 20v-6"/></svg>',
  help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.3a2.6 2.6 0 1 1 3.6 2.4c-.7.4-1.1.9-1.1 1.7M12 17.2h.01"/></svg>',
  clock: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  flame: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
};
const icon = (key, label, onclick) => h('button', { class: 'icon-btn', 'aria-label': label, onclick, html: I[key] });

export function topbar({ title, back, onHelp } = {}) {
  const left = h('div', { class: 'group' },
    back ? h('a', { class: 'icon-btn', href: '#/', 'aria-label': 'חזרה לבית', html: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>' }) : icon('gear', 'הגדרות', openSettings));
  const right = h('div', { class: 'group' }, icon('chart', 'סטטיסטיקות', openStats), icon('help', 'איך משחקים', onHelp || (() => openHelp())));
  return h('header', { class: 'topbar' }, left,
    title ? h('h1', { class: 'game-title' }, title) : h('img', { class: 'logo', src: 'assets/logo.png', alt: 'ישראלי' }), right);
}

export function mountHub(root) {
  let mode = store.getMode();
  const grid = h('div', { class: 'grid' });
  const status = h('div', { class: 'status' });
  const modeHint = h('p', { class: 'hint' });
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'מצב משחק' },
    ...MODES.map(([m, t]) =>
      h('button', { type: 'button', 'data-m': m, onclick: () => { mode = m; store.setMode(m); render(); } }, t)));

  function render() {
    seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === mode)));
    modeHint.textContent = { cities: 'כ-80 ערים ברחבי הארץ', extended: 'ערים, מועצות מקומיות ומועצות אזוריות – לחובבי ידיעת הארץ', all: 'כל יישוב בארץ: ערים, מועצות, קיבוצים, מושבים ויישובים קהילתיים – למומחים בלבד' }[mode];
    const { done, games } = store.dayProgress(mode);
    grid.replaceChildren(...GAMES.map(g => {
      const st = games[g.id];
      return h('a', { class: 'card', href: `#/${g.id}` },
        st?.done ? h('span', { class: `done ${st.win ? '' : 'lose'}`, html: I.check, title: st.win ? 'הושלם' : 'שוחק' }) : null,
        h('div', { class: 'art', html: g.art }), h('b', {}, g.title),
        h('small', {}, st?.done && st.summary ? st.summary : g.tagline));
    }));
    const countdown = h('b', {}, fmtCountdown(msUntilMidnight()));
    status.replaceChildren(
      h('div', { class: 'pill' }, `${done}/${GAMES.length} הושלמו`),
      h('div', { class: 'sep' }),
      h('div', { class: 'stat', title: 'רצף ימים' }, h('span', { html: I.flame }), String(store.streak())),
      h('div', { class: 'next' }, h('div', {}, 'אתגר הבא', h('br'), 'בעוד'), countdown, h('span', { html: I.clock })));
    status._cd = countdown;
  }
  root.replaceChildren(topbar(),
    h('div', { class: 'mode-wrap' }, seg, modeHint), grid, status,
    h('div', { class: 'footer' }, 'ישראלי • משחקי גיאוגרפיה יומיים על ארץ ישראל', infoLinks()));
  render();
  const t = setInterval(() => {
    if (status._cd) status._cd.textContent = fmtCountdown(msUntilMidnight());
    if (msUntilMidnight() > 86399000) render();                    // עברנו חצות
  }, 1000);
  return () => clearInterval(t);
}
