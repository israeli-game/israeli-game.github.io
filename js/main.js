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

const app = document.getElementById('app');
let cleanup = null, world = null;
setTimeout(() => flushQueue().catch(() => {}), 3000);   // שולח תוצאות שהמתינו (אם היו)

async function route() {
  cleanup?.(); cleanup = null;
  const [, id, sub] = location.hash.split('/');
  const game = GAMES.find(g => g.id === id);
  document.body.classList.remove('in-game');
  if (!game) { cleanup = mountHub(app); return; }

  const practice = sub === 'practice', mode = store.getMode();
  const root = h('div', { class: 'game' });
  const goPractice = () => { location.hash = `#/${game.id}/practice`; };
  const title = game.title + (practice ? ' · אימון' : '');
  app.replaceChildren(topbar({ title, back: true, onHelp: () => openHelp(game) }), root);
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
      },
      goPractice, goDaily: () => { location.hash = `#/${game.id}`; },
      again: () => { if (practice) route(); else goPractice(); },
    };
    let stopStats = () => {};
    const gameCleanup = await mod.mount(root, ctx);
    if (!practice && ctx.state.done) stopStats = showCloudStats(ctx, ctx.state.score);   // חזרה למשחק שכבר הסתיים היום
    if (!practice && ctx.state.done) revealResult(root, 700);
    cleanup = () => { stopStats(); gameCleanup?.(); };
  } catch (err) {
    console.error(err);
    root.replaceChildren(h('div', { class: 'panel msg err' }, 'משהו השתבש בטעינת המשחק. נסו לרענן את הדף.', h('br'), String(err.message || err)));
  }
}
addEventListener('hashchange', route);
route();
