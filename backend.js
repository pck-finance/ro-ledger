// ตัวเชื่อมกับ Firebase: ล็อกอินด้วย Google และอ่าน/เขียน Firestore
import { firebaseConfig } from './firebase-config.js';
const CDN = 'https://www.gstatic.com/firebasejs/12.6.0/firebase-';
let A, F, auth, fs;

export const configured = !!(firebaseConfig.apiKey && firebaseConfig.projectId);

export async function load() {
  const [app, a, f] = await Promise.all(['app', 'auth', 'firestore'].map(n => import(CDN + n + '.js')));
  A = a; F = f;
  const x = app.initializeApp(firebaseConfig);
  auth = A.getAuth(x);
  auth.languageCode = 'th';
  fs = F.getFirestore(x);
}
export const onUser = cb => A.onAuthStateChanged(auth, cb);
export const signOut = () => A.signOut(auth);
export function signIn() {
  const p = new A.GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  return A.signInWithPopup(auth, p);
}

const ref = d => ({
  id: d.id,
  set: x => F.setDoc(d, x),
  update: x => F.updateDoc(d, x),
  delete: () => F.deleteDoc(d)
});
export const db = {
  doc: p => ref(F.doc(fs, p)),
  collection: c => ({
    doc: id => ref(id ? F.doc(fs, c, id) : F.doc(F.collection(fs, c))),
    onSnapshot: (next, err) => F.onSnapshot(F.collection(fs, c), { includeMetadataChanges: true }, next, err)
  })
};
