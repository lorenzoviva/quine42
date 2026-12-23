# ADR-0411 — Il treno di più carrozze e il servizio a orario: la coda lungo il binario, la corsa come funzione dell'ora, i mezzi che si guidano

Data: 2026-12-23 · Stato: accettato (task T738 del backlog, tappa C16 della catena delle scale) · Completa: ADR-0410 (il binario come
percorso, il veicolo su rotaia), ADR-0298 (portato da), ADR-0390 (i tipi di rete: `service`), ADR-0398 (la Genesi delle reti), ADR-0227 e
ADR-0232 (il veicolo, da soli e in molti), ADR-0393 (le porte), ADR-0250 (regola 10)

## Contesto

Con ADR-0410 un tram corre sul binario, da solo. Un treno no: «portato da» (ADR-0298) tiene un vagone in un punto **rigido** del
riferimento di chi lo porta, e in curva la coda si staccava dove urtava. E nessun mezzo correva da sé: nella run 4 della beta c'erano fermate
e stazioni senza un treno. L'autore ha risposto (D6 A di T679): treni, tram e metropolitana **a orario**, e **guidabili da fermi o propri**;
**una corsa di linea non si ruba**. Lo studio ([`docs/design/reti-su-piu-blocchi.md`](../design/reti-su-piu-blocchi.md) § 8,
[`docs/design/catena-delle-scale.md`](../design/catena-delle-scale.md) §§ 6.5, 8.2 riga C16) chiede la coda lungo il binario come un campo
in più di `carrier`, una corsa che è una funzione del tempo del mondo e della lunghezza della linea, e che «nessuno simuli un treno che
nessuno vede».

## Decisione

### La coda

1. **`carrier.trail`**: le caselle **lungo il binario** dal mezzo del veicolo che si segue (dietro; davanti se negativo), al posto del punto
   rigido; `yaw` dice solo se la prua guarda dall'altra parte. Letto senza fidarsi (`saneTrail`, 0,5-12): una distanza che non è una
   distanza non fa un portato, mai una carrozza rigida nel mezzo di un'altra.
2. **La guida il primo, si muovono insieme** (`Kernel.driveRail`, `trainOf`): fatto il passo del primo, ogni carrozza va alla sua distanza
   dietro quella che segue (`TrackIndex.tail`), sulle rotaie sotto di lei: il treno si piega, nessuna esce dal binario né si allontana dalle
   altre. **A uno scambio la memoria è dove la carrozza sta già**: prende il ramo su cui è, qualunque cosa ne sia stato dello scambio dopo che
   il treno l'ha passato; a marcia indietro la prima ad arrivarci è l'ultima carrozza, che lo sceglie con la rotta di chi guida, e le altre
   la seguono. Se per una sola il binario finisce o lo scafo non ci sta, si fermano tutte.
3. **Agganciare e sganciare** (`couple`, `uncouple` nel menu, «Aggancia la carrozza», «Sgancia la carrozza»): fra due veicoli su rotaia
   fermi, sullo stesso binario e vicini (`COUPLE_REACH`), chi non segue ancora nessuno segue l'altro; mai uno ai cui comandi c'è qualcun
   altro. Sganciare solo da fermi. Per Lua `world.carry(id, by, { trail = … })`: nessun nome nuovo. Al più otto carrozze dietro la prima (`MAX_CHAIN`).
   A differenza di un corpo portato, un treno **si salva** (`VehicleRecord.trail`): è un treno, non un gesto.

### La corsa

4. **Il servizio è del tipo di rete** (`net.service`: `vehicle`, `coach`, `cars` 1-8, `every`, `stop`), solo per binari a terra fra le
   contrade (`route` `line` o `wards`): altrove il validatore lo rifiuta, invece di promettere una cosa che non c'è. Il mezzo che non dice, o
   che manca, è uno su rotaia della libreria, tirato dal seme; **senza un mezzo i binari restano vuoti**. Il Cartografo dice `runs` e `cars`;
   i tipi del seme di `neapolis` e `steampunk` hanno il loro servizio.
5. **Una linea è servita a percorrenze** (`stretchOf`): le sue tratte prese a gruppi (quante ne fa un treno, andata e ritorno, nei secondi
   fra due corse: `spansServed`), e **ognuna ha un treno suo che fa la spola**. Il binario è uno solo: due treni che si vengono incontro non
   si passerebbero. Due percorrenze di fila si fermano ai due lati del nodo che dividono; una colonna non serve la tratta che una riga occupa
   già (`spanServed`). Così due treni non sono mai sullo stesso binario, tranne dove due linee si incrociano, e nessun segnale, blocco o
   precedenza è servito.
6. **Dove sta una corsa è una funzione dell'ora** (`timetable`, `runAt`, pure): la via della percorrenza lungo i pezzi (`TrackPath`), le
   fermate accanto ai nodi delle contrade, fuori dall'incrocio e dagli archi; da ferma a ferma accelera, corre e frena come il suo mezzo; ferma
   `stop` secondi; ai capolinea torna indietro e, se il giro è più corto di `every`, vi passa il resto. La fase è un hash del seme.
7. **Il kernel la mette nel mondo dove si vede** (`Kernel.runsTick`): una carrozza c'è finché c'è il luogo sotto di lei; fuori, niente si
   simula. La via si legge dal grafo delle reti nelle pause (`pumpLines`), un luogo di suolo alla volta. Le carrozze non sono di un luogo né si
   salvano, e hanno un tetto loro (`MAX_RUN_CARS`), fuori da quello dei veicoli.
8. **Ha un orologio suo, che di regola è quello del mondo**: ciò che sta sul binario la fa frenare e la ferma (chi sta in mezzo è spinto da
   parte, come da ogni scafo). Da lì è in ritardo, e lo recupera andando un quinto più svelta; dopo venti secondi torna indietro e serve le
   fermate che raggiunge. Un salto dell'ora (una notte dormita) la rimette dov'è attesa, se nessuno è a bordo.
9. **I cancelletti**: `vehicle.run` è `open` a una fermata e `shut` in marcia. Un modello con le azioni `open` e `close` (la convenzione delle
   case) li apre e li chiude davvero: `form.done`, quindi la collisione, il disegno e il filo che c'erano già. Si sale e si scende da ferma.
10. **Non si ruba**: di una corsa nessuno prende i comandi, tira il freno, sgancia una carrozza, né un codice le dà ordini, né un colpo la
    rompe; il menu dice perché. Un mezzo fermo o proprio si guida come sempre, con le sue carrozze.

### In molti

11. Il server muove; sul filo `carrier.trail` e `vehicle.run`. Lo specchio mette ogni carrozza agganciata alla sua distanza dietro quella che
    segue **come la ha lui** (`trailHere`): un treno è intero su ogni schermo. Le carrozze di una corsa vanno avanti ognuna lungo il suo binario,
    come ogni veicolo su rotaia.

## Alternative scartate

- **Un orario solo per tutta la linea**, coi treni che la percorrono da un capo all'altro: una linea non ha capi, e su un binario solo due
  treni opposti si incontrano; servivano raddoppi alle stazioni, che nessuna sezione ha.
- **Una tratta in un tempo fisso**, col treno che adatta la velocità: le contrade distano da uno a sette luoghi, e il treno sarebbe andato al
  passo quasi ovunque.
- **La corsa come catena di `carrier`**: il primo della catena non è sempre nel mondo (entra ed esce una carrozza alla volta).
- **Le carrozze ferme sullo stato dello scambio**: girato sotto il treno, lo avrebbe diviso.

## Conseguenze

- **Kernel 0.14.31** (un incremento: nessun contratto cambia). Campi nuovi, tutti facoltativi: `net.service.coach` e `cars`,
  `carrier.trail`, `vehicle.run`, `world/state.json → vehicles[].trail`. Un universo di prima resta com'era: la sua ferrovia non dice un servizio.
- Costo misurato (nove carrozze di tre corse attorno a un nodo): 0,05-0,2 ms a tick; la lettura delle linee, una volta, in qualche decina di
  secondi di pause.
- **Sicurezza**: V-062 nel registro (`tests/sicurezza/treno.test.ts`).
- I test: `tests/treno.test.ts` (tre carrozze nella curva di raggio sei, avanti e indietro; il salvataggio; `trail` di Lua),
  `tests/corsa.test.ts` (l'orario puro; le percorrenze sul grafo di un mondo; da una fermata all'altra; l'ostacolo, il ritorno, il recupero),
  `tests/treno-molti.test.ts`. La prova nel browser: [`lab/banco/treno/`](../../lab/banco/treno/README.md).
- **Non fatto**: i treni sotto il suolo (il binario della metropolitana c'è, il veicolo corre solo a terra); i binari doppi; un mezzo su rotaia
  nella libreria di un universo vero (l'arricchimento non lo chiede ancora, e la classe di un mobile è lunga una casella: finché non c'è, le
  ferrovie nuove di `neapolis` e `steampunk` hanno il servizio e nessun treno); un treno fermo in deposito; il tabellone che dice quando
  passa la prossima (`runsSeen` lo sa; le stazioni sono C17); le persone del mondo che prendono il treno, o che si scansano (una corsa le
  attraversa, come ogni veicolo); il gancio disegnato fra due carrozze.
