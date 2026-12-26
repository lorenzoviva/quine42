# Meccaniche, casi dei sistemi, catena e banco di prova

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **Meccaniche con interfacce** (ADR-0028): un modulo di sistema può avere un pannello (`manifest.ui`) che il kernel disegna come scheda
  dell'inventario; hook `on_slot`/`on_ui`, componente `slots` del viandante; oggetti con `slot` (posto) e `bonus`. Le crea la Fucina delle
  meccaniche (`forgeMechanic`), su richiesta delle sessioni del Concilio o del Referente: il kernel dà gli strumenti, non i contenuti.
  Una meccanica può arrivare in un **pacchetto** con le sue cose, i suoi strumenti e i suoi oggetti, tutto o niente, e il master la ritira
  con tutto ciò che era venuto con lei; a `max` su Opus e a `standard` su Haiku l'Ingegnere la scrive a turni, provandola (ADR-0447, → [`concilio.md`](concilio.md)).
- **I pannelli ricchi** (ADR-0430, T782): gli elementi sono `slot bar text button label list input grid` (`PANEL_ELEMENTS` del Contratto → [`contratto.md`](contratto.md#i-pannelli)),
  `ui` è un pannello o una lista (al più 4), e lo ha anche una cosa: un terminale, una scacchiera. `src/kernel/modulepanel.ts` è puro (la lettura di un manifest
  `panelsOf`, i suoi difetti `panelErrors`, ciò che mostra `panelValues`, ciò che un uso dà al modulo `panelUse`, una griglia nelle sue caselle `gridView`); il kernel tiene il pannello
  aperto di ogni viandante (`panelsOpen`: `openPanel` una scheda, `panelAsked` ciò che chiede `ui.open`, `usePanel` l'unica porta di ciò che vi si fa); la pagina lo
  disegna in `src/ui/modulepanel.ts` (`PanelBody`: costruito una volta, poi cambia ciò che cambia; `KeyPresses` i tasti di una griglia), dentro la finestra dell'inventario
  (`src/ui/inventory.ts`): una scheda, o da solo quando l'ha aperto un modulo. La Fucina li scrive con `mechanic.design` (uno, di un sistema) e con
  `forge.code` (`panels`, di una cosa accanto al suo codice); ciò che ne scrive passa da `src/kernel/agents/panels.ts` (`cleanPanel`, `saidPanels`).
- **Casi dei sistemi** (ADR-0052, T27): `Manifest.casi` (`BenchCase`: scena 5 × 5 col viandante al centro, cose, ciò che porta,
  anche oggetti di prova, passi, durata, campi da guardare, righe del codice) gira con il codice
  vero in un **kernel in miniatura** (`kernel.runBenchCase` → `runCase` in `bench.ts`: un `Kernel` con `bench`, solo `core.*`, i
  moduli che non sono sistemi e quel sistema; generazione ferma, niente salvataggi né riparazioni) e dà prima, fotogrammi e
  dopo. L'Ingegnere scrive i casi di ogni meccanica in `mechanic.design`; il kernel li ripara (`cleanCases`), li esegue e tiene
  quelli in cui ciò che guardano cambia (se nessuno regge, un secondo tentativo; poi la meccanica entra senza casi).
  Un caso può avere la sua **scena** ([ADR-0435](../adr/0435-cio-che-il-kernel-da-a-lua-e-una-tabella.md)): `terrain`, cinque righe di cinque codici (l'acqua per pescare), ed `entities`, al più sei moduli con dove stanno e i loro
  componenti (chi non deve vederti); la richiesta dice all'Ingegnere i codici e i moduli del mondo (al più 40 e 40, `CaseScene`), e `watch` guarda anche una cosa (`0:needs.health`). Il terreno è posato
  prima del primo passo (`Kernel.layScene`). `world.places` lì non ha luoghi da dire: una lista vuota.
  Una meccanica può **ascoltare eventi** (ADR-0421): l'Ingegnere li dice in `events` accanto al codice, il manifest li porta, e nel
  kernel in miniatura la consegna gira come nel mondo (un caso può guardare ciò che cambia al tick dopo l'evento); i luoghi del banco li
  pianifica il kernel quando posa la scena, senza dirlo a nessuno, quindi `place:loaded` lì non arriva.
  **La scena è un luogo pianificato** ([ADR-0447](../adr/0447-il-pacchetto-di-moduli-e-l-ingegnere-a-turni.md), T788, `Kernel.planScene`): i quattro luoghi su cui sta hanno un piano loro, nudo, nella
  memoria della miniatura; così `world.set_tile` e `world.place` fanno lì ciò che fanno nel mondo, e un caso può guardare il terreno di una
  casella (`watch: "tile:1,0"`, in caselle da dove parte il viandante: il codice del terreno). Il passo `act` usa una cosa della scena
  (`entity`: il suo posto fra le `entities`; `action`: una delle sue azioni, o niente per la sua interazione). Una meccanica che arriva in un
  **pacchetto** ha nella miniatura tutti i suoi moduli (le cose, gli strumenti, gli oggetti: `runBenchCase(…, pacchetto)`), fino a 5 casi, e i
  passi agiscono sui pannelli di ognuno. **Il banco lavora a fette** (`BenchWork`, 8 ms): fra due fette restituisce il turno a chi lo ospita
  (`Kernel.benchTurn`, nel processo di un mondo un giro del suo ciclo degli eventi, regola 8g); un caso si ferma a 12 secondi di lavoro
  (`BENCH_WORK_MS`) o a tre tick di fila oltre 150 ms (`BENCH_STILL`: «tiene fermo il mondo»). Dopo i casi, il kernel prova il pacchetto da sé
  (`tryBundle`, → [`concilio.md`](concilio.md)).
  Nello studio le meccaniche `mech.*` stanno nella Sala sistemi con i `sys.*` (T27d); l'Archivio (`altro`) è solo per prefissi sconosciuti.
  Contro la parete di fondo della Sala sistemi la **catena** (T27a, `src/kernel/chain.ts`, voci `stazione`, `CHAIN`/`chainSlots` in
  `corona.ts`): una stazione per sistema nell'ordine del tick, su un nastro luminoso percorso da un impulso. Il tick misura ogni
  sistema (`ChainMeter`: ms e entità toccate, cioè gli id passati a `get set spawn destroy` dello `Host` durante `update`) e pubblica
  le medie una volta al secondo; `kernel.chain()` dà le stazioni con misure, pannello (`mech.*`) e guasto aperto (rossa); E o un clic →
  `ui:station` (pannello in `studio.ts`: cosa fa, posto nel tick, misure, tutta la catena, «Apri il file»).
  Al centro della sala il **banco di prova** (T27b, `BENCH_AT`, voce `banco`, «<» «>» con `target: 'banco'`): una teca 3 × 3 con i casi
  di tutti i sistemi (`kernel.benchCases()`, nell'ordine del tick; quelli del seme nei manifest di `sys.*`). `kernel.benchOf()` dà il
  caso scelto, la scena (`benchScene`: caselle nei colori della tavolozza, cose) e il codice, ed esegue il caso nel kernel in miniatura
  con il codice che il sistema ha adesso (in cache per caso e codice; `studio:bench` quando arriva). `src/render/bench.ts` lo ripete a
  ciclo: prima (fermo), la regola (i fotogrammi, le `righe` accese sullo schermo sopra la teca), dopo (ciò che è cambiato in verde);
  E o un clic → `ui:bench` (pannello in `studio.ts`: il caso in parole, prima → dopo, il codice con le righe accese, la stazione).
  Passi dei casi: `slot remove button wait walk` (`walk`: verso e secondi, tiene premuti i tasti) e, sugli elementi nuovi dei pannelli, `select` (la riga di un elenco),
  `write` (una riga scritta), `cell` (riga e colonna di una griglia), `key`; il banco apre il pannello che ha l'elemento, come farebbe chi gioca. Fuori da un
  pannello `press` tiene `use` (F) o `alt` (B) per i secondi detti, e `aim` mette il cursore a tante caselle dal viandante (ADR-0433).
