// חלונות עזרה, סטטיסטיקות והגדרות.
import { h, modal, toast } from './core/ui.js';
import * as store from './core/storage.js';
import { GAMES } from './games/registry.js';
import { MODE_SHORT } from './core/entities.js';
import { infoLinks } from './legal.js';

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
  const total = Object.values(stats).flatMap(m => Object.values(m)).reduce((a, s) => a + s.played, 0);
  const cell = (num, label) => h('div', {}, h('b', {}, num), h('span', {}, label));
  const summary = h('div', { class: 'statgrid' }, cell(streak.cur, 'רצף נוכחי'), cell(streak.best, 'רצף שיא'), cell(total, 'משחקים'),
    cell(pct ? pct.avg + '%' : '–', 'אחוזון ממוצע'));
  // לשונית לכל מצב (ברירת מחדל: המצב שנבחר כרגע) – 4 שורות במקום 12, בלי גלילה
  let mode = store.getMode();
  const list = h('div', { class: 'st-list' });
  const tabs = h('div', { class: 'seg', role: 'group', 'aria-label': 'מצב' },
    ...Object.entries(MODE_SHORT).map(([m, t]) => h('button', { type: 'button', 'data-m': m, onclick: () => { mode = m; render(); } }, t)));
  function render() {
    tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === mode)));
    list.replaceChildren(...GAMES.map(g => {
      const s = stats[mode]?.[g.id];
      return h('div', { class: 'st-row' }, h('b', {}, g.title),
        s ? h('div', { class: 'st-nums' }, h('span', {}, h('i', {}, s.played), 'שוחק'), h('span', {}, h('i', {}, Math.round(100 * s.won / s.played) + '%'), 'הצלחה'),
          h('span', {}, h('i', {}, Math.round(s.scoreSum / s.played)), 'ציון ממוצע'), h('span', {}, h('i', {}, Math.round(s.best)), 'שיא'))
          : h('small', {}, 'עוד לא שוחק במצב הזה'));
    }));
  }
  render();
  modal('סטטיסטיקות', h('div', {}, summary, h('div', { class: 'st-tabs' }, tabs), list,
    total ? null : h('p', { class: 'hint', style: 'text-align:center' }, 'שחקו את האתגר היומי הראשון! הרצף נספר בימים שבהם הושלם לפחות משחק יומי אחד.'),
    pct ? h('p', { class: 'hint', style: 'text-align:center' }, `האחוזון הממוצע מחושב על ${pct.n} אתגרים שבהם יותר מ-30 שחקנים השתתפו.`) : null));
}

export function openSettings() {
  modal('הגדרות', h('div', {},
    h('p', {}, 'ההתקדמות, הסטטיסטיקות והרצף נשמרים בדפדפן שלכם בלבד (localStorage).'),
    h('p', {}, 'צילומי המפה (איפה אני בארץ?) וסמלי הרשויות נלקחים מ-Wikimedia Commons; פרטי הרישיון מוצגים במשחק.'),
    h('p', {}, 'פרטיות, עוגיות, הנגשה וקרדיטים:'), infoLinks('info-links in-modal'),
    h('div', { class: 'share-row' }, h('button', { class: 'btn', onclick: () => {
      if (confirm('למחוק את כל ההתקדמות, הסטטיסטיקות והרצף?')) { store.resetAll(); toast('הנתונים נמחקו'); location.hash = '#/'; location.reload(); }
    } }, 'איפוס כל הנתונים'))));
}
