# ADR-0383 — La corrente e le barche dei fiumi: la corrente è un dato del corso, l'automa la fa da sé, gli scafi bassi sui fiumi larghi

Data: 2026-12-16 · Stato: accettato (task T705 del backlog, I5 dello studio [`idrografia.md`](../design/idrografia.md), § 6.2 e § 8) ·
Completa: [ADR-0328](0328-l-acqua-che-scorre.md) (l'acqua del mondo come automa, le correnti, `CURRENT`),
[ADR-0376](0376-il-corso-nel-luogo.md) (il corso nel luogo, il segno `hydro`), [ADR-0379](0379-la-regola-10-coi-fiumi.md) (la regola 10
coi fiumi, `DEEP_WATER`), [ADR-0227](0227-il-veicolo.md) (il veicolo, il pescaggio), [ADR-0329](0329-l-acqua-a-schermo-sulla-gpu.md) (il
campo d'onde), [ADR-0136](0136-la-versione-del-kernel.md) (si sale di `Z`)

## Contesto

Con I2 e I3 i fiumi dell'idrografia hanno il loro corso, il loro pelo, le cascate che non si risalgono e l'acqua profonda dei fiumi grandi,
ma la loro acqua era ferma: la corrente c'era solo dove un mondo dichiara l'acqua come automa (`flow`, ADR-0328), e nessuno dei sei
universi di oggi lo fa. Gli scafi di pescaggio basso galleggiavano su ogni acqua bassa, un ruscello di una casella compreso. Lo studio
(§ 6.2) chiede: senza automa la corrente la dà l'idrografia, un dato; con l'automa le sorgenti del disegno al pelo dell'idrografia, le
rapide aperte e le cascate chiuse, e la corrente nasce dall'automa; un fiume largo quattro o più porta gli scafi bassi, il mare i profondi.

## Decisione

1. **La corrente nel corso** (`PlaceCourse.current`, `riverCurrent`, `RIVER_CURRENT`): il corso di un luogo, puro come prima, scrive su
   ogni casella di fiume e di delta dove va la sua acqua e quanto in fretta, due numeri a casella. La direzione è quella della linea del
   fiume a valle (la tangente della curva che passa per i centri delle celle, nell'ordine dalla sorgente alla fine; nei fronti diritta
   dentro o fuori dal lato); la velocità viene dalla portata (la larghezza, che ne è il logaritmo) e dalla pendenza (i livelli che l'acqua
   scende fino alla cella dopo, una cascata contata come la rapida più veloce, un `STEP`): 0,25 + 0,06 × larghezza + 0,3 × livelli,
   al più `CURRENT.hull`. Un ruscello di pianura 0,31 caselle al secondo, un fiume di quattro 0,49, un fiume grande giù per le rapide 1,4.
   Laghi, sorgenti, letti asciutti e fiumi gelati sono fermi.
2. **La corrente nel kernel** (`Kernel.currentAt`, `hydroCurrentAt`, `courseAt`): dove l'acqua del mondo è un automa, la sua (come prima);
   altrimenti quella del corso, su una casella che si nuota (non un guado, non una casella che il mondo ha fatto terra) di un fiume dove le
   regole dell'idrografia valgono (il segno `hydro`; mai in un piano di prima). La porta chi nuota (`currentTick`, al più
   `CURRENT.swimmer`: si esce sempre da una corrente, regola 10; mai su per una cascata, ADR-0379) e lo scafo non all'ancora
   (`driveVehicle`, al più `CURRENT.hull`): le due vie che c'erano, nessuna nuova. Uno specchio non ha i fogli: in molti la corrente porta
   gli scafi, che muove il server, non chi nuota, come per l'automa.
3. **Con un `flow`**: le sorgenti del disegno tengono già il pelo dell'idrografia (`drawnLevels` legge `Relief.still`, che lo dà nelle due
   nature); le cascate fra due caselle d'acqua a più di un gradino restano chiuse (`cascadeSides`, `SHUT`) anche nelle colline, dove le
   regole dell'idrografia valgono; le rapide, entro il gradino, restano aperte: l'acqua scende di tratto in tratto e la corrente è
   dell'automa. Il corso non dà la sua corrente dove l'automa c'è: una corrente sola.
4. **Le barche** (`shallowRiverAt`, in `hullFits` e nei posti dei veicoli `vehicleSpotIn`): su un'acqua del corso che il terreno dice bassa
   uno scafo galleggia solo dove il letto sta almeno `DEEP_WATER` livelli sotto il pelo (un fiume largo `DEEP_WIDTH` = 4 o più, un lago
   lontano dalla riva); un ruscello, una sorgente, la riva di un lago non portano nessuno scafo. Gli scafi profondi restano del mare: le
   acque dell'idrografia sono già basse per loro (`carries`). Il mare dove un fiume arriva è ciò che il suo terreno dice.
5. **A schermo** (`riverCurrentsInto`, `Ripples.syncCurrents`): senza automa le correnti dei fiumi entrano nella stessa texture delle
   correnti dell'automa, lette quando la finestra o i suoi luoghi cambiano: le increspature, le chiazze e la schiuma corrono a valle. Solo
   disegno; non in uno specchio.
6. **La versione**: `Z` sale (0.14.5). Gli universi della stessa `X.Y` restano buoni: niente cambia dove le regole dell'idrografia non
   valgono, nessun formato cambia, nessun piano si scrive di nuovo; la corrente e le barche sono regole del corpo e dello scafo, non dei
   luoghi.

## Conseguenze

- Nei mondi nati con l'idrografia, e oltre il visto in quelli di prima, chi nuota in un fiume è portato a valle e controcorrente va più
  piano (`tests/idrografia-corrente.test.ts`); una barca col timone e senza spinta scende il fiume; nessuno scafo su un ruscello.
- Uno scafo basso che una partita aveva su un ruscello di un piano col segno resta dov'è finché non lo si porta: non trova dove andare.
  Un veicolo nuovo non nasce su un ruscello (`vehicleSpotIn`).
- Le cascate chiuse nelle colline non si vedono nei mondi di prova (le colline vicino alla partenza scendono a gradini piccoli); valgono
  dove ci sono.
- Il campo d'onde gira dove un fiume è nella finestra (le correnti non dormono): il costo è quello dell'automa sveglio.

## Alternative scartate

- **Una corrente uniforme per fiume** (dalla sola portata): un fiume grande sarebbe lento come in pianura anche sulle rapide, e la pendenza
  è ciò che dice dove l'acqua corre.
- **Far girare l'automa per i fiumi di ogni mondo**: lo studio lo esclude (§ 6.2, «niente automa da far girare»): costa il carico di un
  automa sveglio lungo ogni fiume, e cambierebbe ciò che si vede nei sei universi.
- **Gli scafi bassi su ogni acqua bassa**, come prima: una barca su un ruscello di una casella è ciò che la regola 10 chiama sembrare
  percorribile e non esserlo (non si può girare né scendere).
