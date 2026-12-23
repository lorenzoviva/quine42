# ADR-0410 — Il binario a curve ampie e il mezzo su rotaia: il percorso a una dimensione, le curve dei nodi, gli scambi

Data: 2026-12-23 · Stato: accettato (task T737 del backlog, tappa C15 della catena delle scale) · Completa: ADR-0390 (le reti sui confini:
la fascia `track`, il raggio, la curva che taglia l'angolo), ADR-0396 (la sede nei luoghi e la firma), ADR-0400 (le opere), ADR-0403 (la
terra vista), ADR-0227 e ADR-0232 (il veicolo, da soli e in molti), ADR-0244 (ciò che sembra un veicolo si guida), ADR-0357 (i tasti del
timone dicono la rotta), ADR-0250 (regola 10)

## Contesto

Le reti del mondo posano binari dal task T729: la fascia `track` di una sezione, il raggio di almeno sei caselle, l'arco che taglia l'angolo
del luogo dentro la svolta (**la decisione dell'autore del 15/12: nessuna curva a gomito**). Ma un binario era solo caselle: niente ci
correva. `vehicleclaim.ts` escludeva per disegno ciò che va su rotaia («aspettano una primitiva», ADR-0244), e nella run 4 della beta c'erano
fermate del tram e stazioni senza un mezzo (lo studio di T679, [`docs/design/reti-su-piu-blocchi.md`](../design/reti-su-piu-blocchi.md) § 3.3).
Lo studio chiede (§ 8): il binario come **percorso**, il mezzo `rail` che vi scorre in una dimensione col timone di sempre, gli **scambi**
nei nodi dove la rotta sceglie il ramo, in molti lo specchio che lo porta avanti lungo il percorso. La riga C15 della catena
([`docs/design/catena-delle-scale.md`](../design/catena-delle-scale.md) § 8.2): un tram percorre una linea di sei luoghi con una curva e uno
scambio, da soli e in molti.

Due cose mancavano al grafo per farlo. Dove tre o quattro confini di una ferrovia si incontrano (una linea che ne incrocia un'altra al nodo
di una contrada) i binari si incrociavano ad angolo retto e basta: da una linea all'altra non si passava, e uno scambio non poteva esistere.
E un binario non aveva una geometria sua: solo le caselle su cui stava.

## Decisione

1. **Il percorso** (`src/kernel/track.ts`, puro). Una sede la cui sezione ha il binario **a cavallo del confine** (`centredTrack`: le due
   caselle accanto al confine sono `track`; così `railway`, `tramway`, `station`, `subway`) ha il suo binario sulla linea del confine. Un
   **pezzo** (`TrackPiece`) è un rettilineo lungo un confine o un **arco**: un quarto di cerchio del raggio della rete, tangente ai due
   confini che unisce, col centro nel luogo di cui taglia l'angolo. Un pezzo sta fra due **vertici**; un vertice è un punto di un rettilineo
   (l'angolo di quattro luoghi, o il punto dove un arco è tangente a un confine) con la direzione del binario lì, e ha **due lati**: chi
   arriva da un pezzo su un lato prosegue su un pezzo dell'altro, mai su uno dello stesso lato. Tutto di un vertice si legge dalla
   geometria dei pezzi: la tangente è continua per costruzione, e due archi che partono dallo stesso punto non sono una via dall'uno
   all'altro. **Mai un gomito**: un pezzo è un rettilineo o un arco di raggio sei almeno, e i test lo affermano su ogni pezzo.
2. **Un luogo ricava i suoi pezzi dalla firma del suo piano** (`placeTrack` su `SignedNets`, come la sede: `Kernel.trackOf`, `Chunk.track`):
   i rettilinei dei suoi quattro lati e, a ognuno dei suoi quattro angoli, i tratti dei bracci dentro il nodo e gli archi delle curve. Due
   luoghi di un confine e quattro di un angolo ricavano gli stessi pezzi: l'indice dei luoghi caricati (`TrackIndex`, `Kernel.rails`) ne
   tiene uno. Di un luogo di prima delle reti, i binari che i suoi cantieri hanno posato, a cantieri finiti (ADR-0403). Niente si salva:
   ciò che è scritto resta la firma.
3. **Le curve dei nodi a tre e quattro bracci** (`WorldNets.node`, `hasRails`). Dove tre o quattro confini di una rete di binari **a terra** si incontrano, ogni
   coppia ad angolo retto è unita dal suo arco (prima solo dove due confini soli facevano un angolo): da ogni braccio si va dritto, a
   sinistra o a destra. L'arco sta nel luogo dentro la svolta, che riserva il suo angolo come per ogni curva; il nodo è già un punto fermo,
   in piano per un raggio. Sulla terra già vista solo dove l'angolo lascia il raggio (`cornerFits`). Sotto il suolo no: due linee della
   metropolitana si incrociano senza archi fra loro, come prima (da una all'altra si cambia in stazione).
4. **Lo scambio** (`TrackSwitch`): un vertice con più di un pezzo su un lato, cioè dove un arco lascia un binario che prosegue (un altro
   arco, il rettilineo attraverso il nodo). Ha uno **stato**: il ramo a cui è girato, un indice fra i suoi rami (il rettilineo per primo;
   non girato, il primo). Chi vi arriva dall'altro lato prende quel ramo; chi arriva da un ramo passa, comunque sia girato. Gli scambi
   girati stanno in `world/state.json → switches` (vertice → ramo, al più `TRACK_LIMITS.switches`), letti senza fidarsi (`readSwitches`).
5. **Il mezzo `rail`** (`vehicle.medium`, accanto a `water`, `land`, `void`): nessuna casella lo porta (`carries`), lo porta il suo
   binario. `Kernel.driveRail` lo muove **in una dimensione**: dove sta sul binario (un pezzo e quanto lungo esso, tenuto dal kernel e
   ritrovato da dove sta quando serve), l'abbrivio di ogni veicolo (`vehicleStep`), il passo attraverso i vertici (`TrackIndex.move`), la
   prua lungo la tangente. Non esce mai dal binario; lo fermano la fine del binario («Il binario finisce qui.»), ciò che è solido e un altro
   scafo. Fuori dai binari non si muove. Posato o rinato, al primo tick è sul binario più vicino entro `TRACK_REACH`.
6. **I tasti dicono dove andare, e un binario va in due versi** (`railOrders`): lungo il binario la direzione dei tasti è avanti o
   indietro; di traverso, la via che il binario prende poco oltre (la curva che comincia, il ramo che si stacca: `TrackIndex.leads`, entro
   `RAIL_LOOK`), altrimenti quella che il mezzo ha già: una curva si percorre senza cambiare tasto. **A uno scambio la rotta sceglie il
   ramo, e lo scambio gira** (`pickBranch`: il conducente manda gli aghi dalla cabina): il ramo che porta nella direzione dei tasti più
   degli altri; senza una rotta che decida, quello a cui lo scambio è girato. Per Lua i comandi sono quelli dei veicoli
   (`world.vehicle_set`): `thrust` avanti o indietro, e `steer` non gira la prua ma **sceglie il ramo** al prossimo scambio (sopra zero
   quello a sinistra della marcia, sotto zero quello a destra). Nessun nome nuovo nella sandbox.
7. **Gli scambi si girano a mano** («Gira lo scambio …», l'azione `_switch` del menu di una casella, come la porta e l'arrampicata:
   `Kernel.throwSwitchAt`): chi sta accanto lo porta al ramo dopo; non sotto le ruote (un mezzo su rotaia entro `SWITCH_BUSY`), non da
   lontano. Uno stato solo, per tutti: i luoghi i cui binari si toccano lì si ridisegnano e tornano ai client.
8. **L'altezza**: un mezzo è rigido e il binario sale un livello alla volta. Un mezzo su rotaia sta al **livello più alto del binario
   sotto la sua lunghezza** (`railHeight`), e chi sta sul suo pianale sale e scende con lui (`VehicleMove.lift`): stando sul suolo sotto il
   suo mezzo, il pianale affonderebbe nella casella più alta davanti e chi ci sta sopra resterebbe a terra. Su un impalcato e in uno scavo
   coperto sta alla quota del binario, e ciò che sta sull'altro piano non lo ferma né ne è spinto (`railApart`).
9. **In molti**. Ai client i binari vanno col luogo (`ChunkView.track`, `TrackView`: i pezzi in caselle dal primo del luogo, gli scambi
   girati), letti senza fidarsi (`readTrack`). Lo specchio porta avanti il mezzo **lungo il binario** (`Kernel.railFollow` al posto di
   `coast`): il suo abbrivio più una parte dello scarto da dove il server lo ha, attraverso i vertici; a uno scambio prende il ramo su cui
   il mezzo del server **era già all'ultima parola**, e lo aspetta lì fino ad allora: non sceglie mai un ramo da sé né su una previsione
   (oltre uno scambio una previsione tira dritto). I tasti di chi guida vanno col messaggio `keys` di sempre; lo scambio a mano è una
   `tile` che il server fa sul suo mondo, al ritmo delle porte (`LIMITS.doorRate`). Una correzione su un pianale mette i piedi sul
   pianale (`standOnDeck`): sulla terra il suolo sotto un pianale basso li terrebbe giù.
10. **Come si vedono** (`drawTrack` nel terreno del luogo, `Kernel.trackIn`): una traversina ogni mezza casella e le due rotaie, sui
    rettilinei e lungo gli archi; a uno scambio le rotaie dei rami a cui non è girato sono aperte sulla prima casella, e accanto c'è il suo
    segnale: un palo con una tavola nella direzione in cui lo scambio porta, bianca per il rettilineo e gialla per un ramo che gira.
11. **Ciò che sembra un mezzo su rotaia si guida, dove il mondo ha binari** (la sorella di ADR-0244; `worldMedia(geography, rails)`,
    `laysRails`): tram, treno, locomotiva, vagone, carrello da miniera, funicolare (e le parole inglesi) sono mezzi `rail` solo in un
    universo che ha un tipo di rete coi binari, come la capsula solo nel vuoto; altrove restano cose. La Fucina, il validatore dei moduli
    forgiati e la riparazione all'avvio lo trattano come ogni mezzo.

## Conseguenze

- **Kernel 0.14.30** (un incremento: nessun contratto cambia). Un universo senza tipi di rete coi binari è com'era. In uno che li ha, i
  luoghi già scritti restano la loro firma; i luoghi composti da ora hanno gli archi nei nodi di tre e quattro bracci (l'angolo riservato
  in più sta nelle sedi di una via col tram; lungo una ferrovia costa al luogo dentro la svolta il suo angolo di sei caselle).
- Campi nuovi, tutti facoltativi: `vehicle.medium: "rail"` nel manifest, `world/state.json → switches`, `ChunkView.track` sul filo,
  l'azione di casella `_switch`.
- **Sicurezza**: V-061 nel registro (`tests/sicurezza/binario.test.ts`): il filo dei binari letto senza fidarsi, lo scambio girato solo
  da accanto, non sotto un mezzo, al ritmo delle porte; nessun nome nuovo per Lua.
- I test: `tests/binario.test.ts` (il percorso puro sui due rilievi di prova: nessun gomito, tangente continua, i pezzi sulle rotaie
  posate, ogni tratta un percorso, gli scambi, il filo), `tests/tram.test.ts` (da soli: più di sei luoghi con la curva ampia e lo scambio,
  lo scambio a mano, il disegno, il salvataggio; sul Far West il tram nello scavo coperto della ferrovia, alla quota del binario col
  viandante a bordo), `tests/tram-molti.test.ts` (due client: il server muove, ogni specchio tiene il tram sul
  binario, chi viaggia sul pianale non riceve correzioni).
- **La prova nel browser su due schede** ([`lab/banco/binario/`](../../lab/banco/binario/README.md)) ha trovato un difetto, corretto: uno
  scambio rimesso dritto restava girato nel salvataggio (`switches` non era fra i campi che il kernel conosce di `world/state.json`, e
  ciò che non conosce resta nel file).
- **Non fatto**: i binari sotto il suolo coi loro treni (la metropolitana: il percorso c'è, il mezzo corre solo a terra); i vagoni in coda
  lungo il binario e le corse a orario (C16); le stazioni e i mezzi che nascono sui binari da sé (C16, C17: oggi un mezzo `rail` nasce dove
  il piano di un luogo o un modulo lo mette); i binari doppi (una sezione senza un binario a cavallo del confine non ha percorso); il
  mezzo inclinato lungo la pendenza (sta in piano, al livello più alto sotto di lui). Non provato: un mezzo su un viadotto (in galleria sì),
  due mezzi sullo stesso binario, un mezzo su rotaia scritto dal Concilio.
