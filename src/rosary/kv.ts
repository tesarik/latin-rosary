// The browser's localStorage, best effort: in private mode, with a full quota
// or a store the user has disabled, reading gives nothing and writing does
// nothing, and the app goes on with its defaults. Every module that keeps
// something goes through these, never `localStorage` itself.

export function readKey(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// Stores a value; `null` removes the key.
export function writeKey(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
}

// The parsed JSON under a key, or undefined if there is none or it doesn't
// parse. The caller validates the shape.
export function readJson(key: string): unknown {
  const raw = readKey(key);
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

// Stores a value as JSON; `null` removes the key.
export function writeJson(key: string, value: unknown): void {
  writeKey(key, value === null ? null : JSON.stringify(value));
}

// An on/off preference stored as "1" / "0"; anything else reads as `fallback`.
export function readFlag(key: string, fallback: boolean): boolean {
  const v = readKey(key);
  return v === "1" ? true : v === "0" ? false : fallback;
}

export function writeFlag(key: string, on: boolean): void {
  writeKey(key, on ? "1" : "0");
}
