// רכיב מפה משותף (SVG): זום וגרירה (גלגלת, צביטה, גרירה), מעבר מצלמה חלק, ציור קו המתאר והמים.
import { svgEl } from './ui.js';
import { OUTLINE_XY, WATER_XY } from './voronoi.js';
import { unproject } from './geo.js';

const ptsToPath = p => 'M' + p.map(([x, y]) => x.toFixed(2) + ',' + y.toFixed(2)).join('L') + 'Z';
let uid = 0;

export function createMap(container, { minK = 0.6, maxK = 60, onTransform, onTap, land = '#fff', water = '#AFCBFF', showOutline = true } = {}) {
  const id = 'land' + (++uid);
  const svg = svgEl('svg', { class: 'map-svg', 'touch-action': 'none', role: 'img' });
  const defs = svgEl('defs', {}, svgEl('clipPath', { id }, svgEl('path', { d: ptsToPath(OUTLINE_XY) })));
  const world = svgEl('g');
  const base = svgEl('path', { d: ptsToPath(OUTLINE_XY), fill: land, stroke: 'none' });
  const layer = svgEl('g', { 'clip-path': `url(#${id})` });       // תאים – נחתכים לקו המתאר
  const waterG = svgEl('g', { class: 'water' }, WATER_XY.map(p => svgEl('path', { d: ptsToPath(p), fill: water, stroke: '#6898C6', 'stroke-width': .25, 'stroke-linejoin': 'round' })));
  const outline = svgEl('path', { d: ptsToPath(OUTLINE_XY), fill: 'none', stroke: '#6898C6', 'stroke-width': .5, 'stroke-linejoin': 'round' });
  const top = svgEl('g');                                           // תוויות/סיכות – מעל הכל
  world.append(...(showOutline ? [base] : []), layer, waterG, ...(showOutline ? [outline] : []), top);
  svg.append(defs, world); container.append(svg);

  const T = { k: 1, x: 0, y: 0 };
  const size = () => { const r = svg.getBoundingClientRect(); return { w: r.width || 300, h: r.height || 300 }; };
  const apply = () => { world.setAttribute('transform', `translate(${T.x},${T.y}) scale(${T.k})`); onTransform?.(T); };
  const clampT = () => {
    const { w, h } = size();
    T.k = Math.min(maxK, Math.max(minK, T.k));
    // לא נותנים לברוח מהמפה לגמרי
    T.x = Math.min(w * .9, Math.max(-(160 * T.k) + w * .1, T.x));
    T.y = Math.min(h * .9, Math.max(-(420 * T.k) + h * .1, T.y));
  };
  const toWorld = (cx, cy) => { const r = svg.getBoundingClientRect(); return [(cx - r.left - T.x) / T.k, (cy - r.top - T.y) / T.k]; };

  function zoomAt(cx, cy, factor) {
    const r = svg.getBoundingClientRect(), px = cx - r.left, py = cy - r.top;
    const nk = Math.min(maxK, Math.max(minK, T.k * factor)), f = nk / T.k;
    touched = true; T.x = px - (px - T.x) * f; T.y = py - (py - T.y) * f; T.k = nk; clampT(); apply();
  }
  // גרירה/צביטה
  const ptrs = new Map(); let last = null, moved = 0, startPt = null;
  svg.addEventListener('pointerdown', e => {
    svg.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 1) { moved = 0; startPt = [e.clientX, e.clientY]; }
    last = null; cancelAnim();
  });
  svg.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 1) {
      T.x += e.clientX - prev[0]; T.y += e.clientY - prev[1];
      moved += Math.abs(e.clientX - prev[0]) + Math.abs(e.clientY - prev[1]);
      clampT(); apply();
    } else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (last) { zoomAt(c[0], c[1], d / last.d); T.x += c[0] - last.c[0]; T.y += c[1] - last.c[1]; clampT(); apply(); }
      last = { d, c }; moved = 99;
    }
  });
  const up = e => {
    if (ptrs.size === 1 && moved < 6 && onTap && ptrs.has(e.pointerId) && e.type === 'pointerup') {
      const [wx, wy] = toWorld(e.clientX, e.clientY); onTap(...unproject(wx, wy), wx, wy);
    }
    ptrs.delete(e.pointerId); last = null;
  };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });

  // מצלמה חלקה אל תיבה בעולם
  let anim = 0; const cancelAnim = () => { cancelAnimationFrame(anim); anim = 0; };
  let lastFit = null, touched = false;                                  // לשינוי גודל המיכל: אם המשתמש לא זז/הגדיל – מתאימים מחדש את התצוגה האחרונה
  function fitBox(b, { pad = 24, animate = true, maxZoom = 18 } = {}) {
    lastFit = { b, pad, maxZoom };
    const { w, h } = size();
    const bw = Math.max(b.x1 - b.x0, 4), bh = Math.max(b.y1 - b.y0, 4);
    const k = Math.min(maxZoom, Math.min((w - pad * 2) / bw, (h - pad * 2) / bh));
    const to = { k, x: w / 2 - (b.x0 + b.x1) / 2 * k, y: h / 2 - (b.y0 + b.y1) / 2 * k };
    if (!animate) { Object.assign(T, to); apply(); return; }
    cancelAnim(); const from = { ...T }, t0 = performance.now(), dur = 650;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      // אינטרפולציה לוגריתמית של הזום כדי שיהיה טבעי
      T.k = from.k * Math.pow(to.k / from.k, e);
      const cxF = (w / 2 - from.x) / from.k, cyF = (h / 2 - from.y) / from.k, cxT = (w / 2 - to.x) / to.k, cyT = (h / 2 - to.y) / to.k;
      const cx = cxF + (cxT - cxF) * e, cy = cyF + (cyT - cyF) * e;
      T.x = w / 2 - cx * T.k; T.y = h / 2 - cy * T.k; apply();
      if (p < 1) anim = requestAnimationFrame(step); else anim = 0;
    };
    anim = requestAnimationFrame(step);
  }
  // התאמה לפי קו המתאר האמיתי של הארץ (לא לפי נקודות): ממורכזת, בלי ים מיותר
  const OB = (() => { const xs = OUTLINE_XY.map(p => p[0]), ys = OUTLINE_XY.map(p => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; })();
  const fitOutline = o => fitBox(OB, { pad: 6, ...o });
  const fitCountry = o => fitBox({ x0: 0, y0: 28, x1: 90, y1: 398 }, { pad: 8, ...o });
  new ResizeObserver(() => { if (!touched && lastFit && !anim) fitBox(lastFit.b, { pad: lastFit.pad, maxZoom: lastFit.maxZoom, animate: false }); else { clampT(); apply(); } }).observe(svg);
  svg.addEventListener('pointerdown', () => { touched = true; }); svg.addEventListener('wheel', () => { touched = true; }, { passive: true });
  requestAnimationFrame(() => { if (!lastFit) fitCountry({ animate: false }); });   // ברירת מחדל – רק אם המשחק לא קבע התאמה משלו (אחרת היא דורסת אותה)

  return { svg, world, layer, top, T, fitBox, fitCountry, fitOutline, zoomAt, toWorld,
    zoomIn: () => { const r = svg.getBoundingClientRect(); zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1.6); },
    zoomOut: () => { const r = svg.getBoundingClientRect(); zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1 / 1.6); } };
}
