# Le strutture modulari: il set strutturale e il complesso

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **Il set strutturale come modulo** (ADR-0295, T591; lo studio [`design/strutture-modulari.md`](../design/strutture-modulari.md), la catena M nel § 11):
  un modulo `data` con `bricks` nel manifest (`BrickSetSpec`, `src/kernel/bricks.ts`): l'ambientazione, le lettere della struttura (nome, colore,
  `own` la parte della tavolozza di un edificio che le ridipinge), i tasselli (famiglia, grandezza in vani da 32 × 32 × 32 voxel, peso,
  `indoor`, `covered`, i ruoli della massa `roles` per vano, le cuciture `walk`, i vuoti `void`, i `tags` di `BRICK_TAGS`, i `props` di
  `BRICK_PROPS` per lettere, `program` nella cartella del modulo, `bricks/<nome>.xml`). Il validatore lo vuole solo in un modulo `data`
  (`brickSetErrors`); chi legge il set ne esegue i programmi (`loadBricks`, `structuralSet`, `brickModules`), legge le facce dai voxel (le
  tabelle di T543: `sideFace`, `sidesMeet`, `stacks`), fa i motivi nelle otto simmetrie e il propagatore della `wfc` (`brickSet`) e controlla
  il set. Le masse e le tipologie stanno nello stesso modulo (M2, M3).
- **Il collaudo col cammino del kernel** (`src/kernel/brickproof.ts`, D8 di T568): `walkBrick` chiude il tassello in un anello di muro coi
  passaggi portati fuori, e cammina a piedi (`walkIn` con `from` e `closed`) da un passaggio agli altri e nei vani delle cuciture; `testMassings`
  tesse a mano la tromba delle scale fino al torrino e una casa col soppalco, `compareWalk` vuole che grafo e cammino arrivino negli stessi
  vani, `fabricConflicts` che i vani si accostino; `proveSet` mette insieme tutto (0,4-0,8 s a set).
- **Le maschere, le stanze, la distinta** (`src/kernel/brickfabric.ts`): `cellMasks` dalla massa (`MassingView`: le lettere, l'edificio di ogni
  colonna, le botteghe): il muro di confine, le porte delle botteghe e in cima alla scala esterna, i recinti, i bordi della griglia;
  `fabricRooms` (i vani di stanza dello stesso edificio uniti dai lati aperti dentro o dal tassello, divisi dalle porte), `assignRoomUses` (la
  funzione da `BuildingUse`, piano, grandezza e porta da fuori: `ROOM_USES`), `fabricRecord` (vano per vano tassello, tag, props col riquadro,
  edificio, stanza) e `describeRooms`. Lo Scenografo legge la funzione nelle regole (`InteriorRule.use`, `ruleFor`, lo schema con `use`).
- **Il seme**: `universe/modules/bricks.neapolis/`, `bricks.aurora/`, `bricks.steampunk/`, scritti da `tools/bricks/` (`builders.ts` i
  costruttori dalla quinta prova, `seme.ts` i programmi come scatole di una lettera, `npx vite-node --script tools/bricks/scrivi.ts [-- --check]`):
  la tromba delle scale di T543 in tutti, il soppalco (2 × 1 vani e due piani, il ballatoio di cemento, legno o ferro, la sua scala col piede e
  il pianerottolo), nello steampunk la scala d'emergenza di ferro scuro. `tests/bricks.test.ts` vuole il seme uguale ai costruttori.
- **Le masse e le tipologie nel modulo** (ADR-0297, T592, M2): accanto a `bricks` il manifest ha `massings` (`MassingSpec`: nome, `concept` nella
  lingua del mondo, `ground` `lot` o `block`, `program` in `massings/<nome>.xml`, `layers`, `weight`, `flow: "ours"` solo per la massa di T543) e
  `typologies` (`TypologySpec`: `use` fra `BUILDING_USES`, la tavolozza in dodici parti, `window` fra `WINDOW_KINDS`, `pitch`, `sill`, `height`,
  `width`, `balconies`, `courses`, `cornice`, `plinth`, `ground`, `roof`, `slope`, `dormers`, `chimneys`, `timber`, `texture`, `signs`, `panels`,
  `fins`), `bricks.storey` l'altezza di un piano dell'universo (32-48, D3 A); il validatore ne vuole la forma (`complexErrors`). Il seme
  (`tools/bricks/massings.ts`): `neapolis` l'isolato di T543 coi bassi (`lot`, `block`), la villetta e la torre di dieci piani sul lotto di un luogo
  (D4 A), sette tipologie; `aurora` le case staccate coi giardini, quattro; lo steampunk le officine, tre, coi piani di 34 voxel.
- **Il complesso** (`src/kernel/complex.ts`, `buildComplex`): la massa nel motore sulla griglia che il kernel prepara (`preparedGround`: 7 × 7 vani
  per il lotto di un luogo, 15 × 15 con la croce di strade per un blocco), gli edifici dal livello degli edifici (`#100 + 4k + h`, la tipologia k),
  le maschere (`cellMasks`), l'onda col risolutore della `wfc` del motore (`weave`, dentro i tetti del mondo), la ricucitura (`stitch`, mai fra
  due edifici), i voxel nella tavolozza di ogni edificio (`assemble`, `Colours`: al più 255 colori), i due passi del kernel
  (`src/kernel/complexpasses.ts`: `dressFacades` col programma `FACADE_XML` su un foglio di tutte le facciate, `roofPlans` e `roofComplex` coi
  programmi `roofXml`; una terrazza solo dove una scala arriva, D7 A), lo stiramento all'altezza dei piani (`stretchVoxels`, `complexStorey`: un
  blocco di cinque strati al più a 34), il collaudo del seme (`proveComplex`: `walkIn` sui voxel finali da fuori, ogni vano del grafo e ogni
  stanza dei pian terreni raggiunti, se no il seme seguente, `nextComplexSeed`, per conto e mai per orologio, fino a otto, `COMPLEX_RETRIES`,
  dentro `COMPLEX_TIME`; un seme caduto per il tempo prima di quello preso fa il complesso `late`, una mezza forma che non si tiene; se nessuno
  si tesse la forma fallisce e il kernel scrive la mancanza della massa, `complexFailed`, T617, ADR-0309) e la distinta (`fabricRecord`) con la funzione
  delle stanze. Il collaudo di un set (`proveSet`) cammina i tasselli anche all'altezza dei piani del suo universo. Tempi: un lotto 1,3-3 s, la
  torre 5-6 s, un blocco 7-11 s.
- **La forma del complesso** (`src/kernel/forms.ts`): il modello `complex-<ambientazione>-<massa>` (`complexModelId`) le forme lo conoscono dal
  modulo (`complexOf`, la voce del kernel: `structure`, Enorme o Gargantuesca, a 16, otto semi; `entryTiles`, `structureBox` da `complexBox`; nessuna
  azione), `request` porta `FormRequest.complex` (la cartella, la massa, i file del modulo, `moduleFiles`), `runForm` lo tesse (`complexForm`, anche nel
  worker), `formKey` tiene il seme, la massa, il programma della massa e l'impronta dei file del modulo; la forma porta `FormResult.complex`
  (`ComplexInfo`: gli edifici, la distinta, la prova). L'arredo (`src/kernel/complexinterior.ts`, `furnishComplex`): edificio per edificio su un
  ritaglio, con la guardia di T409, le regole dello Scenografo per funzione (`RoomsOf` in `interiorRooms` e `furnishWithRules`: la stanza tiene i
  centri della sua funzione, un mobile sta tutto in essi), al più `COMPLEX_FURNISHING.buildings` edifici; lo Scenografo riceve le funzioni
  (`MeasuredSeed.of`, `roomUsesOf`, lo schema con `use`). Le regole che sceglie restano sulla voce del complesso in `models/index.json`
  (`Kernel.setInterior`, T596, ADR-0304): una voce del kernel con la classe, la taglia, il nome e l'interno soltanto, mai un programma in `models/`;
  prima di T596 `setInterior` voleva il programma e l'interno di un complesso non restava mai.
- **Nel mondo** (`src/kernel/kernel.ts`): `universe.json → complexes` (scritto dalla Genesi, `chooseNature`, per un tema con un set:
  `THEME_SETTINGS`; `complexModuleOf`, `Kernel.complexModule`) e accanto `universe.json → setting`, l’ambientazione detta (T620, ADR-0310):
  il `setting` del set dei complessi, scritto dalla Genesi coi complessi, per un universo di prima dalla migrazione `0.12 → 0.13`
  (`settingFor0_13`: il nome, se è un’ambientazione, o il titolo del tema, inglese del seme o italiano di prima: orichalcum è `steampunk`),
  scelto dal master (`Kernel.setSetting` fra `Kernel.complexSettings()`, la riga «Ambientazione» della console); `complexModuleOf` la legge prima
  del nome e del testo del tema, e una detta che nessun modulo ha non ne prende un’altra; in un piano nuovo di un abitato (`settles`) lontano dalla partenza
  (`COMPLEX_FROM`) a volte (`COMPLEX_CHANCE`, `COMPLEX_BLOCKS` dal seme e dal luogo) la struttura del complesso va prima (`askComplex`,
  `structures[].complex`, il seme `reuseSeed`) e prende il lotto di un blocco (`claimComplexBlock`): il luogo stesso come blocco di 1 × 1 col lotto
  di 14 (`LEAST_BLOCK`, `complexShapeFor`) o un 2 × 2 col lotto di 30, gli altri tre col piano del kernel; mai fra le taglie rare né dove si chiede
  una gargantuesca, in una regione del master, alla partenza. Il Cartografo non lo scrive nel piano: sceglie il quartiere della regione (ADR-0302, sotto).
- **Ai client** (`src/session/files.ts`): `bricks`, `massings`, `typologies` del manifest e i programmi `bricks/`, `massings/` di un modulo col set
  (`COMPLEX_FIELDS`, `COMPLEX_PROGRAM`); le premesse del modulo restano a casa. I test: `tests/complex.test.ts`.
- **Le tipologie come dato** (ADR-0299, T593, M3): la tipologia dice anche la tromba delle scale vista da fuori (`stairwell`: `windows`, `strip` una
  feritoia vetrata a ogni piano che copre le aperture del nucleo, `blind`), lo zoccolo di tutto il pian terreno di mattoni (`plinth: brick`, i giunti
  a corsi di tre voxel sfalsati), se le sue stanze prendono il soppalco (`mezzanine`, `MassingView.allows` nelle maschere) e le funzioni delle sue
  stanze (`rooms` `{ ground, upper }`, `RoomPlan` in `assignRoomUses`: la più grande prima, le altre come l'ultima). Il kernel la tiene alla coerenza
  in due passi: **i dati** (`typologyErrors`, dentro `typologiesErrors` e quindi nel validatore dei moduli e in `complexModules`: le finestre nella
  loro parte di campata e nel piano, i balconi solo con la portafinestra, i pannelli col nastro, niente graticcio sul cemento, la bottega con le
  botteghe; ciò che si legge sul muro, telai, cornici, tetto, persiane, travi, mai una sua sfumatura, `colourDistance` ≥ 64, il muro non del colore
  del vetro; le sale pubbliche e le camere d'albergo solo dove l'edificio le ha) e **la prova** (`proveTypology`, ~1,3 s: l'edificio di `probeXml`,
  4 × 3 vani e tre piani con la tromba delle scale su un lato, fatto da `buildComplex` nel set del modulo con `measure` e misurato da
  `facadeCoherence` di `src/kernel/coherence.ts`, la misura della quinta prova; le soglie `TYPOLOGY_COHERENCE`, dal primo piano sopra botteghe e
  pilotis, il nucleo a parte per il ritmo e le forme). La prova non sta nel validatore (costa): la vuole chi scrive una tipologia (il Concilio, M5)
  e `tests/typologies.test.ts` per ogni tipologia del seme. Il seme (`tools/bricks/massings.ts`, le note dell'autore del 29/11): `neapolis` dieci
  tipologie, le palazzine di T568 coi colori più freddi e quelle di T543 (`palazzina-mattoni` col pian terreno di mattoni e la tromba delle scale a
  vista, `palazzina-travertino` sul bugnato), la stecca, le case popolari, la villetta e la torre brutaliste, le strade d'asfalto e i cortili di
  cemento, le scale esterne dei cortili più rare; `aurora` prima le case con la scala dentro, poi al più un profferlo dove resta posto (`stairs`), la
  locanda con la taverna; lo steampunk la scala d'emergenza di ferro posata dalla massa contro due edifici con la porta in cima (`escapes`: l'onda non
  la sparge più nei cortili), i soppalchi di ferro più frequenti, l'albergo di mattoni gialli e ghisa. Nei nodi `one` di una massa, sotto la
  semantica del contratto, il `p` di una regola non pesa: decide il numero dei passi. Misure e foto: `npx vite-node lab/scripts/strutture-tipologie.ts
  -- --foto`, in `lab/strutture-modulari/tipologie/`.
- **Le premesse e le masse dell'Architetto** (ADR-0301, T594, M4): `premises` del modulo (quelle dell'autore per l'universo) e
  `massings[].premises` (ciò che una massa promette), `MassingPremises` con `storeys`, `footprint`, `buildings` per ogni edificio e seme,
  `touching` e `green` in media, ognuna `{ min, max }` (`premisesErrors`); una massa tiene l'intersezione (`premisesFor`). In
  `src/kernel/massing.ts`: `measureMassing` sulle lettere (`STOREY_LETTERS`, gli edifici come si vedono `apartBuildings`), `premisesBroken`,
  `choiceXml` e `withChoice` (la scelta delle tipologie che il kernel aggiunge, la stessa del seme), `proveMassing` (forma, sei semi
  `MASSING_PROOF_SEEDS`, il torrino che si apre su una terrazza oltre `T`, `turretErrors`, T596, ADR-0304, premesse, con `weave` l'onda e il
  cammino col `buildComplex` senza i passi a tre semi, `MASSING_WEAVE_SEEDS`: l'onda di ognuno si chiude da sé, se no la massa è fragile e torna
  col seme, T617, ADR-0309; un'onda le cui condizioni iniziali si contraddicono torna coi vani che la contraddicono, `waveWhy` in
  `src/kernel/wavewhy.ts` col `buildComplex` a `explain`: la scatola più piccola attorno al vano che si svuota per primo, il filtro per
  eliminazione a blocchi, per i vani più vicini il tassello che più si avvicina a starci coi lati e le facce che non si accordano, le lettere
  che il set metterebbe lì, il passaggio verso un altro edificio; tetti `WAVE_WHY`, solo nel collaudo, T618, ADR-0313). L'Architetto
  (`src/kernel/agents/architect.ts`, `writeMassing`, compito `genesis.massing`, lo Scultore delle strutture con la specialità `architect` e la
  guida `prompts/agents/sculptor/massing.md`) scrive alla Genesi una massa del lotto di un luogo per il suo universo
  (`Kernel.genesisMassing`, dopo la Fucina): la griglia, le lettere, come sta un edificio, il livello degli edifici con le classi `a`-`d`, le
  premesse, le tipologie, un esempio del modulo; un ritorno col motivo e le misure; i modelli locali il campione (`sampleMassing`). Il seme
  (`tools/bricks/massings.ts`, `PREMISES`): `aurora` ≤ 3 piani, ≤ 12 vani, mai accostate, verde ≥ 0,5; `neapolis` ≤ 10 piani, l'isolato
  accostato ≥ 0,5, la villetta sola, la torre ≥ 8 piani; lo steampunk 2-4 piani, ≤ 16 vani, staccate. Le scale esterne di `aurora` e dello
  steampunk solo sul piede `x` e la testa `u` della massa (`GroundKit.stairs`), mai in un cortile né su un terrazzo;
  dove le posano le masse lo dicono le tipologie come dato (sopra, T593: al più un profferlo in un blocco di `aurora`, due scale d'emergenza in uno
  dello steampunk, nessuna sul lotto di un luogo). I test: `tests/massing.test.ts`.
- **I quartieri delle regioni e ciò che cresce** (ADR-0302, T595, M5): il **quartiere** è un dato del modulo (`quarters`, `QuarterSpec`: il
  nome, ciò che il mondo lo chiama, i pesi 0-1 delle masse e delle tipologie, le quote delle varianti dei vani; `quartersErrors` in
  `complexErrors`); scritto non cambia più. La prima volta che un luogo di una regione è un complesso (`askComplex`, ora asincrona) il
  Cartografo sceglie il quartiere della regione (`region.quarter`, `chooseQuarter` in `src/kernel/agents/quarters.ts`; i luoghi pianificati
  insieme aspettano una scelta sola, `quarterFor`), fra quelli del modulo o uno nuovo; la regola del kernel e dei modelli locali è
  `ruleQuarter`; l'atlante lo tiene (`Region.quarter`), il piano anche (`structures[].quarter`), e il complesso indossa
  `complex-<ambientazione>-<massa>.<quartiere>` (`complexModelId`, le forme ne registrano uno per massa e quartiere; `ComplexRequest.quarter`
  nella chiave). La massa del luogo si tira coi pesi del quartiere (`massingFor`); in `runMassing` ogni edificio come si vede
  (`apartColumns`) tira la sua tipologia coi pesi del quartiere fra quelle che la massa veste (`wearableTypologies`: i simboli del programma
  e `TypologySpec.massings`), dal seme e dalla prima colonna, mai quella di un vicino se ce n'è un'altra (`quarterTypologies`); il seme di un
  complesso di un luogo è uno di 2²⁴ (`complexSeed`). Un quartiere nuovo può chiedere di crescere, dentro le strutture nuove dell'ora
  (`newStructureAllowed`, `structureHour`; `growForQuarter`): una **tipologia** (`writeTypology`: le forme dall'Architetto,
  `typology.forms`; la tavolozza dall'Artista con la guida di stile, `typology.palette`; `typologiesErrors` e `proveTypology`, un ritorno a
  chi riguarda: la tavolozza all'Artista, il resto all'Architetto), una **massa** (`writeMassing` col compito `massing.write` e il desiderio
  della regione) e una **variante di un vano** (`writeBrick`, `set.brick`); quartiere, crescita e atlante in un commit del Concilio. I seme:
  `tools/bricks/massings.ts` (`QUARTERS`).
- **Le varianti dei vani** (ADR-0302): un tassello con `variantOf` è una variante di un tassello di un vano solo di strada, cortile o terrazzo
  (`VARIANT_FAMILIES`), della sua famiglia, coi suoi ruoli; `brickSet` non ne fa motivi dell'onda e le tiene in `BrickSet.variants` se le
  facce sono quelle del tassello (`variantProblems`: i quattro lati e il pavimento); `proveSet` le cammina al suo posto. Dopo l'onda
  `wearVariants` dà a ogni vano del tassello una variante per la quota del quartiere (`QuarterSpec.variants`), dal seme e dal vano: il motivo
  del tassello nella stessa simmetria coi voxel della variante, quindi grafo, maschere e ricucitura restano; un complesso senza quartiere o di
  un altro quartiere non la indossa mai. L'Architetto la scrive per una regione (`writeBrick`, la base `variantBase`, i controlli
  `brickProblems`: la forma, il programma, le facce, il cammino, i props).
- **I props dai tag** (ADR-0302, `src/kernel/complexprops.ts`): i props dei tasselli di un vano solo all'aperto (`replaceable`) vestono il
  modello della libreria `prop-<ambientazione>-<tipo>` (`propModelId`, `PROP_CLASS`, `PROP_WORDS`; il lucernario no) e, per posto, una variante
  (`PROP_VARIANTS`, `variantsOf`: sul terrazzo i panni stesi o il lavatoio con la tettoia al posto della transenna di `neapolis`), tirata dal
  seme e dal vano (`dressProps`, prima dei due passi). Il `ModelDirector` li chiede quando un complesso è a portata (`missing`, `wantedProps`,
  `SculptRequest.approved`: `model.reuse` offre solo i modelli col voto dell'Artista ≥ `EXAMPLE_SCORE` o scritti a mano, poi lo Scultore). Un
  modello entra (`propFit`, in cache): fuori dalla fascia dei lati (`PROP_BAND`), ciò che sta ad altezza d'uomo fuori dal grembiule davanti
  al mezzo di ogni lato aperto (`propFloor`, `PROP_APRON`), vicino a dove stava il prop, la scala più grande che regge (`PROP_SCALES`), solo
  nell'aria, se il vano tiene le facce (`faceKeeps`) e il cammino del tassello (`walkBrick`). Le forme portano i modelli che la libreria ha
  (`ComplexRequest.props`, nella chiave e nell'impronta `hashOf`; `furniturePiece` a 16 voxel per casella), la distinta dice il modello
  (`PropRecord.model`), la forma quanti (`ComplexInfo.props`, `ComplexInfo.variants`). Se il collaudo del seme perde qualcosa coi modelli e le
  varianti, i vani accanto tornano come il set li ha, poi tutti (`buildComplex`): mai un complesso peggiore di prima. Misure e foto:
  `npx vite-node lab/scripts/strutture-quartieri.ts -- --foto`, in `lab/strutture-modulari/quartieri/`. I test: `tests/quarters.test.ts`.
- **Il set del sottosuolo** (ADR-0306, T611, U1 dello studio [`design/sottosuolo-a-blocchi.md`](../design/sottosuolo-a-blocchi.md)): accanto a
  `bricks` il manifest del modulo può avere `under`, lo stesso `BrickSetSpec` con `layer: "under"` (`BRICK_LAYERS`, `layerOf`): i ruoli dei
  tasselli sono le lettere della **massa del sottosuolo** (`UNDER_ROLES`: la terra `E`, la cantina `C`, la fogna `W`, il tombino `M`, la
  galleria `G`, il binario della stazione `I`, la banchina `P` e i due vani di ogni scala, `q Q` della cantina, `s Z` di servizio, `p X` il piede
  della metropolitana, `k K` il segmento sotto la bocca; alcune lettere sono quelle della superficie con un altro senso: lo strato del set dice
  quale tabella vale), i tag anche quelli di `UNDER_TAGS` (`earth`, `cellar`, `sewer`, `manhole`, `tunnel`, `station`, `platform`), i
  programmi in `under/<nome>.xml`. Il validatore (`brickSetErrors(raw, layer)`, `underSetErrors`): `under` solo in un modulo `data` accanto a
  `bricks`, dello stesso `setting`, nessun tassello col nome di uno della superficie; `bricks` è sempre la superficie. `brickModules` dà il set
  del sottosuolo che regge (`under`); `complexModules` e le forme lo ignorano: lo tesse U2 (T612). **Il collaudo**: `walkBrick` cammina dai
  pavimenti dei passaggi (`walkIn` con `fromFloors`, che fa raggiunti i pavimenti da cui parte, anche alti nella griglia: la banchina a sei voxel
  dal fondo; `bodyGround` e `groundOfForm` con `from`); un segmento di scala con la tromba e senza passaggi suoi si collauda solo impilato
  (`stackedOnly`), e `proveSet` vuole una massa di prova che lo impili; le masse di prova del sottosuolo (`underTestMassings`, per lettere, la
  terra attorno, `compareWalk` con `fromFloors`): la cantina sotto il nucleo, la fogna con la scala di servizio e il tombino, la scala della
  metropolitana dalla banchina al segmento sotto la bocca col binario della stazione e le gallerie (0,3 s). **Il seme**: `bricks.neapolis` col
  set di T598 (35 tasselli, `tools/bricks/under.ts`, scritto da `seme.ts`): la banchina un gradino sopra il letto del binario nel piano di 32
  (D1 A di T598); le scatole MarkovJunior sono le stesse della prova. Ai client `under` e `under/` non arrivano ancora (regola 8f: li nominerà U2).
  I test: `tests/sottosuolo.test.ts`.
- **I pianeti e le stazioni** (ADR-0307, T597, M7; D11 A di T568): un quartiere può dire la sua **fascia** (`QuarterSpec.band`, 0-8,
  `quartersOfBand`): in un mondo coi pianeti un luogo tira solo quelli della sua fascia, in uno senza solo quelli senza fascia; il set resta
  condiviso. Su un pianeta (`quarterFor`) una regione sceglie fra i quartieri del pianeta (il nuovo prende la fascia), un luogo fuori dalle
  regioni ha il primo quartiere del pianeta, chiesto al Cartografo come per una regione (`bandRegion`: il nome e la natura del pianeta) o, senza
  risposta che regge e coi modelli locali, la regola del kernel (`bandQuarterRule`: un quartiere della terra tirato dal seme del pianeta coi pesi
  tirati di nuovo); al Cartografo vanno solo i quartieri della fascia e le masse delle città. Mai un complesso attorno all'approdo di un pianeta
  (`complexFar`). La **sala della stazione**: una massa con `body: station` (`MASSING_BODIES`, solo `ground: lot`) sta solo su una stazione e lì
  sola (`massingFor(…, body)`); in `askComplex` un luogo dell'orbita di un mondo del vuoto tutto di pavimento di una stazione tira il complesso
  (`complexDrawn`) e veste la massa della stazione, qualunque ambiente abbia, senza quartiere; un asteroide mai. Il seme (`stationXml`, la massa
  `station` di ogni modulo, le tipologie `stazione-cupola` e `stazione-modulo` in coda): la sala di 3 × 3 vani e due piani con la scala dentro e
  la **cupola**, i moduli bassi dello scafo dove l'ambientazione lascia un piano solo, le passerelle dritte al bordo del lotto; gli approdi delle
  capsule restano del kernel. La cupola è un tetto delle tipologie (`roof: dome`, `ROOF_SHAPES`): `roofComplex` la alza sull'ellisse dentro il
  contorno della cima col programma `domeXml` (`DOME`: il tamburo, il guscio ripido, a 45°, poi piatto). Misure e foto:
  `npx vite-node lab/scripts/strutture-stazione.ts -- --foto`, in `lab/strutture-modulari/stazione/`. I test: `tests/stazioni-pianeti.test.ts`.
