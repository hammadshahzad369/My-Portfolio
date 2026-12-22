import { firebaseConfig } from '../firebase-config.js';
export async function connect() {
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) throw Error('Blog setup is pending. Follow docs/SETUP-URDU.md to connect Firebase.');
  const base = 'https://www.gstatic.com/firebasejs/11.10.0/';
  const [app, auth, store] = await Promise.all([import(base+'firebase-app.js'), import(base+'firebase-auth.js'), import(base+'firebase-firestore.js')]);
  const instance = app.initializeApp(firebaseConfig);
  return { auth, store, session: auth.getAuth(instance), db: store.getFirestore(instance) };
}

// Uploaded photos live in the images collection as data URLs; cache each one per page.
export function imageLoader(s, db) {
  const cache = new Map();
  return id => {
    if (!cache.has(id)) cache.set(id, s.getDoc(s.doc(db, 'images', id)).then(d => {
      const url = d.exists() ? d.data().data : '';
      return /^data:image\/(webp|jpeg|png);base64,/.test(url) ? url : '';
    }));
    return cache.get(id);
  };
}
