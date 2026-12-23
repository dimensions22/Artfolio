import { getStoredAsset, saveStoredAsset } from "./mediaStorage";
import { getCloudAssetUrl } from "./cloudStorage";

const STORAGE_KEY = "artfolio_playground_content_v1";
export const PLAYGROUND_CATEGORIES = ["Personal Artwork", "Studies", "Visual Experiments"];

function makeId(prefix) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
}

export function getPlaygroundContent() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      artworks: Array.isArray(value.artworks) ? value.artworks : [],
      albums: Array.isArray(value.albums) ? value.albums : [],
    };
  } catch {
    return { artworks: [], albums: [] };
  }
}

function saveContent(content) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
  window.dispatchEvent(new CustomEvent("artfolio:playground-updated"));
}

export async function savePlaygroundImage(file) {
  if (!file || !file.type?.startsWith("image/")) throw new Error("Please choose a valid image file.");
  const asset = await saveStoredAsset(file, {
    name: file.name,
    type: file.type,
    collection: "playground",
  });
  return asset.id;
}

export async function getPlaygroundImageUrl(assetId) {
  if (!assetId) return "";
  const asset = await getStoredAsset(assetId);
  return asset?.blob ? URL.createObjectURL(asset.blob) : getCloudAssetUrl(assetId);
}

export function saveArtwork(artwork) {
  const content = getPlaygroundContent();
  const index = content.artworks.findIndex((item) => item.id === artwork.id);
  const next = { ...artwork, id: artwork.id || makeId("artwork"), updatedAt: Date.now() };
  if (index >= 0) content.artworks[index] = next;
  else content.artworks.unshift({ ...next, createdAt: Date.now() });
  saveContent(content);
  return next;
}

export function deleteArtwork(id) {
  const content = getPlaygroundContent();
  content.artworks = content.artworks.filter((item) => item.id !== id);
  content.albums = content.albums.map((album) => ({ ...album, artworkIds: (album.artworkIds || []).filter((artworkId) => artworkId !== id) }));
  saveContent(content);
}

export function saveAlbum(album) {
  const content = getPlaygroundContent();
  const index = content.albums.findIndex((item) => item.id === album.id);
  const next = { ...album, id: album.id || makeId("album"), artworkIds: album.artworkIds || [], updatedAt: Date.now() };
  if (index >= 0) content.albums[index] = next;
  else content.albums.unshift({ ...next, createdAt: Date.now() });
  saveContent(content);
  return next;
}

export function deleteAlbum(id) {
  const content = getPlaygroundContent();
  content.albums = content.albums.filter((item) => item.id !== id);
  saveContent(content);
}

export function movePlaygroundItem(type, id, direction) {
  const content = getPlaygroundContent();
  const list = type === "album" ? content.albums : content.artworks;
  const index = list.findIndex((item) => item.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= list.length) return;
  [list[index], list[target]] = [list[target], list[index]];
  saveContent(content);
}
