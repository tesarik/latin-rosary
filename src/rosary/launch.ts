import { useEffect, useRef } from "react";
import { isBuiltInKey, isPersistableKey, type PrayerSetKey } from "./navigation";
import { formToOpen } from "./forms";
import { mysteriesOfDay } from "./liturgy";
import { readSharedPlanFromHash, type Plan } from "./plans";

// The set a `#pray=<name>` link opens, or null. The static prayer pages name a
// built-in set's key; a calendar reminder (reminder.ts) may also name
// `rosarium` — today's mysteries, whatever the day — or `corona`, the chaplet
// in the form the start screen would open (`chapletFull`, the switch); the
// home-screen icon's shortcut also `continue`, the last unfinished prayer
// (the last key of `progress`, the start screen's tile). A plan key, or an
// unknown or prototype name, opens nothing.
export function prayLinkKey(
  name: string,
  { progress, plans, chapletFull, today }: { progress: Record<string, number>; plans: Plan[]; chapletFull: boolean; today: Date },
): PrayerSetKey | null {
  if (name === "rosarium") return mysteriesOfDay(today);
  if (name === "corona") return formToOpen("chaplet", chapletFull, Object.keys(progress));
  if (name === "continue") {
    const last = Object.keys(progress).at(-1);
    return last && isPersistableKey(last, plans) ? last : null;
  }
  return isBuiltInKey(name) ? name : null;
}

// The links that open the app on something, read once on mount: a shared plan
// (`#plan=…`, plans.ts) or a prayer (`#pray=<name>`). The fragment is cleared
// first, so a reload, the back button or a declined import never acts on it
// again.
export function useLaunchFragment(handlers: {
  onSharedPlan: (draft: Omit<Plan, "id">) => void;
  onPray: (name: string) => void;
}): void {
  // Only the handlers of the first render are used: this runs once.
  const first = useRef(handlers);
  useEffect(() => {
    const hash = window.location.hash;
    const draft = readSharedPlanFromHash(hash);
    const pray = /^#pray=([\w-]+)$/.exec(hash)?.[1];
    if (!draft && !pray) return;
    history.replaceState(null, "", window.location.pathname + window.location.search);
    if (draft) first.current.onSharedPlan(draft);
    else if (pray) first.current.onPray(pray);
  }, []);
}
