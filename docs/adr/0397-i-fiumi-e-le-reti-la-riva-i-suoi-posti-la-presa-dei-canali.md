# ADR-0397 — I fiumi e le reti: la riva come sede (`route: 'bank'`), i posti della riva, la presa dei canali al pelo, i ponti sui fronti

Data: 2026-12-20 · Stato: accettato (task T707 del backlog, tappa I7 della catena dell'idrografia) · Completa: ADR-0390 (le reti del mondo
sui confini, l'appoggio `field`), ADR-0396 (la sede nei luoghi, la firma `nets`, i ponti bassi), ADR-0376 (il corso dell'idrografia nel
luogo), ADR-0383 (la corrente dei fiumi) · Lascia a C19 (T741): la sede del canale intera (la darsena, le chiuse, i ponti alti, gli ormeggi)

## Contesto

Lo studio dell'idrografia ([`docs/design/idrografia.md`](../design/idrografia.md), § 6.1 e § 6.3, la riga I7 del § 8.2) dice tre cose
sul fiume e le reti: il fiume è una rete del campo di rango più alto di ogni strada, e **una tratta che attraversa un fronte d'acqua ha
il suo ponte lì**; **la riva è una sede possibile** (il lungofiume, l'alzaia) e **i posti della riva** (il mulino, il lavatoio, il
pontile) sono posti della sede; **un canale parte dal mare o da un fiume al loro pelo nel punto dove parte**. Con D5 A di T698 i ponti
bassi li ha fatti C8 (T730, ADR-0396), nato dopo I2: restava da vedere dove mancassero.

**La misura** (un universo nuovo delle colline e uno del Far West, seme 1337, 81 luoghi attorno alla città di prova, la maestra e le vie):
737 e 585 caselle di fiume sotto una sede, **tutte su un ponte**; nessuna casella di sede d'acqua che non sia un ponte. I ponti sui fronti
di C8 non lasciano buchi: questo task non ne aggiunge, li prova.

## Decisione

1. **La riva come sede**: un tipo di rete del campo con il tracciato `bank` (`FIELD_ROUTES`), dove corre (`along`: `settled`, il
   lungofiume degli abitati, il predefinito; `all`, l'alzaia di ogni fiume), la sua sezione e i suoi posti. Una rete del campo dice `bank`
   o nessun tracciato, mai uno dei confini né un programma; una rete lungo i fiumi sta a terra e non ha acqua, condotte né binari.
2. **Le caselle della riva** (`bankPart`, `netseat.ts`): sulle due rive di ogni fiume del luogo (il corso dell'idrografia: fiumi, delta,
   sorgenti; non i laghi né il mare), le caselle fino alla distanza della metà della sezione (la mossa del re: la riva non si spezza dove
   il fiume gira), ognuna la fascia alla sua distanza (dall'acqua verso fuori: il marciapiede di una via accanto all'acqua, la carreggiata
   oltre). **I fronti decidono il bordo**: sulla riga di un lato una casella è della riva solo accanto ai tratti dove un fiume attraversa
   il lato (`riverRuns`: ciò che ha anche il luogo di fronte) e solo sui lati che il luogo divide con quello di fronte; mai sull'acqua, sul
   vuoto, su un muro, sulle quattro caselle d'angolo. Sgombra cespugli e sassi come una via. **Non ha una quota sua**: sta sul suolo com'è
   (nessun punto fermo, nessun varco), tenuta come una sede (nessun lotto, niente vi si posa, nessuna rampa la muove); dove una sede dei
   confini passa, la casella è di quella.
3. **La firma nel piano** (`PlanNets.banks`, `bankText`, `readBankText`): ogni piano di un luogo dove la rete corre (un luogo posato
   sull'idrografia, della fascia di casa, di un abitato se `settled`) firma la rete, la sua sezione, i suoi posti e i **lati dove
   continua**: verso un luogo scritto solo se quello ha la stessa rete con la stessa sezione, verso uno non scritto se la rete vi corre
   (lo troverà scritto, e sarà d'accordo). Ciò che è scritto vince: un luogo riaperto senza i tipi di rete posa la stessa riva; un luogo di
   prima dell'idrografia non ne ha.
4. **I posti della riva** (`bankSpots`, `SeatGround.spots`): tre posti nuovi della sede (`SPOT_PLACES`: `mill`, `wash`, `jetty`, solo e
   soli di una rete lungo i fiumi) che il tipo nomina con le sue regole; uno per luogo al più, su una casella della riva accanto
   all'acqua di un fiume, tirato dal seme: il **mulino** dove il fiume cade (un'acqua accanto a un altro livello) o corre forte
   (`MILL_CURRENT`, 0,45 caselle al secondo), il **pontile** dove il fiume è largo almeno `JETTY_WIDTH` (4) caselle dritto davanti, il
   **lavatoio** sull'acqua ferma e lenta di un abitato. Sono dati: chi vi mette le cose della libreria arriva coi posti delle sedi (C9).
5. **La presa dei canali** (`isWaterNet`, `WorldNets.evaluate`): una rete con una fascia d'acqua è **piana** (pendenza 0, qualunque cosa
   dica: un pelo per tratto, ADR-0358) e sta **al pelo della prima acqua che incontra** lungo il suo tracciato, dal suo primo nodo (un
   angolo bagnato o una casella d'acqua di un confine): tutti i suoi punti fermi sono lì. Sull'acqua a quel pelo **vi entra in piano**
   (l'opera è `level`, non un ponte: l'acqua del canale e quella del fiume si toccano allo stesso livello); sopra un'acqua più bassa passa
   su un ponte suo; un'acqua più alta la ferma. Una tratta che non incontra acqua non c'è (`dry`); due tratte a peli diversi non si
   uniscono (`junction`: la chiusa è di C19); un canale non divide una sede.

## Conseguenze

- Il contratto dei mondi con le reti non cambia per chi non ha questi tipi: nessun universo ne ha (li scrive la Genesi delle reti, C10).
  Kernel 0.14.19, `Z`: i piani di prima si leggono uguali (`banks` è un campo in più della firma, facoltativo).
- I test (`tests/reti-fiumi.test.ts`): il tipo letto senza fidarsi, la firma andata e ritorno, la riva di un fiume dritto e di uno che
  gira, i fronti uguali dai due luoghi, i posti; la presa su un rilievo di prova (il canale al pelo per tutta la tratta, la maestra sul
  ponte); in un universo nuovo delle colline tre ordini lo stesso mondo con l'alzaia, il canale e le vie, la riva che continua oltre i
  bordi, i posti sull'acqua, le vie sui ponti percorse da un corpo, il canale al pelo del fiume; ciò che è scritto vince.
- Non c'è ancora: i modelli sui posti della riva (C9), la darsena dove il terreno sale, le chiuse e i ponti alti sopra un canale (C19,
  T734); una via che incontra un canale nel nodo lo trova d'acqua (il canale passa per primo); la riva su un rilievo vero sta sul suolo
  com'è, quindi dove il fiume cade oltre il gradino la riva ha il suo salto (il sentiero della riva della regola 10 è di I3); i laghi non
  hanno una riva.
