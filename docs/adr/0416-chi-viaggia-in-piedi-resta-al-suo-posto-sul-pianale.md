# ADR-0416 — Chi viaggia in piedi resta al suo posto sul pianale: il confronto col server si fa sul pianale

Data: 2026-12-23 · Stato: accettato (task T767 del backlog) · Completa: ADR-0232 (il veicolo tra molti: il ponte e il passo nel suo
riferimento), ADR-0410 e ADR-0411 (il binario e le corse di linea nello specchio), ADR-0413 (dove il difetto è stato visto)

## Contesto

Nella prova a due schede di T744 chi viaggiava in piedi su una carrozza restava a bordo ma veniva spostato sul pianale, in due punti: a otto
caselle da dove aveva camminato l'ultima volta e, di più, a (−54, 6), alla fine di una curva, dove cambiava anche la carrozza sotto i piedi.
Il sospetto del secondo era il deviatoio. Nei test, dove ciò che si dice arriva nello stesso fotogramma, non succedeva.

Riprodotti con un ritardo vero fra server e client (`tests/ritardo.ts`) sono tre cose diverse, e c'erano tutte prima di T744 (rosse anche
su `3173351a`):

1. **Il viaggio preso per un trasporto.** Il client confronta dove il server ha il viandante con dov'era lui all'ultimo passo che il server ha
   letto (`ack`, T658): oltre otto caselle (`CARRIED`) è stato portato altrove dal mondo (una runa, una porta), e ci va. Chi sale dal menu e sta
   fermo non fa passi: l'ultimo letto resta quello sulla banchina. Otto caselle dopo, a ogni aggiornamento finiva dov'è il treno del server,
   cioè fuori posto, sul treno del suo specchio, di quanto il treno ha corso in mezzo (0,3-0,7 caselle, col ritardo di un server in casa).
2. **Il balzo delle carrozze, una alla volta.** Dopo un silenzio di più di un secondo (un luogo che entra, la pagina ferma) ogni carrozza dello
   specchio balza dov'è quella del server, una dopo l'altra: la prima mossa arriva dov'è ancora la vicina e chi stava lì risultava sul suo
   pianale; oppure la sua sponda gli toglieva il posto e restava a terra. Da lì il client mandava passi nel riferimento della carrozza sbagliata,
   e il server ce lo portava (sei caselle lungo il treno). È la spiegazione del salto di (−54, 6), dove **non ci sono deviatoi** e il treno entra in
   luoghi nuovi: col codice di prima lo ripete il test, su un rettilineo; nel browser non è stato rifatto.
3. **L'attesa al deviatoio.** Lo specchio teneva ogni carrozza a un deviatoio preso di punta finché una parola del server non ne diceva il ramo:
   la prima aspettava, la seconda le andava addosso, con lo stesso effetto. Il sospetto di T744 era fondato, ma per un altro punto.

## Decisione

1. **Il server dice al viandante anche dove lo ha sul pianale** (`Me.on`, `lx`, `ly`, come già `OtherView`, `EntityView` e la correzione), e lì si
   confronta (`ThinClient.carried`): nel riferimento del pianale, dove un treno che corre non è una distanza. Con dei passi ancora in viaggio
   vale il passo letto, o dove l'ha messo l'ultima correzione; senza, dov'è adesso.
2. **L'ultima parola del server resta valida** finché non ne arriva un'altra: il server parla del viandante solo quando cambia, e chi ha lasciato a
   terra non cambia più, mentre lo specchio lo porterebbe via col treno. Chi è su un pianale si confronta con quella parola a ogni fotogramma.
3. **Chi sta su un pianale è di quel pianale** finché ne ha il pavimento sotto i piedi (`Kernel.underfoot`, da `settleHeights`; `aboard` lo guarda per
   primo), qualunque altro gli venga addosso. Nel mondo due pianali non stanno mai nello stesso posto (`hullFits`) e non cambia niente.
4. **In uno specchio un veicolo non ferma chi va con un altro** (`carryAboard`): dove stanno due veicoli fra due parole del server è una stima, e il
   server li ha separati. Il mondo (un muro, un dislivello, un'opera) lo ferma come prima.
5. **Quando un pianale dello specchio balza, si muove il tappeto e non il corpo** (`shiftWanderer`, oltre `MAX_LEAP`). Portato dentro il cerchio di 42
   caselle da un treno andato lontano mentre la scheda dormiva, il viandante ne usciva e per qualche fotogramma era nella corona (regola 8);
   prima lo nascondeva il punto 1 del contesto, che lo rimetteva nel mondo.
6. **Una carrozza di una corsa prende il ramo su cui il deviatoio è girato** (`railFollow`): il macchinista lo gira prima di arrivarci (`setPoints`) e lo
   stato arriva col luogo, molto prima della carrozza. Un veicolo guidato aspetta come prima: il suo ramo lo sceglie il timoniere passando.

## Conseguenze

- Il client non decide niente di più: confronta e va dove dice il server; il server non legge nessun campo nuovo. Il campo nuovo dice al viandante
  ciò che gli altri già vedevano di lui.
- Vale per ogni ponte (navi, tram, carri, treni); selle e capsule vanno con `carrier`, come prima.
- Un banco per ciò che si muove in molti: `tests/ritardo.ts` (un filo con un ritardo, un po' di irregolarità e il silenzio). I test con
  `fakeLink` non vedono questa famiglia di difetti.
- Dopo un silenzio lungo la carrozza balza comunque avanti (`JUMP`), con chi ci sta: è il treno a balzare, non chi vi viaggia.
- `KERNEL_VERSION` 0.14.34: gli universi della 0.14 restano buoni, niente su disco è cambiato.
