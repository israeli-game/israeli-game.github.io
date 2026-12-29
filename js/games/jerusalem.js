// משחק 1 – כל הדרכים מובילות לירושלים (בסגנון Travle).
// מסלול רציף של שכנים גובלים (וורונוי; במצב מורחב כל המועצות) מנקודת המוצא עד ירושלים.
import { h, svgEl, shake } from '../core/ui.js';
import { createMap } from '../core/map.js';
import { createSearchBox } from '../core/search.js';
import { shareButtons } from '../core/share.js';
import { dayNumber } from '../core/daily.js';
import { project } from '../core/geo.js';

const COLORS = { start: '#3F5F7F', guess: '#AFCBFF', goal: '#6898C6', reveal: '#D7EFFF' };

export async function mount(root, ctx) {
  const { world, mode, rng } = ctx;
  const M = world.modes[mode], list = M.list, byId = world.byId, adj = M.adj, dist = M.distToJerusalem;
  const goal = 'jerusalem';
  const reachable = list.filter(e => dist[e.id] >= 4 && dist[e.id] <= 8);
  const st = ctx.state;
  if (!st.start || !byId[st.start]) {
    const start = (reachable.length ? rng.pick(reachable) : rng.pick(list.filter(e => dist[e.id] >= 2))).id;
    Object.assign(st, { start, guesses: [], hints: 0, revealed: [], done: false, win: false, invalid: 0 });
    ctx.save({ ...st });
  }
  const persist = () => ctx.save({ start: st.start, guesses: st.guesses, hints: st.hints, revealed: st.revealed, invalid: st.invalid });
  const optimal = dist[st.start] - 1;                                 // מספר הניחושים המינימלי (ירושלים לא נספרת)
  // המסלול הקצר ביותר מנקודת המוצא עד ירושלים (כולל שני הקצוות)
  const shortest = () => { const p = [st.start]; let c = st.start; while (c !== goal) { c = [...adj[c]].find(n => dist[n] === dist[c] - 1); p.push(c); } return p; };
  const pathSet = () => new Set([st.start, ...st.guesses]);
  const hasWon = () => st.guesses.some(g => g === goal || adj[g].has(goal));

  // ---- ממשק ----
  const mapBox = h('div', { class: 'map-box' });
  const chips = h('div', { class: 'chips' });
  const msg = h('div', { class: 'msg' });
  const counter = h('span', { class: 'badge' });
  const hintBtn = h('button', { class: 'btn sm', onclick: giveHint }, '💡 רמז');
  const giveUpBtn = h('button', { class: 'btn sm', onclick: giveUp }, 'ויתור');
  const search = createSearchBox({ getPool: () => list, onPick: guess, disabled: () => st.done });
  const resultBox = h('div', { class: 'panel result', hidden: true });
  const controls = h('div', { class: 'panel', style: 'display:flex;flex-direction:column;gap:8px' }, msg, search.root);
  root.append(h('div', { class: 'toolbar' }, counter, h('div', { style: 'display:flex;gap:6px' }, hintBtn, giveUpBtn)), mapBox, chips, controls, resultBox);

  const map = createMap(mapBox, { onTransform: updateLabels, water: '#8ED6EE' });
  const zoomCtl = h('div', { class: 'map-ctrl' }, h('button', { 'aria-label': 'הגדל', onclick: map.zoomIn }, '+'), h('button', { 'aria-label': 'הקטן', onclick: map.zoomOut }, '−'));
  mapBox.append(zoomCtl);
  new ResizeObserver(() => { if (!resultBox.hidden && mapBox.isConnected) draw(); }).observe(mapBox);   // בסיום המפה משנה גודל: ממקמים מחדש את המסלול

  function updateLabels(T) {
    const px = Math.max(9, Math.min(22, 8 + T.k * 0.9));
    map.top.querySelectorAll('.lbl').forEach(t => { t.style.fontSize = (px / T.k) + 'px'; t.style.strokeWidth = (3 / T.k) + 'px'; t.setAttribute('y', +t.dataset.y - (7 / T.k)); });
    map.top.querySelectorAll('.dot').forEach(c => c.setAttribute('r', 3.2 / T.k));
  }

  function role(id) { return id === st.start ? 'start' : id === goal ? 'goal' : st.guesses.includes(id) ? 'guess' : 'reveal'; }
  function draw(newId) {
    const ids = [...new Set([goal, ...st.revealed, ...st.guesses, st.start])];
    const order = ['reveal', 'guess', 'goal', 'start'];
    ids.sort((a, b) => order.indexOf(role(a)) - order.indexOf(role(b)));
    map.layer.replaceChildren(...ids.map(id => svgEl('path', { class: 'cell' + (id === newId ? ' pop' : ''), d: M.vor.path(id), fill: COLORS[role(id)] })));
    map.top.replaceChildren(...ids.flatMap(id => {
      const [x, y] = project(byId[id].lat, byId[id].lng), dark = ['start', 'goal'].includes(role(id));
      return [svgEl('circle', { class: 'dot', cx: x, cy: y, r: 1, fill: dark ? '#fff' : '#3F5F7F' }),
              svgEl('text', { class: 'lbl', x, y: y - 1, 'data-y': y }, byId[id].name)];
    }));
    updateLabels(map.T);
    const pts = ids.map(id => project(byId[id].lat, byId[id].lng));
    const b = { x0: Math.min(...pts.map(p => p[0])) - 14, x1: Math.max(...pts.map(p => p[0])) + 14, y0: Math.min(...pts.map(p => p[1])) - 14, y1: Math.max(...pts.map(p => p[1])) + 14 };
    map.fitBox(b, { pad: 34, maxZoom: 14 });
    chips.replaceChildren(h('span', { class: 'chip start' }, byId[st.start].name), ...st.guesses.map(id => h('span', { class: 'chip' + (id === goal ? ' goal' : '') }, byId[id].name)),
      h('span', { class: 'chip goal', style: hasWon() || st.done ? '' : 'opacity:.5' }, 'ירושלים'));
    counter.textContent = `ניחושים: ${st.guesses.length}`;
  }

  function say(text, err) { msg.textContent = text; msg.className = 'msg' + (err ? ' err' : ''); }

  function guess(e, raw) {
    if (st.done) return;
    if (!e) { say(`לא מצאנו "${raw}" ברשימה`, true); shake(controls); return; }
    if (e.id === st.start || st.guesses.includes(e.id)) { say(`${e.name} כבר במסלול`, true); return; }
    const borders = [...pathSet()].filter(p => adj[p].has(e.id));
    if (!borders.length) {
      st.invalid++; persist(); shake(mapBox); shake(controls);
      say(`${e.name} לא גובלת באף אחת מהרשויות במסלול שלכם`, true); return;
    }
    st.guesses.push(e.id); persist(); say('');
    draw(e.id);
    if (e.id === goal || adj[e.id].has(goal)) finish(true);
  }

  // רמז: שכן של המסלול שמקרב אל ירושלים; חושפים את האות הראשונה
  function giveHint() {
    if (st.done) return;
    const best = [...pathSet()].reduce((a, b) => dist[b] < dist[a] ? b : a);
    const cand = [...adj[best]].filter(n => dist[n] === dist[best] - 1 && !pathSet().has(n));
    if (!cand.length) { say('אין רמז זמין', true); return; }
    const pick = byId[cand[0]]; st.hints++; persist();
    say(`💡 רמז: הרשות הבאה בנתיב הקצר מתחילה ב-"${pick.name[0]}" (${pick.name.length} תווים)`);
  }

  function giveUp() {
    if (st.done || !confirm('לוותר ולחשוף מסלול קצר?')) return;
    finish(false);
  }

  function resultText() {
    const marks = []; let best = dist[st.start];
    for (const id of st.guesses) { marks.push(dist[id] < best ? '🟩' : '🟧'); best = Math.min(best, dist[id]); }
    const extra = st.guesses.length - optimal;
    return `ישראלי 🇮🇱 כל הדרכים מובילות לירושלים\n${ctx.practice ? 'אימון' : '#' + dayNumber()} · ${mode === 'cities' ? 'ערים' : 'מורחב'}\n${st.win ? marks.join('') : '🟥 ויתור'}\nניחושים: ${st.guesses.length} (מסלול קצר: ${optimal})${st.hints ? ` · רמזים: ${st.hints}` : ''}\n${extra === 0 && st.win ? '⭐ מסלול מושלם!' : ''}`.trim();
  }
  function finish(win) {
    st.done = true; st.win = win;
    st.revealed = shortest().slice(1); persist();
    const extra = st.guesses.length - optimal;
    const score = win ? Math.max(0, 100 - Math.max(0, extra) * 12 - st.hints * 5) : 0;
    ctx.finish({ win, score, summary: win ? `${st.guesses.length} ניחושים` : 'ויתור' });
    draw();
    showResult(win, score, extra);
  }
  function showResult(win, score, extra) {
    controls.hidden = true; hintBtn.disabled = giveUpBtn.disabled = true;
    const full = shortest();
    resultBox.hidden = false;
    resultBox.replaceChildren(
      h('h3', {}, win ? (extra <= 0 ? 'מסלול מושלם!' : 'הגעתם לירושלים!') : 'המסלול הקצר ביותר'),
      h('div', { class: 'big' }, win ? `${st.guesses.length} ניחושים` : `המסלול הקצר: ${optimal} ניחושים`),
      ...(win ? [h('p', {}, `ציון ${score} · המסלול הקצר ביותר: ${optimal} ניחושים`)] : []),
      h('p', { class: 'muted' }, 'המסלול הקצר ביותר: ' + full.map(i => byId[i].name).join(' ← ')),
      shareButtons(resultText),
      h('div', { class: 'share-row' }, h('button', { class: 'btn', onclick: ctx.again }, ctx.practice ? 'משחק אימון נוסף' : 'אימון חופשי'),
        ctx.practice ? h('button', { class: 'btn', onclick: ctx.goDaily }, 'לאתגר היומי') : null));
  }

  // שחזור מצב
  draw();
  if (st.done) showResult(st.win, st.score || 0, st.guesses.length - optimal);
  if (!st.done) setTimeout(() => search.focus(), 100);
  return () => {};
}
