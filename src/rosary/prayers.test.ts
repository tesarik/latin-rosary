import { describe, it, expect } from "vitest";
import {
  PRAYER_TYPES,
  MYSTERIES,
  getHailMary,
  getHailMaryTr,
  type PrayerType,
  type MysteryKey,
} from "./prayers";
import { PRAYERS } from "./prayers.la";
import { PRAYERS_CS } from "./prayers.cs";
import { PRAYERS_EN } from "./prayers.en";
import { PRAYER_TRANSLATIONS } from "./allTranslations";
import { buildChaplet, buildRosarySequence, sliceLines, type SequenceItem } from "./sequence";
import { CHAPLETS, OTHER_PRAYER_SETS, ORDINARY_PRAYERS, LITANIES } from "./sets";
import { litanyLines, parseLitany } from "./litany";
import { BREAK, segments, stripBreaks } from "./breaks";
import { SUPPORTED_LOCALES, type Locale } from "./i18n";
import { STATE_VERSION } from "./storage";

// Resolve the displayed text for a sequence item's type. HAIL_MARY has no
// PRAYERS entry — its text is assembled by getHailMary(Tr) — and CUSTOM (a
// user's own prayer in a plan) carries its text on the item; no registry set
// contains one, so it resolves to nothing here.
const latinText = (type: PrayerType): string =>
  type === PRAYER_TYPES.HAIL_MARY ? getHailMary(undefined).after
  : type === PRAYER_TYPES.CUSTOM ? ""
  : PRAYERS[type];
const translatedText = (locale: Locale, type: PrayerType): string =>
  type === PRAYER_TYPES.HAIL_MARY ? getHailMaryTr(locale, undefined).after
  : type === PRAYER_TYPES.CUSTOM ? ""
  : PRAYER_TRANSLATIONS[locale][type];

// Every sequence the app can build, flattened to its items.
function allSequences(): { label: string; seq: SequenceItem[] }[] {
  const out: { label: string; seq: SequenceItem[] }[] = [];
  for (const key of Object.keys(MYSTERIES) as MysteryKey[]) {
    out.push({ label: `rosary:${key}`, seq: buildRosarySequence(MYSTERIES[key]) });
  }
  for (const [key, set] of Object.entries(CHAPLETS)) {
    out.push({ label: `chaplet:${key}`, seq: set.build() });
  }
  for (const [key, set] of Object.entries(OTHER_PRAYER_SETS)) {
    out.push({ label: `linear:${key}`, seq: set.build() });
  }
  for (const [key, set] of Object.entries(ORDINARY_PRAYERS)) {
    out.push({ label: `ordinary:${key}`, seq: set.build() });
  }
  for (const [key, set] of Object.entries(LITANIES)) {
    out.push({ label: `litany:${key}`, seq: set.build() });
  }
  return out;
}

describe("prayer text tables", () => {
  it("every translation table exposes exactly the Latin keys", () => {
    const latin = Object.keys(PRAYERS).sort();
    expect(Object.keys(PRAYERS_CS).sort()).toEqual(latin);
    expect(Object.keys(PRAYERS_EN).sort()).toEqual(latin);
  });

  it("PRAYER_TRANSLATIONS covers every supported locale", () => {
    expect(Object.keys(PRAYER_TRANSLATIONS).sort()).toEqual([...SUPPORTED_LOCALES].sort());
  });

  it("no prayer text is empty", () => {
    for (const [type, text] of Object.entries(PRAYERS)) {
      expect(text.trim(), `Latin ${type}`).not.toBe("");
    }
    for (const locale of SUPPORTED_LOCALES) {
      for (const [type, text] of Object.entries(PRAYER_TRANSLATIONS[locale])) {
        expect(text.trim(), `${locale} ${type}`).not.toBe("");
      }
    }
  });
});

describe("every prayer in every set resolves to Latin + a text in every locale", () => {
  for (const { label, seq } of allSequences()) {
    it(label, () => {
      expect(seq.length).toBeGreaterThan(0);
      // A section of a longer text must be non-empty on its own, too.
      const cut = (text: string | undefined, item: SequenceItem) =>
        text !== undefined && item.lines ? sliceLines(text, item.lines) : text;
      for (const item of seq) {
        expect(cut(latinText(item.type), item)?.trim(), `${label} → ${item.section ?? item.type} (la)`).toBeTruthy();
        for (const locale of SUPPORTED_LOCALES) {
          expect(
            cut(translatedText(locale, item.type), item)?.trim(),
            `${label} → ${item.section ?? item.type} (${locale})`
          ).toBeTruthy();
        }
      }
    });
  }
});

describe("display names", () => {
  const registries = {
    mystery: MYSTERIES,
    chaplet: CHAPLETS,
    linear: OTHER_PRAYER_SETS,
    ordinary: ORDINARY_PRAYERS,
    litany: LITANIES,
  };

  it("every prayer set has a localized name in every locale", () => {
    for (const [group, registry] of Object.entries(registries)) {
      for (const [key, set] of Object.entries(registry)) {
        for (const locale of SUPPORTED_LOCALES) {
          expect(set.nameTr[locale]?.trim(), `${group}:${key} (${locale})`).toBeTruthy();
        }
      }
    }
  });

  it("every mystery set has five clauses in every locale", () => {
    for (const key of Object.keys(MYSTERIES) as MysteryKey[]) {
      for (const locale of SUPPORTED_LOCALES) {
        const clauses = MYSTERIES[key].mysteriesTr[locale];
        expect(clauses.length, `${key} (${locale})`).toBe(5);
        for (const c of clauses) expect(c.trim(), `${key} (${locale})`).toBeTruthy();
      }
    }
  });
});

describe("rosary sequence structure", () => {
  // The label chip names the decade from `decade`, so every prayer of a
  // decade — not just its Ave Marías — must carry it, and nothing else may.
  it("stamps each decade's 13 prayers with its number, and only those", () => {
    const seq = buildRosarySequence(MYSTERIES.radostny);
    for (let d = 0; d < 5; d++) {
      const items = seq.filter((i) => i.decade === d);
      expect(items.length, `decade ${d}`).toBe(13);
      expect(items.map((i) => i.type)).toEqual([
        PRAYER_TYPES.OUR_FATHER,
        ...Array(10).fill(PRAYER_TYPES.HAIL_MARY),
        PRAYER_TYPES.GLORY_BE,
        PRAYER_TYPES.FATIMA,
      ]);
    }
    expect(seq.filter((i) => i.decade === undefined).length).toBe(74 - 65);
  });

  const seq = buildRosarySequence(MYSTERIES.radostny);

  it("is 74 steps", () => {
    expect(seq.length).toBe(74);
  });

  it("bead IDs match the RosaryBeads layout exactly and are unique", () => {
    const expected = new Set<string>([
      "tail-creed", "tail-of", "tail-hm-0", "tail-hm-1", "tail-hm-2",
    ]);
    for (let d = 0; d < 5; d++) {
      expected.add(`ring-of-${d}`);
      for (let h = 0; h < 10; h++) expected.add(`ring-hm-${d}-${h}`);
    }

    const beadIds = seq.map((s) => s.beadId).filter((b): b is string => !!b);
    expect(new Set(beadIds).size, "bead IDs are unique").toBe(beadIds.length);
    expect(new Set(beadIds)).toEqual(expected);
  });
});

describe("chaplet of Divine Mercy", () => {
  const core = buildChaplet(false);
  const full = buildChaplet(true);

  it("is 63 steps, or 69 with the optional prayers", () => {
    expect(core.length).toBe(63);
    expect(full.length).toBe(69);
  });

  it("adds only the optional prayers, around an unchanged core", () => {
    const optional = new Set<PrayerType>([
      PRAYER_TYPES.CHAPLET_OPENING, PRAYER_TYPES.CHAPLET_BLOOD_WATER,
      PRAYER_TYPES.CHAPLET_CLOSING, PRAYER_TYPES.CHAPLET_TRUST,
    ]);
    expect(core.some((i) => optional.has(i.type))).toBe(false);
    expect(full.filter((i) => !optional.has(i.type))).toEqual(core);
  });

  it("has five decades of Pater ætérne + ten Pro dolorósa, counted 1–10", () => {
    for (let d = 0; d < 5; d++) {
      const items = core.filter((i) => i.decade === d);
      expect(items.map((i) => i.type)).toEqual([
        PRAYER_TYPES.CHAPLET_ETERNAL_FATHER,
        ...Array(10).fill(PRAYER_TYPES.CHAPLET_PASSION),
      ]);
      expect(items.slice(1).map((i) => i.num)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    }
  });

  it("uses the rosary's bead IDs, once each, leaving two tail beads blank", () => {
    const rosaryBeads = new Set(buildRosarySequence(MYSTERIES.radostny).map((i) => i.beadId).filter(Boolean));
    for (const seq of [core, full]) {
      const beadIds = seq.map((i) => i.beadId).filter((b): b is string => !!b);
      expect(new Set(beadIds).size).toBe(beadIds.length);
      for (const b of beadIds) expect(rosaryBeads.has(b), b).toBe(true);
      expect(beadIds.length).toBe(rosaryBeads.size - 2);
    }
  });
});

describe("St. Joseph's seven sorrows and joys", () => {
  const seq = OTHER_PRAYER_SETS.ioseph.build();

  it("is seven headings over a Pater, each with an Ave and a Glória, then Vírginum custos", () => {
    expect(seq.length).toBe(22);
    expect(seq.filter((i) => i.section).length).toBe(8);
    for (let n = 0; n < 7; n++) {
      const [heading, ave, gloria] = seq.slice(n * 3, n * 3 + 3);
      expect(heading!.section).toBeTruthy();
      expect(latinText(heading!.type)).toMatch(/^\{r\}[IVX]+\. .+\{\/r\}\n\nPater noster/);
      for (const locale of SUPPORTED_LOCALES) expect(translatedText(locale, heading!.type)).toMatch(/^\{r\}[IVX]+\. /);
      expect([ave!.type, gloria!.type]).toEqual([PRAYER_TYPES.HAIL_MARY, PRAYER_TYPES.GLORY_BE]);
      expect(ave!.section ?? gloria!.section).toBeUndefined();
    }
    expect(seq[21]!.type).toBe(PRAYER_TYPES.IOSEPH_VIRGINUM_CUSTOS);
  });
});

describe("the Way of the Cross", () => {
  const seq = OTHER_PRAYER_SETS.via_crucis.build();

  it("is fourteen stations, each with a Pater, an Ave, the Miserére and a stanza, the whole Stabat Mater in order", () => {
    expect(seq.length).toBe(76);
    const stations = seq.filter((i) => /^Statio /.test(i.section ?? ""));
    expect(stations.map((i) => i.label)).toEqual(["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV"].map((n) => `Statio ${n}`));
    const stanzas = seq.filter((i) => i.type === PRAYER_TYPES.STABAT_MATER).map((i) => i.lines!);
    expect(stanzas.map((l) => l[0])).toEqual([...Array(15).keys()].map((k) => k * 4));
    expect(stanzas.at(-1)![1]).toBe(latinText(PRAYER_TYPES.STABAT_MATER).split("\n").length);
    for (const locale of SUPPORTED_LOCALES)
      expect(translatedText(locale, PRAYER_TYPES.STABAT_MATER).split("\n").length).toBe(latinText(PRAYER_TYPES.STABAT_MATER).split("\n").length);
  });
});

describe("the Fifteen Prayers of St. Bridget", () => {
  const seq = OTHER_PRAYER_SETS.brigit_xv.build();

  it("is fifteen prayers, each with a Pater and an Ave, then the closing prayer", () => {
    expect(seq.length).toBe(46);
    expect(seq.filter((i) => i.section).length).toBe(16);
    for (let n = 0; n < 15; n++) {
      const [prayer, pater, ave] = seq.slice(n * 3, n * 3 + 3);
      expect(prayer!.section).toBeTruthy();
      expect([pater!.type, ave!.type]).toEqual([PRAYER_TYPES.OUR_FATHER, PRAYER_TYPES.HAIL_MARY]);
      expect(pater!.section ?? ave!.section).toBeUndefined();
    }
    expect(seq[45]!.type).toBe(PRAYER_TYPES.BRIGIT_XV_CONCLUSIO);
  });

  it("keeps the Latin's paragraphs in every language, so they pair under each other", () => {
    for (const item of seq.filter((i) => i.section)) {
      const paras = latinText(item.type).split("\n\n").length;
      for (const locale of SUPPORTED_LOCALES) expect([item.label, locale, translatedText(locale, item.type).split("\n\n").length]).toEqual([item.label, locale, paras]);
    }
  });
});

describe("the Chaplet of the Holy Spirit", () => {
  const seq = OTHER_PRAYER_SETS.spiritus.build();

  it("is the opening, the Veni Creator, five mysteries of Pater, Ave and seven Glórias, then the Creed", () => {
    expect(seq.length).toBe(53);
    expect(seq.filter((i) => i.section).map((i) => i.section)).toEqual(
      ["Inítium", "Veni, Creátor", "Mystérium I", "Mystérium II", "Mystérium III", "Mystérium IV", "Mystérium V", "Credo"]);
    for (let n = 0; n < 5; n++) {
      const block = seq.slice(2 + n * 10, 12 + n * 10);
      expect(block[0]!.section).toBe(`Mystérium ${["I", "II", "III", "IV", "V"][n]}`);
      expect(block.slice(1).map((i) => i.type)).toEqual(
        [PRAYER_TYPES.OUR_FATHER, PRAYER_TYPES.HAIL_MARY, ...Array(7).fill(PRAYER_TYPES.GLORY_BE)]);
      expect(block.slice(1).every((i) => !i.section)).toBe(true);
    }
    expect(seq[52]!.type).toBe(PRAYER_TYPES.CREED);
  });

  it("keeps each mystery's heading, meditation and exercise in every language", () => {
    for (const t of [PRAYER_TYPES.CORONA_SS_1, PRAYER_TYPES.CORONA_SS_5]) {
      expect(latinText(t)!.split("\n\n").length).toBe(3);
      for (const locale of SUPPORTED_LOCALES) expect(translatedText(locale, t)!.split("\n\n").length, locale).toBe(3);
    }
  });
});

describe("the Raccolta chaplets", () => {
  const types = (key: keyof typeof OTHER_PRAYER_SETS) => OTHER_PRAYER_SETS[key].build().map((i) => i.type);
  const count = (key: keyof typeof OTHER_PRAYER_SETS, type: string) => types(key).filter((t) => t === type).length;
  const sections = (key: keyof typeof OTHER_PRAYER_SETS) =>
    OTHER_PRAYER_SETS[key].build().filter((i) => i.section).map((i) => i.section);

  it("gives St. Michael's nine choirs a Pater and three Aves, then four Paters", () => {
    expect(types("angelica").length).toBe(52);
    expect(count("angelica", PRAYER_TYPES.OUR_FATHER)).toBe(13);
    expect(count("angelica", PRAYER_TYPES.HAIL_MARY)).toBe(27);
    expect(sections("angelica")).toHaveLength(13);
  });

  it("gives the Seven Sorrows a Pater and seven Aves each, and three Aves for the tears", () => {
    expect(types("septem_dolores").length).toBe(69);
    expect(count("septem_dolores", PRAYER_TYPES.OUR_FATHER)).toBe(7);
    expect(count("septem_dolores", PRAYER_TYPES.HAIL_MARY)).toBe(52);
    expect(sections("septem_dolores")).toEqual(["Inítium", "Prophétia Simeónis", "Fuga in Ægýptum", "Iesus amíssus",
      "Via Crucis", "Crucifíxio", "Deposítio", "Sepultúra", "Lácrimæ", "Orémus"]);
  });

  it("counts 33 Paters in the Precious Blood, a Glória and Te ergo after each mystery", () => {
    expect(types("sanguis").length).toBe(57);
    expect(count("sanguis", PRAYER_TYPES.OUR_FATHER)).toBe(33);
    expect(count("sanguis", PRAYER_TYPES.GLORY_BE)).toBe(7);
    expect(count("sanguis", PRAYER_TYPES.CORONA_SANG_TE_ERGO)).toBe(7);
  });

  it("gives each of the Sacred Heart's five considerations a Pater, five Glórias and the aspiration", () => {
    expect(types("cor_iesu").length).toBe(43);
    expect(count("cor_iesu", PRAYER_TYPES.GLORY_BE)).toBe(25);
    expect(count("cor_iesu", PRAYER_TYPES.CORONA_COR_IACULATORIA)).toBe(5);
  });

  it("never makes a counted Ave or Glória a section, so the strand keeps one bead per part", () => {
    const counted: string[] = [PRAYER_TYPES.HAIL_MARY, PRAYER_TYPES.GLORY_BE];
    for (const key of ["angelica", "septem_dolores", "sanguis", "cor_iesu"] as const) {
      expect(OTHER_PRAYER_SETS[key].build().filter((i) => i.section && counted.includes(i.type)), key).toEqual([]);
    }
  });
});

describe("prayers for the dead", () => {
  it("cuts De profúndis into psalm, versicles and collect in every language", () => {
    const n = PRAYERS[PRAYER_TYPES.DE_PROFUNDIS].split("\n").length;
    for (const locale of SUPPORTED_LOCALES) {
      expect(translatedText(locale, PRAYER_TYPES.DE_PROFUNDIS).split("\n").length, locale).toBe(n);
    }
    const parts = OTHER_PRAYER_SETS.defuncti.build().filter((i) => i.lines);
    expect(parts.map((i) => sliceLines(latinText(i.type), i.lines!).split("\n")[0])).toEqual([
      expect.stringMatching(/^De profúndis/),
      expect.stringMatching(/^℣ Réquiem/),
      "Orémus.",
    ]);
  });
});

describe("Ordo Missæ", () => {
  it("steps through the Mass in order, one section per part, the Creed after the Glória", () => {
    const seq = OTHER_PRAYER_SETS.ordo_missae.build();
    expect(seq.map((i) => i.section)).toEqual([
      "Iúdica me", "Confíteor", "Kýrie", "Glória", "Credo", "Sursum corda", "Sanctus",
      "Agnus Dei", "Ante Communiónem", "Dómine, non sum dignus", "Post Communiónem",
    ]);
    expect(seq.map((i) => i.type)).toEqual([
      "iudica_me", "confiteor", "kyrie", "gloria_in_excelsis", "symbolum_nicenum", "praefatio_dialog", "sanctus",
      "agnus_dei", "ante_communionem", "domine_non_sum_dignus", "post_communionem",
    ].map((k) => ORDINARY_PRAYERS[k as keyof typeof ORDINARY_PRAYERS].build()[0]!.type));
  });
});

describe("ordinary prayers", () => {
  it("each builds exactly one step", () => {
    for (const [key, set] of Object.entries(ORDINARY_PRAYERS)) {
      expect(set.build().length, key).toBe(1);
    }
  });

  it("each has a non-empty name", () => {
    for (const [key, set] of Object.entries(ORDINARY_PRAYERS)) {
      expect(set.name.trim(), key).toBeTruthy();
    }
  });
});

describe("persistence", () => {
  it("STATE_VERSION is a positive integer", () => {
    expect(Number.isInteger(STATE_VERSION)).toBe(true);
    expect(STATE_VERSION).toBeGreaterThan(0);
  });
});

// Litanies are cut into sections by line number, once, for every language — so
// every translation must keep the Latin's line structure exactly.
describe("litany sections", () => {
  for (const [key, set] of Object.entries(LITANIES)) {
    const seq = set.build();
    const ranged = seq.filter((i) => i.lines);
    if (ranged.length === 0) continue;

    it(`${key}: every translation has the Latin's line count`, () => {
      const type = ranged[0]!.type;
      const n = PRAYERS[type as keyof typeof PRAYERS].split("\n").length;
      for (const locale of SUPPORTED_LOCALES) {
        expect(translatedText(locale, type)!.split("\n").length, locale).toBe(n);
      }
    });

    it(`${key}: sections are contiguous, start at line 0 and cover the text`, () => {
      expect(seq.every((i) => i.lines && i.section)).toBe(true);
      expect(seq[0]!.lines![0]).toBe(0);
      for (let i = 1; i < seq.length; i++) expect(seq[i]!.lines![0]).toBe(seq[i - 1]!.lines![1]);
      expect(seq.length).toBeGreaterThan(1);
    });
  }
});

describe("litany responses", () => {
  const runsOf = (type: PrayerType, locale?: Locale) =>
    parseLitany(locale ? translatedText(locale, type)! : PRAYERS[type as keyof typeof PRAYERS]).filter((b) => b.kind === "run");

  it("groups the Loreto invocations under one response in every language", () => {
    expect(runsOf(PRAYER_TYPES.LITANY_LORETO).map((r) => r.kind === "run" && r.response)).toEqual(["miserére nobis", "ora pro nobis"]);
    expect(runsOf(PRAYER_TYPES.LITANY_LORETO, "cs").map((r) => r.kind === "run" && r.response)).toEqual(["smiluj se nad námi", "oroduj za nás"]);
    expect(runsOf(PRAYER_TYPES.LITANY_LORETO, "en").map((r) => r.kind === "run" && r.response)).toEqual(["have mercy on us", "pray for us"]);
  });

  it("strips the response from every line of a run", () => {
    const run = runsOf(PRAYER_TYPES.LITANY_LORETO)[1]!;
    expect(run.kind === "run" && run.invocations[0]).toBe("Sancta María");
    expect(run.kind === "run" && run.invocations.every((i) => !i.includes("ora pro nobis"))).toBe(true);
  });

  it("keeps a lone response inline: the Agnus Dei and Propítius esto", () => {
    const blocks = parseLitany(PRAYERS[PRAYER_TYPES.LITANY_HOLY_NAME]);
    const singles = blocks.filter((b) => b.kind === "single").map((b) => b.kind === "single" && b.invocation);
    expect(singles).toContain("Propítius esto,");
    expect(singles.filter((s) => s && s.startsWith("Agnus Dei")).length).toBe(3);
  });

  // The Litany of the Saints alternates "ora" (one saint) and "oráte" (a
  // group); both are one response, so each section gets a single band.
  it("treats ora / oráte as one response: one band per saints' section", () => {
    for (const [locale, label] of [[undefined, "ora(te) pro nobis"], ["cs", "oroduj(te) za nás"]] as const) {
      const text = locale ? translatedText(locale, PRAYER_TYPES.LITANY_SAINTS_MARTYRS)! : PRAYERS[PRAYER_TYPES.LITANY_SAINTS_MARTYRS];
      const blocks = parseLitany(text).filter((b) => b.kind !== "blank");
      expect(blocks.length, locale ?? "la").toBe(1);
      expect(blocks[0]!.kind === "run" && blocks[0]!.response, locale ?? "la").toBe(label);
    }
  });

  it("keeps a run of only the singular form labelled as such", () => {
    const blocks = parseLitany(PRAYERS[PRAYER_TYPES.LITANY_SAINTS_LAITY]);
    expect(blocks[0]!.kind === "run" && blocks[0]!.response).toBe("ora pro nobis");
  });

  it("never groups the Kyrie or a versicle", () => {
    const blocks = parseLitany(PRAYERS[PRAYER_TYPES.LITANY_SACRED_HEART]);
    const plain = blocks.filter((b) => b.kind === "plain").map((b) => b.kind === "plain" && b.line);
    expect(plain).toContain("Kýrie, eléison. 2×");
    expect(plain.some((l) => l && l.startsWith("℣"))).toBe(true);
  });

  // Schaller's Czech: "Pane, smiluj se nad námi" is still the Kyrie, and the
  // intercessions answer "tě prosíme, uslyš nás" — one band, not a split at "uslyš nás".
  it("reads Schaller's Czech Litany of the Saints", () => {
    const kyrie = parseLitany(translatedText("cs", PRAYER_TYPES.LITANY_SAINTS_SUPPLICATIO)!);
    expect(kyrie[0]).toEqual({ kind: "plain", line: "Pane, smiluj se nad námi. 2×" });
    const runs = runsOf(PRAYER_TYPES.LITANY_SAINTS_NECESSITIES, "cs");
    expect(runs.map((r) => r.kind === "run" && r.response)).toEqual(["tě prosíme, uslyš nás"]);
  });
});

describe("break points for the Latin with its translation under it", () => {
  const keys = Object.keys(PRAYERS) as (keyof typeof PRAYERS)[];
  const marked = keys.filter((k) => [PRAYERS[k], ...SUPPORTED_LOCALES.map((l) => PRAYER_TRANSLATIONS[l][k])].some((t) => t.includes(BREAK)));

  it("mark the rosary's own prayers", () => {
    for (const k of [PRAYER_TYPES.OUR_FATHER, PRAYER_TYPES.GLORY_BE, PRAYER_TYPES.CREED, PRAYER_TYPES.FATIMA]) expect(marked).toContain(k);
  });

  it("cut every language of a marked prayer into as many pieces", () => {
    for (const k of marked) {
      const n = segments(PRAYERS[k]).length;
      for (const l of SUPPORTED_LOCALES) expect([k, l, segments(PRAYER_TRANSLATIONS[l][k]).length]).toEqual([k, l, n]);
    }
  });

  // A litany pairs line by line under the Latin; a long collect in it would
  // stand as one paragraph over another without them.
  it("cut every long prose line of a litany", () => {
    for (const k of keys.filter((k) => k.startsWith("litany_"))) {
      for (const line of PRAYERS[k].split("\n")) {
        const block = parseLitany(stripBreaks(line))[0];
        if (block?.kind === "plain" && !line.startsWith("℟") && line.length > 130) expect([k, line]).toEqual([k, expect.stringContaining(BREAK)]);
      }
    }
  });

  it("sit right before a word, so removing them leaves the text as it was", () => {
    for (const k of marked) {
      for (const t of [PRAYERS[k], ...SUPPORTED_LOCALES.map((l) => PRAYER_TRANSLATIONS[l][k])]) {
        expect(t).not.toMatch(/\{\/\}\s|[^\s]\{\/\}/);
        expect(stripBreaks(t)).not.toContain(BREAK);
      }
    }
  });
});

// One spelling per word: a Latin word written mid-sentence (lower case) with
// its accent in one prayer and without it in another is a slip, not a source's
// choice — the outside review of November 2026 found a dozen. Capitalized words
// are left out: many printed sources leave an initial capital unaccented
// (Angelus Dómini, Deinde), and ours follow them.
describe("Latin accents", () => {
  const fold = (w: string) => w.replace(/ǽ/g, "æ").normalize("NFD").replace(/\p{Mn}/gu, "");
  const latin = [
    ...Object.values(PRAYERS),
    ...Object.values(MYSTERIES).flatMap((m) => m.mysteries),
  ].join("\n").replace(/\{\/?r\}|\{\/\}/g, " ");

  it("spells each lower-case word one way", () => {
    const forms = new Map<string, Set<string>>();
    for (const w of latin.match(/\p{L}+/gu) ?? []) {
      if (w[0] !== w[0]!.toLowerCase()) continue;
      const k = fold(w);
      if (!forms.has(k)) forms.set(k, new Set());
      forms.get(k)!.add(w);
    }
    const mixed = [...forms.values()].filter((s) => s.size > 1).map((s) => [...s].join("/"));
    expect(mixed).toEqual([]);
  });
});

describe("litany lines", () => {
  it("give one entry per line of the text, in every language", () => {
    for (const k of (Object.keys(PRAYERS) as (keyof typeof PRAYERS)[]).filter((k) => k.startsWith("litany_"))) {
      for (const text of [PRAYERS[k], ...SUPPORTED_LOCALES.map((l) => PRAYER_TRANSLATIONS[l][k])]) {
        expect([k, litanyLines(parseLitany(stripBreaks(text))).length]).toEqual([k, text.split("\n").length]);
      }
    }
  });
});
