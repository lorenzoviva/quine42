# Gli impianti

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

Gli edifici grandi e speciali di un mondo (lo studio [`design/catena-delle-scale.md`](../design/catena-delle-scale.md) § 4.7, la riga C20
del § 8.2; la decisione [ADR-0402](../adr/0402-gli-impianti-centro-commerciale-e-ippodromo.md), T742; D4 A di
[`domande/T696.md`](../pipeline/domande/T696.md)): né un blocco né una rete, ma un **impianto**, un pezzo di distretto con un programma suo.
Il codice è in `src/kernel/precinct.ts` (puro) e in `src/kernel/kernel.ts` (il legame, la composizione, la posa); il seme in
`universe/modules/world.precincts/` (le voci e i programmi) e `universe/modules/world.precinct-service/` (il servizio a eventi, [ADR-0432](../adr/0432-il-servizio-degli-impianti-nel-seme.md), T781).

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
  (`innerCleared`). Il grafo non fa passare nessuna rete dentro l'impronta (`borderHeld`, ADR-0440): una linea vi gira attorno o si ferma prima. Un impianto di cui un luogo è già scritto, o il cui programma non regge, si rifiuta per la sessione
  (`precinctRefused`): i suoi luoghi si compongono come gli altri.
- **La posa** (`layoutOf`): su un luogo d'impianto non gira il programma dell'ambiente; un piazzale (`yard`, e il resto di un luogo `lot`
  col suo `tile`) è lastricato come una piazza (`LayoutOptions.seat.paved`: non l'acqua, la roccia, i muri) e anche sui confini dentro
  l'impianto (`precinct.inner`); il lotto riservato è terra. `blockCellOf` e `blockFree` non prendono un luogo d'impianto.
- **Il servizio** ([ADR-0432](../adr/0432-il-servizio-degli-impianti-nel-seme.md), T781, T806, `universe/modules/world.precinct-service/`): non sta più nel kernel (`serviceTick`, `precinctPath`, `servicePoints`, `SERVICE_TINTS` e il componente `service` sono stati tolti). È un modulo di base del seme (`kind: "data"`, `logic: "logic.lua"`, senza `origin`, ADR-0423) guidato solo da eventi (`place:loaded`, `place:left`, `day:phase`, `net:arrived`, `net:left`), con zero lavoro Lua a tick. Le primitive `world.net_at`, `world.net_near`, `world.net_route` e `world.net_ride` leggono anche le sedi interne degli impianti (`precinct.<id>.<anello>`, `placeSeatOf` in `kernel.ts`, anche in mondi senza tipi di rete). Su `place:loaded` `find_ring` ricostruisce l'anello della fascia di sabbia con quattro chiamate `world.net_route` (`S → W → N → E → S`), accetta solo anelli semplici chiusi senza caselle ripetute che coprono tutti e quattro i lati (`leg_sweep` di `+π/2` per tratta, somma `+2π` attorno al centro), smussa gli scalini delle curve in passi a 8 direzioni centrati nella fascia (`smooth_ring`) e registra un punto di controllo per ogni luogo della pista (`checks`) oltre a un indizio nel magazzino (`hint:<id>`). `compute_lanes` calcola le 4 corsie insieme come gruppo equidistante dentro l'intervallo valido della pista (con margine, ~−1,48 / −0,55 / +0,39 / +1,32; le 4 corsie si spostano o si stringono insieme, mai una sola), e `plan_runner` sfasa le partenze di `0,6` caselle lungo la pista per ciascuno dei 4 corridori (`npc.cavallo`, senza persona, tinta e passo da `world.draw`), affidandoli al kernel con `world.net_ride(id, pts, { speed, laps, lane })`. A metà corsa dopo una ricarica riprende dal punto dell'ora (`world.day()`, allineato a `day:phase`) mantenendo lo sfalsamento e il gruppo di corsie e completa i giri restanti al primo `net:arrived`; al cambio di fase riparte (e se i corridori mancano ritenta la scoperta dell'anello dall'indizio o attorno a `world.wanderers()`); su `place:left` `ring_still_loaded` accetta sia `userdata` sia `table` (`is_data`) e rimuove i corridori solo quando si scarica un luogo della pista, mai un luogo lontano. Tutto lo stato è nel componente privato `track_runner` (mai in `ENTITY_PARTS`); in `src/render/entities.ts` le zampe si muovono per `activity: run`. In multigiocatore i corridori li muove il server (`rideTick`) e gli specchi li mostrano. Che cosa corre, e dove, lo legge dal registro `world.precincts()` (T795): ogni impianto la cui voce dice `service` sul suo anello, chiunque l'abbia scritto (`runs`, `count`, `speed`, `laps`, la rete `ring` e la sua larghezza `lane`); una voce di prima che non lo dice, o dice `npc.cavallo`, è la corsa dei cavalli. Costo misurato prima/dopo: in corsa da `serviceTick` **137,9 µs/tick** a `rideTick` **87,9 µs/tick** (tick intero 2,89 → 2,19 ms); fra due corse da **82,1 µs/tick** a **0,12 µs/tick** (tick intero 2,72 → 1,91 ms).
- **Le stalle** (T831, [ADR-0448](../adr/0448-un-mondo-nasce-intero-gli-esempi-che-i-moduli-di-base-nominano.md)): chi corre è il posto `race.runner` (`world.spawn("race.runner", x, y)`): un cavallo del mondo, anche del Concilio (`standsFor`: della stessa classe, «cavallo» in un tag o come prima parola del nome, mai un `unique`; in pista senza mente), se no `npc.cavallo`, che la Genesi non toglie più. Una corsa a ogni fase, **non di notte** (`rest`); di notte e fra due corse i quattro stanno nei box (`stable` del servizio: i punti nel sistema del modello `impianto-scuderia`, trovato fra le strutture accanto all'anello), la testa sopra la mezza porta. Ne escono e vi tornano a 2 caselle al secondo per il corridoio e la porta, un passo a tick con l'evento `lua:precinct_step` che il modulo dice a sé stesso solo finché uno cammina. `tr.state`: `stall`, `out`, `ready`, `race`, `in` (`stand` dove le scuderie non ci sono). La corsa parte e finisce davanti alle scuderie. Nei box solo ciò che disegna il modello (T795): la sua voce dell'indice dice `interior: { "rules": [] }`, e né lo Scenografo né il ruolo vi mettono niente.
- **Il seme**: `world.precincts` con l'**ippodromo** di `aurora` (3 × 3: `T` la pista, `I` il prato, `G` la tribuna a sud, `S` le scuderie a
  nord, `R` i confini della pista; la sezione ciglio 1 · sabbia 4 (`s`) · ciglio 1, raggio 9; le premesse anello di 54 caselle e due lotti; il
  servizio sta in `world.precinct-service`: `npc.cavallo`, quattro, 5 caselle al secondo, due giri a fase del giorno) e il **centro commerciale** di `neapolis` (2 × 3: `M` il
  complesso della massa `galleria` sul blocco a nord, `Q` il piazzale d'asfalto `a` con tre mezzi parcheggiati; le parole «centro commerciale», «galleria
  commerciale»). I modelli del seme `impianto-tribuna` (civic), `impianto-scuderia` (farm) e `cavallo`; la massa, la tipologia, i piani e i
  tipi di unità della galleria sono in `bricks.neapolis` (→ `strutture-modulari.md`). Un universo di prima col modulo dei complessi
  riscritto riceve dal seme le masse di peso 0 che gli mancano con le tipologie che le vestono da sole (`mergePlans` in `universes.ts`).
- <a id="il-concilio-li-scrive"></a>**Il Concilio li scrive** (T795, [ADR-0454](../adr/0454-il-concilio-scrive-impianti-e-ipogei.md); `src/kernel/groundasks.ts`, `src/kernel/precinctgenesis.ts`,
  `src/kernel/agents/grounds.ts`; gli ipogei allo stesso modo, [`ipogei.md`](ipogei.md)). **Che cosa regge un'ambientazione** lo dice il seme (`precinctPremises` di `world.precincts`: per ambientazione quanti suoi ne ha un
  mondo, `own`, e i generi, ognuno con `key`, `names`, `about`, `like` la voce del seme a cui somiglia, `service`). **Chi lo chiede** (`Kernel.groundsAsked`, `groundAsks`): una promessa o una regione il cui nome dice un genere
  che nessuna voce del mondo dice, finché di quella terra resta un luogo mai visto; poi uno del mondo. Lo scrive il Cartografo, `genesis.precincts` (al più due, dopo le promesse della bibbia) o `library.precinct` (il genere
  `precincts` del direttore, dentro «Contenuti nuovi all'ora» e «Strutture nuove all'ora»; un commit, e l'impianto si lega subito): un modulo `precinct.<nome>` con una voce e il suo programma, il manifest del kernel. **La prova**
  (`judgePrecinct`): la voce, il programma su sei semi, i terreni su cui si cammina, le masse del mondo, un lotto di almeno quattro caselle dove sta un edificio, l'anello dove qualcosa corre, un'impronta fra quelle che la terra di chi chiede
  tiene (`footprintsHeld`), e la sede sulla sua terra vera; torna una volta col motivo, poi al suo posto c'è la voce del seme del genere (`origin: 'seme'`), o una mancanza. Un lotto nomina un edificio della libreria per concetto, se
  no un nome comune nuovo che lo Scultore farà.
- **La terra che lo dice lo tiene** (T795): una regione nuova col nome di un impianto nasce dove l'impronta ci sta (`regionForGround`, alla Genesi e per una regione della libreria); una mai vista si sposta di un luogo o si allarga
  (`widened`), mai sopra un'altra regione. Sulla sua terra la sede può passare su qualche stagno e qualche roccia (`SEAT_FILL`, il 15 %): li riempie e li spiana (`seatGround`, le reti `precinct.*`), mai un fiume o un lago
  dell'idrografia. Sulla terra libera resta tutta all'asciutto, e nessun impianto prende il suolo della grande opera della sua terra (`greatStands`).
- **Una promessa prende l'impianto** (T795): «Centro commerciale Le Gru» della bibbia è l'impianto, uno solo, dove la promessa lo dice. La sua regione nasce larga quanto l'impronta (`promisedGround`), quella di prima si allarga se attorno è
  libero e non visto, se no la promessa resta com'era. Nessuna struttura si chiede al suo posto (`promiseStands`), niente sta sbarrato, e chi vi è detto dentro arriva quando è scritto, all'aperto.
- **La stazione** (T739, ADR-0412): un impianto di un luogo solo senza voce né registro, il segno `precinct` con `id: 'station'` (`STATION_ID`), il lotto dietro la
  banchina di una fermata; il modello del seme `impianto-stazione` → `reti-del-mondo.md`.
- **Le stalle e la Genesi**: `tests/mondo-intero.test.ts`.
- **I test**: `tests/impianti.test.ts` (la voce e la prova, il programma dell'ippodromo, il lotto; l'ippodromo nel mondo:
  il legame sulla terra libera, i nove luoghi insieme in ogni ordine, la pista di sabbia piana e continua e un giro intero a piedi col corpo
  del kernel, il prato e i fronti dei lotti raggiunti dalla pista; il servizio nel seme: `world.net_route` sulla pista, i quattro corridori sulla sabbia per tutta la corsa e la ripartenza a `day:phase`, ricarica a metà corsa, compatibilità con `service` su disco, modulo assente o rotto senza guasti a raffica, multigiocatore con due viandanti e scarico/ritorno; il centro commerciale nella regione che lo dice), `tests/impianti-corsa.test.ts` (scarico di un luogo lontano vs luogo della pista e recupero a `day:phase`, caricamento della pista in tutti i 24 ordini 2×2 e in 50 ordini casuali 3×3 senza caselle ripetute, due giri su 8 semi e ricarica con corsie equidistanti, sfalsamento iniziale, distanza ≥ 0,5 caselle e nessun ritorno indietro, multigiocatore con due `ThinClient` di cui uno si allontana, prova sulla copia in sola lettura di `aurora`), `tests/impianti-galleria.test.ts`
  (la galleria e i suoi negozi a piedi), `tests/sicurezza/reti-lua.test.ts` (V-060 sulle opzioni di `world.net_ride`). Le prove sulle copie: `lab/banco/impianti/`.
  Quelli del Concilio: `tests/impianti-concilio.test.ts` (le premesse, le prove, un ippodromo e una cava di `neapolis`, le tre Genesi), `tests/promesse-grandi.test.ts`; il banco `lab/banco/impianti-concilio/`.
- **Che cosa non fa**: l'incarico del Referente per un impianto, l'aeroporto (aspetta il volo), la gente nei negozi e sulla tribuna, un impianto sulla terra già vista.
