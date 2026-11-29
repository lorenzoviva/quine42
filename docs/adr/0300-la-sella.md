# ADR-0300 — La sella: il motorino di neapolis si guida

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T512 (dalla run 2 della beta, 26/11: i motorini di `neapolis` sono ancora mobili, «sali e metti in moto» dà solo un messaggio)
- **Estende**: ADR-0244 (ciò che sembra un veicolo si guida), ADR-0298 (portato da), ADR-0227 e ADR-0232 (il veicolo, da soli e in molti)

## Contesto

Il motorino di `neapolis` (`obj.motorino`) era un mobile che fingeva un mezzo: «Monta e accendi» dava uno stato di velocità per un minuto,
«Scendi dal motorino» lo toglieva, e lo scooter restava in seconda fila. ADR-0244 vuole che ciò che il nome dice un mezzo si guidi, ma il
motorino sfuggiva per due ragioni:

1. **Le parole**: `vehicleMediumIn` conosceva barche, carri e capsule, non ciò che va sulle sue ruote col motore o coi pedali.
2. **L'origine**: il modulo è scritto a mano dal banco degli universi cloud (`lab/banco/universi-cloud/neapolis`, T273), senza `origin`; la
   riparazione di T487 tocca solo i moduli del Concilio (`COUNCIL_ORIGINS`), mai ciò che è scritto a mano.

E c'era una terza ragione, che un veicolo di terra con `vehicle` non avrebbe risolto da sola: **il posto dove il viandante sta**. Il ponte di
un veicolo è un pavimento della sua forma su cui sta un corpo; il motorino è largo 4-6 voxel su 20, e su nessun punto della sua forma un
corpo sta: «Sali» non compariva nemmeno.

## Decisione

1. **Le parole di ciò che va sulle sue ruote** dicono la terra: in `IT_HEADS` motorino, scooter, ciclomotore, moto, motocicletta, motocarro,
   bicicletta, bici, triciclo, monopattino, automobile, auto, utilitaria, furgone, camion, taxi, jeep, trattore; in `EN_WORDS` scooter, moped,
   motorbike, motorcycle, bike, bicycle, tricycle, car (non dopo rail, cable, tram, mine, street: va su rotaia o su un cavo), automobile, truck,
   van, jeep, taxi, tractor, rickshaw. Ciò che il nome dice decorazione resta tale (un modellino di motorino), una parola che comincia come un
   mezzo no (motore, automa). Così la Fucina scrive `vehicle` a un motorino nuovo e il validatore dei moduli forgiati lo vuole, come per la
   chiatta.
2. **La riparazione del banco**: `BENCH_RIDES` in `src/kernel/vehicleclaim.ts` nomina, per universo e modulo, i pochi veicoli finti del banco
   (oggi `neapolis` → `obj.motorino`): il kernel ne conosce il contenuto, è suo e non del giocatore; un modulo senza `origin` di quell'universo,
   con quell'id e il nome di allora, prende `vehicle` coi numeri di ciò che è (velocità 5, abbrivio 2,5, giro 1,6) e perde le azioni del menu che
   fingevano la corsa (`monta`, `smonta`). Un altro universo, un motorino a cui l'autore ha cambiato nome, un modulo con un'altra origine non
   del Concilio restano come sono. Il banco stesso dice `vehicle` da ora (manifest e Lua, che tiene solo la miscela): un'installazione nuova
   con `npm run universi:cloud` non ripara niente. Scartato: dare `origin: 'genesi'` ai moduli del banco (li consegnerebbe al ritiro del
   Concilio), riparare ogni modulo senza origine (toccherebbe ciò che il giocatore ha scritto, regola 3).
3. **La sella** (`Kernel.saddleOf`): un veicolo **sul cui ponte non sta un corpo in nessun punto** (`boardingSpot` senza limite di distanza)
   ha una sella, la cima della sua forma sopra il suo mezzo (`topUnder` entro `SADDLE_SPAN`, 0,15 caselle). «Sali» (`boardDeck`, entro
   `BOARD_REACH` dal mezzo) porta il viandante con la primitiva di ADR-0298: `carrier { by: il veicolo, lx 0, ly 0, lz la sella, yaw 0, leave
   «Scendi» }`, e gli dà la guida (chi va in sella guida: non c'è un altro posto). `aboard()` dice il veicolo che porta in sella: il menu è quello
   della guida («Lascia la guida», il freno, «Scendi»), `driveVehicle` tiene il timone, i tasti spingono e girano; `carryAboard` lo salta e
   `carryTick` lo porta, coi controlli della regola 10 (la propria catena esclusa). «Scendi» (`leaveDeck`) lascia la guida e la sella e posa
   accanto dove il corpo sta; senza posto lo lascia dov'è, mai trattenuto (ADR-0298). Nel menu una sola voce per scendere: quella del veicolo.
   **Una sella tiene un corpo solo**: occupata finché porta un viandante (in uno specchio l'avatar di un altro). Un veicolo il cui ponte tiene
   un corpo (la barca, la chiatta, il carro grande) resta com'era; uno senza forma pronta ha il disco del suo corpo come ponte.
4. **In molti** nulla di nuovo sul filo: l'azione `board` e `over` del viandante che agisce, il server porta (`carry`, che vuole il viandante
   che agisce), lo specchio mostra (`showCarried`, `Me.carrier`), i tasti col messaggio `keys` come al timone di T442, nessun passo mentre si è
   portati.

La versione del kernel sale a 0.12.12: nessun formato cambia, gli universi della stessa `0.12` restano buoni.

## Conseguenze

- Il motorino di `neapolis` si guida, nelle copie installate prima (la riparazione all'avvio, un commit del kernel «riparazione: si guidano
  obj.motorino») e in quelle nuove (il banco).
- Ogni mezzo stretto che il Concilio scriverà (una bicicletta, una canoa, un monopattino) si guida dalla sella senza che lo Scultore debba
  fargli un ponte; il ponte resta per ciò su cui si cammina.
- Il viandante in sella si disegna in piedi sulla cima della forma: una posa seduta è del renderer, non di questo ADR.
- Il legame non si salva (come per ADR-0298): dopo una ricarica il viandante è a terra dove il motorino era.
- Sicurezza: nessuna superficie nuova (la sella usa `carry` di V-052 per il viandante che agisce; nessun messaggio né campo nuovo sul filo).
- Test: `tests/motorino.test.ts` (le parole, la riparazione di una copia di `neapolis` e del banco, la sella, la guida, l'acqua che ferma le
  ruote), `tests/motorino-molti.test.ts` (Anna dal suo client, Bruno che non sale su una sella presa).
