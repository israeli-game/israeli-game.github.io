// אלבום הבולים: ספר עם כריכת עור ודפים שמתהפכים. עמוד לכל יום (ומצב משחק). במסך רחב רואים שני עמודים.
// הספר עברי: הכריכה בצד ימין, והימים מתקדמים שמאלה.
import { h } from './core/ui.js';
import * as store from './core/storage.js';
import { israelDate } from './core/daily.js';
import { MODES } from './core/entities.js';
import { ORDER, gameOf, stampEl, stampOf, stampCount } from './stamps.js';

const longDate = date => new Intl.DateTimeFormat('he-IL', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(date + 'T12:00:00Z'));
const corners = () => ['a', 'b', 'c', 'd'].map(c => h('i', { class: 'cr ' + c }));

function dayPage({ date, mode, today }) {
  const games = store.allDays()[date]?.[mode] || {}, n = ORDER.filter(id => games[id]?.done).length;
  return h('div', { class: `leaf m-${mode}` }, h('div', { class: 'frame' }),
    h('h3', {}, today ? 'הבולים של היום' : longDate(date)),
    h('p', {}, h('b', {}, MODES.find(m => m[0] === mode)[1]), ` • ${n}/4${today ? ' • ' + longDate(date) : ''}`),
    h('div', { class: 'slots' }, ORDER.map((id, i) => {
      const st = games[id], g = gameOf(id);
      return h('figure', {}, st?.done ? h('div', { class: 'mount' }, corners(), stampEl(id, stampOf(id, st), date, { tilt: [.8, -1, -.8, 1][i] }))
        : today ? h('a', { class: 'mount empty', href: `#/${id}`, onclick: () => store.setMode(mode), 'aria-label': `לשחק: ${g.title}` }, corners(), h('span', {}, 'לשחק ולאסוף'))
          : h('div', { class: 'mount empty' }, corners()), h('figcaption', {}, g.title));
    })));
}
const introPage = total => h('div', { class: 'leaf intro' }, h('div', { class: 'frame' }), h('h3', {}, 'אלבום הבולים שלי'),
  h('p', {}, total ? `${total === 1 ? 'בול אחד' : total + ' בולים'} מרחבי הארץ` : 'כאן יודבקו הבולים מרחבי הארץ'), h('div', { class: 'intro-trail', 'aria-hidden': 'true', html: '<svg viewBox="0 0 200 60"><path d="M14 44C50 4 84 60 116 30S164 8 186 18" fill="none" stroke="#7a4427" stroke-width="3" stroke-dasharray="8 7"/><circle cx="12" cy="46" r="5" fill="#7a4427"/><circle cx="188" cy="18" r="6" fill="#e8823a"/></svg>' }));

export function mountAlbum(root, header) {
  const today = israelDate(), cur = store.getMode(), days = store.allDays(), total = stampCount(), wide = matchMedia('(min-width:820px)');
  const pages = [];
  for (const date of [...new Set([...Object.keys(days), today])].sort()) for (const [mode] of MODES)
    if (date === today || Object.values(days[date] || {}).some(m => Object.values(m).some(g => g.done))) pages.push({ date, mode, today: date === today });
  const start = pages.findIndex(p => p.today && p.mode === cur);

  const book = h('div', { class: 'book' }), count = h('span', { class: 'pgno' });
  const prev = h('button', { type: 'button', class: 'j-btn alt', onclick: () => turn(-1) }, 'לעמוד הקודם'), next = h('button', { type: 'button', class: 'j-btn alt', onclick: () => turn(1) }, 'לעמוד הבא');
  let list, at, busy = false, dead = false;
  // כל דף מגיע עם פינות מקופלות למעלה: שמאל = העמוד הבא, ימין = העמוד הקודם
  const leaf = i => {
    const el = list[i] ? (list[i].intro ? introPage(total) : dayPage(list[i])) : h('div', { class: 'leaf' }, h('div', { class: 'frame' })), p = per(), s = i - i % p;
    if (s + p < list.length && i === s + p - 1) el.append(h('button', { type: 'button', class: 'fold next', 'aria-label': 'לעמוד הבא', onclick: () => turn(1) }));
    if (s > 0 && i === s) el.append(h('button', { type: 'button', class: 'fold prev', 'aria-label': 'לעמוד הקודם', onclick: () => turn(-1) }));
    return el;
  };
  const per = () => wide.matches ? 2 : 1;
  function setup() {
    const keep = list?.[at];
    list = per() === 2 && pages.length % 2 ? [{ intro: true }, ...pages] : [...pages];
    let i = keep ? list.indexOf(keep) : -1; if (i < 0) i = list.indexOf(pages[start]);
    at = i - i % per(); show();
  }
  function side(cls, el) { return h('div', { class: 'side ' + cls }, el); }
  function show() {
    busy = false;
    book.classList.toggle('spread', per() === 2);
    book.replaceChildren(h('div', { class: 'back' }), ...(per() === 2 ? [side('right', leaf(at)), side('left', leaf(at + 1))] : [side('left', leaf(at))]));
    prev.disabled = at === 0; next.disabled = at + per() >= list.length;
    prev.parentElement?.classList.toggle('single', list.length <= per());
    count.textContent = list.length > per() ? `${at / per() + 1} מתוך ${Math.ceil(list.length / per())}` : '';
  }
  // הפיכת דף סביב השדרה
  function flip(front, back, fwd, ms, done, delay = 0) {
    const f = h('div', { class: 'side left flip' }, h('div', { class: 'face' }, front), h('div', { class: 'face rear' }, back || h('div', { class: 'leaf blank' })));
    book.append(f); busy = true;
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, end = () => { if (!dead) done(); };
    const a = f.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }], { duration: calm ? 1 : ms, delay: calm ? 0 : delay, easing: 'cubic-bezier(.4,.1,.3,1)', direction: fwd ? 'normal' : 'reverse', fill: 'both' });
    a.onfinish = end;
  }
  function turn(d) {
    const p = per(), to = at + d * p; if (busy || to < 0 || to >= list.length) return;
    if (p === 2) {
      const L = book.querySelector('.side.left'), R = book.querySelector('.side.right');
      if (d > 0) { L.replaceChildren(leaf(to + 1)); flip(leaf(at + 1), leaf(to), true, 850, () => { at = to; show(); }); }
      else { R.replaceChildren(leaf(to)); flip(leaf(to + 1), leaf(at), false, 850, () => { at = to; show(); }); }
    } else {
      if (d > 0) { book.querySelector('.side.left').replaceChildren(leaf(to)); flip(leaf(at), null, true, 750, () => { at = to; show(); }); }
      else flip(leaf(to), null, false, 750, () => { at = to; show(); });
    }
  }
  const onKey = e => { if (e.key === 'ArrowLeft') turn(1); else if (e.key === 'ArrowRight') turn(-1); };
  let x0 = null;
  book.addEventListener('pointerdown', e => { x0 = e.clientX; });
  book.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 45) turn(e.clientX > x0 ? 1 : -1); x0 = null; });   // דף עברי: מושכים ימינה כדי להתקדם
  book.addEventListener('pointercancel', () => { x0 = null; });

  root.replaceChildren(h('div', { class: 'album-screen' }, header,
    h('div', { class: 'al-top' }, h('h2', {}, 'אלבום הבולים שלי'), h('a', { class: 'j-btn alt', href: '#/' }, 'חזרה')),
    h('div', { class: 'desk' }, book), h('div', { class: 'al-nav' }, prev, count, next)));
  setup();
  // פתיחת הכריכה
  book.classList.add('opening');
  flip(h('div', { class: 'cover' }, h('b', {}, 'אלבום הבולים שלי'), h('small', {}, 'ישראלי')), per() === 2 ? leaf(at) : h('div', { class: 'lining' }), true, 1150, () => { book.classList.remove('opening'); show(); }, 350);
  document.addEventListener('keydown', onKey); wide.addEventListener('change', setup);
  window.scrollTo(0, 0);
  return () => { dead = true; document.removeEventListener('keydown', onKey); wide.removeEventListener('change', setup); };
}
