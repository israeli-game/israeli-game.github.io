// שיתוף תוצאה (ללא ספוילרים) – העתקה ללוח + וואטסאפ.
import { h, toast } from './ui.js';
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('התוצאה הועתקה ✓'); return true; }
  catch {
    const ta = h('textarea', { style: 'position:fixed;opacity:0' }, text);
    document.body.append(ta); ta.select();
    const ok = document.execCommand?.('copy'); ta.remove();
    toast(ok ? 'התוצאה הועתקה ✓' : 'לא הצלחנו להעתיק'); return ok;
  }
}
export function shareButtons(getText) {
  return h('div', { class: 'share-row' },
    h('button', { class: 'btn primary', onclick: () => copyText(getText()) }, 'העתק תוצאה לשיתוף'),
    h('a', { class: 'btn wa', target: '_blank', rel: 'noopener',
      onclick: e => { e.currentTarget.href = 'https://wa.me/?text=' + encodeURIComponent(getText()); } }, 'שיתוף בוואטסאפ'));
}
