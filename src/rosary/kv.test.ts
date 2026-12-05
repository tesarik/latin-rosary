import { afterEach, describe, it, expect } from "vitest";
import { readFlag, readJson, readKey, writeFlag, writeJson, writeKey } from "./kv";

// The test environment is node, with no localStorage: a minimal in-memory one.
const store = new Map<string, string>();
const memory = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, v); },
  removeItem: (k: string) => { store.delete(k); },
} as Storage;
const broken = {
  getItem: () => { throw new Error("denied"); },
  setItem: () => { throw new Error("quota"); },
  removeItem: () => { throw new Error("denied"); },
} as unknown as Storage;

afterEach(() => { store.clear(); });

describe("kv", () => {
  it("reads back what it writes, and removes on null", () => {
    globalThis.localStorage = memory;
    writeKey("a", "1");
    expect(readKey("a")).toBe("1");
    writeKey("a", null);
    expect(readKey("a")).toBeNull();
    writeJson("j", { x: [1] });
    expect(readJson("j")).toEqual({ x: [1] });
    writeJson("j", null);
    expect(readJson("j")).toBeUndefined();
  });

  it("reads broken JSON as nothing", () => {
    globalThis.localStorage = memory;
    store.set("j", "{oops");
    expect(readJson("j")).toBeUndefined();
  });

  it("reads a flag as 1 / 0, anything else as the fallback", () => {
    globalThis.localStorage = memory;
    expect(readFlag("f", true)).toBe(true);
    writeFlag("f", false);
    expect(readFlag("f", true)).toBe(false);
    store.set("f", "yes");
    expect(readFlag("f", false)).toBe(false);
  });

  it("never throws when the store does", () => {
    globalThis.localStorage = broken;
    expect(readKey("a")).toBeNull();
    expect(readJson("a")).toBeUndefined();
    expect(readFlag("a", true)).toBe(true);
    expect(() => { writeKey("a", "1"); writeKey("a", null); writeJson("a", {}); writeFlag("a", true); }).not.toThrow();
  });
});
