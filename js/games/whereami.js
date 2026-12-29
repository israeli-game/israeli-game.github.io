// משחק 2 – איפה אני בארץ? (בסגנון GeoGuessr): 2 סבבים, צילום אמיתי (Wikimedia Commons, מורדות מראש אל assets/photos ומתועדות ב-data/photos.json),
// מפה אינטראקטיבית לנעיצת סיכה, וניקוד מותאם לגודל ישראל.
import { h } from '../core/ui.js';
import { shareButtons } from '../core/share.js';
import { dayNumber } from '../core/daily.js';
import { haversine } from '../core/geo.js';

const ROUNDS = 2;
const MIN_ANGLES = 3;                                                  // כל ניחוש מבוסס על לפחות 3 זוויות
// עקומת ניקוד חדה: 100 מ' ≈ 5000 · 5 ק״מ ≈ 4200 · 30 ק״מ ≈ 1750 · 120 ק״מ ≈ 75
export const scoreFor = km => km < 0.1 ? 5000 : Math.round(5000 * Math.exp(-km / 28.7));
const fmtKm = km => km < 1 ? `${Math.round(km * 1000)} מ׳` : `${km.toFixed(km < 10 ? 1 : 0)} ק״מ`;

// מפת רקע סטטית ורגועה (תמונת תבליט של ארץ ישראל, ללא שרתי אריחים): assets/maps/israel-relief.jpg
// צילום מפה: Eric Gaba (Sting), Wikimedia Commons, CC BY-SA 3.0. הגבולות הגיאוגרפיים של התמונה מתוך Module:Location map/data/Israel; מיפוי ליניארי.
// Leaflet (מקומי ב-js/vendor/leaflet) משמש רק לזום וגרירה על התמונה (CRS.Simple, בפיקסלים של התמונה).
const IMG = { url: 'assets/maps/israel-relief.jpg', W: 1233, H: 2291, top: 33.5, bottom: 29.3, left: 33.7, right: 36.3 };
const toLL = (lat, lng) => [-(IMG.top - lat) / (IMG.top - IMG.bottom) * IMG.H, (lng - IMG.left) / (IMG.right - IMG.left) * IMG.W];
const fromLL = ll => ({ lat: IMG.top + ll.lat / IMG.H * (IMG.top - IMG.bottom), lng: IMG.left + ll.lng / IMG.W * (IMG.right - IMG.left) });
const ISRAEL = [toLL(29.45, 34.2), toLL(33.4, 35.95)];
let leafletP;
const loadLeaflet = () => leafletP ||= new Promise((res, rej) => {
  if (window.L) return res(window.L);
  document.head.append(h('link', { rel: 'stylesheet', href: 'js/vendor/leaflet/leaflet.css' }));
  document.head.append(h('script', { src: 'js/vendor/leaflet/leaflet.js', onload: () => res(window.L), onerror: () => { leafletP = null; rej(new Error('leaflet')); } }));
});
let overlayP;                                                          // גבולות וכבישים ראשיים (OpenStreetMap, ODbL): data/map-overlay.json, נבנה ע״י tools/build_map_overlay.py
const loadOverlay = () => overlayP ||= fetch('data/map-overlay.json').then(r => r.json()).catch(() => ({ borders: [], motorway: [], major: [], minor: [] }));
const toLines = (L, arr) => arr.map(f => { const r = []; for (let i = 0; i < f.length; i += 2) r.push(toLL(f[i], f[i + 1])); return r; });
function topoMap(L, el, cities, opts = {}) {
  const full = [[-IMG.H, 0], [0, IMG.W]];
  const map = L.map(el, { crs: L.CRS.Simple, minZoom: -3.5, maxZoom: 2.5, zoomSnap: .25, zoomDelta: 3, wheelPxPerZoomLevel: 12, wheelDebounceTime: 20, scrollWheelZoom: true, doubleClickZoom: true, maxBounds: [[-IMG.H * 1.05, -IMG.W * .05], [IMG.H * .05, IMG.W * 1.05]], maxBoundsViscosity: 1, attributionControl: true, ...opts });
  map.attributionControl.setPrefix(false);
  map.attributionControl.addAttribution('מפה: <a href="https://commons.wikimedia.org/wiki/File:Israel_relief_location_map-blank.jpg" target="_blank" rel="noopener">Eric Gaba</a> · CC BY-SA 3.0 · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors');
  L.imageOverlay(IMG.url, full).addTo(map);
  const ov = window.__ggOverlay;
  if (ov) {                                                          // כבישים (עם שולי לבן) וגבולות בינלאומיים, בסגנון מפות רגוע
    const road = (lines, color, w, pane) => { const ll = toLines(L, lines), o = { interactive: false, pane: pane || 'overlayPane', lineCap: 'round', lineJoin: 'round', smoothFactor: 1.5 };
      return [L.polyline(ll, { ...o, color: '#fff', weight: w + 2, opacity: .85 }), L.polyline(ll, { ...o, color, weight: w })]; };
    map.createPane('ggMinor').style.zIndex = 399;
    const minor = road(ov.minor, '#F3E2BC', 1.2, 'ggMinor'), major = road(ov.major, '#F3D9A0', 1.8), mway = road(ov.motorway, '#EDB66B', 2.4);
    [...major, ...mway].forEach(l => l.addTo(map));
    const showMinor = () => minor.forEach(l => map.getZoom() >= -1.25 ? l.addTo(map) : l.remove());   // כבישים משניים רק בזום קרוב
    map.on('zoomend', showMinor); showMinor();
    L.polyline(toLines(L, ov.borders), { color: '#8E7FA6', weight: 1.6, dashArray: '6 4', interactive: false, opacity: .9 }).addTo(map);
  }
  for (const c of cities) {                                          // נקודות ערים מרכזיות, השם מופיע בזום
    const m = L.circleMarker(toLL(c.lat, c.lng), { radius: 2.5, color: '#3F5F7F', weight: 1, fillColor: '#fff', fillOpacity: 1, interactive: false }).addTo(map);
    m.bindTooltip(c.name, { permanent: true, direction: 'top', offset: [0, -3], className: 'gg-city', interactive: false });
  }
  const lbl = () => el.classList.toggle('gg-lbl', map.getZoom() >= -.25);
  map.on('zoomend', lbl); lbl();
  map.fitBounds(ISRAEL);
  return map;
}
const dot = (L, lat, lng, color, r = 9) => L.circleMarker(toLL(lat, lng), { radius: r, color: '#fff', weight: 3, fillColor: color, fillOpacity: 1 });

async function loadSpots() {
  try { return await (await fetch('data/photos.json', { cache: 'no-cache' })).json(); } catch { return []; }
}

function pickSpots(all, mode, rng) {
  const pool = all.filter(s => s.photos.length >= MIN_ANGLES && (mode === 'extended' || s.kind === 'city')).sort((a, b) => a.id - b.id);
  const chosen = [];
  for (const s of rng.shuffle(pool)) {
    if (chosen.some(c => c.seed === s.seed || haversine(c.lat, c.lng, s.lat, s.lng) < 12)) continue;
    chosen.push(s); if (chosen.length === ROUNDS) break;
  }
  return chosen;
}

export async function mount(root, ctx) {
  const { world, mode, rng } = ctx;
  const all = await loadSpots();
  let L; try { L = await loadLeaflet(); window.__ggOverlay = await loadOverlay(); } catch { root.append(h('div', { class: 'panel msg err' }, 'טעינת המפה נכשלה')); return () => {}; }
  const st = ctx.state;
  if (!st.spots) {
    const spots = pickSpots(all, mode, rng);
    if (spots.length < ROUNDS) { root.append(h('div', { class: 'panel msg err' }, 'אין מספיק צילומים במאגר. הריצו: python3 tools/fetch_photos.py')); return () => {}; }
    Object.assign(st, { spots, guesses: [], done: false });
    ctx.save({ spots, guesses: [], done: false });
  } else if (!st.done && all.length) {
    // משחק שמור שכולל צילומים שכבר הוסרו מהמאגר (אחרי ניקוי): מחליפים את הסבבים שעוד לא שוחקו
    const ok = new Set(all.flatMap(s => s.photos.map(p => p.title)));
    if (st.spots.some((s, i) => i >= st.guesses.length && s.photos.some(p => !ok.has(p.title)))) {
      const fresh = pickSpots(all, mode, rng).filter(f => !st.spots.slice(0, st.guesses.length).some(c => c.seed === f.seed));
      st.spots = st.spots.map((s, i) => i < st.guesses.length ? s : (s.photos.every(p => ok.has(p.title)) ? s : fresh.shift() || s));
      ctx.save({ spots: st.spots });
    }
  }
  const gg = h('div', { class: 'gg' });
  document.body.append(gg);
  const cleanups = [() => gg.remove()];

  function playRound(i) {
    const spot = st.spots[i];
    gg.replaceChildren();
    let angle = 0, pin = null, big = false, pinG = null;

    // --- סרגל עליון ---
    const total = st.guesses.reduce((a, g) => a + g.score, 0);
    const top = h('div', { class: 'gg-top' },
      h('a', { class: 'icon-btn', href: '#/', 'aria-label': 'יציאה', html: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>' }),
      h('b', {}, `סבב ${i + 1} מתוך ${ROUNDS}${ctx.practice ? ' · אימון' : ''}`), h('span', { class: 'badge', style: 'color:#3F5F7F' }, `${total.toLocaleString('he')} נק׳`));

    // --- צילום עם זום וגרירה ---
    const photo = h('div', { class: 'gg-photo' }), img = h('img', { alt: 'צילום מהארץ', draggable: 'false' });
    const credit = h('div', { class: 'gg-credit' });
    photo.append(img, credit);
    const V = { k: 1, x: 0, y: 0, fit: 1 };
    const applyV = () => { img.style.transform = `translate(${V.x}px,${V.y}px) scale(${V.k})`; };
    function fitImg() {
      const r = photo.getBoundingClientRect(), w = img.naturalWidth, hh = img.naturalHeight; if (!w) return;
      V.fit = Math.max(r.width / w, r.height / hh) * 1;                // cover
      V.fit = Math.min(Math.max(r.width / w, r.height / hh), 1.4 * Math.min(r.width / w, r.height / hh));
      V.k = V.fit; V.x = (r.width - w * V.k) / 2; V.y = (r.height - hh * V.k) / 2; applyV();
    }
    const clampV = () => {
      const r = photo.getBoundingClientRect(), w = img.naturalWidth * V.k, hh = img.naturalHeight * V.k;
      V.x = w <= r.width ? (r.width - w) / 2 : Math.min(0, Math.max(r.width - w, V.x));
      V.y = hh <= r.height ? (r.height - hh) / 2 : Math.min(0, Math.max(r.height - hh, V.y));
    };
    const zoomV = (cx, cy, f) => {
      const r = photo.getBoundingClientRect(), px = cx - r.left, py = cy - r.top, nk = Math.min(V.fit * 6, Math.max(V.fit * .6, V.k * f)), g = nk / V.k;
      V.x = px - (px - V.x) * g; V.y = py - (py - V.y) * g; V.k = nk; clampV(); applyV();
    };
    const pts = new Map(); let lastPinch = null, sw = null;   // sw: תחילת מחוות סוויפ (אצבע אחת)
    photo.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; photo.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); lastPinch = null; sw = pts.size === 1 ? { x: e.clientX, y: e.clientY, t: Date.now() } : null; });
    photo.addEventListener('pointermove', e => {
      if (pts.size > 1) sw = null;
      if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) { V.x += e.clientX - p[0]; V.y += e.clientY - p[1]; clampV(); applyV(); }
      else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (lastPinch) zoomV((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / lastPinch); lastPinch = d; }
    });
    const upV = e => {
      const s0 = sw; sw = null; pts.delete(e.pointerId); lastPinch = null;
      // סוויפ אופקי כשהתמונה לא מוגדלת: מעבר בין זוויות (שמאלה = הבאה, כמו חץ שמאלה)
      if (e.type === 'pointerup' && s0 && e.pointerType !== 'mouse' && spot.photos.length > 1 && V.k <= V.fit * 1.15) {
        const dx = e.clientX - s0.x, dy = e.clientY - s0.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy) && Date.now() - s0.t < 800) { const n = spot.photos.length; setAngle((angle + (dx < 0 ? 1 : -1) + n) % n); }
      }
    };
    photo.addEventListener('pointerup', upV); photo.addEventListener('pointercancel', upV);
    photo.addEventListener('wheel', e => { e.preventDefault(); zoomV(e.clientX, e.clientY, Math.exp(-e.deltaY * .0015)); }, { passive: false });
    photo.addEventListener('dblclick', e => zoomV(e.clientX, e.clientY, 1.8));
    img.addEventListener('load', fitImg);
    const angles = h('div', { class: 'gg-angles' });
    function setAngle(a) {
      angle = a; const p = spot.photos[a];
      img.style.visibility = 'hidden'; img.src = p.url; img.onload = () => { fitImg(); img.style.visibility = ''; };
      credit.textContent = `${p.license}${p.author ? ' · ' + p.author : ''}`;
      angles.querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j === a));
    }
    if (spot.photos.length > 1) angles.append(...spot.photos.map((_, j) => h('button', { onclick: () => setAngle(j) }, `זווית ${j + 1}`)));
    photo.append(angles);

    // --- מיני-מפה + כפתור נחש ---
    const mini = h('div', { class: 'gg-mini' });
    const expand = h('button', { class: 'exp', 'aria-label': 'הגדל מפה', onclick: () => setBig(!big) }, '⤢');
    const guessBtn = h('button', { class: 'btn', disabled: true, onclick: submit }, 'נחש!');
    const mapEl = h('div', { class: 'gg-leaf', style: 'position:absolute;inset:0;direction:ltr' });
    mini.append(mapEl);
    const map = topoMap(L, mapEl, world.modes.cities.list, { zoomControl: true });
    const ro = new ResizeObserver(() => { map.invalidateSize({ animate: false }); if (big && !pin) map.fitBounds(ISRAEL, { animate: false }); }); ro.observe(mini); cleanups.push(() => { ro.disconnect(); map.remove(); });   // הגדלה/הקטנה של המיני-מפה
    const setBig = b => { big = b; mini.classList.toggle('big', b); expand.textContent = b ? '⤡' : '⤢'; };
    map.on('click', e => { if (!big) { setBig(true); return; } { const g = fromLL(e.latlng); place(g.lat, g.lng); }; });
    mini.append(expand);
    function place(lat, lng) {
      pin = { lat, lng }; pinG?.remove(); pinG = dot(L, lat, lng, '#D9776F', 10).addTo(map); guessBtn.disabled = false;
    }
    gg.append(top, photo, mini, h('div', { class: 'gg-guess' }, guessBtn));
    setAngle(0);
    spot.photos.slice(1).forEach(p => { const im = new Image(); im.src = p.url; });
    const nxt = st.spots[i + 1]; if (nxt) { const im = new Image(); im.src = nxt.photos[0].url; }

    const onKey = e => {
      if (e.key === 'Enter' && pin && !e.repeat) { e.preventDefault(); submit(); }
      else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.closest?.('input,textarea')) {   // חיצים: מעבר בין זוויות (RTL: שמאלה = הבאה)
        const n = spot.photos.length, d = e.key === 'ArrowLeft' ? 1 : -1;
        e.preventDefault(); setAngle((angle + d + n) % n);
      }
    };   // Enter שולח את הניחוש
    document.addEventListener('keydown', onKey); cleanups.push(() => document.removeEventListener('keydown', onKey));
    function submit() {
      if (!pin) return;
      document.removeEventListener('keydown', onKey);
      const km = haversine(pin.lat, pin.lng, spot.lat, spot.lng), score = scoreFor(km);
      st.guesses.push({ lat: pin.lat, lng: pin.lng, km, score }); ctx.save({ guesses: st.guesses });
      showRound(i, spot, st.guesses[i]);
    }
  }

  function showRound(i, spot, g) {
    const last = i === ROUNDS - 1;
    const mapBox = h('div', { class: 'map-box' });
    const bar = h('i', { style: 'width:0%' });
    const panel = h('div', { class: 'gg-result' },
      h('div', { class: 'result' }, h('h3', {}, `סבב ${i + 1}: ${g.score.toLocaleString('he')} נקודות`), h('p', {}, `הייתם במרחק ${fmtKm(g.km)} מהמיקום האמיתי`),
        h('div', { class: 'scorebar' }, bar)),
      mapBox, h('div', { class: 'share-row' }, h('button', { class: 'btn primary', onclick: () => last ? finishGame() : playRound(i + 1) }, last ? 'לתוצאה הסופית' : 'לסבב הבא')),
      h('p', { style: 'font-size:.75rem;color:#6898C6;text-align:center;margin:0' }, 'צילום: ', spot.photos.map((p, k) => h('span', {}, h('a', { href: p.page, target: '_blank', rel: 'noopener noreferrer', style: 'color:inherit' }, p.author || 'Wikimedia Commons'), ' (', p.licenseUrl ? h('a', { href: p.licenseUrl, target: '_blank', rel: 'noopener noreferrer', style: 'color:inherit' }, p.license) : p.license, ')', k < spot.photos.length - 1 ? ' · ' : '')), ' · הצילומים הוקטנו וכווצו לצורך האתר.'));
    gg.append(panel);
    requestAnimationFrame(() => bar.style.width = g.score / 50 + '%');
    const mapEl = h('div', { class: 'gg-leaf', style: 'position:absolute;inset:0;direction:ltr' }); mapBox.style.position = 'relative'; mapBox.append(mapEl);
    const map = topoMap(L, mapEl, world.modes.cities.list);
    const A = [spot.lat, spot.lng], B = [g.lat, g.lng];
    L.polyline([toLL(...A), toLL(...B)], { color: '#3F5F7F', weight: 3, dashArray: '6 6' }).addTo(map);
    dot(L, A[0], A[1], '#5FB38A', 10).addTo(map); dot(L, B[0], B[1], '#D9776F', 10).addTo(map);
    setTimeout(() => { map.invalidateSize(); map.fitBounds([toLL(...A), toLL(...B)], { padding: [40, 40], maxZoom: 1 }); }, 60);
    cleanups.push(() => map.remove());
  }

  const shareText = () => {
    const tot = st.guesses.reduce((a, g) => a + g.score, 0);
    const em = s => s >= 4500 ? '🟩' : s >= 3000 ? '🟨' : s >= 1000 ? '🟧' : '🟥';
    return `ישראלי 🇮🇱 איפה אני בארץ?\n${ctx.practice ? 'אימון' : '#' + dayNumber()} · ${mode === 'cities' ? 'ערים' : 'מורחב'}\n${st.guesses.map(g => em(g.score)).join('')}\n${tot.toLocaleString('he')} / ${(ROUNDS * 5000).toLocaleString('he')}`;
  };
  function finishGame(restore) {
    const tot = st.guesses.reduce((a, g) => a + g.score, 0);
    if (!restore) { st.done = true; ctx.finish({ win: tot >= ROUNDS * 2500, score: tot, summary: `${tot.toLocaleString('he')} נק׳` }); }
    gg.classList.add('gg-res');   // מסך סיכום בהיר, באותו סגנון של שאר המשחקים
    gg.replaceChildren(h('div', { class: 'gg-top' }, h('a', { class: 'icon-btn', href: '#/', 'aria-label': 'חזרה לבית', html: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>' }), h('b', {}, 'סיכום'), h('span')),
      h('div', { class: 'gg-result', style: 'position:relative;flex:1' },
        h('div', { class: 'result' }, h('h3', {}, 'הניקוד הסופי'), h('div', { class: 'big', style: 'direction:ltr' }, `${tot.toLocaleString('he')} / ${(ROUNDS * 5000).toLocaleString('he')}`),
          h('div', { class: 'scorebar' }, h('i', { style: `width:${tot / (ROUNDS * 50)}%` }))),
        ...st.guesses.map((g, i) => h('div', { class: 'grow', style: 'grid-template-columns:1fr auto auto' }, h('b', {}, `סבב ${i + 1}`), h('span', {}, fmtKm(g.km)), h('span', {}, g.score.toLocaleString('he')))),
        shareButtons(shareText),
        h('div', { class: 'share-row' }, h('button', { class: 'btn', onclick: () => { gg.remove(); ctx.again(); } }, ctx.practice ? 'משחק אימון נוסף' : 'אימון חופשי'),
          ctx.practice ? h('button', { class: 'btn', onclick: () => { gg.remove(); ctx.goDaily(); } }, 'לאתגר היומי') : null,
          h('a', { class: 'btn', href: '#/' }, 'לדף הבית'))));
  }

  if (st.done) finishGame(true); else if (st.guesses.length >= ROUNDS) finishGame(false); else playRound(st.guesses.length);
  return () => cleanups.forEach(f => f());
}
