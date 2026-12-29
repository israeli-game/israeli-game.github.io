// נקודת כניסה + נתב (hash): #/  |  #/<game>  |  #/<game>/practice
import { h, revealResult } from './core/ui.js';
import { loadWorld } from './core/entities.js';
import * as store from './core/storage.js';
import { makeRng } from './core/daily.js';
import { triggerCelebration } from './core/confetti.js';
import { mountHub, topbar } from './hub.js';
import { openHelp } from './dialogs.js';
import { showCloudStats, flushQueue } from './core/cloudstats.js';
import { GAMES } from './games/registry.js';
import { JOURNAL } from './core/design.js';
import { mountJournal, journalHeader } from './hub-journal.js';
import { openStamp, saveStamp, closeStamp, attachStampLink } from './stamps.js';
import { mountAlbum } from './album.js';
import { fly, birdSpot, headBird } from './hoopoe.js';
import { openInfo } from './legal.js';

const app = document.getElementById('app');
let cleanup = null, world = null;
setTimeout(() => flushQueue().catch(() => {}), 3000);   // שולח תוצאות שהמתינו (אם היו)

let first = true;
// עטיפה לנתב: העמוד מתחלף מיד, והדוכיפת עפה מעליו
function navigate() {
  if (!JOURNAL) return route();
  const from = birdSpot();
  const p = route();
  if (!first) { fly({ from, ready: p }); app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter'); }
  else setTimeout(() => { loadWorld(store.getMode()).catch(() => {}); GAMES.forEach(g => g.load().catch(() => {})); }, 700);   // מכינים את המשחקים מראש, כדי שייפתחו מיד
  first = false;
  return p;
}

async function route() {
  cleanup?.(); cleanup = null; closeStamp();
  const [, id, sub] = location.hash.split('/');
  const game = GAMES.find(g => g.id === id);
  document.body.classList.remove('in-game');
  if (JOURNAL) document.documentElement.dataset.g = game?.id || '';
  if (JOURNAL && id === 'album') { cleanup = mountAlbum(app, journalHeader()); return; }
  if (id === 'info') { history.replaceState(null, '', '#/'); cleanup = JOURNAL ? mountJournal(app) : mountHub(app); openInfo(sub); return; }   // קישור ישיר ללשונית: פותח את החלון מעל מסך הבית
  if (!game) { cleanup = JOURNAL ? mountJournal(app) : mountHub(app); return; }

  const practice = sub === 'practice', mode = store.getMode();
  const root = h('div', { class: 'game' });
  const goPractice = () => { location.hash = `#/${game.id}/practice`; };
  const title = game.title + (practice ? ' · אימון' : '');
  app.replaceChildren(topbar({ title, back: true, onHelp: () => openHelp(game) }), root);
  if (JOURNAL) { app.querySelector('.topbar .group').append(headBird()); }
  window.scrollTo(0, 0);
  try {
    world = await loadWorld(mode);
    const mod = await game.load();
    const ctx = {
      world, mode, practice, game, root, rng: makeRng(game.id, mode, practice),
      state: practice ? {} : store.getGame(game.id, mode),
      save: patch => { if (!practice) store.saveGame(game.id, mode, patch); },
      finish: ({ win, score = 0, summary }) => {
        if (!practice) { store.recordResult(game.id, mode, { win, score }); store.saveGame(game.id, mode, { done: true, win, score, summary }); }
        if (win) triggerCelebration();
        if (!practice) stopStats = showCloudStats(ctx, score);
        revealResult(root);
        if (JOURNAL && !practice) { saveStamp(ctx); stampTimers = [setTimeout(linkStamp, 100), setTimeout(() => { showStamp(); if (win) triggerCelebration(); }, 1500)]; }   // הקונפטי נמשך גם מעל מסך הבול
      },
      goPractice, goDaily: () => { location.hash = `#/${game.id}`; },
      again: () => { if (practice) route(); else goPractice(); },
    };
    let stopStats = () => {}, stampTimers = [];
    const showStamp = () => openStamp(ctx, journalHeader()), linkStamp = () => attachStampLink(ctx, showStamp);
    const gameCleanup = await mod.mount(root, ctx);
    if (!practice && ctx.state.done) stopStats = showCloudStats(ctx, ctx.state.score);   // חזרה למשחק שכבר הסתיים היום
    if (!practice && ctx.state.done) revealResult(root, 700);
    if (JOURNAL && !practice && ctx.state.done && !stampTimers.length) linkStamp();
    cleanup = () => { stopStats(); stampTimers.forEach(clearTimeout); gameCleanup?.(); };
  } catch (err) {
    console.error(err);
    root.replaceChildren(h('div', { class: 'panel msg err' }, 'משהו השתבש בטעינת המשחק. נסו לרענן את הדף.', h('br'), String(err.message || err)));
  }
}
addEventListener('hashchange', navigate);
navigate();
