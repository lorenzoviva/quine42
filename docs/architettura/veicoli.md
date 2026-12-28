# Il veicolo

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **La regola 10 per intero, i veicoli e ciò che porta un corpo**, col suo «come» (il cammino e la rete in [`#rete`](rete.md); il nucleo, [`AGENTS.md`](../../AGENTS.md#regole-inviolabili), ne tiene la norma): Ciò che sembra un veicolo si guida (ADR-0244): una cosa del mondo il cui nome dice un mezzo (una barca, una chiatta, un carro, un motorino; la capsula solo nel vuoto) ha `vehicle`, la Fucina lo scrive e il validatore dei moduli forgiati lo vuole; nasce solo dove si muove (`vehicleSpot`), o non nasce; ciò che ne ha solo l'aspetto lo dice il nome (un relitto, un modellino); e si disegna come ciò che è (ADR-0290): un veicolo del Concilio indossa solo un modello della classe del suo mezzo, sull'acqua `vessel` coi controlli dello scafo, mai un edificio in cui si entra (`vehicleWears`), o il generico della classe finché lo Scultore non lo rifà; dove il ponte non tiene un corpo (un motorino, una bicicletta) chi sale va in sella, portato dal mezzo, e lo guida (ADR-0300, ADR-0451). Ciò che porta un corpo (`carrier`, ADR-0298: appeso, in sella, un vagone) lo porta solo dove un corpo di quel tipo sta e per una strada che può fare, la propria catena esclusa; altrimenti lo lascia dov'era.
- **Una primitiva, non una barca** (ADR-0227, T439, kernel 0.10.3): un'entità il cui manifest dice `vehicle` (`medium` `water`, `land` o `void`,
  `speed`, `accel`, `turn`, `draught`) porta chi sta sul suo ponte; il Concilio ne fa barche e carri, il kernel le capsule del vuoto (T448). Le funzioni
  pure in `src/kernel/vehicle.ts`: `vehicleSpecOf` legge il manifest entro `VEHICLE_LIMITS` (velocità 0,5-8 caselle al secondo,
  accelerazione 0,2-4, giro 0,2-2 rad/s; `void` da T448), `vehicleSpecErrors` è ciò che il validatore rifiuta
  (anche un veicolo che è qualcuno o si prende), `carries` dice se una casella regge lo scafo (l'acqua che si nuota, solo quella profonda per un
  `draught: deep`; ciò che si cammina per un carro; il vuoto solo, per una capsula). Sui fiumi dell'idrografia uno scafo basso galleggia solo
  dove il letto sta `DEEP_WATER` sotto il pelo (un fiume largo 4 o più), mai su un ruscello, e la corrente del fiume lo porta a valle
  (`shallowRiverAt`, `hydroCurrentAt`, T705, ADR-0383). Lo stato è il componente `vehicle` (`heading` = lo `yaw` della forma, `speed`, `turn`,
  `thrust`, `steer`, `power`, `anchored`, `helm`, `bumped`), scritto solo dal kernel e riparato a ogni lettura (`saneVehicle`).
- **Il ponte** (`Kernel.deckAt`): i pavimenti della forma del veicolo (le `decks`, rifatte con i solidi in `rebuildSolids`) alla quota dei piedi,
  o, finché la forma non c'è o se il veicolo non è solido, il disco del suo corpo. **La linea di galleggiamento** è `waterline="N"` sulla radice
  del programma (`waterlineOf`, 1-40 voxel): la forma si posa N voxel sotto la superficie come una cantina (`Form.base`, ADR-0091) ma senza
  suolo, e il suo pavimento entro un gradino sopra la base si raggiunge dall'acqua e dalla riva. Sul ponte non si nuota (`swimsAt`), l'acqua
  sotto non conta per il corpo (`bodyFree`, `freeReal`: anche chi è troppo carico ci cammina sopra l'acqua profonda), il salto ci atterra come
  sulla terra, e ciò che vi giace si disegna sul ponte (`restsAt`). La barca dei test è `tests/fixtures/barca-prova.xml` (scafo sotto 6 voxel,
  ponte 3 sopra l'acqua, parapetto basso, albero).
- **Il moto** (`vehicleTick`, nel tick prima di `rebuildSolids`, mai in uno specchio): per ogni veicolo il timone dà `thrust` e `steer`
  (`helmOrders`, sotto) o li ha dati Lua; `vehicleStep` integra l'abbrivio entro
  l'accelerazione (indietro a metà, l'ancora frena tre volte più in fretta) e il giro (a riposo un terzo, `TURN_AT_REST`); lo scafo prova la
  posa nuova, poi solo il giro, poi solo l'andare (`hullFits`: ogni punto dello scafo, `hullPoints` sulle colonne della forma ogni quarto di
  casella e i bordi o `discPoints`, su ciò che lo porta e fuori dal piede dei solidi e dallo scafo intero degli altri veicoli; ciò che sta sotto la
  superficie, la cassa affondata sul fondale o il barile in una cantina, passa sotto la chiglia se la sua cima non arriva più su di lei: sotto
  il pelo dell'acqua `KEEL` mezza casella per uno scafo basso, una per uno profondo, a terra nulla, `underKeel`, T540). Fermato perde
  l'abbrivio e dice `bumped`; chi tiene il timone sente «Lo scafo urta e si ferma.» una volta finché preme lì (`BUMP_EVERY`), e il bus dice
  `vehicle:bumped`. Poi i solidi si rifanno e **chi era sul ponte va con lui** (`carryAboard`): i viandanti (`wanderersAboard`; da T442 anche chi gioca da
  un suo client, spostato sul suo tappeto, `shiftWanderer`) con la stessa rototraslazione (`carried`) se il corpo può stare lì (lo decide il mondo dove il ponte arriva, mai il veicolo sotto i piedi: `withoutSolids`, ADR-0413), il salto in corso con loro; le cose che vi giacciono (`thingsAboard`: non
  persone, animali, edifici, altri veicoli) col loro verso, e il loro luogo diventa quello sotto di loro. Nessuno a bordo: l'ancora si getta da sé.
- **I tasti del timone dicono dove andare** (ADR-0357, T677, kernel 0.13.40): come quando si cammina, la direzione del mondo dei tasti premuti (anche in diagonale; `Input.isHeld` gira lo schermo con la camera, e così arriva al server il messaggio `keys`) è la rotta: `helmOrders(held, heading)` gira la prua verso di lei (`steer` pieno oltre `HELM_EASE`, 0,35 rad, poi sempre meno, mai oltre) e spinge avanti al coseno dell'angolo, almeno `HELM_TURN_WAY` (metà) mentre la rotta è di lato; da fermo, oltre `HELM_BEHIND` (120°), la rotta è dietro e lo scafo va indietro mentre la prua le gira incontro; va indietro anche quando la prua ha urtato e deve ancora girare (la prua sulla riva e la rotta di lato), e andando indietro continua finché la rotta non è entro `HELM_KEEP` (45°) dalla prua; una poppa che urta torna avanti, chi va già avanti gira andando avanti (`helmOrders(held, v)` legge verso, abbrivio, ultimi ordini e `bumped`). Prima su spingeva avanti e sinistra girava la prua alla sua sinistra, qualunque verso avesse: con la prua verso la camera o la camera girata ogni tasto sembrava invertito (lo slittino di `neapolis` nella run 4). **La spinta di chi governa**: con un timoniere `vehicleStep` usa almeno `HELM_POWER` (0,4) della `power` di Lua, così un modulo che la tiene a 0 (il barchino di `thalassa`, ormeggiato dal suo Lua) non lascia uno scafo che gira soltanto; senza timoniere la `power` vale com'è, e l'ancora ferma sempre. `thrust` e `steer` restano relativi alla prua per Lua. `tests/veicolo.test.ts`.
- **Il timone e l'ancora**: dal menu del veicolo (`vehicleActions`, solo sul ponte; da T442 anche in uno specchio, che manda la scelta al server: «Prendi il timone», «Lascia il
  timone», «Getta l'ancora», «Leva l'ancora»; su un carro la guida e il freno, `VEHICLE_WORDS`). E apre il menu del veicolo a chi è sul ponte
  senza altro davanti e sempre al timone; Spazio al timone fa lo stesso (`jump` rifiuta). Prendere il timone leva l'ancora; chi lo tiene non
  cammina (`HELM_STILLS`, `core.movement` saltato) e guarda dove guarda la prua (`facingOf`); lo lascia dal menu, o scendendo, saltando,
  morendo, uscendo (`letGoHelm`).
- **Non è di un luogo** (come `moved`, ADR-0168): `spawnModuleEntity` gli dà un'origine (`freshOrigin` se non ne ha), lo toglie al suo luogo
  (niente `chunk`) e mette l'origine in `consumed`; al più `MAX_VEHICLES` (32), oltre un veicolo di un luogo è una cosa del luogo e Lua non ne fa.
  Il salvataggio: `world/state.json → vehicles` (`vehiclesToSave`: modulo, origine, x, y, verso, ancora; `restoreVehicles` al caricamento, letto con
  `readVehicles`; un modulo che non c'è aspetta nel salvataggio). La Genesi li toglie. La stiva (il `container` del modulo) si salva per origine come ogni contenitore, e lo scafo quando non è intero (`hull`, T444); ciò che giace sul ponte no. Il catalogo del Concilio non offre i veicoli (`catalog`); quello del piano
  di un luogo sì, dove si muovono (`catalogFor`, T487, sotto).
- **I veicoli del Concilio** (ADR-0244, T487, kernel 0.10.20): **ciò che sembra un veicolo si guida**, la sorella della regola 10. **Che cosa
- **Un veicolo si disegna come ciò che è** (ADR-0290, T573, kernel 0.12.2): il «Gozzo tirato a secco» di `neapolis`, nato prima di T487 come cosa di classe `structure` e scolpito come una casa, aveva preso `vehicle` dalla riparazione tenendo la casa, e la rigenerazione a1 l'aveva riscolpito arredato: nella run 3 si guidava un palazzo. Un veicolo del Concilio indossa solo un modello della classe del suo mezzo (uno scritto a mano ciò che il suo autore gli dà; `vehicleWears`, `vehicleClassFor` in `src/kernel/vehicleclaim.ts`: sull'acqua `vessel`, il cui scafo lo Scultore delle navi controlla; su terra `landcraft`, ADR-0453; nel vuoto mai `structure` né `building`): il kernel non gli fa indossare un modello di un'altra classe che la libreria ha sotto il suo id (`Kernel.wears` in `formFor` e nel ricarico del modello atteso), veste il generico della classe; il `ModelDirector` lo chiede di nuovo allo Scultore sotto lo stesso id con la classe del mezzo, e la rigenerazione dei modelli fa lo stesso (`Wearer.vehicle`, `requestOf`, `regeneratedEntry`, niente interno); la riparazione all'avvio dà la classe del mezzo a ogni veicolo del Concilio (`repairVehicleClaims → reclassed`, il commit «riparazione: si disegnano come mezzi …»), anche a una barca riparata ora col modello scolpito; la Fucina la scrive per ogni mezzo e il validatore dei moduli forgiati rifiuta un veicolo di un'altra classe. Il riuso non scambiava classi (`model.reuse` offre la stessa classe, `vessel` non è fra quelle che presta). Il censimento: `lab/scripts/veicoli-finti.ts -- <universo> --classi`; `tests/veicolo-classe.test.ts`.
  si presenta come un veicolo** (`src/kernel/vehicleclaim.ts`): una cosa del mondo (`kind: entity`, senza persona) il cui nome comincia, dopo
  articoli e aggettivi che vanno davanti (`LEAD`), con un nome di mezzo dell'italiano (`IT_HEADS`: barca, chiatta, zattera, canoa, gondola,
  battello, nave, veliero, scialuppa…; carro, carretto, carrozza, calesse, slitta…; capsula, navetta) o lo ha nelle prime parole in inglese
  (`EN_WORDS`, prima di «of», «with»…), o con un tag `veicolo`/`vehicle` e un altro che dice il mezzo (`vehicleMediumIn`). Il vuoto solo in un
  mondo del vuoto (`worldMedia`). Mai ciò che il nome dice decorazione (`NOT_A_RIDE`: relitto, arenata, in secca, in bottiglia, modellino,
  giocattolo, dipinto, insegna, rotto; wreck, model, toy…), né ciò che va su rotaia o vola, né una parola che comincia come un mezzo
  (barcaiolo, carrozzeria). **La Fucina** (`forge.ts`): il concetto ha `vehicle` (`water|land|void|none`), il Fisico per un veicolo
  `vehicle_speed`, `vehicle_accel`, `vehicle_turn`, `draught` (`vehicleLine`); `conceptMedium` è il mezzo del Narratore se il mondo lo ha,
  altrimenti quello del nome; `assembleManifest` scrive `vehicle` (`vehicleFor`: i numeri del Fisico dentro `VEHICLE_LIMITS`, o quelli del
  mezzo, `MEDIUM_DEFAULTS`; il pescaggio solo sull'acqua, basso se non detto profondo), solido, non spinto, mai `takeable`, e sull'acqua la
  classe `vessel`. Il Narratore che dice `none` a un nome di mezzo torna una volta col motivo (`vehicleRefusal`), poi `ForgeRejected` del
  Narratore; `validateForged` rifiuta con `vehicleClaimErrors` (non `parseManifest`, che legge anche il disco). **Il piano**: `catalogFor(ch)`
  aggiunge i veicoli del Concilio (`COUNCIL_ORIGINS`; non quelli scritti a mano né la capsula del seme) che stanno nella bozza del luogo (`vehicleSpotIn` sulla `draft`), col tipo
  `vehicle`, finché il mondo ne ha meno di `MAX_VEHICLES` (`vehicleCount`: nel mondo e in attesa nel salvataggio); il prompt del Cartografo
  lo dice solo allora; `validatePlan(…, vehicles)` ne tiene uno per luogo (da T678 `PLACE_RIDES`, tre: sotto); i modelli locali lo mettono a parte (`ride`). **Dove nasce**
  (`vehicleSpot`, puro): i centri ogni mezza casella e i due versi (prua verso +y o +x), la scatola della classe alla taglia (`vehicleBox`,
  `tilesOf`) con `SPOT_MARGIN` attorno tutta su ciò che lo porta (`carries`) e dentro il luogo; prima dove una casella dello scafo è entro
  `BOARD_REACH` da una che si cammina (una distanza a 8 vicini), poi la più vicina alla casella del piano, poi la prima in ordine di
  lettura. `placeVehicle` (in `applyPlan`, che estrae comunque la casella del piano perché il resto non cambi, e in `forgeForChunk`): niente in
  uno specchio, con l'origine già consumata o già nel mondo, oltre `MAX_VEHICLES` o senza un posto; altrimenti `spawnModuleEntity` e il verso
  del posto (`vehicle:placed` sul bus). **L'ormeggio** (`berths`: luogo, origine, posto, verso): appena posato è del suo luogo, l'origine non
  consumata, non salvato (`vehiclesToSave`); `unloadChunk` lo toglie se è ancora all'ormeggio (`atBerth`: lì, col verso di allora,
  all'ancora, nessuno al timone né a bordo) e il luogo lo rimette quando torna; il primo spostamento (`vehicleTick`) lo stacca
  (`leaveBerth`: l'origine consumata, il salvataggio lo tiene). **La riparazione** (`repairVehicleClaims`, puro, chiamato da `boot` dopo
  `applyFiles`, `Kernel.repairVehicleClaims`): i manifest con un'`origin` del Concilio (`COUNCIL_ORIGINS`), senza `vehicle`, non `takeable`, che
  si presentano come veicoli prendono `vehicleFor(medium)`, `solid: true`, `pushable: false`, niente `vel`; la classe `vessel` sull'acqua solo
  se il modello non è nell'indice né in `models/`; un commit del kernel «riparazione: si guidano …», mai in uno specchio, nel banco o in un
  universo di sola lettura. `lab/scripts/veicoli-finti.ts` lo dice di un universo sul disco. `tests/veicoli-concilio.test.ts`.
- **La sella e il motorino** (ADR-0300, T512, kernel 0.12.12): il motorino di `neapolis` (run 2 della beta) era un mobile: «Monta e accendi»
  dava uno stato di velocità e lo lasciava in seconda fila. Due cause: il nome non era fra le parole dei mezzi, e il modulo è scritto a mano dal
  banco degli universi cloud (`lab/banco/universi-cloud`), senza `origin`, che la riparazione lascia. **Le parole**: in `IT_HEADS` e
  `EN_WORDS` di terra ciò che va sulle sue ruote col motore o coi pedali (motorino, scooter, ciclomotore, moto, bicicletta, triciclo, monopattino,
  auto, furgone, camion, taxi, jeep, trattore; scooter, moped, motorbike, bicycle, car ma non dopo rail/cable/tram/mine/street, van, truck…),
  così la Fucina e il validatore dei moduli forgiati lo trattano come la chiatta. **La riparazione del banco**: `BENCH_RIDES` (in
  `vehicleclaim.ts`) nomina per universo e modulo i pochi veicoli finti del banco (oggi il solo `obj.motorino` di `neapolis`): senza
  `origin` e col nome di allora prendono `vehicle` coi numeri di ciò che sono (velocità 5, abbrivio 2,5, giro 1,6) e perdono le azioni che
  fingevano la corsa (`monta`, `smonta`); il banco lo dice da sé (il manifest con `vehicle`, il Lua con la sola miscela), così un'installazione
  nuova non ripara niente. **La sella** (`Kernel.controlsOf`, `controls` in `seats.ts`): un veicolo sul cui ponte non sta un corpo in nessun punto (`boardingSpot` senza
  distanza, `deckHolds`: il motorino è largo 4-6 voxel su 20) porta chi sale sul suo **posto di guida** (ADR-0451, [`pose.md`](pose.md); fino al
  kernel 0.14.70 in piedi in cima alla forma, che in un'auto è il tetto): «Sali» (`boardDeck`, entro `BOARD_REACH` dal suo mezzo, `saddleNear`) lo mette a
  cavalcioni di ciò che in cima è stretto, a cassetta, o dentro con le spalle al tetto, dove dice il modello se lo dice (`area="saddle"`, `"driver"`), e gli dà
  il timone; `aboard()` dice il veicolo che porta in sella, così il menu è quello della guida e
  `driveVehicle` tiene il timone; `carryAboard` lo salta, `carryTick` lo porta. «Scendi» (`leaveDeck`) lascia la guida e la sella e posa
  accanto dove il corpo sta, o, senza posto, dove si è (mai trattenuti); la voce «Scendi» di `carryActions` tace per un veicolo, ne basta una.
  Una sella tiene un corpo solo (occupata se porta un viandante, in uno specchio un `remote`). In molti come «portato da»: l'azione del
  viandante che agisce, il server porta, lo specchio mostra, i tasti col messaggio `keys`. `tests/motorino.test.ts` (la riparazione di una
  copia di `neapolis`, la sella, la guida, l'acqua che ferma le ruote), `tests/motorino-molti.test.ts` (Anna dal suo client, Bruno che non sale
  su una sella presa).
- **I mezzi della sua ambientazione e i parcheggiati** (ADR-0364, T678, kernel 0.13.46): nella run 4 della beta ogni libreria aveva 0-1 veicoli
  (`neapolis` lo slittino) e il compositore ne metteva uno in metà degli abitati. **I mezzi di un'ambientazione** (`src/kernel/rides.ts`,
  puro; i dati in `world.settings → rides`, ADR-0443: ogni universo ha i suoi, scritti dall'Artista alla Genesi, ADR-0460; il seme è il punto di partenza e il ripiego): `SETTING_RIDES` per ognuno dei sette temi della Genesi (moderno: motorino, moto, bicicletta, utilitaria, barca; medievale: carretto,
  carro, barca; steampunk: carrozza, velocipede, carretto, battello; futuristico: scooter, moto, taxi, motoscafo; western: carro, calesse,
  diligenza, barca; pirati: scialuppa, gozzo, carretto; spazio: navetta, solo nel vuoto, e rover), al più `RIDES_FLOOR` (6), uno solo con `line`, che porta la gente lungo le strade maestre, mai su rotaia (ciò che corre su una linea lo dice il suo tipo di rete, ADR-0420) né
  in volo; un tema scritto a mano `own-land` e `own-water`, che il Narratore nomina (`settingRides`, `Kernel.settingRides`). Ognuno ha la
  richiesta alla Fucina, che comincia col nome del mezzo nella lingua del mondo (anche i modelli locali lo chiamano così e gli danno
  `vehicle`: le parole nuove `velocipede`, `rover`, `fuoristrada` in `IT_HEADS` ed `EN_WORDS`), e le parole che lo riconoscono nelle prime
  parole del nome di un veicolo del Concilio dello stesso mezzo (`isRide`, `ridesLacking`). **La Genesi**: con un tema dell'elenco il kernel
  aggiunge al cast i primi `GENESIS_RIDES` (3) che il cast non chiede già (`asksRide`, `planGenesis`); con un tema scritto a mano anche,
  se l'Artista ne ha scritto i mezzi; se no il prompt del cast ne chiede due del suo tempo. **L'arricchimento**: il genere `rides` del direttore della libreria (`LibraryState.rides`,
  `ridesWanted` alla manopola `entities`, `ridesLacking`), una mancanza per mezzo nell'ordine dell'ambientazione, prima delle cose;
  `Kernel.growRides` con la Fucina (`forge.concept`, `rhythmLeft('rides')` entro `ai.maxForges`), vera solo se arriva un veicolo; il generatore
  (`--rigenera libreria`) senza tetto. **Quanti in un luogo** (`ridesWanted` in `compose.ts`): uno dove la gente vive, in un porto e sulle
  strade larghe di città; +1 sulle strade larghe (`ComposeEnvironment.street`: `Kernel.wideStreets`, l'ambiente dice `street` più largo di una
  casella, o i sentieri del mondo sono strade e l'ambiente è abitato), +1 nel centro della sua terra (`ComposeInput.centre`: il principio, il
  centro della regione), +1 ogni tanto in un abitato (`EXTRA_RIDE`, 0,35); al più `PLACE_RIDES` (3, `vehicleclaim.ts`), quanti ne tiene
  `validatePlan`; per peso fra quelli che `Kernel.ridesFor` dice capaci di muoversi nella bozza (senza guardare quanti ne ha il mondo, così il
  piano è lo stesso su ogni kernel), diversi finché ce ne sono, in un porto prima una barca. **Dove parcheggia** (`vehicleSpot` con
  `SpotGround.taken`, `street`, `way`; `Kernel.parkingGround` sul luogo steso, mai sulla bozza; mai sui binari né sulla banchina di una sede): fuori dalla scatola degli altri veicoli
  (`spotTiles`) e dalle cose solide del luogo; un mezzo di terra anche fuori dai lotti (pavimento, muri, porte e la soglia), dal lotto del
  blocco e dal bordo dei varchi; prima, fra i posti da cui si sale, la carreggiata lungo di essa e contro il marciapiede, poi con due ruote sul
  marciapiede dove la strada è stretta, poi lungo la carreggiata comunque, poi il marciapiede (il codice che l'ambiente dice, o quello del mondo il cui nome lo dice, anche se è il codice dei
  sentieri), poi il più vicino (`parking`); e il primo che lascia **la via intera** (`keepsWay` sulla rete del luogo, `network.reach`: ogni parte resta una).
  Da ADR-0453 mai dove chiude la strada a un altro mezzo: accanto, da un lato e per tutta la sua lunghezza e una casella oltre, restano `PASSAGE` (2,5) caselle; da ADR-0461 mai su una strada maestra (ci passa la linea), se non sulle strisce di sosta che ha; né dove non sarebbe potuto entrare
  (`outWays`: dal suo posto si arriva al bordo del luogo per caselle larghe quanto lui). Ogni cosa solida conta per quanto è larga (`standsWithin`). Dove non c'è posto, non nasce.
  **Il tetto**: `MAX_PARKED` (64) i veicoli all'ormeggio, a parte dai `MAX_VEHICLES` di nessun luogo (`parkedCount`, `vehicleCount` senza i
  parcheggiati, `spawnModuleEntity` con `parking`); oltre non nasce. Misure: `lab/scripts/veicoli-libreria.ts -- universes/<nome> [--raggio 6]
  [--forgia]` (con `--forgia`, su una copia, i modelli locali forgiano i mezzi che mancano e li committano nella copia).
  `tests/veicoli-ambientazione.test.ts`, `tests/via-sola.test.ts`.
- **Lo scafo, l'affondare e il relitto** (ADR-0333, T444, kernel 0.13.16; `src/kernel/wreck.ts`): **lo scafo** è `hull` (0-100) nel componente
  `vehicle`, intero alla nascita, salvato quando non lo è; **un colpo** lo consuma: `world.vehicle_damage(id, amount)` (al più `MAX_BLOW` a
  chiamata, diviso per la robustezza; negativo ripara; dice a Lua quanto resta, `nil` se non è preso) e l'effetto `destroy` o
  `world.break_entity` su un veicolo (`breakEntity` → `damageVehicle` intero, qualunque robustezza); l'urto mai. Chi è a bordo sente «Lo scafo è
  colpito e scricchiola.» (una volta ogni `BUMP_EVERY`). **I dati del Fisico** (ADR-0224): `vehicle.toughness` (0,25-4, 1) e `vehicle.sink`
  (2-30 s, 6) entro `VEHICLE_LIMITS`, dalla Fucina (`vehicle_toughness`, `vehicle_sink`, `vehicleLine`, `vehicleFor`); **uno scafo
  danneggiato imbarca acqua**: `hullPace` (da `LEAKING_PACE` 0,4 a 1) moltiplica la spinta di `vehicleStep`. **A zero** (`wreckVehicle`, mai in
  uno specchio): il timone lasciato con «Lo scafo cede: la barca affonda.» (su terra: «Il mezzo si sfascia.», capsula: «La capsula si spezza.»),
  detto a chi è a bordo, chi è in sella scende; chi era sul ponte resta dov'è e, senza ponte, nuota. La stiva (riempita dal bottino se mai
  aperta) e ciò che giaceva sul ponte (`thingsAboard` → `cargoOf`: un oggetto com'era, una cosa che si prende come sé stessa col suo
  contenitore, di ogni altra il contenuto) vanno nel relitto (al più `MAX_WRECK_SLOTS`); il veicolo esce per sempre (origine consumata, tolto
  dall'ormeggio; una capsula d'approdo la rifà `dockCapsules`). **Il relitto** (`spawnWreck`): il modulo del seme `object.wreck` («Relitto»,
  contenitore, non solido, fuori dal catalogo del Cartografo), origine `wreck:<origine del veicolo>`, la forma del veicolo (`formFor` del suo
  modulo e della sua origine, girata come andava), il componente `wreck {of, vessel, water, sink, left}` che solo il kernel scrive. Sull'acqua
  va giù in `sink` secondi (`wreckTick`, `wreckHeight` in `restsAt`, più in fretta alla fine; il renderer lo inclina di `WRECK_LIST`): sul fondale
  dove il mondo ne ha uno (`hasBedAt`, `below`, si raggiunge immergendosi, ADR-0323), altrimenti sotto la superficie con fuori le punte
  (`sunk` + l'altezza della forma − `WRECK_SHOWS`), frugato nuotandoci sopra. A terra e nel vuoto resta dove si è sfasciato, inclinato. Il menu dice
  «Fruga» (`apri`), senza le azioni del modello della nave (le vele sono andate con lei). Il salvataggio: `world/state.json → wrecks` (`wrecksToSave`, `restoreWrecks`, `readWrecks`, al più `MAX_WRECKS`), il
  contenitore per origine; tornato giace già giù; senza il modulo la voce aspetta. **In molti** (V-056): un colpo su un veicolo su cui sta, siede
  o governa un altro viandante solo con `pvp` (`mayHarmVehicle`; «Qualcuno è a bordo: lo scafo non si tocca.» a chi agisce); ai client del relitto
  solo `water`, `sink`, `left` a mezzi secondi (`ENTITY_PARTS`, `shownWreck`), letti con `readWreckView` e portati avanti da `wreckTick` nello
  specchio. `tests/affondare.test.ts`, `tests/sicurezza/affondare.test.ts`.
- **Lua** (V-045): `world.vehicle(id)` (una copia, con `aboard` e `helm` come corpi e `hull`, T444), `world.vehicle_set(id, t)` (`power` 0…1; `thrust` e `steer`
  −1…1 solo senza timoniere; `anchored`; `helm` a un viandante sul ponte, in silenzio se non può, o `false`), `world.vehicle_of(id)`. La `pos` e
  il `vehicle` di un veicolo arrivano a Lua come copie, `vehicle` non si scrive né nasce da `ecs.spawn`. `mech.barca` di T183 è il vento sulla
  vela, senza sedile a mano.
- **Lo Scultore delle navi** (ADR-0228, T440, kernel 0.10.4): la classe `vessel` ha scatole lunghe sue (`VESSEL_TILES` in
  `src/mj/classes.ts`: Media la scialuppa 1 × 2,5 × 1, Grande la barca a vela 2,5 × 6 × 4, sua taglia, Enorme il brigantino 4 × 10 × 6,
  Gargantuesca il galeone 6 × 16 × 9; Minuscola e Piccola il modellino e la canoa) a `VESSEL_VPT` (16) a ogni taglia; una voce non scrive la
  densità (`modelSize`), `vptOf` la legge. Il generico del seme è `universe/models/vessel.xml`. Ciò che il kernel legge di una nave sta in
  `src/mj/vessel.ts`: le aree su ogni strato (`columnAreasOf`, una casella di ogni area che vi ha una cella: `helm`, `boarding`, `hold`;
  per una forma `formDeckAreas`), lo scafo alla linea (lo strato `waterline - 1`, il mare allagato dal bordo: ciò che non raggiunge è scafo),
  lungo, largo, la prua (l'ottavo davanti), il ponte dall'imbarco (`surfaces`: asciutto, un gradino alla volta, la testa libera), quanto ne sta
  sopra lo scafo, il timone accanto (`measureVessel`). I controlli (`vesselErrors`, `VESSEL_LEAST`) sono nei controlli dello Scultore
  (`checkProgram` → `vesselNotes`): la linea sulla radice, lo scafo chiuso lungo il doppio con la prua che si stringe; dalla Media in su
  (`carriesPeople`) l'imbarco, mezza casella² di ponte, metà sopra lo scafo, il timone sul ponte. Una nave è della categoria delle strutture
  (lo Scultore più forte, una revisione) ma non cresce a regole: un programma per taglia. La sezione «Vessels» del prompt dice come, la richiesta
  i numeri (`vesselLine`). Offline `mockVesselProgram` (`src/kernel/ai/mockVessel.ts`) scrive una barca per la scatola chiesta (aperta fino
  alla Media; dalla Grande ponte, parapetto, varco dell'imbarco, timone a poppa, stiva, uno-tre alberi con le vele come azioni `furl`/`hoist`).
  **Il timone dov'è**: con l'area `helm` nella forma si prende solo entro `HELM_REACH` (1,5 caselle) da una sua casella (`nearHelm`, anche da
  Lua); il menu lo mostra spento con «Il timone è più in là.» Senza l'area, da ovunque sul ponte. Il banco: `lab/scripts/banco-navi.ts`,
  `lab/banco/navi/`; nel laboratorio 3D il gruppo «Navi alle taglie». I test: `tests/navi.test.ts`.
- **La carrozza** (ADR-0420, T770, kernel 0.14.36): ogni mezzo su rotaia del Concilio ha la classe `railcar` (`vehicleClassFor`, `vehicleWears`), 1,5 × 3,5 × 2
  caselle a 20 voxel: la più lunga, a quella larghezza, i cui spigoli non escono dai due di binario sulla curva più stretta (`railcarFits`); alla
  Media il carrello di una miniera. La generica del seme è `universe/models/railcar.xml`, un pianale aperto di ferro e assi che vale in ogni
  tempo con dei binari. La scolpisce il Carrozziere (la sezione «Railcars», la riga dei numeri `railcarLine`), e `checkProgram` la misura coi
  cancelletti aperti (`measureRailcar`, `railcarErrors`, `src/kernel/railcar.ts`): dalla Grande in su il pianale, alto un passo del corpo (un quinto
  di casella), si raggiunge a piedi da tutti e due i fianchi e ha 1,2 caselle² per il mezzo di un corpo, con una persona di altezza libera;
  niente aria sotto (chi sta a terra vi camminerebbe dentro); la scatola piena al 90 % lungo il binario (la carrozza dopo si aggancia lì) e larga
  almeno 1,4 (il vuoto dalla banchina non oltre `SILL`); al più un terzo del pianale sotto un tetto; `open` vuole `close`. Quella di una linea **sotto il suolo** è alta al più
  1,25 caselle, la volta della galleria (ADR-0464, T851: `RAILCAR_ROOM.low`, `SculptRequest.low`, `classFor`): niente tetto né pali, e dalla libreria se ne prende solo una che ci sta (`lowEnough`). Chi la chiede e che cosa le
  si chiede: [`reti-del-mondo.md`](reti-del-mondo.md#ciò-che-corre-su-una-linea).
- **Un veicolo su un altro piano del suolo** (ADR-0464, T851, kernel 0.14.86): il binario può stare in una galleria (`vehicle.layer`, `under` o `deep`, scritto solo dal kernel per una corsa di linea) o su un impalcato. Allora la sua
  forma è `apart`, in un indice a parte dei solidi (`apartForms`): chi chiede il pian terreno non la incontra, chi dice una quota sì. Si sale solo dallo stesso piano (`onItsStorey`), e di là dalla volta non si vede (`outOfSight`):
  [`reti-del-mondo.md`](reti-del-mondo.md#sotto-il-suolo).
- **I mezzi di terra** <a id="mezzi-di-terra"></a> (ADR-0453, T833, kernel 0.14.75): fino ad allora un mezzo su terra era un mobile di una o due caselle, scolpito col fronte dove un armadio ha le ante.
  - **Il genere** (`LANDCRAFT` in `src/mj/classes.ts`, un elenco chiuso): la scatola in caselle (largo, lungo lungo la prua, alto) e come ci sta chi guida. `bicycle` e `motorbike` 1 × 2 × 1,5 a cavalcioni,
    `handcart` 1 × 2,5 × 1,25 a piedi dietro, `cart` 2 × 4,5 × 2 e `carriage` 2 × 5 × 2,5 a cassetta, `car` 2 × 4 × 2, `van` 2,5 × 6 × 2,75 e `bus` 3 × 8 × 3 dentro. La classe è una, `landcraft`,
    a 20 voxel per casella, senza taglia (`scaledTiles`, `modelSize`): la scatola è quella del genere (`landcraftOf`), che il programma dice sulla radice. Il manifest lo scrive in `vehicle.kind`: il Narratore
    (`vehicle_kind`), se no le parole del nome (`landKindIn`), che sono dati (`world.settings → landcraft`, `landcraftIn`: un universo dice le sue, genere per genere), se no il carro.
  - **Che cosa è un mezzo di terra** (`src/kernel/landcraft.ts`, puro; `measureLandcraft`, `landcraftErrors`, i numeri in `LANDCRAFT_LEAST`): lungo verso y grande e per almeno l'85 % della scatola, il posto di chi guida
    detto da una lettera (`area="driver"` o `"saddle"`), 1,15 caselle libere sopra il sedile, il posto per le gambe davanti, i comandi (`area="helm"`) davanti e a portata di mano. Di un carretto le stanghe
    (`helm`) dietro: chi lo spinge ci sta in mezzo, in piedi (`pushing` in `seats.ts`). È il controllo dello Scultore (`checkOnce`), con il motivo nelle sue parole; la sezione «Land vehicles» del Carrozziere dice come,
    la riga `landcraftLine` della richiesta i numeri del genere, e il primo esempio è il generico di quel genere (`SculptRequest.land`, `examplesFor`).
  - **I generici** (`universe/models/landcraft.xml`, il carro col cavallo, e `landcraft-{bicycle,motorbike,handcart,carriage,car,van,bus}.xml`, scritti da `tools/generici/mezzi.ts`): li veste ogni mezzo di terra del Concilio
    il cui modello non è della classe (`Kernel.landModel`, `landStandIn`, `standInsOf`: quello che dice il mondo, quello del seme, il carro). Un mondo di prima prende classe e genere all'apertura (`repairVehicleClaims`, che toglie
    la taglia del mobile) e si guida subito; il `ModelDirector` chiede il modello suo sotto lo stesso id, la rigenerazione lo fa col generatore (`--rigenera modelli --tipi <id>`, qualunque classe avesse).
  - **Le ruote** (`src/kernel/wheels.ts`, puro): `landStep` al posto di `vehicleStep` per `medium: land`. La prua gira attorno all'asse dietro (`WHEELS.axle`, 0,28 della lunghezza), la curva più stretta è 0,6 della lunghezza e mai sotto una casella,
    la velocità in curva quella che le ruote tengono (`grip` per il giro del manifest), il freno 10 caselle/s². Chi è spinto a mano gira attorno al suo mezzo. Lo specchio lo sa (`axleOf`, `coast(…, axle)`): `kind` è fra i campi che un client riceve.
  - **La via alle spalle** (`HELM_WAYS`, `ordersToward`): uno scafo gira andando avanti; su ruote si frena e si va indietro per un quarto di giro, poi avanti; chi è in sella o spinge si volta. Da ciò che si è toccato si va indietro finché la prua non punta altrove.
  - **Chi guida** (`drive`, che il kernel chiama a ogni tick col timone tenuto; `LOOK_AHEAD`): dieci volte al secondo prova sul posto, col bordo dello scafo (`hullRim`) e lo stesso `landStep`, dove va. Tiene la linea della via in cui è; se è chiusa prende la più vicina libera, fino a 3,2 caselle; a una svolta senza
    ancora posto va dritto piano finché c'è, al più 4,8 caselle; contro qualcosa cerca una volta al secondo la linea aperta e quanto indietreggiare per prenderla (`wayBack`, al più 600 pose provate). Contro un muro nessuna linea è migliore: resta dove il tasto dice. Lua, senza timoniere, guida senza questo aiuto.
  - **L'urto** (`Kernel.squeeze`): l'impronta è quella vera, dalla prima all'ultima fila piena (`hullPoints`). Ciò che lo spigolo tocca appena lo scosta di lato, al più 0,6 caselle, e lo lascia passare piano (`grazed`, `GRAZE`); uno scafo che sta già in qualcosa (un salvataggio di quando era piccolo) si muove solo dove
    non ci entra di più, quindi ne esce.
  - **Dove parcheggia**: la scatola del genere, qualunque modello vesta (`vehicleBox`); i posti sono sotto, in «I mezzi della sua ambientazione e i parcheggiati». **Salire**: entro `BOARD_REACH` dal centro o un passo e mezzo dal fianco (`hullAway`), e così la portata del server (`outOfReach`). Il menu col destro si apre dovunque si clicchi sullo scafo, da accanto al suo fianco (`contextAt`, T839).
  - **Le parole** (`vehicleWords`): quelle di terra dicono «il mezzo»; chi spinge un carretto non ci sale, «Prendi le stanghe», «Lascialo qui».
  - **Gli eventi degli altri** (`askVehicle`): mentre ascolta un evento `vehicle:…` il codice di una cosa non comanda i mezzi di un altro modulo.
  - **Chi va da sé** <a id="chi-va-da-se"></a> (ADR-0461, T839): un modulo manda lungo una strada un mezzo che ha fatto lui (`world.net_drive`), il kernel lo guida; come, e il traffico del seme, in
    [`reti-del-mondo.md`](reti-del-mondo.md#chi-va-da-sé-per-le-strade). Lo stato è quello dei treni (`vehicle.run`: `shut`, `open`), e lo dice solo il kernel: a un carro che nessuno manda si toglie (`saneVehicle`). Nessuno ne prende la guida, lo frena o lo colpisce, non si salva, non conta fra i `MAX_VEHICLES`; chi lo guida
    ci sta seduto (`seatDriver`, il posto `area="driver"`). **Si sale** solo dove ha le porte aperte (`boardsNot`, le parole in `ROAD_WORDS`): «Sali», e si è seduti nel posto libero più vicino (`seatBeside`), perché un mezzo di terra chiuso non ha un pavimento dove
    stare in piedi; in marcia non si scende. Finché ha le porte aperte accanto a chi aspetta, `E` è suo e non della palina (`openRide` in `inFront`; così un treno al binario). Tolto dal mondo, il suo scafo non resta fra i solidi (`forgetDeck`).
  - I banchi: `lab/banco/mezzi/` (`foto.ts`, `guida.ts`, `dove.ts`, `strade.ts`, `isolato.ts`; nel gioco `browser.mjs` e `molti.mjs`). I test: `tests/mezzi-di-terra.test.ts`, `tests/mezzi-di-terra-mondo.test.ts`, la città di prova `tests/strade.ts`.
- **A schermo**: ciò che va, col suo livello, ci sale e ci scende a poco a poco (ADR-0461, `rise` in `src/render/entities.ts`: tre decimi di secondo, senza spigoli; oltre una casella e mezza subito), con chi è sopra e la camera (`riseUnder`); le quote del kernel non cambiano, è solo disegno.
  Il verso di ogni cosa a ogni fotogramma (`Entities.update`); chi è a bordo muove le gambe solo se cammina sul ponte; al
  timone la camera arretra una volta a `HELM_VIEW` (22) e la rotella e il pizzico arrivano a `ZOOM.helm` (30, `zoomMax` in
  `src/render/camera.ts`); lasciato il timone torna entro 15.
- **In molti** (ADR-0232, T442, kernel 0.10.8). Il server muove il veicolo e **porta anche chi gioca da un suo client**. **Ai client la posa a
  elenco**: `EntityView.vehicle` (`heading`, `speed`, `turn`, `anchored`, `helm`; `vehicleSeen`) a ogni spostamento, la forma senza `yaw`, il
  manifest con `vehicle` (`VEHICLE_FIELDS` in `src/session/files.ts`); una vista con soli `id x y on lx ly vehicle` è uno spostamento (`isMove`).
  **Lo specchio porta avanti il veicolo** (`sail` in `src/session/thin.ts`): dall'ultima parola del server col suo abbrivio e il suo giro
  (`coast`, al più `COAST` oltre), lo scarto chiuso a poco a poco (`SETTLE`), tutto oltre `JUMP`/`JUMP_TURN`; il kernel specchio lo sposta e porta
  il suo viandante (`carryMirrored`); il timoniere non predice. **Il passo sul ponte**: `step { x, y, on }` col punto del ponte nel riferimento
  del veicolo (`onDeck`), che il server mette dove ha il veicolo (`offDeck`, `deckNear`: un veicolo entro `near`) e controlla come ogni passo
  (credito, `FAR`, collisione): il ponte porta, il credito conta solo il cammino; la correzione dice anche il punto del ponte (`correction.on/lx/ly`).
  **Gli altri a bordo** e ciò che giace sul ponte arrivano dove stanno su di lui (`OtherView.on/lx/ly`, `EntityView.on/lx/ly`, `carriedOn`) e lo
  specchio li tiene lì sul ponte che porta avanti (`onDecks`); il renderer muove le gambe di chi cammina sul ponte, non di chi vi è portato.
  **Il timone**: il menu dello specchio (dal `vehicle` mandato; il timone del suo client è il suo viandante, quello di un altro `other:<id>`,
  mai l'id `me` che ogni specchio dà al suo), le scelte al server (`action`), il
  veicolo su cui si sta a portata da tutto il ponte (`outOfReach`); i tasti col messaggio `keys`; al timone lo specchio non cammina. Uno tenuto
  da un altro solo al master o con `pvp`, dal menu (`seizesHelm`; chi lo perde: «Qualcuno ti prende il timone.»). **Tuffarsi** («Tuffati», sui
  carri «Scendi», `over` → `leaveDeck`): sempre, chiunque governi, il posto più vicino fuori dallo scafo entro `LEAVE_REACH`; in molti un client
  non salta. **La spinta dello scafo** (`pushAside`): chi non sta sul ponte ed è sopra lo scafo dove è arrivato (`overHull`: le colonne sopra la
  linea) va da parte per dove è andato quel punto dello scafo, al più `PUSH_REACH`; mai schiacciato. **Ciò che il mondo fa a un viandante fuori da
  ciò che fa lui** arriva al suo client: le parole (`tell` → `wanderer:told` → l'avviso `world`) e il posto (`wanderer:pushed` → una correzione
  subito). **Sul ponte si cammina**: `world.speed_at` e il credito del server sopra l'acqua coperta da un ponte (`onAnyDeck`, `aboard`) danno il
  passo di chi cammina. V-046. `tests/veicolo.test.ts`, `tests/veicolo-molti.test.ts` (con `tests/fleet.ts`), `tests/sicurezza/veicolo.test.ts`,
  `tests/sicurezza/veicolo-molti.test.ts`, `tests/espressivita/scenari.test.ts` (la barca).
- **Salire a bordo dal menu** (ADR-0234, T448, kernel 0.10.10): accanto a un veicolo e su nessun ponte, il suo menu offre `board` («Sali a
  bordo», «Sali» su un carro, «Entra» in una capsula; `vehicleActions`, anche nello specchio, che manda la scelta al server): `boardDeck` mette il
  corpo sul posto libero del ponte più vicino, prima l'area `boarding` (`boardingSpot`), entro `BOARD_REACH` (2,5 caselle), e lo dice al client
  come una spinta (`wanderer:pushed`); dall'acqua accanto allo scafo, dalla testa del molo; il server lo prende anche quando il mezzo del veicolo
  è oltre la sua portata (`outOfReach` con `canBoard`). **Il piede sul ponte**: dove la casella sotto un piede
  non porta il corpo, il ponte lo porta se sta entro un gradino dai piedi (`DECK_STEP` in `bodyFree` e `freeReal`; `deckAt` con la sua tolleranza).
- **Le capsule del vuoto** (ADR-0234, T448). Uno scafo `medium: void` sta solo sul vuoto (`carries`: `isVoid`), il bordo di una terra lo
  ferma («La capsula urta e si ferma.»); le parole sono quelle dei comandi e dei motori (`VEHICLE_WORDS.void`: «Prendi i comandi», «Spegni i
  motori», «Esci», «Entra»); «Esci» nel vuoto solo verso una terra entro `LEAVE_REACH`. **L'approdo** di ogni terra (`dockOf` in
  `src/kernel/islands.ts`, una funzione del seme e della terra, in cache per terra nel kernel): sull'asse verso la più vicina delle quattro
  vicine del reticolo, dove la terra finisce sulla riga (o la colonna) del centro, la capsula (`CAPSULE_TILES` 2,5 × 4) oltre il bordo con la
  prua lontano dalla terra e la poppa sopra il bordo di `DOCK_OVERLAP` (1/64), spostata fuori di una casella finché una casella sotto di lei è
  terra; `Dock.land`, la terra al portello, nell'`apron` del layout del suo luogo (`dockApron`, con quello del blocco: camminata e raggiunta
  dai varchi). **La capsula del seme**: `vehicle.capsule` (`CAPSULE`), `universe/models/capsule.xml` (classe `vessel`, la scatola nel
  programma 40 × 64 × 32 a 16; il ponte di un voxel, le pareti, senza tetto, l'arco sopra la testa, i comandi `helm` a prua, il portello
  `boarding` a poppa, i motori `glow`). **Il kernel la mette** in `applyPlan` (`dockCapsules`, mai in uno specchio) per ogni approdo il cui
  mezzo sta nel luogo, se nessun veicolo è entro `DOCK_NEAR` (2,5); origine `dock:<terra>` (o `dock:<terra>/<n>`), il verso dell'approdo,
  `vehicle:docked` sul bus; oltre `MAX_VEHICLES` il guasto `kernel:capsule`. **La capsula lasciata** (`idleCapsule`: motori spenti, nessuno ai
  comandi né a bordo) non si salva e lascia il mondo con il luogo in cui sta (`unloadChunk`): il luogo dell'approdo ne rimette una. `tests/capsula.test.ts`.
- **Il veicolo su rotaia** (ADR-0410, T737, kernel 0.14.30): `medium: rail`, accanto a `water`, `land` e `void`. Nessuna casella lo porta (`carries`): lo porta il **binario** delle reti del mondo, un percorso a una dimensione (`src/kernel/track.ts`; i pezzi, le curve dei nodi, gli scambi → [`reti-del-mondo.md`](reti-del-mondo.md#i-binari-e-il-veicolo-su-rotaia)). `Kernel.driveRail` (da `driveVehicle`) lo tiene sul binario: l'abbrivio è quello di ogni veicolo (`vehicleStep`; `turn` del manifest non conta, lo gira il binario), il passo va lungo i pezzi, la prua lungo la tangente, e `turn` nello stato è quanto gira la prua sull'arco (ciò che lo specchio riceve). **I tasti** (`railOrders`): la direzione del mondo dei tasti è avanti o indietro lungo il binario; di traverso, la via che il binario prende poco oltre, o quella che ha già (una curva si percorre senza cambiare tasto); a uno scambio la rotta sceglie il ramo e lo scambio gira. **Lua**: `world.vehicle_set` come sempre; `steer` sceglie il ramo al prossimo scambio. **Il menu** (`VEHICLE_WORDS.rail`): «Sali», «Mettiti ai comandi», «Tira il freno», «Scendi»; fermo da ciò che è solido («Le ruote urtano qualcosa e si fermano.») e dove il binario finisce («Il binario finisce qui.»). **Dove sta in altezza**: al livello più alto del binario sotto la sua lunghezza, chi sta sul pianale con lui (`railHeight`, `VehicleMove.lift`). **Dove nasce**: su un rettilineo del binario del suo luogo (`railSpotIn`, da `vehicleSpotIn`), o non nasce; il compositore non ne mette (le corse e le stazioni sono dei task dopo). **Ciò che sembra un mezzo su rotaia si guida, dove il mondo ha binari** (`worldMedia(geography, rails)`, `laysRails`; le parole in `IT_HEADS.rail` ed `EN_WORDS.rail`: tram, treno, locomotiva, vagone, carrello da miniera, funicolare…): in un universo senza tipi di rete coi binari restano cose. **In molti**: lo muove il server; lo specchio lo porta avanti lungo il binario che ha dai suoi luoghi (`Kernel.railFollow`), mai fuori. `tests/tram.test.ts`, `tests/tram-molti.test.ts`, `tests/sicurezza/binario.test.ts` (V-061).
- **I treni e le corse di linea** (ADR-0411, T738, kernel 0.14.31): le carrozze in coda lungo il binario (`carrier.trail`), «Aggancia la carrozza» e «Sgancia la carrozza» nel menu di un veicolo su rotaia fermo, chi guida la prima le guida tutte; le corse che il kernel fa andare a orario, coi cancelletti che si aprono alle fermate (`vehicle.run`), su cui si sale e si scende da ferme e che nessuno guida, frena o rompe (`TRAIN_WORDS`). Non contano fra i `MAX_VEHICLES` e non si salvano. Tutto in [`reti-del-mondo.md`](reti-del-mondo.md#i-treni-e-le-corse-di-linea).
- **Veicoli come primitiva, ponte, moto, timone e ancora** (ADR-0227, T439; in molti ADR-0232, T442): `vehicle` nel manifest (`water`, `land`, `void`), lo stato nel componente `vehicle` scritto solo dal kernel; a bordo è stare sul ponte (`deckAt`: i pavimenti della forma, che `waterline="N"` sulla radice posa sotto l'acqua; il disco del corpo senza forma), dove non si nuota e l'acqua sotto non conta; il kernel muove i veicoli prima dei solidi (`vehicleTick`) e porta chi è sul ponte e ciò che vi giace con la stessa rototraslazione, solo dove un corpo può stare; la costa e ciò che è solido fermano, non rompono (ciò che sta sotto la chiglia, come una cassa sul fondale, no: `underKeel`, T540); il timone dal menu (E, o Spazio al timone), chi governa non cammina (`core.movement` saltato) e i tasti dicono la rotta, verso cui la prua gira (ADR-0357); l'ancora, e senza nessuno a bordo si getta da sé; non è di un luogo (`state.json → vehicles`, `MAX_VEHICLES`) e il Cartografo non lo mette nei luoghi (`catalog`); il verso di ogni cosa a ogni fotogramma, al timone la camera fino a `ZOOM.helm`; sul ponte si cammina; `tests/veicolo.test.ts`, V-045
- **Veicoli in multigiocatore** — **in molti** (ADR-0232, T442): il server porta anche chi gioca da un suo client, ai client la posa a elenco (`EntityView.vehicle`: verso, abbrivio, giro, ancora, timone) che lo specchio porta avanti invece di inseguirla (`coast`, `carryMirrored`), il passo sul ponte nel riferimento del veicolo (`step.on`) controllato come ogni passo, gli altri a bordo e ciò che vi giace dove stanno sul ponte (`on`, `lx`, `ly`), timone e ancora dal menu dello specchio, uno tenuto da un altro solo al master o con `pvp`, «Tuffati» sempre (`leaveDeck`), la spinta dello scafo a chi è dove arriva (`pushAside`), le parole e il posto che il mondo dà a un viandante al suo client (`wanderer:told`, `wanderer:pushed`); `tests/veicolo-molti.test.ts`, V-046
- **Lo Scultore delle navi** (ADR-0228, T440): la classe `vessel` con le sue scatole lunghe a 16 voxel per casella (`VESSEL_TILES`: scialuppa, barca a vela, brigantino, galeone; il generico del seme `vessel`), ciò che il kernel legge della forma e controlla (`src/mj/vessel.ts`: la linea, le aree su ogni strato `helm`, `boarding`, `hold`, lo scafo chiuso alla linea, lungo il doppio, la prua che si stringe, il ponte dall'imbarco sopra lo scafo, il timone sul ponte), la sezione «Vessels» del prompt, la barca offline per ogni scatola (`mockVesselProgram`), il timone solo entro `HELM_REACH` dalla sua area; `tests/navi.test.ts`
- **I veicoli del Concilio** (ADR-0244, T487): ciò che il nome (o i tag) di una cosa del mondo dice un mezzo si guida (`vehicleMediumIn`: la testa del nome in italiano, le prime parole in inglese; non un relitto, un modellino, ciò che va su rotaia o vola; la capsula solo nel vuoto, `worldMedia`): il Narratore dice `vehicle` nel concetto (`water`, `land`, `void`, `none`), il Fisico i numeri, il kernel scrive `vehicle` (senza mezzo detto quello del nome, `conceptMedium`, `vehicleFor`) e sull'acqua la classe `vessel`; `none` a una chiatta torna al Narratore col motivo (`vehicleRefusal`), `validateForged` rifiuta ciò che si presenta come un veicolo senza esserlo (`vehicleClaimErrors`); il Cartografo ne chiedeva uno per luogo dal catalogo del luogo, che lo offre solo dove la bozza lo porta (`catalogFor`, tipo `vehicle`); da ADR-0364 il compositore ne mette fino a tre dove la gente vive e lungo le strade, i mezzi della sua ambientazione, parcheggiati lungo la strada senza tagliare la via (`ridesWanted`, `parkingGround`, `MAX_PARKED`; `validatePlan` toglie il quarto); nasce dove la sua scatola sta su ciò che lo porta, vicino a una riva (`vehicleSpot`, `placeVehicle`), o non nasce; all'ormeggio (`berths`) è del suo luogo finché nessuno lo muove, poi di nessun luogo; la riparazione all'avvio dà `vehicle` ai moduli del Concilio di prima che si presentano come veicoli (`repairVehicleClaims`, un commit del kernel; la chiatta di `orichalcum`); `tests/veicoli-concilio.test.ts`
- **Le capsule del vuoto** (ADR-0234, T448): `medium: void` (lo scafo solo sul vuoto, il bordo di una terra lo ferma), l'approdo di ogni terra dal seme (`dockOf`, `CAPSULE_TILES`, `DOCK_OVERLAP`: la poppa sul bordo), la capsula del seme (`vehicle.capsule`, `models/capsule.xml`, `CAPSULE`) che il kernel mette quando il luogo dell'approdo entra nel mondo (`dockCapsules`) e che, lasciata ferma e vuota, non si salva e torna al suo approdo; «Sali a bordo», «Entra» dal menu di ogni veicolo, entro `BOARD_REACH` (`boardDeck`), il piede sul ponte entro un gradino (`DECK_STEP`); `tests/capsula.test.ts`
