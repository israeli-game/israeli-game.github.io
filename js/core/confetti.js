// FlagConfetti – חגיגת ניצחון ברמת הפורטל: שני גלים של דגלי ישראל מתנפנפים, סרטים וכוכבים בגווני הפלטה.
// שימוש מכל משחק:  import { triggerCelebration } from '../core/confetti.js';  triggerCelebration();
const COLORS = ['#D7EFFF', '#AFCBFF', '#6898C6', '#3F5F7F', '#F5F9FF'];
let canvas, ctx, parts = [], raf = 0;

function flag(c, w) {            // דגל: לבן עם שני פסים כחולים ומגן דוד חד
  const h = w * 0.72;
  c.fillStyle = '#fff'; c.fillRect(-w / 2, -h / 2, w, h);
  c.fillStyle = '#3F5F7F';
  c.fillRect(-w / 2, -h / 2 + h * 0.1, w, h * 0.12);
  c.fillRect(-w / 2, h / 2 - h * 0.22, w, h * 0.12);
  c.strokeStyle = '#3F5F7F'; c.lineWidth = Math.max(1, w * 0.045);
  const r = h * 0.2;
  for (const s of [-1, 1]) {
    c.beginPath();
    for (let i = 0; i < 3; i++) { const a = s * Math.PI / 2 + i * 2 * Math.PI / 3; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.stroke();
  }
  c.strokeStyle = 'rgba(63,95,127,.5)'; c.lineWidth = 1; c.strokeRect(-w / 2, -h / 2, w, h);
}
function star(c, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
  c.closePath(); c.fill();
}
function spawn(n, delay) {
  const W = innerWidth;
  for (let i = 0; i < n; i++) {
    const t = Math.random(), kind = t < 0.4 ? 'flag' : t < 0.7 ? 'ribbon' : 'star';
    parts.push({ kind, x: Math.random() * W, y: -30 - Math.random() * 200, vx: (Math.random() - .5) * 2.2,
      vy: 2 + Math.random() * 3, rot: Math.random() * 6, vr: (Math.random() - .5) * .15,
      size: kind === 'flag' ? 26 + Math.random() * 16 : 8 + Math.random() * 10, color: COLORS[Math.floor(Math.random() * COLORS.length)],
      wob: Math.random() * 6, delay });
  }
}
function frame(t) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  parts = parts.filter(p => p.y < innerHeight + 60);
  for (const p of parts) {
    if (p.delay > 0) { p.delay -= 16; continue; }
    p.x += p.vx + Math.sin(t / 300 + p.wob) * 0.8; p.y += p.vy; p.rot += p.vr;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(t / 400 + p.wob) * 0.5 + p.rot * (p.kind === 'flag' ? 0.2 : 1));
    if (p.kind === 'flag') flag(ctx, p.size);
    else if (p.kind === 'star') { ctx.fillStyle = p.color; star(ctx, p.size); }
    else { ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -2, p.size * 1.6, 4 + Math.abs(Math.sin(p.rot)) * 4); }
    ctx.restore();
  }
  if (parts.length) raf = requestAnimationFrame(frame); else { canvas.remove(); canvas = null; raf = 0; }
}
export function triggerCelebration() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!canvas) {
    canvas = document.createElement('canvas'); canvas.className = 'confetti';
    canvas.width = innerWidth; canvas.height = innerHeight; document.body.append(canvas); ctx = canvas.getContext('2d');
  }
  spawn(70, 0); spawn(70, 1100);          // שני גלים
  if (!raf) raf = requestAnimationFrame(frame);
}
window.triggerCelebration = triggerCelebration;
