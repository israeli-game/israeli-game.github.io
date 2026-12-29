// הדוכיפת: סמל האתר, ליד הלוגו. בכל מעבר היא ממריאה מהסמל, יוצאת מצד שמאל של המסך, חוזרת מימין ונוחתת בסמל. תמיד יש רק אחת.
// הגוף והכנפיים הם שכבות נפרדות, וכל התנועה היא transform בלבד: היא רצה מחוץ לתהליכון הראשי, ברצף, גם כשמשחק נטען.
import { h } from './core/ui.js';

const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const headBird = () => h('i', { class: 'j-bird', 'aria-hidden': 'true' });
export const birdSpot = () => { const r = document.querySelector('.j-bird')?.getBoundingClientRect(); return r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; };

// נבנית פעם אחת וממתינה מוכנה, כדי שההמראה תהיה מיידית
const el = h('div', { class: 'flyer', 'aria-hidden': 'true' }, h('div', { class: 'bob' }, h('i', { class: 'far' }), h('i', { class: 'body' }), h('i', { class: 'near' })));
document.body.append(el);
const flying = on => document.documentElement.classList.toggle('flying', on);
let live = null;

export function fly({ from, ready }) {
  live?.cancel(); live = null; flying(false);
  if (calm() || document.hidden) return;
  let loaded = false; ready.then(() => { loaded = true; }, () => { loaded = true; });
  const lap = () => {
    const at = birdSpot() || from || { x: innerWidth * .8, y: 38 }, W = innerWidth, S = 70, L = W + 2 * S, drop = Math.min(190, innerHeight * .24), N = 90;
    const ease = t => t * t * (3 - 2 * t) * .55 + t * .45;                     // יוצאת ברוגע, שומרת על מהירות, ונוחתת ברוגע
    const Y = s => at.y + drop * Math.sin(Math.PI * s) ** 1.25 + 9 * Math.sin(s * Math.PI * 5) * Math.sin(Math.PI * s);
    const pose = (t, wrapped) => {
      const s = ease(t), x = at.x - s * L + (wrapped ? L : 0), slope = (Y(Math.min(1, s + .01)) - Y(Math.max(0, s - .01))) / (.02 * L), edge = Math.min(1, Math.min(t, 1 - t) / .16);
      const size = .66 + .34 * edge * edge * (3 - 2 * edge);
      return { offset: t, opacity: Math.min(1, t / .03, (1 - t) / .03), transform: `translate3d(${(x - 50).toFixed(2)}px,${(Y(s) - 32).toFixed(2)}px,0) rotate(${(-Math.atan(slope) * 38).toFixed(2)}deg) scale(${size.toFixed(3)})` };
    };
    const cut = (at.x + S) / L; let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; ease(m) < cut ? a = m : b = m; }   // הרגע שבו היא יוצאת משמאל ונכנסת מימין
    const ts = Array.from({ length: N + 1 }, (_, i) => i / N), frames = [...ts.filter(t => t < a).map(t => pose(t, false)), pose(a, false), pose(a, true), ...ts.filter(t => t > a).map(t => pose(t, true))];
    flying(true);
    const run = live = el.animate(frames, { duration: Math.min(2300, 1450 + W * .55), easing: 'linear' });
    run.onfinish = () => { if (live !== run) return; if (!loaded) return lap(); live = null; flying(false); };   // טעינה איטית: עוד סיבוב
  };
  requestAnimationFrame(lap);
}
