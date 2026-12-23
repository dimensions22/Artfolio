import { getStoredAsset, saveStoredAsset } from "./mediaStorage";
import { getCloudAssetUrl } from "./cloudStorage";

// Keep the existing reference format so saved project data remains valid.
const PREFIX = "artfolio-indexeddb-image:";
const LEGACY_DB_NAME = "artfolio_journey_images";
const LEGACY_STORE_NAME = "images";

function openLegacyDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("This browser does not support persistent image storage."));
      return;
    }
    const request = indexedDB.open(LEGACY_DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(LEGACY_STORE_NAME)) {
        request.result.createObjectStore(LEGACY_STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open previous image storage."));
  });
}

export function isStoredJourneyImage(value) {
  return typeof value === "string" && value.startsWith(PREFIX);
}

export async function saveJourneyImage(blob) {
  const item = await saveStoredAsset(blob, { name: "Creative Journey image" });
  return `${PREFIX}${item.id}`;
}

async function getLegacyJourneyBlob(id) {
  const db = await openLegacyDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(LEGACY_STORE_NAME, "readonly");
      const request = tx.objectStore(LEGACY_STORE_NAME).get(id);
      request.onsuccess = () => resolve(request.result?.blob || null);
      request.onerror = () => reject(request.error || new Error("Could not load the saved image."));
    });
  } finally {
    db.close();
  }
}

export async function getJourneyImageUrl(reference) {
  if (!isStoredJourneyImage(reference)) return reference || "";
  const id = reference.slice(PREFIX.length);

  // New references resolve from the shared media repository.
  const sharedItem = await getStoredAsset(id);
  if (sharedItem?.blob) return URL.createObjectURL(sharedItem.blob);
  const cloudUrl = getCloudAssetUrl(id);
  if (cloudUrl) return cloudUrl;

  // Existing Creative Journey images remain readable in their original DB.
  const legacyBlob = await getLegacyJourneyBlob(id);
  if (!legacyBlob) return "";

  // Migrate the legacy Blob without changing the reference saved in projects.
  await saveStoredAsset(legacyBlob, { id, name: "Creative Journey image" });
  return URL.createObjectURL(legacyBlob);
}

export async function persistJourneyImageReference(value) {
  if (!value || isStoredJourneyImage(value)) return value || "";
  if (typeof value !== "string" || !value.startsWith("data:image/")) return value;
  const response = await fetch(value);
  const blob = await response.blob();
  return saveJourneyImage(blob);
}
