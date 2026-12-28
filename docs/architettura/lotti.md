# Lotti e strutture, scale e piani

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **Lotti e strutture** (ADR-0043): ogni edificio del piano è un lotto con una struttura (entità `struttura`, origine
  `<chunk>#s<i>`): il modello `edificio`/`grande` o `struttura-<concetto>` chiesto dal Cartografo sui lotti più grandi,
  al centro del lotto, girato verso la porta; le caselle del lotto tornano terreno. Dentro = sul pavimento del modello
  (`placeInside`, `floorAt`, `structureAt`); il renderer taglia la struttura in cui si è (un complesso solo sotto un tetto suo, T644, → `strutture-modulari.md`). I punti di quel pavimento
  (`interiorPoints`, anche le case degli individui) sono il centro di finestre di `INDOOR_REACH` voxel per lato, ogni colonna
  guardata, dove un corpo sta sul piano terra con le regole di `free` (`block` e `rampBlocks`, T281); `placeInside` scarta quelli
  dove `free(x, y, INDOOR_R)` trova ciò che c'è già (un banco, un forziere) e, da ADR-0436, rispetta le porte reali del modello (`doorSpotsOf`, fascia `DOOR_CLEAR` 0,65 × `DOOR_BESIDE` 0,25 in `moving.ts` così l'impronta della cache forme di `doors.ts` non cambia) e verifica `insideWalk` a porte aperte sulle case piccole: un mobile già posato che non tocca nessuna porta resta dov'è, uno che ostruisce cerca un altro posto e se nessuno regge un solido non si posa; lo stesso vale all'aperto (`clearOutdoorDoor` in `applyPlan`, `spotFailure` `'door'` con `wouldSplit` a porte aperte e `footprintOf`). Aspetta la forma finché il suo programma corre (`Forms.settled`, al più `SETTLE_CAP_MS`): nel browser una struttura arriva dal worker in decine di secondi. Le scale sono rampe (T53a):
  ogni colonna di voxel ha il suo pavimento, ci si sale se è più alta al più di un gradino (0,2 caselle) di quelle vicine
  (`bodyGround`, `rampBlocks` in `forms.ts`); un muro resta un muro. Le strutture hanno più piani (T53b): una colonna ha un
  pavimento per ogni tratto di pieno (`surfaces`, `Form.levels`), il corpo sta su quello più vicino all'altezza dei suoi piedi,
  `pos.z`, che il kernel tiene dopo ogni tick (`settleHeights`) e che `free`/`free_real`/`floorAt` prendono (senza: il piano terra);
  il renderer taglia sopra il piano in cui si è.
- **Il fantasma di ciò che non è ancora fatto** (ADR-0366, T690, kernel 0.13.48): una struttura il cui modello manca (del piano, la casa comune
  del mondo, una carta isolata, in attesa della generazione differita o della rigenerazione) non veste più la Casa a graticcio o la Casetta
  del seme ma un **blocco ciano semitrasparente** delle sue misure: l'impronta del lotto come il modello la guarda e l'altezza della scatola
  della sua taglia (`lotsOf`, `Forms.resolve(own, classe, { tiles })`); un programma del kernel, `ghost-<x>-<y>-<z>` a 4 voxel per casella
  (`ghostModelId`, `ghostProgram` in `src/kernel/forms.ts`, → `markovjunior-modelli.md`). Blocca come l'edificio, non ha porta né interno, e
  il modello vero lo sostituisce appena c'è (`FormComp.wanted`). Le case comuni di aurora, che non aspettano niente, restano quelle del seme.
- **Il fantasma dura meno, e una cosa non entra nella casa accanto** (ADR-0371, T676b, kernel 0.13.53): ciò che non costa (il programma di
  un'altra taglia, `shareWith`, e il modello venuto con le carte) il `ModelDirector` lo copia a ogni giro (`pump` → `free`) anche mentre lo
  Scultore scolpisce e coi modelli locali; non in un mondo fermo (`pace`), su uno specchio o un banco, in un universo che si legge soltanto, né
  per la richiesta che lo Scultore sta scolpendo. E l'**impronta visibile** delle strutture di un luogo (`structureBoxes`, `overhangCells` in
  `src/kernel/overhang.ts`: la scatola della classe alla taglia del piano, quadrata attorno al mezzo del lotto, tolto il pavimento) la evitano le
  cose del piano fuori dai lotti (`placementsOf`: `pick` se il luogo ha altro posto, le rune e la scala a pioli sempre) e il ripiego «accanto»
  di `placeInside`. Dal piano e dalle classi, mai dalla libreria: il luogo è lo stesso col fantasma e col modello, e tornando (ADR-0353).
- **La casa generica della sua ambientazione** (ADR-0372, T712, kernel 0.13.54): ciò che non aspetta niente (un lotto senza struttura chiesta
  in un mondo senza casa comune sua, la casa di un'impresa, un modulo di classe edificio senza modello) veste la casa del seme della sua
  ambientazione, `structure-<ambientazione>` sui lotti di 5 e più e `building-<ambientazione>` su quelli piccoli (`GENERIC_SETTINGS`: steampunk,
  moderno, futuristico, western, pirates, space; scritti da `tools/generici/`), che si entrano (una stanza di almeno 3 × 3 caselle dalla porta,
  la soglia di T700); l'ambientazione dal tema della Genesi o dal `setting` (`genericSettingOf`); il medievale tiene la Casetta e la Casa a
  graticcio. La misura (`lab/scripts/generico-setting.ts`): nei sei universi della run 4 il generico del seme solo in aurora (13 lotti entro 3
  luoghi, giusto: ADR-0134); prima di T712 in ogni Genesi offline, perché i modelli locali non scrivono la casa comune.
- **Le strutture che crescono** (ADR-0160, T156): la classe `structure` da Grande in su ha il prompt procedurale del banco (T182),
  dal T468 il prompt dell'Architetto, `prompts/agents/sculptor/architect.md` (prima la parte di `prompts/agents/sculptor.md` dopo
  `<!-- strutture -->`, che un universo di prima tiene; `sculptorRole(files, 'architect')`, `procedural`, ADR-0239), senza esempi della libreria
  e, dal T354, senza scheletro (ADR-0183: il metodo e gli attrezzi, non un edificio da ricopiare); offline la risposta dei modelli locali è
  `MOCK_STRUCTURE_PROGRAM` (`src/kernel/ai/mockStructure.ts`), la villetta scritta a mano come il prompt chiede. Il programma non ha una `size` sua (`withoutSize`):
  gira nella scatola della taglia di ogni voce. `checkProgram` lo prova a `STRUCTURE_SEEDS` semi alla sua taglia e al primo seme della
  successiva (`triedSizes`), verificando che vi siano almeno due piani raggiungibili a piedi dalla porta (`reachableStoreys`, ADR-0162) e, in un universo che dice le quote dei piani dei suoi complessi, non più del più alto (la richiesta dice i piani tirati dalle quote, `structureStoreys`, T689, ADR-0365) e che ogni stanza a terra di almeno una casella² si raggiunga (`roomsReached`, `closedRoomErrors`, T513, ADR-0260: il salto di `walkIn` guarda ogni decimo di casella come quello del mondo e non passa più un tramezzo sottile), e dice dove cade (`failedAt`); la seconda richiesta (il difetto o la revisione dell'Artista) porta la traccia di
  quel seme (`traceOf`, T179) e le viste in testo (`textViews`, T354). L'id ha la taglia se non è Grande (`structureModel`: `struttura-<concetto>`, `struttura-<concetto>-huge`); un lotto indossa la voce
  di prima senza suffisso finché la libreria non ha quella della sua taglia, salvo che sia un programma che scala a un'altra taglia
  (`Kernel.structureModelFor`): nulla di già scolpito cambia. Il
  `ModelDirector` dà a una taglia nuova il programma di un'altra (`shared`, senza chiamate) se è la stessa taglia (una voce di prima, senza
  suffisso) o se il programma scala (`shareableProgram`); la voce dice i suoi semi (`ModelInfo.seeds`, `seedsOf`). Il validatore prova un
  programma senza `size` della classe `structure` nella scatola della sua voce (`Validator.modelBox`, `Forms.structureBox`).
- **Ciò che entra, non l'edificio rimpicciolito** (ADR-0179, T338): una struttura che cresce a regole (`growsByRules` in `src/mj/classes.ts`)
  gira alla stessa densità a ogni taglia fino a `STRUCTURE_SIDE` (500 dal T370, 200 prima): Grande 100, Enorme 150, Gargantuesca 500 voxel di lato
  (`densityFor`; a `TILE`, 20, fino a T405, a `STRUCTURE_VPT`, 16, dopo: sotto), così una taglia più grande è un'area più grande alla stessa scala. Una voce scolpita prima tiene la sua scatola: la scatola di
  una voce è la sua taglia alla densità che la voce dice (`entryBox` in `forms.ts`: `vpt` 16 all'Enorme, 120 voxel), una nuova non scrive
  `vpt` (`modelSize`); una carta portata tiene il suo (`bring.ts`). Le parti abitabili hanno misure minime in caselle, le stesse a ogni
  taglia (`PARTS`, `partVoxels`): porta 0,6875 × 1,875 (11 × 30 a 16), piano 1,875 di luce, stanza 1,75 di lato, tettoia 1,875 di luce e
  1,25 di fondo (fino a T405 0,55 × 1,5, 1,5, 1,4, 1,5 e 1: gli stessi voxel a 20). `habitableParts` (`forms.ts`) le misura sulla griglia: i piani raggiunti a piedi (`reachableStoreys`), le stanze su ogni
  pavimento coperto dove sta un corpo, raggiunto o no (il lato del quadrato più grande con il soffitto ad almeno la luce di un piano,
  il corpo compreso), le porte dalle celle che l'azione `open` cambia. In `checkProgram` (`checkOnce`) una parte sotto la sua misura
  è un errore col motivo (`partErrors` in `src/mj/check.ts`: la fattoria di 5 × 5 di prima ha la stanza di 0,6-1,3 caselle), e dal T717 (ADR-0374) ogni struttura dalla Grande in su — abitazione o no — deve avere almeno `HABITABLE` (9 caselle² larghe 3) di pavimento calpestabile al piano terra raggiunto dalla porta (`habitableFloor`, `habitableErrors`, motivo `pavimento:`); al primo seme
  delle due taglie provate la più grande deve contenere di più (`compositionOf`: le parti sono i pezzi di una lettera di almeno
  `MIN_PART` voxel; `varietyError`: un tipo di parte in più o un quarto di parti in più, `failedAt` alla più grande). L'altezza minima
  di una struttura che cresce a regole è quella della scatola della sua classe (`leastHeight`): l'area cresce, l'altezza non deve. Il
  prompt procedurale e il messaggio (`bodyLine`) dicono le misure e il metodo: il corpo principale a `steps`, il resto che cresce fino
  al bordo, una parte dove un pattern di terreno libero della sua misura combacia (un nodo che non trova niente non fa niente); lo
  scheletro aggiunge un muro di cinta a 150 e un viale a 200 (la sua sezione 7). Le misure delle parti (`partErrors`) le chiede lo Scultore a
  ciò che scrive; dal T719 (ADR-0378) il validatore (`Validator.validateFile`, `Kernel.addModel`) e le carte (`handmadeProgramErrors`,
  `admitCard`) impongono comunque la soglia abitabile `HABITABLE` a ogni nuova `structure`, lasciando intatte le voci già su disco al caricamento. Le carte fatte a mano restano alla densità di prima (`boxUnderMaxSide`), dove sono
  misurati i loro tetti. Il banco: `lab/banco/taglie/` (fattoria e forte alle tre taglie, `npx vite-node
  lab/scripts/banco-taglie.ts`).
- **La varianza fra i semi** (ADR-0282, T537, A1-12 di T500, kernel 0.11.4): nei controlli dello Scultore (`checkProgram`) un modello delle
  classi che devono cambiare a ogni seme (`VARIANCE_CHECK.classes`: albero, cespuglio, roccia, edificio piccolo, struttura) si guarda a due
  semi: una cosa in una scatola fa una corsa in più al seme 2 se il seme 1 passa, una struttura che cresce a regole usa i `STRUCTURE_SEEDS`
  semi su cui è già provata. La misura è la forma (`fillDistance` in `src/mj/views.ts`: delle celle disegnate in almeno un seme, quelle
  disegnate in uno solo; i colori non contano), la mediana delle coppie (`seedVariance`); sotto `VARIANCE_CHECK.shape` (0,01, la soglia di
  `lab/banco/varianza.ts`) il programma entra con un **avviso** (`Checked.warning`, che dice la crescita con `one`, le `prl` con `p`, `path`,
  `wfc` e le forme come ancore): nel registro del Concilio (`kernel`, `info`), nella richiesta della revisione se l'Artista la chiede, e a
  pari voto dell'Artista si tiene il programma che varia; nessuna chiamata in più. Con l'interruttore dell'autore (`VARIANCE_CHECK.error`,
  spento) l'avviso è un errore che torna allo Scultore. La copertura ha il suo controllo dei semi (`COVER_CHECK`, ADR-0275); sul seme hanno
  l'avviso solo gli edifici della corona, fatti a mano di forme (`tests/sculptor-variance.test.ts`).
- **Le parti abitabili come sottoblocchi del seme, le aree, le `map` che tornano** (ADR-0182, T346, kernel 0.6.8, passo 1 di D48): quattro programmi di
  `universe/models/` che una struttura include con `<import file="part-…"/>` (ADR-0171) invece di riscriverli: `part-stair` (la scala da una
  striscia `T` di 16 × 11 nell'aria sopra un pavimento, scritta da chi include con `symmetry="()"`: sale verso le x grandi due per uno, apre
  il solaio sopra la striscia, riempie sotto; l'unione `=` sono i pavimenti), `part-door` (dal seme `O` di 11 scritto attraverso il muro al
  piede: sale 30 attraverso l'unione `+` dei muri, architrave e stipiti `N`, assi `o`; le azioni `open`/`close` restano di chi include),
  `part-battlements` (sul bordo di ogni cima piatta delle lettere `+`: merli di 5 e vuoti di 3, alti 6, regolari da ogni angolo), `part-slits`
  (sotto il centro di ogni merlo di 5 una feritoia di 1 × 6 attraverso l'unione `%`). Il contratto: le lettere di chi include che la parte
  legge e scrive (chi include dà i colori), le unioni che chi include ridefinisce (la sua vince), i marcatori `#90`-`#91` suoi. Da sola ogni
  parte è un modello: la scena dall'origine (la lettera `S`, che un'inclusione non ha: quei nodi non fanno niente inclusi), `size`, `ground`,
  la porta con le azioni per la scala, così il validatore la prova e `habitableParts` la misura; le scrive `lab/banco/taglie/parti.mjs`.
  **Le aree** (`src/mj/areas.ts`): `area="pasture"` su una `<color>` (`AREA_RE`, anche nascosta: resta nella griglia senza vedersi);
  `areasOf(grid, palette, vpt, base)` legge lo strato del suolo casella per casella (l'area con più celle, a parità la prima in ordine
  alfabetico), `formAreas(form)` una volta per forma nel frame del modello (`Form.areas`, prima di `yaw`); una struttura non disegna persone
  né animali, marca dove vanno, per il Narratore e lo Scenografo (un task loro). **Le `map` che tornano** (`mapsBackToBox` in `model.ts`): un
  programma le cui `map` hanno prodotto di scala 1 su ogni asse (un piano a `1/10 1/10 1`, poi `10 10 1`) prende la scatola che gli si dà:
  `shareableProgram`, `withSize`, `checkProgram` lo trattano come uno senza `map`, e `soil` vale (la prima `map` lo porta giù); la scala del
  piano deve dividere le scatole. Il banco (`lab/banco/taglie/`): la fattoria col piano di T339 (cortile irregolare, strada, staccionata,
  tracciati, appezzamenti a incastro, pascoli recintati con i cancelli a sbarre, il fienile a lato) e la casa di T338 (due piani, tettoia,
  fieno); il forte con la cinta di 12 e il camminamento, le torri cave con la porta dal camminamento, merli e feritoie dalle parti; i
  controlli `merlonRuns` e `animalLetters`, le aree per taglia, `--parti` per le parti da sole.
- **Le parti dei mestieri** (ADR-0241, T471, S5 dello studio T458 § 4, kernel 0.10.18): tre parti del seme scritte a mano come le cinque
  abitabili e dallo stesso generatore (`lab/banco/taglie/parti.mjs`), per i mestieri che scolpiscono in una scatola sola. **`part-wheel`**
  (Mobiliere e Carrozziere): chi include segna il mozzo `H` sull'asse o appena oltre la sua fine, con aria ai due lati attraverso l'asse e
  sotto; la ruota cresce attorno al mozzo nel piano attraverso l'asse (un asse lungo x o lungo y, due passate con gli stessi marcatori),
  grande quanto il mozzo è alto su ciò che ha sotto (la verticale che scende fino a terra, a un pavimento, a un ponte: il suo piede), ad
  anelli ottagonali (otto vicini e quattro, alternati) finché un anello non tocca il piede: quell'anello è il cerchione `I`, quello dentro
  i quarti `J`, otto razze `J` dritte dal mozzo, il mozzo di ferro `I`; due `H` affiancati lungo l'asse fanno una ruota spessa due, un
  mozzo senz'aria sotto nessuna. **`part-window`** (Architetto e Capomastro): chi include segna `U`, una fascia dei muri per tutto il loro
  spessore; la parte prende la riga d'aria davanti alla riga più bassa della fascia, ne toglie i tratti che girano (un angolo interno: una
  stanza, l'interno di una L), trova il mezzo di ogni tratto con l'aria oltre i due capi (un angolo, una porta) mangiandolo dai due capi
  insieme e vi centra una finestra (8 su un tratto pari, 9 su uno dispari, 3 di muro almeno ai lati), poi verso fuori pilastri di 6 e
  finestre di 8; un tratto libero da un capo solo (l'altro sul bordo della scatola) le ha da quel capo. Telaio `N` (stipiti, architrave, il
  davanzale che sporge di uno), vetro `G`, il muro aperto dietro il vetro fino a 6 di profondità; il resto della fascia resta `U` e chi
  include lo rende al muro. Fuori da `<pieces>` (misura muri interi) e prima di `part-slits` (le feritoie sono `U` anch'esse); una faccia
  sul bordo della scatola non ha aria davanti e resta senza. **`part-leaf`** (Mobiliere e Capomastro): chi include scrive l'anta chiusa
  `L`, uno spessore su una faccia con aria davanti, e il cardine `#80` nell'aria davanti al capo su cui gira, a ogni strato (un coperchio:
  sopra il suo bordo di dietro, per tutto il bordo); la parte scrive `#81`, nascosta, dove l'anta va aperta: la cella dietro il cardine è la
  prima presa e il cardine la sua cella aperta, la presa corre lungo l'anta lasciando un segno davanti a ogni cella e un marcatore un passo
  fuori sulla diagonale verso il cardine, che la percorre fino alla riga del cardine; due cardini ai capi di una fila di `L` se la dividono a
  metà (la presa si decide sulla griglia com'era, `prl`: la cella di mezzo di una fila dispari va alle due ante, uguale a ogni strato); i coperchi allo stesso modo in un piano diritto, verso l'alto. Le azioni sono di chi include (`open`: `L` → `#82` nascosta, `#81` →
  `#83` col colore di `L`; `close` all'indietro). **Le lettere**: i marcatori privati restano `#90`-`#97` e la scena `S`; ciò che una parte
  scrive e chi include colora non si usa per altro (la villetta offline ha la siepe `G`: nella copia del banco con `part-window` è `Z`).
  **Per specialità**: la voce dell'indice dice a chi serve una parte (`ModelInfo.specialty`, una o un elenco; `partSpecialties`, letta senza
  fidarsi: senza, l'Architetto, come ogni parte di prima e le voci che un universo tiene, `mergeEntries` porta solo le nuove), e
  `partResources(files, specialty, fortified)` le elenca alla richiesta di quel mestiere, al più `MAX_PARTS` otto, in ordine di nome; ai
  mestieri in una scatola con la riga `TRADE_PARTS` (costruire ciò che la parte legge, segnare ciò che chiede, includerla, dare i colori e non
  usarne le lettere per altro), all'Architetto con la sua riga di prima. L'Architetto riceve anche `part-window` (il suo prompt la nomina per le
  finestre, al posto della ricetta a caso), il Capomastro finestre e ante, il Mobiliere ante e ruota, il Carrozziere la ruota; Paesaggista, Sarto, Figurinista e le azioni
  nessuna (le righe costano 170-215 token l'una: 416 in più a richiesta del Mobiliere, 491 del Capomastro, 216 del Carrozziere, 178
  dell'Architetto, il cui prompt nomina `part-window` al posto della ricetta delle finestre a caso; 320 in media pesata, 0,016 $ l'ora oggi e
  0,030 $ dall'1/12, `docs/design/scultori-specializzati/misure-s5.md`). **Il
  banco** (`lab/banco/parti/`, `lab/scripts/banco-parti.ts`, `tests/seed-parts.test.ts`): le parti da sole, l'armadio e il carretto del
  Mobiliere, la casetta del Capomastro, la villetta dello Scultore con `part-window` al posto delle sue finestre (passa i controlli a Grande e
  a Enorme, 31 finestre, mezzo secondo in più ai controlli); nel laboratorio 3D il gruppo «Banco: le parti del seme, da sole e nei modelli».
- **Le parti degli ornamenti** (ADR-0459, T836, dallo stesso `lab/banco/taglie/parti.mjs`; Architetto e Capomastro): offerte solo quando la richiesta nomina
  un ornamento che le dice (`ornament: true` nella voce dell'indice, `partResources(…, asked)`), dopo quelle in cui si vive. **`part-chimney`**: chi include segna con
  `#70` il quadrato dove il comignolo finisce, nell'aria sopra il tetto; la canna `#71` scende fino a ciò che trova (un tetto di qualunque pendenza, la terra
  accanto a un muro), il cappello `#72` sporge di uno, la bocca `#73`. **`part-pipe`**: chi include posa il tubo `#75` e segna `#74` la prima fetta di ogni tratto
  dritto; una flangia `#76` ogni otto celle, solo nell'aria. **`part-clock`**: una fila di 3 celle `#64` lungo il muro fa un quadrante di 11, una di 5 di 17; guarda dalla
  parte dell'aria; ghiera `#65`, quadrante `#66`, ore e lancette `#67`. Prove: `tests/ornamenti.test.ts`.
- **Gli ornamenti delle case** (ADR-0459, T836; `src/kernel/ornaments.ts`): la richiesta di ogni `structure` (la Media dei lotti sotto 7 e ciò che cresce a regole) nomina i segni
  del suo mondo che quella casa porta, due, o tre dalla Grande in su, estratti dall'id del modello fra quelli che il suo genere regge (`ornamentsFor`: se ci si abita, `dwellingOf`; se è grande), su
  parti diverse della casa. Che cosa sono e chi li scrive: → [`concilio.md`](concilio.md); nella richiesta e nel giudizio: → [`markovjunior-modelli.md`](markovjunior-modelli.md).
  **Una via non è fatta di copie**: una `structure` Media appena scolpita tiene nel mondo fino a `STRUCTURE_SEEDS` semi, quanti ne passano i controlli in fila dal primo, se uno è un'altra casa (una porta, una finestra, un segno altrove)
  (`seedsHeld` → `SculptResult.seeds` → `ModelInfo.seeds`, dal `ModelDirector` e dalla rigenerazione); prima ne aveva uno, e la casa comune era la stessa su ogni lotto. Quelle già scolpite restano com'erano.
- **Le parti del mondo estratte da un modello buono** (ADR-0243, T472, S6 dello studio T458 § 4.3-4.4, kernel 0.10.19). **Quando**: il
  `ModelDirector`, subito dopo un modello che entra con voto dell'Artista ≥ `EXAMPLE_SCORE` (6), chiede allo Scultore del suo mestiere una parte
  (`model.part`, manopola `models`, una carta del mondo, lenta come `model.sculpt` per la coda), sul modello che l'ha scolpito e col nucleo e la
  sezione del mestiere nel sistema (lo stesso prefisso delle sue sculture); solo scolpendo coi modelli (offline `<none/>`; `MockAiModels.parts`
  per i test, `mockPart`: l'ultimo nodo di regole della `<sequence>` radice), mai per le azioni, al più `PART_TRIES` (2) volte a sessione per
  mestiere e finché il mestiere ha meno di `WORLD_PARTS` (4) parti (`partWanted`, `part`). **La risposta**: lo Scultore vede il programma con le
  righe numerate e dice `<part name="…" lines="A-B" reads="…" writes="…">il contratto</part>` o `<none/>` (`readPartAnswer`), con le parti che il
  mestiere ha già nella richiesta (`partPrompt`); ciò che non passa torna una volta col motivo (`extractPart`, `src/kernel/agents/parts.ts`).
  **La parte la scrive il kernel** (`composePart`, `src/kernel/worldparts.ts`): le righe come sono, elementi interi e nodi uno dopo l'altro,
  in un `<sequence>` (o un `<markov>` se stavano in uno) coi `values` della griglia su cui scrivono, i colori del modello delle sue lettere e le
  unioni delle griglie attorno; in cima il contratto con «Reads: … Writes: …» e da dove viene; mai righe di un'animazione, di un'azione o di una
  sezione indossata, niente `<import>` né file letti, nessuna lettera che le parti del seme tengono (`S`, `#90`-`#97`, `RESERVED_PART_SYMBOLS`);
  il modello è lo stesso con `<import file="<id>"/>` al loro posto. **La stessa griglia** (`sameGridErrors`): il modello della libreria e quello
  riscritto girano come li gira il mondo (`Forms.request`, senza l'interno, `runForm`) su ogni seme che il mondo dà loro (`seedsOf`, tre almeno:
  `PART_SEEDS`) e vogliono la stessa lettera in ogni voxel, lo stesso aspetto di ogni lettera, le stesse azioni e, provate sul primo seme, la
  stessa griglia; fra un giro e l'altro il ciclo gira. **`Kernel.addWorldPart`**: il validatore prova la parte come parte (`worldPartModelErrors`:
  il testo di `worldPartErrors`, compila da sola nella scatola della sua classe entro i tetti e finisce; il gancio `Validator.modelPart`) e il
  modello riscritto come modello coi file che leggerà (`validateFile(…, { files })`), poi la stessa griglia, poi un commit del Concilio: la
  parte (`models/part-<parole>-<hash>.xml`, `worldPartId`, `WORLD_PART_RE`) con la voce `{ class, specialty, part: true, name: "Parte: …",
  author, score, from }` e la carta del pagante del modello, e il modello riscritto al posto di quello di prima (il suo primo uso; come
  esempio insegna a includerla). Una parte coi nodi di una che c'è già non si scrive: il modello include quella. Niente da un modello cambiato
  nel frattempo, da una parte, da una carta portata, in un universo che si legge soltanto, per un mestiere che ha le sue quattro. **Non cambia**:
  `addModel` non riscrive una parte del mondo (`isWorldPart`), la rigenerazione dei modelli non la tocca (`kernelModel`), `removeCard` non toglie
  una portata finché un modello la include (`partUsers`). **L'offerta**: `worldPartResources(files, specialità, posto)`, le più votate prima,
  al più quattro e ciò che `MAX_PARTS` lascia, una riga col modello da cui viene e il contratto, dopo `WORLD_PARTS_LINE`; un universo senza parti
  del mondo chiede come prima, carattere per carattere. **La carta**: i modelli che la includono sono i suoi utilizzi (`Kernel.withParts`: un uso
  di un modello in un luogo, in una trama, in una richiesta è un uso delle sue parti). **Il viaggio con le carte**: lo store legge dal disco
  dell'universo d'origine ciò che una carta legge (`includedFiles` in `server/bring.ts`, la chiusura di `mjxIncludes`); viaggia una parte del
  mondo con la sua carta (`broughtEntry` tiene `part`, la specialità e `from`), che non include niente (`worldPartErrors`); ciò che legge del
  seme lo legge l'universo che la riceve, e se non c'è la carta non entra; un'altra carta inclusa o una parte da sola nemmeno (`kinCards` non
  elenca le parti), una parte già lì con un altro programma ferma la carta; il controllo riceve i file (`HandmadeProgram.files`,
  `programFiles`), così una struttura con le parti del seme ora si porta. Il clone le tiene con la loro carta e un anello in più. Le azioni
  insegnate a un modello e il tornio leggono i file che il modello include. **La misura** (`lab/scripts/parti-mondo.ts -- --conta`,
  `docs/design/scultori-specializzati/misure-s6.md`): lo Scultore locale taglia una parte da 16 dei 54 programmi del seme, tutte con la stessa
  griglia su ogni seme; la richiesta 7 035 token (4 820 di sistema), la riga di una parte 71 token; nell'ora della lobby al più 4 richieste,
  0,034 $ oggi e 0,047 $ dall'1/12 (`GOOD_MODELS`, `PARTS_PER_HOUR`); `tests/world-parts.test.ts`.
- **Lo Scultore delle strutture senza scheletro, a blocchi** (ADR-0183, T354, kernel 0.6.10, passo 2 di D48): il prompt dopo `<!-- strutture -->` (dal T468 il prompt dell'Architetto, `architect.md`, ADR-0239) non ha più
  un programma da ricopiare (T337: lo scheletro era il 78-92 % di ogni programma, e ogni concetto dava lo stesso edificio) ma un metodo in tre
  livelli dentro un programma solo: la composizione del concetto sul piano a un quinto (`map scale="1/5 1/5 1"`, una cella un quarto di
  casella: 20, 30 e 40 celle di lato alle tre taglie; `soil` e `origin` portati giù dalla prima `map`), le altezze come colonne a passi dopo la
  `map` che torna (`5 5 1`, un blocco di 5 × 5 per lettera del piano: un piano di 32, la striscia `T` della scala nell'aria sopra la sua zona),
  la scala piena (le porte dove la strada tocca il piede del muro, le parti incluse dopo che le colonne sono salite, finestre, tetti, pulizia),
  con gli attrezzi provati (il corpo da una linea per il centro e una moneta su una cella sola, l'ala, cortile e cinta, le torri sugli angoli
  convessi, la via dal centro al fronte, `field` per «il più lontano dal portone», la zona della scala col pianerottolo, ciò che entra con i
  pattern di terreno libero a `steps="1"`, gli anelli oltre il costruito misurati dal cortile verso fuori) e il divieto delle lettere delle parti
  (`S`, `#90`-`#97`). **Le parti nella richiesta** (`partResources` in `sculptor.ts`, come `libraryResources`; per specialità dal T471, qui sopra): per ogni
  `models/part-*.xml` del mestiere il primo paragrafo del commento in testa, il contratto per chi include. **Due blocchi** (`BLOCKS`): la prima richiesta chiede la composizione
  sola (`isPlanOnly`: una `map` che non torna), il kernel la fa girare a tre semi e al primo della taglia successiva con il suolo letto come
  `ground` (`planBlock`) e rimanda le piante in testo con quanto differiscono i semi; la seconda il programma intero con le piante davanti; una
  risposta che già torna alla scatola si controlla come programma intero (offline una chiamata). Ciò che non passa torna con il motivo e il suo
  significato (`withMeaning`), le viste in testo del seme caduto con pianta e altezze di altri due semi (`Checked.others`, che dopo una caduta
  girano comunque fino al terzo) e la traccia (`traceOf`, ora con i file inclusi); la revisione dell'Artista porta anche le viste. **Le viste
  in testo** (`src/mj/views.ts`, da `lab/banco/viste.ts` di T337, che le riesporta): `planView` (la lettera in cima a ogni colonna e le altezze in
  cifre), `elevationView` (fronte, lato destro), `sectionView` (un taglio), `legend` (una lettera nascosta col solo nome della palette è
  «marker»), `viewsText` (tutte, entro una larghezza; una griglia piatta dà solo la pianta), `sectionHeights`, `sideBySide`, `planDistance` (le
  celle in cui la lettera in cima differisce, sulle celle costruite da almeno una, il terreno escluso). **La scala del seme è tollerante**:
  `part-stair` prende i primi 16 voxel della striscia dal lato basso e rende il resto all'aria, apre il solaio di qualunque spessore, non chiede
  aria sul lato basso; il contratto vuole dieci voxel liberi prima del primo gradino (il corpo sale in linea) e pavimento oltre il sedicesimo.
  Il banco (`lab/banco/taglie/`): la villetta (`MOCK_STRUCTURE_PROGRAM`) e la rocca (`scultore-rocca.xml`) scritte a mano come lo Scultore,
  con `--viste` il ritorno; nel laboratorio 3D accanto a fattoria e forte. Il giro su Gemini è T355. **Chi le scrive**: Argon a ogni taglia (T395,
  D58); dall'1/12, su un mondo che va su OpenRouter, Opus 5.5 (11 su 12 a 0,75 $ per riuscita nel giro di T392; `sculptorsOn`, ADR-0205, in `#gemini`),
  e sulla via di Google Gemini 4 Neon (11 su 12 a 0,63 $ per riuscita nel giro pagato di T577, contro 0,74 $ di Argon al prezzo doppio;
  `googleStructure`, `googleFrom`, il prezzo letto il 29/11 in `prices.ts`, `NEON_READ_ON`; ADR-0293, T590, kernel 0.12.4).
- **Il lotto di più luoghi** (ADR-0206, T370, contratto 0.8, D53 opzione 1): la **gargantuesca delle strutture** è 25 × 25 × 8 caselle
  (`GARGANTUAN_LOT`, `tilesOf`: 500 × 500 × 160 voxel a 20 per casella, `STRUCTURE_SIDE` 500, `FORM_LIMITS` 40 milioni di celle), la misura del
  forte disegnato a mano dall'autore a 20 voxel per casella (`lab/mjx/models/handmade/forte-handmade.xml`; la sua voce lo vuole a 10, 50 × 50 su
  3 × 3 luoghi, sotto); le altre classi e taglie restano la scala di D&D
  (`scaledTiles`), e così ciò che è venuto prima: una voce che dice la sua densità (`vpt`) e una carta fatta a mano (`boxUnderMaxSide`).
  Non entra in un luogo di 18: sta su un **blocco** di 2 × 2 luoghi (`src/kernel/block.ts`: il luogo in alto a sinistra lo nomina, `BlockMark`),
  nel mezzo, con cinque caselle di anello prima e sei dopo (`blockLot`, `lotIn`). **Chi lo prende**: il piano nuovo di un luogo che chiede una
  gargantuesca e può averla (`rareAllowed`), appena scritto dal Cartografo (`develop` → `claimBlock`): il primo dei quattro blocchi attorno al
  luogo (`blocksAround`) i cui altri tre luoghi sono bozze che nessuno sta pianificando, in nessun blocco, non la partenza, fuori dalle regioni
  del master e nella stessa regione dell'atlante (un ambiente per i quattro), col lotto al più per un quarto d'acqua (`blockFree`) e senza un
  piano salvato. Il piano è segnato (`block`), la sua gargantuesca va prima nelle `structures` (sta sul lotto più grande), la gargantuesca del
  reame è sua (`rari`); gli altri tre luoghi hanno il **piano del kernel** (`blockPlan`: lo stesso nome e lo stesso ambiente, niente cose,
  rune né strutture, il segno del blocco), salvato subito, senza chiamate né carte. Senza un blocco libero niente cambia: la struttura scende alla
  taglia che i suoi lotti ricevono (`claimSizes`). **Dove si ricorda**: il segno nei quattro piani di `maps/` e `world/state.json → blocks`
  (in alto a sinistra → il luogo con la struttura); il registro (`Kernel.blocks`, `blockOfPlace`) li prende tutti e due, e un piano applicato
  vince (`knowBlock`); un luogo del blocco senza piano salvato lo prende da quello con la struttura (`anchorPlan`: in memoria, caricato o dal
  disco), altrimenti dal Cartografo, col segno. **Il layout** di un luogo del blocco (`blockLayout`, `layout(… { reserved, gates, apron })`):
  le caselle sotto il lotto sono **riservate** (il programma dell'ambiente non le scrive, nessun sentiero le attraversa, non sono mai
  raggiungibili, niente vi è posato) e poi tornano terreno (`lotGround`); il varco di un lato fra due luoghi del blocco che cadrebbe sotto il
  lotto va nell'anello (`blockGates`, lo stesso per i due luoghi); le caselle accanto al lotto (anche sul bordo fra due luoghi) si camminano e
  i varchi le raggiungono, così le porte della struttura, da qualunque lato, si aprono su un sentiero (regola 10) e l'anello gira attorno; niente
  del piano vi è posato (`placementsOf`). Il
  lotto è **piano a un livello solo** per i quattro (`blockLevel`: la mediana del rilievo sul lotto, entro due livelli a casella dei bordi
  fuori dal lotto, dal rilievo soltanto), `Chunk.blockLot` con `LotBox.level` per `chunkLevels`, `ChunkView.block` per i client sottili.
  **La struttura** è un lotto del luogo che l'ha chiesta (`structureLots`: dopo i suoi, l'origine `<luogo>#s<n>`), nel mezzo del lotto (mezza
  casella prima dell'angolo dei quattro), girata per il seme del luogo; vive con quel luogo, e i quattro si caricano e si scaricano insieme
  (`updateChunks`). **Una gargantuesca di prima** (10 × 10 caselle, in un luogo solo): la migrazione 0.7 → 0.8 scrive la sua densità nella voce
  (`vpt: 20`), la sua scatola resta 200 (`entryBox`) e il suo luogo la tiene sul suo lotto (`lotTiles` in `claimSizes`). **Il validatore**: una
  struttura che cresce a regole è un insieme di parti a terra, ciò che poggia sul fondo è un corpo solo e staccato è ciò che galleggia
  (`analyse(…, { groundJoins })`, `Validator.modelGrows`, `checkProgram`; `addModel` prova una voce nuova col suo `time` e la sua crescita):
  la fattoria a 20 caselle non cade più per i recinti e i campi. Il prompt dello Scultore: il piano a 1/5 è 100 × 100 celle alla gargantuesca. Le
  misure col forte dell'autore (7,2 s, mesh 77 MB, 197 fps dentro) sono nel banco `lab/banco/taglie/`. Dal T405 la gargantuesca nuova è
  31,25 × 31,25 caselle a 16 voxel per casella, su un blocco di 2 × 2 col lotto di 32 (sotto).
- **Il blocco grande quanto la sua struttura** (ADR-0208, T404, kernel 0.8.2, D60 A e D61 A2): il forte dell'autore è a **10 voxel per
  casella**, la densità della sua voce (`{ class: 'structure', size: 'gargantuan', vpt: 10, time: 30000 }`): 500 × 500 × 148 voxel sono
  50 × 50 × 14,8 caselle, e tutto ciò che il gioco misura sulla forma scala con lei (il gradino `stepOf(10)` = 2 voxel, l'alzata delle sue
  scale; l'impronta, i pavimenti, `habitableParts`, `reachableStoreys`, `formAreas`, la mesh); nel laboratorio 3D parte da 10
  (`HANDMADE_VPT`); nel seme non c'è, entra in un mondo come ogni voce (`addModel`). **Le caselle di una gargantuesca** sono quelle della voce
  che indosserà (`lotTiles` → `Forms.entryTiles`: la scatola del programma se la dice, altrimenti `entryBox`, divise per `vptOf`; una da
  scolpire: `tilesOf`, 25). **Il blocco** ha un lato in luoghi e un lotto in caselle (`BlockMark.side`, `.lot`; 2 e 25 se non li dice):
  `blockShapeFor` fa il lotto grande quanto la struttura (mai sotto i 25 di prima) e il lato il più piccolo da `BLOCK` 2 a `MAX_BLOCK` 3 che
  lo tiene con almeno `RING` 2 caselle d'anello per lato; il forte: 3 × 3 luoghi (54 caselle), lotto di 50, due caselle d'anello. Oltre
  3 × 3 nessun blocco: il registro lo dice («più grande del blocco più grande») e la struttura scende (`claimSizes`). `blocksAround(cx, cy,
  forma)` dà i nove candidati di un 3 × 3 (prima quello dove il luogo è in alto a sinistra) e `claimBlock` salta quelli dove il luogo che
  chiede sarebbe tutto lotto (il luogo di mezzo): le cose, le rune e le persone del suo piano hanno l'anello; gli altri otto hanno il piano
  del kernel, i nove si caricano insieme; `blockOfPlace` cerca fra i blocchi noti. **Con l'anello di due caselle** il varco di un lato fra
  due luoghi del blocco che cade sotto il lotto va sulla casella accanto all'angolo, che è bordo del lotto e si cammina (`blockGates`: fra 2 e
  17 come prima, se lì è tutto lotto fra 1 e 16); il luogo di mezzo è tutto lotto e un lato che il lotto copre tutto tiene il varco sotto il
  lotto; il layout parte dal primo varco fuori dal lotto (`layout`; per i 2 × 2 sempre quello ovest). **Dove si ricorda**: `block: { x, y,
  side?, lot? }` nei piani e `blocks: { "x,y": "ax,ay" | { anchor, side, lot } }` nello stato, i 2 × 2 col lotto di 25 scritti come prima
  (`markOf`, `blockRecord`); `readBlockMark` e `readBlocks` rifiutano un lato fuori da 2-3 o un lotto non sano. **Le misure**: col cammino
  del kernel (`lab/scripts/forte-scala.ts -- --cammina 20,10,5`) a 10 il corpo raggiunge a piedi quattro piani del forte (il suolo, il
  camminatoio a 23 voxel, i piani del mastio a 35 e 59), a 5 solo il suolo; nel browser (`misura-frame.mjs <porta> --blocco <xml> --vpt 10`,
  `lab/banco/riferimento/misure/`) il 3 × 3 si pianifica in 1,9 s, il forte arriva in 11,5 s, 184 fps accanto (il 2 × 2 a 20: 1,4 s, 12,2 s,
  192 fps), i buffer a 200 MB in tutti e due; a piedi il viandante entra dalla porta del mastio e sale la rampa al secondo piano
  (`docs/img/forte-gioco-10-*.jpg`). Le mura di 1,5 viandanti sono il disegno dell'autore: le alza il programma, non il kernel.
- **Le strutture a 16 voxel per casella** (ADR-0209, T405, contratto 0.9, kernel 0.9.0, D61 B2): una struttura che cresce a regole è a
  `STRUCTURE_VPT` (16) voxel per casella con i voxel che aveva a 20 (`structureVoxels`: 100 × 100 × 80 alla Grande, 150 × 150 × 120
  all'Enorme, 500 × 500 × 160 alla Gargantuesca, multipli dei piani a 1/5 e 1/10), così è un quarto più grande accanto al viandante: 6,25,
  9,375 e 31,25 caselle di lato (`tilesOf`), una porta di 30 voxel 1,875 caselle (1,25 viandanti), un piano di 32 da pavimento a pavimento
  1,33 viandanti; il corpo vi sale gradini di 3 voxel (`stepOf(16)`), è largo 7 e ha la testa a 11. **La scelta** (14, 15 e 16 provati
  sulle strutture del banco, `lab/scripts/strutture-scala.ts -- --densita 20,16,15,14`, `lab/banco/riferimento/forte-scala.md` (§ «14, 15 o 16», T405)): a
  tutte e tre il corpo sale ogni piano; 16 tiene la gargantuesca su un blocco di 2 × 2 (lotto di 32, a 15 e 14 vorrebbe 3 × 3) e la Grande
  in un lotto di 7, ed è la densità della locanda Enorme del seme. **`PARTS`** sono i voxel di prima letti a 16 (`partVoxels(16)` = 11 × 30,
  30, 28, 30 × 20): lo Scultore scrive le stesse misure, che ora sono più grandi del viandante, e il prompt lo dice («a tile is always 16
  voxels and a person 24 tall», `bodyLine`). **Le voci**: una della classe `structure` da Grande in su che non dice `vpt` è a 16
  (`vptOf`); `modelSize` non lo scrive, una carta portata lo tiene se c'è (`sized` in `bring.ts`); una che lo dice resta com'era
  (`entryBox`: la scala di D&D alla sua densità); la cantina resta di 20 voxel per casella dichiarata (`cellarVoxels`: 1,25 caselle a 16). **Il lotto** prende a ogni taglia le caselle della voce che la struttura indosserà
  (`lotTiles` → `Forms.entryTiles`): una voce di prima sta dove stava, una nuova vuole un lotto di 7 alla Grande e di 10 all'Enorme, e su uno
  più piccolo scende (`claimSizes`); il prompt del Cartografo chiede edifici di 7 × 7 per una Grande. I timbri del kernel e i programmi
  degli ambienti del seme sono tagliati per le strutture a 16 dal T407 (ADR-0211, § «Geografia»): ogni lotto tiene la sua struttura;
  i piani di prima tengono i timbri di prima. **Gli universi di prima** (la migrazione 0.8 → 0.9, `migrate0_9`): ogni
  voce della classe `structure` da Grande in su senza `vpt` prende `vpt: 20` e tiene scatola e caselle; una gargantuesca senza `vpt` (T370,
  500 voxel a 20) dice anche la scatola nel suo programma (`size`, con la cantina); `models/index.json` smette di seguire il seme
  (riceve solo le voci nuove, `mergeEntries`); ciò che lo Scultore scolpisce dopo è a 16. **Il laboratorio 3D** mostra il banco delle
  taglie e i programmi degli Scultori a 16 (`lab/3d/catalog.ts`) e il comando «voxel per casella» ha il 16.
- **Il riferimento dell'ottima** (ADR-0210, T371, D53): il forte disegnato a mano dall'autore (`lab/mjx/models/handmade/forte-handmade-mj.xml` nella `v2`, la copia portata da T533 alla semantica di mxgmn; `forte-handmade.xml` nella `v1` di storia, 500 × 500 ×
  150 voxel, 50 × 50 caselle a 10 voxel per casella, D61) è il metro della qualità migliore: nessun modello di oggi deve raggiungerlo, è il
  riferimento. Nel banco è **versionato** (`lab/banco/riferimento/ottima/forte-v2.json`: i tratti di tre semi, l'impronta SHA-256 del file, il
  commit; `forte-v2.png` i quattro lati a cartone, `forte-v2-viste.txt` le viste in testo che lo Scultore vedrebbe; `forte-v1.*` e `forte-v1-lab3d.png` restano come storia): una versione nuova del forte si misura con `banco-ottima.ts -- --riferimento --versione v2` e sostituisce i numeri, la
  scala resta (`REFERENCE_VERSION = 'v2'` e `REFERENCE_FILE` in `lab/banco/riferimento/ottima.ts`; `lab/tests/ottima.test.ts` controlla che le misure salvate siano della
  copia ferma su disco `forte-<version>.xml`). **La scala** (`fortTraits`, `SCALE`, `scoreOf`): quattordici tratti letti dai soli voxel, mai dalle lettere della palette
  (così un forte di Gemini, di Claude o a mano si misura allo stesso modo): il cortile e i suoi angoli rientranti (un'unione di rettangoli),
  gli angoli del contorno, le torri sugli angoli convessi, le masse più alte delle mura, l'altezza delle mura e della cima in viandanti, la
  sagoma, i piani raggiunti a piedi dal portone (girato verso il fronte, su qualunque lato stia), i piani in quota, i piani con stanze, le
  merlature come denti del perimetro, le aperture, il mastio lontano dal portone; ogni tratto vale la quota del riferimento che raggiunge (al
  più 1), il voto su 10 è la media; dal T837 (ADR-0452) il castello di un mondo di complessi è una massa disegnata dal forte, sul lotto di un blocco (8,2) o di un luogo (6,6),
  e non più il timbro a caselle dell'ambiente (→ [`strutture-modulari.md`](strutture-modulari.md), `lab/banco/castello/`); ogni forte degli Scultori (T355, T391, T392, T402) e del banco è nella tabella del README, le taglie degli Scultori alla densità
  della loro voce (`structureVoxels`, `vptOf`: 16 dal T405). **Nel prompt
  delle strutture** il forte è un metro, non un esempio (ADR-0183: un programma nel prompt si copia): la sezione «The measure of done well»
  lo descrive in dieci righe, in voxel (500 × 500, la scatola della gargantuesca, non le sue 50 caselle a 10), entro la misura che il prompt aveva prima (16 023 caratteri dopo il
  T405, `tests/sculptor-structures.test.ts`), coi doppioni
  di ciò che la richiesta già dice tolti. Il forte misura la **ricchezza** (più volumi, piani, vie dentro), **mai la forma** (T434): merli e
  feritoie solo su una fortificazione. Chi lo è lo dice la richiesta (`SculptRequest.fortified`; la rigenerazione la mette quando il concetto
  che il mondo indossa lo dice) o il nome (`isFortified` in `src/mj/classes.ts`: forte, castello, rocca, mastio, bastione, cittadella, mura,
  torre di guardia, `fortificat…`, in italiano e in inglese; una torre da sola no, né una caserma che non si dice fortificata); solo a lei la
  richiesta elenca `part-battlements` e `part-slits` (`FORT_PARTS`, `partResources(files, 'architect', fortified)`) e dice che le appartengono, a ogni altra
  dice che non ne ha e che le sue cime piatte finiscono in un cornicione, un parapetto pieno, una ringhiera, un lucernario o una cupola
  (`UNFORTIFIED_LINE`). Trovato da T153: con l'elenco intero e il forte come forma, cattedrali, bistrot, laboratori e stazioni avevano i merli.
- **La casa comune di un lotto piccolo si entra** (ADR-0369, T685, kernel 0.13.51): la casa di un lotto sotto 5 caselle (classe `building`) è
  un'abitazione in cui si entra. **Lo Scultore** la vuole così (`enteredErrors` in `agents/sculptor.ts`, dopo `smallDwellingErrors`, per ogni
  abitazione della classe `building`): dalla porta (anche tolta dall'azione `open`, come `walkIn`) almeno `SMALL_STOREY` (2) caselle² di
  pavimento coperto del modello, pieno dal fondo della scatola (`enteredFloor` in `forms.ts`: il pavimento su cui il renderer taglia e
  `interiorPoints` posa; un ponte sollevato di un voxel si cammina ma non è dentro). **Rivisto da TM3** (ADR-0378, T719): con la Media dal metro
  la classe `building` è solo paesaggio costruito senza porta né arredo (`furnishedClass` vale solo per `structure`, `growsByRules || fromMetre`;
  `Forms.roleOf` arreda la casa comune Media `fromMetre`, mai `building`; `enteredErrors` resta in `mediumErrors` per le `structure` Medie).
  **Le cose del piano**: i mobili dell'interno non sono gradini di una
  scala per ciò che si posa dentro (`interiorPoints` li salta nei `treads`); ciò che va dentro una struttura senza pavimento dentro va in
  un'altra del luogo, anche se non ferma un corpo; in un luogo senza lotti ciò che il piano mette dentro (o sotto) e ferma un corpo, nessuno,
  non si posa (`homeless`: resta nel piano). Le capsule a botte di `astra` (il ponte a un voxel da terra, il portello chiuso, 2,5 caselle su un
  lotto di 4) le sistema `lab/scripts/capsule-astra.ts` (ponte a terra, portello aperto che «Chiudi il portello» chiude, `vpt` 14: 3,6
  caselle, ruolo `dwelling`); il programma prima e dopo e la cuccetta in `lab/banco/capsule/`, la prova `tests/capsula-abitabile.test.ts`.
- **Le sale scavate** (ADR-0440): un ambiente che timbra un `dungeon` non dà lotti (`ChunkPlan.carved`, `dugOut` in `layout.ts`): una casa posata sopra restava chiusa
  dalla roccia fra le sale. Un piano di prima non ha il segno e tiene le sue case. Dai timbri a programma (ADR-0446) lo dice la forma (`StampDef.dug`: il sotterraneo e la tana), il
  layout esclude le sue sale e basta, così le case di un ambiente che ha anche uno scavo restano lotti, e ciò che il piano mette dentro sta nelle sale (`LayoutResult.halls`).
- <a id="la-media-dal-metro"></a>**La Media dal metro** (ADR-0377, T718, contratto 0.14, kernel 0.14.0; passo TM2 dello studio
  [`taglia-minima-abitabile.md`](../design/taglia-minima-abitabile.md), assorbe T676a): una struttura Media è il monolocale di 4 × 4 × 4 caselle a
  16 voxel per casella (→ [`taglie.md`](taglie.md)). **I lotti dei piani dal metro**: ogni piano che il kernel fa ha il segno `metric: true`
  (`ChunkPlan.metric`, in `finishPlan` e nei piani del kernel); ogni suo lotto è di una struttura (`lotClass` in `stamps.ts`), quelli sotto
  `LARGE_LOT` (7) reggono la Media (`lotSize`) anche sui lotti di 5 e 6, dove la casa comune Grande sbordava (ADR-0371), e sui lotti di 3 la
  Media sporge al più mezza casella per lato nell'anello libero (`MEDIUM_OVERHANG`, `lotHolds`); un lotto più stretto di 3 (un coperto di 2 × 2
  in un cantiere di un ambiente di prima) non regge la Media (`holdsMedium`) e resta come nei piani di prima. `claimSizes` non scende sotto la
  Media (una struttura chiesta Piccola o Minuscola è Media, una che non dice la taglia è adattata come la Grande che sarebbe) e la alza alla
  Grande sul lotto che la regge (ADR-0289); il compositore (`structuresHeld`) offre
  le voci dalla Media in su; l'impronta visibile (`structureBoxes`) è quella della Media; la cantina resta a chi cresce a regole (`cellarLots`). I
  timbri di un piano dal metro disegnano le capanne (`huts`) e la stalla del recinto (`pen`) di 4 × 4 (`StampCut.metric`, `LayoutOptions.metric`).
  **La casa comune dei lotti sotto 7** è la Media, con un id suo (`commonHouseModel(casa, MEDIUM_HOUSE)` = `casa-comune-medium-<hash>`,
  `Kernel.commonHouseOf`): il `ModelDirector` la chiede Media e abitazione, si arreda dal suo ruolo (`furnishedClass`, `Forms.roleOf`:
  `dwelling`), lo Scenografo non la chiede (resta a chi cresce a regole); offline i modelli locali rispondono con la casa di 4 × 4
  (`MOCK_SMALL_HOUSE_PROGRAM`: un corpo di 58 × 54 voxel, un piano di 30, più di 10 caselle² dalla porta; la casetta `building` di prima è
  `MOCK_COTTAGE_PROGRAM`). Anche la casa comune che le famiglie costruiscono su terra libera (l'impresa `regola:casa`, 4 × 4) è la Media
  (`PlannedHouse.size`, `housePhases(classe, taglia)`). **Il fantasma** di una Media è la sua scatola, 4 × 4 × 4 (`ghost-16-16-16`), su un
  lotto di 3 come su uno di 6; ciò che non aspetta niente veste il generico del lotto di prima (la Casetta sotto 5, la Casa a graticcio da 5),
  rifatti al metro da TM4 (ADR-0382, T720: la Casetta è il monolocale della Media, 64 voxel a 16; tutte e due si entrano). **I luoghi di prima** (un piano senza il segno) tengono le classi dei loro lotti (`building` sotto 5) e le case che
  vestivano finché la libreria non ha la casa comune Media; una casa che manca si chiede Media, mai una miniatura nuova; quando la Media c'è la
  vestono anche loro sotto 7. **Lo Scultore** misura ogni struttura sotto la Grande (`mediumErrors` in `agents/sculptor.ts`): un piano solo
  raggiunto dalla porta col suo tetto (un soppalco è il secondo piano di una casa in miniatura: `piani: 2`), la porta di `open` e la luce del
  piano (`partErrors`), la soglia abitabile (`habitableErrors`), le stanze raggiunte, il pavimento del modello pieno dal fondo (`enteredErrors`);
  la richiesta (`mediumLine`) e la sezione del Capomastro (`universe/prompts/agents/sculptor/mason.md`) lo dicono. La prova
  `tests/media-dal-metro.test.ts`.
- **Le vie senza Scultore sotto `HABITABLE`** (ADR-0378, T719, kernel 0.14.1; passo TM3): ogni nuovo modello `structure` (non parte) passa
  `habitableErrors` al seme 1 in `Validator.validateFile` (`Kernel.addModel`, `saveFile`, `publish`) e nelle carte (`handmadeProgramErrors`,
  `admitCard`); `Kernel.addModel` e `ensureStructureFloors` scrivono `ModelInfo.floor` (puro, mai fidato dal chiamante), letto da
  `habitableStructure` in `structuresHeld`, `ModelDirector.reuseOptions`, `wearable` e `reused` così che i luoghi nuovi non tirino voci sotto
  soglia mentre i luoghi già salvati tengono ciò che indossavano. `building` non chiede porta né `dwelling` (`BUILDING_LINE`, `ModelDirector`,
  `regenerate.ts`) e non si arreda (`furnishedClass` solo `structure`). La prova `tests/taglia-minima-validatore.test.ts`.
- **Gli interni, la parte del kernel** (ADR-0212, T409; il progetto in `docs/design/scenografo.md`): un edificio che cresce a regole cambia
  a ogni seme, e il suo interno lo scrive lo Scenografo sull'edificio fatto (i suoi task sono il § 10.2-10.3). Il kernel dà il pavimento,
  in `src/kernel/interior.ts`: il piano (`interiorPlan`) sullo strato dei piedi di ogni piano raggiunto (`walkIn`, `storeysOf`), il
  pavimento libero solo sotto un tetto, il protetto (porta e strada dritta, ogni altra porta con la casella davanti da entrambi i lati, T681,
  ADR-0359: `keepDoors`, dove i centri passano un varco largo al più `DOOR_SPAN` 1,25 caselle per un tratto corto, aperto ai due capi, piedi e teste delle scale, anche quelle piene sotto le pedate dai
  centri accanto alla prima, T419, ciò che non è di una stanza, le stanze
  sotto 0,6 caselle², i piani sotto `SMALL_STOREY` 2 caselle²), il posto degli animali (le aree che li nominano, `ANIMAL_AREAS`); il palco
  (`stageGrid`: `W` l'edificio, `F` libero, `C` cantina, `P` protetto, `A` animali), l'unica cosa che un programma di secondo stadio
  legge; la guardia (`InteriorGuard`) che tiene un pezzo solo se non scrive sull'edificio né sugli animali, lascia la cantina che regge
  come il terreno del kernel la misura (`groundOfForm` tiene il buco; prima di T419 ogni colonna sotto il suolo doveva arrivare al
  soffitto, ADR-0215), lascia la stanza dello Scultore (`partErrors`) e non toglie a nessun posto raggiunto prima la via dalla porta: il cammino del
  kernel senza i salti, coi passi vicino al pezzo riprovati sul terreno rifatto (`groundOfForm`, `rampBlocks`); `furnishFromStage` porta
  nell'edificio ciò che il programma ha scritto, pezzo per pezzo. Un edificio arredato sta nella cache delle forme con la chiave
  dell'interno (`interiorKey`, `furnishedResult`: la via, il testo, il seme dell'arredo, poi la `formKey` dell'edificio).
- **Lo Scenografo, la via dei dati** (ADR-0214, T410; § 10.2 di `docs/design/scenografo.md`): l'agente `scenographer` (lo Scenografo,
  nella casa dell'Artista, `prompts/agents/scenographer.md`) sceglie **una volta per tipo di edificio** quali mobili della libreria vanno in
  quale stanza e quanti: il compito `interior.design` (`src/kernel/agents/scenographer.ts`, `designInterior`) riceve ciò che il kernel misura
  dell'edificio nudo ai semi 1 e 2 (`describeBuilding`: piani, porta, parti abitabili, stanze col tipo `hall`/`room`/`small`, l'area sotto, il
  soffitto, il riquadro; le aree del suolo; gli animali), mai il programma, e nelle istruzioni il catalogo (la classe `furniture` indossata ora,
  mai la corona, `Forms.furniture`, con la misura in caselle a cui il kernel la posa); risponde con regole `{ storey?, area?, room?,
  furniture[], count }` (lo schema elenca gli id), che tornano una volta col motivo se nessuna è usabile. Le regole stanno sulla voce
  dell'edificio in `models/index.json` (`interior: { rules, author }`, `Kernel.setInterior`, un commit del Concilio senza carta: l'interno è
  della carta dell'edificio), lette senza fidarsi (`readInterior`). **La posa** è del kernel, `src/kernel/furnish.ts`: le stanze dei piani
  sopra il suolo (`interiorRooms`), la prima regola che corrisponde, un pezzo alla volta a caso fra i suoi id, girato, sul pavimento libero
  contro un muro, mai sugli animali né oltre metà dei centri della stanza, prima un filtro (i centri del piano restano in tanti pezzi quanti
  prima) e poi **la guardia** (al più 4 rifiuti per pezzo; 0,75-1,2 s per edificio); in una stanza con una funzione (un complesso, T682,
  ADR-0362) il numero cresce con la stanza (`USE_ROUND`), prima un pezzo di ogni id della regola, e i giri in più vengono dopo il primo di ogni stanza; di ogni suo vano resta un quarto dei posti dove si sta (`BAY_KEEP`, ADR-0391: i mobili non chiudono il vano in fondo a una stanza di più vani); i mobili (`pieceOf`) col primo seme, ritagliati e
  ricampionati alla densità dell'edificio, tenuti dal processo (`furniturePiece`); i loro colori una lettera per aspetto, mai oltre 255; un
  pezzo non va oltre l'edificio sopra di lui. Alla fine **i piani del cammino del kernel** (`storeysOf(walkIn)`, i salti compresi, che la
  guardia non cammina): se l'arredo ne toglie uno, il primo pezzo con cui si perde se ne va, trovato dimezzando, al più 12 cammini
  (`FURNISH_CAPS.walks`, T419). **La cantina** (ADR-0215, T419) è una stanza di tipo `cellar` (il piano -1, dopo le altre) che arreda solo
  una regola che la nomina; lì i posti provati hanno la schiena del pezzo a contatto del muro, il pezzo è portato al soffitto (`toHeight`:
  tagliato se più alto, stirato se gli manca un gradino) e reso tale che la cantina lo regga (`cellarSafe`: ogni cima che il terreno del
  kernel conterebbe come un pavimento nessuno raggiunge si riempie fino a ciò che ha sopra, e il pavimento chiuso dentro il pezzo; oltre
  `CELLAR_GROWTH` il pezzo lì non va), non va sotto un soffitto che l'edificio percorso non ha (la soglia di una porta, una botola: la guardia lo misura con le porte aperte, T429), non entra in un altro, e la guardia lo tiene solo se la cantina regge ancora (`cellar`). Dal T683 (ADR-0368) la cantina è sotto tutta la casa (`widenCellar`), il numero cresce con lei (`CELLAR_ROUND`: 4 caselle² per giro, al più tre, un pezzo di ogni id prima; la guardia su una griglia di 256 lettere segna i mobili con un colore della griglia, prima li perdeva) e una cantina che nessuna regola nomina prende dopo le regole **la regola della cantina del kernel** (`cellarSeedRule`, autore `kernel`; una struttura con la cantina e senza interno ha questa sola, e lo Scenografo resta da chiedere). I mobili della
  cantina del seme sono `cellar-shelf` e `cellar-rack` (Grande, dello Scultore, `lab/scripts/mobili-cantina.ts`); il banco è
  `lab/scripts/scenografo-cantina.ts`. **Un edificio con l'interno è una forma**: `Forms.request` gli dà `interior` (regole, programmi dei mobili, seme, cantina),
  `runForm` lo arreda (il worker, `InlineRunner`, `TurnRunner`), la chiave è quella dell'interno; `Forms.get` è l'arredato, `Forms.bare` il
  nudo, `Forms.ready` il nudo finché l'arredato non è pronto, un arredato che fallisce è il nudo. **Il direttore** (`InteriorDirector`,
  `kernel.furnishing`) chiede ogni pochi secondi, un tipo alla volta, l'interno dei modelli propri delle strutture caricate che crescono a
  regole e non ne hanno (mai il generico della classe; un edificio senza stanze da arredare non si chiede), entro la manopola `interiors` e 16
  per sessione; non da sé coi modelli locali (offline lo si chiama a mano: la console, `tests/scenografo.test.ts`), e un interno dei modelli
  locali (`author: offline`) si richiede quando non lo sono. Compito comune, lento quanto basta per la coda degli abbonamenti, con il passo
  `interno:<modello>` della generazione differita. Le case del borgo del seme portano la casa generica `structure` (1,7 caselle² a terra):
  restano nude.
- **I mobili degli interni si usano** (ADR-0272, T514): i mobili posati restano voxel dell'edificio (una mesh, i suoi pavimenti), e accanto a
  ognuno il kernel fa una cosa del mondo che **non si disegna** (il componente `fitted`, `src/kernel/fitted.ts`): del modulo che indossa il
  modello del mobile (`pieceModule`: un'entità non qualcuno, non un veicolo, non unica; prima quella ferma che fa qualcosa, poi per id), con
  le sue azioni, il suo contenitore e `takeable`, o, se nessun modulo lo indossa, una cosa col menu di ogni cosa (Esamina, Altro…, Posa),
  con un contenitore del kernel (`PIECE_STORE` posti, il bottino comune) se il nome dice che contiene (`storeNamed`: cassa, credenza,
  baule, armadio, archivio, barile…; negli universi del Concilio i moduli del seme non ci sono e i loro modelli sì); senza glifo, col corpo che non ferma nessuno, sul pavimento del suo piano (`fitted.z`, che `settleHeights` non
  tocca), la forma il modello del mobile al seme dell'edificio (`PIECE_SEED`), del luogo dell'edificio. La sua origine è
  `<origine dell'edificio>~<chiave>` (`pieceOrigin`; la chiave, `pieceKeys`, l'id e l'angolo più basso della sua scatola): il contenitore si
  salva per origine come per le cose del luogo, e `unloadChunk` ricorda i contenitori aperti delle cose che se ne vanno col luogo. **La
  sincronia** (`syncFitted`, a ogni tick dopo i luoghi e prima dei solidi) guarda un edificio solo quando cambia il suo aspetto, i mobili tolti
  o lo stadio, o una forma è pronta; tiene le cose che ci sono, fa quelle che mancano, toglie quelle di un interno che non c'è più; un edificio
  in costruzione non ne ha, un mirror non ne fa. **Trovarli**: `E`, il tasto destro e il cursore li trovano per la scatola, girata come
  l'edificio, sul piano del viandante (`pieceAt`, prima di `builtAt`); il cursore dice il modulo (nome, descrizione, «E per aprire»), di un
  mobile senza modulo il nome della libreria e «Arredo — …» (`furnitureAt`, T431). **Prenderli** (ADR-0168): l'origine in `consumed` e la
  chiave in `FormComp.out` dell'edificio (`takeOut`, anche per la rottura e per ciò che Lua distrugge consumandolo); l'istanza ha la griglia
  arredata senza i voxel dei mobili tolti (`withoutPieces` in `instanceGrid`, i voxel di ogni mobile in `FormResult.furniture[].cells`,
  `FURNISHING` 3), per il disegno (`changedBody`), il cammino (`groundOf`) e le azioni del modello, come una porta aperta: il programma
  dell'edificio non gira di nuovo. Preso è `thing:<modulo>` col seme che aveva nell'edificio, posato altrove resta così (`carriedSeed`,
  `MovedRecord.seed` solo se non è quello dell'origine). **I ripiani** (ADR-0150): il supporto di un mobile dell'interno sono i pavimenti
  dell'edificio sopra la sua scatola (`pieceSupport`, `pieceLevels`), fra il fondo e la cima (`Support.top`); `supportOf` ritrova il mobile
  sotto ciò che vi giace per altezza; un mobile con qualcosa sopra o qualcuno in piedi sopra non si prende. **In molti** la cosa va ai client
  come le altre (`fitted` in `ENTITY_PARTS`, `shownFitted`: mai l'origine dell'edificio né la chiave; il mirror la legge con `readFitted`), e
  l'edificio con le chiavi dei mobili tolti (`FormView.out`, `outList`). Lua non scrive `fitted`, né con `ecs.set` né con `ecs.spawn`; le
  azioni del modello sulla cosa di un mobile non ci sono e «Altro…» non le insegna. Test in `tests/mobili-interni.test.ts`.
- **La casa che usa la Grande** (ADR-0213, T413): un'abitazione che cresce a regole dà alla casa il pavimento della sua taglia, non un
  corpo di 35-45 voxel in un giardino. Chi lo è lo dice la richiesta (`SculptRequest.dwelling`: le case comuni del mondo) o il concetto
  (`isDwelling` in `src/mj/classes.ts`, le parole di una casa e nessuna di un forte, una torre, un tempio, in italiano e in inglese). Il
  kernel misura il pavimento coperto di ogni piano in stanze (`storeyFloors` in `interior.ts`, sul cammino di `habitablePartsOf`: i centri
  del corpo con qualcosa sopra, tagliati a `NARROW` da `roomsOf`, la misura `stanzeDi` del banco dello Scenografo); i controlli dello
  Scultore (`checkProgram(…, { dwelling })`, `dwellingErrors` in `src/mj/check.ts`) vogliono `DWELLING`: 10 caselle² al piano terra e a un
  altro piano, il piano terra in 2 stanze di 1,5 caselle² o più. La richiesta lo dice (`DWELLING_LINE`), il prompt delle strutture dà il corpo
  di un'abitazione (6 celle dietro il centro, 6 davanti, 7 per lato), il muro interno e la sua porta; la villetta offline è un'abitazione
  che passa, anche con la cantina (T420: i controlli vogliono insieme la casa e la cantina di T417, `CheckOptions`; `storeyFloors` non
  conta la cantina come piano, come `reachableStoreys`).
- **Lotti e strutture, scale, piani**, con le strutture grandi che crescono a regole: il prompt dello Scultore senza scheletro (ADR-0183: la composizione dal concetto sul piano a 1/5 che torna alla scatola, le parti del seme incluse ed elencate nella richiesta da `partResources` (per specialità dal T471: la voce `specialty` dell'indice, `partSpecialties`, senza l'Architetto; le parti dei mestieri `part-wheel`, `part-window`, `part-leaf`, ADR-0241; le parti del mondo che lo Scultore estrae dai modelli buoni, prese con la stessa griglia su ogni seme, offerte con `worldPartResources`, ADR-0243), quelle del forte (`part-battlements`, `part-slits`) solo a una fortificazione e a ogni altra «niente merli né feritoie», il forte del prompt metro della ricchezza e mai della forma (`isFortified`, `fortifiedOf`, T434), due blocchi, la composizione e il programma intero, con il ritorno in testo di `src/mj/views.ts`, `planBlock` e `textViews`, e il significato di ogni difetto, `withMeaning`; offline `MOCK_STRUCTURE_PROGRAM`), un programma senza scatola per più taglie (una voce per taglia, `struttura-<concetto>-<taglia>`) e più semi (`ModelInfo.seeds`, ADR-0160), e almeno due piani raggiungibili a piedi nei controlli (`reachableStoreys`, ADR-0162); ciò che entra, non l'edificio rimpicciolito: alla stessa densità a ogni taglia fino a `STRUCTURE_SIDE` (`densityFor`; le voci di prima tengono la scatola, `entryBox`), le parti abitabili con misure minime in caselle (`PARTS`, misurate da `habitableParts`, una sotto misura è un errore, `partErrors`) e la taglia più grande che contiene di più (`compositionOf`, `varietyError`; ADR-0179, banco `lab/banco/taglie/`); una struttura che cresce a regole è un insieme di parti a terra: ciò che poggia sul fondo è un corpo solo, staccato è ciò che galleggia (`groundJoins` di `analyse`, ADR-0206)
- **Blocchi di più luoghi e strutture a 16 voxel per casella**: **il lotto di più luoghi** (ADR-0206, `src/kernel/block.ts`): una gargantuesca nuova prende un blocco di 2 × 2 luoghi ancora abbozzati, col lotto di 25 × 25 caselle nel mezzo, piano a un livello solo (`blockLevel`), le sue caselle riservate nel layout dei quattro, i varchi interni nell'anello e il bordo del lotto camminato (regola 10); il luogo che l'ha chiesta tiene la struttura, gli altri tre hanno il piano del kernel senza chiamate, i quattro si caricano insieme; `block` nei piani, `blocks` nello stato; senza un blocco libero scende alla taglia che i suoi lotti ricevono; **il blocco grande quanto la sua struttura** (ADR-0208): le caselle di una gargantuesca sono quelle della voce che indossa alla sua densità (`Forms.entryTiles`), il lotto quanto lei e mai sotto 25, il lato da 2 a 3 luoghi con l'anello di almeno due caselle (`blockShapeFor`; oltre scende), il forte dell'autore a 10 voxel per casella (la sua voce `vpt: 10`, non nel seme) è 50 × 50 su 3 × 3 luoghi, i varchi fra luoghi sul bordo del lotto accanto all'angolo, il luogo di mezzo tutto lotto e mai quello che chiede, `side` e `lot` nel segno e nello stato solo fuori dal 2 × 2 col lotto di 25; **le strutture a 16 voxel per casella** (ADR-0209, contratto 0.9): la classe `structure` da Grande in su è a `STRUCTURE_VPT` 16 con gli stessi voxel di prima (100, 150, 500: `structureVoxels`), un quarto più grande in caselle (6,25, 9,375, 31,25: `tilesOf`), porte e piani di 1,25 viandanti (`PARTS`, i voxel di prima letti a 16); una voce che non dice `vpt` è a 16 (`vptOf`) e lo Scultore non la scrive, una che la dice resta com'era; il lotto dalle caselle della voce a ogni taglia (`lotTiles`: una Grande vuole 7, la gargantuesca un 2 × 2 col lotto di 32); la migrazione 0.8 → 0.9 dà `vpt: 20` alle voci di prima
- **Interni dello Scenografo, mobili usati (`fitted`) e cantine arredate**: **la guardia degli interni** (ADR-0212, T409): lo Scenografo scrive l'interno sull'edificio fatto, il kernel dà il palco a classi solo sul pavimento coperto (il piano piccolo sotto 2 caselle² resta vuoto) e tiene un mobile solo se non tocca l'edificio né il posto degli animali, lascia la stanza dello Scultore e non chiude il cammino dalla porta; la cache con la chiave dell'interno (`src/kernel/interior.ts`, `interiorKey`); **lo Scenografo, la via dei dati** (ADR-0214, T410): una volta per tipo di edificio le regole sui mobili della libreria (`models/index.json → interior`, `interior.design`), posate dal kernel a ogni seme con la guardia (`src/kernel/furnish.ts`); l'edificio con l'interno è una forma con la chiave dell'interno (`FormRequest.interior`, `runForm`, `Forms.bare` il nudo, `Forms.ready` il nudo finché l'arredato non c'è); il direttore `InteriorDirector` con la manopola `interiors`, non da sé coi modelli locali; il generico `structure` delle case del borgo non si arreda; **gli interni per ruolo** (ADR-0347, T663): un tipo senza scelta sua prende quella del suo ruolo (`world/interiors.json`, scritta alla Genesi), fissata sulla voce alla prima vestizione (→ `concilio.md`); **i mobili degli interni si usano** (ADR-0272, T514): accanto a ogni mobile posato una cosa del mondo che non si disegna e non ferma nessuno (il componente `fitted`, `src/kernel/fitted.ts`), del modulo che indossa il suo modello (`pieceModule`: azioni, contenitore, `takeable`) o col menu di ogni cosa (e un contenitore del kernel se il nome dice che contiene, `storeNamed`: negli universi del Concilio i moduli del seme non ci sono), sul pavimento del suo piano, trovata per la sua scatola (`pieceAt`), l'origine `<edificio>~<chiave>` per il salvataggio; preso o rotto lascia l'edificio (`FormComp.out`, la griglia d'istanza senza i suoi voxel, `withoutPieces`) col seme che aveva; i ripiani dai pavimenti dell'edificio (`pieceSupport`); ai client senza chi è (`shownFitted`, `FormView.out`); solo il kernel lo scrive; **la cantina arredata** (ADR-0215, T419): una stanza `cellar` che arreda solo una regola che la nomina, i mobili con la schiena al muro portati al soffitto (`toHeight`) e resi tali che la cantina li regga (`cellarSafe`), la guardia che vuole la cantina che regge come `groundOfForm` la misura, i piani del cammino del kernel (anche saltando) che restano; nel seme lo scaffale e la rastrelliera della cantina dello Scultore (`cellar-shelf`, `cellar-rack`)
- **Casa da Grande e riferimento dell'ottima**: **la casa che usa la Grande** (ADR-0213, T413): un'abitazione (detta dalla richiesta, le case comuni, o dalle parole del concetto, `isDwelling`; non un forte, una torre, un tempio) vuole almeno 10 caselle² di pavimento coperto al piano terra e a un altro piano e due stanze a terra (`DWELLING`), misurate dal kernel come il banco dello Scenografo (`storeyFloors`, `dwellingErrors`) e chieste nella richiesta e nel prompt, la villetta offline una di queste; **il riferimento dell'ottima** (ADR-0210, T371, D53): il forte disegnato a mano dall'autore è il metro della qualità migliore, versionato in `lab/banco/riferimento/ottima/` (v2 su `forte-handmade-mj.xml`, v1 come storia: i tratti di tre semi, l'impronta del file, foto e viste in testo), descritto nel prompt delle strutture entro la misura di prima e mai copiato, con la scala del banco (`lab/banco/riferimento/ottima.ts`: quattordici tratti letti dai soli voxel, il voto su 10) che dice quanto un programma gli si avvicina
