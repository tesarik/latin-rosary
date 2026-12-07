import { useEffect, useState, type ComponentType } from "react";

// Parts of the app the start screen doesn't need at once — the Settings tab,
// the plans, Help and About — in chunks of their own, so the first visit
// downloads less. They are fetched when the browser is idle (preloadDeferred,
// from main.tsx), which also puts them in the service worker's cache for
// offline use: the worker keeps what is fetched, it doesn't precache. Opened
// before they arrive, they render nothing until they do (a moment, at most).
// Not React.lazy: that suspends on every first render, even of a chunk
// already loaded, while these render at once once loaded.
function deferred<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  let Loaded: ComponentType<P> | null = null;
  let pending: Promise<void> | null = null;
  // A failed fetch (offline before it was cached) is tried again next time.
  const preload = (): Promise<void> => (pending ??= load().then(
    (m) => { Loaded = m.default; },
    (e: unknown) => { pending = null; throw e; },
  ));

  function Deferred(props: P) {
    const [, setTick] = useState(0);
    useEffect(() => {
      if (Loaded) return;
      let live = true;
      preload().then(() => { if (live) setTick((n) => n + 1); }, () => {});
      return () => { live = false; };
    }, []);
    return Loaded ? <Loaded {...props} /> : null;
  }
  return [Deferred, preload] as const;
}

const [SettingsTab, preloadSettings] = deferred(() => import("./SettingsTab"));
const [PlansScreen, preloadPlans] = deferred(() => import("./PlansScreen"));
const [HelpDialog, preloadHelp] = deferred(() => import("./HelpDialog"));
const [AboutDialog, preloadAbout] = deferred(() => import("./AboutDialog"));
export { SettingsTab, PlansScreen, HelpDialog, AboutDialog };

// Load every deferred part now (tests) or when the browser is idle (the app).
export function preloadDeferred(when: "now" | "idle" = "idle"): Promise<unknown> {
  const all = () => Promise.all([preloadSettings(), preloadPlans(), preloadHelp(), preloadAbout()].map((p) => p.catch(() => {})));
  if (when === "now") return all();
  if (typeof requestIdleCallback === "function") requestIdleCallback(() => { void all(); }, { timeout: 5000 });
  else setTimeout(() => { void all(); }, 2000);
  return Promise.resolve();
}
