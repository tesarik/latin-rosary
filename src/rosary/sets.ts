import { PRAYER_TYPES, type Localized, type PrayerType } from "./prayers";
import {
  buildBrigitPrayers,
  buildBrigitXV,
  buildChaplet,
  buildCoronaAngelica,
  buildCoronaCordis,
  buildCoronaSanguinis,
  buildCoronaSeptemDolorum,
  buildCoronaSpiritusSancti,
  buildDefunctiPrayers,
  buildFullRosary,
  buildIosephPrayers,
  buildLeoninePrayers,
  buildSaintsLitany,
  buildViaCrucis,
  type SequenceItem,
  type SequenceOptions,
} from "./sequence";

// The registries of built-in prayer sets other than the three mystery sets
// (MYSTERIES, in prayers.ts): each key's Latin name, its translations, its
// colour and how its sequence is built. The builders themselves are in
// sequence.ts; which sets the start screen lists, and where, is menu.ts's.

export type PrayerSetEntry = {
  name: string;
  nameTr: Localized;
  color: string;
  build: () => SequenceItem[];
};

// The full rosary's start-screen entry and prayer set: its own key, so a kept
// place always belongs to the 204-step sequence it was counted in.
export type FullRosaryKey = "psalterium";
export const FULL_ROSARY: Record<FullRosaryKey, Omit<PrayerSetEntry, "build"> & { build: (opts?: SequenceOptions) => SequenceItem[] }> = {
  psalterium: {
    name: "Psalterium Marianum",
    nameTr: { cs: "Mariánský žaltář (15 desátků)", en: "The Marian Psalter (15 decades)" },
    color: "#3949AB",
    build: buildFullRosary,
  },
};

// The chaplet in its two forms: with only the prayers the Diary prescribes,
// and with the optional ones. Two keys rather than one with a setting, so a
// kept place always belongs to the sequence it was counted in; the switch on
// the chaplet's first step picks the form (see forms.ts).
export type ChapletKey = "misericordia" | "misericordia-plena";

export const CHAPLET_COLOR = "#1E6FB8";

const CHAPLET_NAME = "Corona Divínæ Misericórdiæ";
const CHAPLET_NAME_TR: Localized = { cs: "Korunka k Božímu milosrdenství", en: "The Chaplet of Divine Mercy" };

export const CHAPLETS: Record<ChapletKey, PrayerSetEntry> = {
  misericordia: { name: CHAPLET_NAME, nameTr: CHAPLET_NAME_TR, color: CHAPLET_COLOR, build: () => buildChaplet(false) },
  "misericordia-plena": { name: CHAPLET_NAME, nameTr: CHAPLET_NAME_TR, color: CHAPLET_COLOR, build: () => buildChaplet(true) },
};

// The people's parts of the Mass in the order of the Mass, one step each, so
// they can be followed at Mass without going back to the menu. The texts are
// the single prayers of the Ordo Missæ (ORDINARY_PRAYERS), with the Creed
// between the Glória and the Preface dialogue.
const ORDO_MISSAE: readonly [OrdinaryPrayerKey, string][] = [
  ["iudica_me", "Iúdica me"],
  ["confiteor", "Confíteor"],
  ["kyrie", "Kýrie"],
  ["gloria_in_excelsis", "Glória"],
  ["symbolum_nicenum", "Credo"],
  ["praefatio_dialog", "Sursum corda"],
  ["sanctus", "Sanctus"],
  ["agnus_dei", "Agnus Dei"],
  ["ante_communionem", "Ante Communiónem"],
  ["domine_non_sum_dignus", "Dómine, non sum dignus"],
  ["post_communionem", "Post Communiónem"],
];

export function buildOrdoMissae(): SequenceItem[] {
  return ORDO_MISSAE.flatMap(([key, section]) =>
    ORDINARY_PRAYERS[key].build().map((item) => ({ ...item, label: section, section })));
}

const BRIGIT_NAME = "Oratiónes Sanctæ Brigíttæ";
const BRIGIT_NAME_TR: Localized = { cs: "Modlitby svaté Brigity", en: "The Prayers of Saint Bridget" };
const BRIGIT_COLOR = "#8E1B1B";

// St. Bridget's prayers without the optional ones (the opening and the seven
// meditations): only the Paters and Aves. Its own key, as the chaplet's two
// forms have (see forms.ts), so a kept place always belongs to the sequence
// it was counted in; `brigit` — the full form — stays the one the menu,
// favourites, plans and the static page know, and the switch on the prayer's
// first step picks the form (forms.ts). Not in OTHER_PRAYER_SETS, so it is
// never listed on its own.
export type BrigitShortKey = "brigit-brevis";

export const BRIGIT_SHORT: Record<BrigitShortKey, PrayerSetEntry> = {
  "brigit-brevis": { name: BRIGIT_NAME, nameTr: BRIGIT_NAME_TR, color: BRIGIT_COLOR, build: () => buildBrigitPrayers(false) },
};

export type OtherPrayerKey =
  | "leonine" | "brigit" | "brigit_xv" | "via_crucis" | "ioseph" | "defuncti" | "spiritus"
  | "angelica" | "septem_dolores" | "sanguis" | "cor_iesu" | "ordo_missae";

// Linear prayer sets (no beads, not persisted). Keyed by `OtherPrayerKey`,
// rendered as a separate block on the start screen.
export const OTHER_PRAYER_SETS: Record<OtherPrayerKey, PrayerSetEntry> = {
  ordo_missae: {
    name: "Ordo Missæ",
    nameTr: { cs: "Celá mše krok za krokem", en: "The whole Mass, step by step" },
    color: "#B8860B",
    build: buildOrdoMissae,
  },
  leonine: {
    name: "Oratiónes Leónis XIII",
    nameTr: { cs: "Modlitby Lva XIII.", en: "The Leonine Prayers" },
    color: "#5E35B1",
    build: buildLeoninePrayers,
  },
  brigit: {
    name: BRIGIT_NAME,
    nameTr: BRIGIT_NAME_TR,
    color: BRIGIT_COLOR,
    build: () => buildBrigitPrayers(true),
  },
  brigit_xv: {
    name: "Quíndecim Oratiónes Sanctæ Brigíttæ",
    nameTr: { cs: "Patnáct modliteb svaté Brigity", en: "The Fifteen Prayers of Saint Bridget" },
    color: BRIGIT_COLOR,
    build: buildBrigitXV,
  },
  via_crucis: {
    name: "Via Crucis",
    nameTr: { cs: "Křížová cesta", en: "The Way of the Cross" },
    color: "#7B1F1F",
    build: buildViaCrucis,
  },
  ioseph: {
    name: "Septem Dolóres et Gáudia Sancti Ioseph",
    nameTr: { cs: "Sedm bolestí a radostí svatého Josefa", en: "The Seven Sorrows and Joys of St. Joseph" },
    color: "#6D4C41",
    build: buildIosephPrayers,
  },
  spiritus: {
    name: "Corona Spíritus Sancti",
    nameTr: { cs: "Korunka k úctě Ducha Svatého", en: "The Chaplet of the Holy Spirit" },
    color: "#B71C1C",
    build: buildCoronaSpiritusSancti,
  },
  angelica: {
    name: "Corona Angélica",
    nameTr: { cs: "Andělská korunka ke cti svatého Michaela", en: "The Chaplet of St. Michael" },
    color: "#1565C0",
    build: buildCoronaAngelica,
  },
  septem_dolores: {
    name: "Corona Septem Dolórum",
    nameTr: { cs: "Růženec sedmibolestné Panny Marie", en: "The Rosary of the Seven Sorrows" },
    color: "#6A1B9A",
    build: buildCoronaSeptemDolorum,
  },
  sanguis: {
    name: "Corona Pretiosíssimi Sánguinis",
    nameTr: { cs: "Korunka ke cti předrahé Krve Páně", en: "The Chaplet of the Precious Blood" },
    color: "#8B0000",
    build: buildCoronaSanguinis,
  },
  cor_iesu: {
    name: "Corona Sacratíssimi Cordis Iesu",
    nameTr: { cs: "Korunka k Nejsvětějšímu Srdci Ježíšovu", en: "The Chaplet of the Sacred Heart" },
    color: "#C62828",
    build: buildCoronaCordis,
  },
  defuncti: {
    name: "Preces pro defúnctis",
    nameTr: { cs: "Modlitby za zemřelé", en: "Prayers for the Dead" },
    color: "#455A64",
    build: buildDefunctiPrayers,
  },
};

export type OrdinaryPrayerKey =
  | "alma_redemptoris"
  | "ave_regina_caelorum"
  | "signum_crucis"
  | "pater_noster"
  | "ave_maria"
  | "gloria_patri"
  | "symbolum_apostolorum"
  | "symbolum_athanasianum"
  | "symbolum_nicenum"
  | "salve_regina"
  | "sub_tuum"
  | "angelus"
  | "regina_caeli"
  | "anima_christi"
  | "angele_dei"
  | "sancte_michael"
  | "requiem"
  | "decalogue"
  | "de_profundis"
  | "dies_irae"
  | "o_sacrum_convivium"
  | "panis_angelicus"
  | "ave_maris_stella"
  | "miserere"
  | "iesu_dulcis"
  | "laudate_dominum"
  | "tu_trinitatis"
  | "confiteor"
  | "kyrie"
  | "gloria_in_excelsis"
  | "sanctus"
  | "agnus_dei"
  | "domine_non_sum_dignus"
  | "praefatio_dialog"
  | "ante_communionem"
  | "post_communionem"
  | "benedictio_mensae"
  | "gratiarum_actio"
  | "memorare"
  | "ad_te_ioseph"
  | "memorare_ioseph"
  | "memento_ioseph"
  | "o_ioseph_virgo"
  | "fac_nos_innocuam"
  | "commemoratio_ioseph"
  | "magnificat"
  | "nunc_dimittis"
  | "benedictus"
  | "actus"
  | "veni_creator"
  | "iudica_me"
  | "suscipe"
  | "creator_ineffabilis"
  | "victimae_paschali"
  | "veni_sancte_spiritus"
  | "lauda_sion"
  | "stabat_mater"
  | "te_deum"
  | "adoro_te"
  | "ave_verum"
  | "o_salutaris"
  | "pange_lingua"
  | "tantum_ergo";

// Shared accent for the standalone "ordinary" prayers (no liturgical color of
// their own) — the app's brand blue.
const ORDINARY_COLOR = "#1565C0";

// The single prayers — standalone one-card prayers, shown as links in the
// start-screen groups (menu.ts). Each builds a one-step sequence: no beads, no stepper,
// not persisted. Prayers the app already had reuse their existing type; the
// rest use the types added in prayers.ts. Where each is listed on the start
// screen, and in what order, is up to menu.ts, not this registry. Salve Regína
// reuses the Leonine antiphon (which also carries the ℣/℟ versicle).
// The Latin `name` titles the entry; `nameTr` is the localized subtitle under it
// on the start screen and in the plan editor's picker.
const ordinary = (name: string, nameTr: Localized, type: PrayerType): PrayerSetEntry =>
  ({ name, nameTr, color: ORDINARY_COLOR, build: () => [{ type, label: name }] });

export const ORDINARY_PRAYERS: Record<OrdinaryPrayerKey, PrayerSetEntry> = {
  alma_redemptoris:     ordinary("Alma Redemptóris Mater", { cs: "Slavná Matko Spasitele", en: "Loving Mother of the Redeemer" }, PRAYER_TYPES.ALMA_REDEMPTORIS),
  ave_regina_caelorum:  ordinary("Ave Regína Cælórum", { cs: "Zdráva buď, Královno nebes", en: "Hail, Queen of Heaven" },   PRAYER_TYPES.AVE_REGINA_CAELORUM),
  signum_crucis:        ordinary("Signum Crucis", { cs: "Znamení kříže", en: "The Sign of the Cross" },        PRAYER_TYPES.SIGN_OF_CROSS),
  pater_noster:         ordinary("Pater Noster", { cs: "Otče náš", en: "The Our Father" },         PRAYER_TYPES.OUR_FATHER),
  ave_maria:            ordinary("Ave María", { cs: "Zdrávas, Maria", en: "The Hail Mary" },            PRAYER_TYPES.HAIL_MARY),
  gloria_patri:         ordinary("Glória Patri", { cs: "Sláva Otci", en: "The Glory Be" },         PRAYER_TYPES.GLORY_BE),
  symbolum_apostolorum: ordinary("Symbolum Apostolórum", { cs: "Apoštolské vyznání víry", en: "The Apostles' Creed" }, PRAYER_TYPES.CREED),
  symbolum_athanasianum:ordinary("Symbolum Athanasiánum", { cs: "Athanasiánské vyznání víry", en: "The Athanasian Creed" }, PRAYER_TYPES.ATHANASIAN_CREED),
  symbolum_nicenum:     ordinary("Symbolum Nicænum", { cs: "Nicejsko-cařihradské vyznání víry", en: "The Nicene Creed" },     PRAYER_TYPES.NICENE_CREED),
  salve_regina:         ordinary("Salve Regína", { cs: "Zdrávas, Královno", en: "Hail, Holy Queen" },         PRAYER_TYPES.SALVE_REGINA_LEONINE),
  sub_tuum:             ordinary("Sub tuum præsídium", { cs: "Pod ochranu tvou", en: "Under Thy Protection" },   PRAYER_TYPES.SUB_TUUM),
  angelus:              ordinary("Angelus Dómini", { cs: "Anděl Páně", en: "The Angelus" },       PRAYER_TYPES.ANGELUS),
  regina_caeli:         ordinary("Regína Cæli", { cs: "Raduj se, Královno nebeská", en: "Queen of Heaven" },          PRAYER_TYPES.REGINA_CAELI),
  anima_christi:        ordinary("Ánima Christi", { cs: "Duše Kristova", en: "Soul of Christ" },        PRAYER_TYPES.ANIMA_CHRISTI),
  angele_dei:           ordinary("Ángele Dei", { cs: "Anděle Boží", en: "Angel of God" },           PRAYER_TYPES.ANGELE_DEI),
  sancte_michael:       ordinary("Sancte Míchael", { cs: "Svatý Michaeli", en: "Saint Michael the Archangel" },       PRAYER_TYPES.ST_MICHAEL),
  requiem:              ordinary("Pro defúnctis (Réquiem)", { cs: "Za zemřelé", en: "Eternal Rest" }, PRAYER_TYPES.REQUIEM),
  decalogue:            ordinary("Decálogus", { cs: "Desatero", en: "The Ten Commandments" },            PRAYER_TYPES.DECALOGUE),
  de_profundis:         ordinary("De profúndis", { cs: "Z hlubin (za zemřelé)", en: "Out of the Depths (for the Dead)" }, PRAYER_TYPES.DE_PROFUNDIS),
  confiteor:            ordinary("Confíteor", { cs: "Vyznávám se", en: "I Confess" }, PRAYER_TYPES.CONFITEOR),
  kyrie:                ordinary("Kýrie", { cs: "Pane, smiluj se", en: "Lord, Have Mercy" }, PRAYER_TYPES.KYRIE),
  gloria_in_excelsis:   ordinary("Glória in excélsis", { cs: "Sláva na výsostech Bohu", en: "Glory to God in the Highest" }, PRAYER_TYPES.GLORIA_IN_EXCELSIS),
  praefatio_dialog:     ordinary("Sursum corda", { cs: "Vzhůru srdce (před prefací)", en: "Lift Up Your Hearts (before the Preface)" }, PRAYER_TYPES.PRAEFATIO_DIALOG),
  sanctus:              ordinary("Sanctus", { cs: "Svatý", en: "Holy, Holy, Holy" }, PRAYER_TYPES.SANCTUS),
  agnus_dei:            ordinary("Agnus Dei", { cs: "Beránku Boží", en: "Lamb of God" }, PRAYER_TYPES.AGNUS_DEI),
  ante_communionem:     ordinary("Oratiónes ante Communiónem", { cs: "Modlitby kněze před přijímáním", en: "The Priest's Prayers before Communion" }, PRAYER_TYPES.ANTE_COMMUNIONEM),
  domine_non_sum_dignus:ordinary("Dómine, non sum dignus", { cs: "Pane, nejsem hoden", en: "Lord, I Am Not Worthy" }, PRAYER_TYPES.DOMINE_NON_SUM_DIGNUS),
  post_communionem:     ordinary("Oratiónes post Communiónem", { cs: "Modlitby kněze po přijímání", en: "The Priest's Prayers after Communion" }, PRAYER_TYPES.POST_COMMUNIONEM),
  victimae_paschali:    ordinary("Víctimæ pascháli laudes", { cs: "Oběti velikonoční (Velikonoce)", en: "To the Paschal Victim (Easter)" }, PRAYER_TYPES.VICTIMAE_PASCHALI),
  veni_sancte_spiritus: ordinary("Veni, Sancte Spíritus", { cs: "Duše Svatý, sestup v nás (Letnice)", en: "Come, Holy Ghost (Pentecost)" }, PRAYER_TYPES.VENI_SANCTE_SPIRITUS),
  lauda_sion:           ordinary("Lauda Sion", { cs: "Chval, Sione, Spasitele (Boží Tělo)", en: "Sion, Lift Thy Voice (Corpus Christi)" }, PRAYER_TYPES.LAUDA_SION),
  stabat_mater:         ordinary("Stabat Mater", { cs: "Stojí Matka zarmoucená (Panny Marie Bolestné)", en: "At the Cross Her Station Keeping (Our Lady of Sorrows)" }, PRAYER_TYPES.STABAT_MATER),
  te_deum:              ordinary("Te Deum", { cs: "Bože, tebe chválíme", en: "We Praise Thee, O God" }, PRAYER_TYPES.TE_DEUM),
  adoro_te:             ordinary("Adóro te devóte", { cs: "Klaním se ti vroucně", en: "Godhead Here in Hiding" }, PRAYER_TYPES.ADORO_TE),
  ave_verum:            ordinary("Ave, verum Corpus", { cs: "Buď pozdraveno, pravé Tělo", en: "Hail, True Body" }, PRAYER_TYPES.AVE_VERUM),
  o_salutaris:          ordinary("O salutáris Hóstia", { cs: "Ó spasitelná oběti", en: "O Saving Victim" }, PRAYER_TYPES.O_SALUTARIS),
  pange_lingua:         ordinary("Pange, lingua", { cs: "Chvalte, ústa (Boží Tělo)", en: "Sing, My Tongue (Corpus Christi)" }, PRAYER_TYPES.PANGE_LINGUA),
  tantum_ergo:          ordinary("Tantum ergo", { cs: "Před Svátostí touto slavnou (před požehnáním)", en: "Down in Adoration Falling (before Benediction)" }, PRAYER_TYPES.TANTUM_ERGO),
  o_sacrum_convivium:   ordinary("O sacrum convívium", { cs: "Ó svatá hostino", en: "O Sacred Banquet" }, PRAYER_TYPES.O_SACRUM_CONVIVIUM),
  panis_angelicus:      ordinary("Panis angélicus", { cs: "Andělský chléb", en: "Bread of Angels" }, PRAYER_TYPES.PANIS_ANGELICUS),
  ave_maris_stella:     ordinary("Ave, maris stella", { cs: "Hvězdo mořská, zdrávas", en: "Hail, Thou Star of Ocean" }, PRAYER_TYPES.AVE_MARIS_STELLA),
  iesu_dulcis:          ordinary("Iesu, dulcis memória", { cs: "Tvá, Jezu, sladká památka", en: "Jesu, the Very Thought of Thee" }, PRAYER_TYPES.IESU_DULCIS),
  laudate_dominum:      ordinary("Laudáte Dóminum", { cs: "Chvalte Hospodina (Žalm 116)", en: "O Praise the Lord (Psalm 116)" }, PRAYER_TYPES.LAUDATE_DOMINUM),
  tu_trinitatis:        ordinary("Tu, Trinitátis Únitas", { cs: "Ó jednobytná Trojice", en: "O Three in One, and One in Three" }, PRAYER_TYPES.TU_TRINITATIS),
  miserere:             ordinary("Miserére", { cs: "Smiluj se nade mnou, Bože (Žalm 50)", en: "Have Mercy on Me, O God (Psalm 50)" }, PRAYER_TYPES.MISERERE),
  dies_irae:            ordinary("Dies iræ", { cs: "Den hněvu (za zemřelé)", en: "Day of Wrath (for the Dead)" }, PRAYER_TYPES.DIES_IRAE),
  benedictio_mensae: ordinary("Benedíctio mensæ", { cs: "Modlitba před jídlem", en: "Grace before Meals" }, PRAYER_TYPES.BENEDICTIO_MENSAE),
  gratiarum_actio: ordinary("Gratiárum áctio", { cs: "Modlitba po jídle", en: "Grace after Meals" }, PRAYER_TYPES.GRATIARUM_ACTIO),
  memorare: ordinary("Memoráre", { cs: "Pomni, nejdobrotivější Panno Maria", en: "Remember, O Most Gracious Virgin Mary" }, PRAYER_TYPES.MEMORARE),
  ad_te_ioseph: ordinary("Ad te, beáte Ioseph", { cs: "K tobě, svatý Josefe", en: "To Thee, O Blessed Joseph" }, PRAYER_TYPES.AD_TE_IOSEPH),
  memorare_ioseph: ordinary("Memoráre, o puríssime Sponse", { cs: "Vzpomeň, svatý Josefe", en: "Remember, Most Pure Spouse of Mary" }, PRAYER_TYPES.MEMORARE_IOSEPH),
  memento_ioseph: ordinary("Meménto nostri, beáte Ioseph", { cs: "Pamatuj na nás, blahoslavený Josefe (sv. Bernardin)", en: "Be Mindful of Us, O Blessed Joseph (St. Bernardine)" }, PRAYER_TYPES.MEMENTO_IOSEPH),
  o_ioseph_virgo: ordinary("O Ioseph, virgo Pater Iesu", { cs: "Josefe, panický Pěstoune Ježíšův", en: "O Joseph, Virgin Father of Jesus" }, PRAYER_TYPES.O_IOSEPH_VIRGO),
  fac_nos_innocuam: ordinary("Fac nos innócuam, Ioseph", { cs: "Dej, Josefe blažený (povzdech)", en: "Grant, O Holy Joseph (Invocation)" }, PRAYER_TYPES.FAC_NOS_INNOCUAM),
  commemoratio_ioseph: ordinary("Commemorátio sancti Ioseph", { cs: "Antifona a modlitba k sv. Josefu", en: "Commemoration of St. Joseph" }, PRAYER_TYPES.COMMEMORATIO_IOSEPH),
  magnificat: ordinary("Magníficat", { cs: "Velebí duše má Hospodina", en: "The Canticle of Mary" }, PRAYER_TYPES.MAGNIFICAT),
  benedictus: ordinary("Benedíctus", { cs: "Požehnaný buď Pán Bůh Israelský (ráno)", en: "The Canticle of Zachary (Morning Prayer)" }, PRAYER_TYPES.BENEDICTUS),
  actus: ordinary("Actus fídei, spei, caritátis", { cs: "Úkony víry, naděje, lásky a lítosti", en: "Acts of Faith, Hope, Love and Contrition" }, PRAYER_TYPES.ACTUS),
  // The hymn with its versicle and collect, the same text the Chaplet of the
  // Holy Spirit opens with.
  veni_creator: ordinary("Veni, Creátor Spíritus", { cs: "Přijď, Duchu Stvořiteli", en: "Come, Creator Spirit" }, PRAYER_TYPES.CORONA_SS_HYMNUS),
  nunc_dimittis: ordinary("Nunc dimíttis", { cs: "Nyní propouštíš, Pane (večer)", en: "The Canticle of Simeon (Night Prayer)" }, PRAYER_TYPES.NUNC_DIMITTIS),
  iudica_me: ordinary("Iúdica me", { cs: "Žalm 42 u stupňů oltáře", en: "Psalm 42 at the Foot of the Altar" }, PRAYER_TYPES.IUDICA_ME),
  creator_ineffabilis: ordinary("Creátor ineffábilis", { cs: "Modlitba sv. Tomáše Akvinského před studiem", en: "St. Thomas Aquinas's Prayer before Study" }, PRAYER_TYPES.CREATOR_INEFFABILIS),
  suscipe: ordinary("Súscipe", { cs: "Přijmi, Pane (sv. Ignác)", en: "Take, O Lord (St. Ignatius)" }, PRAYER_TYPES.SUSCIPE),
};

export type LitanyKey =
  | "loreto"
  | "sacred_heart"
  | "holy_name"
  | "humility"
  | "holy_face"
  | "st_joseph"
  | "precious_blood"
  | "saints";

const LITANY_COLOR = "#3949AB";

type LitanyEntry = PrayerSetEntry & {
  // "linear" steps through sections (and therefore persists — see
  // isPersistableKey); a litany without a kind is one single step. Every
  // litany is linear today: the Litany of the Saints with one prayer type per
  // section, the others cut from one text by line range (see `litany`).
  kind?: "single" | "linear";
};

// A litany stepped through section by section, cut out of its one text by line
// number. Each section is [label, first line]; it runs to the next section's
// first line, and the last one to the end. The translations keep the Latin's
// line structure (prayers.test.ts checks it), so one set of cuts fits every
// language. The label is the section's opening words, or its theme.
const litany = (
  name: string,
  nameTr: Localized,
  type: PrayerType,
  sections: readonly (readonly [string, number])[]
): LitanyEntry => ({
  name,
  nameTr,
  color: LITANY_COLOR,
  kind: "linear",
  build: () =>
    sections.map(([label, start], i) => ({
      type,
      label,
      section: label,
      lines: [start, sections[i + 1]?.[1] ?? Number.MAX_SAFE_INTEGER] as const,
    })),
});

// Litanies — shown as expandable links under "Litaníæ" on the start screen.
// Each steps through its sections with the bead strand, like the Leonine
// prayers: the six litanies approved for public recitation, plus the Litany of
// Humility (a private devotion). Sections follow each litany's own divisions —
// the Kyrie and the Trinity, the groups of invocations, then the Agnus Dei
// with the versicle and collect — splitting a long run of one form roughly
// evenly where the text has no division of its own.
export const LITANIES: Record<LitanyKey, LitanyEntry> = {
  loreto: litany("Litaníæ Lauretánæ", { cs: "Loretánské litanie", en: "The Litany of Loreto" }, PRAYER_TYPES.LITANY_LORETO, [
    ["Kýrie", 0],
    ["Sancta María", 10],
    ["Virgo", 27],
    ["Spéculum iustítiæ", 33],
    ["Regína", 51],
    ["Agnus Dei", 65],
  ]),
  sacred_heart: litany("Litaníæ Sacratíssimi Cordis Iesu", { cs: "Litanie k Nejsvětějšímu Srdci Ježíšovu", en: "The Litany of the Sacred Heart" }, PRAYER_TYPES.LITANY_SACRED_HEART, [
    ["Kýrie", 0],
    ["Cor Iesu I", 10],
    ["Cor Iesu II", 23],
    ["Cor Iesu III", 32],
    ["Agnus Dei", 44],
  ]),
  holy_name: litany("Litaníæ Sanctíssimi Nóminis Iesu", { cs: "Litanie k Nejsvětějšímu jménu Ježíš", en: "The Litany of the Holy Name" }, PRAYER_TYPES.LITANY_HOLY_NAME, [
    ["Kýrie", 0],
    ["Iesu I", 10],
    ["Iesu II", 29],
    ["Ab omni malo", 49],
    ["Per mystérium", 60],
    ["Agnus Dei", 75],
  ]),
  // Private devotion, not one of the approved liturgical litanies; its Latin is
  // ours rather than a sourced original (see the banner in prayers.la.ts).
  humility: litany("Litaníæ Humilitátis", { cs: "Litanie pokory", en: "The Litany of Humility" }, PRAYER_TYPES.LITANY_HUMILITY, [
    ["A desidério", 0],
    ["A timóre", 11],
    ["Ut álii", 20],
  ]),
  // Private devotion of the Archconfraternity of the Holy Face (Tours, 1886):
  // its Latin and English are the Manual's, its Czech ours.
  holy_face: litany("Litaníæ Sanctæ Fáciei", { cs: "Litanie k Nejsvětější Tváři Ježíšově", en: "The Litany of the Holy Face" }, PRAYER_TYPES.LITANY_HOLY_FACE, [
    ["Kýrie", 0],
    ["In formam servi", 9],
    ["A Fácie cuius", 23],
    ["Cuius caput", 36],
    ["Propítius esto", 52],
    ["Peccatóres", 64],
    ["Agnus Dei", 72],
  ]),
  st_joseph: litany("Litaníæ Sancti Ioseph", { cs: "Litanie k svatému Josefu", en: "The Litany of Saint Joseph" }, PRAYER_TYPES.LITANY_ST_JOSEPH, [
    ["Kýrie", 0],
    ["Sancte Ioseph", 10],
    ["Ioseph iustíssime", 22],
    ["Custos vírginum", 32],
    ["Agnus Dei", 44],
  ]),
  precious_blood: litany("Litaníæ Pretiosíssimi Sánguinis D.N.I.C.", { cs: "Litanie k Nejdražší Krvi Páně", en: "The Litany of the Precious Blood" }, PRAYER_TYPES.LITANY_PRECIOUS_BLOOD, [
    ["Kýrie", 0],
    ["Sanguis Christi I", 10],
    ["Sanguis Christi II", 22],
    ["Agnus Dei", 35],
  ]),
  saints: {
    name: "Litaníæ Omnium Sanctórum",
    nameTr: { cs: "Litanie ke všem svatým", en: "The Litany of the Saints" },
    color: LITANY_COLOR,
    build: buildSaintsLitany,
    kind: "linear",
  },
};
