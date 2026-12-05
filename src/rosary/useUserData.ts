import { useCallback, useState } from "react";
import { loadPlans, savePlans, type Plan } from "./plans";
import { loadFavorites, saveFavorites, toggleFavorite } from "./favorites";
import { loadIntentions, saveIntentions, withIntention, type Intentions } from "./intentions";
import type { MenuKey } from "./menu";

// The user's own data, each under its own key and never touched by a reset:
// the prayer plans (plans.ts), the starred prayers (favorites.ts) and each
// prayer's private intention (intentions.ts). Every setter stores what it
// sets. What else changes with a plan (its kept place) is Rosary's to tie up.
export function useUserData() {
  // The navigation helpers take the live plan list rather than reading
  // storage themselves.
  const [plans, setPlansState] = useState<Plan[]>(loadPlans);
  const storePlans = useCallback((next: Plan[]) => { savePlans(next); setPlansState(next); }, []);

  const [favorites, setFavorites] = useState<MenuKey[]>(loadFavorites);
  const toggleFavoriteKey = useCallback((key: MenuKey) => {
    setFavorites((prev) => {
      const next = toggleFavorite(prev, key);
      saveFavorites(next);
      return next;
    });
  }, []);

  const [intentions, setIntentions] = useState<Intentions>(loadIntentions);
  const updateIntentions = useCallback((change: (prev: Intentions) => Intentions) => {
    setIntentions((prev) => {
      const next = change(prev);
      if (next !== prev) saveIntentions(next);
      return next;
    });
  }, []);
  const setIntention = useCallback((key: string, text: string) => {
    updateIntentions((prev) => withIntention(prev, key, text));
  }, [updateIntentions]);
  // A prayer opened in its other form (the optional prayers' switch) takes
  // its intention along.
  const moveIntention = useCallback((from: string, to: string) => {
    updateIntentions((prev) => {
      const text = prev[from];
      return text ? withIntention(withIntention(prev, from, ""), to, text) : prev;
    });
  }, [updateIntentions]);
  // Intentions of prayers that are gone (a deleted plan's).
  const dropIntentions = useCallback((drop: (key: string) => boolean) => {
    updateIntentions((prev) => {
      const gone = Object.keys(prev).filter(drop);
      if (gone.length === 0) return prev;
      const kept = { ...prev };
      for (const k of gone) delete kept[k];
      return kept;
    });
  }, [updateIntentions]);

  return {
    plans, storePlans,
    favorites, toggleFavoriteKey,
    intentions, setIntention, moveIntention, dropIntentions,
  };
}
