import { notifyCloudContentChanged, uploadCloudAsset } from "./cloudStorage";

const DB_NAME = "artfolio_media_library";
const DB_VERSION = 1;
const STORE_NAME = "assets";

// Shared browser-side media repository. Keep image Blobs in IndexedDB rather
// than localStorage so every feature can store and retrieve the same assets.
function openMediaDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("This browser does not support IndexedDB."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open media library."));
  });
}

function makeId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function saveStoredAsset(blob, metadata = {}) {
  if (!(blob instanceof Blob)) throw new Error("Please select a valid image.");
  const id = metadata.id || makeId();
  const database = await openMediaDatabase();
  const item = {
    id,
    name: metadata.name || "Uploaded image",
    type: metadata.type || blob.type || "application/octet-stream",
    size: blob.size,
    width: metadata.width ?? null,
    height: metadata.height ?? null,
    createdAt: metadata.createdAt || Date.now(),
    blob,
  };

  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(item);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error("Could not save this image."));
      transaction.onabort = () => reject(transaction.error || new Error("Image save was cancelled."));
    });
    uploadCloudAsset(id, blob, item.name).catch((error) => console.warn("Image saved locally; cloud upload will retry on the next sync:", error.message));
    notifyCloudContentChanged();
    return item;
  } finally {
    database.close();
  }
}

export async function getStoredAsset(id) {
  const database = await openMediaDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error("Could not load the saved image."));
    });
  } finally {
    database.close();
  }
}

export async function getAllStoredAssets() {
  const database = await openMediaDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error || new Error("Could not load saved images."));
    });
  } finally { database.close(); }
}

export async function deleteStoredAsset(id) {
  const database = await openMediaDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).delete(id);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error("Could not delete this image."));
    });
  } finally {
    database.close();
  }
}

export async function getMediaItems() {
  const database = await openMediaDatabase();
  try {
    const items = await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error || new Error("Could not load media."));
    });
    // Playground assets share the underlying IndexedDB storage layer, but are
    // intentionally not part of the user-managed Media Gallery collection.
    return items
      .filter((item) => item.collection !== "playground")
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } finally {
    database.close();
  }
}

export async function addMediaItem(file) {
  const dimensions = await readImageDimensions(file);
  const item = await saveStoredAsset(file, {
    name: file.name,
    type: file.type,
    width: dimensions.width,
    height: dimensions.height,
  });
  return { ...item, url: URL.createObjectURL(item.blob) };
}

export async function deleteMediaItem(id) {
  return deleteStoredAsset(id);
}

export function createMediaUrl(blob) {
  return URL.createObjectURL(blob);
}

function readImageDimensions(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const image = new window.Image();
    image.onload = () => {
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
      URL.revokeObjectURL(url);
    };
    image.onerror = () => {
      resolve({ width: null, height: null });
      URL.revokeObjectURL(url);
    };
    image.src = url;
  });
}

export function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

