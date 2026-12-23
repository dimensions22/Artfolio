const DB_NAME = "artfolio_preview_db";
const STORE_NAME = "preview_snapshots";
const DB_VERSION = 1;

function openPreviewDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("This browser does not support IndexedDB."));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "token" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Could not open preview storage."));
  });
}

export async function savePreviewSnapshot(token, project) {
  if (!token) throw new Error("A preview token is required.");
  if (!project || typeof project !== "object") {
    throw new Error("A valid project draft is required.");
  }

  const db = await openPreviewDatabase();

  try {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put({
        token: String(token),
        project,
        savedAt: Date.now(),
      });

      transaction.oncomplete = () => resolve();
      transaction.onerror = () =>
        reject(transaction.error || new Error("Could not save the preview draft."));
      transaction.onabort = () =>
        reject(transaction.error || new Error("Preview draft save was cancelled."));
    });
  } finally {
    db.close();
  }
}

export async function getPreviewSnapshot(token) {
  if (!token) return null;

  const db = await openPreviewDatabase();

  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(String(token));

      request.onsuccess = () => resolve(request.result?.project ?? null);
      request.onerror = () =>
        reject(request.error || new Error("Could not read the preview draft."));
    });
  } finally {
    db.close();
  }
}
