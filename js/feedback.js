// תיבת פניות: דיווח על תקלה, פער בתוכן או הצעה לשיפור. נשמר בבסיס הנתונים (אוסף feedback), ורק בעלת האתר רואה אותו ב-Firebase Console.
import { h, modal, toast } from './core/ui.js';
import { submitFeedback } from './core/firebase.js';

export const KINDS = [['bug', 'תקלה', 'משהו לא עובד כמו שצריך'], ['gap', 'פער בתוכן', 'יישוב, תמונה או מידע שחסרים או שגויים'], ['idea', 'הצעה לשיפור', 'רעיון למשחק, לתכונה או לעיצוב']];
const MIN_GAP = 30000;   // לא יותר מפנייה אחת כל 30 שניות מאותו מכשיר

export function openFeedback(kind = 'bug') {
  let type = kind;
  const seg = h('div', { class: 'seg fb-kinds', role: 'group', 'aria-label': 'סוג הפנייה' }, KINDS.map(([k, t]) =>
    h('button', { type: 'button', 'data-k': k, onclick: () => { type = k; paint(); } }, t)));
  const hint = h('p', { class: 'hint fb-hint' });
  const text = h('textarea', { id: 'fb-text', class: 'fb-text', rows: 5, maxlength: 1000, required: true, placeholder: 'מה קרה, מה חסר או מה הרעיון?' });
  const contact = h('input', { id: 'fb-contact', class: 'fb-contact', type: 'text', maxlength: 100, autocomplete: 'off', placeholder: 'אופציונלי: דוא"ל או טלפון, אם תרצו תשובה' });
  const trap = h('input', { type: 'text', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true', class: 'fb-trap' });   // שדה מלכודת לבוטים
  const msg = h('p', { class: 'fb-msg', role: 'status' });
  const send = h('button', { type: 'submit', class: 'btn primary' }, 'שליחה');
  function paint() {
    seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === type)));
    hint.textContent = KINDS.find(k => k[0] === type)[2];
  }
  const form = h('form', { class: 'fb-form', novalidate: true, onsubmit: async e => {
    e.preventDefault();
    const body = text.value.trim();
    if (trap.value) { m.close(); return; }
    if (body.length < 3) { msg.textContent = 'כתבו כמה מילים על הפנייה.'; text.focus(); return; }
    let last = 0; try { last = +localStorage.getItem('israeli.fb.last') || 0; } catch { /* מצב פרטי */ }
    if (Date.now() - last < MIN_GAP) { msg.textContent = 'כבר שלחתם פנייה לפני רגע. נסו שוב בעוד חצי דקה.'; return; }
    send.disabled = true; msg.textContent = 'שולח...';
    const res = await submitFeedback({ type, text: body, contact: contact.value.trim() });
    if (res === 'ok') {
      try { localStorage.setItem('israeli.fb.last', String(Date.now())); } catch { /* מצב פרטי */ }
      m.close(); toast('תודה! הפנייה נשלחה');
    } else {
      send.disabled = false;
      msg.textContent = res === 'denied' ? 'לא הצלחנו לשמור את הפנייה. נסו שוב מאוחר יותר.' : 'השליחה נכשלה. בדקו את החיבור לאינטרנט ונסו שוב.';
    }
  } },
    h('label', { class: 'fb-lbl' }, 'סוג הפנייה'), seg, hint,
    h('label', { class: 'fb-lbl', for: 'fb-text' }, 'הפנייה שלכם'), text,
    h('label', { class: 'fb-lbl', for: 'fb-contact' }, 'פרטי קשר (לא חובה)'), contact, trap,
    h('p', { class: 'hint' }, 'אל תכתבו מידע אישי רגיש. הפנייה נשמרת יחד עם שם הדף ועם גודל המסך, כדי שנוכל להבין תקלות.'),
    msg, h('div', { class: 'share-row' }, send));
  const m = modal('שליחת פנייה', form);
  paint(); text.focus();
}

// קישור בצורת כפתור, לשימוש בתוך טקסטים
export const feedbackLink = (label = 'שליחת פנייה', kind) => h('button', { type: 'button', class: 'linkbtn', onclick: () => openFeedback(kind) }, label);
