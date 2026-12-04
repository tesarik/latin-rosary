import { useCallback, useEffect, useState } from "react";
import { STRINGS, detectLocale, loadSavedLocale, saveLocale, loadSavedPrayerLanguage, savePrayerLanguage, loadSavedInterlinear, saveInterlinear, type Locale, type PrayerLanguage } from "./i18n";
import { DEFAULT_FONT_SCALE, clampFontScale, loadSavedFontScale, saveFontScale } from "./fontSize";
import { applyTheme, loadSavedTheme, resolveTheme, saveTheme, systemTheme, type Theme } from "./theme";
import { applyLook, loadSavedLook, saveLook, type Look } from "./look";
import { applyUiScale, loadUiScale, saveUiScale, type UiScale } from "./uiScale";
import { loadDim, loadMeditation, loadVibrate, saveDim, saveMeditation, saveVibrate } from "./prefs";
import type { PrayerSettings } from "./SettingsMenu";

// A preference kept under its own key: its state, and a setter that stores
// what it sets. `save` must be a module-level function (a stable reference).
function usePref<T>(load: () => T, save: (value: T) => void): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(load);
  const set = useCallback((next: T) => { setValue(next); save(next); }, [save]);
  return [value, set];
}

const loadLocale = (): Locale => loadSavedLocale() ?? detectLocale();
const loadShowTranslation = (): boolean => loadSavedPrayerLanguage() === "translation";
const saveShowTranslation = (on: boolean): void => savePrayerLanguage(on ? "translation" : "latin");
const loadFontScale = (): number => loadSavedFontScale() ?? DEFAULT_FONT_SCALE;

// Every lasting preference of the app — language, the prayer's language, the
// text sizes, theme and look, and the prayer screen's switches — with setters
// that store them, and the effects that put them on the page (`data-theme`,
// `data-look`, `<html lang>`, the title). The session's own choices (the
// optional prayers' switches) are useSession's.
export function usePrefs() {
  const [locale, setLocale] = usePref(loadLocale, saveLocale);
  // The header's La | Cz switch picks the side; on the Latin side the ⋯
  // settings may put the translation under the Latin ("both").
  const [showTranslation, setShowTranslation] = usePref(loadShowTranslation, saveShowTranslation);
  const [interlinear, setInterlinear] = usePref(loadSavedInterlinear, saveInterlinear);
  const prayerLanguage: PrayerLanguage = showTranslation ? "translation" : interlinear ? "both" : "latin";
  const [fontScale, storeFontScale] = usePref(loadFontScale, saveFontScale);
  const setFontScale = useCallback((next: number) => storeFontScale(clampFontScale(next)), [storeFontScale]);
  // The prayer screen's quieter settings (prefs.ts), in the header's ⋯ menu.
  const [vibrate, setVibrate] = usePref(loadVibrate, saveVibrate);
  const [dim, setDim] = usePref(loadDim, saveDim);
  const [meditation, setMeditation] = usePref(loadMeditation, saveMeditation);

  const [theme, setThemeState] = useState<Theme>(resolveTheme);
  const [look, setLookState] = useState<Look>(loadSavedLook);
  // The app's own text size (uiScale.ts), on the start screen's Settings tab.
  const [uiScale, setUiScaleState] = useState<UiScale>(loadUiScale);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      saveTheme(next);
      applyTheme(next);
      return next;
    });
  }, []);

  // The look and the text size are applied before the state changes, not in
  // an effect: `ink`, `headerStyles` and `ui()` read them while the next
  // render runs.
  const setUiScale = useCallback((next: UiScale) => {
    saveUiScale(next);
    applyUiScale(next);
    setUiScaleState(next);
  }, []);

  const setLook = useCallback((next: Look) => {
    saveLook(next);
    applyLook(next, theme);
    setLookState(next);
  }, [theme]);

  // Reflect the active theme on <html> (and the browser bar's colour, which
  // depends on the look too), and follow OS changes until the user has made
  // an explicit choice.
  useEffect(() => {
    applyTheme(theme);
    applyLook(look, theme);
  }, [theme, look]);

  useEffect(() => {
    if (typeof matchMedia === "undefined") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => { if (!loadSavedTheme()) setThemeState(systemTheme()); };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Reflect locale in the document so screen readers + browser UI pick it up.
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = STRINGS[locale].appTitle;
  }, [locale]);

  // The prayer screen's preferences: in the prayer header's ⋯ and on the
  // start screen's Nastavení tab.
  const settings: PrayerSettings = {
    theme, onToggleTheme: toggleTheme,
    fontScale, onFontScale: setFontScale,
    vibrate, onVibrate: setVibrate,
    dim, onDim: setDim,
    meditation, onMeditation: setMeditation,
    interlinear, onInterlinear: setInterlinear,
    look, onLook: setLook,
  };

  return {
    locale, setLocale,
    showTranslation, setShowTranslation,
    prayerLanguage,
    fontScale,
    theme, toggleTheme,
    look,
    uiScale, setUiScale,
    vibrate, dim, meditation,
    settings,
  };
}
