import { describe, it, expect } from "vitest";
import { prayLinkKey } from "./launch";
import { mysteriesOfDay } from "./liturgy";

const ctx = { progress: {}, plans: [], chapletFull: false, today: new Date(2026, 11, 4) };

describe("prayLinkKey", () => {
  it("opens a built-in set by its key", () => {
    expect(prayLinkKey("loreto", ctx)).toBe("loreto");
    expect(prayLinkKey("misericordia-plena", ctx)).toBe("misericordia-plena");
  });

  it("reads `rosarium` as today's mysteries and `corona` as the chaplet's form", () => {
    expect(prayLinkKey("rosarium", ctx)).toBe(mysteriesOfDay(ctx.today));
    expect(prayLinkKey("corona", ctx)).toBe("misericordia");
    expect(prayLinkKey("corona", { ...ctx, chapletFull: true })).toBe("misericordia-plena");
    expect(prayLinkKey("corona", { ...ctx, progress: { "misericordia-plena": 5 } })).toBe("misericordia-plena");
  });

  it("reads `continue` as the last unfinished prayer, if there is one", () => {
    expect(prayLinkKey("continue", ctx)).toBeNull();
    expect(prayLinkKey("continue", { ...ctx, progress: { slavny: 3, loreto: 2 } })).toBe("loreto");
    expect(prayLinkKey("continue", { ...ctx, progress: { "plan:gone": 2 } })).toBeNull();
  });

  it("opens nothing for a plan, an unknown or a prototype name", () => {
    expect(prayLinkKey("plan:abc", ctx)).toBeNull();
    expect(prayLinkKey("nonsense", ctx)).toBeNull();
    expect(prayLinkKey("toString", ctx)).toBeNull();
  });
});
