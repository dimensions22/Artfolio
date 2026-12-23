import { supabase } from "../auth/supabase";

const BUCKET = "artfolio-media";
let mediaOwnerId = "";

export function setMediaOwnerId(id) { mediaOwnerId = id || ""; }
export function getMediaOwnerId() { return mediaOwnerId || localStorage.getItem("artfolio_cloud_owner") || ""; }

export function getCloudAssetUrl(id, ownerId = getMediaOwnerId()) {
  if (!supabase || !ownerId || !id) return "";
  return supabase.storage.from(BUCKET).getPublicUrl(`${ownerId}/${id}`).data.publicUrl;
}

export async function uploadCloudAsset(id, blob, name = "image") {
  if (!supabase || !mediaOwnerId || !blob) return "";
  const path = `${mediaOwnerId}/${id}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: blob.type || "application/octet-stream", upsert: true,
    cacheControl: "3600", metadata: { name },
  });
  if (error) throw error;
  return getCloudAssetUrl(id);
}

export function notifyCloudContentChanged() {
  window.dispatchEvent(new Event("artfolio:cloud-content-changed"));
}
