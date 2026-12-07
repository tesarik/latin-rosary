// @vitest-environment jsdom
// The prayer session hook on its own: which set is open, the places kept in
// unfinished sets, what is saved to `ruzenec_state` and read back on the next
// launch, and the optional prayers' switch moving kept places.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useSession } from "./useSession";
import { STATE_VERSION } from "./storage";
import { ROSARY_OPENING_EXTRA } from "./sequence";
import type { Plan } from "./plans";

const ROSARY_STEPS = 74;
const NO_PLANS: Plan[] = [];

const saved = () => JSON.parse(localStorage.getItem("ruzenec_state") ?? "null") as
  { version: number; active: string | null; progress: Record<string, number> } | null;

// One launch of the app: the hook mounted with the plans it is given.
const launch = (plans: Plan[] = NO_PLANS) => renderHook(({ p }) => useSession(p), { initialProps: { p: plans } });

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("useSession", () => {
  it("starts with nothing open and nothing kept", () => {
    const { result } = launch();
    expect(result.current.selectedSet).toBeNull();
    expect(result.current.progress).toEqual({});
    expect(result.current.continueWith).toBeNull();
  });

  it("keeps the place of a set left unfinished and resumes it", () => {
    const { result } = launch();
    act(() => { result.current.open("radostny"); });
    expect(result.current.sequence).toHaveLength(ROSARY_STEPS);
    act(() => result.current.setCurrentStep(5));
    act(() => result.current.close());
    expect(result.current.selectedSet).toBeNull();
    expect(result.current.resume.radostny).toEqual({ step: 6, total: ROSARY_STEPS });
    act(() => { result.current.open("radostny"); });
    expect(result.current.currentStep).toBe(5);
  });

  it("never stores step 0", () => {
    const { result } = launch();
    act(() => { result.current.open("radostny"); });
    act(() => result.current.setCurrentStep(3));
    act(() => result.current.setCurrentStep(0));
    expect(result.current.progress).toEqual({});
    expect(saved()).toEqual({ version: STATE_VERSION, active: "radostny", progress: {} });
  });

  it("offers the set prayed last to continue", () => {
    const { result } = launch();
    for (const [key, step] of [["radostny", 4], ["bolestny", 9], ["radostny", 7]] as const) {
      act(() => { result.current.open(key); });
      act(() => result.current.setCurrentStep(step));
      act(() => result.current.close());
    }
    expect(Object.keys(result.current.progress)).toEqual(["bolestny", "radostny"]);
    expect(result.current.continueWith).toMatchObject({ key: "radostny", step: 8, total: ROSARY_STEPS });
  });

  it("forgets the place on Finish", () => {
    const { result } = launch();
    act(() => { result.current.open("slavny"); });
    act(() => result.current.setCurrentStep(73));
    act(() => result.current.finish());
    expect(result.current.selectedSet).toBeNull();
    expect(result.current.progress).toEqual({});
    expect(saved()).toBeNull(); // nothing left to keep: the key is removed
  });

  it("reopens the open set on the next launch, on its step", () => {
    const first = launch();
    act(() => { first.result.current.open("bolestny"); });
    act(() => first.result.current.setCurrentStep(12));
    first.unmount();
    const { result } = launch();
    expect(result.current.selectedSet).toBe("bolestny");
    expect(result.current.currentStep).toBe(12);
    expect(result.current.sequence).toHaveLength(ROSARY_STEPS);
  });

  it("keeps nothing for a single prayer, and reloads it to the start screen", () => {
    const first = launch();
    act(() => { first.result.current.open("signum_crucis"); });
    expect(first.result.current.selectedSet).toBe("signum_crucis");
    expect(saved()).toBeNull();
    first.unmount();
    expect(launch().result.current.selectedSet).toBeNull();
  });

  it("opens on a given step instead of the kept place", () => {
    const { result } = launch();
    act(() => { result.current.open("radostny"); });
    act(() => result.current.setCurrentStep(5));
    act(() => result.current.close());
    act(() => { result.current.open("radostny", 20); });
    expect(result.current.currentStep).toBe(20);
  });

  it("forgets the places a predicate picks", () => {
    const { result } = launch();
    for (const key of ["radostny", "bolestny"] as const) {
      act(() => { result.current.open(key); });
      act(() => result.current.setCurrentStep(2));
      act(() => result.current.close());
    }
    act(() => result.current.forget((k) => k === "bolestny"));
    expect(result.current.progress).toEqual({ radostny: 2 });
  });

  it("leaves out a plan's place once an edit makes it unresumable", () => {
    const plan: Plan = { id: "p1", name: "Mine", steps: [{ key: "signum_crucis", repeat: 1 }, { key: "ave_maria", repeat: 3 }] };
    const { result, rerender } = launch([plan]);
    act(() => { result.current.open("plan:p1"); });
    act(() => result.current.setCurrentStep(3));
    act(() => result.current.close());
    expect(result.current.resume["plan:p1"]).toEqual({ step: 4, total: 4 });
    rerender({ p: [{ ...plan, steps: [{ key: "signum_crucis", repeat: 1 }] }] });
    expect(result.current.resume["plan:p1"]).toBeUndefined();
  });

  describe("the optional prayers' switch", () => {
    it("is offered on the first step of a rosary only", () => {
      const { result } = launch();
      act(() => { result.current.open("radostny"); });
      expect(result.current.optionalForm).toEqual({ form: "rosary", full: false });
      act(() => result.current.setCurrentStep(1));
      expect(result.current.optionalForm).toBeNull();
    });

    it("lengthens the rosary and moves every kept rosary place with it", () => {
      const { result } = launch();
      act(() => { result.current.open("bolestny"); });
      act(() => result.current.setCurrentStep(10));
      act(() => result.current.close());
      act(() => { result.current.open("radostny"); });
      act(() => { result.current.switchForm(true); });
      expect(result.current.sequence).toHaveLength(ROSARY_STEPS + ROSARY_OPENING_EXTRA);
      expect(result.current.progress.bolestny).toBe(10 + ROSARY_OPENING_EXTRA);
      expect(localStorage.getItem("ruzenec_rosary_full")).not.toBeNull();
    });

    it("drops a place inside the optional prayers when they go", () => {
      localStorage.setItem("ruzenec_rosary_full", "1");
      const { result } = launch();
      act(() => { result.current.open("bolestny"); });
      act(() => result.current.setCurrentStep(1));
      act(() => result.current.close());
      act(() => { result.current.open("slavny"); });
      act(() => result.current.setCurrentStep(30));
      act(() => result.current.close());
      act(() => { result.current.open("radostny"); });
      act(() => { result.current.switchForm(false); });
      expect(result.current.sequence).toHaveLength(ROSARY_STEPS);
      expect(result.current.progress).toEqual({ slavny: 30 - ROSARY_OPENING_EXTRA });
    });

    it("opens the chaplet's other form from its start", () => {
      const { result } = launch();
      act(() => { result.current.open("misericordia"); });
      let keys: ReturnType<typeof result.current.switchForm> = null;
      act(() => { keys = result.current.switchForm(true); });
      expect(keys).toEqual({ from: "misericordia", to: "misericordia-plena" });
      expect(result.current.selectedSet).toBe("misericordia-plena");
      expect(result.current.currentStep).toBe(0);
      expect(result.current.optionalForm).toEqual({ form: "chaplet", full: true });
    });
  });
});
