// תיבת חיפוש חכמה בעברית: מתעלמת מניקוד, גרשיים, מקפים, כתיב חסר/מלא, קריית/קרית, ת"א/ב"ש וכו'.
import { h } from './ui.js';

export function norm(s) {
  return (s || '').toLowerCase()
    .replace(/[\u0591-\u05C7]/g, '')               // ניקוד וטעמים
    .replace(/["'׳״`’‘“”\-־–.,()]/g, '')           // גרשיים ומקפים
    .replace(/\s+/g, '')
    .replace(/קריית/g, 'קרית')
    .replace(/תקווה/g, 'תקוה')
    .replace(/[וי]/g, '')                          // כתיב חסר/מלא
    .replace(/[ך]/g, 'כ').replace(/[ם]/g, 'מ').replace(/[ן]/g, 'נ').replace(/[ף]/g, 'פ').replace(/[ץ]/g, 'צ');
}
const keysOf = e => e._keys ??= [e.name, ...(e.aliases || [])].map(norm).filter(Boolean);

export function findEntity(q, pool) {
  const n = norm(q);
  if (!n) return null;
  return pool.find(e => keysOf(e).includes(n)) || null;
}
export function suggest(q, pool, limit = 6) {
  const n = norm(q);
  if (!n) return [];
  const scored = [];
  for (const e of pool) {
    const ks = keysOf(e);
    let s = 99;
    if (ks.includes(n)) s = 0;
    else if (ks.some(k => k.startsWith(n))) s = 1;
    else if (ks.some(k => k.includes(n))) s = 2;
    if (s < 99) scored.push([s, e]);
  }
  return scored.sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name, 'he')).slice(0, limit).map(x => x[1]);
}

// רכיב: שורת חיפוש + רשימת הצעות. getPool() מחזיר את הישויות הזמינות כרגע.
export function createSearchBox({ getPool, onPick, placeholder = 'הקלידו שם עיר או מועצה…', disabled = () => false }) {
  const input = h('input', { type: 'text', class: 'search-input', placeholder, autocomplete: 'off', autocapitalize: 'off',
    spellcheck: 'false', enterkeyhint: 'go', 'aria-label': placeholder });
  const list = h('ul', { class: 'suggest', role: 'listbox' });
  const btn = h('button', { class: 'btn primary', type: 'button' }, 'ניחוש');
  const root = h('div', { class: 'searchbox' }, h('div', { class: 'search-row' }, input, btn), list);
  let items = [], sel = -1;

  const render = () => {
    list.replaceChildren(...items.map((e, i) => h('li', { role: 'option', class: i === sel ? 'sel' : '',
      onpointerdown: ev => { ev.preventDefault(); pick(e); } }, e.name, h('small', {}, e.type === 'city' ? 'עיר' : e.type === 'local_council' ? 'מועצה מקומית' : 'מועצה אזורית'))));
    list.classList.toggle('open', items.length > 0);
  };
  const pick = e => { input.value = ''; items = []; sel = -1; render(); onPick(e); };
  const submit = () => {
    if (disabled()) return;
    const pool = getPool();
    const e = sel >= 0 ? items[sel] : findEntity(input.value, pool) || (items.length === 1 ? items[0] : null);
    if (e) pick(e); else if (input.value.trim()) onPick(null, input.value.trim());
  };
  input.addEventListener('input', () => { items = suggest(input.value, getPool()); sel = -1; render(); });
  input.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowDown') { sel = Math.min(items.length - 1, sel + 1); render(); ev.preventDefault(); }
    else if (ev.key === 'ArrowUp') { sel = Math.max(-1, sel - 1); render(); ev.preventDefault(); }
    else if (ev.key === 'Enter') { ev.preventDefault(); submit(); }
    else if (ev.key === 'Escape') { items = []; render(); }
  });
  input.addEventListener('blur', () => setTimeout(() => { items = []; render(); }, 120));
  btn.addEventListener('click', submit);
  return { root, input, focus: () => input.focus() };
}
