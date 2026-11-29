# ADR-0302 — I quartieri delle regioni, ciò che cresce a mondo acceso, i props dai tag

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T595 (M5 della catena delle strutture modulari, `docs/design/strutture-modulari.md` § 11; D/T568 chiusa dall'autore il 29/11:
  D2 A il Concilio scrive masse e tipologie, l'Architetto le forme e l'Artista la tavolozza; D10 A le concentrazioni per regione; D11 «possiamo
  far crescere sia il tileset che il numero di strutture»; le note del 29/11 in `docs/userchats/to-do-2026-11-29.md`: i props sostituiti dai
  modelli della libreria approvati dall'Artista, la «transenna» di `neapolis`)
- **Estende**: ADR-0295 (il set strutturale come modulo), ADR-0297 (il complesso nel gioco), ADR-0299 (le tipologie come dato), ADR-0301 (le
  masse dell'Architetto), ADR-0247 (le strutture nuove all'ora), ADR-0157 (`model.reuse`)

## Contesto

Con M1-M4 un mondo che costruisce complessi sceglieva la massa di un abitato per peso, dal seme del luogo, e ogni massa tirava le tipologie col
suo programma (sotto la semantica del contratto il `p` di un nodo `one` non pesa: nelle masse di `aurora` e dello steampunk le tipologie si
tiravano alla pari). Mancava ciò che la catena dà a M5: il Cartografo che sceglie per regione la massa e i pesi delle tipologie («palazzine
60 %, popolari 30 %, una villetta ogni tanto»), mai lo stesso edificio due volte, le tipologie e le masse scritte dal Concilio quando una
regione le chiede, il set che cresce. E l'autore, dopo le foto di T568, voleva via «quei bruttissimi alberi e cespugli» dei tasselli: al loro
posto l'albero e il cespuglio della libreria approvati dall'Artista, per ogni prop, scolpito se manca; e la transenna di `neapolis` (i pali dei
panni stesi a strisce rosse e bianche, su ogni terrazzo) che diventi, sul tetto, il filo coi panni o un lavatoio con la tettoia.

## Decisione

1. **Il quartiere è un dato del modulo** (`quarters`, `QuarterSpec` in `src/kernel/complex.ts`; D9: il programma della distribuzione della
   massa viaggia col set): un nome, ciò che il mondo lo chiama, i pesi delle masse (0-1, per terreno), i pesi delle tipologie (0-1) e le
   quote delle varianti dei vani (punto 5). `quartersErrors` (nel validatore, con `complexErrors`) vuole nomi del modulo e un peso almeno per
   le masse e per le tipologie. Il seme: `neapolis` il centro di tufo e travertino, il rione delle palazzine colorate, la periferia di cemento
   con le torri; `aurora` il borgo a graticcio e la contrada di pietra; lo steampunk le fabbriche e i viali degli alberghi. **Un quartiere
   scritto non cambia più**: una regione che vuole altri pesi ne ha uno nuovo, così i complessi già visti restano.
2. **La regione sceglie il suo quartiere una volta** (`region.quarter`, `chooseQuarter` in `src/kernel/agents/quarters.ts`): la prima volta che
   un luogo di una regione è un complesso, il Cartografo legge la regione, il mondo, le masse, le tipologie e i quartieri del modulo (con quante
   regioni ognuno ha già) e risponde con un quartiere del modulo o uno nuovo; la risposta che non si legge torna una volta col motivo, poi la
   regola del kernel (`ruleQuarter`: un quartiere del modulo dal nome della regione, anche dei modelli locali). L'atlante tiene la scelta
   (`Region.quarter`); i luoghi della regione pianificati insieme aspettano una scelta sola. Un luogo fuori da ogni regione tira coi pesi del
   modulo come prima. Il piano dice il quartiere (`structures[].quarter`) e il complesso indossa `complex-<ambientazione>-<massa>.<quartiere>`
   (il punto, che nessun nome semplice ha); le forme ne conoscono una per massa e quartiere.
3. **Ogni edificio la sua tipologia, mai lo stesso due volte** (`quarterTypologies`, `runMassing` con il quartiere): in un quartiere ogni
   edificio come si vede (le colonne dello stesso simbolo che si toccano: due case lontane sono due edifici) tira la sua tipologia una volta,
   prima dell'onda, coi pesi del quartiere fra quelle che la sua massa veste (`wearableTypologies`: i simboli del suo programma, e le tipologie
   che dicono la massa, `TypologySpec.massings`), dal seme e dalla sua prima colonna; un edificio accanto a uno che ne ha tirata una ne prende
   un'altra, se il quartiere ne ha. Una tipologia che il modulo guadagna dopo, senza peso nel quartiere, non cambia niente. Il seme del
   complesso di un luogo è uno di 2²⁴ (`complexSeed`), non più uno di 4096: due luoghi non tessono lo stesso complesso.
4. **Ciò che una regione chiede cresce dentro le strutture nuove dell'ora** (ADR-0247: `newStructureAllowed`, `structureHour`): un quartiere
   nuovo può chiedere una **tipologia** (le forme all'Architetto, `typology.forms`; la tavolozza all'Artista dalla sua guida di stile,
   `typology.palette`; il kernel le compone, le tiene a `typologiesErrors` e a `proveTypology`, e ciò che non regge torna una volta a chi
   riguarda: la tavolozza all'Artista, il resto all'Architetto), una **massa** (l'Architetto a mondo acceso, `massing.write`, con `proveMassing`
   e l'onda come alla Genesi) e una **variante di un vano** (punto 5, `set.brick`). Ciò che non arriva è una mancanza; il quartiere resta con
   ciò che aveva, e uno che resta senza niente da tirare non si scrive (la regola). Il quartiere, ciò che è cresciuto e la scelta della regione
   sono un commit del Concilio (`CARD_MAKERS['region.quarter']`).
5. **Il set cresce senza cambiare l'onda** (`variantOf`, `VARIANT_FAMILIES`, `variantProblems`, `wearVariants`): una **variante** è un tassello
   di un vano solo, di strada, cortile, giardino o terrazzo, con le facce del suo tassello (i quattro lati e il pavimento) e il cammino del
   kernel che lo attraversa (`walkBrick`); l'onda non la vede, e dopo l'onda la indossano, per la quota che dicono, solo i complessi di un
   quartiere che la nomina (`QuarterSpec.variants`). L'Architetto la scrive come scatole delle lettere del set (`writeBrick`, `brickProblems`).
6. **I props dai tag** (`src/kernel/complexprops.ts`): ogni prop di un tassello di un vano solo all'aperto (`replaceable`) prende il modello
   della libreria del suo tipo, `prop-<ambientazione>-<tipo>` (`propModelId`, la classe in `PROP_CLASS`; il lucernario resta del tetto). Il
   `ModelDirector` lo chiede quando un complesso è a portata (`missing`, `approved`): prima `model.reuse` fra i modelli della stessa classe che
   l'Artista ha approvato (voto ≥ `EXAMPLE_SCORE`) o scritti a mano, poi lo Scultore. Un tassello-prop ripetuto ovunque prende **una variante
   per posto** (`PROP_VARIANTS`, `variantsOf`: sul terrazzo i panni stesi o il lavatoio con la tettoia; in un cortile il pozzo o la
   fontanella…), tirata dal seme e dal vano. Il modello entra nel vano dov'era il prop (`propFit`): mai nella fascia dei lati da cui si
   leggono le facce, ciò che sta ad altezza d'uomo mai nel **grembiule** davanti al mezzo di un lato aperto (`PROP_APRON`: la porta di un
   vicino si apre lì), la scala più grande che regge (`PROP_SCALES`), solo nell'aria; regge se il vano tiene le sue facce (un passaggio largo
   come prima o di più) e il cammino del kernel lo attraversa. Le forme portano al complesso i modelli che la libreria ha (`ComplexRequest.props`,
   nella chiave), la distinta dice il modello di ogni prop (`PropRecord.model`).
7. **Mai un complesso peggiore di prima** (regola 10): se il collaudo del seme perde una stanza o un vano con i modelli e le varianti, i vani
   accanto a ciò che si è perso tornano come il set li ha, poi tutti; solo dopo il seme seguente.
8. Kernel **0.12.14**: campi facoltativi del manifest e dell'atlante, compiti nuovi del Concilio; gli universi della 0.12 restano buoni (un
   complesso senza quartiere né modelli dei props ha i voxel di prima). Ai client vanno `quarters` e i programmi delle varianti, come il set.

## Conseguenze

- La prima volta in una regione un complesso costa una chiamata al Cartografo; ciò che cresce costa, dentro il tetto orario, due chiamate (una
  tipologia), una o due (una massa), una o due (una variante) e i loro collaudi (1-5 s ciascuno).
- I props di un set costano al più una decisione e un modello per tipo (14 a `neapolis`), entro la manopola dei modelli; finché il modello
  non c'è, il prop resta quello del set.
- Le misure e le foto (coi modelli scritti a mano del seme al posto di quelli approvati): `lab/strutture-modulari/quartieri/`,
  `npx vite-node lab/scripts/strutture-quartieri.ts -- --foto`.
- Sicurezza: nessuna superficie nuova (campi di manifest con la forma controllata, programmi MarkovJunior nei tetti del motore, il Concilio che
  scrive solo nel modulo e nell'atlante, `councilMayWrite`; niente a Lua né al server).
