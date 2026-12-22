// טעינת מאגר הישויות (data/entities.json) + בניית גרף השכנות לשני המצבים.
import { buildVoronoi, distancesFrom } from './voronoi.js';

let cache;
export async function loadWorld() {
  if (cache) return cache;
  const all = await (await fetch('data/entities.json')).json();
  const byId = Object.fromEntries(all.map(e => [e.id, e]));
  const modes = {};
  for (const mode of ['cities', 'extended']) {
    const list = mode === 'cities' ? all.filter(e => e.core) : all;
    const vor = buildVoronoi(list);
    const dist = distancesFrom(vor.adj, 'jerusalem');
    const orphans = list.filter(e => dist[e.id] === undefined).map(e => e.id);
    if (orphans.length) console.warn(`[${mode}] ישויות שלא מחוברות לירושלים:`, orphans);
    modes[mode] = { list, vor, adj: vor.adj, distToJerusalem: dist };
  }
  cache = { all, byId, modes };
  return cache;
}
export const poolFor = (world, mode) => world.modes[mode].list;
