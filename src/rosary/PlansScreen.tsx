import { useEffect, useState } from "react";
import { CARD, ui } from "./fonts";
import { currentLook, headerStyles, iconBg, ink } from "./look";
import { MissalArt } from "./MissalArt";
import { STRINGS, type Locale } from "./i18n";
import {
  MAX_PLANS,
  LONG_SHARE_URL,
  PLAN_COLOR,
  newPlanId,
  planKeyOf,
  planLength,
  planShareUrl,
  requestPersistentStorage,
  type Plan,
} from "./plans";
import type { PrayerSetKey } from "./navigation";
import { accentText, type Theme } from "./theme";
import ResumeLine, { type ResumeInfo } from "./ResumeLine";
import { askConfirm } from "./ConfirmDialog";
import PlanEditor from "./PlanEditor";
import PlanIcon from "./PlanIcon";

type Props = {
  plans: Plan[];
  onChange: (plans: Plan[]) => void;
  onStart: (key: PrayerSetKey) => void;
  onClose: () => void;
  resume: ResumeInfo;
  theme: Theme;
  locale: Locale;
};

// The prayer-plan screen: a list of the user's saved plans, and the editor that
// builds one. Reached from the "Prayer plans" tile on the start screen. A plan
// may have a saved place; `Rosary.setPlans` drops it when the plan is edited or
// deleted, since the steps it pointed into have changed.
export default function PlansScreen({ plans, onChange, onStart, onClose, resume, theme, locale }: Props) {
  const t = STRINGS[locale];
  const [draft, setDraft] = useState<Plan | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  const commit = (plan: Plan) => {
    const exists = plans.some((p) => p.id === plan.id);
    onChange(exists ? plans.map((p) => (p.id === plan.id ? plan : p)) : [...plans, plan]);
    requestPersistentStorage();
    setDraft(null);
  };

  const remove = async (plan: Plan) => {
    if (!(await askConfirm({ message: t.planDeleteConfirm(plan.name), confirmLabel: t.planDelete, cancelLabel: t.planCancel, color: "var(--rubric)" }))) return;
    onChange(plans.filter((p) => p.id !== plan.id));
  };

  // Native share sheet where there is one (mobile), clipboard otherwise, and a
  // prompt as the last resort so the link is always reachable by hand.
  // A plan's own prayers travel in the link, so a long one is flagged: some
  // chat apps cut long URLs short.
  const share = async (plan: Plan) => {
    const url = planShareUrl(plan);
    const long = url.length > LONG_SHARE_URL;
    try {
      if (navigator.share) {
        await navigator.share({ title: plan.name, url });
        if (long) setToast(t.planShareLong);
        return;
      }
    } catch {
      return; // user dismissed the sheet
    }
    try {
      await navigator.clipboard.writeText(url);
      setToast(long ? t.planShareLong : t.planShareCopied);
      return;
    } catch {}
    void askConfirm({ message: t.planShareFallback, detail: url, confirmLabel: t.dialogOk, cancelLabel: null, color: ink(PLAN_COLOR) });
  };

  const startNew = () => {
    if (plans.length >= MAX_PLANS) {
      setToast(t.planLimitReached);
      return;
    }
    setDraft({ id: newPlanId(plans), name: "", steps: [] });
  };

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg)", fontFamily: "Arial, sans-serif" }}>
      <Header
        theme={theme}
        title={draft ? (plans.some((p) => p.id === draft.id) ? t.planEdit : t.planNew) : t.plansTitle}
        backLabel={draft ? t.planCancel : t.back}
        backAria={draft ? t.planCancel : t.planBackAria}
        onBack={() => (draft ? setDraft(null) : onClose())}
      />

      <main style={{ maxWidth: 420, margin: "0 auto", padding: "16px 16px 32px", display: "flex", flexDirection: "column", gap: 12 }}>
        {draft ? (
          <PlanEditor draft={draft} onDraftChange={setDraft} onSave={commit} onNotice={setToast} locale={locale} />
        ) : (
          <>
            {currentLook() === "missal" && <MissalArt name="immaculata" />}
            {plans.length === 0 && (
              <p style={{ margin: "8px 4px 4px", color: "var(--text-soft)", fontSize: ui(15), lineHeight: 1.55 }}>
                {t.plansEmpty}
              </p>
            )}

            {plans.map((plan) => (
              <PlanRow
                key={plan.id}
                plan={plan}
                resume={resume[planKeyOf(plan.id)]}
                theme={theme}
                locale={locale}
                onStart={() => onStart(planKeyOf(plan.id))}
                onEdit={() => setDraft({ ...plan, steps: plan.steps.map((s) => ({ ...s })) })}
                onShare={() => share(plan)}
                onDelete={() => remove(plan)}
              />
            ))}

            <button
              onClick={startNew}
              style={{
                padding: "16px 20px",
                borderRadius: 16,
                border: "1.5px dashed var(--border-strong)",
                background: "transparent",
                color: accentText(ink(PLAN_COLOR), theme),
                fontFamily: "Arial, sans-serif",
                fontSize: ui(16),
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              + {t.planNew}
            </button>

          </>
        )}
      </main>

      {toast && (
        <div
          role="status"
          style={{
            position: "fixed",
            left: "50%",
            bottom: 24,
            transform: "translateX(-50%)",
            maxWidth: "min(92vw, 420px)",
            padding: "12px 18px",
            borderRadius: 12,
            background: "var(--text-strong)",
            // NOT --bg: that token is a gradient, so it's invalid for `color`
            // and the text would silently fall back to the inherited (dark) one.
            color: "var(--surface)",
            fontSize: ui(14),
            boxShadow: "0 6px 24px rgba(0,0,0,0.18)",
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

// On the page's paper with a rule of the plans' colour under it, like the
// prayer header.
function Header({ title, backLabel, backAria, onBack, theme }: {
  title: string;
  backLabel: string;
  backAria: string;
  onBack: () => void;
  theme: Theme;
}) {
  // The look's header (look.ts): the paper with a rule, the missal's double
  // rule, or Základ's solid bar.
  const hs = headerStyles(ink(PLAN_COLOR), theme, true);
  return (
    <header style={{
      ...hs.bar,
      padding: "16px 20px",
      display: "flex",
      alignItems: "center",
      gap: 12,
      position: "sticky",
      top: 0,
      zIndex: 10,
    }}>
      {/* Arrow only, like the prayer header's back button; the label is for
          screen readers and the tooltip ("Back" or, in the editor, "Cancel"). */}
      <button
        onClick={onBack}
        aria-label={backAria}
        title={backLabel}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          width: 44,
          height: 40,
          padding: 0,
          border: "none",
          borderRadius: 10,
          cursor: "pointer",
          ...hs.button,
          fontSize: ui(18),
          fontFamily: "Arial, sans-serif",
        }}
      >
        ←
      </button>
      <div style={{ flex: 1, textAlign: "center", color: hs.name.color, fontSize: ui(20), fontWeight: 600 }}>
        {title}
      </div>
      {/* Spacer keeps the title optically centred against the back button. */}
      <div aria-hidden="true" style={{ width: 44, flexShrink: 0 }} />
    </header>
  );
}

function PlanRow({ plan, resume, theme, locale, onStart, onEdit, onShare, onDelete }: {
  plan: Plan;
  resume: ResumeInfo[string] | undefined;
  theme: Theme;
  locale: Locale;
  onStart: () => void;
  onEdit: () => void;
  onShare: () => void;
  onDelete: () => void;
}) {
  const t = STRINGS[locale];
  return (
    <div style={{
      ...CARD,
      overflow: "hidden",
    }}>
      <button
        onClick={onStart}
        aria-label={t.startPrayerAria(plan.name)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "16px calc(var(--card-px) + 4px)",
          background: "transparent",
          border: "none",
          cursor: "pointer",
          textAlign: "left",
        }}
      >
        <div style={{
          width: "var(--icon-box)", height: 40, borderRadius: 12, background: iconBg(PLAN_COLOR),
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}>
          <PlanIcon color={ink(PLAN_COLOR)} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: ui(18), fontWeight: 600, color: "var(--text-strong)", overflowWrap: "anywhere" }}>
            {plan.name}
          </div>
          <div style={{ fontSize: ui(13), color: "var(--text-muted)", marginTop: 2 }}>
            {t.planCount(planLength(plan.steps))}
          </div>
          <ResumeLine info={resume} color={ink(PLAN_COLOR)} theme={theme} locale={locale} />
        </div>
      </button>

      <div style={{ display: "flex", borderTop: "1px solid var(--border)" }}>
        <RowAction label={t.planEdit} aria={t.planEditAria(plan.name)} onClick={onEdit} />
        <RowAction label={t.planShare} aria={t.planShareAria(plan.name)} onClick={onShare} />
        <RowAction label={t.planDelete} aria={t.planDeleteAria(plan.name)} onClick={onDelete} danger />
      </div>
    </div>
  );
}

function RowAction({ label, aria, onClick, danger }: {
  label: string;
  aria: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={aria}
      style={{
        flex: 1,
        padding: "11px 8px",
        background: "transparent",
        border: "none",
        borderLeft: "1px solid var(--border)",
        color: danger ? "var(--rubric)" : "var(--text-soft)",
        fontFamily: "Arial, sans-serif",
        fontSize: ui(14),
        cursor: "pointer",
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = "var(--surface-hover)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
    >
      {label}
    </button>
  );
}
