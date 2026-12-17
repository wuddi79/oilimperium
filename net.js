// net.js – Multiplayer-Anbindung für GitHub Pages (Firebase Firestore, anonyme Anmeldung)
// 1) Trage unten deine Firebase-Konfiguration ein (siehe ANLEITUNG-Multiplayer-GitHub.md).
// 2) Lege diese Datei neben index.html und binde sie dort ein:
//      <script type="module" src="net.js"></script>
// Das Spiel findet die Anbindung selbst (window.OIL_NET_READY / window.OIL_NET).

import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,signInAnonymously} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,doc,setDoc,getDoc,deleteDoc,addDoc,onSnapshot,query,orderBy,limit}
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "DEIN_API_KEY",
  authDomain: "DEIN_PROJEKT.firebaseapp.com",
  projectId: "DEIN_PROJEKT",
  appId: "DEINE_APP_ID"
};

window.OIL_NET_READY = (async () => {
  try {
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app), fs = getFirestore(app);
    const cred = await signInAnonymously(auth);
    const uid = cred.user.uid;

    // Kleine Hülle, damit Firestore wie die Datenbank im Spiel aussieht
    const wrapQ = (q) => ({
      orderBy: (f, d) => wrapQ(query(q, orderBy(f, d))),
      limit: (n) => wrapQ(query(q, limit(n))),
      onSnapshot: (ok, err) => onSnapshot(q,
        (s) => ok({docs: s.docs.map((d) => ({id: d.id, exists: true, data: () => d.data()}))}),
        err)
    });
    const db = {
      collection: (p) => ({...wrapQ(collection(fs, p)), add: (o) => addDoc(collection(fs, p), o)}),
      doc: (p) => {
        const r = doc(fs, p);
        return {
          set: (o) => setDoc(r, o),
          get: async () => { const s = await getDoc(r); return {exists: s.exists(), data: () => s.data()}; },
          delete: () => deleteDoc(r)
        };
      }
    };
    window.OIL_NET = {db, user: {id: async () => uid, profiles: async () => ({})}};
  } catch (e) {
    console.error("Multiplayer-Anbindung fehlgeschlagen:", e);
    window.OIL_NET = null;
  }
})();
