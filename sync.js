// Google sign-in and Firestore sync. Loads Firebase only when firebase-config.js is filled in.
import { firebaseConfig } from './firebase-config.js';
import { state, replaceState, setPushHook } from './store.js';

const V = '10.14.1';
const CDN = (m) => `https://www.gstatic.com/firebasejs/${V}/firebase-${m}.js`;
export const cloudEnabled = !!(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId);

let fb = null, user = null, docRef = null, timer = null, unsub = null, status = 'local';
const subs = new Set();
export const onStatus = (f) => subs.add(f);
const set = (s) => { status = s; subs.forEach((f) => f(s, user)); };
export const getUser = () => user;
export const getStatus = () => status;

export async function init(onData) {
  if (!cloudEnabled) { set('local'); return; }
  try {
    const [app, auth, fs] = await Promise.all([import(CDN('app')), import(CDN('auth')), import(CDN('firestore'))]);
    const a = app.initializeApp(firebaseConfig);
    fb = { auth: auth, fs: fs, a: auth.getAuth(a), db: fs.getFirestore(a) };
    try { await auth.getRedirectResult(fb.a); } catch (e) { /* ignore */ }
    auth.onAuthStateChanged(fb.a, (u) => {
      user = u;
      if (unsub) { unsub(); unsub = null; }
      if (!u) { setPushHook(null); set('signedout'); onData(); return; }
      docRef = fs.doc(fb.db, 'users', u.uid);
      set('syncing');
      unsub = fs.onSnapshot(docRef, (snap) => {
        if (snap.metadata.hasPendingWrites) return;
        const d = snap.data();
        if (d && d.json && d.updatedAt > (state.updatedAt || 0)) { replaceState(JSON.parse(d.json)); }
        else if (!d || d.updatedAt < (state.updatedAt || 0)) push(state);
        set('synced');
      }, () => set('error'));
      setPushHook(push);
    });
  } catch (e) { console.error(e); set('error'); }
}

function push(s) {
  if (!docRef) return;
  clearTimeout(timer); set('syncing');
  timer = setTimeout(async () => {
    try { await fb.fs.setDoc(docRef, { json: JSON.stringify(s), updatedAt: s.updatedAt || Date.now() }); set('synced'); }
    catch (e) { console.error(e); set('error'); }
  }, 700);
}

export async function signIn() {
  const p = new fb.auth.GoogleAuthProvider();
  try { await fb.auth.signInWithPopup(fb.a, p); }
  catch (e) { if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') await fb.auth.signInWithRedirect(fb.a, p); else throw e; }
}
export const signOut = () => fb.auth.signOut(fb.a);
