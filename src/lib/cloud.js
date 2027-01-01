import { COLLECTIONS, diffRecords, emptyRecords, recordsToState, stateToRecords } from './records.js?v=10';

export const SDK_BASE = 'https://www.gstatic.com/firebasejs/13.5.1';

export async function loadFirebase() {
  const modules = await Promise.all(['app', 'auth', 'firestore'].map((name) => import(`${SDK_BASE}/firebase-${name}.js`)));
  return Object.assign({}, ...modules);
}

// Login Google + sinkronisasi data di users/{uid}/... pada Cloud Firestore.
export function createCloud(sdk, config, handlers) {
  const app = sdk.initializeApp(config);
  const auth = sdk.getAuth(app);
  const db = sdk.initializeFirestore(app, { localCache: sdk.persistentLocalCache({ tabManager: sdk.persistentMultipleTabManager() }) });
  let user = null;
  let session = 0;
  let listeners = [];

  async function write(uid, changes) {
    const commits = [];
    for (let start = 0; start < changes.length; start += 450) {
      const batch = sdk.writeBatch(db);
      for (const { collection, id, data } of changes.slice(start, start + 450)) {
        const ref = sdk.doc(db, 'users', uid, collection, id);
        if (data) batch.set(ref, data);
        else batch.delete(ref);
      }
      commits.push(batch.commit());
    }
    await Promise.all(commits);
  }

  // Akun baru: unggah data yang sudah ada di perangkat. Akun lama: jangan sentuh.
  async function prepareAccount(uid) {
    const marker = sdk.doc(db, 'users', uid);
    try {
      if ((await sdk.getDocFromCache(marker)).exists()) {
        handlers.existingAccount();
        return;
      }
    } catch { /* belum ada di cache perangkat ini */ }
    if ((await sdk.getDocFromServer(marker)).exists()) {
      handlers.existingAccount();
      return;
    }
    await write(uid, diffRecords(emptyRecords(), stateToRecords(handlers.localState())));
    await sdk.setDoc(marker, { createdAt: new Date().toISOString() });
    handlers.uploaded();
  }

  function listen(uid, current) {
    const records = emptyRecords();
    const waiting = new Set(COLLECTIONS);
    let pending = false;
    listeners = COLLECTIONS.map((name) => sdk.onSnapshot(sdk.collection(db, 'users', uid, name), (snapshot) => {
      records[name] = new Map(snapshot.docs.map((entry) => [entry.id, entry.data()]));
      waiting.delete(name);
      if (waiting.size || pending) return;
      pending = true;
      setTimeout(() => {
        pending = false;
        if (current === session) handlers.data(recordsToState(records, handlers.defaults()));
      }, 0);
    }, (error) => { if (current === session) handlers.failed(error); }));
  }

  sdk.onAuthStateChanged(auth, async (next) => {
    const current = ++session;
    listeners.forEach((stop) => stop());
    listeners = [];
    user = next;
    if (!user) {
      handlers.signedOut();
      return;
    }
    handlers.loading(user);
    try {
      await prepareAccount(user.uid);
      if (current === session) listen(user.uid, current);
    } catch (error) {
      if (current === session) handlers.failed(error);
    }
  });

  // Hapus seluruh data akun lalu akunnya (diwajibkan Google Play).
  async function deleteAccount() {
    const current = auth.currentUser;
    if (!current) return;
    // Verifikasi ulang dulu: popup harus dibuka langsung dari klik.
    await sdk.reauthenticateWithPopup(current, new sdk.GoogleAuthProvider());
    const resume = session;
    listeners.forEach((stop) => stop());
    listeners = [];
    try {
      const changes = [];
      for (const name of COLLECTIONS) {
        const snapshot = await sdk.getDocsFromServer(sdk.collection(db, 'users', current.uid, name));
        snapshot.docs.forEach((entry) => changes.push({ collection: name, id: entry.id, data: null }));
      }
      await write(current.uid, changes);
      await sdk.deleteDoc(sdk.doc(db, 'users', current.uid));
      await sdk.deleteUser(current);
    } catch (error) {
      if (resume === session) listen(current.uid, session);
      throw error;
    }
  }

  return {
    deleteAccount,
    // Harus dipanggil langsung dari klik supaya popup tidak diblokir.
    signIn: () => sdk.signInWithPopup(auth, new sdk.GoogleAuthProvider()),
    signOut: () => sdk.signOut(auth),
    save: (previous, next) => (user ? write(user.uid, diffRecords(stateToRecords(previous), stateToRecords(next))) : Promise.resolve()),
  };
}
