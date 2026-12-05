// The prayer types, the three traditional mystery sets and the Ave María.
// The texts themselves are in prayers.la.ts (Latin) and prayers.cs.ts /
// prayers.en.ts (translations), each a chunk loaded on demand through
// translations.ts.
// Diacritics (acute accents, æ, œ) are part of the prayer text — preserve exactly.
//
// The Latin is the prayer; everything keyed by `Locale` beside it (the
// mystery clauses, the display names here; the prayer bodies in
// prayers.cs.ts / prayers.en.ts) is the translation the card's LA↔<language>
// toggle shows. Adding a UI locale in i18n.ts therefore means adding a full
// translation table, a prayers.<xx>.ts listed in translations.ts and
// allTranslations.ts.

import type { Locale } from "./i18n";

// One string per supported UI locale. Used for display names and the
// per-decade mystery clauses; the prayer bodies are in prayers.<locale>.ts.
export type Localized = Record<Locale, string>;

export const PRAYER_TYPES = {
  SIGN_OF_CROSS: "sign_of_cross",
  CREED: "creed",
  OUR_FATHER: "our_father",
  HAIL_MARY: "hail_mary",
  // A user's own prayer in a plan: its text travels on the sequence item
  // (`SequenceItem.custom`), so it has no entry in the prayer tables.
  CUSTOM: "custom",
  GLORY_BE: "glory_be",
  FATIMA: "fatima",
  SALVE_REGINA: "salve_regina",
  // Leonine post-Mass prayer types. The Leonine Ave María reuses the shared
  // HAIL_MARY type (same text, just no mystery clause); only the Salve Regína
  // needs its own type because the rosary's version appends an Orémus collect.
  SALVE_REGINA_LEONINE: "salve_regina_leonine",
  LEONINE_OREMUS: "leonine_oremus",
  ST_MICHAEL: "st_michael",
  COR_IESU: "cor_iesu",
  // Seven Prayers of St. Bridget (the twelve-year devotion honoring the seven
  // sheddings of the Precious Blood). The meditation paragraphs have NO stable
  // authoritative Latin text — see the note above the BRIGIT_* entries in
  // PRAYERS. Each shedding's Pater Noster + Ave María reuse OUR_FATHER /
  // HAIL_MARY; only the meditation paragraphs need their own types.
  BRIGIT_OPENING: "brigit_opening",
  BRIGIT_CIRCUMCISION: "brigit_circumcision",
  BRIGIT_AGONY: "brigit_agony",
  BRIGIT_SCOURGING: "brigit_scourging",
  BRIGIT_THORNS: "brigit_thorns",
  BRIGIT_CROSS: "brigit_cross",
  BRIGIT_CRUCIFIXION: "brigit_crucifixion",
  BRIGIT_PIERCING: "brigit_piercing",
  // The Fifteen Prayers of St. Bridget (*Quindecim orationes*, the year-long
  // devotion): fifteen prayers on the Passion and a closing prayer. Each is
  // followed by a Pater Noster and an Ave María, which reuse OUR_FATHER /
  // HAIL_MARY. Sources: see the note above the BRIGIT_XV_* entries in PRAYERS.
  BRIGIT_XV_1: "brigit_xv_1",
  BRIGIT_XV_2: "brigit_xv_2",
  BRIGIT_XV_3: "brigit_xv_3",
  BRIGIT_XV_4: "brigit_xv_4",
  BRIGIT_XV_5: "brigit_xv_5",
  BRIGIT_XV_6: "brigit_xv_6",
  BRIGIT_XV_7: "brigit_xv_7",
  BRIGIT_XV_8: "brigit_xv_8",
  BRIGIT_XV_9: "brigit_xv_9",
  BRIGIT_XV_10: "brigit_xv_10",
  BRIGIT_XV_11: "brigit_xv_11",
  BRIGIT_XV_12: "brigit_xv_12",
  BRIGIT_XV_13: "brigit_xv_13",
  BRIGIT_XV_14: "brigit_xv_14",
  BRIGIT_XV_15: "brigit_xv_15",
  BRIGIT_XV_CONCLUSIO: "brigit_xv_conclusio",
  // Via Crucis (the Raccolta's form): the stations, the versicle and collect.
  VIA_CRUCIS_1: "via_crucis_1",
  VIA_CRUCIS_2: "via_crucis_2",
  VIA_CRUCIS_3: "via_crucis_3",
  VIA_CRUCIS_4: "via_crucis_4",
  VIA_CRUCIS_5: "via_crucis_5",
  VIA_CRUCIS_6: "via_crucis_6",
  VIA_CRUCIS_7: "via_crucis_7",
  VIA_CRUCIS_8: "via_crucis_8",
  VIA_CRUCIS_9: "via_crucis_9",
  VIA_CRUCIS_10: "via_crucis_10",
  VIA_CRUCIS_11: "via_crucis_11",
  VIA_CRUCIS_12: "via_crucis_12",
  VIA_CRUCIS_13: "via_crucis_13",
  VIA_CRUCIS_14: "via_crucis_14",
  VIA_CRUCIS_MISERERE: "via_crucis_miserere",
  VIA_CRUCIS_OREMUS: "via_crucis_oremus",
  // The rosary's optional opening prayers (the switch on its first step):
  // the opening versicles of the Hours, then "María, Mater grátiæ"
  // and "Dignáre me". Sources: see the note above them in PRAYERS.
  ROSARY_APERI: "rosary_aperi",
  ROSARY_DIGNARE: "rosary_dignare",
  // Orationes utilissimæ — basic prayers shown as single-prayer links on the
  // start screen (source: orationes.pdf). The ones the app already had
  // (Signum Crucis, Pater Noster, Ave María, Gloria Patri, Apostles' Creed,
  // Salve Regína antiphon, Sancte Míchael) reuse their existing types; these
  // are the additions.
  NICENE_CREED: "nicene_creed",
  SUB_TUUM: "sub_tuum",
  ANGELE_DEI: "angele_dei",
  REQUIEM: "requiem",
  DECALOGUE: "decalogue",
  // For the dead: Psalm 129 with the versicles and collect it is prayed with,
  // and the sequence of the Requiem Mass.
  DE_PROFUNDIS: "de_profundis",
  DIES_IRAE: "dies_irae",
  // Ordo Missæ — the people's parts of the Mass — and the sequences.
  CONFITEOR: "confiteor",
  KYRIE: "kyrie",
  GLORIA_IN_EXCELSIS: "gloria_in_excelsis",
  SANCTUS: "sanctus",
  AGNUS_DEI: "agnus_dei",
  DOMINE_NON_SUM_DIGNUS: "domine_non_sum_dignus",
  PRAEFATIO_DIALOG: "praefatio_dialog",
  ANTE_COMMUNIONEM: "ante_communionem",
  POST_COMMUNIONEM: "post_communionem",
  // Everyday prayers, canticles and devotions.
  BENEDICTIO_MENSAE: "benedictio_mensae",
  GRATIARUM_ACTIO: "gratiarum_actio",
  MEMORARE: "memorare",
  AD_TE_IOSEPH: "ad_te_ioseph",
  MEMORARE_IOSEPH: "memorare_ioseph",
  MEMENTO_IOSEPH: "memento_ioseph",
  O_IOSEPH_VIRGO: "o_ioseph_virgo",
  FAC_NOS_INNOCUAM: "fac_nos_innocuam",
  COMMEMORATIO_IOSEPH: "commemoratio_ioseph",
  MAGNIFICAT: "magnificat",
  NUNC_DIMITTIS: "nunc_dimittis",
  BENEDICTUS: "benedictus",
  // The acts of faith, hope, charity and contrition, as one prayer.
  ACTUS: "actus",
  IUDICA_ME: "iudica_me",
  SUSCIPE: "suscipe",
  CREATOR_INEFFABILIS: "creator_ineffabilis",
  // The Chaplet of the Holy Spirit: its opening, the Veni Creator, and the
  // five mysteries (each followed by a Pater, an Ave and seven Glórias).
  CORONA_SS_INITIUM: "corona_ss_initium",
  CORONA_SS_HYMNUS: "corona_ss_hymnus",
  CORONA_SS_1: "corona_ss_1",
  CORONA_SS_2: "corona_ss_2",
  CORONA_SS_3: "corona_ss_3",
  CORONA_SS_4: "corona_ss_4",
  CORONA_SS_5: "corona_ss_5",
  // The chaplets of St. Michael (the Angelic Crown), the Seven Sorrows, the
  // Precious Blood and the Sacred Heart: their headings, prayers and collects.
  CORONA_ANG_INITIUM: "corona_ang_initium",
  CORONA_ANG_1: "corona_ang_1",
  CORONA_ANG_2: "corona_ang_2",
  CORONA_ANG_3: "corona_ang_3",
  CORONA_ANG_4: "corona_ang_4",
  CORONA_ANG_5: "corona_ang_5",
  CORONA_ANG_6: "corona_ang_6",
  CORONA_ANG_7: "corona_ang_7",
  CORONA_ANG_8: "corona_ang_8",
  CORONA_ANG_9: "corona_ang_9",
  CORONA_ANG_ANTIPHONA: "corona_ang_antiphona",
  CORONA_ANG_OREMUS: "corona_ang_oremus",
  CORONA_DOL_INITIUM: "corona_dol_initium",
  CORONA_DOL_1: "corona_dol_1",
  CORONA_DOL_2: "corona_dol_2",
  CORONA_DOL_3: "corona_dol_3",
  CORONA_DOL_4: "corona_dol_4",
  CORONA_DOL_5: "corona_dol_5",
  CORONA_DOL_6: "corona_dol_6",
  CORONA_DOL_7: "corona_dol_7",
  CORONA_DOL_LACRIMAE: "corona_dol_lacrimae",
  CORONA_DOL_OREMUS: "corona_dol_oremus",
  CORONA_SANG_INITIUM: "corona_sang_initium",
  CORONA_SANG_1: "corona_sang_1",
  CORONA_SANG_2: "corona_sang_2",
  CORONA_SANG_3: "corona_sang_3",
  CORONA_SANG_4: "corona_sang_4",
  CORONA_SANG_5: "corona_sang_5",
  CORONA_SANG_6: "corona_sang_6",
  CORONA_SANG_7: "corona_sang_7",
  CORONA_SANG_TE_ERGO: "corona_sang_te_ergo",
  CORONA_SANG_ORATIO: "corona_sang_oratio",
  CORONA_SANG_OREMUS: "corona_sang_oremus",
  CORONA_COR_INITIUM: "corona_cor_initium",
  CORONA_COR_1: "corona_cor_1",
  CORONA_COR_2: "corona_cor_2",
  CORONA_COR_3: "corona_cor_3",
  CORONA_COR_4: "corona_cor_4",
  CORONA_COR_5: "corona_cor_5",
  CORONA_COR_IACULATORIA: "corona_cor_iaculatoria",
  CORONA_COR_MARIA: "corona_cor_maria",
  CORONA_COR_OREMUS: "corona_cor_oremus",
  VICTIMAE_PASCHALI: "victimae_paschali",
  VENI_SANCTE_SPIRITUS: "veni_sancte_spiritus",
  LAUDA_SION: "lauda_sion",
  STABAT_MATER: "stabat_mater",
  TE_DEUM: "te_deum",
  ADORO_TE: "adoro_te",
  AVE_VERUM: "ave_verum",
  O_SALUTARIS: "o_salutaris",
  PANGE_LINGUA: "pange_lingua",
  TANTUM_ERGO: "tantum_ergo",
  AVE_MARIS_STELLA: "ave_maris_stella",
  O_SACRUM_CONVIVIUM: "o_sacrum_convivium",
  PANIS_ANGELICUS: "panis_angelicus",
  MISERERE: "miserere",
  IESU_DULCIS: "iesu_dulcis",
  LAUDATE_DOMINUM: "laudate_dominum",
  TU_TRINITATIS: "tu_trinitatis",
  ANGELUS: "angelus",
  REGINA_CAELI: "regina_caeli",
  ANIMA_CHRISTI: "anima_christi",
  ATHANASIAN_CREED: "athanasian_creed",
  ALMA_REDEMPTORIS: "alma_redemptoris",
  AVE_REGINA_CAELORUM: "ave_regina_caelorum",
  LITANY_LORETO: "litany_loreto",
  LITANY_SACRED_HEART: "litany_sacred_heart",
  LITANY_HOLY_NAME: "litany_holy_name",
  LITANY_HUMILITY: "litany_humility",
  LITANY_HOLY_FACE: "litany_holy_face",
  LITANY_ST_JOSEPH: "litany_st_joseph",
  LITANY_PRECIOUS_BLOOD: "litany_precious_blood",
  // Litany of the Saints — the only litany split across steps, so each section
  // is its own prayer type (see LITANY_SAINTS_SECTIONS in sequence.ts).
  LITANY_SAINTS_SUPPLICATIO: "litany_saints_supplicatio",
  LITANY_SAINTS_MARY: "litany_saints_mary",
  LITANY_SAINTS_PATRIARCHS: "litany_saints_patriarchs",
  LITANY_SAINTS_APOSTLES: "litany_saints_apostles",
  LITANY_SAINTS_MARTYRS: "litany_saints_martyrs",
  LITANY_SAINTS_BISHOPS: "litany_saints_bishops",
  LITANY_SAINTS_RELIGIOUS: "litany_saints_religious",
  LITANY_SAINTS_WOMEN: "litany_saints_women",
  LITANY_SAINTS_LAITY: "litany_saints_laity",
  LITANY_SAINTS_CHRIST: "litany_saints_christ",
  LITANY_SAINTS_NECESSITIES: "litany_saints_necessities",
  LITANY_SAINTS_CONCLUSION: "litany_saints_conclusion",
  LITANY_SAINTS_PSALM: "litany_saints_psalm",
  LITANY_SAINTS_VERSICLES: "litany_saints_versicles",
  LITANY_SAINTS_COLLECTS: "litany_saints_collects",
  // Chaplet of Divine Mercy (Corona Divínæ Misericórdiæ), prayed on the
  // rosary's beads. Its Pater Noster, Ave María and Credo reuse the rosary's.
  CHAPLET_OPENING: "chaplet_opening",
  CHAPLET_BLOOD_WATER: "chaplet_blood_water",
  CHAPLET_ETERNAL_FATHER: "chaplet_eternal_father",
  CHAPLET_PASSION: "chaplet_passion",
  CHAPLET_TRISAGION: "chaplet_trisagion",
  CHAPLET_CLOSING: "chaplet_closing",
  CHAPLET_TRUST: "chaplet_trust",
  // Septem Dolóres et Gáudia Sancti Ioseph, in its short Latin form: seven
  // headings, each with a Pater, Ave and Glória, then Vírginum custos.
  IOSEPH_1: "ioseph_1",
  IOSEPH_2: "ioseph_2",
  IOSEPH_3: "ioseph_3",
  IOSEPH_4: "ioseph_4",
  IOSEPH_5: "ioseph_5",
  IOSEPH_6: "ioseph_6",
  IOSEPH_7: "ioseph_7",
  IOSEPH_VIRGINUM_CUSTOS: "ioseph_virginum_custos",
} as const;

export type PrayerType = (typeof PRAYER_TYPES)[keyof typeof PRAYER_TYPES];

export type MysteryKey = "radostny" | "bolestny" | "slavny";

type FiveClauses = readonly [string, string, string, string, string];

export type MysterySet = {
  // Latin name, shown as the set's title; `nameTr` is the localized subtitle.
  name: string;
  nameTr: Localized;
  color: string;
  mysteries: FiveClauses;
  mysteriesTr: Record<Locale, FiveClauses>;
};

export const MYSTERIES: Record<MysteryKey, MysterySet> = {
  radostny: {
    name: "Mystéria Gaudiósa",
    nameTr: { cs: "Radostná tajemství", en: "The Joyful Mysteries" },
    color: "#2E7D32",
    mysteries: [
      "quem, Virgo, de Spíritu Sancto concepísti",
      "quem, Virgo, visitándo Elísabeth portásti",
      "quem, Virgo, genuísti in Betlehem",
      "quem, Virgo, in templo præsentásti",
      "quem, Virgo, in templo invenísti",
    ],
    mysteriesTr: {
      cs: [
        "kterého jsi, Panno, z Ducha Svatého počala",
        "s kterým jsi, Panno, Alžbětu navštívila",
        "kterého jsi, Panno, v Betlémě porodila",
        "kterého jsi, Panno, v chrámě obětovala",
        "kterého jsi, Panno, v chrámě nalezla",
      ],
      en: [
        "whom thou, O Virgin, didst conceive of the Holy Spirit",
        "whom thou, O Virgin, didst carry when visiting Elizabeth",
        "whom thou, O Virgin, didst bring forth in Bethlehem",
        "whom thou, O Virgin, didst present in the temple",
        "whom thou, O Virgin, didst find in the temple",
      ],
    },
  },
  bolestny: {
    name: "Mystéria Dolorósa",
    nameTr: { cs: "Bolestná tajemství", en: "The Sorrowful Mysteries" },
    color: "#C62828",
    mysteries: [
      "qui pro nobis Sánguinem sudávit",
      "qui pro nobis flagellátus est",
      "qui pro nobis spinis coronátus est",
      "qui pro nobis crucem baiulávit",
      "qui pro nobis crucifíxus est",
    ],
    mysteriesTr: {
      cs: [
        "který se pro nás krví potil",
        "který byl pro nás bičován",
        "který byl pro nás trním korunován",
        "který pro nás nesl kříž",
        "který byl pro nás ukřižován",
      ],
      en: [
        "who sweated blood for us",
        "who was scourged for us",
        "who was crowned with thorns for us",
        "who carried the cross for us",
        "who was crucified for us",
      ],
    },
  },
  slavny: {
    name: "Mystéria Gloriósa",
    nameTr: { cs: "Slavná tajemství", en: "The Glorious Mysteries" },
    color: "#F9A825",
    mysteries: [
      "qui resurréxit a mórtuis",
      "qui in cælum ascéndit",
      "qui Spíritum Sanctum misit",
      "qui te, o Virgo, in cælum assúmpsit",
      "qui te, o Virgo, in cælis coronávit",
    ],
    mysteriesTr: {
      cs: [
        "který z mrtvých vstal",
        "který na nebe vstoupil",
        "který Ducha Svatého seslal",
        "který tě, Panno, na nebe vzal",
        "který tě, Panno, v nebi korunoval",
      ],
      en: [
        "who rose from the dead",
        "who ascended into heaven",
        "who sent the Holy Spirit",
        "who assumed thee, O Virgin, into heaven",
        "who crowned thee, O Virgin, in heaven",
      ],
    },
  },
};

// The Hail Mary is intentionally absent — its text is built by `getHailMary`
// so the per-decade mystery clause can be highlighted.
export type StaticPrayerType = Exclude<PrayerType, typeof PRAYER_TYPES.HAIL_MARY | typeof PRAYER_TYPES.CUSTOM>;

// One of St. Joseph's seven sorrows and joys: its heading in red, as a missal
// heads a section, then the Pater Noster that opens it (the Ave María and
// Glória Patri after it are steps of their own, see buildIosephPrayers).
export const ioseph = (heading: string, pater: string) => `{r}${heading}{/r}\n\n${pater}`;

// The Hail Mary is split so the per-decade mystery clause can be visually
// highlighted in the accent color between the two halves.
export type HailMary = { before: string; mystery: string; after: string };

// Single source for the Ave María, shared by the rosary decades and the
// Leonine post-Mass prayers. The rosary inserts a mystery clause after `Iesus`
// (so `before` ends with a comma); the Leonine version passes no clause, so
// `before` closes the sentence with a period and the mystery line is omitted.
const AVE_MARIA_BEFORE = `Ave María, grátia plena, Dóminus tecum, benedícta tu in muliéribus et benedíctus fructus ventris tui, Iesus`;
const AVE_MARIA_AFTER = `Sancta María, Mater Dei, ora pro nobis peccatóribus, nunc et in hora mortis nostræ. Amen.`;

export function getHailMary(mystery: string | undefined): HailMary {
  const m = mystery ?? "";
  return {
    before: m ? `${AVE_MARIA_BEFORE},` : `${AVE_MARIA_BEFORE}.`,
    mystery: m,
    after: AVE_MARIA_AFTER,
  };
}

// Translated Ave María, one halves-pair per UI locale — same split as the Latin
// above, so the mystery clause lands in the same place in every language.
const AVE_MARIA_TR: Record<Locale, { before: string; after: string }> = {
  cs: {
    before: `Zdrávas, Maria, milosti plná, Pán s tebou, požehnaná ty mezi ženami a požehnaný plod života tvého, Ježíš`,
    after: `Svatá Maria, Matko Boží, pros za nás hříšné nyní i v hodinu smrti naší. Amen.`,
  },
  en: {
    before: `Hail Mary, full of grace, the Lord is with thee; blessed art thou among women, and blessed is the fruit of thy womb, Jesus`,
    after: `Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.`,
  },
};

export function getHailMaryTr(locale: Locale, mystery: string | undefined): HailMary {
  const m = mystery ?? "";
  const { before, after } = AVE_MARIA_TR[locale];
  return {
    before: m ? `${before},` : `${before}.`,
    mystery: m,
    after,
  };
}


