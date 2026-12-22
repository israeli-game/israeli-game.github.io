// טעינת מאגר הישויות + בניית גרף השכנות לכל מצב: cities | extended | all.
// all = הכל, כולל כל היישובים (קיבוצים, מושבים, יישובים קהילתיים...) מ-data/localities.json; נבנה בעצלות (כבד יותר).
import { buildVoronoi, distancesFrom } from './voronoi.js';

export const MODES = [['cities', 'ערים בלבד'], ['extended', 'ערים + מועצות'], ['all', 'הכל']];
export const MODE_SHORT = { cities: 'ערים', extended: 'מורחב', all: 'הכל' };
export const TYPE_LABEL = { city: 'עיר', local_council: 'מועצה מקומית', regional_council: 'מועצה אזורית',
  kibbutz: 'קיבוץ', moshav: 'מושב', community: 'יישוב קהילתי', bedouin: 'שבט בדואי', village: 'יישוב' };

let cache;
function buildMode(world, mode) {
  const list = mode === 'cities' ? world.all.filter(e => e.core) : mode === 'extended' ? world.all : world.everything;
  const vor = buildVoronoi(list);
  let dist = distancesFrom(vor.adj, 'jerusalem');
  // ישות שהתא שלה כולו מחוץ ליבשה (למשל טבריה בחוף הכנרת) לא מקבלת שכנים מוורונוי – מחברים אותה ל-2 הקרובות אליה שמחוברות
  const orphans = list.filter(e => dist[e.id] === undefined);
  if (orphans.length) {
    const linked = list.filter(e => dist[e.id] !== undefined);
    for (const o of orphans) {
      const near = linked.map(e => [Math.hypot((e.lat - o.lat) * 111, (e.lng - o.lng) * 94), e]).sort((a, b) => a[0] - b[0]).slice(0, 2);
      for (const [, e] of near) { vor.adj[o.id].add(e.id); vor.adj[e.id].add(o.id); }
    }
    dist = distancesFrom(vor.adj, 'jerusalem');
    const left = list.filter(e => dist[e.id] === undefined).map(e => e.id);
    if (left.length) console.warn(`[${mode}] ישויות שלא מחוברות לירושלים:`, left);
  }
  world.modes[mode] = { list, vor, adj: vor.adj, distToJerusalem: dist };
}
// world.all = הישויות המקוריות (ערים+מועצות); world.byId כולל גם את כל היישובים; world.modes[mode] מוכן אחרי loadWorld(mode).
export async function loadWorld(mode = 'cities') {
  if (!cache) {
    const all = await (await fetch('data/entities.json')).json();
    const extra = await fetch('data/localities.json').then(r => r.ok ? r.json() : []).catch(() => []);
    const everything = [...all, ...extra];
    cache = { all, extra, everything, byId: Object.fromEntries(everything.map(e => [e.id, e])), modes: {} };
    for (const m of ['cities', 'extended']) buildMode(cache, m);
  }
  if (!cache.modes[mode]) buildMode(cache, mode);
  return cache;
}
export const poolFor = (world, mode) => world.modes[mode].list;
