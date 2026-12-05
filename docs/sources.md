# Where the prayer texts come from

The record of every text's source, and of the texts that are our own. The
texts themselves live in `src/rosary/prayers.la.ts` (Latin), `prayers.cs.ts` and
`prayers.en.ts`; a text that is ours carries a banner comment there and a note
in `src/rosary/notes.ts`. Longer research is in `docs/research/`.

The source of truth for the rosary and the everyday prayers is *Posvátný
růženec latinsko – česky* (a PDF, not in the repo). `PRAYERS_EN` was written
from the received traditional English and checked text by text against online
witnesses (vatican.va, EWTN, the Liturgy of the Hours, …); the banner above it
records which witness each text follows and where the Latin was preferred.

**Ours** means no trustworthy source was found and the text is our own
translation or edition. If a sourced text is ever obtained, replace ours
verbatim.

## The rosary and the chaplet

| Text | Latin | Czech | English |
|---|---|---|---|
| The rosary's prayers | the PDF | the PDF | received, checked (see above) |
| Optional opening: *Dómine, lábia mea*, *Deus, in adiutórium*, *Dignáre me* | Breviary | *Malé hodinky* (1937) | Little Office (Benziger, 1915) |
| Optional opening: *María, Mater grátiæ* | Raccolta (1910), p. 104 | sv. Alfons, *Cesta spásy* (1904) | Raccolta (1910) |
| Chaplet of Divine Mercy, core prayers | the Latin in common use | | |
| Chaplet of Divine Mercy, optional prayers (`CHAPLET_OPENING`, `CHAPLET_BLOOD_WATER`, `CHAPLET_CLOSING`) | **ours** (the Diary is Polish; the Latin in circulation is unofficial and inconsistent) | | |
| Fruits of the mysteries and verses (`meditations.ts`) | verses: Clementine Vulgate (accents and spelling normalised to the app's); fruits **ours** | verses: Sýkora's NT rev. Hejčl (1946), Hejčl's *Bible česká* (1921) for the Song of Songs; fruits partly **ours** (where no 1894 witness gives them) | Douay-Rheims; fruits after Montfort, *The Secret of the Rosary* §§156–158 |

The Dominican offering *Dómine Deus noster, dírige…* is left out of the
rosary's optional opening: no printed source, no Czech. Research:
`docs/research/fruits-verses-sources.md`.

## Single prayers

Unless listed below, an ordinary prayer's Latin and Czech are Schaller's
*Římský misál* (1931) and its English the *Saint Andrew Daily Missal*; the
everyday prayers' Czech is from *Příručka katolických pobožností* (1935),
*Katechismus modliteb* (1937) and *Cesta k věčné spáse* (1915), and the
prayers for the dead's Czech from Schaller and the Czech burial rite
(*Manuale rituum*, 1955). Most Czech witnesses were found in the Czech
National Library's digital library (Kramerius).

| Text | Latin | Czech | English |
|---|---|---|---|
| Te Deum | | Dr. Hejčl's prose, *Příručka katolických pobožností* (1935) | Book of Common Prayer (checked, Nov 2026) |
| Pange lingua, Tantum ergo (with versicle and collect) | | metrical version of *Příručka* (1935) | Caswall (checked) |
| Adóro te devóte | | J. Pavelka, *Katechismus modliteb* (1937) | Hopkins (not yet checked) |
| O salutáris Hóstia | | Fr. Sušil, *Cesta k věčné spáse* (1915) | Caswall; 2nd stanza as altered in *Hymns Ancient and Modern* (checked) |
| O sacrum convívium | | *Modleme se!* (1916) | Caswall (checked) |
| Panis angélicus | | *Posvátné zpěvy a modlitby* (1888) | **ours** (literal) |
| Ave verum | | Lenka Jeřábková, Collegium Strahoviense (modern) | **ours** (literal) |
| Iesu, dulcis memória | | Sušil and J. P., *Cesta k věčné spáse* [1946] | Caswall |
| Laudáte Dóminum (Ps 116) | | *Nešporní žalmy* (1909) | Douay-Rheims |
| Tu, Trinitátis Únitas | | Sušil, *Hymny církevní* (1859); doxology **ours** (his translation of the same doxology for his no. 18) | Palmer and Chadwick |
| Ave, maris stella | | J. P. (1905), *Cesta k věčné spáse* [1932] | Caswall |
| Miserére (Ps 50) | | *Malé hodinky* (1937) | Douay-Rheims |
| Benedíctus | | *Malé hodinky* (1937) | Douay-Rheims |
| Acts of faith, hope, charity and contrition (`ACTUS`) | Compendium of the Catechism (2005), Appendix A | **ours** (the Czech Compendium was not to hand) | Compendium (its act of faith says more than the Latin) |
| Veni, Creátor Spíritus | as in the Chaplet of the Holy Spirit (*Preces et pia opera*, 1929) | | |
| Iúdica me (Ps 42) | | Schaller | |
| Creátor ineffábilis (St. Thomas) | | **ours** (none in the prayer books searched) | |
| Prayers to St. Joseph (Ad te, Meménto nostri, O Ioseph virgo, Fac nos innócuam, commemoration) | Raccolta (1910), *Preces et pia opera* (1929) | | Raccolta |
| Memoráre of St. Joseph (`MEMORARE_IOSEPH`) | **ours**: the Latin in circulation, misprints corrected (an Italian prayer of 1863 the Raccolta prints in English only) | | Raccolta |

Research: `docs/research/english-hymns-check.md`,
`docs/research/strahov-texts-sources.md`.

## Litanies

| Litany | Latin | Czech | English |
|---|---|---|---|
| Loreto, Sacred Heart, Holy Name, St. Joseph (with the 2021 invocations), Precious Blood | sourced | sourced | sourced |
| All Saints (traditional form, fuller) | sourced | Schaller, *Římský misál* (1931); the saints our fuller Latin adds (Abraham, Moses, Elijah, later martyrs, doctors, founders, women) **ours** | |
| Humility (private devotion) | **ours**: no authoritative original (modern, author unknown, published 1880 as a translation from the French); pointing assembled from two Latin witnesses | | |
| Holy Face (private devotion) | *Manual of the Archconfraternity of the Holy Face*, Tours (approbation 1886), pp. 143–149, from a scan | **ours** (the Czech litany of 1884 in Kramerius is another text) | the Manual; petitions answered "we beseech thee, hear us" |

Research: `docs/research/holy-face-litany-sources.md`.

## Devotions

| Devotion | Latin | Czech | English |
|---|---|---|---|
| Leonine prayers | `orationes-leonis-xiii.pdf` | | |
| Seven prayers of St. Bridget (`BRIGIT_*`) | **ours** (no authoritative Latin exists) | **ours** | **ours** |
| Fifteen prayers of St. Bridget | Merlo Horst (1670), via preces-latinae.org | booklet *Tajemství spásy*, reordered to the Latin; closing prayer **ours** | **ours** |
| Way of the Cross (Raccolta 1910, no. 117) | station titles: P. Gaudentius, *Orate Fratres* (1901), via preces-latinae.org; rubric **ours** | Brno way of the cross, *Cesta k věčné spáse* [1946], pp. 58–77 (without its songs, meditations and prayers); collect and closing rubric (`VIA_CRUCIS_OREMUS`) **ours** | Raccolta |
| Seven sorrows and joys of St. Joseph (short Latin form) | sourced | headings **ours** (the only Czech in circulation, FATYM / farnost Čáslav, is a modern paraphrase) | headings **ours** |
| Chaplet of the Holy Spirit | *Preces et pia opera* (1929) | | Raccolta (1910), no. 52; the line-for-line *Veni Creator* **ours** (the Raccolta prints Caswall's metrical version) |
| Raccolta chaplets: St. Michael (no. 291), Seven Sorrows (no. 230), Precious Blood (no. 138), Sacred Heart (1878, no. 80) | **ours**, translated from the Raccolta beside the Czech (Italian devotions with no Latin in *Preces et pia opera* or *Coeleste palmetum*); versicles and collects the Missal's or the Raccolta's | *Cesta k věčné spáse* and *Poutní kniha* (1893) | Raccolta |

The Way of the Cross's short prayers at each station, English only in the
Raccolta, are left out; so are the long Raccolta prayers of St. Joseph's
sorrows and joys, which have no Latin. Research:
`docs/research/brigit-xv-sources.md`.
