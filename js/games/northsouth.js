// משחק 4 – מצפון לדרום: מסדרים 6 מקומות לפי קו רוחב. ניסיון אחד + ציון באחוזים.
import { h, svgEl } from '../core/ui.js';
import { createMap } from '../core/map.js';
import { shareButtons } from '../core/share.js';
import { dayNumber } from '../core/daily.js';
import { project } from '../core/geo.js';

const STEP = 60, N = 6;
// זוגות "מבלבלים" – מרגישים דומים על המפה
const PAIRS = [['ariel', 'kfar-saba'], ['jerusalem', 'ashkelon'], ['tiberias', 'haifa'], ['modiin', 'rishon'], ['safed', 'nahariya'],
  ['arad', 'ashdod'], ['beit-shean', 'netanya'], ['beer-sheva', 'jerusalem'], ['karmiel', 'tiberias'], ['dimona', 'hebron'], ['afula', 'hadera'], ['maale-adumim', 'tel-aviv']];
const ANCHORS = ['eilat', 'kiryat-shmona', 'tel-aviv', 'beer-sheva', 'haifa', 'netanya', 'jerusalem', 'mitzpe-ramon', 'tiberias', 'ashdod', 'nahariya'];

function pickSix(list, byId, rng) {
  const ok = id => list.some(e => e.id === id);
  const pairs = PAIRS.filter(([a, b]) => ok(a) && ok(b)), anchors = ANCHORS.filter(ok);
  for (let tries = 0; tries < 200; tries++) {
    const set = new Set();
    for (const [a, b] of rng.shuffle(pairs).slice(0, 2)) { set.add(a); set.add(b); }
    for (const id of rng.shuffle(anchors)) { if (set.size >= 4) break; set.add(id); }
    for (const e of rng.shuffle(list)) { if (set.size >= N) break; set.add(e.id); }
    const ids = [...set].slice(0, N), lats = ids.map(i => byId[i].lat).sort((a, b) => a - b);
    if (ids.length === N && lats.every((v, i) => !i || v - lats[i - 1] >= 0.05)) return ids;
  }
  return rng.shuffle(list).slice(0, N).map(e => e.id);
}

export async function mount(root, ctx) {
  const { world, mode, rng } = ctx, byId = world.byId, list = world.modes[mode].list;
  const st = ctx.state;
  if (!st.items) {
    const items = pickSix(list, byId, rng), correct = [...items].sort((a, b) => byId[b].lat - byId[a].lat);
    let order; do { order = rng.shuffle(items); } while (order.every((id, i) => id === correct[i]));
    Object.assign(st, { items, order, done: false });
    ctx.save({ items, order, done: false });
  }
  const correct = [...st.items].sort((a, b) => byId[b].lat - byId[a].lat);
  let order = [...st.order];

  const listEl = h('div', { class: 'ns-list', style: `height:${N * STEP}px` });
  const msg = h('div', { class: 'msg' }, 'סדרו מהצפוני (למעלה) לדרומי (למטה). יש ניסיון אחד בלבד.');
  const checkBtn = h('button', { class: 'btn primary', onclick: check }, 'בדוק סידור');
  const resultBox = h('div', { class: 'panel result', hidden: true });
  root.append(h('div', { class: 'panel' }, h('div', { class: 'ns-ends' }, h('span', {}, '⬆ הכי צפוני'), h('span', {}, 'הכי דרומי ⬇')), listEl),
    msg, h('div', { class: 'share-row', style: 'margin-top:0' }, checkBtn), resultBox);

  const cards = {};
  for (const id of st.items) {
    const up = h('button', { 'aria-label': 'הזז למעלה', onclick: () => move(id, -1) }, '▲');
    const dn = h('button', { 'aria-label': 'הזז למטה', onclick: () => move(id, 1) }, '▼');
    const c = h('div', { class: 'ns-card', 'data-id': id }, h('span', { class: 'grip', 'aria-hidden': 'true' }, '⋮⋮'), h('span', { class: 'nm' }, byId[id].name),
      h('span', { class: 'lat' }), h('span', { class: 'arrows' }, up, dn));
    c._up = up; c._dn = dn; cards[id] = c; listEl.append(c);
    c.addEventListener('pointerdown', ev => startDrag(ev, id));
  }
  const place = () => order.forEach((id, i) => { const c = cards[id]; if (!c.classList.contains('drag')) c.style.transform = `translateY(${i * STEP}px)`; cards[id]._up.disabled = st.done || i === 0; cards[id]._dn.disabled = st.done || i === N - 1; });
  place();

  function move(id, d) {
    if (st.done) return; const i = order.indexOf(id), j = i + d;
    if (j < 0 || j >= N) return;
    [order[i], order[j]] = [order[j], order[i]]; ctx.save({ order }); place();
  }

  // גרירה חלקה: הכרטיס עוקב אחרי האצבע, האחרים מחליקים (ללא שינוי DOM באמצע הגרירה)
  function startDrag(ev, id) {
    if (st.done || ev.target.closest('.arrows')) return;
    const card = cards[id], rect = listEl.getBoundingClientRect(), from = order.indexOf(id), off = ev.clientY - rect.top - from * STEP;
    card.setPointerCapture(ev.pointerId); card.classList.add('drag'); ev.preventDefault();
    let to = from;
    const onMove = e => {
      const y = Math.max(0, Math.min((N - 1) * STEP, e.clientY - listEl.getBoundingClientRect().top - off));
      card.style.transform = `translateY(${y}px)`;
      to = Math.round(y / STEP);
      const rest = order.filter(x => x !== id); rest.splice(to, 0, id);
      rest.forEach((x, i) => { if (x !== id) cards[x].style.transform = `translateY(${i * STEP}px)`; });
    };
    const onUp = () => {
      card.removeEventListener('pointermove', onMove); card.removeEventListener('pointerup', onUp); card.removeEventListener('pointercancel', onUp);
      card.classList.remove('drag');
      order = order.filter(x => x !== id); order.splice(to, 0, id); ctx.save({ order }); place();
    };
    card.addEventListener('pointermove', onMove); card.addEventListener('pointerup', onUp); card.addEventListener('pointercancel', onUp);
  }

  function percent() {
    const maxSum = Math.floor(N * N / 2);                                  // 18 עבור 6
    const sum = order.reduce((a, id, i) => a + Math.abs(i - correct.indexOf(id)), 0);
    return Math.round(100 * (1 - sum / maxSum));
  }
  const marks = () => order.map((id, i) => { const d = Math.abs(i - correct.indexOf(id)); return d === 0 ? '🟩' : d === 1 ? '🟧' : '🟥'; });
  const shareText = () => `ישראלי 🇮🇱 מצפון לדרום\n${ctx.practice ? 'אימון' : '#' + dayNumber()} · ${mode === 'cities' ? 'ערים' : 'מורחב'}\n${marks().join('')}\n${percent()}%`;

  function check() {
    if (st.done) return;
    st.done = true; const pct = percent();
    ctx.finish({ win: pct === 100, score: pct, summary: `${pct}%` });
    ctx.save({ order, pct });
    reveal(pct);
  }
  function reveal(pct) {
    checkBtn.hidden = true; msg.hidden = true; place();
    order.forEach((id, i) => { const d = Math.abs(i - correct.indexOf(id)), c = cards[id]; c.classList.add(d === 0 ? 'ok' : d === 1 ? 'near' : 'far'); c.querySelector('.lat').textContent = byId[id].lat.toFixed(2) + '°N'; });
    const mapBox = h('div', { class: 'map-box', style: 'min-height:420px' });
    resultBox.hidden = false;
    resultBox.replaceChildren(h('h3', {}, pct === 100 ? '🎉 סידור מושלם!' : 'התוצאה שלכם'), h('div', { class: 'big' }, pct + '%'),
      h('p', {}, 'הסדר הנכון: ' + correct.map(i => byId[i].name).join(' ← ')), mapBox, shareButtons(shareText),
      h('div', { class: 'share-row' }, h('button', { class: 'btn', onclick: ctx.again }, ctx.practice ? 'משחק אימון נוסף' : 'אימון חופשי'), ctx.practice ? h('button', { class: 'btn', onclick: ctx.goDaily }, 'לאתגר היומי') : null));
    const map = createMap(mapBox);
    correct.forEach((id, i) => {
      const [x, y] = project(byId[id].lat, byId[id].lng);
      map.top.append(svgEl('circle', { cx: x, cy: y, r: 1.8, fill: '#3F5F7F', stroke: '#fff', 'stroke-width': .5 }),
        svgEl('text', { class: 'lbl', x: x + 3, y: y - 1.5, style: 'font-size:9px;text-anchor:start' }, `${i + 1}. ${byId[id].name}`));
    });
    const ys = correct.map(id => project(byId[id].lat, byId[id].lng)[1]);
    map.fitBox({ x0: 0, x1: 95, y0: Math.min(...ys) - 12, y1: Math.max(...ys) + 12 }, { pad: 14, animate: false });
  }
  if (st.done) reveal(st.pct ?? percent());
  return () => {};
}
