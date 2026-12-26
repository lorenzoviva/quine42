# ADR-0448 — Ciò che uno fa è ciò che si legge; chi non ha letto dorme lontano dalle porte; un animale ha un modulo della sua specie

Data: 2026-12-26 · Stato: accettato · Riferimenti: ADR-0181 (che cosa si indossa), ADR-0348 (la riserva e il repertorio), ADR-0393 (le porte vere,
che qui si precisa al punto 5), ADR-0425 (`world.society`), ADR-0434 (la gente cammina), ADR-0444 (le famiglie e le loro case), T829 (il mondo fermo
prima di entrare), note dell'autore sulla run 5 (26/12/2026), T830

## Contesto

Nella run 5 i gatti di `neapolis` erano «(dorme…)» mentre passeggiavano, e a `orichalcum` la gente dormiva in mezzo alle porte. L'etichetta, la battuta
e i due compiti dei modelli leggevano l'impegno dell'ora dalla scheda, non il gesto; chi non aveva un letto prendeva un punto qualunque del
pavimento; e dove il solo animale del mondo era un cane, il Narratore scriveva i gatti con il suo modulo. In molti, chi non è il master passava dalla
lobby alla schermata del titolo mentre sul server il suo viandante aveva già fame.

## Decisione

1. **Una funzione sola dice che cosa uno fa adesso**: `Npc.doing(id)` (`src/kernel/npc/doing.ts`), dal gesto (`activity`, fermo o no), dalla via su cui
   è (`npc/walks.ts`) e dal compito del suo mestiere (`sys.work`). Le parole della sua giornata si dicono solo mentre sta davvero facendo quello; il
   resto lo dicono le parole del mondo (`doing` in `world.society`: i gesti, dove va, chi segue, aspetta, è a bordo), nelle quattro lingue. La usano
   l'etichetta (`hoverAt`), il fumetto fra parentesi, le battute, `npc.reply` e `npc.dialogue`. Uno specchio, che sa solo il gesto, dice il gesto.
2. **La battuta segue il gesto** (`occasionOf`): riposa chi dorme, mangia o legge, fermo; l'ora non conta.
3. **Dove si dorme senza letto** (`npc/bedding.ts`): lungo un muro, a un passo o più da ogni porta e da ogni passaggio, mai due nello stesso punto; un
   animale accanto alla sua gente, mai in un letto. Un letto è di uno (una coppia ci sta dai due lati) e si riconosce da una parola intera: `cavalletto` non è un letto. Ciò che
   una casa piccola non permette si lascia cadere una cosa per volta, la porta per ultima. Chi si ferma su una soglia si sposta accanto.
4. **Un animale ha un modulo della sua specie** (`npc/animals.ts`): la specie la dicono la sua scheda, il suo aspetto e il suo mestiere, con le parole di
   `animals` in `world.society`; il modulo è uno del mondo di quella specie, se no una **scorta** del seme (`stock-animal`: `npc.steed` per cavalli, muli
   e asini, `npc.animal` per ogni altro), moduli di base che chi scrive la gente e chi riempie i luoghi non vedono. Vale quando il Narratore scrive un
   nucleo e all'apertura del mondo, senza chiamate; il piano di un luogo non si riscrive: chi nasce è del tipo che dice il registro.
5. **Un animale passa una porta se qualcuno della sua gente è vicino** (entro 8 caselle): ADR-0393 lo escludeva sempre, e la bestia di casa restava fuori.
6. **Chi viene dalla lobby di una partita di molti entra subito**: il titolo non resta sopra un mondo che va avanti. Da soli resta, e il mondo sta fermo.

## Conseguenze

- `world.society` ha due campi facoltativi per lingua, `doing` e `animals`: a un universo che l'ha riscritta prima valgono quelli del seme.
- Un mondo con cani soli ha gatti col modello generico del seme finché la Fucina non ne scrive uno suo: allora, alla prima apertura, lo prendono.
- Un animale chiuso dietro una porta, senza la sua gente vicino, dorme accanto alla porta: la sua etichetta dice «dorme», non le parole della sua notte.
- In molti l'etichetta del client sottile dice il gesto e non dove uno va: la via non esce dal server.
- Sdraiarsi sul letto è T832.
