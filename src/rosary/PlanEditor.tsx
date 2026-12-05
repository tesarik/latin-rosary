import { useState } from "react";
import { ui } from "./fonts";
import { ink } from "./look";
import { STRINGS, type Locale } from "./i18n";
import {
  MAX_CUSTOM_PRAYERS,
  MAX_PLAN_LENGTH,
  MAX_PLAN_NAME,
  MAX_PLAN_STEPS,
  MAX_REPEAT,
  PLAN_COLOR,
  planItemNameTr,
  planLength,
  customKeyOf,
  findCustom,
  isCustomKey,
  newCustomId,
  stepName,
  type CustomPrayer,
  type Plan,
  type PlanItemKey,
  type PlanStep,
} from "./plans";
import PrayerPicker from "./PrayerPicker";
import CustomPrayerForm from "./CustomPrayerForm";
import { addButton } from "./planStyles";

// The editor works on a draft copy; nothing reaches storage until Save.
export default function PlanEditor({ draft, onDraftChange, onSave, onNotice, locale }: {
  draft: Plan;
  onDraftChange: (plan: Plan) => void;
  onSave: (plan: Plan) => void;
  onNotice: (message: string) => void;
  locale: Locale;
}) {
  const t = STRINGS[locale];
  const [pickerOpen, setPickerOpen] = useState(draft.steps.length === 0);
  // The own-prayer form: a new prayer (no id) or the one being edited.
  const [customForm, setCustomForm] = useState<Omit<CustomPrayer, "id"> & { id?: string } | null>(null);

  const setSteps = (steps: Plan["steps"]) => onDraftChange({ ...draft, steps });

  // Both limits are enforced here as well as on load: a plan that overflows
  // MAX_PLAN_LENGTH would be dropped by sanitizePlan on the next reload, so it
  // must never become saveable in the first place.
  const fits = (steps: PlanStep[]) =>
    steps.length <= MAX_PLAN_STEPS && planLength(steps) <= MAX_PLAN_LENGTH;

  const add = (key: PlanItemKey) => {
    const steps = [...draft.steps, { key, repeat: 1 }];
    if (!fits(steps)) {
      onNotice(t.planStepLimitReached);
      return;
    }
    setSteps(steps);
    setPickerOpen(false);
  };

  const openCustomForm = () => {
    if ((draft.custom?.length ?? 0) >= MAX_CUSTOM_PRAYERS) {
      onNotice(t.planCustomLimit);
      return;
    }
    setPickerOpen(false);
    setCustomForm({ title: "", text: "", textTr: "" });
  };

  // Add a new own prayer as the plan's next step, or update an edited one in
  // place (every step using it shows the change).
  const saveCustom = (form: Omit<CustomPrayer, "id"> & { id?: string }) => {
    const textTr = form.textTr?.trim();
    const prayer = (id: string): CustomPrayer =>
      textTr ? { id, title: form.title.trim(), text: form.text.trim(), textTr } : { id, title: form.title.trim(), text: form.text.trim() };
    if (form.id) {
      const id = form.id;
      onDraftChange({ ...draft, custom: (draft.custom ?? []).map((c) => (c.id === id ? prayer(id) : c)) });
    } else {
      const id = newCustomId(draft);
      const steps = [...draft.steps, { key: customKeyOf(id), repeat: 1 }];
      if (!fits(steps)) {
        onNotice(t.planStepLimitReached);
        return;
      }
      onDraftChange({ ...draft, steps, custom: [...(draft.custom ?? []), prayer(id)] });
    }
    setCustomForm(null);
  };

  // Removing a step drops its own prayer too once no other step uses it.
  const removeStep = (i: number) => {
    const steps = draft.steps.filter((_, k) => k !== i);
    const custom = (draft.custom ?? []).filter((c) => steps.some((st) => st.key === customKeyOf(c.id)));
    onDraftChange({ ...draft, steps, custom });
  };

  const move = (i: number, delta: number) => {
    const j = i + delta;
    if (j < 0 || j >= draft.steps.length) return;
    const steps = [...draft.steps];
    [steps[i], steps[j]] = [steps[j]!, steps[i]!];
    setSteps(steps);
  };

  const setRepeat = (i: number, repeat: number) => {
    const clamped = Math.min(MAX_REPEAT, Math.max(1, repeat));
    const steps = draft.steps.map((s, k) => (k === i ? { ...s, repeat: clamped } : s));
    if (!fits(steps)) {
      onNotice(t.planStepLimitReached);
      return;
    }
    setSteps(steps);
  };

  const save = () => {
    // Only keep the own prayers some step still uses.
    const custom = (draft.custom ?? []).filter((c) => draft.steps.some((st) => st.key === customKeyOf(c.id)));
    const name = draft.name.trim() || t.planUnnamed;
    onSave(custom.length > 0 ? { ...draft, name, custom } : { id: draft.id, name, steps: draft.steps });
  };

  return (
    <>
      <input
        value={draft.name}
        onChange={(e) => onDraftChange({ ...draft, name: e.target.value.slice(0, MAX_PLAN_NAME) })}
        placeholder={t.planNamePlaceholder}
        aria-label={t.planNamePlaceholder}
        style={{
          padding: "14px 16px",
          borderRadius: 14,
          border: "1px solid var(--border-strong)",
          background: "var(--surface)",
          color: "var(--text-strong)",
          fontFamily: "Arial, sans-serif",
          fontSize: ui(17),
          fontWeight: 600,
        }}
      />

      {draft.steps.map((step, i) => (
        <div
          key={`${step.key}-${i}`}
          style={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 14,
            padding: "12px 14px",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <span style={{ fontSize: ui(13), color: "var(--text-muted)", flexShrink: 0 }}>{i + 1}.</span>
            <span style={{ fontSize: ui(15), color: "var(--text-strong)", overflowWrap: "anywhere" }}>
              {stepName(draft, step.key)}
              <span style={{ color: "var(--text-muted)" }}> · {isCustomKey(step.key) ? t.planCustomTag : planItemNameTr(step.key, locale)}</span>
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <StepButton label="−" aria={t.planRepeatDecreaseAria} disabled={step.repeat <= 1} onClick={() => setRepeat(i, step.repeat - 1)} />
            <span style={{ minWidth: 34, textAlign: "center", fontSize: ui(14), color: "var(--text)" }}>
              ×{step.repeat}
            </span>
            <StepButton label="+" aria={t.planRepeatIncreaseAria} disabled={step.repeat >= MAX_REPEAT} onClick={() => setRepeat(i, step.repeat + 1)} />
            <div style={{ flex: 1 }} />
            <StepButton label="↑" aria={t.planMoveUpAria} disabled={i === 0} onClick={() => move(i, -1)} />
            <StepButton label="↓" aria={t.planMoveDownAria} disabled={i === draft.steps.length - 1} onClick={() => move(i, 1)} />
            {isCustomKey(step.key) && (
              <StepButton
                label="✎"
                aria={t.planCustomEditAria(stepName(draft, step.key))}
                onClick={() => {
                  const c = isCustomKey(step.key) ? findCustom(draft, step.key) : null;
                  if (c) { setPickerOpen(false); setCustomForm({ ...c, textTr: c.textTr ?? "" }); }
                }}
              />
            )}
            <StepButton label="×" aria={t.planRemoveAria} danger onClick={() => removeStep(i)} />
          </div>
        </div>
      ))}

      {customForm ? (
        <CustomPrayerForm
          initial={customForm}
          onSave={saveCustom}
          onCancel={() => setCustomForm(null)}
          locale={locale}
        />
      ) : pickerOpen ? (
        <PrayerPicker onPick={add} onClose={() => setPickerOpen(false)} closeLabel={t.planCancel} locale={locale} />
      ) : (
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setPickerOpen(true)} style={addButton()}>
            + {t.planAddPrayer}
          </button>
          <button onClick={openCustomForm} style={addButton()}>
            + {t.planCustomAdd}
          </button>
        </div>
      )}

      {/* Hidden while an own prayer is being written: its form has its own
          Save, and two Save buttons on screen would be ambiguous. */}
      {!customForm && (
        <button
          onClick={save}
          disabled={draft.steps.length === 0}
          style={{
            marginTop: 4,
            padding: "15px 20px",
            borderRadius: 14,
            border: "none",
            background: draft.steps.length === 0 ? "var(--border-strong)" : ink(PLAN_COLOR),
            color: "white",
            fontFamily: "Arial, sans-serif",
            fontSize: ui(16),
            fontWeight: 600,
            cursor: draft.steps.length === 0 ? "default" : "pointer",
          }}
        >
          {t.planSave}
        </button>
      )}
    </>
  );
}

function StepButton({ label, aria, onClick, disabled, danger }: {
  label: string;
  aria: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={aria}
      style={{
        width: 34,
        height: 34,
        borderRadius: 10,
        border: "1px solid var(--border-strong)",
        background: "var(--surface)",
        color: disabled ? "var(--border-strong)" : danger ? "var(--rubric)" : "var(--text-soft)",
        fontSize: ui(16),
        lineHeight: 1,
        cursor: disabled ? "default" : "pointer",
        flexShrink: 0,
      }}
    >
      {label}
    </button>
  );
}
