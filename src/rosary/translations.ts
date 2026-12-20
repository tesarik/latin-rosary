import { useEffect, useState } from "react";
import type { Locale } from "./i18n";
import type { StaticPrayerType } from "./prayers";

// The prayer texts, loaded on demand: the Latin (prayers.la.ts, some 130 kB)
// and each UI language's table (prayers.cs.ts, prayers.en.ts, some 100 kB
// apiece) are chunks of their own, so the start screen, which needs only the
// names, doesn't wait for them. `preloadTranslations` (from main.tsx) fetches
// the Latin and the shown language's table at once, the others when the
// browser is idle. The service worker keeps every chunk on install, so
// everything works offline. The static pages and the tests, which want every
// table at once, import prayers.la.ts and allTranslations.ts instead — the app
// must not, or the tables would be bundled back in.
export type TranslationTable = Record<StaticPrayerType, string>;
type Table = Locale | "la";

const LOADERS: Record<Table, () => Promise<TranslationTable>> = {
  la: () => import("./prayers.la").then((m) => m.PRAYERS),
  cs: () => import("./prayers.cs").then((m) => m.PRAYERS_CS),
  en: () => import("./prayers.en").then((m) => m.PRAYERS_EN),
};

const loaded: Partial<Record<Table, TranslationTable>> = {};
const pending: Partial<Record<Table, Promise<TranslationTable>>> = {};
// Tables whose last attempt failed (no signal, a build the server no longer
// has), and the hooks to tell when that changes.
const failed = new Set<Table>();
const listeners = new Set<() => void>();
const changed = () => { for (const l of listeners) l(); };

function load(table: Table): Promise<TranslationTable> {
  const done = loaded[table];
  if (done) return Promise.resolve(done);
  return (pending[table] ??= LOADERS[table]().then(
    (texts) => { loaded[table] = texts; failed.delete(table); changed(); return texts; },
    (err) => { delete pending[table]; failed.add(table); changed(); throw err; },
  ));
}

export const loadTranslation = (locale: Locale): Promise<TranslationTable> => load(locale);
export const loadLatin = (): Promise<TranslationTable> => load("la");

// The Latin and the shown language now, the others once the browser is idle.
export function preloadTranslations(first: Locale): void {
  void load("la").catch(() => {});
  void load(first).catch(() => {});
  const rest = () => {
    for (const l of Object.keys(LOADERS) as Table[]) void load(l).catch(() => {});
  };
  if (typeof requestIdleCallback === "function") requestIdleCallback(rest, { timeout: 5000 });
  else setTimeout(rest, 2000);
}

// A table, or undefined while it loads; re-renders once it arrives. A load
// that fails is tried again — at once when the app comes back to the screen
// or the signal returns, else after a growing pause — or the card would stay
// empty until a reload: an app reopened after a while (iOS keeps it, or
// restarts it on a weak signal) must still find its text.
const RETRY_MS = [1000, 3000, 10000, 30000];

function useTable(table: Table): TranslationTable | undefined {
  const [, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    listeners.add(bump);
    if (loaded[table]) return () => { listeners.delete(bump); };
    let live = true;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const attempt = () => {
      clearTimeout(timer);
      if (!live || loaded[table]) return;
      load(table).catch(() => {
        if (live) timer = setTimeout(attempt, RETRY_MS[Math.min(tries++, RETRY_MS.length - 1)]);
      });
    };
    const again = () => { if (document.visibilityState !== "hidden") attempt(); };
    window.addEventListener("online", again);
    document.addEventListener("visibilitychange", again);
    attempt();
    return () => {
      live = false;
      clearTimeout(timer);
      listeners.delete(bump);
      window.removeEventListener("online", again);
      document.removeEventListener("visibilitychange", again);
    };
  }, [table]);
  return loaded[table];
}

// The translation for `locale` (the card shows the Latin alone meanwhile).
export const useTranslation = (locale: Locale): TranslationTable | undefined => useTable(locale);
// The Latin texts (the card waits for them; the search reads only names).
export const useLatin = (): TranslationTable | undefined => useTable("la");
// The Latin's last load failed and it isn't here (read while `useLatin`
// re-renders on every change): the card says so, and keeps trying.
export const latinFailed = (): boolean => failed.has("la") && !loaded.la;
