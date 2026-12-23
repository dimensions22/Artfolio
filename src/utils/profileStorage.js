const DB_NAME = "artfolio_profile_db";
const STORE_NAME = "profile_assets";
const PHOTO_KEY = "profile_photo";

export const PROFILE_UPDATED_EVENT = "artfolio-profile-updated";
export const PROFILE_STORAGE_KEY = "artfolio_settings";

export function getProfileSettings() {
  const defaults = {
    fullName: "Shivam Kumar Sinha",
    professionalTitle: "Designer & Visual Artist",
    email: "shivam@artfolio.design",
    bio: "Graphic designer, visual artist and visual storyteller. I turn ideas, emotions and imagination into meaningful visual experiences.",
  };

  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY) || "{}");
    return { ...defaults, ...saved };
  } catch {
    return defaults;
  }
}

function openProfileDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("This browser does not support IndexedDB."));
      return;
    }

    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open profile storage."));
  });
}

export async function saveProfilePhoto(file) {
  if (!(file instanceof Blob)) throw new Error("Please choose a valid image.");
  const db = await openProfileDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put({
      id: PHOTO_KEY,
      blob: file,
      name: file.name || "profile-photo",
      type: file.type || "image/jpeg",
      updatedAt: new Date().toISOString(),
    });

    transaction.oncomplete = () => {
      db.close();
      uploadCloudAsset(PHOTO_KEY, file, file.name || "profile-photo").catch((error) => console.warn("Profile photo saved locally; cloud upload will retry on the next sync:", error.message));
      notifyProfileUpdated();
      resolve(true);
    };
    transaction.onerror = () => {
      const error = transaction.error;
      db.close();
      reject(error || new Error("Could not save profile photo."));
    };
    transaction.onabort = () => {
      const error = transaction.error;
      db.close();
      reject(error || new Error("Profile photo save was cancelled."));
    };
  });
}

export async function getProfilePhotoBlob() {
  const db = await openProfileDatabase();

  return new Promise((resolve, reject) => {
    if (!db.objectStoreNames.contains(STORE_NAME)) {
      db.close();
      resolve(null);
      return;
    }

    const request = db.transaction(STORE_NAME, "readonly")
      .objectStore(STORE_NAME)
      .get(PHOTO_KEY);

    request.onsuccess = () => {
      const result = request.result;
      db.close();
      if (result?.blob) { resolve(result.blob); return; }
      const cloudUrl = getCloudAssetUrl(PHOTO_KEY);
      if (!cloudUrl) { resolve(null); return; }
      fetch(cloudUrl).then((response) => response.ok ? response.blob() : null).then(resolve).catch(() => resolve(null));
    };
    request.onerror = () => {
      const error = request.error;
      db.close();
      reject(error || new Error("Could not load profile photo."));
    };
  });
}

export async function deleteProfilePhoto() {
  const db = await openProfileDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(PHOTO_KEY);
    transaction.oncomplete = () => {
      db.close();
      resolve(true);
    };
    transaction.onerror = () => {
      const error = transaction.error;
      db.close();
      reject(error || new Error("Could not remove profile photo."));
    };
  });
}

export function notifyProfileUpdated() {
  window.dispatchEvent(new CustomEvent(PROFILE_UPDATED_EVENT));
}
import { getCloudAssetUrl, uploadCloudAsset } from "./cloudStorage";
