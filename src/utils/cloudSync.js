import { supabase } from "../auth/supabase";
import { getAllStoredAssets, getStoredAsset } from "./mediaStorage";
import { getProfilePhotoBlob } from "./profileStorage";
import { setMediaOwnerId, uploadCloudAsset } from "./cloudStorage";

const TABLE = "artfolio_site_content";
const ROW_ID = "main";
const KEYS = [
  "artfolio_projects", "artfolio_playground_content_v1", "artfolio-theme",
  "artfolio_settings", "artfolio_pages_sections_layout",
];
let syncing = false;
let timer;

function localSnapshot() {
  return Object.fromEntries(KEYS.map((key) => [key, localStorage.getItem(key)]));
}

function hydrate(content, ownerId) {
  for (const key of KEYS) {
    if (typeof content?.[key] === "string") localStorage.setItem(key, content[key]);
    else localStorage.removeItem(key);
  }
  localStorage.setItem("artfolio_cloud_owner", ownerId);
  setMediaOwnerId(ownerId);
}

async function uploadLocalAssets(userId) {
  setMediaOwnerId(userId);
  const items = await getAllStoredAssets();
  for (const item of items) await uploadCloudAsset(item.id, item.blob, item.name);
  const profileBlob = await getProfilePhotoBlob().catch(() => null);
  if (profileBlob) await uploadCloudAsset("profile-photo", profileBlob, "profile-photo");
}

async function uploadEmbeddedImages(value, userId) {
  if (typeof value === "string" && value.startsWith("data:image/")) {
    const hash = [...value].reduce((number, char) => ((number * 31) + char.charCodeAt(0)) >>> 0, 7).toString(36);
    const blob = await (await fetch(value)).blob();
    setMediaOwnerId(userId);
    return uploadCloudAsset(`embedded-${hash}`, blob, "portfolio-image");
  }
  if (Array.isArray(value)) return Promise.all(value.map((item) => uploadEmbeddedImages(item, userId)));
  if (value && typeof value === "object") {
    return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([key, item]) => [key, await uploadEmbeddedImages(item, userId)])));
  }
  return value;
}

async function cloudSnapshot(userId) {
  const snapshot = localSnapshot();
  for (const key of KEYS) {
    if (typeof snapshot[key] !== "string") continue;
    try {
      const transformed = await uploadEmbeddedImages(JSON.parse(snapshot[key]), userId);
      snapshot[key] = JSON.stringify(transformed);
      localStorage.setItem(key, snapshot[key]);
    } catch (error) {
      console.warn(`Could not upload embedded images from ${key}:`, error.message);
    }
  }
  return snapshot;
}

export async function initializeCloudSync() {
  if (!supabase) return;
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id || "";
  const { data, error } = await supabase.from(TABLE).select("owner_id, content").eq("id", ROW_ID).maybeSingle();
  if (error) {
    console.warn("Artfolio cloud content is not available yet:", error.message);
    return;
  }

  if (data?.content) {
    hydrate(data.content, data.owner_id);
    if (userId === data.owner_id) {
      await uploadLocalAssets(userId);
      await pushCloudSnapshot(userId);
    }
    return;
  }

  // First authenticated device becomes the owner and seeds the shared portfolio.
  if (userId) {
    await uploadLocalAssets(userId);
    const { error: insertError } = await supabase.from(TABLE).insert({
      id: ROW_ID, owner_id: userId, content: await cloudSnapshot(userId), updated_at: new Date().toISOString(),
    });
    if (insertError) console.error("Could not initialize shared Artfolio content:", insertError.message);
    else localStorage.setItem("artfolio_cloud_owner", userId);
  }
}

export async function pushCloudSnapshot(userId = "") {
  if (!supabase || syncing) return;
  syncing = true;
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const ownerId = userId || session?.user?.id;
    if (!ownerId) return;
    await uploadLocalAssets(ownerId);
    const { error } = await supabase.from(TABLE).upsert({
      id: ROW_ID, owner_id: ownerId, content: await cloudSnapshot(ownerId), updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
    if (error) console.error("Could not save Artfolio cloud content:", error.message);
  } finally { syncing = false; }
}

export function startCloudSyncListener() {
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(() => pushCloudSnapshot(), 800);
  };
  window.addEventListener("artfolio:cloud-content-changed", schedule);
  window.addEventListener("artfolio:playground-updated", schedule);
  window.addEventListener("artfolio-profile-updated", schedule);
  window.addEventListener("artfolio:pages-layout-updated", schedule);
  window.addEventListener("artfolio:projects-updated", schedule);
  const { data: { subscription } } = supabase?.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_IN") setTimeout(() => initializeCloudSync().catch((error) => console.error("Artfolio cloud sync setup failed:", error)), 0);
  }) || { data: { subscription: null } };
  return () => {
    subscription?.unsubscribe();
    window.removeEventListener("artfolio:cloud-content-changed", schedule);
    window.removeEventListener("artfolio:playground-updated", schedule);
    window.removeEventListener("artfolio-profile-updated", schedule);
    window.removeEventListener("artfolio:pages-layout-updated", schedule);
    window.removeEventListener("artfolio:projects-updated", schedule);
  };
}

export async function getCloudAssetBlob(id) {
  const item = await getStoredAsset(id);
  return item?.blob || null;
}
