# La partita, i viandanti, le rune per ruolo

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **La partita** (ADR-0053, T33): `universe.json → game` (`modalita`, `morte` 0-4, `pvp`, `altroTraGiocatori`; predefiniti:
  singola, 3, no, sì) si sceglie nella schermata della Genesi di un universo mai generato e poi non cambia: `repairGameSetup` (validatore)
  la ripara, `keepGame` riscrive un `universe.json` che dice altro. Va come principio (`gameSummary`) a Narratore, Arbitro, Ingegnere
  e Referente. Alla morte il Narratore (`player.death`) traduce il livello (`DEATH_LEVELS`) in cosa si perde (`perde_tutto` o effetti
  che tolgono) e dove si riparte (`qui | piazza`); `continueAfterDeath` è asincrona; senza risposta vale `fallbackDeath`.
- **I viandanti** (ADR-0054, T34): ogni viandante ha un id stabile (`me` in singola, `src/kernel/wanderers.ts`) e il suo stato
  in `world/players/<id>.json` (da uno `stato.json` vecchio per `me`); `world/state.json` è lo stato del mondo. Il kernel ha un
  registro (`wanderers()`, `addWanderer`); ciò che agisce su «il giocatore» agisce sul viandante che agisce (`wanderer()`), e
  `as(id, fn)`, sincrono (mai attraverso un `await`), fa agire un altro. Legami e ricordi portano `viandante: <id>` (`readPeople`
  migra «Viandante» e `legameViandante` a `me`; `bondWith`, `bondOf`, `memoriesFor`: un individuo non racconta a un viandante ciò che ha
  vissuto con un altro), le missioni `Quest.viandante`; `talk(id, testo, viandante?)` dà al Narratore il nome di chi parla; nel grafo
  `persona:viandante` è `me`, `persona:viandante-<id>` gli altri.
- **Rune per ruolo** (ADR-0057, T37): `game.master` è chi ha creato l'universo multigiocatore (`me` per ora); in singola chi gioca
  è il master di tutto (`isMaster()`) e nulla cambia. In multigiocatore nessuna riga del tappeto (`carpetLine` in `runes.ts`: token del
  tappeto, la runa `concilio`, un binding scritto) nei luoghi; ogni riga gira come chi l'ha incisa (`RuneComp.by`, `as`) e, se non è il
  master (o è generata), le scritture dei binding non arrivano (`K.run_line(key, lock)`, il `Host` dà copie di tappeto e posizioni).
  Il master porta sempre la runa `concilio` (`COUNCIL_RUNE`, `councilStock`): pronunciata o incisa lo porta nella Sala del Concilio
  senza consumarsi, e `core.carpet` non lo tiene (`offCarpet`) finché non rientra nel cerchio. `R`: il rollback del repository è del
  master (ogni runa incisa torna a chi l'ha scritta); un giocatore riprende solo le sue rune (`takeBackRunes`).
- **Il rientro sicuro** (ADR-0391, T724; lo studio [`catena-delle-scale.md`](../design/catena-delle-scale.md) § 7.4): la posizione salvata di un
  viandante si ripristina com'è, e un luogo può essere cambiato mentre era via (un complesso rifatto sulla sua planimetria ha i muri
  altrove). `src/kernel/safereturn.ts` è la primitiva, pura: un corpo che non è libero dov'è va sul posto libero più vicino **del suo piano**
  (un pavimento entro `SAFE_RETURN.storey` dai piedi), a cerchi di un ottavo di casella fino a 4 caselle, nelle regioni date in ordine; poi
  sul primo dei ripieghi dove è libero; se no resta (chi è dentro qualcosa può sempre camminarne fuori, come prima). Nel kernel
  `Kernel.safeReturnWanderer(id)` lo chiede per un viandante con `bodyFree` e `floorAt`: i ripieghi sono le caselle della **rete del suo
  luogo** (`Network.reach`, regola 10) dalla più vicina, poi quelle dei luoghi accanto, l'origine in fondo; il carpet lo porta lì e il suo
  client riparte da lì (`wanderer:pushed`). Si chiede quando il luogo dov'è diventa pianificato (`safeReturnIn`) e quando la forma di una
  struttura attorno a lui è pronta (`safeReturnAround`, da `formReady`): mai su uno specchio (decide il mondo), mai per chi è portato, a
  bordo di un veicolo, in arrampicata o sott'acqua, mai in un luogo non ancora pianificato. Con la forma di una struttura tornano anche le
  **cose** dentro il suo riquadro (`safeReturnThings`): ciò che un viandante ha spostato e posato (`moved`) esce da un muro sul pavimento
  libero più vicino del suo vano e poi dei vani accanto; ciò che stava su un mobile che non c'è più (`placed`) scende sul pavimento
  dov'era; ciò che un modulo ha messo lì perché resti (T775) esce dal muro anche nel piano del luogo. Le persone di un luogo si posano a ogni
  caricamento sui pavimenti della forma di oggi (`placeInside`). I test: `tests/vesti-planimetria.test.ts`.
- **Una forma che cambia sotto chi ci sta dentro** (ADR-0428, T775): un'azione di forma (`doModelAction`: il menu, «Altro…», una persona a una
  porta, `world.form_do`) rifà subito la collisione della cosa, e `freeBodies` riporta sul libero più vicino ogni viandante e ogni persona che i suoi
  voxel ora fermano; chi sta sul ponte del veicolo che cambia, prima sul ponte (`safeReturnWanderer(id, changed)`). I test: `tests/cose-posate.test.ts`.
- **Il rientro su un luogo rivisto da un cantiere** (ADR-0403, [`reti-del-mondo.md`](reti-del-mondo.md#la-terra-vista-e-i-cantieri)): il
  salvataggio di un viandante dice quando (`WandererState.at`, i secondi del mondo). Chi torna in un luogo la cui revisione
  (`ChunkPlan.works.at`) è più nuova, e non sta sulla rete del luogo fuori dai cantieri, va sulla casella della rete più vicina fuori dai
  cantieri (`revisedSince`, `onNetwork`): si chiede quando il luogo è posato con la sua rete, e all'ingresso se è già posato (un altro
  viandante è lì). Un salvataggio di prima (senza `at`) vale come più vecchio di ogni revisione. I test: `tests/reti-cantieri.test.ts`.
