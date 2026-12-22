// עזרי ממשק משותפים: יצירת אלמנטים, חלונות (modal), הודעות קצרות.
export function h(tag, attrs = {}, ...kids) {
  const el = tag === 'svg' || attrs.ns ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'ns' || v == null || v === false) continue;
    if (k === 'class') el.setAttribute('class', v);
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
}
export const svgEl = (tag, attrs = {}, ...kids) => h(tag, { ns: 1, ...attrs }, ...kids);

export function modal(title, content, { actions = [] } = {}) {
  const close = () => { back.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => e.key === 'Escape' && close();
  const body = h('div', { class: 'modal-body' }, content);
  const back = h('div', { class: 'modal-back', onclick: e => e.target === back && close() },
    h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'modal-head' }, h('h2', {}, title), h('button', { class: 'icon-btn', 'aria-label': 'סגור', onclick: close }, '✕')),
      body, actions.length ? h('div', { class: 'modal-actions' }, actions) : null));
  document.body.append(back);
  document.addEventListener('keydown', onKey);
  return { close, body };
}

let toastTimer;
export function toast(msg, ms = 2200) {
  document.querySelector('.toast')?.remove();
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t); clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), ms);
}
export const shake = el => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };

// אחרי סיום משחק: גוללים אוטומטית לתיבת התוצאה אם היא מחוץ למסך (במחשב, כשהיא בעמודה הצדדית, לא צריך)
export function revealResult(root, delay = 450) {
  // גולל לתחילת אזור התוצאה (הפתרון + הסטטיסטיקה). מופעל בשני שלבים: מיד, ושוב אחרי שכרטיס הסטטיסטיקה נטען.
  const go = (first) => setTimeout(() => {
    const el = [...root.querySelectorAll('.result')].find(r => !r.hidden);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const off = r.top > innerHeight * 0.25 || r.bottom < 60 || (first && r.bottom > innerHeight + 20);
    if (off) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, first ? delay : delay + 1400);
  go(true); go(false);
}
