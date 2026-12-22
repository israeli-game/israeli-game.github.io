// חלונות עזרה, סטטיסטיקות והגדרות.
import { h, modal, toast } from './core/ui.js';
import * as store from './core/storage.js';
import { GAMES } from './games/registry.js';
import { MODE_SHORT } from './core/entities.js';

export function openHelp(game) {
  const body = game
    ? h('div', { html: game.help })
    : h('div', {}, h('p', {}, 'ישראלי הוא פורטל של ארבעה משחקי גיאוגרפיה יומיים על ארץ ישראל. בכל יום, בחצות (שעון ישראל), מתחדש אתגר זהה לכולם.'),
        h('ul', {}, GAMES.map(g => h('li', {}, h('b', {}, g.title + ': '), g.tagline))),
        h('p', {}, 'אפשר לעבור בין "ערים בלבד", "ערים + מועצות" ו"הכל" (כולל כל הקיבוצים, המושבים והיישובים) – לכל מצב אתגר נפרד. בכל משחק יש גם אימון חופשי ללא הגבלה, וכפתור שיתוף לוואטסאפ ללא ספוילרים.'));
  modal(game ? `איך משחקים – ${game.title}` : 'איך משחקים', body);
}

export function openStats() {
  const { stats, streak, pct } = store.stats();
  const rows = [];
  for (const [mode, label] of Object.entries(MODE_SHORT))
    for (const g of GAMES) {
      const s = stats[mode]?.[g.id]; if (!s) continue;
      rows.push(h('tr', {}, h('td', {}, `${g.title} (${label})`), h('td', {}, s.played), h('td', {}, Math.round(100 * s.won / s.played) + '%'), h('td', {}, Math.round(s.scoreSum / s.played))));
    }
  modal('סטטיסטיקות', h('div', {},
    h('div', { class: 'statgrid' },
      h('div', {}, h('b', {}, streak.cur), h('span', {}, 'רצף נוכחי')),
      h('div', {}, h('b', {}, streak.best), h('span', {}, 'רצף שיא')),
      h('div', {}, h('b', {}, rows.length ? Object.values(stats).flatMap(m => Object.values(m)).reduce((a, s) => a + s.played, 0) : 0), h('span', {}, 'משחקים'))),
    pct ? h('p', { class: 'hint', style: 'text-align:center' }, `אחוזון ממוצע מול שחקנים אחרים: ${pct.avg}% (על סמך ${pct.n} אתגרים)`) : null,
    rows.length ? h('table', { class: 'st' }, h('thead', {}, h('tr', {}, h('th', {}, 'משחק'), h('th', {}, 'שוחק'), h('th', {}, 'הצלחה'), h('th', {}, 'ציון ממוצע'))), h('tbody', {}, rows))
      : h('p', {}, 'עדיין אין נתונים – שחקו את האתגר היומי הראשון! הרצף נספר בימים שבהם הושלם לפחות משחק יומי אחד.')));
}

export function openSettings() {
  modal('הגדרות', h('div', {},
    h('p', {}, 'ההתקדמות, הסטטיסטיקות והרצף נשמרים בדפדפן שלכם בלבד (localStorage).'),
    h('p', {}, 'צילומי המפה (איפה אני בארץ?) וסמלי הרשויות נלקחים מ-Wikimedia Commons; פרטי הרישיון מוצגים במשחק.'),
    h('div', { class: 'share-row' }, h('button', { class: 'btn', onclick: () => {
      if (confirm('למחוק את כל ההתקדמות, הסטטיסטיקות והרצף?')) { store.resetAll(); toast('הנתונים נמחקו'); location.hash = '#/'; location.reload(); }
    } }, 'איפוס כל הנתונים'))));
}
