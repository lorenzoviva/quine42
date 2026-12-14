# ADR-0364 — I mezzi della sua ambientazione, parcheggiati dove la gente vive

Data: 2026-12-14 · Stato: accettato (task T678 del backlog) · Completa: ADR-0244 (i veicoli del Concilio), ADR-0300 (la sella), ADR-0342 (la
libreria e il compositore), ADR-0350 (l'arricchimento della libreria), ADR-0352 (una via sola)

## Contesto

Nella prova a pagamento della run 4 della beta (5/12) **nessun universo aveva abbastanza veicoli**: in `neapolis` («La Città dei Platani», gli
anni Novanta) l'unico era lo slittino, e l'autore si aspettava motorini e moto. Misura offline delle sei copie dopo la run
(`lab/scripts/veicoli-libreria.ts`, 169 luoghi composti attorno al principio): le librerie avevano 0-1 veicoli del Concilio (`neapolis` lo
slittino, `aurora` la slitta da ghiaccio, `thalassa` il barchino, `orichalcum` e `sidera` nessuno, `astra` la sola capsula del seme), e il
compositore ne metteva uno, una volta su due (`RIDE_CHANCE`), in un luogo abitato o in un porto. Un mezzo entrava nella libreria solo quando una
richiesta della Genesi o della Fucina capitava di nominarlo; il compositore può mettere solo ciò che la libreria ha.

## Decisione

1. **Ogni ambientazione dice i suoi mezzi** (`src/kernel/rides.ts`, puro): ognuno dei sette temi della Genesi ha un elenco (`SETTING_RIDES`,
   il più comune prima, al più `RIDES_FLOOR` = 5): nella città moderna motorino, moto, bicicletta, utilitaria e barca; nel medioevo carretto,
   carro e barca; nel vapore carrozza, velocipede, carretto e battello; nel futuro scooter, moto, taxi e motoscafo; nel western carro, calesse,
   diligenza e barca; fra i pirati scialuppa, gozzo e carretto; nello spazio navetta (solo in un mondo del vuoto) e rover. Mai ciò che va su
   rotaia o vola. Un tema scritto a mano ne ha uno suo su terra e uno sull'acqua, che il Narratore nomina. La richiesta alla Fucina comincia
   col nome del mezzo nella lingua del mondo, così anche i modelli locali lo chiamano per ciò che è e gli danno `vehicle`. Un mezzo
   dell'ambientazione la libreria lo ha quando un veicolo del Concilio dello stesso mezzo ha quel nome nelle prime parole (`ridesLacking`).
2. **La Genesi li chiede**: con un tema dell'elenco il kernel aggiunge al cast i primi `GENESIS_RIDES` (3) mezzi che il cast del Narratore non
   chiede già (`asksRide`); con un tema scritto a mano il prompt del cast chiede al Narratore due mezzi del suo tempo.
3. **L'arricchimento li chiede per gli universi di prima** (genere `rides` del direttore della libreria, `library.ts`): finché la libreria ha
   meno veicoli del Concilio di quanti l'ambientazione ne vuole (alla manopola `entities`, come le cose), una mancanza per ogni mezzo che manca,
   nell'ordine dell'ambientazione, prima delle cose del catalogo; la scrive `Kernel.growRides` con la Fucina (compito `forge.concept`, dentro
   `ai.maxForges`), vera solo se ciò che arriva è un veicolo; ciò che arriva con un altro nome non si richiede nella sessione. La generazione
   differita (`npm run genera -- <universo> --rigenera libreria`) li scrive senza tetto.
4. **Il compositore ne mette di più dove la gente vive e lungo le strade** (`ridesWanted`, `compose.ts`): uno in ogni luogo abitato, in un porto
   e su una strada larga di città; uno in più sulle strade larghe (l'ambiente dice `street`, o i sentieri del mondo sono strade e l'ambiente è
   abitato: `Kernel.wideStreets`), uno in più nel centro della sua terra (il principio, il luogo al centro della sua regione), ogni tanto uno in
   più in un abitato (`EXTRA_RIDE`, 0,35); al più `PLACE_RIDES` (3), quanti `validatePlan` ne tiene (prima uno). Ognuno per il suo peso fra i
   veicoli del Concilio che possono muoversi nel luogo (`Kernel.ridesFor`, senza guardare quanti ne ha il mondo: il piano è lo stesso su ogni
   kernel), diversi finché ce ne sono; in un porto prima una barca. Nessuno in campagna, nei boschi, fra le rovine.
5. **Parcheggiati come lo sarebbero** (`vehicleSpot` con `SpotGround.taken`, `street`, `way`; `Kernel.parkingGround`): mai su un lotto (pavimento,
   muri, porte e la soglia davanti), sul lotto di un blocco, sulla scatola di un altro veicolo, su una cosa solida del luogo, né (su terra) sul
   bordo dove si aprono i varchi; un mezzo di terra prima sulla carreggiata lungo di essa e contro il marciapiede, poi sulla carreggiata, poi sul
   marciapiede, poi dove sta; e solo dove **lascia la via intera** (regola 10: ogni parte della rete del luogo resta una parte senza le sue
   caselle; dove l'unico passaggio è largo quanto lui non si mette). Sull'acqua come prima, fuori dalla scatola degli altri.
6. **I parcheggiati hanno un tetto loro** (`MAX_PARKED`, 64, `vehicle.ts`): i veicoli all'ormeggio dei luoghi caricati non tolgono posto a
   quelli di nessun luogo (`MAX_VEHICLES`, 32, il salvataggio: una barca portata via, quelli di Lua, le capsule). Regola 10: un veicolo che
   nasce si guida; oltre il tetto non nasce, mai un veicolo finto.
7. Kernel 0.13.46 (il caso dei luoghi composti cambia; il contratto no): i luoghi pianificati prima tengono i loro piani.

## Conseguenze

- Misure offline (`lab/scripts/veicoli-libreria.ts`, 169 luoghi attorno al principio), prima → dopo il compositore, con la libreria di allora:
  `neapolis` 20 → 121 veicoli (57 luoghi su 169), `aurora` 32 → 69, `thalassa` 9 → 23, `orichalcum`, `sidera`, `astra` 0 → 0 (la libreria
  non ne ha). Con i mezzi della sua ambientazione forgiati dai modelli locali (`--forgia`, una copia di `neapolis`): motorino, moto,
  bicicletta, utilitaria e barca, 125 veicoli di sei tipi.
- Gli universi veri prendono i mezzi online dall'arricchimento, o dal generatore senza giocare; il costo è quello di una cosa della Fucina
  (cinque chiamate e un modello del Carrozziere per mezzo).
- Un mondo di strade ha più corpi solidi in strada: il controllo della via li tiene fuori dai passaggi stretti, ma un mezzo parcheggiato in una
  strada di tre caselle ne lascia due.
- Restano fuori: la fascia di sosta delle sedi (lo studio [`reti-su-piu-blocchi.md`](../design/reti-su-piu-blocchi.md), § 5.6 e § 7.2), il
  garage col veicolo, i veicoli su rotaia e in volo.
