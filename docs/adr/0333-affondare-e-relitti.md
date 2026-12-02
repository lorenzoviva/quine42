# ADR-0333 — Affondare e relitti: lo scafo che i colpi consumano, il relitto con la stiva (estende 0227, 0232)

Data: 2026-12-02 · Stato: accettato (task T444 del backlog) · Riferimenti: `docs/design/acqua-spazio.md` § 1.4 e § 5, ADR-0224 (la fisica rimodellabile), ADR-0227 (il veicolo), ADR-0232 (il veicolo in molti), ADR-0259 e ADR-0323 (il fondale e l'immersione)

## Contesto

Il veicolo (ADR-0227) urta e si ferma, mai si rompe; l'effetto `destroy` e `world.break_entity` lo toglievano dal mondo all'istante, senza
niente al suo posto, con chi era a bordo sospeso sopra l'acqua finché i solidi non si rifacevano. Lo studio (§ 1.4) chiede uno scafo che
i colpi consumano, l'affondare, la stiva che diventa un relitto da frugare, e il danno fra viandanti solo con `pvp` (§ 5). T437 (ADR-0224)
ha fatto della fisica dati entro i tetti del kernel che il Fisico scrive: il galleggiamento e l'affondare sono due di quei dati.

## Decisione

1. **Lo scafo** è `hull` (0-100) nello stato del veicolo (`VehicleState.hull`, un veicolo nuovo è intero, `saneVehicle` lo tiene nei
   limiti); il salvataggio lo tiene quando non è intero (`state.json → vehicles[].hull`). **Un colpo** lo consuma: `world.vehicle_damage(id,
   amount)` (al più `MAX_BLOW` = 100 per chiamata, diviso per la robustezza; negativo lo ripara; dice a Lua quanto resta, `nil` se il colpo
   non è preso) e l'effetto `destroy` (o `world.break_entity`) su un veicolo, che lo porta a zero qualunque sia la robustezza. **L'urto non
   colpisce mai.** Chi è a bordo sente il colpo, una volta ogni tanto.
2. **Il galleggiamento e l'affondare sono dati del Fisico** entro i tetti del kernel (`VEHICLE_LIMITS`): `vehicle.toughness` (0,25-4, 1 se
   non detto: un colpo toglie il suo valore diviso per questo) e `vehicle.sink` (2-30 secondi, 6 se non detto: quanto ci mette ad andare
   giù). La Fucina li chiede al Fisico per ogni veicolo (`vehicle_toughness`, `vehicle_sink`, `vehicleLine`), `vehicleFor` li tiene nei
   limiti, il validatore rifiuta ciò che ne esce. **Uno scafo danneggiato imbarca acqua**: fa la parte `hullPace` della sua andatura
   (`LEAKING_PACE` 0,4 a scafo finito, tutta a scafo intero), moltiplicata alla spinta di `vehicleStep`.
3. **A zero il veicolo lascia il relitto** (`wreckVehicle`, mai in uno specchio): il timone si lascia («Lo scafo cede: la barca
   affonda.»; su un carro «Il carro si sfascia.», nel vuoto «La capsula si spezza.»), chi è in sella scende, chi era sul ponte resta dov'è e,
   senza più il ponte sotto, nuota (o sta a terra). Ciò che portava va nel relitto: la stiva (il `container` del veicolo, riempito dal suo
   bottino se mai aperto) e ciò che giaceva sul ponte (`thingsAboard`: un oggetto com'era, una cosa che si prende come sé stessa col suo
   contenitore, come prenderla, ADR-0168; di ogni altra ciò che conteneva). Il veicolo se ne va per sempre: la sua origine resta consumata,
   il suo luogo non lo rifà (anche se era all'ormeggio, ADR-0244); una capsula di un approdo la rifà il kernel come sempre (ADR-0234).
4. **Il relitto** è una cosa del modulo del seme `object.wreck` («Relitto», un contenitore, non solido: non chiude mai una via, regola 10;
   fuori dal catalogo del Cartografo), con l'aspetto del veicolo che era (`formFor` del suo modulo e della sua origine, girato come andava;
   il generico del suo modulo se quello non c'è più) e il componente `wreck` (`of`, `vessel`, `water`, `sink`, `left`) che solo il kernel
   scrive. **Sull'acqua va giù** in `sink` secondi (`wreckHeight`, più in fretta verso la fine; `restsAt` lo disegna, il renderer lo
   inclina di `WRECK_LIST`): dove il mondo ha un fondale (il rilievo vero, ADR-0259) si posa sul fondale (`below`) e si raggiunge
   immergendosi (ADR-0323); dove non lo ha resta sotto la superficie con fuori solo le punte (`WRECK_SHOWS`) e si fruga nuotandoci sopra.
   A terra e nel vuoto resta dove si è sfasciato. Si fruga con E («Fruga»): il contenitore, al più `MAX_WRECK_SLOTS` caselle. Origine
   `wreck:<origine del veicolo>`.
5. **Non è di un luogo**, come i veicoli: il salvataggio lo tiene in `world/state.json → wrecks` (il modulo e l'origine del veicolo, il
   posto, il verso, l'acqua, il fondale; al più `MAX_WRECKS`, i più recenti; `readWrecks` senza fidarsi), il contenitore per origine come
   ogni contenitore; tornato, giace già giù. Senza il modulo `object.wreck` la voce aspetta nel salvataggio.
6. **In molti** (§ 5 dello studio): un colpo su un veicolo su cui sta, siede o al cui timone è un altro viandante lo prende solo una
   partita con `pvp` (`mayHarmVehicle`); chi agisce può rompere il suo, o quello di nessuno. Il server affonda; ai client esce di un relitto
   solo `water`, `sink` e `left` a mezzi secondi (`ENTITY_PARTS`, `shownWreck`), che lo specchio legge senza fidarsi (`readWreckView`) e
   porta avanti fra due parole del server (`wreckTick`). Voce V-056.

## Alternative scartate

- **Il veicolo che affonda resta un veicolo** (uno stato `sinking` con il ponte che scende): ogni parte del veicolo (ponte, solidi,
  timone, salvataggio, specchio) avrebbe dovuto saperlo, per pochi secondi; il relitto subito al suo posto, con l'aspetto del veicolo, dà
  la stessa scena con una cosa nuova sola.
- **Il relitto come cosa spostata** (`moved`, ADR-0168): il suo aspetto è del veicolo, non del suo modulo, e il seme della forma vi si
  sarebbe confuso; un elenco suo è più chiaro.
- **Il relitto solido**: dividerebbe un luogo sul fondale o in un canale stretto (regola 10).
- **Un effetto nuovo `damage`**: lo studio chiede `world.vehicle_damage` e `destroy`; un effetto in più è dei moduli che lo vorranno.

## Conseguenze

- Kernel `0.13.16` (nato come 0.13.15, già preso da ADR-0332): aggiuntivo (un campo dello stato del veicolo, due del manifest, un elenco del salvataggio, un'API di Lua, un componente,
  una parte del filo); gli universi della `0.13` restano buoni.
- `world.vehicle_damage` in `Host`, `prelude.lua`, `LUA_API`, il prompt dell'Ingegnere e `AGENTS.md`; `hull` in `world.vehicle(id)`.
- Il cannone del reame di T278 trova un bersaglio; il suono del colpo resta senza evento (la X di T183).
- Non fatto: gli NPC a bordo (non ce ne sono), il relitto che si svuota col tempo, il recupero del relitto.
- Sicurezza: V-056 (`tests/sicurezza/affondare.test.ts`).
