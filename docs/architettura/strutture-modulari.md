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
  colonna, le botteghe): il muro di confine (e un tassello di più vani tutto in un edificio, T615), le porte delle botteghe e in cima alla scala esterna, i recinti, i bordi della griglia;
  `fabricRooms` (i vani di stanza dello stesso edificio uniti dai lati aperti dentro o dal tassello, divisi dalle porte), `assignRoomUses` (la
  funzione da `BuildingUse`, piano, grandezza e porta da fuori: `ROOM_USES`), `fabricRecord` (vano per vano tassello, tag, props col riquadro,
  edificio, stanza) e `describeRooms`. Lo Scenografo legge la funzione nelle regole (`InteriorRule.use`, `ruleFor`, lo schema con `use`).
- **Il seme**: `universe/modules/bricks.neapolis/`, `bricks.aurora/`, `bricks.steampunk/`, scritti da `tools/bricks/` (`builders.ts` i
  costruttori dalla quinta prova, `seme.ts` i programmi come scatole di una lettera, `npx vite-node --script tools/bricks/scrivi.ts [-- --check]`):
  la tromba delle scale di T543 in tutti, il soppalco (2 × 1 vani e due piani, il ballatoio di cemento, legno o ferro, la sua scala col piede e
  il pianerottolo), nello steampunk la scala d'emergenza di ferro scuro e, da T616, le stanze delle case strette, il terrazzino con la ringhiera
  di ferro e il ponte ad arco di ferro battuto (sotto). Ogni varco è largo 14 voxel, come il portone: la porta, il fondo del corridoio, la porta
  del pianerottolo della tromba e il cancello del recinto, così una persona del mondo (`PERSON_R`) ci passa (T710, ADR-0388; prima 12, e un
  cortile raggiunto solo da una porta era chiuso). `tests/bricks.test.ts` vuole il seme uguale ai costruttori, `tests/varchi-complessi.test.ts`
  ogni passaggio largo quanto una persona. Gli universi prendono i programmi dei tasselli che non hanno cambiato dal seme col kernel (`upgradeFromSeed`).
- **Le masse e le tipologie nel modulo** (ADR-0297, T592, M2): accanto a `bricks` il manifest ha `massings` (`MassingSpec`: nome, `concept` nella
  lingua del mondo, `ground` `lot` o `block`, `program` in `massings/<nome>.xml`, `layers`, `weight`, `flow: "ours"` solo per la massa di T543) e
  `typologies` (`TypologySpec`: `use` fra `BUILDING_USES`, la tavolozza in dodici parti, `window` fra `WINDOW_KINDS`, `pitch`, `sill`, `height`,
  `width`, `balconies`, `courses`, `cornice`, `plinth`, `ground`, `roof`, `slope`, `dormers`, `chimneys`, `timber`, `texture`, `signs`, `panels`,
  `fins`), `bricks.storey` l'altezza di un piano dell'universo (32-48, D3 A); il validatore ne vuole la forma (`complexErrors`). Il seme
  (`tools/bricks/massings.ts`): `neapolis` l'isolato di T543 coi bassi (`lot`, `block`), la villetta e la torre di dieci piani sul lotto di un luogo
  (D4 A), sette tipologie; `aurora` le case staccate coi giardini, quattro; lo steampunk, coi piani di 34 voxel, da T616 le schiere della
  Londra vittoriana (sotto).
- **Il complesso** (`src/kernel/complex.ts`, `buildComplex`): la massa nel motore sulla griglia che il kernel prepara (`preparedGround`: 7 × 7 vani
  per il lotto di un luogo, 15 × 15 con la croce di strade per un blocco), gli edifici dal livello degli edifici (`#100 + 4k + h`, la tipologia k),
  le maschere (`cellMasks`), l'onda col risolutore della `wfc` del motore (`weave`, dentro i tetti del mondo), la ricucitura (`stitch`, mai fra
  due edifici; anche verso i vani aperti del pian terreno, `openGround`, ADR-0363), i voxel nella tavolozza di ogni edificio (`assemble`,
  `Colours`: al più 255 colori; i colori del sottosuolo contati subito dopo, `reserveUnderColours`, e oltre le 255 lettere facciate e tetti
  prendono il colore più vicino, `Colours.near`, ADR-0363), i due passi del kernel
  (`src/kernel/complexpasses.ts`: `dressFacades` col programma `FACADE_XML` su un foglio di tutte le facciate, `roofPlans` e `roofComplex` coi
  programmi `roofXml`; una terrazza solo dove una scala arriva, D7 A), lo stiramento all'altezza dei piani (`stretchVoxels`, `complexStorey`: un
  blocco di cinque strati al più a 34), il collaudo del seme (`proveComplex`: `walkIn` a piedi sui voxel finali da fuori, ogni vano del grafo
  e ogni stanza dei pian terreni raggiunti, e col corpo di una persona del mondo, `PERSON_R`, ogni vano aperto del pian terreno, strada,
  cortile, giardino, portico, `ComplexProof.openOut`, ADR-0363; non il vano sopra le rampe di una bocca del sottosuolo, che è della scala e lo
  prova il cammino del sottosuolo, `mouthFlights`, ADR-0388: tolgono i modelli accanto e scelgono fra i semi provati, mai un seme in
  più; se il grafo o una stanza mancano il seme seguente, `nextComplexSeed`, per conto e mai per orologio, fino a otto, `COMPLEX_RETRIES`,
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
- **L'arredo senza lo Scenografo** (T646, ADR-0326): un complesso la cui voce non ha l'interno porta le regole del kernel per funzione
  (`complexSeedInterior`: una regola per funzione coi mobili della libreria il cui id o nome dice una cosa di quella stanza, mai le parti; autore
  `kernel`; ingresso e bagno sgombri); `Forms.interiorSpec` dà quello della voce (`ownInterior`) o questo, e il direttore degli interni chiede
  ancora lo Scenografo (`wants` guarda solo `ownInterior`). Il ritaglio di un edificio si allarga (`CROP_MARGINS`: uno, due, tre vani) finché il
  cammino arriva alle sue stanze (la torre si sale dal lotto); ogni edificio si arreda sulla griglia tessuta e i colori dei mobili diventano
  del complesso per aspetto, uno per aspetto, il più vicino oltre le 255 lettere (un blocco ne usa ~236). Il più vicino vale anche dentro il ritaglio
  (T654, ADR-0337, `nearestLetter`): un blocco che tesse tutte le 256 lettere (quello di neapolis col sottosuolo) prima lasciava fuori ogni
  pezzo prima della guardia; un edificio con azioni sulle lettere (la porta che si apre) lascia fuori come prima. L'arredo di un edificio
  rende dopo ogni cammino (`furnishWithRulesSteps`). Nessun mobile in una porta né sulla casella davanti, da entrambi i lati (T681, ADR-0359):
  il piano tiene ogni porta di ogni piano (`keepDoors`), non solo quella d'ingresso del ritaglio; prima un letto poteva stringere la porta
  di una camera fino alla larghezza di un corpo. **Le stanze arredate tutte** (T682, ADR-0362): su un piano di un edificio dove il registro
  non ha stanze ogni cella di corridoio è una stanza dell'arredo con la funzione che l'edificio darebbe lì (`furnishingRooms`, letta da
  `roomUseAt`; il registro non cambia; nelle celle a più porte entrano solo i pezzi di mezza casella); un pavimento di più funzioni è tante
  stanze, la sala è la più grande dell'edificio, non del ritaglio; il numero della regola cresce con la stanza (`USE_ROUND`), un pezzo di
  ogni id prima, a giri; i piani delle regole sono quelli del registro (`complexStoreyAt`, `RoomsOf.storeyOf`, anche per ciò che vede lo
  Scenografo); dopo le regole dello Scenografo o del ruolo il kernel mette le sue per funzione (`Forms.interiorBase`); al più dodici
  edifici. **I mobili che una funzione deve avere** (T711, ADR-0389): le regole del kernel separano il tavolo dalla sedia (`furniture.ts`; le
  parole, e ciò che ogni funzione e ogni zona prende, nei dati: `world.settings → furniture`, `rooms`, ADR-0443, uguali sul server e nei client), la cucina e la sala da pranzo hanno anche la sedia, e il numero di una regola è almeno quante cose diverse la libreria ha
  per la funzione; le regole dello Scenografo di un complesso si completano (`completeUseRules`): una regola della cucina, del soggiorno o della
  sala da pranzo che non nomina un tavolo o una sedia prende il primo della libreria, dopo i suoi, e il suo numero cresce di uno per ognuno,
  e una di quelle funzioni senza una regola sua ha quella del kernel davanti alla prima regola senza funzione, se ha un tavolo o una sedia;
  senza un tal mobile restano quelle. I mobili nuovi li chiede il genere `furniture` del direttore della libreria (→ `concilio.md`). La misura: `lab/scripts/arredo-stanze.ts`. I test: `tests/arredo-complessi.test.ts`, `tests/arredo-alfabeto-pieno.test.ts`, `tests/arredo-porte.test.ts`,
  `tests/arredo-stanze.test.ts`.
- **Nel mondo** (`src/kernel/kernel.ts`): `universe.json → complexes` (scritto dalla Genesi, `chooseNature`, per un tema con un set:
  `THEME_SETTINGS`; `complexModuleOf`, `Kernel.complexModule`) e accanto `universe.json → setting`, l’ambientazione detta (T620, ADR-0310):
  il `setting` del set dei complessi, scritto dalla Genesi coi complessi, per un universo di prima dalla migrazione `0.12 → 0.13`
  (`settingFor0_13`: il nome, se è un’ambientazione, o il titolo del tema, inglese del seme o italiano di prima: orichalcum è `steampunk`),
  scelto dal master (`Kernel.setSetting` fra `Kernel.complexSettings()`, la riga «Ambientazione» della console); `complexModuleOf` la legge prima
  del testo del tema, mai dal nome dell'universo (T676c: ogni universo nato dal seme si chiama `aurora`, e la migrazione `0.12 → 0.13` l'ha già
  scritta dal nome una volta), e una detta che nessun modulo ha non ne prende un’altra; i quartieri dei complessi vanno al Cartografo (Genesi e
  arricchimento, `drawGenesisDistributions`, `enrichWeights`) solo dove `complexes` è acceso; in un piano nuovo di un abitato (`settles`) lontano dalla partenza
  (`COMPLEX_FROM`) a volte (`COMPLEX_CHANCE`, `COMPLEX_BLOCKS` dal seme e dal luogo) la struttura del complesso va prima (`askComplex`,
  `structures[].complex`, il seme `reuseSeed`) e prende il lotto di un blocco (`claimComplexBlock`): il luogo stesso come blocco di 1 × 1 col lotto
  di 14 (`LEAST_BLOCK`, `complexShapeFor`) o un 2 × 2 col lotto di 30, gli altri tre col piano del kernel; mai fra le taglie rare né dove si chiede
  una gargantuesca, in una regione del master, alla partenza. Il Cartografo non lo scrive nel piano: sceglie il quartiere della regione (ADR-0302, sotto).
- **Il taglio sopra la testa** (T644): il renderer taglia al piano `CUT` (1,15 sopra il pavimento) la struttura che `structureAt(x, y, z)`
  trova; un complesso solo dove qualcosa di suo sta sopra il pavimento più vicino ai piedi, in un vano di uno dei suoi edifici (il registro,
  `builtBays`) o sotto il suolo: i vani coperti, i piani sotto il successivo, le scale dei nuclei, il sottosuolo; mai la strada, i cortili
  (il pozzo, l'albero, i panni stesi non sono un tetto) né un terrazzo all'aperto, che pure hanno un pavimento nella griglia (la soletta del
  sottosuolo). In uno specchio un edificio finito arriva senza `structure` (solo lo stadio di uno in costruzione, T245e): lo si riconosce dal
  modello (`buildingForm`: un complesso, o la classe `structure`/`building`). I test: `tests/taglio-complessi.test.ts`.
- **Ai client** (`src/session/files.ts`): `bricks`, `massings`, `typologies` del manifest e i programmi `bricks/`, `massings/` di un modulo col set
  (`COMPLEX_FIELDS`, `COMPLEX_PROGRAM`); delle premesse del modulo solo le quote dei piani (`PREMISE_FIELDS`, T754: la tessitura le legge, e senza un
  client disegnerebbe complessi diversi dal server), le altre e `underPremises` restano a casa, lette solo dalle prove; dal T724 (ADR-0391)
  escono anche `units`, `plans` e i programmi di `plans/`, che la tessitura legge. I test: `tests/complex.test.ts`, `tests/complessi-client.test.ts`.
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
  locanda con la taverna; lo steampunk la scala d'emergenza di ferro posata dalla massa contro un edificio con la porta in cima (l'onda non
  la sparge più nei cortili), i soppalchi di ferro, l'albergo di mattoni gialli e ghisa. Nei nodi `one` di una massa, sotto la
  semantica del contratto, il `p` di una regola non pesa: decide il numero dei passi. Misure e foto: `npx vite-node lab/scripts/strutture-tipologie.ts
  -- --foto`, in `lab/strutture-modulari/tipologie/`.
- **Le premesse e le masse dell'Architetto** (ADR-0301, T594, M4): `premises` del modulo (quelle dell'autore per l'universo) e
  `massings[].premises` (ciò che una massa promette), `MassingPremises` con `storeys`, `footprint`, `buildings` per ogni edificio e seme,
  `touching` e `green` in media, ognuna `{ min, max }` (`premisesErrors`); una massa tiene l'intersezione (`premisesFor`), tranne una massa a sé
  (`massings[].landmark: true`, solo nel seme: la torre di `neapolis`), che del limite sugli edifici tiene solo il suo (T615, ADR-0313). In
  `src/kernel/massing.ts`: `measureMassing` sulle lettere (`STOREY_LETTERS`, gli edifici come si vedono `apartBuildings`), `premisesBroken`,
  `choiceXml` e `withChoice` (la scelta delle tipologie che il kernel aggiunge, la stessa del seme), `proveMassing` (forma, sei semi
  `MASSING_PROOF_SEEDS`, il torrino che si apre su una terrazza oltre `T`, `turretErrors`, T596, ADR-0304, premesse, con `weave` l'onda e il
  cammino col `buildComplex` senza i passi a tre semi, `MASSING_WEAVE_SEEDS`: l'onda di ognuno si chiude da sé, se no la massa è fragile e torna
  col seme, T617, ADR-0309; un'onda le cui condizioni iniziali si contraddicono torna coi vani che la contraddicono, `waveWhy` in
  `src/kernel/wavewhy.ts` col `buildComplex` a `explain`: la scatola più piccola attorno al vano che si svuota per primo, il filtro per
  eliminazione a blocchi, per i vani più vicini il tassello che più si avvicina a starci coi lati e le facce che non si accordano, le lettere
  che il set metterebbe lì, il passaggio verso un altro edificio; tetti `WAVE_WHY`, solo nel collaudo, T618, ADR-0315; prima dell'onda, con
`weave` su ogni seme di prova, le regole dei tasselli lette sulle lettere, `bayErrors`: la porta del pianerottolo `q` `k` `j` solo sul lato
opposto alla rampa, lì mai aria, rampa né un altro edificio, l'aria solo dove una scala esterna del set può stare sotto, `stairFeetOf`; ogni
stanza ha da dove entrare; sopra stanze, portici e cima del nucleo un solaio, il nucleo che sale coi suoi segmenti; T634, ADR-0320). L'Architetto
  (`src/kernel/agents/architect.ts`, `writeMassing`, compito `genesis.massing`, lo Scultore delle strutture con la specialità `architect` e la
  guida `prompts/agents/sculptor/massing.md`) scrive alla Genesi una massa del lotto di un luogo per il suo universo
  (`Kernel.genesisMassing`, dopo la Fucina): la griglia, le lettere, come sta un edificio, il livello degli edifici con le classi `a`-`d`, le
  premesse, le tipologie, un esempio del modulo; un ritorno col motivo e le misure; i modelli locali il campione (`sampleMassing`). Il seme
  (`tools/bricks/massings.ts`, `PREMISES`): `aurora` ≤ 3 piani, ≤ 12 vani, mai accostate, verde ≥ 0,5; `neapolis` ≤ 10 piani e almeno due edifici sul lotto (il lotto di un luogo è un quartiere, T615, ADR-0313: nelle insulae una coppia di palazzi di altezze
  diverse su ogni seme), l'isolato accostato ≥ 0,5, la villetta in un angolo del giardino coi suoi annessi di un piano, la torre ≥ 8 piani e a sé; lo steampunk 2-4 piani, ≤ 16 vani e, da T616, almeno due edifici, le case accostate in schiera. Le scale esterne di `aurora` e dello
  steampunk solo sul piede `x` e la testa `u` della massa (`GroundKit.stairs`), mai in un cortile né su un terrazzo;
  dove le posano le masse lo dicono le masse (al più un profferlo in un blocco di `aurora`; nello steampunk, T616, una scala d'emergenza sul
  lotto di un luogo e tre su un blocco, dal cortile a una porta del primo piano). I test: `tests/massing.test.ts`.
- **I piani di un universo** (ADR-0365, T689; l'autore il 6/12: in `aurora` per lo più uno o due piani, di rado tre, anche nei complessi): le
  premesse del modulo (o di una massa) dicono le quote dei piani (`storeyShares`, i piani «1»-«12» → il peso; `storeySharesErrors`; una massa
  a sé solo le sue, la stazione nessuna, `storeySharesFor`). Il kernel le legge in `runMassing` (`storeysByShares`): ogni edificio come si
  vede tira i suoi piani dal seme e dalla prima colonna, e i più alti scendono colonna per colonna (vanno i piani sotto l'ultimo; a un piano il
  piede del nucleo è una stanza), mai sotto la porta di una scala esterna o di un ponte accanto, mai a un piano col torrino, mai alzati. Le
  quote sono di tutti gli edifici: i piani che la massa dà da sé, misurati una volta per programma su 32 semi fissi (`ownStoreys`,
  `SHARE_SEEDS`), contano, e dall'alto ogni piano prende la sua quota dagli edifici alti abbastanza (`storeyTakes`; ciò che un piano non può avere passa al piano sotto). Una tipologia può dire i
  suoi piani (`TypologySpec.storeys`): il quartiere la tira solo per un edificio di quei piani, se ne ha un'altra (`quarterTypologies`); senza quartiere l'edificio ne prende un'altra fra quelle che la massa veste (`refitStoreys`). Le
  premesse le dicono all'Architetto (`premisesText`); una massa scritta non le copia. Le strutture dello Scultore: `structureStoreys` e il
  controllo (`lotti.md`). Il seme: `aurora` 45 % / 50 % / 5 %, la locanda (`intonaco-rosa`) a graticcio su intonaco rosa antico, bifore, gronda,
  al più due piani, un edificio su dieci nei quartieri. La prova di una tipologia resta su tre piani (senza le premesse). Misure: `npx
  vite-node lab/scripts/piani-complessi.ts -- [universes/<nome>] --ambientazione aurora --semi 200`; i test: `tests/piani-universo.test.ts`.
- **Gli edifici troppo piccoli per viverci** (ADR-0380, T721, TM5 dello studio [`taglia-minima-abitabile.md`](../design/taglia-minima-abitabile.md);
  l'autore il 15/12 su D6 di T700): chi ci vive ha a terra un quadrato di 2 × 2 vani coperti (`H` `P` `q` `Q`, 4 × 4 caselle: la stanza
  abitabile è larga 3, `HABITABLE`); un **annesso** è un edificio di un vano (ripostiglio, rimessa, camerino), mai abitato e raro, al più uno
  ogni tre edifici in cui si vive e uno almeno (`SMALL_BUILDINGS`, `annexCap`). Il kernel lo tiene in `runMassing`, subito dopo il programma
  e prima dei piani dell'universo (`smallBuildings`, puro, per l'ordine delle colonne): un edificio come si vede senza il quadrato si fonde
  con gli edifici piccoli accanto che insieme lo fanno (i meno possibile), poi con quello accanto che lo ha, dove una stanza o un portico ne
  incontra uno (il simbolo dell'ospite, le colonne coi loro piani); le coppie di stanze che si toccano (`SmallRun.opened`) dopo l'onda si
  rivestono con un lato aperto dentro dove il set lo consente (`openWalls`, coi rivestimenti della ricucitura, `dressingsOf`), così la stanza
  si allunga; se no è un annesso (di un vano; di uno largo un vano resta la prima stanza, a un piano) finché c'è posto; il resto è una
  terrazza lastricata a terra (`Y`, l'aria sopra, il ponte che vi arrivava tolto). L'annesso è un edificio a sé (`ComplexBuilding.annex`)
  senza porte di bottega, coi ripostigli (`ANNEX_ROOMS`, anche in `furnishingRooms`); la forma lo dice (`ComplexInfo.buildings[].annex`,
  `ComplexInfo.small`), `COMPLEX_VERSION` 11. La prova di una massa (`proveMassing`) rifiuta un programma che a un seme di prova disegna
  edifici da buttare (vani a terrazza) col motivo (`smallText`); le misure dicono annessi, vani fusi e terrazze. Il seme: la villetta ha un
  annesso di un vano, la stazione un modulo di 2 × 2 o di un vano; le insulae e il blocco di T543 restano e il kernel ne fonde i bassi.
  Misure: `npx vite-node lab/scripts/taglia-minima.ts -- universes/<nome> --solo-complessi --semi 12` (prima e dopo in
  [`lab/banco/taglia-minima/complessi-t721.md`](../../lab/banco/taglia-minima/complessi-t721.md)); i test: `tests/annessi-complessi.test.ts`.
- **La planimetria a programmi** (ADR-0386, T723, C1 della catena di [`catena-delle-scale.md`](../design/catena-delle-scale.md); la proposta
  di [`planimetria-complessi.md`](../design/planimetria-complessi.md) con le risposte dell'autore del 6/12 e del 15/12): che cosa c'è dentro
  gli edifici, deciso prima dell'onda; dal T724 `buildComplex` la tesse (ADR-0391, la voce sotto).
  - **Il foglio** (`src/kernel/sheet.ts`), il tipo che gli strati della catena condividono: la griglia di lettere con l'anello di contesto
    (`newSheet`, `put`, `hint`), l'esecuzione di un programma col seme (`runSheet`, il motore del gioco sotto la semantica del contratto,
    fermato dai passi e mai dall'orologio, `SHEET_LIMITS`), la lettura a parti di una lettera (`sheetParts`), i minimi (`shortOf`), il ripiego
    a scalini (`stepDown`), il sorteggio col sale (`drawOrder`), la forma di un programma (`sheetProgramErrors`).
  - **I due strati** (`src/kernel/complexplan.ts`), una cella un vano. Il **programma del piano** sul foglio di un piano di un edificio
    (`U` libero, `e` dove può stare la porta di un'unità dalla scala, `T` il pianerottolo, attorno `S` la strada o il vicolo del lotto, `O` il
    terreno aperto o l'aria, `X` il cieco) lascia una lettera per vano: i vani di una lettera accanto sono un'**unità** del tipo che la voce
    dice, parti comuni comprese. Il **programma del tipo di unità** sul foglio dell'unità (`U`, `E` il vano dietro la porta, attorno `O` `S`
    `X` e `N` la scala o la parte comune; uno strato per piano di una casa intera) lascia una lettera per vano: i vani di una lettera accanto
    su un piano sono una **stanza**.
  - **Nel modulo**, accanto a `massings`: `units` (`UnitTypeSpec`: `id`, `name`, `unit` fra `UNIT_KINDS`, `program`, `letters` → funzione fra
    `PLAN_USES`, i minimi `needs` e `bays`, `whole` la casa intera, `tags`), `plans` (`StoreyPlanSpec`: `name`, `concept`, `program`,
    `letters` → un tipo o più coi pesi, `bays`, `split` i vani da cui una parte tiene due unità o tre, `small` ciò che diventa una parte troppo
    piccola) e `typologies[].plan` (`{ ground, upper, top }`, i programmi dei piani per nome, uno o pochi in ordine); i programmi in
    `plans/<nome>.xml`. `planErrors` nel validatore, solo dove il manifest dice `units` o `plans` (quello che legge un client ha le tipologie
    col loro `plan` e nient'altro, e vale com'è); voci che non reggono lasciano il modulo coi suoi complessi e i piani alla regola
    (`complexModules`). **Il pool si dice per nome**: una voce che il modulo guadagna dopo non sposta nessun sorteggio già fatto.
  - **Ciò che il kernel garantisce** qualunque sia il programma (`planOf`): un ingresso solo per unità, scelto per ciò che è (`settle`); nessuno
    passa dalla casa di un altro (aperto, parti comuni, sale dei locali e le loro scale sono di tutti; la scala di una casa intera è sua); i
    minimi del kernel (`KIND_NEEDS`: un'abitazione una cucina, un bagno e una camera, quindi tre vani) e del tipo (`needsOf`, `leastBays`),
    con l'unità troppo piccola unita alla vicina del suo tipo e la parte troppo piccola rimessa o ripostiglio; non si entra da un bagno, da un
    ripostiglio né dai camerini (`roomsWrong`); una porta per stanza ad albero (`linkRooms`), in una casa intera anche per la sua scala; i
    tipi delle porte (`DOOR_TYPES`), i lati di ogni vano (`sides`), i terrazzi col proprietario.
  - **Il ripiego**: il seme seguente, un ingresso in meno, il programma seguente del pool, poi la regola del kernel (`ruleStorey`,
    `ruleRooms`: quella di T680 coi minimi), per tutto l'edificio se l'edificio non regge; `PlanMade` dice chi ha fatto che cosa e perché.
  - **La massa riparata** (`mendWays`): una parte di un piano alto oltre le rampe della scala scende a tetto, una parte a terra chiusa fra
    altri edifici passa a quello che incontra di più, una stanza dietro il portico del suo edificio ha la porta lì. È la massa su cui il
    complesso si tesse (ADR-0391): ciò che è sceso è un tetto o un terrazzo anche nei voxel.
  - **Regola 10 prima dei voxel** (`checkPlan`: vani senza via, unità con due ingressi o senza, senza le stanze di ciò che sono) e **la
    prova di una voce** (`src/kernel/planproof.ts`: `complexPlan` il passo intero, `provePlan` sui fogli veri delle masse del modulo ai semi
    di prova e su forme di prova del kernel).
  - **Il seme** (`tools/bricks/plans.ts`): dodici programmi; per ambientazione l'appartamento, la casa intera, la camera, la bottega, la
    rimessa (il box auto in `neapolis`), il ripostiglio, l'androne, il ballatoio, più il negozio di vestiti, i distributori e la trattoria
    (`neapolis`), la taverna (`aurora`), l'officina e la sala dell'albergo (steampunk); i piani: terra con l'androne e i bassi, terra di
    botteghe, appartamenti, ballatoio, piano intero. Misure: `npx vite-node lab/scripts/catena-piani.ts -- --semi 24` (in
    [`lab/catena/misure/piani.txt`](../../lab/catena/misure/piani.txt)) e `-- --pianta <ambientazione> <massa> <seme> [quartiere]` per una
    pianta a lettere; i test: `tests/planimetria.test.ts`.
  - **Che cosa non fa**: le abitazioni che prendono i vani sopra con la scala interna o col soppalco del set (un'abitazione su più piani è
    una casa intera, per la scala del suo edificio); le finestre e l'aspetto delle porte per tipo sono delle aperture (ADR-0392, sotto).
- **Il set veste la planimetria** (ADR-0391, T724, C2 della catena; lo studio di T680 § 5; l'autore il 6/12: la planimetria decide tutto il
  dentro, e tutti i complessi la prendono): `src/kernel/planfabric.ts`.
  - **Che cosa il set dà** (`planKit`, letto una volta a set): tre tasselli di stanza di un vano trovati **dalle facce**, mai dal nome (il
    pavimento con quattro lati aperti, il muro cieco, il muro con la porta: `sala`, `stanza`, `porta` nei set del seme), letti come strisce
    di voxel (lo spessore di un muro, le colonne della porta col telaio), e i nuclei delle scale di 1 × 2 vani con la porta davanti al
    pianerottolo (`q`, `k`, `j`). Un set che non li ha non veste una planimetria: i suoi complessi si tessono come prima.
  - **Le stanze a pareti** (`roomVoxels`, `roomPattern`): il vano che la planimetria chiede dai suoi quattro lati (`sidesKey`: `P` aperto
    dentro una stanza, `W` muro, `D` porta in mezzo, `l` e `h` porta a un capo del lato), il pavimento e poi muri e porte, le porte dopo
    ogni muro; le facce lette dai voxel come per ogni tassello (625 chiavi, provate tutte in `tests/vesti-planimetria.test.ts`).
  - **I nuclei** (`coreVariant`, `CORE_DOORS`): la porta davanti murata col muro accanto, la porta portata su un fianco del pianerottolo
    (al capo dove sta il pianerottolo, larga 14 voxel come quella del set); sotto le porte dei fianchi il pianerottolo è profondo quanto la
    porta da un fianco all'altro (il pavimento al piede del pozzo, via il capo della spina, la ringhiera oltre la porta), così una persona
    del mondo lo attraversa. `walkBrick` cammina ogni configurazione all'altezza dei piani del suo universo.
  - **Il set e le maschere di un complesso** (`dressPlan`): i motivi del set che l'onda decide ancora (strade, cortili, giardini, portici,
    tetti, ponti, scale esterne, torrino), un motivo per ogni chiave di stanza della planimetria, i nuclei che i suoi pianerottoli chiedono
    nelle due mani (`patternsOf`, `setOfPatterns` di `bricks.ts`), nello stesso ordine su ogni macchina. `cellMasks` con `MaskPlan`: le
    maschere dure di sempre e, su ogni vano deciso, il solo motivo coi suoi lati; l'onda non posa più da sé corridoi, stanze, scale interne,
    soppalchi né scale esterne (`banned`). La ricucitura dentro gli edifici non ha più da fare.
  - **Nel tessitore** (`buildComplexSteps`): massa → `mendWays` → `planOf` (la libreria del modulo, `libraryOf`) →
    `withoutBlindStairs` → `dressPlan` → onda e passi di sempre; il giunto del sottosuolo posa il segmento che scende con le porte del
    pian terreno (`downTwin`). La distinta ha le stanze e le funzioni della planimetria (`withPlan`, `rooms[].unit`; l'androne e il ballatoio
    sono `entrance`, un box e i camerini senza funzione finché `ROOM_USES` non li ha), la forma porta la planimetria come dato
    (`ComplexInfo.plan`, `PlanInfo`: unità, stanze, porte col tipo e il capo, terrazzi, ciò che è stato riparato). `COMPLEX_VERSION` 13.
  - **Dove stanno le porte**: fra due vani di stanza al capo basso del lato (resta libero l'angolo lontano da tutte le porte: in un vano
    di due caselle per due una porta in mezzo non lascia un muro per un mobile); di un pianerottolo dove sta il pianerottolo; sull'aperto
    in mezzo. In cima a ogni scala esterna della massa una porta (del vano in fila con la scala: `terrace` dove non è l'ingresso
    dell'unità, mai in un bagno), o la scala non c'è (`ComplexPlan.heads`).
  - **Il collaudo su ogni piano** (`ComplexProof.storeysOut`): ogni vano di stanza di ogni piano camminato dal corpo del kernel, nel
    punteggio del seme; `personOut` misura dove una persona del mondo non sta (non sale le rampe dei nuclei, larghe 13 voxel: è di C5).
  - **Stanze più grandi**: nei programmi del seme la camera prende per prima il vano in più, poi il soggiorno, le altre camere a due
    vani; la regola unisce due camere di un vano accanto. L'arredo dà a una stanza con una funzione un mobile a giro (`furnish.ts`), così
    i tetti di un edificio non si fermano ai primi piani; in un vano solo entra un mobile dove le porte lasciano l'angolo.
  - **I bassi del pian terreno** (il programma `piano-terra`, `GROUND` di `tools/bricks/plans.ts`): un pian terreno con una sola via
    dalla scala era un'abitazione sola, grande quanto la parte (24 vani nel blocco di `neapolis` visto nel browser, con una camera di
    14). Le abitazioni della scala e dell'androne crescono tre giri di vani (`GROUND_RINGS`), poi altre due partono da un vano accanto
    alla strada o al cortile e crescono i loro tre giri; ciò che avanza lo prendono tutte. Su 24 blocchi: nessun appartamento a terra
    oltre 16 vani (erano 16), la stanza più grande 6 vani (erano 10).
  - **I mobili non chiudono un vano** (`BAY_KEEP`, `RoomsOf.bayOf`): di ogni vano di una stanza con una funzione resta un quarto dei
    posti dove si sta; prima i pezzi di una stanza di più vani si raccoglievano nel vano in fondo finché nessun corpo ci stava (tre vani
    su 215 nei complessi di `aurora`, visti camminando nel browser). Il collaudo del complesso cammina l'edificio nudo: la prova è
    dell'arredo (`tests/arredo-stanze.test.ts`), la misura `lab/scripts/arredo-stanze.ts` («vani chiusi dai mobili»).
  - **Le cantine dell'edificio giusto** (`furnishComplexSteps`): la scala di una cantina è dell'edificio del suo vano nella distinta,
    non del primo riquadro che la contiene (in un blocco il riquadro di un edificio a L contiene i vicini); la cantina resta sul ritaglio
    del suo edificio anche senza una regola che la nomini. Prima il ritaglio la riempiva di terra, il cammino dell'arredo non saliva le
    rampe sopra il pozzo e i piani alti restavano spogli (il blocco di `neapolis`: da 127 mobili tutti a terra a 204, 64 ai piani e 16
    nelle cantine; `tests/arredo-complessi.test.ts`).
  - **Il tempo dell'arredo** (`COMPLEX_WATCH`, `src/render/forms.ts`): un complesso col suo interno ha tre volte il tempo del cane da
    guardia dei worker (360 s): l'arredo di un blocco è contato, non cronometrato, e prende uno o due minuti.
  - **Gli universi di prima**: `upgradeFromSeed` porta `units`, `plans` e i `plan` delle tipologie del seme a un manifest riscritto
    (`mergePlans`), i file di `plans/` come ogni file nuovo, e a un programma del seme che l'universo ha già per nome le lettere che ha
    imparato (i bassi del pian terreno), mai una che l'universo dice; ai client escono `units`, `plans` e `plans/` (regola 8f).
  - Misure: `npx vite-node lab/scripts/catena-vesti.ts -- --semi 8 --blocchi 3` (in
    [`lab/catena/misure/vesti.txt`](../../lab/catena/misure/vesti.txt)); `--prima` gli stessi come prima. I test:
    `tests/vesti-planimetria.test.ts`.
- **Le aperture dal pool della libreria** (ADR-0392, T725, C3 della catena; D3 C di T680: «estraiamo dal pool della libreria»):
  `src/kernel/openings.ts`, il seme in `tools/bricks/aperture.ts`.
  - **La classe `opening`** (`src/mj/classes.ts`, del Capomastro): l'anta chiusa che riempie la sua scatola di traverso (x la larghezza
    del vano, y lo spessore, z l'altezza); L l'anta (prende le persiane dell'edificio, tranne fra due stanze), G il vetro (della tipologia),
    F il telaio, K l'ottone, R il ferro. I tag nella voce di `models/index.json` (`ModelInfo.opening`, `readOpening`): `type` fra
    `OPENING_TYPES` (i tipi della planimetria e `gate`), `light` 12, 14 o 20, `how` `swing`/`fold`/`roll`/`slide`, `stuff`, `setting`.
    I controlli dello Scultore (`checkOpening`): a due semi l'anta vista davanti copre il 90 % della sua faccia, larga quanto la scatola.
  - **Il seme**: sei per ambientazione (`opening-<ambientazione>-<tipo>`: portone, porta di casa, porta fra due stanze, porta della bottega,
    serranda o in `aurora` le porte della rimessa, portafinestra), il seme sceglie l'altezza di un traverso; `tests/aperture.test.ts` vuole
    il seme uguale al costruttore (`npx vite-node --script tools/bricks/aperture.ts [-- --check]`).
  - **Il pool e il sorteggio** (`openingPool`, `drawOpening`): i modelli della classe coi tag dell'ambientazione o di nessuna; una voce per
    edificio e tipo, della luce del vano, pesata dai muri della tipologia (`openingWeight`), a hash pesato (una voce nuova prende solo le
    porte che vince); il seme della voce è dell'edificio (`OPENING_SEEDS`). La porta della scala su una parte comune resta nuda.
  - **Il posto e la prova** (`gapOf`, `fitOpening`, `leafCost`): il vano misurato sui voxel (colonne libere per tutto il muro, pavimento,
    architrave); chiusa l'anta riempie il 90 % del vano (`OPENING_FILL`), aperta sta nell'aria della stanza (la sua o quella oltre, la meno
    cara) accanto allo stipite o contro il muro, mai nelle colonne del vano, sul grembiule di un'altra porta del vano (`apronOf`), nella
    fascia di un lato aperto della stanza, né togliendo pavimento oltre il suo (ogni posto raggiunto da una persona resta raggiunto); sul
    pianerottolo della tromba solo una serranda. Ciò che non regge resta il vano nudo col motivo (`OpeningRecord.bare`).
  - **Nel tessitore** (`dressOpenings` dopo i tetti, `ComplexOptions.openings`): le ante disegnate **aperte** (lo stato vero è di C4);
    la prova del complesso le cammina, e una via persa toglie le ante vicine come i props (`only`). Le forme portano il pool
    (`ComplexRequest.openings`, nella chiave e nell'impronta), la forma dice ogni porta (`PlanInfo.doors[].opening`) e le quante
    (`ComplexInfo.openings`). `COMPLEX_VERSION` 14.
  - **L'arredo e le ante** (`furnishComplexSteps`): l'arredo si pianifica senza le ante (`liftLeaves`: le stanze e le porte come prima,
    nessuna anta fa da muro), con le loro colonne libere dai mobili (`RoomsOf.leaf`) e la guardia che cammina il ritaglio con le ante (un
    mobile che con un'anta chiude una via non entra); poi le ante tornano (`putLeavesBack`) e il corpo cammina il complesso arredato
    (`keepStanding`): un vano di stanza dove stava e non sta più perde i suoi mobili, poi le ante sue e accanto (la guardia per ritaglio
    non vedeva tutto: uno scaffale chiudeva un vano di una bottega di `neapolis`).
  - **La muratura e le finestre** (`dressFacades` con la planimetria): nessuna finestra su un box o un ripostiglio (`BLIND_USES`), la
    finestrella del bagno alta sul suo asse, la vetrina a terra di una bottega o di una sala (`SHOP_WINDOW_USES`, l'arco largo nelle
    ambientazioni medievali); attorno alle porte sull'aperto la cornice del portone, la vetrina ai lati della porta di una bottega, il
    cassonetto del box, la targa di una casa. La prova di una tipologia misura la sua facciata senza la planimetria.
  - **La mancanza «un'apertura senza voci»**: il genere `openings` del direttore della libreria (`openingsLacking`, `Kernel.growOpening`,
    il compito `model.sculpt`): lo Scultore scrive il tipo che manca con la riga di una tipologia, i tag li mette il kernel
    (`SculptRequest.opening`).
  - Misure: `npx vite-node lab/scripts/catena-aperture.ts -- --semi 4 --blocchi 1` (in
    [`lab/catena/misure/aperture.txt`](../../lab/catena/misure/aperture.txt)): 1034 porte su 1125 con l'anta, la prova del seme uguale a
    senza. I test: `tests/aperture.test.ts`.
- **Le porte vere** (ADR-0393, T726, C4 della catena; D3 A di T696: «chiuse casa e stanze, aperti di giorno portoni e botteghe, senza
  chiave»): `src/kernel/doors.ts`, il resto in `src/kernel/kernel.ts` (sezione «The real doors»), `src/render/leaves.ts`.
  - **L'anta fuori dalla griglia** (`complexDoors`): il tessitore tiene le ante nei due stati (`OpeningsRun.leaves`, `ComplexResult.leaves`
    sulla griglia prima dello stiramento); la forma, dopo l'arredo, toglie dalla griglia ogni anta ancora della sua porta e la porta a parte
    (`FormResult.doors`: `DoorLeaf` con la chiave `doorKey`, il tipo, come si apre, il pavimento, le scatole chiusa e aperta con le celle in
    base64). Su disco e dal processo delle forme `readDoorLeaves`. `COMPLEX_VERSION` 15.
  - **Lo stato** (`FormComp.doors`, letto sempre con `readFlips`): le porte che non stanno come la regola (`doorRuleOpen`, `HOURLY_DOORS`,
    `doorPeriod` dalla luce di `Kernel.daylight`); una porta dell'ora girata col segno della sua metà del giorno (`withDoor`, `freshFlips`).
    Salvato per origine (`state.json → doors`, `savedDoors`), rimesso coi lotti (`lotsOf`).
  - **La collisione** (`groundOf` → `doorGround`): il suolo della forma senza ante e ogni anta che blocca il pavimento del suo piano dove sta
    ora; rifatta quando una porta gira (`writeDoors` aggiorna anche il solido dell'istanza). **Le vie delle persone** (`freeAsWay`,
    `wayGroundOf`, `floorAsWay`, usato da `Places.probe`) vedono ogni porta aperta, anche quelle di una casa dello Scultore
    (`modelDoorsOf`, con `modelDoorBoxes` di `doors.ts`): un'anta per ogni pezzo connesso di voxel che l'azione `open` cambia, così una
    casa può avere la porta sulla strada e quella sul cortile. Si aprono e si chiudono tutte insieme, e nessuna si chiude se qualcuno sta
    su una delle soglie.
  - **Chi gira le porte**: il viandante con `E` (`doorInFront`, `doorBefore`, `useDoor`; nel menu della casella `t:_door` con `doorLabel`),
    le persone (`DoorKeeper` in `doorsTick`: `goesThrough` per aprire entro `DOOR_REACH`, `pastDoor` per richiudere dietro di sé), il
    portinaio (`porterTick`, `doorsWaiting`); mai su un corpo dove l'anta va, né, tranne chi la gira, in ciò che spazza (`doorBlocked`,
    `bodiesNear`). In molti → `multigiocatore.md`.
  - **L'arredo**: tiene libero anche ciò che l'anta spazza (`OpeningRecord.arc`, in `furnishComplexSteps`), oltre all'anta aperta.
  - **A schermo**: `Kernel.doorsNow` e `leavesMesh` (una mesh di tutte le ante come stanno, sul corpo del complesso, rifatta quando una porta
    gira; `EntityView.leaves`).
  - I test: `tests/porte-vere.test.ts`, `tests/porte-molti.test.ts`, `tests/sicurezza/porte.test.ts` (V-059).
- **L'arredo per unità, le zone e le famiglie** (ADR-0394, T727, C5 della catena; §§ 4.6, 4.8 dello studio): `complexinterior.ts`,
  `furnish.ts`, `homes.ts`, `furniture.ts`.
  - **Le funzioni della planimetria** nel record (`withPlan`): anche `hall`, `garage`, `fitting`, `vending` in `ROOM_USES`; una regola senza
    funzione non le prende (`NAMED_ONLY`). Il ripiego delle celle di corridoio (ADR-0362) è tolto: `furnishingRooms` sono le stanze del record.
  - **Per unità e per zona**: `InteriorRule.unit` (`UnitKind`, da `planUnits`: la cantina è della sua unità) e `InteriorRule.zone`. Le **zone**
    dei tipi di unità (`units[].zones`, `ZoneSpec`; senza, `KIND_ZONES`: la cassa di una bottega) le posa `planZones` (`PlanInfo.zones`: la
    stanza, il vano, il muro); nell'arredo sono strisce di mezzo vano (`zoneColumns`, `RoomsOf.zoneOf`), stanze piccole a sé arredate solo da
    una regola che le nomina. Nel seme: la cassa di botteghe, negozi di vestiti, officine e sale, lo sgabuzzino della camera.
  - **Le porte tenute libere** sono quelle della planimetria (`doorColumns` → `InteriorBuilding.doorsAt`): sui due vani della porta, il muro,
    la casella davanti e un corpo (20 voxel, 26 nel mezzo della porta), larghe la porta e un corpo, più l'arco dell'anta; la lettura dei voxel (`keepDoors`) resta senza planimetria e in cantina.
  - **Le regole del kernel** (`complexSeedInterior`): bagno, camerini, distributori e zone coi pezzi della libreria che le dicono (`BATH_WORDS`,
    `FITTING_WORDS`, `VENDING_WORDS`, `TILL_WORDS`), il divano per primo nel salone; davanti a «ogni stanza» dello Scenografo
    (`ESSENTIAL_FURNITURE`, `completeUseRules`). I pezzi che mancano li chiede il direttore (`bath`, `sofa`, `fitting`, `vending`, solo dove i
    tipi di unità usano la funzione: `usedFunctions`). `FURNISHING` 8, `COMPLEX_VERSION` 16.
  - **Le famiglie** (`homeUnits`, `homeUnitOf`, `Kernel.homePoints`, `Places.placeFor`): chi abita il luogo vive in una casa della planimetria
    con la sua porta, una per luogo del blocco; di sopra aspetta nell'androne o nella sala (`wayHome`). **Il mezzo nel box** (`garageSpots`,
    `Kernel.parkGarages` da `syncFitted`): un mezzo di terra della libreria che ci sta, al suo ormeggio, una volta per box. Un box è di due caselle, la sua porta poco più di una (`Kernel.GARAGE_BOX`): a misura vera
    (ADR-0453) ci stanno una bicicletta o una moto, non un'auto.
  - I test: `tests/arredo-unita.test.ts`, `tests/arredo-unita-mondo.test.ts`.
- **L'Architetto e la planimetria, l'attico, i balconi praticabili** (ADR-0395, T728, C6 della catena; D7 B e C di T680).
  - **La planimetria di una tipologia** (`src/kernel/agents/plans.ts`, compito `typology.plan`, l'Architetto): in `writeTypology`, dopo le
    forme e la tavolozza, i programmi dei piani per nome (`ground`, `upper`, `top`) e, se serve, un tipo di unità suo (programma, lettere →
    funzioni, `needs`, `bays`, `whole`) con un programma di piano che lo tiene (suo, o `like` un piano del modulo con le lettere delle case
    date al tipo nuovo); `new` sui livelli che lo prendono. `readPlan`, `provePlanned` (`provePlan` del tipo nei pool della sua specie e sulle
    forme di prova, del piano coi livelli, `planErrors` della tipologia), un ritorno col motivo; il piano nuovo in testa ai livelli e dietro i
    programmi della tipologia più simile (`withFallbacks`); se non regge, la planimetria della più simile (`likeTypology`). La guida
    `prompts/agents/sculptor/plan.md` (i due fogli, «il kernel conta, il programma dispone», dove sta un'unità per ciò che è, la voce che
    corre); i modelli locali il campione (`samplePlan`). `growForQuarter` scrive `units`, `plans` e i programmi in `plans/`. La prova pagata:
    `npx vite-node lab/scripts/catena-architetto-prova.ts -- [--offline] [--tetto 1] [--solo neapolis]` (in
    [`lab/catena/architetto/`](../../lab/catena/architetto/README.md)).
  - **L'attico** (`premises.attic`, la quota 0-1; `atticFor`; `setBackAttics` in `runMassing`, dopo i piani dell'universo): un edificio di due
    piani o più tira dal seme se ha l'attico; le stanze dell'ultimo piano sul fronte della strada (o di un cortile, di un giardino) diventano
    terrazzo `R`, dalle punte, finché ciò che resta ha parti di tre vani (`ATTIC`) accanto a un pianerottolo dal lato lontano dalle rampe; mai
    la stanza davanti a un pianerottolo, accanto a una scala esterna, a un ponte o al torrino. I piani di un edificio non cambiano. Il
    terrazzo ha la portafinestra (`terrace`) dalla prima stanza della casa che non è un bagno, un ripostiglio né i camerini. Il seme:
    `neapolis` 0,35 (non la torre), lo steampunk 0,25.
  - **I balconi praticabili** (`src/kernel/balconies.ts`): un solaio di una casella fuori dal muro (`BALCONY`), la ringhiera sui tre lati
    liberi, la porta `terrace`. `balconyPlaces` dalla planimetria (i piani dei `balconies` della tipologia, una casa per piano, una stanza da
    cui si esce, un muro sull'aria sopra la terra libera, la stessa colonna da un piano all'altro); `balconyClear` dopo i props e prima delle
    facciate (niente della terra sale al solaio); `dressFacades(…, walkable)` lascia quel muro senza finestre; `layBalconies` dopo le facciate
    (la porta del set, `doorVoxels`; il solaio a filo del pavimento, `floorHeight`; la ringhiera). Le porte nella planimetria della forma
    (`PlanInfo.doors`, `PlanInfo.balconies`), le ante dal pool; il collaudo ci cammina (`ComplexProof.balconiesOut`, nel punteggio del seme).
    `COMPLEX_VERSION` 17. I test: `tests/architetto-planimetria.test.ts`.
- **Il centro commerciale degli impianti** (ADR-0402, T742, C20 della catena; → [`impianti.md`](impianti.md)): un complesso del set di
  `neapolis` su un blocco di 2 × 2 luoghi, che un impianto chiede per massa e nessun sorteggio prende.
  - **La massa `galleria`** (`ground: 'block'`, `weight: 0`: `massingFor` non la tira mai; `landmark`, un edificio solo; due piani e il
    tetto basso), la sua **tipologia per id** (`MassingSpec.typology`: `runMassing` veste ogni edificio della massa con quella tipologia
    del modulo, qualunque indice dica il simbolo `#100 + 4k + h` della scelta, e né il quartiere né i piani dell'universo ne tirano
    un'altra; `complexErrors` vuole un id del modulo): l'indice di una tipologia si sposta dove la lista di un universo non è quella del seme.
  - **La tipologia `centro-commerciale`** (`use: 'shop'`, `ground: 'shops'`, le vetrate, la pietra chiara, la fascia di metallo, le
    insegne; `massings: ['galleria']`) coi piani `terra-galleria` (la galleria `g` dalla strada alla scala, i negozi lungo di lei, la
    sala ristoro, i bagni) e `piano-galleria` (la galleria dal pianerottolo, i negozi).
  - **I tipi di unità** `galleria` (parte comune, `hall`), `negozio-galleria`, `negozio-vestiti-galleria` (coi camerini), `sala-ristoro`
    (`dining-hall` e la cucina), `bagni` (l'antibagno e i bagni dietro: non si entra da un bagno); i negozi, la sala e i bagni dicono
    **`opens: 'common'`** (`UnitTypeSpec.opens`, `unitsErrors`): in `settle` la loro porta è su una parte comune dove la toccano, prima
    della strada (un negozio della galleria apre sulla galleria, la sua vetrina verso di lei); mai una parte comune né una rimessa.
  - Un universo di prima col modulo riscritto riceve la massa e la tipologia dal seme (`mergePlans`: le masse di peso 0 che gli mancano
    con le tipologie che le vestono da sole), i programmi e i tipi di unità come ogni voce nuova. I test: `tests/impianti-galleria.test.ts`
    (si entra a piedi nella galleria e in tre negozi).
- **Ciò che cinge e difende: il castello** (ADR-0452, T837; il forte dell'autore, `lab/mjx/models/handmade/forte-handmade-mj.xml`, è il disegno e il metro): due masse di
  `aurora` di peso 0, `castle-block` sul blocco di 2 × 2 luoghi e `castle-lot` sul lotto di uno (`tools/bricks/castle.ts`, `castleBlockXml` e `castleLotXml`), che nessun sorteggio
  di case prende: le chiede la terra che vuole una grande difesa (`geografia.md`, «La grande opera di una terra»).
  - **La massa**, nell'ordine del forte: la corte (un rettangolo e tre che crescono dai suoi lati, mai un corridoio), la cinta di un vano attorno, la porta fra due torri su un
    tratto dritto, le torri sugli spigoli verso la campagna e a metà dei tratti lunghi, la strada dalla porta, il mastio il più lontano possibile (`field`), la scala di pietra
    lungo un muro fino a quello di fronte, poi la sala, la casa delle guardie e la cappella contro le mura con un vano di corte attorno. Due lettere nuove di `MASSING_ROLES` per
    parte: `i` `I` `W` la **scala a chiocciola** in un vano (terra, piano, cima col pozzo e i parapetti: tasselli `chiocciola-*`, il pianerottolo nella metà davanti, l'elicoide
    dietro), `p` `o` il **passaggio della porta** e ciò che le sta sopra (il tassello `portone`, due piani: gli archi e la grata alzata). I nuclei di un vano sono nel kit che
    veste la planimetria (`planKit`, `WINDING`); i tasselli nuovi entrano fra i motivi dell'onda solo dove la massa ha le loro lettere (`setFor`: il set senza di loro per ogni altra), quindi i complessi di prima restano
    uguali voxel per voxel (`tests/fixtures/complessi-prima-t837.json`, `lab/banco/castello/impronte.ts --confronta`; `COMPLEX_VERSION` resta la stessa).
  - **Ciò che una massa può dire in più** (`MassingSpec`; il seme e una grande opera del Concilio): `typologies`, gli id che i suoi simboli nominano (la k di `#100 + 4k + h` conta in quell'elenco, non in
    quello del modulo, che in un universo è un altro); `wings`, una tipologia → quella dell'edificio di cui è un'ala: le colonne delle due sono un edificio solo (`namedBuildings`),
    ognuna col suo aspetto (`ComplexBuilding.looks`, `lookAt`): fra due edifici c'è sempre un muro, e il camminatoio si fermerebbe a ogni torre; `props`, quanto sta all'aperto
    (`bare` la quota dei posti vuoti, `most` quante della stessa cosa). Una `landmark` tiene le sue premesse al posto di quelle del modulo dove le dice (`premisesFor`).
  - **Ciò che una tipologia può dire in più**: `walk`, l'edificio cinge: il suo tetto è una via sola (`oneFloor`: niente parapetti fra due vani di camminatoio), da una scala a
    chiocciola all'altra e su dalla corte, ed è fuori dalla regola degli edifici piccoli; `entry: 'court'`, si entra solo dalla terra dentro la porta (`outerGround` è quella fuori):
    mai una porta sulla campagna né sulla strada; `parapet: 'merlons'`, `relief` (i voxel di cui i muri escono verso la campagna, fino a `RELIEF_MOST`), `window: 'slit'`, `cellar`, il
    livello `first` del `plan` (la sala grande al primo piano del mastio). Nelle mura ogni stanza ha la porta sulla corte o sulla scala accanto; il piede di una torre d'angolo
    si raggiunge dall'alto, per non togliere un muro ai letti.
  - **I merli e le torri che sporgono** (`src/kernel/battlements.ts`: `layRelief`, `layMerlons`) sono un passo sui voxel dopo i tetti: il parapetto del tassello esce di due voxel su una
    fila di beccatelli e porta un merlo ogni otto voxel, a passo da un vano all'altro e attorno agli spigoli; il muro che sporge è un guscio col suo fondo (dentro, a edificio
    tagliato, si vede lo spessore della pietra e non il prato). Solo aspetto. Le feritoie e l'arco della porta sono delle facciate.
  - **Le stanze**: tipi di unità `armeria`, `camerata`, `cappella`, `sala-grande`, `sala-guardie` (con la cucina) e i loro piani in `tools/bricks/plans.ts`; le funzioni `great-hall`, `worship`, `armoury` e
    `dormitory` di `ROOM_USES`, che una regola senza funzione non prende (`NAMED_ONLY`); i mobili in `world.settings` (il trono e l'altare col campo `once`: uno per stanza, `onceOnly`; una cosa detta
    due volte da una stanza pesa il doppio), i modelli `altare`, `panca`, `portalance`. Le camerate contano fra le case (`homeUnits`): il signore nel mastio, le guardie da loro.
    Una voce della planimetria che nominano solo le tipologie di una massa così è provata su di lei sola, e quelle delle case mai lì (`provePlan`).
  - **Le segrete**: tasselli del sottosuolo `segreta-*` (la cella con le sbarre e il pancaccio) col tag `cell`, fra gli `ASKED_TAGS`: `underMasks` li dà solo sotto una tipologia che li
    chiede (`cellar: 'cell'`, il mastio), dove nessun mobile delle cantine entra (`ComplexInfo.buildings[].cellar`).
  - **Il banco** (`lab/banco/castello/`): `misura.ts` (sulla scala del forte il blocco 8,2 su 10, il lotto 6,6; gli Scultori 4,5-6,2), `semi.ts` (cento semi su cento per massa, a piedi dalla
    porta a ogni piano, al camminatoio, alle segrete), `arredo.ts`, `foto.ts`, `mondo.ts` (un universo del disco). Un blocco si tesse in 3-10 s e coi mobili ne prende 70: le stanze di una cinta si arredano una per
    una, ognuna sul suo ritaglio (`ComplexInfo.buildings[].walk`). I test: `tests/castello.test.ts`.
- **Una grande opera scritta dal Concilio** (ADR-0462, T846; `src/kernel/workgenesis.ts`, `src/kernel/agents/works.ts`): `genesis.works` e `library.work`, dell'Architetto. Chi la chiede è in
  [`concilio.md`](concilio.md); qui che cosa ne fa il kernel.
  - **La risposta** (`WorkAnswer`): `program`, la pianta sul suolo con lettere dell'opera (mai quelle della massa, salvo `S` `Y` `G` e la scala esterna `x` `u`); `columns`, che cosa sale su ogni lettera e di
    quale edificio è; `buildings`, l'aspetto di ognuno (`part_of` diventa `wings`, `encloses` `walk`, `court` `entry`, `merlons` `parapet`, `cells` `cellar`) e le stanze di ogni piano; `rooms`; `outside`, la
    terra attorno; `bare` e `most`.
  - **Il montaggio** (`assembleWork`): `workProgram` controlla le lettere e aggiunge la fine uguale per tutte (`raised`: lo strato degli edifici, le colonne, il suolo aperto); ogni edificio è una tipologia
    `<opera>-<key>`, ogni stanza un tipo di unità di `plans/locale.xml` (`home` è l'alloggio del modulo), ogni piano uno dei programmi del seme: `piano-intero` per una stanza, `piano-stanze` per due,
    tre o quattro in ordine, `piano-mura` per il pian terreno di un muro che cinge. La massa è `landmark`, di peso 0; il sottosuolo è quello delle case del suo suolo, o quello delle segrete se un edificio le chiede.
  - **La prova** (`proveWorkSteps`, `WORK_PROOF`): cento semi con `bayErrors`, `mendWays` (niente da rammendare), `checkPlan`, i camminatoi raggiunti, la corte chiusa e la sua porta, l'anello del lotto libero; ogni
    edificio e ogni stanza in metà dei semi almeno, otto piante diverse, al più un decimo dei piani steso dalla regola del kernel; poi `buildComplexSteps` nudo a tre semi (due per un blocco). Le premesse
    della massa sono le misure. Su un lotto un secondo per i cento semi e uno per ogni tessitura, su un blocco due e tre.
  - **`opens: 'stair'`** di un tipo di unità: la porta di una sala sul suolo aperto, e di sopra sulla scala; senza corte una sala di sopra non ne aveva.
  - **Il banco** (`lab/banco/grandi-opere/`): `prova.ts` (una richiesta vera dalla coda), `foto.ts` (foto e cento semi sui voxel), `prepara.ts` e `browser.js` (un mondo offline). I test: `tests/grandi-opere.test.ts`.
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
  complesso di un luogo è uno di 2²⁴ (`complexSeed`). Un quartiere con un `role` (ADR-0452) è la grande opera di una terra: nessuna regione di
  case lo tira né lo vede fra le scelte (→ [`geografia.md`](geografia.md)). Un quartiere nuovo può chiedere di crescere, dentro le strutture nuove dell'ora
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
- **Gli arredi all'aperto** (ADR-0450, T834; prima ADR-0302 e ADR-0327: i props dai tag, poi a posteriori; `src/kernel/worldprops.ts` l'elenco,
  `src/kernel/complexprops.ts` la posa): che cosa sta nei cortili, nei giardini, nei vicoli, lungo le strade e sui terrazzi dei complessi.
  - **L'elenco è dell'universo**: `world/props.json`, scritto dall'Artista (→ `concilio.md`), al più `PROPS_LIMITS.most` cose. Una cosa (`WorldProp`): `key`, `name` e
    `description` (ciò che si legge), `look` (lo Scultore, mai mostrato), `class`, `places` (`roof`, `yard`, `garden`, `lane`, `street`), `tiles` (larghezza, il lato lungo,
    profondità, altezza, a mezze caselle), `weight`, `tall` (solo su un edificio di `PROP_TALL` piani o a sé), `light`, `spot` (ADR-0456: il lavoro che fa in strada, `PROP_SPOTS`; uno per mondo, oltre i venti,
    mai in un complesso, → [`reti-del-mondo.md`](reti-del-mondo.md#ciò-che-sta-lungo-le-strade)). Chi non ne ha uno suo ha quello da cui parte la sua epoca
    (`propsOf`: per l'ambientazione del set, così server e client leggono lo stesso; `SEED_PROPS`, dal seme impacchettato). `worldPropsErrors` dice perché un elenco non regge.
  - **Il tassello dice solo il posto** (T645): i voxel di un suo prop non si disegnano mai (`propShown`; il lucernario è del suo tetto) e il genere non decide niente.
    In ogni posto (`replaceable`, `propPlace`, `placesOf`) `dressProps` tira col seme e col vano niente (`PROP_NOTHING`) o una cosa di quel posto, per peso, ciò che il
    complesso ha già sempre meno; una per vano. Mai sotto un tetto a falde, sulla bocca di una scala del sottosuolo, nello spazio di un balcone, nei vani dell'orlo che sono della strada (`ringBays`).
  - **Alla sua misura, mai più piccola**: il modello è quello scolpito nella scatola di `tiles` (`SculptRequest.tiles`), o quello più grande della libreria riportato a
    quella misura (`propPieceOf`); lo stesso ovunque. Fino a 26 voxel sta in un vano, fino a 58 in **due in fila** (`Site`), a cavallo del lato comune, se quello accanto è
    aperto come il suo; se non sta tocca alla prossima tirata. `propFit`: di spalle a un lato chiuso se ne ha uno (`back`), fuori dalla fascia dei lati (`PROP_BAND`)
    e dal grembiule davanti alle porte (`PROP_APRON`; fra due vani aperti non c'è), su un pavimento, tutto nell'aria anche sopra il suo piano.
  - **Le vie** (`Ways`, ADR-0363): attorno al vano, un vano per lato, il terreno su cui si camminava resta uno per un corpo di 14 voxel (`PROP_WAY`, il varco di T710), di 13 (il
    passaggio più stretto di una persona nel cammino del kernel) e di 9 (il viandante), e in ogni vano resta il posto che il collaudo chiede (`openOut`). Poi il cammino del
    complesso: se perde qualcosa, i vani accanto (anche a un balcone) restano vuoti, poi tutti; mai un complesso peggiore di prima.
  - **I colori** (`Colours.look`): una lettera per aspetto in tutto il complesso, con ciò che brilla e il vetro; al più `PROP_COLOURS` per cosa e `PROP_LETTERS` in tutto, poi il
    più vicino dello stesso genere. Facciate e tetti non prendono mai una lettera che brilla o traspare.
  - **Sono cose**: `complexThings` dà di ognuna i voxel nella griglia finita, e la forma le aggiunge ai mobili (`FormResult.furniture`, con `prop` e `light`): `syncFitted` ne fa cose del
    mondo (ADR-0272), con nome e parole dell'elenco (`Forms.propOf`, `FittedComp.about`). Dove qualcosa brilla hanno un `light` a `high` caselle dal pavimento, `night: true`: il kernel lo
    accende al tramonto (`lampsTick`, `Kernel.LAMP_DUSK`); appesa in alto rischiara di più (`liftOf`, `steadylights.ts`). Le case si arredano senza guardarle: i mobili sono gli stessi qualunque
    cosa stia nei cortili.
  - **I modelli** `prop-<ambientazione>-<chiave>` li chiede il `ModelDirector` quando un complesso è a portata (`propRequest`; dalla libreria solo ciò che ha circa quella
    misura e il voto dell'Artista); uno di prima troppo piccolo per la sua cosa (`tooSmall`) si chiede di nuovo con lo stesso id e resta finché non c'è il suo. Alberi e cespugli senza un
    modello loro vestono quello della classe (`propStandIn`); senza modelli (offline) gli altri posti restano vuoti.
  - **Un complesso già visto si rifà uguale con gli arredi nuovi**: la forma non si salva, il seme che regge si sceglie senza le cose, e di ciò che è edificio non cambia niente
    (`COMPLEX_VERSION` 19). Le misure: `lab/banco/arredi/`. I test: `tests/props-complessi.test.ts`, `tests/arredi-universo.test.ts`, `tests/vicoli-complessi.test.ts`.
- **Il set del sottosuolo** (ADR-0306, T611, U1 dello studio [`design/sottosuolo-a-blocchi.md`](../design/sottosuolo-a-blocchi.md)): accanto a
  `bricks` il manifest del modulo può avere `under`, lo stesso `BrickSetSpec` con `layer: "under"` (`BRICK_LAYERS`, `layerOf`): i ruoli dei
  tasselli sono le lettere della **massa del sottosuolo** (`UNDER_ROLES`: la terra `E`, la cantina `C`, la fogna `W`, il tombino `M`, la
  galleria `G`, il binario della stazione `I`, la banchina `P` e i due vani di ogni scala, `q Q` della cantina, `s Z` di servizio, `p X` il piede
  della metropolitana, `k K` il segmento sotto la bocca; alcune lettere sono quelle della superficie con un altro senso: lo strato del set dice
  quale tabella vale), i tag anche quelli di `UNDER_TAGS` (`earth`, `cellar`, `sewer`, `manhole`, `tunnel`, `station`, `platform`), i
  programmi in `under/<nome>.xml`. Il validatore (`brickSetErrors(raw, layer)`, `underSetErrors`): `under` solo in un modulo `data` accanto a
  `bricks`, dello stesso `setting`, nessun tassello col nome di uno della superficie; `bricks` è sempre la superficie. `brickModules` dà il set
  del sottosuolo che regge (`under`), e così `complexModules` (`ComplexModule.under`): lo tesse il complesso (T612, sotto). **Il collaudo**: `walkBrick` cammina dai
  pavimenti dei passaggi (`walkIn` con `fromFloors`, che fa raggiunti i pavimenti da cui parte, anche alti nella griglia: la banchina a sei voxel
  dal fondo; `bodyGround` e `groundOfForm` con `from`); un segmento di scala con la tromba e senza passaggi suoi si collauda solo impilato
  (`stackedOnly`), e `proveSet` vuole una massa di prova che lo impili; le masse di prova del sottosuolo (`underTestMassings`, per lettere, la
  terra attorno, `compareWalk` con `fromFloors`): la cantina sotto il nucleo, la fogna con la scala di servizio e il tombino, la scala della
  metropolitana dalla banchina al segmento sotto la bocca col binario della stazione e le gallerie (0,3 s). **Il seme**: `bricks.neapolis` col
  set di T598 (35 tasselli, `tools/bricks/under.ts`, scritto da `seme.ts`): la banchina un gradino sopra il letto del binario nel piano di 32
  (D1 A di T598); le scatole MarkovJunior sono le stesse della prova. Ai client `under` e `under/` arrivano da T612 (regola 8f, `COMPLEX_FIELDS`).
  I test: `tests/sottosuolo.test.ts`.
- **Il sottosuolo del complesso** (ADR-0314, T612, U2 dello studio; D2 B, D3 con la scala a pioli e D5 A di T598; `src/kernel/complexunder.ts`):
  una massa può dire il **programma del sottosuolo** (`massings[].under`, `massings/<nome>.xml`, mai quello della massa né su una stazione,
  accanto al set del sottosuolo del modulo), MarkovJunior sulla griglia che il kernel prepara (`preparedUnder`): X × Y vani e tre strati, z 0
  il −2 della metropolitana, z 1 il −1 subito sotto la strada, z 2 la **proiezione** del complesso (`UNDER_INPUT`: il vicolo `L`, le strade
  `T`, gli altri vani aperti `Y`, in minuscolo dove una bocca può aprirsi, `mouthAllowed`: un vano di strada o di cortile senza recinto che
  nessuna porta guarda; gli edifici `B`, il pianerottolo `N` e le rampe `F` dei nuclei del pian terreno con un piano sopra, `coresOf`); sul −1 i
  candidati delle fogne `w` sotto le strade e le cuciture al mezzo dei lati dove arriva una strada (un lotto senza strade: il vicolo del primo
  lato) e il colore di ogni edificio (`buildingColours`, sei, mai uguale a un vicino); la terra è la cella vuota, il primo valore del
  programma. Il seme (`tools/bricks/undermassing.ts`): le bocche prima (la scala di servizio sul vicolo accanto a una cucitura, poi la stazione
  di tre vani con la banchina e la scala fino a due bocche, una volta ciascuna), le reti cresciute dalle loro scale (la linea lungo la fila;
  le fogne dai candidati raggiunti, il resto terra), i tombini sui tratti dritti sotto la strada, le cantine sotto tre nuclei su quattro, dalla
  porta del piede sotto lo stesso edificio; `under-block` per il blocco, `under-lot` per il lotto, la villetta e la torre. **La lettura**
  (`readUnder`: le lettere di `UNDER_ROLES`; una cucitura alimentata, `u` o `n`, che il programma lascia indecisa è terra e si dice fra le
  rinunce, `sewer-seam` e `metro-seam`, ADR-0363; le scale coi loro pianerottoli e la porta del piede, la cantina sotto un nucleo e girata come lui,
  le uscite verso le cuciture, `exits`), le maschere (`underMasks`, `underWant`), l'onda (`weave`, tre semi) e il grafo dalle cime delle scale
  (`underCut`), in `weaveUnderground`; ciò che non regge lascia il complesso sul suolo e dice perché (`ComplexInfo.underProblem`). **I giunti**
  (`joinUnder`, prima dello stiramento; `undoJoints` li rimette): il nucleo che scende (il segmento sopra al posto di quello del pian terreno
  dove differiscono, nei colori dell'edificio: solo dentro), la **bocca** (la lastra aperta sulle rampe, via ciò che stava sui due vani,
  la ringhiera; i vani delle bocche non vestono varianti, `mouthBays`, e la distinta perde i loro props), il coperchio del **tombino**. **La
  terra per colonna** (`stackUnder`): i due strati scritti solo nelle colonne di vani dove qualcosa è scavato, la loro terra con loro; altrove
  la terra del luogo, coi suoi strati. La forma è più in basso di `UNDER_BASE` (64 voxel, `ComplexInfo.under.base` in `Form.base`), il suo buco
  sono le colonne scavate (`groundOfForm`), e tutto il resto vale come per le cantine dei modelli (→ `sotterranei.md`): `floorAt`, `holesIn`, il
  taglio per chi sta sotto; mai oltre `FORM_PIECES` (un blocco 52 milioni di celle). **Il collaudo** (`proveComplex` col sottosuolo): un
  cammino solo dalla strada sui voxel uniti, col terreno della regola delle cantine (`walkIn` con `ground`), ogni vano sotto terra raggiunto;
  un sottosuolo che non regge si toglie, mai un altro seme per lui (`ComplexProof.under`). **Il tombino**: la forma dice la sua arrampicata
  (`ManholeClimb`: la faccia dei pioli, il camminamento ai piedi, la strada in cima, dove si scende), il kernel la offre per prima in
  `climbOffer` (→ `regole-effetti.md`); in molti lo specchio li legge dalla sua forma come il server (una forma senza `yaw`, che il server non manda
  quando è 0, è una forma non girata: prima lo specchio leggeva NaN nei suoi pavimenti, muri e buchi). Le funzioni delle stanze contano i piani dal suolo (`roomUseAt` con la base); l'arredo cammina dalla base
  e non arreda le cantine (fino a T683: ora le arreda col loro edificio in un passo suo, e ogni cantina cresce sotto tutto il suo edificio, `spreadCellars`, `COMPLEX_VERSION` 10, ADR-0368). `COMPLEX_VERSION` 4. Misure (sei semi del blocco): fogne in 6, metropolitana in 5, 3-5 cantine, 49-81 vani sotto
  terra tutti raggiunti; un blocco 14-16 s, un lotto 3-4 s. I test: `tests/sottosuolo-complesso.test.ts`.
- **Le reti del sottosuolo del mondo** (ADR-0316, T613, U3 dello studio; D2 A di T598; `src/kernel/undernet.ts`): le **dorsali delle fogne** e
  le **linee della metropolitana** sono del kernel, sulla scala del mondo come le strade larghe: una linea lungo una fila (asse 0) o una colonna
  (asse 1) di luoghi, una ogni `UNDER_NET` luoghi (le dorsali due, le linee quattro), la prima dal seme (`lineAt`). Il **pezzo** di un blocco
  (`underPiece`): i lati che una dorsale attraversa e l'asse della linea che lo attraversa (solo sotto un blocco di 2 × 2), girati come la
  forma (`localSide`); due linee che si incrociano: una, l'altra rinuncia (`metro-crossing`). Il pezzo sta nell'id del modello
  (`complexModelId(…, piece)`, `~u<codice>`, `pieceCode`/`readPieceCode`), nella richiesta e nella chiave della forma
  (`ComplexRequest.net`); la voce della libreria e l'interno sono del complesso senza pezzo (`complexBaseId`); il kernel lo dà quando il luogo
  posa il complesso (`Kernel.complexPiece`). `preparedUnder(m, f, ask, letters)`: le cuciture delle fogne solo sui lati del pezzo (un lotto
  senza strade: il vicolo da una cucitura all'altra, per il primo lato del suo asse) e sono le sole uscite della fogna; sul −2 i candidati della
  linea lungo il suo asse (`h`, `v`); le lettere del mondo solo a un programma che le dice (`programLetters`); senza pezzo tutto come prima
  (la metropolitana lungo x sotto un blocco). **La regola per rete**: le cuciture che il blocco accanto raggiunge (`fed`, lettere `u` e `n`)
  sono per il programma come una sua scala, per il grafo (`underTops`), il collaudo e la regola delle cantine come la strada (`fedFloors`,
  `groundOfForm` con `from` anche sotto il suolo, `walkIn` con `also`; `ComplexInfo.under.fed` per la forma del mondo); il mondo le dà
  dove c'è il passante (ADR-0321, sotto). **Le mancanze** (`ComplexInfo.renounced`, compito
  `complex.under`): ciò che il pezzo offriva e non è scavato, e un sottosuolo che non regge, una volta per complesso (`networksRenounced`; dal T721,
  ADR-0380, dalla forma arredata o nuda che arriva prima, `renouncedNoted`: prima solo dalla nuda, che dal T646 non arriva più).
  `COMPLEX_VERSION` 5. I test: `tests/reti-sottosuolo.test.ts`.
- **Il passante sotto l'anello** (ADR-0321, T635, U3b dello studio; `undernet.ts`, `complex.ts`, `Kernel.knitUnderground`): **la riga di ogni
  linea** della metropolitana è fissata per linea (`lineBay`: il vano accanto al vicolo dalla parte del luogo della linea, dove la
  scala della stazione trova le bocche; la stessa casella per i blocchi accostati lungo di lei); il pezzo la porta nel verso della forma
  (`UnderPiece.row`, `localBay`, `m0@13` nell'id) e al programma che dice `j` il kernel dà i candidati della linea solo su quella riga, `j` sulle due accanto per la banchina.
  **Il passante** (`underpassesBetween`, pura): fra due complessi della stessa forma uno accanto all'altro, dove i pezzi hanno la cucitura
  di una rete sui lati che si guardano (le fogne al vano di mezzo, la metropolitana sulla riga), un vano di larghezza, lungo quanto l'anello (2
  vani fra due lotti, 3 fra due blocchi); una forma del kernel (`underpass-<ambientazione>-<rete>-<vani>`, `buildUnderpass`,
  `underpassMassing`): i vani della rete tessuti col set del sottosuolo, la terra delle colonne, una lastra al suolo, le due teste come
  raggiunte (`fedFloors`); un'entità solida senza `structure`, girata di un quarto lungo y, che il mondo non salva. **Le cuciture
  alimentate**: con le due forme pronte e l'anello al livello dei due lotti, una testa è `fed` dove le scale proprie dell'altro blocco
  raggiungono la sua cucitura (`UnderMassing.own`, `ownExits`, `edges[].own`), mai una raggiunta solo perché alimentata; il lotto si
  rimette il modello col pezzo nuovo (`fedOf`, `rewearComplex`) e lo toglie quando l'altro non la raggiunge più; il passante sta dove le due
  forme hanno la rete alla cucitura. I programmi del seme leggono una cucitura alimentata come il candidato su cui sta finché le bocche non
  sono scelte (le unioni `;` `+` `=` `$` `?`; la stazione scritta anche specchiata, la banchina dai due lati): le stesse scale, alimentato o no; al più `Kernel.FED_TURNS` cambi per lotto in una partita.
  Le cuciture come sono tessute: una chiusa dall'onda non è un'uscita (`exitOpen`), una alimentata chiusa passa al seme dopo, un tombino su
  una cucitura si legge fogna; fuori da una forma, dove un'altra ha la colonna scavata, vale il suo pavimento (`floorBeside`, `rampBlocks`
  con `outside`), e sotto il suolo le caselle di sopra non fermano il corpo (`free`).
  `COMPLEX_VERSION` 7. I test: `tests/passante.test.ts`.
- **Il sottosuolo per universo** (ADR-0317, T614, U4 dello studio; D4 A e D5 A di T598): **le premesse dei sottosuoli** sono dati del
  modulo accanto a `under` (`underPremises`: `nets`, le reti che i programmi del sottosuolo possono scavare fra `cellar`, `sewer` e
  `metro`, mai un'altra; `cellars`, la quota dei nuclei del pian terreno che scendono a una cantina, in media; `underPremisesErrors`), non ai
  client. Il seme: `neapolis` tutte e tre; `aurora` le cantine di pietra e le **cripte** (lo stesso vano col pilastro e la volta a crociera,
  ruolo `C`, tag `crypt`, peso 0,5), niente fogne né metropolitana; lo steampunk le fogne col tubo del vapore e il tombino, e le **gallerie
  del vapore** sulle lettere della metropolitana (mattoni scuri, tubi di rame, banchina di assi), niente cantine (`tools/bricks/under.ts`,
  `UNDER_NETS_OF`; i programmi di `undermassing.ts` con le reti dell'ambientazione). **Il mondo offre solo ciò che il set scava**
  (`underNetsOf`, `askWithin`: niente fogne senza una `W`, niente metropolitana senza una `G`, nel pezzo di `Kernel.complexPiece` e nella
  richiesta di `buildComplex`; lo specchio lo legge dal set come il mondo). **Il nucleo sotto la cima della sua scala scende** col segmento di
  un piano del set nel suo verso (`UnderCore.segment`): le case di due piani di `aurora` hanno la cantina. Sopra lo strato −1 c'è la
  superficie (una scala del sottosuolo aperta in alto non chiede un tassello sopra) e l'angolo di una stanza lo chiede solo un set con lati
  aperti dentro. **Il collaudo** (`proveUnder`, `UNDER_PROOF_SEEDS` 1-3): il complesso tessuto intero con le reti offerte tutte, il
  sottosuolo presente a ogni seme (`underProblem` assente), qualcosa scavato, nessuna rete fuori dalle premesse, la quota delle cantine
  (`ComplexInfo.underDug`). **L'Architetto** (`genesis.under`, `src/kernel/agents/undermassing.ts`, `writeUnder`, la guida
  `prompts/agents/sculptor/under.md`) alla Genesi scrive il sottosuolo della massa che ha appena scritto, provato, con un ritorno; entra nella
  massa (`massings/under-<nome>.xml`) nel commit della Genesi; i modelli locali il campione (`sampleUnder`). `COMPLEX_VERSION` 6. I test:
  `tests/sottosuolo-universi.test.ts`.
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
- **La Londra vittoriana di orichalcum** (ADR-0318, T616; D1 di T596 e lo stile dell'autore del 30/11, il riferimento solo per chi lavora,
  `docs/userchats/steampunk-londra-vittoriana.png`): **il set** dello steampunk (`tools/bricks/builders.ts`, il kit) ha le stanze delle **case
  strette** (`porta-testa`: la porta e due muri, davanti al pianerottolo in un angolo della casa; `stanza-stretta` fra il nucleo e il muro di
  confine; `stanza-fondo`; `ingresso-stretto`; `GroundKit.narrow`), il **terrazzino** col bordo di ferro (montanti, corrimano d'ottone,
  `edge: iron`; il coperchio del torrino del ferro del terrazzo), il **ponte ad arco di ferro battuto** (`bridge: iron`: l'impalcato di
  lamiera, l'arco d'ottone sopra le ringhiere, i capi aperti alla quota del terrazzo), sui terrazzi la caldaia di rame, la banderuola e la
  ciminiera di ferro (niente pannelli solari). **Le masse** (`tools/bricks/massings.ts`, `rowsXml`): fronti di case strette, due vani per
  tre col nucleo su un fianco, sulla strada o sull'anello e il cortile dietro: la coppia, la schiera di tre, la torre d'angolo in fondo a
  una casa (al più una per complesso: il primo fronte), le gemelle divise da un vicolo coi terrazzi; due case accostate hanno sempre altezze
  diverse (sono due edifici); le scale d'emergenza dal cortile, il torrino su metà dei nuclei, i ponti fra due terrazzi alla stessa quota
  attraverso un vicolo o una strada (`*A*/RAR/*A*`). Il lotto ha sei strati, il blocco cinque (la torre di tre piani); la sala della stazione,
  sola, è a sé (`landmark`). **Gli ornamenti delle tipologie** (`TypologySpec`: `clock`, `gears`, `pipes`, `stacks`, `lantern`,
  `palette.glass`; `src/kernel/complexpasses.ts`): il quadrante (`clockOf`, `drawClock`) sull'ultimo piano di ogni facciata, sull'asse
  della campata di mezzo al posto della finestra, di vetro opalino nel muro, così la coerenza lo legge come una finestra; ingranaggi e volani
  (`layGears`) sullo spigolo fra due campate; i tubi di rame (`layPipes`) da un piano a quello sopra, a volte sopra le finestre fino al
  posto seguente, con flange e collari; le ciminiere di ferro (`STACK`) nel programma dei tetti, con gli anelli; la lanterna e il pinnacolo
  (`crownLantern`, `LANTERN`) sulla corona della cupola; il vetro della tipologia. Mai al pian terreno, mai davanti a un pavimento dove sta
  un corpo né sopra una porta (`floorBefore`); il graticcio di una tipologia con le botteghe parte dal primo piano. Il conto è in
  `FacadeRun.ornaments` e `RoofRun.stacks`/`lanterns`; il Concilio li scrive con lo schema delle forme e della tavolozza. Le tipologie: la casa
  di mattoni, quella d'intonaco con le travi sopra la bottega, l'officina (orologio, ingranaggi, tubi, due ciminiere), l'albergo, la torre
  d'angolo di pietra (cupola di rame con la lanterna); i quartieri `fabbriche` e `viali`. `neapolis` e `aurora` restano voxel per voxel.
  Misure e foto prima/dopo: `npx vite-node lab/scripts/strutture-orichalcum.ts -- --foto dopo`, in `lab/strutture-modulari/orichalcum/`.
  I test: `tests/orichalcum.test.ts`.
