// חיבור ל-Firebase (Firestore + התחברות אנונימית), בלי build: ה-SDK נטען כמודולים מ-CDN רק כשצריך.
// כל כשל (אין רשת, חוסם פרסומות, שירות לא מופעל...) נבלע בשקט – המשחקים ממשיכים לעבוד מלא עם localStorage.
//
// מבנה הנתונים (חסכוני – קריאת מסמך אחד בלבד במסך הסיום):
//   summaries/{YYYY-MM-DD}_{game}_{mode}  ->  { n: מספר שחקנים, b0..b9: כמה שחקנים בכל עשירון ציון }
//   results/{YYYY-MM-DD}_{game}_{mode}_{uid} -> { b: עשירון, s: ציון }   (נכתב פעם אחת בלבד; מונע ספירה כפולה)
const CFG = { apiKey: 'AIzaSyA_NWIdB1-W1Wltj5LNLOCH9Dh-4c_C1NM', authDomain: 'israeli-game.firebaseapp.com', projectId: 'israeli-game',
  storageBucket: 'israeli-game.firebasestorage.app', messagingSenderId: '77079528077', appId: '1:77079528077:web:cffeb208bf5c4e8ac458c4' };
const CDN = 'https://www.gstatic.com/firebasejs/10.14.1/';

// הרצה מקומית לא שולחת תוצאות לסטטיסטיקה האמיתית של השחקנים
const LOCAL = !location.hostname.endsWith('github.io');
export const BUCKETS = 10;
const MAX_SCORE = { whereami: 10000 };                     // שאר המשחקים: 0–100
export const bucketOf = (game, score) => Math.max(0, Math.min(BUCKETS - 1, Math.floor(score / (MAX_SCORE[game] || 100) * BUCKETS)));
export const keyOf = (date, game, mode) => `${date}_${game}_${mode}`;

const timeout = (p, ms = 8000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
let ready = null;
// מחזיר { db, uid, F } או null אם אי אפשר להתחבר (ינסה שוב אחרי חצי דקה)
export function cloud() {
  return ready ??= (async () => {
    try {
      const [{ initializeApp }, A, F] = await timeout(Promise.all([
        import(CDN + 'firebase-app.js'), import(CDN + 'firebase-auth.js'), import(CDN + 'firebase-firestore.js')]), 12000);
      const app = initializeApp(CFG), auth = A.getAuth(app);
      await timeout(auth.authStateReady(), 8000);
      if (!auth.currentUser) await timeout(A.signInAnonymously(auth), 10000);
      return { db: F.getFirestore(app), uid: auth.currentUser.uid, F };
    } catch (e) { console.info('[cloud] לא זמין:', e.code || e.message); setTimeout(() => { ready = null; }, 30000); return null; }
  })();
}

// כותב תוצאה + מגדיל מונים בבת אחת. מחזיר 'ok' | 'denied' (כבר נשלח / חוקים לא פורסמו) | 'fail' (כדאי לנסות שוב)
export async function submitResult({ date, game, mode, score }) {
  if (LOCAL) return 'ok';
  const c = await cloud(); if (!c) return 'fail';
  const { db, uid, F } = c, key = keyOf(date, game, mode), b = bucketOf(game, score);
  try {
    const batch = F.writeBatch(db);
    batch.set(F.doc(db, 'results', `${key}_${uid}`), { b, s: Math.round(score) });
    batch.set(F.doc(db, 'summaries', key), { n: F.increment(1), ['b' + b]: F.increment(1) }, { merge: true });
    await timeout(batch.commit(), 10000);
    return 'ok';
  } catch (e) { console.info('[cloud] שמירת תוצאה נכשלה:', e.code || e.message, JSON.stringify({ key, uid, b, score })); return e.code === 'permission-denied' ? 'denied' : 'fail'; }
}

// קורא את מסמך הסיכום היחיד: { n, h:[10 מונים] } או null
export async function fetchSummary({ date, game, mode }) {
  if (LOCAL) return { n: 0, h: Array(BUCKETS).fill(0) };
  const c = await cloud(); if (!c) return null;
  try {
    const snap = await timeout(c.F.getDoc(c.F.doc(c.db, 'summaries', keyOf(date, game, mode))), 8000);
    const d = snap.exists() ? snap.data() : {};
    return { n: d.n || 0, h: Array.from({ length: BUCKETS }, (_, i) => d['b' + i] || 0) };
  } catch (e) { console.info('[cloud] קריאת סיכום נכשלה:', e.code || e.message); return null; }
}
