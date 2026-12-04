import { useCallback, useEffect, useMemo, useState } from "react";
import { ROSARY_OPENING_EXTRA, type SequenceItem, type SequenceOptions } from "./sequence";
import { loadSavedState, saveState } from "./storage";
import { buildSequence, getPrayerSetMeta, hasRosaryOpening, isPersistableKey, resolveSession, resumeStep, type PrayerSetKey } from "./navigation";
import { formKey, formOf, formToOpen, isFullForm, loadFormFull, saveFormFull } from "./forms";
import { loadRosaryFull, saveRosaryFull } from "./prefs";
import type { OptionalForm } from "./notes";
import type { Plan } from "./plans";
import type { ResumeInfo } from "./ResumeLine";

export type Progress = Record<string, number>;

// The map without one key (the same map if it hasn't the key).
function without(map: Progress, key: string): Progress {
  if (!Object.hasOwn(map, key)) return map;
  const next = { ...map };
  delete next[key];
  return next;
}

// Initial state: the rosary's optional opening prayers change its length, so
// the saved session is checked against sequences built with the same choice.
function initialSession(plans: Plan[]) {
  const rosaryFull = loadRosaryFull();
  return { rosaryFull, ...resolveSession(loadSavedState(), plans, { rosaryFull }) };
}

// The prayer session: which set is open, on which step, and the place kept in
// every unfinished multi-step set (`progress`, so leaving one set to pray
// another never loses a place) — loaded from and saved to `ruzenec_state`.
// Pure state: what goes with it on screen (hints, analytics, the vibration,
// scrolling) is Rosary's.
export function useSession(plans: Plan[]) {
  const [init] = useState(() => initialSession(plans));
  const [rosaryFull, setRosaryFull] = useState(init.rosaryFull);
  const opts: SequenceOptions = useMemo(() => ({ rosaryFull }), [rosaryFull]);
  const [selectedSet, setSelectedSet] = useState<PrayerSetKey | null>(init.active?.key ?? null);
  const [currentStep, setCurrentStep] = useState<number>(init.active?.step ?? 0);
  const [sequence, setSequence] = useState<SequenceItem[]>(init.active?.sequence ?? []);
  const [progress, setProgress] = useState<Progress>(init.progress);

  // Record the open set's step in the progress map. Only multi-step sets are
  // tracked; single-prayer sets have nothing to resume. Step 0 is "not
  // started", so it is removed rather than stored. The set just prayed moves
  // to the END of the map (delete, then re-add): object keys keep insertion
  // order, through JSON too, so the last key is the most recently prayed set —
  // the one the start screen's "continue" tile offers.
  useEffect(() => {
    if (!selectedSet || !isPersistableKey(selectedSet, plans)) return;
    setProgress((prev) => {
      if (currentStep > 0 ? prev[selectedSet] === currentStep : !Object.hasOwn(prev, selectedSet)) return prev;
      const next = { ...prev };
      delete next[selectedSet];
      if (currentStep > 0) next[selectedSet] = currentStep;
      return next;
    });
  }, [selectedSet, currentStep, plans]);

  // Persist on every change: the progress map, plus the open set so a reload
  // reopens it (a single-prayer set reloads to the menu instead).
  useEffect(() => {
    saveState(selectedSet && isPersistableKey(selectedSet, plans) ? selectedSet : null, progress);
  }, [selectedSet, progress, plans]);

  // What the start screen shows under each unfinished set: "Continue · 23/74".
  // Entries a plan edit or deletion has made unresumable are left out.
  const resume = useMemo(() => {
    const out: ResumeInfo = {};
    for (const [k, step] of Object.entries(progress)) {
      if (resumeStep(k, step, plans, opts) !== null) out[k] = { step: step + 1, total: buildSequence(k as PrayerSetKey, plans, opts).length };
    }
    return out;
  }, [progress, plans, opts]);

  // The menu lists St. Bridget's prayers once, as `brigit`: under it, the
  // place kept in the form a tap would open.
  const menuResume = useMemo(() => {
    const form = formToOpen("brigit", loadFormFull("brigit"), Object.keys(resume));
    const out = { ...resume };
    delete out.brigit;
    if (resume[form]) out.brigit = resume[form];
    return out;
  }, [resume]);

  // The most recently prayed unfinished set, for the start screen's tile.
  const continueWith = useMemo(() => {
    const key = Object.keys(resume).at(-1) as PrayerSetKey | undefined;
    if (!key) return null;
    const meta = getPrayerSetMeta(key, plans);
    return { key, name: meta.name, color: meta.color, ...resume[key]! };
  }, [resume, plans]);

  // Opening a set resumes it where it was left, if it was left unfinished.
  // St. Bridget's prayers open in the form their switch picks, or the one
  // with a kept place (forms.ts); a key naming a form outright (the continue
  // tile's) opens that form. `at`: open on that step instead of the kept
  // place (a hit of the search in the prayers' text, which names the step it
  // is on — in St. Bridget's full form, the one the search reads). Returns the
  // key opened.
  const open = useCallback((requested: PrayerSetKey, at?: number): PrayerSetKey => {
    const key: PrayerSetKey = requested === "brigit" && at === undefined
      ? formToOpen("brigit", loadFormFull("brigit"), Object.keys(progress))
      : requested;
    setSelectedSet(key);
    setSequence(buildSequence(key, plans, opts));
    setCurrentStep(at ?? resumeStep(key, progress[key] ?? 0, plans, opts) ?? 0);
    return key;
  }, [plans, progress, opts]);

  // Back to the menu. The set's progress stays in the map, so opening it
  // again resumes where it was left.
  const close = useCallback(() => {
    setSelectedSet(null);
    setCurrentStep(0);
    setSequence([]);
  }, []);

  // Forget the places kept in the sets `drop` picks (a finished set, the
  // start screen's ×, an edited or deleted plan).
  const forget = useCallback((drop: (key: string) => boolean) => {
    setProgress((prev) => {
      const gone = Object.keys(prev).filter(drop);
      return gone.reduce(without, prev);
    });
  }, []);

  // Finishing a set forgets its place; the next time it starts from the top.
  const finish = useCallback(() => {
    if (selectedSet) forget((k) => k === selectedSet);
    close();
  }, [selectedSet, forget, close]);

  // The optional-prayers switch, on the first step of the rosary, the chaplet
  // and St. Bridget's prayers: which prayer's it is, and whether it is on.
  const form: OptionalForm | null = selectedSet && currentStep === 0
    ? formOf(selectedSet) ?? (hasRosaryOpening(selectedSet) ? "rosary" : null)
    : null;
  const optionalForm = form && selectedSet
    ? { form, full: form === "rosary" ? rosaryFull : isFullForm(selectedSet) }
    : null;

  // Flipping the switch. The chaplet and St. Bridget's open their other form
  // from its start (returns the keys, so the caller can carry the intention
  // over). The rosary keeps its keys: its opening grows or shrinks, so every
  // place kept in a rosary moves with it (one inside the optional prayers,
  // when they go, falls back to the start).
  const switchForm = useCallback((full: boolean): { from: PrayerSetKey; to: PrayerSetKey } | null => {
    if (!selectedSet) return null;
    const name = formOf(selectedSet);
    if (name) {
      saveFormFull(name, full);
      const to = formKey(name, full);
      setSelectedSet(to);
      setSequence(buildSequence(to, plans));
      setCurrentStep(0);
      return { from: selectedSet, to };
    }
    if (!hasRosaryOpening(selectedSet)) return null;
    saveRosaryFull(full);
    setRosaryFull(full);
    setSequence(buildSequence(selectedSet, plans, { rosaryFull: full }));
    setProgress((prev) => {
      const next: Progress = {};
      for (const [k, step] of Object.entries(prev)) {
        if (!hasRosaryOpening(k)) next[k] = step;
        else if (full) next[k] = step + ROSARY_OPENING_EXTRA;
        else if (step > ROSARY_OPENING_EXTRA) next[k] = step - ROSARY_OPENING_EXTRA;
      }
      return next;
    });
    return null;
  }, [selectedSet, plans]);

  return {
    selectedSet, currentStep, setCurrentStep, sequence, progress, opts,
    resume, menuResume, continueWith,
    open, close, finish, forget,
    optionalForm, switchForm,
  };
}
