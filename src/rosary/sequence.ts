import { MYSTERIES, PRAYER_TYPES, type Localized, type MysteryKey, type MysterySet, type PrayerType } from "./prayers";
import { roman } from "./roman";

// How every prayer set is built as a sequence of steps. A rosary-like set
// stamps its bead-bearing items with a `beadId` (RosaryBeads finds beads by
// it, never by index); a linear set marks the steps that get a large,
// tappable bead with a `section`, and cuts longer texts by `lines`. The
// registries that name these builders are in sets.ts. Changing a sequence's
// structure means bumping STATE_VERSION (storage.ts).

export type SequenceItem = {
  type: PrayerType;
  label: string;
  beadId?: string;
  mystery?: string;
  // The same clause in each UI language; the card picks the active one.
  mysteryTr?: Localized;
  // The decade (0–4) a rosary item belongs to: its Pater Noster, ten Ave
  // Marías, Gloria Patri and Fatima prayer. Unset outside the decades.
  decade?: number;
  // In the full rosary of fifteen decades, the mystery set a decade belongs
  // to: its `decade` counts within that set (0–4), so the chip and the
  // fruits read it as they do in a single set (its beads, on the ring of
  // fifteen decades, are numbered on: `ring-of-5` is the sorrowful first).
  part?: MysteryKey;
  num?: number;
  // Section name for linear (non-rosary) prayer sets — drives the segmented
  // stepper shown above the prayer card. Rosary items leave this unset.
  section?: string;
  // For one section of a longer text: the [start, end) line range to show.
  // Line-based, so one range serves every language (see sliceLines).
  lines?: readonly [number, number];
  // A user's own prayer (type CUSTOM): its text, and optionally a second
  // version that the language button switches to.
  custom?: { text: string; textTr?: string };
};

// The [start, end) lines of a text, without the blank spacer lines a section
// boundary leaves at either edge.
export function sliceLines(text: string, [start, end]: readonly [number, number]): string {
  const lines = text.split("\n").slice(start, end);
  while (lines.length > 0 && lines[0]!.trim() === "") lines.shift();
  while (lines.length > 0 && lines[lines.length - 1]!.trim() === "") lines.pop();
  return lines.join("\n");
}

// Rosary structure (74 positions total):
//   Opening (7): Sign of Cross + Creed + Pater Noster + 3 Ave Marias + Gloria Patri
//   5 decades (5 * 13 = 65): Pater Noster + 10 Ave Marias + Gloria Patri + Fatima
//   Closing (2): Salve Regina + Sign of Cross
//
// Bead IDs link sequence items to bead positions in the SVG (see RosaryBeads).
// Items without a beadId have no bead — the Sign of the Cross uses the cross
// glyph; Gloria Patri / Fatima / Salve Regina are "said at the junction".
export function buildRosarySequence(mysterySet: MysterySet, opts: SequenceOptions = {}): SequenceItem[] {
  const seq = rosaryOpening(opts);
  seq.push(...decades(mysterySet));
  seq.push(...rosaryClosing());
  return seq;
}

// The full rosary, the Marian psalter of 150 Aves: one opening, the joyful,
// sorrowful and glorious decades in turn, one closing. 7 + 15 × 13 + 2 = 204
// steps, on a ring of fifteen decades (`ring-of-0` … `ring-of-14`).
export function buildFullRosary(opts: SequenceOptions = {}): SequenceItem[] {
  const seq = rosaryOpening(opts);
  (["radostny", "bolestny", "slavny"] as const).forEach((part, i) => seq.push(...decades(MYSTERIES[part], part, i * 5)));
  seq.push(...rosaryClosing());
  return seq;
}

// How a set is built where the user may choose: `rosaryFull` adds the
// rosary's optional opening prayers (the switch on its first step, the
// `ruzenec_rosary_full` preference in prefs.ts), two more steps after the Sign
// of the Cross. The rosary keeps its keys either way, so every caller that
// counts a rosary's steps — the session check included — must pass the same
// options; when the switch changes, Rosary moves the places kept in a rosary
// by ROSARY_OPENING_EXTRA.
export type SequenceOptions = { rosaryFull?: boolean };
export const ROSARY_OPENING_EXTRA = 2;

function rosaryOpening({ rosaryFull = false }: SequenceOptions): SequenceItem[] {
  const seq: SequenceItem[] = [];
  seq.push({ type: PRAYER_TYPES.SIGN_OF_CROSS, label: "Signum Crucis" });
  if (rosaryFull) {
    seq.push({ type: PRAYER_TYPES.ROSARY_APERI,   label: "Dómine, lábia mea" });
    seq.push({ type: PRAYER_TYPES.ROSARY_DIGNARE, label: "Dignáre me" });
  }
  seq.push({ type: PRAYER_TYPES.CREED,        label: "Credo",        beadId: "tail-creed" });
  seq.push({ type: PRAYER_TYPES.OUR_FATHER,   label: "Pater Noster", beadId: "tail-of" });
  seq.push({ type: PRAYER_TYPES.HAIL_MARY,    label: "Ave María", mystery: "qui adaúgeat nobis fidem",      mysteryTr: { cs: "který v nás rozmnožuje víru",  en: "who may increase our faith" },     beadId: "tail-hm-0" });
  seq.push({ type: PRAYER_TYPES.HAIL_MARY,    label: "Ave María", mystery: "qui corróboret nobis spem",     mysteryTr: { cs: "který v nás posiluje naději", en: "who may strengthen our hope" },    beadId: "tail-hm-1" });
  seq.push({ type: PRAYER_TYPES.HAIL_MARY,    label: "Ave María", mystery: "qui perfíciat nobis caritátem", mysteryTr: { cs: "který v nás zdokonaluje lásku", en: "who may perfect our charity" },   beadId: "tail-hm-2" });
  seq.push({ type: PRAYER_TYPES.GLORY_BE,     label: "Glória Patri" });
  return seq;
}

// Five decades of a mystery set: Pater Noster, ten Ave Marías with the
// mystery, Gloria Patri and the Fatima prayer. `ring` is where its first
// decade sits on the bead ring (0, or 5 and 10 in the full rosary).
function decades(mysterySet: MysterySet, part?: MysteryKey, ring = 0): SequenceItem[] {
  const seq: SequenceItem[] = [];
  const of = part ? { part } : {};
  for (let d = 0; d < 5; d++) {
    seq.push({ type: PRAYER_TYPES.OUR_FATHER, label: "Pater Noster", decade: d, ...of, beadId: `ring-of-${ring + d}` });
    for (let h = 1; h <= 10; h++) {
      seq.push({
        type: PRAYER_TYPES.HAIL_MARY,
        label: "Ave María",
        decade: d,
        ...of,
        num: h,
        mystery: mysterySet.mysteries[d],
        mysteryTr: {
          cs: mysterySet.mysteriesTr.cs[d]!,
          en: mysterySet.mysteriesTr.en[d]!,
        },
        beadId: `ring-hm-${ring + d}-${h - 1}`,
      });
    }
    seq.push({ type: PRAYER_TYPES.GLORY_BE, label: "Glória Patri", decade: d, ...of });
    seq.push({ type: PRAYER_TYPES.FATIMA,   label: "O mi Iesu",    decade: d, ...of });
  }
  return seq;
}

function rosaryClosing(): SequenceItem[] {
  return [
    { type: PRAYER_TYPES.SALVE_REGINA,  label: "Salve Regína" },
    { type: PRAYER_TYPES.SIGN_OF_CROSS, label: "Signum Crucis" },
  ];
}

// Chaplet of Divine Mercy, prayed on the rosary's beads (Diary of St. Faustina
// 476): the Sign of the Cross, the Pater Noster, Ave María and Credo on the
// tail, five decades of one Pater ætérne (the large bead) and ten Pro dolorósa
// (the small ones), then Sanctus Deus three times at the junction. Same
// beadIds as the rosary, so RosaryBeads draws it unchanged; the tail's Credo
// bead and its third Ave bead have nothing to say and stay blank.
//
// `full` adds the optional prayers: Expirásti, Iesu and three O Sanguis et
// Aqua after the Sign of the Cross, the Ætérne Deus collect and Iesu, in te
// confído after the Sanctus Deus. 63 steps, or 69 with them.
export function buildChaplet(full: boolean): SequenceItem[] {
  const seq: SequenceItem[] = [];
  seq.push({ type: PRAYER_TYPES.SIGN_OF_CROSS, label: "Signum Crucis" });
  if (full) {
    seq.push({ type: PRAYER_TYPES.CHAPLET_OPENING, label: "Expirásti, Iesu" });
    for (let i = 0; i < 3; i++) seq.push({ type: PRAYER_TYPES.CHAPLET_BLOOD_WATER, label: "O Sanguis et Aqua" });
  }
  seq.push({ type: PRAYER_TYPES.OUR_FATHER, label: "Pater Noster", beadId: "tail-of" });
  seq.push({ type: PRAYER_TYPES.HAIL_MARY,  label: "Ave María",    beadId: "tail-hm-0" });
  seq.push({ type: PRAYER_TYPES.CREED,      label: "Credo",        beadId: "tail-hm-1" });

  for (let d = 0; d < 5; d++) {
    seq.push({ type: PRAYER_TYPES.CHAPLET_ETERNAL_FATHER, label: "Pater ætérne", decade: d, beadId: `ring-of-${d}` });
    for (let h = 1; h <= 10; h++) {
      seq.push({ type: PRAYER_TYPES.CHAPLET_PASSION, label: "Pro dolorósa", decade: d, num: h, beadId: `ring-hm-${d}-${h - 1}` });
    }
  }

  for (let i = 0; i < 3; i++) seq.push({ type: PRAYER_TYPES.CHAPLET_TRISAGION, label: "Sanctus Deus" });
  if (full) {
    seq.push({ type: PRAYER_TYPES.CHAPLET_CLOSING, label: "Ætérne Deus" });
    seq.push({ type: PRAYER_TYPES.CHAPLET_TRUST,   label: "Iesu, in te confído" });
  }
  seq.push({ type: PRAYER_TYPES.SIGN_OF_CROSS, label: "Signum Crucis" });
  return seq;
}

// Section labels for the Leonine post-Mass prayers. These drive the circular
// stepper above the prayer card; tap a node to jump to its first step.
const LEO_SECTIONS = {
  AVE: "Ave María",
  SALVE: "Salve Regína",
  OREMUS: "Orémus",
  MICHAEL: "S. Míchael",
  COR_IESU: "Cor Iesu",
} as const;

// Orationes Leonis XIII — 9 steps across 5 sections. Linear, no beads, no
// per-prayer counters. Source: orationes-leonis-xiii.pdf.
export function buildLeoninePrayers(): SequenceItem[] {
  const seq: SequenceItem[] = [];
  for (let i = 0; i < 3; i++) {
    seq.push({ type: PRAYER_TYPES.HAIL_MARY, label: "Ave María", section: LEO_SECTIONS.AVE });
  }
  seq.push({ type: PRAYER_TYPES.SALVE_REGINA_LEONINE, label: "Salve Regína", section: LEO_SECTIONS.SALVE });
  seq.push({ type: PRAYER_TYPES.LEONINE_OREMUS,       label: "Orémus",       section: LEO_SECTIONS.OREMUS });
  seq.push({ type: PRAYER_TYPES.ST_MICHAEL,           label: "Sancte Míchael", section: LEO_SECTIONS.MICHAEL });
  for (let i = 0; i < 3; i++) {
    seq.push({ type: PRAYER_TYPES.COR_IESU, label: "Cor Iesu", section: LEO_SECTIONS.COR_IESU });
  }
  return seq;
}

// Seven Prayers of St. Bridget — the seven sheddings of the Precious Blood.
// Each shedding's ring node is anchored on its meditation prayer (the only
// sectioned item); the Pater Noster + Ave María that follow are unsectioned
// sub-steps, so the circular stepper stays at 8 nodes (opening + 7) instead of
// 22. The short `section` is the ring-pill label; the fuller `label` shows in
// the card's label chip. While on a Pater/Ave sub-step no ring node is the
// "active" one — its shedding node reads as already traversed, which is fine.
const BRIGIT_PRAYERS = [
  { type: PRAYER_TYPES.BRIGIT_CIRCUMCISION, section: "Circumcísio", label: "In Circumcisióne" },
  { type: PRAYER_TYPES.BRIGIT_AGONY,        section: "Agónia",      label: "In Agónia in Horto" },
  { type: PRAYER_TYPES.BRIGIT_SCOURGING,    section: "Flagellátio", label: "In Flagellatióne" },
  { type: PRAYER_TYPES.BRIGIT_THORNS,       section: "Spinæ",       label: "In Coronatióne Spinárum" },
  { type: PRAYER_TYPES.BRIGIT_CROSS,        section: "Via Crucis",  label: "In Baiulatióne Crucis" },
  { type: PRAYER_TYPES.BRIGIT_CRUCIFIXION,  section: "Crucifíxio",  label: "In Crucifixióne" },
  { type: PRAYER_TYPES.BRIGIT_PIERCING,     section: "Láncea",      label: "In Apertióne Láteris" },
] as const;

// In full: the opening prayer + 7 sheddings × (meditation + Pater Noster +
// Ave María) = 22 steps. Linear, no beads. Texts are a translation, not a
// sourced edition (see the note in prayers.la.ts above the BRIGIT_* entries).
// The opening and the meditations are optional: without them the devotion is
// the seven Paters and Aves themselves, 14 steps, each Pater the section of
// its shedding.
export function buildBrigitPrayers(full = true): SequenceItem[] {
  const seq: SequenceItem[] = [];
  if (full) seq.push({ type: PRAYER_TYPES.BRIGIT_OPENING, label: "Inítium", section: "Inítium" });
  for (const p of BRIGIT_PRAYERS) {
    if (full) seq.push({ type: p.type, label: p.label, section: p.section });
    seq.push({ type: PRAYER_TYPES.OUR_FATHER, label: "Pater Noster", ...(full ? {} : { section: p.section }) });
    seq.push({ type: PRAYER_TYPES.HAIL_MARY,  label: "Ave María" });
  }
  return seq;
}

// The Fifteen Prayers of St. Bridget (the year-long devotion): each prayer a
// section, followed by an unsectioned Pater Noster and Ave María, then the
// closing prayer — 46 steps. Like the seven prayers, never in a plan (each
// Pater and Ave would become a bead).
const BRIGIT_XV_ORDINALS = [
  "prima", "secúnda", "tértia", "quarta", "quinta", "sexta", "séptima", "octáva",
  "nona", "décima", "undécima", "duodécima", "décima tértia", "décima quarta", "décima quinta",
] as const;

export function buildBrigitXV(): SequenceItem[] {
  const seq: SequenceItem[] = [];
  BRIGIT_XV_ORDINALS.forEach((ord, i) => {
    const label = `Orátio ${ord}`;
    seq.push({ type: PRAYER_TYPES[`BRIGIT_XV_${i + 1}` as `BRIGIT_XV_${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15}`], label, section: label });
    seq.push({ type: PRAYER_TYPES.OUR_FATHER, label: "Pater Noster" });
    seq.push({ type: PRAYER_TYPES.HAIL_MARY,  label: "Ave María" });
  });
  seq.push({ type: PRAYER_TYPES.BRIGIT_XV_CONCLUSIO, label: "Conclúsio", section: "Conclúsio" });
  return seq;
}

// Via Crucis (the Raccolta's form, see prayers.ts): the opening act of
// contrition; at each station its title and versicle (a section), Pater, Ave,
// Miserére and a stanza of the Stabat Mater, in order (cut by `lines`: three
// lines and a blank a stanza); then the last six stanzas, the collect and a
// Pater, Ave and Glória for the Pope — 76 steps.
const VIA_CRUCIS_STATIONS = 14;
const stanzas = (from: number, to: number): [number, number] => [from * 4, to * 4 - 1];

export function buildViaCrucis(): SequenceItem[] {
  const seq: SequenceItem[] = [{ type: PRAYER_TYPES.CORONA_SS_INITIUM, label: "Inítium", section: "Inítium" }];
  for (let i = 0; i < VIA_CRUCIS_STATIONS; i++) {
    const label = `Statio ${roman(i + 1)}`;
    seq.push({ type: PRAYER_TYPES[`VIA_CRUCIS_${i + 1}` as `VIA_CRUCIS_${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14}`], label, section: label });
    seq.push({ type: PRAYER_TYPES.OUR_FATHER, label: "Pater Noster" });
    seq.push({ type: PRAYER_TYPES.HAIL_MARY, label: "Ave María" });
    seq.push({ type: PRAYER_TYPES.VIA_CRUCIS_MISERERE, label: "Miserére nostri" });
    seq.push({ type: PRAYER_TYPES.STABAT_MATER, label: "Stabat Mater", lines: stanzas(i, i + 1) });
  }
  seq.push({ type: PRAYER_TYPES.STABAT_MATER, label: "Stabat Mater", lines: stanzas(14, 20), section: "Stabat Mater" });
  seq.push({ type: PRAYER_TYPES.VIA_CRUCIS_OREMUS, label: "Orémus", section: "Orémus" });
  seq.push({ type: PRAYER_TYPES.OUR_FATHER, label: "Pater Noster" });
  seq.push({ type: PRAYER_TYPES.HAIL_MARY, label: "Ave María" });
  seq.push({ type: PRAYER_TYPES.GLORY_BE, label: "Glória Patri" });
  return seq;
}

// The Seven Sorrows and Joys of St. Joseph, short form: seven sections, each a
// red heading over its Pater Noster, then an Ave María and a Glória Patri, and
// Vírginum custos to close — 22 steps. As with St. Bridget, only the heading
// step is a section (the strand keeps eight beads); the Ave and Glória are
// unsectioned sub-steps, which is also why plans can't contain it.
const IOSEPH_SECTIONS = [
  { type: PRAYER_TYPES.IOSEPH_1, section: "Núntium Angeli" },
  { type: PRAYER_TYPES.IOSEPH_2, section: "Natívitas" },
  { type: PRAYER_TYPES.IOSEPH_3, section: "Circumcísio" },
  { type: PRAYER_TYPES.IOSEPH_4, section: "Prophétia Simeónis" },
  { type: PRAYER_TYPES.IOSEPH_5, section: "Fuga in Ægýptum" },
  { type: PRAYER_TYPES.IOSEPH_6, section: "Réditus" },
  { type: PRAYER_TYPES.IOSEPH_7, section: "Invéntio in Templo" },
  { type: PRAYER_TYPES.IOSEPH_VIRGINUM_CUSTOS, section: "Vírginum custos" },
] as const;

export function buildIosephPrayers(): SequenceItem[] {
  return IOSEPH_SECTIONS.flatMap(({ type, section }): SequenceItem[] =>
    type === PRAYER_TYPES.IOSEPH_VIRGINUM_CUSTOS
      ? [{ type, label: section, section }]
      : [
          { type, label: section, section },
          { type: PRAYER_TYPES.HAIL_MARY, label: "Ave María" },
          { type: PRAYER_TYPES.GLORY_BE, label: "Glória Patri" },
        ]);
}

// Preces pro defunctis — the prayers for the dead as a set of five: a Pater
// Noster and an Ave María, then De profúndis cut into its psalm, versicles
// and collect by line range (as the litanies are; the translations keep the
// Latin's line structure). Every step is a section, so plans can inline it.
export function buildDefunctiPrayers(): SequenceItem[] {
  const dp = PRAYER_TYPES.DE_PROFUNDIS;
  return [
    { type: PRAYER_TYPES.OUR_FATHER, label: "Pater Noster", section: "Pater Noster" },
    { type: PRAYER_TYPES.HAIL_MARY, label: "Ave María", section: "Ave María" },
    { type: dp, label: "De profúndis", section: "De profúndis", lines: [0, 8] },
    { type: dp, label: "Versículi", section: "Versículi", lines: [8, 17] },
    { type: dp, label: "Orémus", section: "Orémus", lines: [17, 21] },
  ];
}

// Corona Spíritus Sancti — the Chaplet of the Holy Spirit (Preces et pia opera,
// 1929): the sign of the cross with an act of contrition, the Veni Creator with
// its versicle and collect, then five mysteries, each a heading with its
// meditation and exercise, followed by a Pater, an Ave and seven Glórias
// (unsectioned, like St. Bridget's), and the Apostles' Creed to close. 53 steps.
const CORONA_SS_MYSTERIES = [
  PRAYER_TYPES.CORONA_SS_1, PRAYER_TYPES.CORONA_SS_2, PRAYER_TYPES.CORONA_SS_3,
  PRAYER_TYPES.CORONA_SS_4, PRAYER_TYPES.CORONA_SS_5,
] as const;

export function buildCoronaSpiritusSancti(): SequenceItem[] {
  return [
    { type: PRAYER_TYPES.CORONA_SS_INITIUM, label: "Inítium", section: "Inítium" },
    { type: PRAYER_TYPES.CORONA_SS_HYMNUS, label: "Veni, Creátor", section: "Veni, Creátor" },
    ...CORONA_SS_MYSTERIES.flatMap((type, i): SequenceItem[] => [
      { type, label: `Mystérium ${roman(i + 1)}`, section: `Mystérium ${roman(i + 1)}` },
      { type: PRAYER_TYPES.OUR_FATHER, label: "Pater Noster" },
      { type: PRAYER_TYPES.HAIL_MARY, label: "Ave María" },
      ...Array.from({ length: 7 }, (_, g): SequenceItem => ({ type: PRAYER_TYPES.GLORY_BE, label: `Glória Patri ${g + 1}/7` })),
    ]),
    { type: PRAYER_TYPES.CREED, label: "Credo", section: "Credo" },
  ];
}

// The Raccolta chaplets below share one shape: a sectioned heading step, then
// its prayers as unsectioned sub-steps counted in the label ("Ave María 2/3"),
// as St. Bridget's and the Chaplet of the Holy Spirit's are.
function counted(type: SequenceItem["type"], label: string, n: number): SequenceItem[] {
  return Array.from({ length: n }, (_, i): SequenceItem => ({ type, label: n > 1 ? `${label} ${i + 1}/${n}` : label }));
}
const P = PRAYER_TYPES;

// Corona Angélica — St. Michael's chaplet (Raccolta, no. 291): nine
// salutations to the choirs of angels, each with a Pater and three Aves, then
// four Paters (to St. Michael, St. Gabriel, St. Raphael and the guardian
// angel), the antiphon and the collect. 52 steps.
const CORONA_ANG_CHOIRS = [
  [P.CORONA_ANG_1, "Séraphim"], [P.CORONA_ANG_2, "Chérubim"], [P.CORONA_ANG_3, "Throni"],
  [P.CORONA_ANG_4, "Dominatiónes"], [P.CORONA_ANG_5, "Potestátes"], [P.CORONA_ANG_6, "Virtútes"],
  [P.CORONA_ANG_7, "Principátus"], [P.CORONA_ANG_8, "Archángeli"], [P.CORONA_ANG_9, "Angeli"],
] as const;

export function buildCoronaAngelica(): SequenceItem[] {
  return [
    { type: P.CORONA_ANG_INITIUM, label: "Inítium", section: "Inítium" },
    ...CORONA_ANG_CHOIRS.flatMap(([type, choir]): SequenceItem[] => [
      { type, label: choir, section: choir },
      { type: P.OUR_FATHER, label: "Pater Noster" },
      ...counted(P.HAIL_MARY, "Ave María", 3),
    ]),
    { type: P.OUR_FATHER, label: "Pater Noster · S. Míchael", section: "Quattuor Pater" },
    { type: P.OUR_FATHER, label: "Pater Noster · S. Gábriel" },
    { type: P.OUR_FATHER, label: "Pater Noster · S. Ráphael" },
    { type: P.OUR_FATHER, label: "Pater Noster · Angelus Custos" },
    { type: P.CORONA_ANG_ANTIPHONA, label: "Antíphona", section: "Antíphona" },
    { type: P.CORONA_ANG_OREMUS, label: "Orémus", section: "Orémus" },
  ];
}

// Corona Septem Dolórum — the Servite rosary of the Seven Sorrows (Raccolta,
// no. 230): an act of contrition, seven sorrows of a Pater and seven Aves,
// three Aves for Our Lady's tears, and the collect. 69 steps.
const CORONA_DOL_SORROWS = [
  [P.CORONA_DOL_1, "Prophétia Simeónis"], [P.CORONA_DOL_2, "Fuga in Ægýptum"], [P.CORONA_DOL_3, "Iesus amíssus"],
  [P.CORONA_DOL_4, "Via Crucis"], [P.CORONA_DOL_5, "Crucifíxio"], [P.CORONA_DOL_6, "Deposítio"], [P.CORONA_DOL_7, "Sepultúra"],
] as const;

export function buildCoronaSeptemDolorum(): SequenceItem[] {
  return [
    { type: P.CORONA_DOL_INITIUM, label: "Actus contritiónis", section: "Inítium" },
    ...CORONA_DOL_SORROWS.flatMap(([type, sorrow]): SequenceItem[] => [
      { type, label: sorrow, section: sorrow },
      { type: P.OUR_FATHER, label: "Pater Noster" },
      ...counted(P.HAIL_MARY, "Ave María", 7),
    ]),
    { type: P.CORONA_DOL_LACRIMAE, label: "Lácrimæ", section: "Lácrimæ" },
    ...counted(P.HAIL_MARY, "Ave María", 3),
    { type: P.CORONA_DOL_OREMUS, label: "Orémus", section: "Orémus" },
  ];
}

// Corona Pretiosíssimi Sánguinis — the Chaplet of the Precious Blood
// (Raccolta, no. 138): seven mysteries of five Paters and a Glória (three
// Paters in the last, 33 in all for the years of Our Lord's life), each closed
// by the versicle Te ergo; then the prayer and the collect. 57 steps.
const CORONA_SANG_MYSTERIES = [
  P.CORONA_SANG_1, P.CORONA_SANG_2, P.CORONA_SANG_3, P.CORONA_SANG_4,
  P.CORONA_SANG_5, P.CORONA_SANG_6, P.CORONA_SANG_7,
] as const;

export function buildCoronaSanguinis(): SequenceItem[] {
  return [
    { type: P.CORONA_SANG_INITIUM, label: "Inítium", section: "Inítium" },
    ...CORONA_SANG_MYSTERIES.flatMap((type, i): SequenceItem[] => [
      { type, label: `Mystérium ${roman(i + 1)}`, section: `Mystérium ${roman(i + 1)}` },
      ...counted(P.OUR_FATHER, "Pater Noster", i < 6 ? 5 : 3),
      { type: P.GLORY_BE, label: "Glória Patri" },
      { type: P.CORONA_SANG_TE_ERGO, label: "Te ergo" },
    ]),
    { type: P.CORONA_SANG_ORATIO, label: "Orátio", section: "Orátio" },
    { type: P.CORONA_SANG_OREMUS, label: "Orémus", section: "Orémus" },
  ];
}

// Corona Sacratíssimi Cordis Iesu — the little chaplet of the Sacred Heart
// (Raccolta 1878, no. 80): five considerations of the Heart, each with a
// Pater, five Glórias and the aspiration, then a prayer to Our Lady and the
// collect. 43 steps.
const CORONA_COR_HEARTS = [
  [P.CORONA_COR_1, "Cor benígnum"], [P.CORONA_COR_2, "Cor húmile"], [P.CORONA_COR_3, "Cor pátiens"],
  [P.CORONA_COR_4, "Cor mite"], [P.CORONA_COR_5, "Cor generósum"],
] as const;

export function buildCoronaCordis(): SequenceItem[] {
  return [
    { type: P.CORONA_COR_INITIUM, label: "Inítium", section: "Inítium" },
    ...CORONA_COR_HEARTS.flatMap(([type, heart]): SequenceItem[] => [
      { type, label: heart, section: heart },
      { type: P.OUR_FATHER, label: "Pater Noster" },
      ...counted(P.GLORY_BE, "Glória Patri", 5),
      { type: P.CORONA_COR_IACULATORIA, label: "O dulcíssimum Cor" },
    ]),
    { type: P.CORONA_COR_MARIA, label: "Ad Maríam", section: "Ad Maríam" },
    { type: P.CORONA_COR_OREMUS, label: "Orémus", section: "Orémus" },
  ];
}

// The Litany of the Saints, section by section — the source's own five divisions,
// with the saints split into their labelled groups and the long conclusion into
// three parts. The `section` on each item is what the bead strand and the card's
// label chip show; each is one step.
const LITANY_SAINTS_SECTIONS = [
  { type: PRAYER_TYPES.LITANY_SAINTS_SUPPLICATIO, section: "Supplicátio" },
  { type: PRAYER_TYPES.LITANY_SAINTS_MARY,        section: "Sancta María" },
  { type: PRAYER_TYPES.LITANY_SAINTS_PATRIARCHS,  section: "Patriárchæ" },
  { type: PRAYER_TYPES.LITANY_SAINTS_APOSTLES,    section: "Apóstoli" },
  { type: PRAYER_TYPES.LITANY_SAINTS_MARTYRS,     section: "Mártyres" },
  { type: PRAYER_TYPES.LITANY_SAINTS_BISHOPS,     section: "Epíscopi" },
  { type: PRAYER_TYPES.LITANY_SAINTS_RELIGIOUS,   section: "Presbýteri" },
  { type: PRAYER_TYPES.LITANY_SAINTS_WOMEN,       section: "Sanctæ Dei" },
  { type: PRAYER_TYPES.LITANY_SAINTS_LAITY,       section: "Láici" },
  { type: PRAYER_TYPES.LITANY_SAINTS_CHRIST,      section: "Ad Christum" },
  { type: PRAYER_TYPES.LITANY_SAINTS_NECESSITIES, section: "Necessitátes" },
  { type: PRAYER_TYPES.LITANY_SAINTS_CONCLUSION,  section: "Conclúsio" },
  { type: PRAYER_TYPES.LITANY_SAINTS_PSALM,       section: "Psalmus LXIX" },
  { type: PRAYER_TYPES.LITANY_SAINTS_VERSICLES,   section: "Versículi" },
  { type: PRAYER_TYPES.LITANY_SAINTS_COLLECTS,    section: "Collectæ" },
] as const;

export function buildSaintsLitany(): SequenceItem[] {
  return LITANY_SAINTS_SECTIONS.map((s) => ({ type: s.type, label: s.section, section: s.section }));
}
