# Gli impianti

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

Gli edifici grandi e speciali di un mondo (lo studio [`design/catena-delle-scale.md`](../design/catena-delle-scale.md) § 4.7, la riga C20
del § 8.2; la decisione [ADR-0402](../adr/0402-gli-impianti-centro-commerciale-e-ippodromo.md), T742; D4 A di
[`domande/T696.md`](../pipeline/domande/T696.md)): né un blocco né una rete, ma un **impianto**, un pezzo di distretto con un programma suo.
Il codice è in `src/kernel/precinct.ts` (puro) e in `src/kernel/kernel.ts` (il legame, la composizione, la posa, il servizio); il seme in
`universe/modules/world.precincts/`.

- **La voce** (`PrecinctSpec`, il campo `precincts` di un modulo dati; `precinctErrors` nel validatore, `readPrecincts` per chi legge i
  file, `provePrecinct` per la prova): `id`, `name` («l’ippodromo»), `place` (il nome della sua regione sulla carta), `concept`, `setting`
  (l'ambientazione per cui è), `names` (le parole con cui una regione dell'atlante la dice), `footprint` ([larghezza, altezza] in luoghi,
  1-4), `program` (`precincts/<id>.xml` nella cartella del modulo), `places` (lettera → parte: `complex` con `massing`, `lot` con `model`,
  `role`, `concept` e il `tile` del resto del luogo, `yard` con il suo `tile` e i mezzi parcheggiati `rides` (fino a 3, i mezzi di terra del
  mondo che vi si muovono, ognuno per peso e tutti diversi finché ce ne sono, come in un luogo abitato composto, T678), `open`), `seat` (`letters`, `section` simmetrica, `radius`
  fino a mezzo luogo), `premises` (`ring`, `length` in caselle, `lots`), `service` (`module`, `count`, `speed` in caselle al secondo, `every`
  secondi del mondo fra due corse, `laps`), `environments`, `tags`. Tetti in `PRECINCT_LIMITS`.
- **Il foglio** (`precinctSheet`, `runPrecinct`, `readErrors`): la maglia doppia del foglio del distretto (`districtsheet.ts`, ADR-0390)
  alla misura dell'impronta, `(2w + 1) × (2h + 1)` celle: `P` un luogo, `B` un confine fra due suoi luoghi, `C` un angolo dove ne toccano
  quattro, `E` il bordo, `X` fuori (l'anello del foglio). Il programma (MarkovJunior, la semantica del contratto, i tetti del foglio) lascia
  una lettera su ogni luogo e, dove passa la sede, sui confini; il kernel lo esegue col seme del mondo e del luogo dell'impianto
  (`PRECINCT_SALTS.program`) fino ai tentativi del foglio e lo legge: ogni luogo una lettera della voce, un complesso su un quadrato grande
  quanto il suolo della sua massa (`massingSide`: 1 il lotto di un luogo, 2 un blocco), i confini della sede fra due suoi luoghi, con `ring`
  un anello solo (`loopOf`). `PrecinctRead.mesh` è la maglia letta.
- **La sede interna** (`seatArms`, `seatLines`, `sectionRings`, `seatField`, `ringPath`): passa per il mezzo dei luoghi della sede e
  attraversa i confini fra loro; in un luogo dove gira, un arco del raggio della voce attorno all'angolo dentro la curva; tre o quattro
  bracci si incontrano nel mezzo, uno finisce lì. Si posa come i **corsi del campo** delle reti (`FieldPart`, `FieldStrand` di `netseat.ts`,
  col terreno della fascia `tile` dal T742): un corso ogni anello della sezione dall'esterno (`precinct.<id>.<anello>`), piano alla quota
  dell'impianto, un fronte su ogni lato attraversato alla sua metà (le stesse caselle per i due luoghi del confine). `Kernel.seatOf` la posa
  sotto le sedi dei confini del luogo (`placeSeat` con `NO_SIGN` dove il luogo non ha la firma delle reti); `seatGround` le dà i codici, le
  caselle tenute, le quote (`Chunk.pins`), i varchi. Le regole dei posti delle reti non valgono su di lei (`spotRules` di `precinct.*`: niente).
- **I lotti** (`lotOf`, `lotCells`, `facingYaw`, `FACING_TURN`): il rettangolo più grande che la sede lascia in un luogo con una parte
  `lot`, a una casella da lei e dal bordo, dalla parte di fuori a parità; il suo fronte verso la sede. Nel piano: `precinct.lot`,
  `precinct.turn` (quarti di giro: 0 il `+y` del modello, come `lotsOf` gira una struttura verso la porta sull'ultima riga), `precinct.level`;
  la struttura in `structures` col `model` per id (`PlanStructure.model`, `readStructure`), il `role` e il `concept`. `layoutOf` lo riserva
  col bordo camminato (come il lotto di un blocco), `structureLots` lo dà a `lotsOf`, che ci mette il modello se la libreria lo ha (se no
  quello del concetto: il fantasma) girato col `turn`; `Kernel.precinctLotBox` è il lotto per le quote, la rete e i client sottili
  (`Chunk.blockLot`, `ChunkView.block`). Un modello d'impianto non si chiama `struttura-…` (`reusableStructures` non lo offre al compositore).
- **Il legame** (`Kernel.bindPrecincts`, `preparePrecincts`; `regionSays`, `footprintIn`, `readBound`, `writeBound`, `inBound`): una volta a
  sessione, all'inizio del primo `develop` (non su uno specchio, un universo di sola lettura o d'un altro mondo, né dove i luoghi con un
  piano non si elencano), le voci dell'ambientazione **detta** dall'universo (`universe.json → setting`; `Kernel.precinctVoices` filtra:
  il mondo del seme, senza ambientazione detta, non ne ha) non ancora legate: in una regione dell'atlante che la dice (non del master, non
  un'isola), l'impronta attorno al centro dentro la regione, se nessuno ne ha visto un luogo (né piano né caricato) e la terra regge; se no
  sulla terra libera (`freeLand` di `promises.ts`, raggio dell'impronta) con una regione sua `precinct-<id>` (il nome `place`, l'ambiente da
  `precinctEnvironment`). La terra (`precinctLand`, `precinctDry`): ogni luogo con al più un quarto d'acqua o di roccia, niente vuoto, il
  rilievo dell'impronta entro `Kernel.PRECINCT_RISE` (12 livelli), la sede ad anello mai sull'acqua né sulla roccia del disegno. Il registro
  `world/precincts.json` (`PRECINCTS_FILE`: `{ precincts: [{ id, x, y, w, h, region }] }`) e l'atlante li scrive e li committa il kernel; il
  registro non esce ai client.
- **La composizione** (`Kernel.composePrecinct`, `composePrecinctNow`, `precinctPlans`): `develop` chiede `precinctOf` prima del blocco del
  distretto; tutti i piani dell'impianto si scrivono insieme (uno alla volta un impianto, `precinctsComposing`), ognuno col segno
  `ChunkPlan.precinct` (`PlanPrecinct`: `v`, `id`, `at`, `part`, `strands` e `fronts` come testi, `lot`, `turn`, `level`, `yard`, `inner` i
  lati dentro l'impianto; `readPlanPrecinct` lo legge senza fidarsi, `markField` ne fa i corsi), l'ambiente del luogo, il nome della regione,
  i segni dei piani nuovi (`vpt`, `swim`, `climates`, `nature`, `hydro`, `streets`, `cuts`, `metric`, gli strati). Un complesso sta sul blocco
  dei suoi luoghi (`plan.block`), il suo primo luogo con la struttura del complesso (`complexSeed`), i blocchi noti al mondo come quelli del
  distretto (`blocks`, `blockAnchors`). Le firme delle reti tengono i lati di fuori (`signPlan`) e svuotano i lati e gli angoli dentro
  (`innerCleared`). Un impianto di cui un luogo è già scritto, o il cui programma non regge, si rifiuta per la sessione
  (`precinctRefused`): i suoi luoghi si compongono come gli altri.
- **La posa** (`layoutOf`): su un luogo d'impianto non gira il programma dell'ambiente; un piazzale (`yard`, e il resto di un luogo `lot`
  col suo `tile`) è lastricato come una piazza (`LayoutOptions.seat.paved`: non l'acqua, la roccia, i muri) e anche sui confini dentro
  l'impianto (`precinct.inner`); il lotto riservato è terra. `blockCellOf` e `blockFree` non prendono un luogo d'impianto.
- **Il servizio** (`Kernel.serviceTick` nel tick dopo `rideTick`, `precinctPath`, `servicePoints`, `pathLength`, `pointAt`): finché un luogo
  posato dell'impianto è caricato, `count` entità del modulo del servizio (componente `service { precinct, k }`, del luogo che le ospita,
  senza `wander`, `goal`, `mind`; l'origine `<primo luogo>#r<k>`, la stessa qualunque luogo le ospiti) stanno sul giro della sede: una corsa
  ogni `every` secondi del mondo di `laps` giri a `speed` per un passo fra 0,85 e 1 tirato dal seme, ognuna nella sua corsia della fascia
  più interna della sezione (`width`), poi ferme alla partenza; il `yaw` lungo la corsa, `activity` `run`/`stand`, la tinta di
  `SERVICE_TINTS` dove il modello ne ha una. Nessuno le monta. Non sono individui: `npc.cavallo` non ha persona (offline i modelli locali ne
  facevano un pastore con la famiglia, online chiamate del Narratore); il componente `service` esce ai client (`ENTITY_PARTS`) e il
  renderer ne fa una figura (`src/render/entities.ts`), che muove le zampe.
- **Il seme**: `world.precincts` con l'**ippodromo** di `aurora` (3 × 3: `T` la pista, `I` il prato, `G` la tribuna a sud, `S` le scuderie a
  nord, `R` i confini della pista; la sezione ciglio 1 · sabbia 4 (`s`) · ciglio 1, raggio 9; le premesse anello di 54 caselle e due lotti; il
  servizio `npc.cavallo`, quattro, 5 caselle al secondo, due giri ogni 120 secondi) e il **centro commerciale** di `neapolis` (2 × 3: `M` il
  complesso della massa `galleria` sul blocco a nord, `Q` il piazzale d'asfalto `a` con tre mezzi parcheggiati; le parole «centro commerciale», «galleria
  commerciale»). I modelli del seme `impianto-tribuna` (civic), `impianto-scuderia` (farm) e `cavallo`; la massa, la tipologia, i piani e i
  tipi di unità della galleria sono in `bricks.neapolis` (→ `strutture-modulari.md`). Un universo di prima col modulo dei complessi
  riscritto riceve dal seme le masse di peso 0 che gli mancano con le tipologie che le vestono da sole (`mergePlans` in `universes.ts`).
- **La stazione** (T739, ADR-0412): un impianto di un luogo solo senza voce né registro, il segno `precinct` con `id: 'station'` (`STATION_ID`), il lotto dietro la
  banchina di una fermata; il modello del seme `impianto-stazione` → `reti-del-mondo.md`.
- **I test**: `tests/impianti.test.ts` (la voce e la prova, il programma dell'ippodromo, il lotto, il servizio; l'ippodromo nel mondo:
  il legame sulla terra libera, i nove luoghi insieme in ogni ordine, la pista di sabbia piana e continua e un giro intero a piedi col corpo
  del kernel, il prato e i fronti dei lotti raggiunti dalla pista; il centro commerciale nella regione che lo dice), `tests/impianti-galleria.test.ts`
  (la galleria e i suoi negozi a piedi). Le prove sulle copie: `lab/banco/impianti/`.
- **Che cosa non fa**: il Concilio che scrive un impianto quando un mondo lo chiede (il genere del direttore, l'incarico del Referente),
  l'aeroporto (aspetta il volo), la gente nei negozi e sulla tribuna, un impianto sulla terra già vista.
