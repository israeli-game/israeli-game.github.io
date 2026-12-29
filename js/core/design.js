// בחירת עיצוב: 'journal' (גלויות ובולים) או 'classic' (העיצוב הקודם). ?design=classic / ?design=journal, נשמר בדפדפן.
const KEY = 'israeli.design', q = new URLSearchParams(location.search).get('design');
let d = null;
try { if (q === 'classic' || q === 'journal') localStorage.setItem(KEY, q); d = localStorage.getItem(KEY); } catch { /* מצב פרטי */ }
if (q === 'classic' || q === 'journal') d = q;
export const JOURNAL = d !== 'classic';
document.body.classList.toggle('journal', JOURNAL);
