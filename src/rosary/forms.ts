import { loadFlag, saveFlag } from "./prefs";

// The prayers whose optional prayers make another form of them: the Chaplet of
// Divine Mercy (the prescribed prayers, or with the optional ones — 63 or 69
// steps) and St. Bridget's prayers (the seven Paters and Aves alone, or with
// the opening and the seven meditations — 14 or 22). Each form is its own key,
// so a kept place always belongs to the sequence it was counted in. The
// switch on the prayer's first step (OptionSwitch) picks the form and is
// remembered: a UI preference under its own key, not versioned, kept across
// resets, off by default.
//
// The rosary's optional opening prayers are another matter: they keep the
// rosary's keys and lengthen its sequence instead (SequenceOptions in
// sequence.ts, `ruzenec_rosary_full` in prefs.ts).
//
// `brigit`, the full form, is the one the menu, favourites, plans and the
// static page know; the chaplet is listed by neither key, but on the start
// screen's own tile.
export const FORMS = {
  chaplet: { short: "misericordia", full: "misericordia-plena", storageKey: "ruzenec_chaplet_full" },
  brigit: { short: "brigit-brevis", full: "brigit", storageKey: "ruzenec_brigit_full" },
} as const;

export type FormName = keyof typeof FORMS;
export type FormKey<N extends FormName = FormName> = (typeof FORMS)[N]["short"] | (typeof FORMS)[N]["full"];

const NAMES = Object.keys(FORMS) as FormName[];

// Which prayer a key is a form of, if any.
export const formOf = (key: string): FormName | null =>
  NAMES.find((n) => key === FORMS[n].short || key === FORMS[n].full) ?? null;

export const isFormOf = <N extends FormName>(name: N, key: string): key is FormKey<N> =>
  key === FORMS[name].short || key === FORMS[name].full;

export const isFullForm = (key: string): boolean => NAMES.some((n) => key === FORMS[n].full);

export const formKey = <N extends FormName>(name: N, full: boolean): FormKey<N> =>
  (full ? FORMS[name].full : FORMS[name].short) as FormKey<N>;

export const loadFormFull = (name: FormName): boolean => loadFlag(FORMS[name].storageKey, false);
export const saveFormFull = (name: FormName, full: boolean): void => saveFlag(FORMS[name].storageKey, full);

// The form a tap on the prayer opens. A kept place in either form wins over
// the switch, so flipping it never strands a half-prayed one: of two kept
// places, the later in `kept` (the progress map's order: most recent last).
// Otherwise the switch decides.
export function formToOpen<N extends FormName>(name: N, full: boolean, kept: readonly string[]): FormKey<N> {
  const last = kept.filter((k): k is FormKey<N> => isFormOf(name, k)).at(-1);
  return last ?? formKey(name, full);
}
