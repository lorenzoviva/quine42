# Gli automi cellulari

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **La primitiva degli automi** (ADR-0254, T482, riga 9 di T459, D67 D3, kernel 0.10.30): `src/kernel/automata.ts` (`AutomataEngine`,
  `kernel.automata`). Campi parametrici e deterministici sulla finestra dei luoghi caricati (raggruppati per cluster vicini da
  `clusterChunks`, al più `MAX_WINDOWS_PER_AUTOMATON` 4 finestre e `MAX_CELLS_PER_AUTOMATON` 48 000 celle per finestra, con conservazione
  dello stato nelle sovrapposizioni allo scorrere della finestra). Cinque famiglie: `flow` (tubi virtuali a **2 celle per lato di casella**,
  `cell: 0.5` predefinito per D3, o `1`, fino a 60 Hz, percorso veloce senza muri: 1,244 ms/tick misurati su 216 × 180 celle, volume
  conservato entro 1e−6 nei bacini chiusi), `wind` (D2Q9 BGK, `cell: 1|2|3`, **una cella per casella** predefinita dal T484, fino a 10 Hz, 1,09 ms/passo a `cell: 1` spezzato nei tick fra due: 0,20 ms a tick), `diffuse` (diffusione,
  decadimento e advezione upwind separata lungo un automa `wind` o `flow`, fino a 10 Hz), `table` (2–16 stati su vicinato di Moore in
  tabelle piatte `Uint8Array` + `Float32Array`, caso da `hash32(seed, worldCellX, worldCellY, step)`), `rules` (programma MarkovJunior XML su
  uno `Stepper` con `Stepper.setCell`, `symmetry="(xy)"` obbligatoria sulla radice, soli nodi `sequence|markov|convolution|prl|all|one`,
  nessun `<import>`, `WORLD_NODE_LIMITS`, 1–4 passi per passo dell'automa). Da T483 (ADR-0328) `flow` si passa a blocchi di 16 celle che
  dormono quando sono fermi (`FLOW_BLOCK`, `FLOW_SLEEP`; righe intere quando tutto gira, il passo pieno costa quanto prima), ha i lati chiusi
  (`FlowField.shut`, `SHUT`), il livello che una cella tiene (`rest`, `seep`) e i sottopassi del passo stabile (`flowSubsteps`: `0,5 × cell /
  √(g × h)` su `FLOW_LIMITS.stableDepth` 12 caselle, uno ai predefiniti di D3, contati nel carico); il primo `flow` è l'acqua del mondo → `acqua.md`.
- **Carico statico e ritmo**: al più `MAX_AUTOMATA` (6) automi in `universe.json → nature.automata` (omesso quando vuoto: inerte sugli
  universi esistenti, `water.ts` invariato); carico statico `Σ refCells × hz × steps × NS_PER_CELL / (1e6 × 60) ≤ LOAD_BUDGET_MS` (2,0 ms/tick
  a 60 Hz, rimisurato su D3, mai un tetto a tempo). Avanzamento intero esatto su `TICK_HZ = 60`; il ritmo del mondo (`pace: hold`, ADR-0196)
  li ferma tutti (`automata.tick(this.paceHeld())`).
- **Il Fisico (`physics.automaton`)**: su richiesta del Referente (incarico `automaton`, manopola `studio` in `CENSUS`), `askAutomaton`
  (`src/kernel/agents/physicist.ts`) aggiunge, regola o rimuove un automa; `Kernel.defineAutomaton` valida senza tagliare (`validateAutomaton`),
  rimanda una volta coi motivi, scrive `universe.json → nature.automata` per mano del kernel (`writeCommanded`, lasciato passare da `keptNature`)
  in un commit del Concilio; in molti solo sul ramo del master.
- **Lua e sicurezza (V-048)**: `world.field(id, x, y)` legge una copia fresca (`{depth, surface, vx, vy}` per `flow`, `{vx, vy}` per `wind`,
  un numero per gli altri); `world.field_add(id, x, y, amount, amount_y?)` mette sorgenti/pozzi su eventi entro `FIELD_ADD_LIMITS` (tetto per
  chiamata, `maxCallsPerTick` 64 e tetto cumulativo per tick per automa), ignora `NaN`/`Infinity` e coordinate fuori finestra e rifiuta sugli
  specchi (`mirror`). `tests/automi.test.ts`, `tests/sicurezza/automi.test.ts`.
- **Il vento** (ADR-0255, T484, riga 11 di T459, D67 D3, kernel 0.10.31; `src/kernel/wind.ts`): il vento del mondo è il suo primo automa `wind`
  (`windSpecOf`, `Kernel.windId`), **a una cella per casella** (`DEFAULT_CELL.wind`): la più fine che il carico fisso regge accanto all'acqua
  di D3 (statico 1,547 ms/tick con l'acqua, 1,631 col fumo e il fuoco; a due celle per lato 2,106, oltre), misurata da
  `lab/scripts/misura-vento.ts` (`lab/terreno-3d/misure/vento.md`; `NS_PER_CELL.wind` 115). Il passo spezzato: `2 × H` unità (le righe
  collidono, poi scorrono, poi i buffer si scambiano: `WindField.work`), il motore ne fa la stessa parte in ogni tick fra due passi
  (`AutomataEngine.windTick`), lo stesso campo byte per byte. Il vento dominante dal tempo del mondo (`prevailingAt`, `PREVAILING`: quattro
  chiavi al giorno, al più 0,6 radianti dalla media e metà della forza, dal seme; `AutomataWorld.days`, la media `prevailing` o una
  direzione della rosa dal seme; solo aritmetica). Le unità del mondo: 1 il vento dominante più forte (`WIND_LIMITS.inflow`), una raffica
  fino a `WIND_MAX` 1,5 (`relativeWind`, `windHere`). `Kernel.worldWind(x, y)` (copia `{vx, vy, speed}`, il dominante fuori dalla finestra,
  in uno specchio dalla vista del server) e per Lua `world.wind(x, y)`; `sys.fire` brucia più lontano sottovento. **La vela**:
  `vehicle.sail` 0-1 solo sull'acqua (`VehicleSpec.sail`), il passo con un fattore (`vehicleStep(…, push)`, `sailPush`, la polare
  `sailPolar`); la Fucina dà `SAIL` 0,75 a ciò che il nome dice un veliero (`saysSail`, `vehicleFor`). **Ai client** (V-049): `update.wind`
  e `welcome.wind`, un `WindView` (una cella ogni tre caselle su 108 × 90 attorno al viandante, due byte con segno a cella in base64, il
  dominante), al più `WIND_VIEW.hz` 2 volte al secondo del mondo e solo quando cambia, una per finestra e mezzo secondo
  (`Kernel.windViewAt`), `null` quando il mondo non ha più vento; il client la legge senza fidarsi (`readWindView`) e lo specchio la tiene
  (`applyWind`). **A schermo**: la vista (`Kernel.windView`) in una texture (`U.windTex`, `windToTexture`), ciò che ha i pesi `sway` si
  piega dove il vento soffia (`WIND_VERTEX`), la corona mai; ciò che ha `fire` fa sbuffi che il vento porta (`src/render/smoke.ts`, solo
  disegno). Senza vento tutto come prima. `tests/vento.test.ts`, `tests/sicurezza/vento.test.ts`.
- **Ciò che il vento porta** (ADR-0294, T551, C7 di `docs/design/terreno-ricco.md`, D5 A di T509, kernel 0.12.5; `src/kernel/windborne.ts`): una
  primitiva a due livelli, detta dove nasce: `TerrainDef.windborne` (al più tre voci) e `CoverKind.windborne` (al più due, solo particelle:
  così la copertura dice le sue), ogni voce `{ kind, rate, color? }` o, del terreno soltanto, `{ module, rate }`; letto senza fidarsi
  (`readWindborne`), il validatore dice che cosa non va (`windborneErrors`, la spruzzaglia solo su un liquido); un terreno che non lo dice prende
  ciò che dice il suo nome (`windborneByName`: il bosco le foglie dalle chiome, il frutteto i petali, il prato il polline e la lanugine, il
  grano la pula, la sabbia, la neve, la polvere delle piste non lastricate, il mare la spruzzaglia, mai un fiume né l'asfalto; le terre aride
  il cespuglio rotolante del seme), un tipo di copertura ciò che dice l'id del suo programma, pesato da quanto è fitto; `Kernel.shedding(code)`
  li dice per ogni terreno (`Shedding`), una volta per tavolozza. **Le particelle** (nove tipi, `PARTICLE_KINDS`; come va ognuno in
  `PARTICLE_LOOK`, `src/render/windbornestep.ts`), solo disegno (`WindborneLayer`, `src/render/windborne.ts`): nascono sulle caselle entro 24
  dal viandante come il tasso e la forza del vento lì dicono, la spruzzaglia sul bordo fra l'acqua e la terra quando l'onda rompe (il respiro
  della schiuma, `breaking`), mosse dalla vista grossolana del vento (la stessa in uno specchio), una InstancedMesh di scatolette colorate per
  le solide e una per le morbide, senza ombre né inchiostro, solo la parte disegnata alla GPU, al più `WINDBORNE.max` (2000) insieme; mai nello
  stato né sul filo (al client solo il campo del terreno, `TILE_FIELDS`); nascoste nella corona, negli interni, fra le stelle; senza vento
  nessuna. **Le cose portate**: `physics.drift` 0-1 (`driftOf`: una cosa leggera, al più 5 di massa, mai qualcuno, un oggetto, un veicolo; non
  detta, ciò che il nome dice un cespuglio rotolante, `saysDrift`); alla nascita `body.drift` e il componente `drift` (`vx`, `vy`, solo il
  kernel), senza `vel` (`sys.physics` non la tocca); `Kernel.driftTick`, dopo i veicoli e prima dei solidi: entro `DRIFT.reach` (48) da un
  viandante, le più vicine prima, al più `DRIFT.moving` (32), prendono la via del vento (`driftWay`, 2,4 caselle al secondo a vento pieno e
  deriva 1, con una raffica loro), il viandante che ci cammina contro le sposta, vanno asse per asse dove una cosa sta (`driftFits`: `free` e il
  mondo caricato), contro ciò che le ferma tornano indietro di un terzo; le altre riposano; andate in un altro luogo, sono di quel luogo; col
  mondo fermo (`pace: hold`) niente vento. In molti le muove il server, lo specchio le vede. Il renderer le fa rotolare (`rollOn`,
  `src/render/entities.ts`: attorno al mezzo, della via sul raggio, un saltello). **Dove nascono**: una voce `{ module, rate }` di un terreno, quando
  un luogo entra nel mondo, dal seme (`scatterWindborne`, `thingsOnPlace`: `rate` × le caselle / 120, al più tre a luogo, mai su lotti o porte),
  mai nel piano, solo in un mondo col vento, mai in uno specchio; il seme ha `object.tumbleweed` (programma `tumbleweed`, una palla cava di
  sterpi). Il Fisico della Fucina la scrive (`PhysicsSpec.drift`); il catalogo del Cartografo la offre solo in un mondo col vento, i modelli
  locali non la mettono nei piani. **Misure** (`misura-frame.mjs <porta> --vento --universo mesa`, Chrome headless sulla RTX 2070 di T331, la partenza di `mesa` col vento, la camera più lontana, mediane): le particelle nascoste 10,7 ms di JS a frame e 5,14 di GPU; come le terre le perdono (726 particelle: lanugine, polline, foglie, neve, polvere) +0,73 ms di JS e +0,15 di GPU; riempite a 1000 +0,97 ms, a 2000 (il tetto) +1,68 ms di JS e +0,9 di GPU, a 4000 +3,2, a 8000 +6,2 (il passo costa circa 0,8 µs a particella sul thread della pagina, la GPU 0,4 ms a mille; le entità costano 2 ms); 32 cespugli rotolanti attorno al viandante 0,33 ms a tick nel kernel (circa 8 µs a cosa, come lo studio stimava) e una draw call a cosa, come ogni entità. Le foto in `docs/catture/T551/`. `tests/portato-dal-vento.test.ts`.
- **Ciò che cade dal cielo** (T774, ADR-0427): `rain`, `snow`, `ash` e `dust` che un modulo chiede per una regione (`precip`) sono particelle dello stesso strato
  (`WindborneLayer.rainDown`, `FALL_LOOK` in `src/render/windbornestep.ts`): nascono alte sui luoghi che le hanno, entro 17 caselle, e il vento le porta; al più
  `FALLING.max` (1 400) insieme, fuori dal tetto di 2 000 di ciò che il vento stacca. Cadono anche in un mondo senza vento (una brezza loro, `drift`). La pioggia e la polvere
  sono strisce lungo la loro via (`slant`). Mai sui pavimenti dell'edificio in cui si è, sotto terra o nella corona. **Da una stanza si vede solo fuori** (T817): il tetto
  è tagliato, quindi ciò che passa fra la camera e la stanza sembrerebbe cadere sul pavimento; una particella, anche di quelle che il vento stacca, non si
  disegna se la linea dall'occhio per il suo mezzo o per uno dei suoi capi attraversa l'altezza del taglio sopra una casella di quell'edificio
  (`WindborneLayer.before`, `Room`). Continua a cadere, e uscendo la si ritrova; davanti alle altre case si vede. Solo disegno.
- **Ciò che il vento porta (riepilogo)**: `src/kernel/windborne.ts`, ADR-0294, T551: `windborne` dei terreni e della copertura (particelle; del terreno anche le cose), dal nome per gli universi di prima; le particelle solo disegno sulla vista grossolana, al più 2000; `physics.drift`, il passo del kernel per le 32 più vicine, il rotolare a schermo, in molti sul server; il cespuglio rotolante del seme sulle terre aride, solo col vento
- **Gli automi cellulari (riepilogo)**: `src/kernel/automata.ts`, ADR-0254, D3: `flow` a 2 celle/casella, `wind`, `diffuse`, `table`, `rules` su `Stepper`, `nature.automata`, carico fisso 2,0 ms/tick, `physics.automaton`, `world.field`/`world.field_add` V-048, fermati da `pace: hold`
- **Il vento (riepilogo)**: `src/kernel/wind.ts`, ADR-0255, T484: il primo `wind` è il vento del mondo, a una cella per casella, la più fine che il carico regge accanto all'acqua di D3, misurata da `lab/scripts/misura-vento.ts`, col passo spezzato nei tick fra due e lo stesso campo byte per byte; il vento dominante dal giorno e dal seme, `prevailingAt`, mai dall'orologio; la vela `vehicle.sail` nel passo del veicolo, `sailPush`, data dalla Fucina a ciò che il nome dice un veliero; `world.wind` per Lua e `sys.fire` che brucia sottovento; l'erba e gli alberi piegati dalla vista grossolana in una texture e il fumo di ciò che brucia, solo disegno; ai client `update.wind`, una cella ogni tre caselle, due byte a cella, al più due volte al secondo del mondo, letto senza fidarsi, V-049; senza vento tutto come prima
