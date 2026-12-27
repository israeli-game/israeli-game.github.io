// משחק 3 – סמל הרשות (בסגנון Flagle): רשת 4×4 אטומה, אריח אחד חשוף בהתחלה (מהמרכז), ניחושים ללא הגבלה.
// השורה התחתונה (ובה לרוב שם הרשות) נשמרת לסוף ונחשפת רק בסיום המשחק.
import { h } from '../core/ui.js';
import { createSearchBox } from '../core/search.js';
import { shareButtons } from '../core/share.js';
import { dayNumber } from '../core/daily.js';
import { haversine, bearing, arrowFor } from '../core/geo.js';

const G = 4;
const TYPE = { city: 'עיר', local_council: 'מועצה מקומית', regional_council: 'מועצה אזורית' };

// סדר חשיפה: אריח התחלה מארבעת אריחי המרכז, ואז החוצה (לפי מרחק מהמרכז); השורה התחתונה אחרונה.
function revealOrder(rng) {
  const center = (r, c) => Math.hypot(r - 1.5, c - 1.5);
  const tiles = [];
  for (let r = 0; r < G; r++) for (let c = 0; c < G; c++) tiles.push({ i: r * G + c, r, c, d: center(r, c) + rng() * 0.45 });
  const body = tiles.filter(t => t.r < G - 1).sort((a, b) => a.d - b.d).map(t => t.i);
  const first = rng.shuffle([5, 6, 9, 10])[0];
  const bottom = rng.shuffle(tiles.filter(t => t.r === G - 1).map(t => t.i));
  return [first, ...body.filter(i => i !== first), ...bottom];
}

export async function mount(root, ctx) {
  const { world, mode, rng } = ctx, byId = world.byId, list = world.modes[mode].list;
  const pool = list.filter(e => e.emblem);
  if (pool.length < 5) { root.append(h('div', { class: 'panel msg err' }, 'סמלי הרשויות עדיין לא הורדו. הריצו: python3 tools/fetch_emblems.py')); return () => {}; }
  const st = ctx.state;
  if (!st.target || !byId[st.target] || (!st.done && !byId[st.target].emblem)) { // גם אם הסמל של היעד השמור הוסר מהנתונים
    Object.assign(st, { target: rng.pick(pool).id, order: revealOrder(rng), guesses: [], hint: false, done: false });
    ctx.save({ target: st.target, order: st.order, guesses: st.guesses, hint: false, done: false });
  }
  const target = byId[st.target];
  const persist = () => ctx.save({ guesses: st.guesses, hint: st.hint });

  const board = h('div', { class: 'emblem-board' });
  const img = h('img', { src: target.emblem, alt: 'סמל הרשות', draggable: 'false' });
  const tilesEl = h('div', { class: 'emblem-tiles' });
  const tiles = Array.from({ length: G * G }, () => h('div', { class: 'tile' }));
  tilesEl.append(...tiles);
  const nameBar = h('div', { class: 'namebar' });
  board.append(img, tilesEl, nameBar);
  const rows = h('div', { class: 'guess-rows' });
  const msg = h('div', { class: 'msg' });
  const counter = h('span', { class: 'badge' });
  const hintBtn = h('button', { class: 'btn sm', onclick: hint }, '💡 רמז');
  const search = createSearchBox({ getPool: () => list, onPick: guess, disabled: () => st.done });
  const controls = h('div', { class: 'panel', style: 'display:flex;flex-direction:column;gap:8px' }, msg, search.root);
  const resultBox = h('div', { class: 'panel result', hidden: true });
  root.append(h('div', { class: 'toolbar' }, counter, hintBtn), h('div', { class: 'emblem-wrap' }, board), controls, resultBox, rows);

  const closeness = d => Math.max(0, Math.round(100 - d / 4.2));
  function renderBoard() {
    const open = st.done ? G * G : Math.min(1 + st.guesses.filter(g => g !== st.target).length, G * G); // השורה התחתונה (הסדר שלה אחרון) נחשפת רק אחרי שכל השאר נחשפו
    tiles.forEach((t, i) => t.classList.toggle('open', st.done || st.order.slice(0, open).includes(i)));
    nameBar.classList.toggle('open', st.done || open >= G * G);
    counter.textContent = `ניחושים: ${st.guesses.length}`;
  }
  function renderRows() {
    const els = st.guesses.map(id => {
      const g = byId[id], win = id === st.target, d = haversine(g.lat, g.lng, target.lat, target.lng);
      const pct = win ? 100 : closeness(d);
      return h('div', { class: 'grow' + (win ? ' win' : '') }, h('b', {}, g.name), h('span', {}, win ? '✔' : `${Math.round(d)} ק״מ`),
        win ? h('span', { style: 'font-size:1.2rem' }, '🎯')
          : h('span', { style: `display:inline-block;font-size:1.3rem;font-weight:700;line-height:1;transform:rotate(${Math.round(bearing(g.lat, g.lng, target.lat, target.lng))}deg)` }, '\u2191'),
        h('div', { class: 'pct' }, h('i', { style: `width:${pct}%` }), h('span', {}, pct + '%')));
    });
    rows.replaceChildren(...els.reverse()); // החדש ביותר למעלה, מיד מתחת לשורת הניחוש
  }
  const say = (t, err) => { msg.textContent = t; msg.className = 'msg' + (err ? ' err' : ''); };

  function guess(e, raw) {
    if (st.done) return;
    if (!e) { say(`לא מצאנו "${raw}"`, true); return; }
    if (st.guesses.includes(e.id)) { say(`כבר ניחשתם את ${e.name}`, true); return; }
    st.guesses.push(e.id); persist(); say('');
    if (e.id === st.target) return end(true);
    renderBoard(); renderRows();
  }
  function hint() {
    if (st.done) return; st.hint = true; persist();
    say(`💡 מחוז: ${target.district} · סוג: ${TYPE[target.type]}`);
  }
  const shareText = () => {
    const marks = st.guesses.map(id => { if (id === st.target) return '🟩'; const d = haversine(byId[id].lat, byId[id].lng, target.lat, target.lng); return d < 15 ? '🟨' : d < 60 ? '🟧' : '🟥'; });
    return `ישראלי 🇮🇱 סמל הרשות\n${ctx.practice ? 'אימון' : '#' + dayNumber()} · ${mode === 'cities' ? 'ערים' : 'מורחב'}\n${marks.join('')}\n${st.guesses.length} ניחושים${st.hint ? ' · עם רמז' : ''}`;
  };
  function end(win) {
    st.done = true; const score = Math.max(10, 100 - 12 * (st.guesses.length - 1)); // ללא הגבלה: 100 בניחוש ראשון, יורד עד מינימום 10
    ctx.finish({ win, score, summary: st.guesses.length === 1 ? 'ניחוש אחד' : `${st.guesses.length} ניחושים` });
    show(win);
  }
  function show(win) {
    renderBoard(); renderRows(); controls.hidden = true; hintBtn.disabled = true;
    const lic = target.emblemLicense ? ` · ${target.emblemLicense}` : '';
    resultBox.hidden = false;
    resultBox.replaceChildren(h('h3', {}, win ? '🎉 נכון!' : 'התשובה הנכונה'), h('div', { class: 'big' }, target.name),
      h('p', {}, `פתרתם אחרי ${st.guesses.length} ${st.guesses.length === 1 ? 'ניחוש' : 'ניחושים'}`),
      h('p', { style: 'font-size:.8rem;color:#6898C6' }, target.emblemSource ? h('a', { href: target.emblemSource, target: '_blank', rel: 'noopener' }, 'מקור הסמל' + lic) : ''),
      shareButtons(shareText),
      h('div', { class: 'share-row' }, h('button', { class: 'btn', onclick: ctx.again }, ctx.practice ? 'משחק אימון נוסף' : 'אימון חופשי'), ctx.practice ? h('button', { class: 'btn', onclick: ctx.goDaily }, 'לאתגר היומי') : null));
  }
  renderBoard(); renderRows();
  if (st.done) { ctx.save({ summary: st.guesses.length === 1 ? 'ניחוש אחד' : `${st.guesses.length} ניחושים` }); show(st.guesses.includes(st.target)); } // מעדכן גם משחקים ישנים ששמרו "8/8"
   else setTimeout(() => search.focus(), 100);
  return () => {};
}
