import { useState, useEffect, useCallback, useRef } from "react";
import { finisFor } from "./rosary/missalArt";
import type { SequenceItem } from "./rosary/sequence";
import { getPrayerSetMeta, isChapletKey, isPersistableKey, isRosaryKey, hasRosaryOpening, canGoToStep, type PrayerSetKey } from "./rosary/navigation";
import { MYSTERIES, PRAYER_TYPES } from "./rosary/prayers";
import { STRINGS } from "./rosary/i18n";
import { fontSizeClamp } from "./rosary/fontSize";
import { accentText } from "./rosary/theme";
import { track } from "./rosary/analytics";
import { isPlanKey, planKeyOf, newPlanId, requestPersistentStorage, MAX_PLANS, PLAN_COLOR, type Plan } from "./rosary/plans";
import RosaryBeads from "./rosary/RosaryBeads";
import PrayerCard from "./rosary/PrayerCard";
import PrayerSections from "./rosary/PrayerSections";
import PrayerHeader from "./rosary/PrayerHeader";
import PrayerNav from "./rosary/PrayerNav";
import { ink } from "./rosary/look";
import { hintToShow, loadHintsSeen, loadWelcomeSeen, saveHintDone, saveWelcomeSeen, type Hint, type HintsSeen } from "./rosary/prefs";
import IntentionLine from "./rosary/IntentionLine";
import { SERIF, ui } from "./rosary/fonts";
import { MEDITATIONS } from "./rosary/meditations";
import { loadFormFull } from "./rosary/forms";
import { prayLinkKey, useLaunchFragment } from "./rosary/launch";
import { roman } from "./rosary/roman";
import OptionSwitch from "./rosary/OptionSwitch";
import { noteFor, OPTIONAL_NOTES } from "./rosary/notes";
import { isMenuKey } from "./rosary/menu";
import MysteryMenu from "./rosary/MysteryMenu";
import { PlansScreen } from "./rosary/deferred";
import UpdateToast from "./rosary/UpdateToast";
import { askConfirm } from "./rosary/ConfirmDialog";
import { useServiceWorkerUpdate } from "./rosary/useServiceWorkerUpdate";
import { usePrefs } from "./rosary/usePrefs";
import { useSession } from "./rosary/useSession";
import { useUserData } from "./rosary/useUserData";

type TouchSample = { x: number; y: number; time: number };

// Side-by-side layout (progress left, card right): a phone on its side or a
// tablet. Below this a portrait phone stacks them.
const WIDE_LAYOUT = "(orientation: landscape) and (min-width: 640px)";

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => typeof matchMedia !== "undefined" && matchMedia(query).matches);
  useEffect(() => {
    if (typeof matchMedia === "undefined") return;
    const mq = matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

// Keep the screen on while praying. Re-acquire on visibilitychange because
// browsers drop the lock when the tab is backgrounded.
function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    let wakeLock: WakeLockSentinel | null = null;
    let alive = true;
    const acquire = async () => {
      if (!("wakeLock" in navigator) || !alive) return;
      try { wakeLock = await navigator.wakeLock.request("screen"); } catch {}
    };
    acquire();
    const onVis = () => { if (document.visibilityState === "visible") acquire(); };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", onVis);
      if (wakeLock) wakeLock.release().catch(() => {});
    };
  }, [active]);
}

// The app: the start screen (MysteryMenu), the plans (PlansScreen) or the
// prayer screen. State lives in hooks — the preferences (usePrefs), the
// user's data (useUserData) and the prayer session (useSession); here they
// are tied together with what the screen does around them: hints, the
// welcome card, analytics, vibration, gestures and the keyboard.
export default function Rosary() {
  const prefs = usePrefs();
  const { locale, theme, look, showTranslation } = prefs;
  const user = useUserData();
  const { plans, intentions } = user;
  const session = useSession(plans);
  const { selectedSet, currentStep, sequence, progress } = session;
  const started = selectedSet !== null;

  const [plansOpen, setPlansOpen] = useState(false);
  // Set on finishing a rosary, cleared by opening any prayer (not persisted).
  const [afterRosary, setAfterRosary] = useState(false);
  // The prayer screen's one-time hints (prefs.ts: how to step, how to jump,
  // that ← keeps the place), each until closed or put to use.
  const [hintsSeen, setHintsSeen] = useState<HintsSeen>(loadHintsSeen);
  // The start screen's welcome card, until closed or a prayer is opened.
  const [welcomeSeen, setWelcomeSeen] = useState<boolean>(loadWelcomeSeen);
  const dismissWelcome = useCallback(() => { setWelcomeSeen(true); saveWelcomeSeen(); }, []);
  const { updateReady, applyUpdate, dismissUpdate } = useServiceWorkerUpdate();
  const t = STRINGS[locale];
  const wide = useMediaQuery(WIDE_LAYOUT);
  const prayerRef = useRef<HTMLDivElement | null>(null);
  const touchStart = useRef<TouchSample | null>(null);

  const closeHint = useCallback((hint: Hint) => {
    setHintsSeen((prev) => (prev[hint] ? prev : { ...prev, [hint]: true }));
    saveHintDone(hint);
  }, []);

  // Saving plans also forgets the place in any plan that was edited or
  // deleted (its saved step pointed into a sequence that no longer exists),
  // and a deleted plan's intention goes with it.
  const setPlans = (next: Plan[]) => {
    const unchanged = new Set(
      next
        .filter((p) => {
          const old = plans.find((o) => o.id === p.id);
          return old && JSON.stringify(old.steps) === JSON.stringify(p.steps);
        })
        .map((p) => planKeyOf(p.id))
    );
    session.forget((k) => isPlanKey(k) && !unchanged.has(k));
    const live = new Set(next.map((p) => planKeyOf(p.id)));
    user.dropIntentions((k) => isPlanKey(k) && !live.has(k));
    user.storePlans(next);
  };

  useWakeLock(started);

  const startSet = (requested: PrayerSetKey, at?: number) => {
    dismissWelcome();
    setAfterRosary(false);
    const key = session.open(requested, at);
    // Plan ids are per-device and unbounded — report plans as one bucket.
    track(`pray/${isPlanKey(key) ? "plan" : key}`);
  };

  // A shared plan (#plan=…) is added after a confirm, with a fresh id so it
  // can never overwrite a local one; a prayer link (#pray=…) opens its set,
  // resuming a kept place like a menu tap.
  useLaunchFragment({
    onSharedPlan: (draft) => {
      if (plans.length >= MAX_PLANS) {
        void askConfirm({ message: t.planLimitReached, confirmLabel: t.dialogOk, cancelLabel: null, color: PLAN_COLOR });
        return;
      }
      void askConfirm({ message: t.planImportConfirm(draft.name), confirmLabel: t.planImportAdd, cancelLabel: t.planCancel, color: PLAN_COLOR })
        .then((ok) => {
          if (!ok) return;
          setPlans([...plans, { ...draft, id: newPlanId(plans) }]);
          requestPersistentStorage();
          setPlansOpen(true);
        });
    },
    onPray: (name) => {
      const key = prayLinkKey(name, { progress, plans, chapletFull: loadFormFull("chaplet"), today: new Date() });
      if (key) startSet(key);
    },
  });

  // A short tick on every step; a double pulse on reaching a decade's Gloria
  // Patri (the chaplet's tenth Pro dolorósa), so the end of a decade can be
  // felt without looking at the screen.
  const buzz = (item: SequenceItem | undefined) => {
    const decadeEnd = item?.decade !== undefined &&
      (item.type === PRAYER_TYPES.GLORY_BE || (item.type === PRAYER_TYPES.CHAPLET_PASSION && item.num === 10));
    if (!prefs.vibrate) return;
    try { navigator.vibrate?.(decadeEnd ? [35, 90, 35] : 25); } catch {}
  };

  const goToStep = (idx: number) => {
    if (canGoToStep(idx, currentStep, sequence.length)) {
      buzz(sequence[idx]);
      session.setCurrentStep(idx);
      // Having stepped, the first hint has done its job.
      if (!hintsSeen.step) closeHint("step");
      const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
      prayerRef.current?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    }
  };

  const next = () => goToStep(currentStep + 1);
  const prev = () => goToStep(currentStep - 1);
  // A tap on a bead: the jump hint is no longer needed.
  const jumpTo = (idx: number) => {
    if (!hintsSeen.jump) closeHint("jump");
    goToStep(idx);
  };

  // Back to the menu; the set's place is kept.
  const exitToMenu = () => {
    // Leaving a set part-way keeps its place: the keep hint has been shown in action.
    if (!hintsSeen.keep && hintsSeen.jump && currentStep > 0 && selectedSet && isPersistableKey(selectedSet, plans)) closeHint("keep");
    session.close();
  };

  // The start screen's × on the unfinished prayer: forget its place, after a
  // confirm (the tile then offers the previous unfinished one, if any).
  const discardProgress = async (key: PrayerSetKey) => {
    const ok = await askConfirm({ message: t.confirmDiscard, confirmLabel: t.discardLabel, cancelLabel: t.planCancel, color: getPrayerSetMeta(key, plans).color });
    if (ok) session.forget((k) => k === key);
  };

  const finish = () => {
    // A finished rosary (a mystery set or all fifteen decades) offers what is
    // prayed after it on the start screen.
    setAfterRosary(!!selectedSet && hasRosaryOpening(selectedSet));
    session.finish();
  };

  // The optional-prayers switch: a form opened in its other form takes the
  // intention along.
  const switchForm = (full: boolean) => {
    const moved = session.switchForm(full);
    if (moved) user.moveIntention(moved.from, moved.to);
  };

  const confirmRestart = async () => {
    const ok = await askConfirm({ message: t.confirmRestart, confirmLabel: t.restartLabel, cancelLabel: t.planCancel, color: getPrayerSetMeta(selectedSet!, plans).color });
    if (ok) goToStep(0);
  };

  // Keyboard navigation
  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;
      // A switch (the chaplet's optional prayers) takes Space and Enter itself.
      if (target?.getAttribute("role") === "switch" && (e.key === " " || e.key === "Enter")) return;
      // An open in-app dialog owns the keyboard (it also stops keys itself,
      // but only once its effect has run).
      if (document.querySelector('[role="alertdialog"]')) return;
      // Nor do the header's settings, while focus is in them.
      if (target?.closest('[role="dialog"]')) return;
      if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") { e.preventDefault(); next(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, currentStep, sequence.length]);

  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0]!;
    touchStart.current = { x: t.clientX, y: t.clientY, time: Date.now() };
  };

  const onTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStart.current) return;
    const t = e.changedTouches[0]!;
    const dx = t.clientX - touchStart.current.x;
    const dy = t.clientY - touchStart.current.y;
    const dt = Date.now() - touchStart.current.time;
    touchStart.current = null;
    if (dt < 600 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx > 0) prev(); else next();
    }
  };

  const onPrayerCardClick = () => {
    if (window.getSelection?.()?.toString()) return;
    next();
  };

  const updateToast = updateReady ? (
    <UpdateToast locale={locale} onUpdate={applyUpdate} onDismiss={dismissUpdate} />
  ) : null;

  if (!started) {
    return (
      <>
        {plansOpen ? (
          <PlansScreen
            plans={plans}
            onChange={setPlans}
            onStart={startSet}
            onClose={() => setPlansOpen(false)}
            resume={session.resume}
            theme={theme}
            locale={locale}
          />
        ) : (
          <MysteryMenu
            onStart={startSet}
            onStartAt={startSet}
            resume={session.menuResume}
            continueWith={session.continueWith}
            onDiscard={discardProgress}
            onOpenPlans={() => setPlansOpen(true)}
            planCount={plans.length}
            favorites={user.favorites}
            locale={locale}
            onLocaleChange={prefs.setLocale}
            theme={theme}
            onToggleTheme={prefs.toggleTheme}
            settings={prefs.settings}
            uiScale={prefs.uiScale}
            onUiScale={prefs.setUiScale}
            showWelcome={!welcomeSeen}
            onDismissWelcome={dismissWelcome}
            afterRosary={afterRosary}
            onDismissAfterRosary={() => setAfterRosary(false)}
          />
        )}
        {updateToast}
      </>
    );
  }

  const setMeta = getPrayerSetMeta(selectedSet, plans);
  const optionalForm = session.optionalForm;
  // The favourites star, for a prayer the menu lists (St. Bridget's short
  // form stars the prayers the menu lists).
  const starKey = ((k: string) => (isMenuKey(k) ? k : null))(selectedSet === "brigit-brevis" ? "brigit" : selectedSet);
  const currentPrayer = sequence[currentStep];
  const accentColor = ink(setMeta.color);
  const hint = hintToShow(hintsSeen, {
    kind: setMeta.kind,
    persistable: isPersistableKey(selectedSet, plans),
    step: currentStep,
    length: sequence.length,
  });
  const hintText = hint === "step" ? t.hintText
    : hint === "jump" ? (setMeta.kind === "rosary" ? t.hintJumpRosary : t.hintJumpSections)
    : t.hintKeep;
  const progressPct = sequence.length > 0 ? ((currentStep + 1) / sequence.length) * 100 : 0;

  // Within a rosary decade the chip names the decade and quotes its mystery in
  // full, in the language the prayer is shown in (the La / Cz switch): in
  // Latin just the number, as Latin prayer books head them ("II. quem, Virgo,
  // visitándo Elísabeth portásti"); translated, "2. desátek: s kterým jsi,
  // Panno, Alžbětu navštívila". The prayer itself is plain from the
  // card. The chaplet's decades have no mystery: "III. Pro dolorósa".
  // Everywhere else the chip names the current prayer or section.
  const decade = currentPrayer?.decade;
  // The mystery set a decade belongs to: the open set, or in the full rosary
  // the item's part.
  const decadeSet = decade === undefined ? undefined
    : currentPrayer?.part ?? (isRosaryKey(selectedSet) ? selectedSet : undefined);
  // In the full rosary the set's name leads, so its fifteen decades read
  // "Mystéria Dolorósa · II. qui pro nobis…".
  const partName = currentPrayer?.part
    ? `${showTranslation ? MYSTERIES[currentPrayer.part].nameTr[locale] : MYSTERIES[currentPrayer.part].name} · `
    : "";
  const chipText = decade !== undefined && decadeSet
    ? partName + (showTranslation
      ? t.decadeLabel(decade + 1, MYSTERIES[decadeSet].mysteriesTr[locale][decade]!)
      : `${roman(decade + 1)}. ${MYSTERIES[decadeSet].mysteries[decade]}`)
    : decade !== undefined && isChapletKey(selectedSet)
      ? `${roman(decade + 1)}. ${currentPrayer!.label}`
      : currentPrayer?.label;

  const labelChip = (
    <div style={{ textAlign: "center", marginTop: 8, marginBottom: 4 }}>
      {/* A decade's chip quotes its mystery, so it may wrap to two lines. It
          is set in Arial, so the Latin may carry lang="la" here (the u→v
          issue is EB Garamond's alone — see Typography). In the Misál it is
          no chip but a red heading in Garamond, as a missal heads a prayer —
          so there the Latin stays untagged. */}
      <span
        lang={decadeSet ? (showTranslation ? locale : look === "missal" ? undefined : "la") : undefined}
        style={look === "missal" ? {
          display: "inline-block",
          maxWidth: "100%",
          color: "var(--rubric)",
          padding: "2px 6px",
          fontFamily: SERIF,
          fontSize: ui(17),
          fontWeight: 500,
          lineHeight: 1.3,
        } : {
          display: "inline-block",
          maxWidth: "100%",
          background: accentColor + "15",
          color: accentText(accentColor, theme),
          padding: "5px 14px",
          borderRadius: 16,
          fontSize: ui(13),
          fontWeight: 600,
          letterSpacing: 0.3,
          lineHeight: 1.35,
        }}
      >
        {chipText}
      </span>
      {/* Where in a linear set you are, "5 z 11" (the rosary has its bar). */}
      {setMeta.kind === "linear" && (
        <span style={{ marginLeft: 8, fontSize: ui(12), color: "var(--text-muted)", whiteSpace: "nowrap" }}>
          {t.stepCount(currentStep + 1, sequence.length)}
        </span>
      )}
      {/* The private intention, for a prayer of several steps: offered on
          the first step, then shown on every step once written. */}
      {setMeta.kind !== "single" && (
        <IntentionLine
          key={selectedSet}
          text={intentions[selectedSet]}
          offerAdd={currentStep === 0}
          onChange={(text) => user.setIntention(selectedSet, text)}
          color={accentText(accentColor, theme)}
          locale={locale}
        />
      )}
      {/* The optional prayers of the chaplet or St. Bridget's, chosen before
          it is begun: on its first step the switch swaps one form for the
          other (two keys, so a kept place always belongs to the form it was
          counted in). */}
      {optionalForm && (
        <div style={{ display: "flex", justifyContent: "center" }}>
          <OptionSwitch
            label={t.optionalPrayers}
            checked={optionalForm.full}
            color={accentColor}
            onChange={switchForm}
            infoLabel={t.optionalPrayersInfo}
            onInfo={() => { void askConfirm({ message: OPTIONAL_NOTES[optionalForm.form][locale], confirmLabel: t.aboutClose, cancelLabel: null, color: accentColor }); }}
          />
        </div>
      )}
    </div>
  );

  // Where a less familiar prayer comes from (the ⓘ beside its name).
  const prayerNote = noteFor(selectedSet, locale);

  // The fruit of the mystery and a verse, at each rosary decade's Pater
  // Noster, when switched on in the ⋯ settings (meditations.ts).
  const decadeMeditation = prefs.meditation && decadeSet && currentPrayer?.type === PRAYER_TYPES.OUR_FATHER && decade !== undefined
    ? MEDITATIONS[decadeSet][decade]
    : undefined;

  const card = (
    <PrayerCard
      meditation={decadeMeditation}
      finis={finisFor(selectedSet)}
      currentPrayer={currentPrayer}
      accentColor={accentColor}
      currentStep={currentStep}
      totalSteps={sequence.length}
      onClick={onPrayerCardClick}
      locale={locale}
      language={prefs.prayerLanguage}
      fontSizeClamp={fontSizeClamp(prefs.fontScale)}
      theme={theme}
      contained
      scrollRef={prayerRef}
    />
  );

  return (
    <div style={{
      height: "100dvh",
      overflow: "hidden",
      background: "var(--bg)",
      display: "flex",
      flexDirection: "column",
      fontFamily: "Arial, sans-serif",
    }}>

      <PrayerHeader
        name={setMeta.name}
        kind={setMeta.kind}
        accentColor={accentColor}
        theme={theme}
        look={look}
        locale={locale}
        currentStep={currentStep}
        progressPct={progressPct}
        onExit={exitToMenu}
        onRestart={confirmRestart}
        star={starKey ? { starred: user.favorites.includes(starKey), onToggle: () => user.toggleFavoriteKey(starKey) } : null}
        settings={prefs.settings}
        showMeditation={hasRosaryOpening(selectedSet)}
        showTranslation={showTranslation}
        onShowTranslation={prefs.setShowTranslation}
        onNote={prayerNote ? () => { void askConfirm({ message: prayerNote, confirmLabel: t.aboutClose, cancelLabel: null, color: accentColor }); } : null}
      />

      {/* Main content. Swipes are caught on the whole area, strand included.
          Portrait: the progress (the rosary's bead ring, or a linear set's
          strand) and the label are pinned above a card that scrolls its text
          inside, so a long prayer never scrolls the progress, or the card's
          rounded top, out of view. Landscape (a phone on its side, a tablet):
          the progress gets a column of its own on the left, beside the card. */}
      <main
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: wide ? "row" : "column" }}
      >
        <div style={wide
          ? { flex: "0 0 38%", maxWidth: 440, minHeight: 0, overflow: "auto", display: "flex", flexDirection: "column", justifyContent: "center", padding: "8px 8px 12px 20px" }
          : { flexShrink: 0, padding: "8px 14px 0" }}
        >
          {setMeta.kind === "rosary" ? (
            <RosaryBeads
              currentStep={currentStep}
              sequence={sequence}
              accentColor={accentColor}
              onJump={jumpTo}
              locale={locale}
              {...(wide ? { maxHeight: "60dvh", maxWidth: 320 } : {})}
            />
          ) : setMeta.kind === "linear" ? (
            <PrayerSections sequence={sequence} currentStep={currentStep} accentColor={accentColor} onJump={jumpTo} locale={locale} />
          ) : null}
          {labelChip}
        </div>
        {/* The card sits right under the label (portrait) rather than centred
            in the space left, so it stays next to the progress and doesn't
            move as the text length changes from step to step. */}
        <div style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: wide ? "center" : "flex-start",
          padding: wide ? "12px 20px 12px 8px" : "6px 14px 12px",
        }}>
          {card}
        </div>
      </main>

      <PrayerNav
        accentColor={accentColor}
        theme={theme}
        locale={locale}
        atStart={currentStep === 0}
        atEnd={currentStep >= sequence.length - 1}
        nextLabel={sequence[currentStep + 1]?.label}
        onPrev={prev}
        onNext={next}
        onFinish={finish}
        hint={hint ? { text: hintText, onClose: () => closeHint(hint) } : null}
      />

      {/* The dimmed screen: a dark veil over everything, letting taps through. */}
      {prefs.dim && (
        <div aria-hidden="true" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", pointerEvents: "none", zIndex: 50 }} />
      )}

      {updateToast}
    </div>
  );
}
