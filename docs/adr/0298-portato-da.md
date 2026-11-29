# ADR-0298 — Portato da: ogni entità può ancorare il suo moto a un'altra

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T511 (dalla run 2 della beta, 26/11: «qualunque cosa può essere un mezzo di trasporto»)
- **Estende**: ADR-0227 (il veicolo, da soli), ADR-0232 (il veicolo in molti), ADR-0252 (il salto e l'arrampicata in molti: il server porta il
  corpo), ADR-0250 (la regola 10 dei gradini), ADR-0157 e ADR-0101 (le regole e il confine di Lua)

## Contesto

Fino a oggi un corpo ne portava un altro solo come il ponte di un veicolo: chi sta sui pavimenti della sua forma va e gira con lui
(`carryAboard`). Ma il mondo che il Concilio scrive chiede di più: appendersi a un drone, cavalcare una bestia, stare nel taschino di
qualcuno, i vagoni di un treno che seguono la motrice. Niente di questo è un ponte: è un'entità che ancora il suo moto a quello di un'altra,
da un punto fisso nel suo riferimento. «Monta in sella» era uno stato che cambia il passo (`state`): il cavallo restava dov'era. Serviva la
primitiva, non i casi (il motorino di `neapolis` è T512).

## Decisione

1. **La primitiva è il componente `carrier`**, sull'entità portata e scritto solo dal kernel (`src/kernel/carrier.ts`): `{ by, lx, ly, lz,
   yaw, leave? }`, chi porta (una cosa, una persona del mondo, un veicolo, il corpo di un viandante), il punto nel suo riferimento (caselle
   dal suo mezzo, `+y` dove guarda: il verso di un veicolo, lo `yaw` della forma, il quarto di un viandante, `headingOfFacing`), al più
   `CARRY_REACH` (4) caselle; l'altezza sui suoi piedi (`lz`, 0-`CARRY_LIFT`, 4); il giro dal suo verso; per un viandante le parole del mondo
   per scendere. Letto senza fidarsi a ogni uso (`saneCarrier`, regola 7). Lua lo legge come copia, non lo scrive (`set` lo rifiuta) né lo
   crea (`spawnFromLua` lo toglie); una cosa portata non lo porta con sé quando si prende (`KERNEL_PARTS`).
2. **Chi è portato segue la rototraslazione di chi porta**: `carryTick`, quando tutto il resto si è mosso nel tick (i veicoli, i sistemi, i
   salti, le arrampicate), mette ogni portato, dalle radici delle catene in giù, nel suo punto (`carriedAt`): la posizione, i piedi
   all'altezza del punto (che `settleHeights` non riporta a terra; un solido portato in alto vi sta coi suoi pavimenti, `liftedHeight`), il
   verso. Un viandante sul suo tappeto (`shiftWanderer`), guardando dove guarda il punto. **Un veicolo portato è un vagone**: non si governa
   (niente timone né ancora nel suo menu, `driveVehicle` lo salta) e porta chi sta sul suo ponte e ciò che vi giace come quando si muove
   (`carryAboard`, `pushAside`). Chi è portato da qualcosa non va col ponte sotto di lui: va con ciò che lo porta.
3. **Dove un corpo può stare (regola 10)**: il punto nuovo e la strada fino a lui, a passi di `CARRY_STEP` (un quarto di casella), devono
   essere liberi per ciò che è (`carriedFits`): un viandante come il suo corpo (`bodyFree`: l'acqua che nuota, un dislivello oltre il
   gradino, i modelli all'altezza dei piedi, un ponte); un veicolo col suo scafo (`hullFits`); una persona del mondo o una cosa solida col suo
   corpo come camminano le persone, che non nuotano, ma un ponte le porta (`bodyFreeOf`); una cosa senza corpo dove non c'è un muro. **Senza
   contare la propria catena** (`withoutSolids`, dall'indice dei solidi che sa chi sta dove, `solidOwners`): ciò che va insieme non si ferma da
   sé. Più di `MAX_LEAP` (2) caselle in un tick vuol dire che chi porta è andato altrove (una porta, un viaggio, Lua che lo mette altrove): il
   portato resta. Così niente porta un corpo dentro un muro né su un dirupo che non salirebbe.
4. **Lo sgancio**: a comando, sull'ostacolo, quando chi porta sparisce. **Il viandante portato scende sempre**: «Scendi», o le parole che
   il Concilio gli ha dato, in cima al menu di ciò che lo porta (`carryActions`, l'azione `release`), che E e Spazio aprono finché è portato;
   in molti col messaggio `release`. Lua con `world.release`. Sull'ostacolo resta dov'era e lo sente («Non riesci a tenerti: resti qui.»);
   chi porta distrutto, fuori dal mondo o uscito dal cerchio: resta dov'è («Ciò che ti portava non c'è più: resti qui.»); così se muore o
   esce lui. Lasciato, scende su ciò che ha sotto (`settleHeights`). **Il legame non si salva**: al caricamento nessuno è portato.
5. **Le catene**: chi porta può essere portato (vagone dietro vagone), al più `MAX_CHAIN` (8) anelli; un aggancio che chiuderebbe un
   cerchio o allungherebbe la catena oltre il tetto non si fa (`carrierChain`, `heightUnder`); al più `MAX_CARRIED` (64) portati nel mondo; da
   più lontano di `HOLD_REACH` (5,5 caselle) non si prende niente. Il tick ordina per profondità e, se trova un cerchio fatto a mano, lo rompe
   dove si chiude (regola 7).
6. **Chi decide è il Concilio**, con un'azione del menu che concede:
   - **una regola**: l'effetto `carry {height, leave}` (il viandante che agisce è portato da ciò su cui agisce, nel suo mezzo, `height` sui
     suoi piedi, 1 se non detto), applicato dal kernel e non da `core.effects`, che il Narratore sceglie per «Altro…» quando il viandante si
     aggrappa, monta o si appende a qualcosa che si muove da sé, e che diventa un'azione ripetibile della cosa; mai su un altro viandante;
   - **il codice**: `world.carry(id, by, {lx, ly, lz, yaw, leave})`, `world.release(id)`, `world.carrier(id)` (una copia),
     `world.carrying(id)` (gli id), validate dal `Host`; l'Ingegnere le usa in `on_act` e in ogni hook, e muove ciò che porta come muove ogni
     cosa;
   - un `<action>` del modello cambia l'aspetto: l'aggancio viene con gli effetti della stessa regola.

   **Il viandante**: in una partita di molti Lua aggancia solo il corpo del viandante che agisce (una sua azione, dentro il suo `as`), mai un
   altro, né da un sistema che gira per il mondo (`acting`): nessuno è portato dove non vuole (il rapimento di ADR-0232); da soli anche dai
   sistemi del mondo (un'aquila che ti afferra: il codice del mondo è suo da rompere), e lo sgancio resta sempre suo. Mai in un salto,
   arrampicandosi, morendo, fuori dal mondo. Portato, il viandante non cammina (`core.movement` saltato, come al timone), non salta, non si
   arrampica, e sopra l'acqua con i piedi in alto non nuota; i suoi tasti viaggiano (`input.held`): il codice della bestia può leggerli.
7. **In molti il server porta, i client mostrano**: ai client `carrier` (`by` l'id dell'entità o, quando porta un viandante, il suo id;
   `lx`, `ly`, `lz`, `yaw`; le parole per scendere solo a chi è portato) in `EntityView`, `OtherView`, `Me` e nella correzione; una vista che
   lo cambia soltanto è uno spostamento (`MOVE_FIELDS`); la forma di ciò che è portato esce senza `yaw`. Lo specchio mette ogni portato nel suo
   punto di chi lo porta come lo specchio lo disegna (`ThinClient.carryHere`, `Kernel.showCarried`), così non trema, come per il passo sul
   ponte (`step.on`); il suo viandante portato non cammina e **non manda passi**; il server, finché lo porta, non prende passi (`carriedBody`) e,
   quando lo lascia, lo corregge (`landed`, `wanderer:pushed`, la correzione che dice anche che nessuno lo porta più). Ciò che il filo dice è
   letto senza fidarsi (`readCarrierView`).
8. **A schermo**: ciò che è portato si disegna all'altezza dei suoi piedi (`restsAt`; le persone e i viandanti su una sella, in aria) e chi
   è portato non muove le gambe.

## Conseguenze

- Kernel **0.12.10**: aggiuntivo (un componente, un effetto, quattro funzioni di Lua, campi facoltativi sul filo e un messaggio); nessun
  universo se ne accorge.
- Sicurezza: **V-052** (Lua chiede e non scrive; in molti nessuno è portato da un'azione altrui e lo sgancio è sempre suo; il passo del
  portato non muove nessuno; il filo letto senza fidarsi): `tests/sicurezza/portato.test.ts`.
- I test: `tests/portato.test.ts` (le funzioni pure, il kernel da soli, la regola 10 sul dirupo sintetico), `tests/portato-molti.test.ts`
  (il server porta, gli specchi mostrano, i passi aspettano), `tests/carriers.ts` (i moduli di prova).
- Restano: il legame salvato (oggi un salvataggio non lo tiene); i vagoni che seguono la strada girando sul gancio (oggi il treno è rigido
  e in curva la coda si stacca dove urta); le persone del mondo che salgono da sé su ciò che le porta; il motorino di `neapolis` (T512, che
  sceglierà fra il ponte e la sella).
