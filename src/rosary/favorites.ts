import { isMenuKey, type MenuKey } from "./menu";
import { readJson, writeJson } from "./kv";

// The prayers starred from the prayer header, shown in the start screen's
// Favourites card in the order they were starred. User data like the plans:
// its own key, not versioned and never cleared by a reset. Only what the
// menu's groups list can be starred — the mystery sets and the chaplet head
// the start screen already, and a plan has its own tile.
const FAVORITES_STORAGE_KEY = "ruzenec_favorites";
// More than the menu lists, so the cap never bites; it only bounds bad data.
export const MAX_FAVORITES = 200;

// Keeps the known menu keys of anything claiming to be a list, once each.
export function sanitizeFavorites(raw: unknown): MenuKey[] {
  if (!Array.isArray(raw)) return [];
  const out: MenuKey[] = [];
  for (const k of raw) {
    if (typeof k === "string" && isMenuKey(k) && !out.includes(k)) out.push(k);
    if (out.length >= MAX_FAVORITES) break;
  }
  return out;
}

export function loadFavorites(): MenuKey[] {
  const raw = readJson(FAVORITES_STORAGE_KEY);
  return raw === undefined ? [] : sanitizeFavorites(raw);
}

export function saveFavorites(keys: readonly MenuKey[]): void {
  writeJson(FAVORITES_STORAGE_KEY, keys.length === 0 ? null : keys);
}

// Stars an unstarred key (at the end) or unstars a starred one.
export const toggleFavorite = (keys: readonly MenuKey[], key: MenuKey): MenuKey[] =>
  keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key];
