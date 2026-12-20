# latin-rosary

A single-page web app (PWA) for praying the Latin rosary and other Latin prayers: the *Orationes utilissimæ*, litanies, chaplets and devotions, and user-defined plans. UI chrome is Czech or English (`cs`/`en`); every prayer is in ecclesiastical Latin, with a Czech or English translation one tap away. Production: https://rosarium.lat/.

Where each prayer text comes from, and which texts are our own: `docs/sources.md`. Most modules open with a comment explaining themselves; read it before changing one.

## Stack

- React 19 + Vite 8 (Rolldown; Node 22+), TypeScript strict (`tsconfig.app.json` for the app, `tsconfig.node.json` for `vite.config.ts`, which has the `DOM` lib because it imports app modules to build the static pages).
- **No CSS framework, no router, no state library — on purpose.** Styling is inline `style={{…}}`; the only stylesheet, `src/index.css`, holds the reset and the theme/look tokens (CSS custom properties).
- Vitest: pure logic in `*.test.ts` (node), screens in `src/Rosary.test.tsx` (React Testing Library, jsdom, driven as a user would, in English), axe-core over every screen in `src/a11y.test.tsx` (no colour contrast in jsdom).
- PWA: `public/sw.js` is network-first for navigations but gives up after `NAV_TIMEOUT_MS` (3 s) and shows the kept page (dropping the late answer, so the kept `index.html` always matches the kept assets), cache-first for assets (lookups `ignoreVary`). On install it fetches the whole app (`PRECACHE`, listed by the `swVersion()` plugin: page, scripts, styles, the font's Latin faces, the start screen's pictures), so it works offline from the first visit; the page is kept only if it names this build's scripts. Navigations are never served from cache alone. The cache is `ruzenec-<version>-<timestamp>` (the `swVersion()` plugin rewrites `__SW_VERSION__`); `activate` drops only other `ruzenec-*` buckets. The app registers `sw.js?v=<version>` with `updateViaCache: "none"`, because the CDN keeps `sw.js` three days. The SW never `skipWaiting()`s on its own: `useServiceWorkerUpdate` shows `UpdateToast`, which posts `SKIP_WAITING`, and a one-time `controllerchange` reload swaps the assets.
- Static site; sub-path from `BASE_PATH`, absolute URLs from `SITE_URL` (both in the gitignored `.env`). Everything (manifest, icons, SW scope) flows from `import.meta.env.BASE_URL`.

## File map

Entry and orchestration:
- `src/main.tsx` — mounts `<Rosary />` in `ErrorBoundary`; imports and preloads the EB Garamond faces; `preloadTranslations`, `preloadDeferred`; `initAnalytics`.
- `src/rosary/deferred.tsx` — the Settings tab, the plans screen, Help and About in chunks of their own, fetched when idle (so they are in memory before they are opened). Screen tests `preloadDeferred("now")` first.
- `src/Rosary.tsx` — the app: start screen, plans screen or prayer screen. Ties the hooks together with what the screen does around them: hints, welcome card, analytics, vibration, swipes, keyboard, wake lock, the label chip.
- `src/rosary/usePrefs.ts` — every lasting preference with storing setters and the effects that apply them (`data-theme`, `data-look`, `<html lang>`, title); builds the `PrayerSettings` object.
- `src/rosary/useUserData.ts` — plans, favourites, intentions (user data).
- `src/rosary/useSession.ts` — the prayer session: open set, step, sequence, the `progress` map of kept places, the optional-prayers switch; loads/saves `ruzenec_state`.
- `src/rosary/launch.ts` — `#plan=…` and `#pray=<name>` links read once on mount (`useLaunchFragment`); `prayLinkKey` resolves `rosarium`, `corona`, `continue` and built-in keys.

Prayer data and logic (pure, no React):
- `prayers.ts` — `PRAYER_TYPES`, `MYSTERIES`, `getHailMary`/`getHailMaryTr`, types `Localized`, `MysteryKey`, `PrayerType`, `StaticPrayerType`.
- `prayers.la.ts` — the Latin texts (`PRAYERS`). Banners mark texts that are ours.
- `prayers.cs.ts` / `prayers.en.ts` — the translations, 1:1 with `PRAYERS` (a missing one won't compile).
- `translations.ts` — loads the Latin and each translation table as chunks of their own, so the start screen doesn't wait for them (`useLatin`, `useTranslation`, `preloadTranslations` — the Latin and the shown language at startup, the rest when idle). Until the Latin arrives the card shows an empty busy box; a failed load is retried (on return to the screen, when back online, after a pause) and the card says so, with a reload. `allTranslations.ts` has the translations all at once, for the static pages and tests only.
- `sequence.ts` — `SequenceItem`, `SequenceOptions`, `sliceLines`, and every builder (rosary, full rosary, chaplet, linear devotions, Litany of the Saints).
- `sets.ts` — the registries: `FULL_ROSARY`, `CHAPLETS`, `BRIGIT_SHORT`, `OTHER_PRAYER_SETS`, `ORDINARY_PRAYERS`, `LITANIES` (with the `litany()` line-range helper), and their key types.
- `navigation.ts` — `PrayerSetKey`/`PrayerSetKind`, key guards, `getPrayerSetMeta`, `buildSequence`, `isPersistableKey`, `resolveSession`, `resumeStep`, `canGoToStep`.
- `forms.ts` — prayers whose optional prayers make another form under another key (the chaplet: `misericordia` / `misericordia-plena`; St. Bridget: `brigit-brevis` / `brigit`): `formToOpen`, `formKey`, `formOf`, the switch's preference.
- `menu.ts` — the start screen's groups (`MENU_GROUPS`), `searchMenu`, `inSeason`, `menuEntry`, `isMenuKey`. Only the listing lives here.
- `liturgy.ts` — Easter, Advent, seasons, `mysteriesOfDay`, `marianAntiphon`, `occasionsOf`.
- `litany.ts` — `parseLitany` (runs of one response under a sticky ℟ band); `litanyLines` maps blocks back to lines, so a translation pairs with the Latin line by line however each parses. `breaks.ts` — `{/}` break points pairing Latin and translation phrase by phrase.
- `textSearch.ts` — search in the prayers' own words. `meditations.ts` — fruit and verse per decade. `notes.ts` — where a less familiar prayer comes from; `OPTIONAL_NOTES`.
- `plans.ts` — user plans: types, storage, `sanitizePlan`, `buildPlanSequence`, own prayers, share-link codec. `favorites.ts`, `intentions.ts`, `backup.ts` (export/import of everything), `reminder.ts` (.ics / Google Calendar link).
- `kv.ts` — the only access to `localStorage` (`readKey`/`writeKey`, `readJson`/`writeJson`, `readFlag`/`writeFlag`), best effort: never throws. `storage.ts` — `ruzenec_state`, `STATE_VERSION`, migrations. `prefs.ts` — small on/off preferences and the hints (`hintToShow`). `i18n.ts` — `STRINGS`, locales, `detectLocale`, the language preferences. `theme.ts`, `look.ts`, `fontSize.ts`, `uiScale.ts`, `fonts.ts` — see Theming and Typography.
- `strand.ts` — rows of the bead strand. `roman.ts` — `roman(n)`. `analytics.ts` — GoatCounter, production only, never under DNT. `staticPages.ts` — the crawlable prayer pages and sitemap (built by a plugin in `vite.config.ts`).

Components (`src/rosary/`):
- Start screen: `MysteryMenu` (the shell: tab bar, scroll memory per tab, footer, dialogs) with `RosaryTab`, `PrayersTab`, `MineTab`, `SettingsTab`; shared pieces in `MenuParts` (collapsible groups, rows, set buttons, badges, symbols), `menuStyles.ts` and `MenuChrome` (theme toggle, language picker, tab bar).
- Prayer screen: `PrayerHeader`, `PrayerNav` (hint + Previous/Next/Finish), `PrayerCard` (the text; litany layout, interlinear translation), `RosaryBeads` (SVG ring), `PrayerSections` (bead strand), `SettingsMenu` (the ⋯), `LanguageToggle`, `OptionSwitch`, `IntentionLine`.
- Plans: `PlansScreen` (the list) with `PlanEditor`, `PrayerPicker`, `CustomPrayerForm`, `PlanIcon`, `planStyles.ts`.
- Elsewhere: `ConfirmDialog` (`askConfirm`), `AboutDialog`, `HelpDialog`, `BackupCard`, `ReminderCard`, `LookPicker`, `UpdateToast`, `ErrorBoundary`, `MissalArt`/`missalArt.ts`, small glyphs (`StarIcon`, `ThemeIcon`, `Flag`, `ResumeLine`).

Outside `src/`: `public/sw.js`, `public/manifest.webmanifest` (four shortcuts, Latin names), `public/.htaccess` (http/www → https://rosarium.lat/), `index.html` (pre-paint script for theme, look and `--ui-k`), `vite.config.ts`, `art/` + `scripts/*.py` (pictures, see Pictures), `docs/research/`.

## Domain model

- A prayer set has a `kind`: `rosary` (bead ring + progress bar: the three mystery sets, the full rosary `psalterium`, both chaplet forms), `linear` (bead strand: devotions, every litany, plans), or `single` (one prayer).
- Key spaces: `MYSTERIES` and the registries in `sets.ts`, plus `plan:<id>` for user plans. Registry membership is always an **own-property** check (`hasOwnProperty`), never `in`, so a corrupt key like `"toString"` resolves to nothing.
- User plans aren't a registry: `navigation.ts` functions take the live `Plan[]`; user choices that change a sequence's length take `SequenceOptions`. Never read storage or globals inside them.
- The rosary: opening (Sign of the Cross, Credo, Pater, three Aves with *fidem/spem/caritátem*, Glória), five decades of Pater + 10 Ave + Glória + Fatima, closing (Salve Regína, Sign of the Cross) = 74 steps. `rosaryFull` adds two optional opening prayers (76; `ROSARY_OPENING_EXTRA`) without changing keys: switching it moves every kept rosary place.
- **Beads are found by `beadId`, never by index.** Tail: `tail-creed`, `tail-of`, `tail-hm-0..2`; ring: `ring-of-${d}`, `ring-hm-${d}-${h}`. Sign of the Cross, Glória, Fatima and Salve have no bead. The chaplet reuses these ids (two tail beads unused, drawn faint); the full rosary uses a ring of fifteen and items carry `part` (their mystery set) with `decade` counted within it. Only Pater beads are tappable (jump).
- Linear sets: items with a `section` are large tappable beads; unsectioned sub-steps are small and inert. That is why plans may not contain the rosary (would lose its ring) or St. Bridget's / St. Joseph's prayers (their sub-steps would each become a bead).
- One-text litanies are cut by line range (`lines`), applied to the Latin and every translation alike, so translations must keep the Latin's line structure.

## Persistence

- `ruzenec_state` = `{ version, active, progress }`: `progress` maps every unfinished multi-step set to its step (step 0 is never stored); the last key is the most recent (a set moves to the end when its step changes). `resolveSession` validates every key and step on load.
- A place is kept on ← and forgotten on Finish, on the start screen's ×, on ↺ (after a confirm) and when its plan is edited or deleted. Only persistable sets keep one (`isPersistableKey`); single prayers never do.
- **`STATE_VERSION` (currently 6): bump on any structural change to a sequence or this schema**, and decide what still lines up (versions 4 and 5 are migrated; don't just extend the migration).
- User data lives under its own keys, outside `ruzenec_state`, and survives resets and version bumps: `ruzenec_plans` (own `PLANS_VERSION`; `sanitizePlan` re-validates on load), `ruzenec_favorites`, `ruzenec_intentions`.
- Everything goes through `kv.ts`; no module touches `localStorage` itself. Preferences each have their own `ruzenec_*` key, unversioned. **A new `ruzenec_*` key must be added to `BACKUP_PREF_KEYS` or `BACKUP_DATA_KEYS` in `backup.ts`** (`backup.test.ts` scans the source).
- Plan limits are enforced in both `sanitizePlan` and the editor, or a plan the editor allowed would vanish on the next load.

## Interactions worth knowing

- Tap the card / Space / Enter / → = next; ← / swipe right = previous. The key handler ignores inputs, a focused switch (Space/Enter), an open `[role="alertdialog"]` and focus inside a `[role="dialog"]`.
- **Dialogs are in-app** (`askConfirm`), never `window.confirm`/`alert`/`prompt`.
- Vibration: 25 ms per step, a double pulse at a decade's Glória (the chaplet's tenth *Pro dolorósa*).
- The optional-prayers switch is shown on the first step only (rosary, chaplet, St. Bridget); for the chaplet and St. Bridget it opens the other form's key, taking the intention along; a kept place in either form wins over the switch.
- `#pray=<key>` and `#plan=…` are cleared from the URL before acting. A shared plan is imported only after a confirm, with a fresh id. Own prayers are always rendered as plain text.
- One-time hints (step → jump → keep) and the welcome card are in `prefs.ts`. A new control or screen gets a line in `HelpDialog`'s `HELP` and, if testable, a case in `Rosary.test.tsx`.

## Theming

- Three looks (`look.ts`: `base` Základ — default, `paper` Papír, `missal` Misál), each light and dark (`theme.ts`). `data-look` / `data-theme` on `<html>` switch the palette and the look tokens in `index.css`, set before first paint by `index.html`'s script.
- **Never hardcode a neutral colour:** add a token, in all three looks, light and dark. Inline styles read tokens as `var(--…)` or through `fonts.ts` helpers (`nameFont`, `CAPTION`, `RUBRIC_CAPS`, `headingSize`, `CARD`).
- **A set's colour always goes through `ink(color)`** (the Misál makes everything rubric red); `iconBg(color)`, `headerStyles(...)`; an accent as text always through `accentText(accent, theme)` (darkens the light accents on the light page, lightens all on the dark), and text or symbols on an accent fill in `onAccent(accent)` (white, or near-black on the yellow and golds), never a fixed white. Every text passes WCAG AA (4.5:1): `theme.test.ts` checks each registry colour; check a new screen or colour in a real browser with axe (jsdom can't measure contrast). `ink` reads a module-level current look, so the look is applied before state is set.
- `var(--…)` does not resolve in SVG presentation attributes: set `fill`/`stroke` via `style`.
- `{r}…{/r}` in a prayer text = a red rubric, upright.
- The Misál's woodcuts load lazily and only in that look.

## Typography

- EB Garamond is bundled (`@fontsource/eb-garamond`, faces 400, 400 italic, 500, 600); use the full CSS files (with `unicode-range`), not the per-subset ones. `main.tsx` preloads "ǽ" per face so the Latin Extended subset is cached for offline use — keep it in step with the imported faces.
- **Never tag prayer text `lang="la"`**: EB Garamond's Latin `locl` turns u into v and Safari ignores attempts to switch it off. Only translations get a `lang` (the UI locale). The Arial decade chip may carry `lang="la"`; the Misál's Garamond heading may not.
- Latin names and translations are Garamond in Papír and Misál (translations italic), Arial in Základ. Controls are Arial. Every fixed UI font size goes through `ui(px)` (scaled by `--ui-k`), never the prayer body's `fontSizeClamp` nor the bead ring.

## Pictures

- Every picture in `public/` is referenced with its fingerprint `?v=` (`iconFingerprint` in `vite.config.ts`); add a new location to it if needed.
- The app icon, the in-app heart and the link preview share `art/icon-source.png`: re-run `scripts/cut-heart.py`, then `scripts/render-icons.py`, and re-render `og-image.png` with Inkscape from inside `public/`. Tile paintings: `scripts/render-menu-icons.py`; woodcuts: `scripts/render-missal-art.py`. When a picture changes, keep `t.aboutArt` true.

## Scripts and tests

- `npm run dev`, `npm run typecheck`, `npm run lint` (flat ESLint; empty `catch {}` allowed), `npm test`, `npm run build` (`tsc -b` then `vite build`), `npm run preview`. CI runs typecheck → lint → test → build on pushes to `main` and PRs; nothing deploys automatically.
- Tests that guard data invariants, so run them after touching prayer data or session logic: `prayers.test.ts` (every key in every table, non-empty texts, step counts and bead ids of every set, equal line counts across languages where lines are cut, break points cut alike, one spelling per lower-case Latin word), `menu.test.ts` (every registry key listed exactly once; sections sorted by Latin name except the Mass's), `backup.test.ts` (every `ruzenec_*` key covered), `staticPages.test.ts`, `navigation.test.ts`, `storage.test.ts`.

## Deploying and releasing

- Deploy by hand: `npm run build` with `BASE_PATH=/` and `SITE_URL=https://rosarium.lat` (from `.env`), upload `dist/` to the domain root. After adding or renaming prayer pages, resubmit the sitemap in Google Search Console. The old address (jaroslavtesarik.cz/latin-rosary/) only redirects.
- Release `X.Y.Z`: on the PR branch a `chore: release X.Y.Z` commit — `npm version X.Y.Z --no-git-tag-version`, `[Unreleased]` → `[X.Y.Z]` in `CHANGELOG.md`. Merge as a merge commit, then `gh release create X.Y.Z --target main` with the changelog section and a *Full changelog* compare link. Tags have no `v`.

## Conventions

- **Keep `README.md`, `CLAUDE.md` and `CHANGELOG.md` in step with every change, in the same PR.** A new prayer or feature goes into README's feature list; a text that is ours into `docs/sources.md`; a user-visible change into CHANGELOG under `[Unreleased]`. CLAUDE.md lists rules and where things are, not inventories — don't add lists of prayers, keys or tests to it.
- **Adding a prayer:** text in `PRAYERS` and every translation table (a new `StaticPrayerType`), an entry in `ORDINARY_PRAYERS` or `LITANIES` (or a builder + `OTHER_PRAYER_SETS`) with `nameTr` in every locale, then its key in `MENU_GROUPS` (`menu.test.ts` fails until it is). The start screen, the plan editor, search and its static pages follow on their own. A new litany response goes into `LITANY_RESPONSES` in each language.
- **Changing a sequence:** stamp new bead-bearing items with a matching `beadId`, adjust `RosaryBeads` if the structure changes, and bump `STATE_VERSION`.
- **Sources:** every text is transcribed from a trustworthy source unless `docs/sources.md` marks it ours. A text of ours gets a banner comment in `prayers.la.ts` (or the translation's file), a note in `notes.ts` and a row in `docs/sources.md`. Never add an unsourced text without flagging it.
- **Spelling:** Latin diacritics (acute accents, æ, œ) are part of the text — preserve them exactly. Czech capitals follow the Latin (*Duch Svatý*, *Stvořitel*; pronouns for God lower-case: *tě prosíme*), except the Salve Regína's *k Tobě voláme*.
- **Break points** `{/}` go right before a word, at matching places in the Latin and every translation; a text shared by several prayers is marked everywhere. A litany's long prose lines (collects) must carry them (`prayers.test.ts`).
- **App code must not import `prayers.la.ts`, the translation tables or `allTranslations.ts`** directly (they would land in the main chunk); use `translations.ts`. Only the static pages and the tests may. Likewise the parts in `deferred.tsx` are imported from there, never directly.
- Static pages stay plain HTML strings with no client script beyond the theme; everything interpolated goes through `escape`; don't change a slug lightly (it comes from the Latin name and is the indexed URL).
- Accessibility: every screen has a `<main>` (and a `<header>` for its bar); `aria-label` on icon buttons, `aria-live="polite"` on the prayer card, `aria-hidden="true"` on decorative SVGs. `a11y.test.tsx` must stay clean; a new screen or dialog gets a case there.
- `SUPPORTED_LOCALES` and the translation tables move together: a new locale needs a full `prayers.<xx>.ts`, listed in `translations.ts` and `allTranslations.ts`, a flag, `PAGE_STRINGS` and `HELP` entries (all enforced by the types).
- No gamification (streaks, stats, badges).
