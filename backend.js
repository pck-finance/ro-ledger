// ตัวเชื่อมกับ Firebase: อ่าน/เขียน Firestore
import { firebaseConfig } from './firebase-config.js';
const CDN = 'https://www.gstatic.com/firebasejs/12.6.0/firebase-';
let F, fs, base;

export const configured = !!(firebaseConfig.apiKey && firebaseConfig.projectId);

export async function load(key) {
  const [app, f] = await Promise.all(['app', 'firestore'].map(n => import(CDN + n + '.js')));
  F = f;
  base = 'books/' + key + '/';
  fs = F.getFirestore(app.initializeApp(firebaseConfig));
}

const ref = d => ({
  id: d.id,
  set: x => F.setDoc(d, x),
  update: x => F.updateDoc(d, x),
  delete: () => F.deleteDoc(d)
});
export const db = {
  doc: p => ref(F.doc(fs, base + p)),
  collection: c => ({
    doc: id => ref(id ? F.doc(fs, base + c, id) : F.doc(F.collection(fs, base + c))),
    onSnapshot: (next, err) => F.onSnapshot(F.collection(fs, base + c), { includeMetadataChanges: true }, next, err)
  })
};
