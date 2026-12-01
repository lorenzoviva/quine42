# ADR-0323 — Immergersi (R5)

- **Stato**: accettato
- **Data**: 2026-12-01
- **Task**: T481 (riga 8 di T459, `docs/design/terreno-3d.md` § 3.3 e § 7)
- **Estende**: ADR-0259 (il fondale), ADR-0238 (l'aria e l'ossigeno), ADR-0225 (il corpo che nuota), ADR-0252 (arrampicarsi: un movimento del kernel che il server rifà), ADR-0091 e ADR-0257 (il disco del taglio)

## Contesto

Con T480 (ADR-0259) il letto sotto l'acqua del rilievo vero è una colonna sotto una superficie trasparente, e il Cartografo vi posa ciò che
giace sul fondo (`where: 'underwater'`, il componente `below`); dalla superficie quelle cose sono fuori da `onFloor` e nessun menu le offre,
ma niente le raggiungeva. Lo studio (§ 3.3) chiede «immergersi»: un movimento del kernel col fiato dell'ossigeno di T446, la superficie
tagliata attorno a chi è sotto con la nebbia dell'acqua, ciò che giace sul letto raggiunto solo così, e in molti la quota del corpo tenuta
dal server come il salto.

## Decisione

1. **Un movimento del kernel** (`src/kernel/dive.ts`, il componente `dive {depth, up}`, scritto solo dal kernel, letto con `saneDive`): dove il
   viandante nuota sopra un fondale (solo dove il mondo ne ha uno, `hasBedAt`: il rilievo vero; il rilievo di oggi non ha fondale e niente si
   offre) e l'acqua è profonda almeno `DIVE_DEPTH` (1,5 caselle dal livello della casella al letto), «Immergiti» nel menu dell'acqua porta il
   corpo sotto la superficie (`DIVE_DOWN`, 1,2 caselle al secondo) fino al letto; «Risali», o Spazio sott'acqua, lo riporta su (`DIVE_UP`, 1,8);
   finito il fiato risale da sé. `depth` è quanto i piedi stanno sotto quelli di chi nuota (`SWIM_FEET` = `WATERLINE` + `SWIM_SINK`, la
   superficie disegnata è del kernel: il `WATER_Y` del renderer è `−WATERLINE`); il letto che sale solleva il corpo, dove l'acqua non ha più
   spazio sotto (le secche) l'immersione finisce, come fuori dall'acqua, nella corona, portati o morendo. Rifiutata, col motivo: l'acqua troppo
   bassa, occupato (portato, al timone, sul ponte), il fiato sotto `DIVE_MIN_OXYGEN`, l'energia a zero.
2. **Il corpo sott'acqua**: nuota come in superficie (il passo, la fatica e l'annegare di ADR-0225), ma solo per l'acqua (`bodyTile` con
   `under`: risale prima di toccare riva) e mai su un ponte; i piedi sono `pos.z`, che `settleHeights` e il passo del server (`stepWanderer`)
   tengono; niente salto, arrampicata né essere portati.
3. **Il fiato è l'ossigeno di ADR-0238** in ogni mondo: sott'acqua non si respira (`breathing`); dove il mondo non conta il respiro il bisogno
   `oxygen` c'è solo per l'immersione e se ne va quando torna pieno in superficie (la barra dell'HUD con lui, anche nello specchio). Chi ne muore
   sott'acqua è annegato. I messaggi dell'aria che manca sono dell'immersione, non di `NO_AIR`.
4. **La portata** (`acrossTheSurface`): ciò che giace sul fondo (`below` sotto l'acqua chiara) solo per chi vi è sceso (`onFloor` ai suoi piedi);
   da sott'acqua niente di ciò che sta sopra. Lo dicono il menu e `E` (`onFloor`, come prima), `perform`, `takeFailure` e, in molti,
   `SessionServer.outOfReach` per ogni messaggio su una cosa.
5. **A schermo**: il corpo scende dove il kernel lo tiene, sotto l'onda; la camera lo segue. Con la testa sotto la superficie `Kernel.underground`
   dà il disco di ADR-0091 all'altezza della testa (`underwaterAt`, `Cut.water`, a livelli per non rifare i tappi a ogni frame): la superficie
   sopra è tagliata dagli shader, e nei tappi la colonna di una casella d'acqua è il suo letto; la luce cala meno che sottoterra
   (`waterDimAt`, fino a `WATER_DIM_FLOOR`) e la nebbia dell'acqua (`WATER_FOG`) avvicina ciò che sta attorno.
6. **In molti**: lo specchio si immerge subito, come da soli, e lo chiede al server con `tile` (`_dive`, `_surface` sulla sua casella); il server
   lo fa sul suo mondo con le sue regole, tiene la profondità e ne decide la portata e il fiato; rifiutata, lo specchio toglie la sua. Chi si
   immerge cammina intanto (non è «portato»). Agli altri va solo quanto è sotto (`OtherView.dive`, a livelli, letto con `readDive`). V-055.

## Conseguenze

- Aggiuntivo (kernel 0.13.8): nessun formato cambia, nessuna migrazione; i mondi senza rilievo vero non vedono niente di nuovo (nessuna voce nel
  menu), tranne Spazio che sott'acqua fa risalire e la superficie disegnata che diventa una costante del kernel.
- Il fiato del nuoto in superficie e l'aria che si svuota da una stanza restano fuori (ADR-0238); gli individui non si immergono (non nuotano).
- Non c'è un tasto proprio per immergersi: il menu dell'acqua (`E`, il tasto destro) e Spazio per risalire.

## Alternative scartate

- **Un fiato a sé** (un bisogno `breath`): due barre per la stessa cosa; l'ossigeno di T446 ha già la tuta (`bonus.breath`), la bombola e la morte.
- **La quota assoluta nel componente** (`dive.z`): la superficie cambia sotto chi nuota (il fiume, il mare, l'acqua che scorre); la profondità sotto
  i piedi di chi nuota resta vera ovunque, e sul filo è un numero piccolo.
- **Il server che porta il corpo come un salto**: chi si immerge si muove sott'acqua per minuti; i passi del client restano controllati come in
  superficie, la quota è del server.
