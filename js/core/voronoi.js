// וורונוי + גרף שכנות, מחושב בדפדפן (O(n²) – מהיר מספיק ל~160 אתרים).
// כל תא נחתך ע"י חצאי-מישורים של כל האתרים האחרים; לכל צלע נשמר מי יצר אותה => שכנות.
// שכנות נחשבת רק אם הצלע המשותפת עוברת בפועל על היבשה (בתוך קווי המתאר ומחוץ למים),
// כך שהגבולות הוויזואליים והלוגיים זהים.
import { project, pointInPoly } from './geo.js';
import { OUTLINE, WATER } from './israel-shape.js';

export const OUTLINE_XY = OUTLINE.map(([a, b]) => project(a, b));
export const WATER_XY = WATER.map(p => p.map(([a, b]) => project(a, b)));

function clipHalf(poly, a, b, c) { // שומר נקודות עם a*x+b*y <= c
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const P = poly[i], Q = poly[(i + 1) % poly.length];
    const dp = a * P.x + b * P.y - c, dq = a * Q.x + b * Q.y - c;
    if (dp <= 0) {
      out.push(P);
      if (dq > 0) out.push(cross(P, Q, dp, dq, null));         // יוצאים – מכאן הצלע היוצאת היא קו החיתוך (התווית תוגדר ע"י הקורא)
    } else if (dq <= 0) {
      out.push(cross(P, Q, dp, dq, P.label));                  // נכנסים – ממשיכים לאורך הצלע המקורית
    }
  }
  return out;
}
const cross = (P, Q, dp, dq, label) => {
  const t = dp / (dp - dq);
  return { x: P.x + (Q.x - P.x) * t, y: P.y + (Q.y - P.y) * t, label };
};

export function buildVoronoi(entities) {
  const sites = entities.map(e => ({ id: e.id, xy: project(e.lat, e.lng) }));
  const bb = { x0: -20, y0: -20, x1: 140, y1: 440 };
  const cells = {}, adj = {};
  entities.forEach(e => adj[e.id] = new Set());
  sites.forEach((s, i) => {
    let poly = [{ x: bb.x0, y: bb.y0, label: -1 }, { x: bb.x1, y: bb.y0, label: -1 },
                { x: bb.x1, y: bb.y1, label: -1 }, { x: bb.x0, y: bb.y1, label: -1 }];
    for (let j = 0; j < sites.length && poly.length; j++) {
      if (j === i) continue;
      const t = sites[j].xy, [sx, sy] = s.xy;
      const a = t[0] - sx, b = t[1] - sy, c = (t[0] ** 2 + t[1] ** 2 - sx ** 2 - sy ** 2) / 2;
      const next = clipHalf(poly, a, b, c);
      // תיוג: נקודה חדשה שהוכנסה בכניסה מקבלת label=null => הצלע היוצאת ממנה היא קו החיתוך j
      for (let k = 0; k < next.length; k++) if (next[k].label === null) next[k].label = j;
      poly = next;
    }
    // label של קודקוד = מי יצר את הצלע היוצאת ממנו
    cells[s.id] = poly;
    for (let k = 0; k < poly.length; k++) {
      const P = poly[k], Q = poly[(k + 1) % poly.length], j = P.label;
      if (j < 0 || j === undefined || j === null) continue;
      const len = Math.hypot(P.x - Q.x, P.y - Q.y);
      if (len < 0.05) continue;
      let onLand = false;
      for (let m = 1; m <= 12 && !onLand; m++) {
        const f = m / 13, pt = [P.x + (Q.x - P.x) * f, P.y + (Q.y - P.y) * f];
        if (pointInPoly(pt, OUTLINE_XY) && !WATER_XY.some(w => pointInPoly(pt, w))) onLand = true;
      }
      if (onLand) { adj[s.id].add(sites[j].id); adj[sites[j].id].add(s.id); }
    }
  });
  const path = id => 'M' + cells[id].map(p => p.x.toFixed(2) + ',' + p.y.toFixed(2)).join('L') + 'Z';
  return { cells, adj, path, sites };
}

// BFS: מרחק (בקשתות) מכל ישות ליעד
export function distancesFrom(adj, target) {
  const d = { [target]: 0 }, q = [target];
  while (q.length) { const u = q.shift(); for (const v of adj[u]) if (d[v] === undefined) { d[v] = d[u] + 1; q.push(v); } }
  return d;
}
