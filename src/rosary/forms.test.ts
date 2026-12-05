import { describe, it, expect } from "vitest";
import { formKey, formOf, formToOpen, isFullForm } from "./forms";
import { buildSequence } from "./navigation";

describe("formToOpen", () => {
  it("follows the switch when neither form has a kept place", () => {
    expect(formToOpen("chaplet", false, [])).toBe("misericordia");
    expect(formToOpen("chaplet", true, ["radostny"])).toBe("misericordia-plena");
    expect(formToOpen("brigit", false, [])).toBe("brigit-brevis");
    expect(formToOpen("brigit", true, ["radostny"])).toBe("brigit");
  });

  it("resumes a kept place in the other form, whatever the switch says", () => {
    expect(formToOpen("chaplet", true, ["misericordia"])).toBe("misericordia");
    expect(formToOpen("chaplet", false, ["misericordia-plena", "slavny"])).toBe("misericordia-plena");
    expect(formToOpen("brigit", false, ["brigit"])).toBe("brigit");
    expect(formToOpen("brigit", true, ["brigit-brevis", "slavny"])).toBe("brigit-brevis");
  });

  it("of two kept places, opens the more recent (later) one", () => {
    expect(formToOpen("chaplet", false, ["misericordia", "misericordia-plena"])).toBe("misericordia-plena");
    expect(formToOpen("chaplet", true, ["misericordia-plena", "misericordia"])).toBe("misericordia");
    expect(formToOpen("brigit", false, ["brigit-brevis", "brigit"])).toBe("brigit");
  });

  it("never mixes up the two prayers' forms", () => {
    expect(formToOpen("brigit", false, ["misericordia-plena"])).toBe("brigit-brevis");
  });
});

describe("formKey, formOf and isFullForm", () => {
  it("name each form", () => {
    expect(formKey("chaplet", true)).toBe("misericordia-plena");
    expect(formKey("brigit", false)).toBe("brigit-brevis");
    expect(formOf("brigit-brevis")).toBe("brigit");
    expect(formOf("misericordia")).toBe("chaplet");
    expect(formOf("radostny")).toBeNull();
    expect(formOf("toString")).toBeNull();
    expect(isFullForm("brigit")).toBe(true);
    expect(isFullForm("misericordia")).toBe(false);
  });
});

describe("St. Bridget's prayers without the optional ones", () => {
  it("are the seven Paters and Aves, each Pater a section", () => {
    const seq = buildSequence("brigit-brevis");
    expect(seq.map((i) => i.label)).toEqual(Array.from({ length: 7 }, () => ["Pater Noster", "Ave María"]).flat());
    expect(seq.filter((i) => i.section).map((i) => i.label)).toEqual(Array(7).fill("Pater Noster"));
  });

  it("leave the full form as it was", () => {
    expect(buildSequence("brigit")).toHaveLength(22);
  });
});
