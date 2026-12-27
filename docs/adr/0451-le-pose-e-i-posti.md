# ADR-0451 — Le pose e i posti: ci si siede, ci si sdraia, si sta alla guida

Data: 2026-12-27 · Stato: accettato · Riferimenti: ADR-0025 (niente meta-gioco), ADR-0059 (il client sottile), ADR-0180 (ciò che si indossa), ADR-0232
(in molti nessuno si fa portare da altri), ADR-0272 (i pezzi degli interni), ADR-0298 (portato da), ADR-0300 (la sella), ADR-0415 (il confine),
ADR-0417 (il Contratto), ADR-0425 (`world.society`), ADR-0443 (`world.settings`), ADR-0449 (dove si dorme), note dell'autore sulla run 5
(26/12/2026), T832

## Contesto

Nella run 5 l'autore ha chiesto con «Altro…» di sedersi in una carrozza del treno di `orichalcum`, ed è finito in piedi sul tetto; al volante stava
in piedi, col busto fuori dal tettuccio. Lo scheletro sapeva camminare, fare il gesto del lavoro e, per chi dorme, inclinare il corpo di lato
accanto al letto. Una panca era una cosa accanto a cui stare in piedi, una carrozza un pianale con un tetto: chi era portato o in sella andava in cima alla forma.

## Decisione

1. **Cinque pose, un elenco chiuso**: in piedi, seduto, a cavalcioni, alla guida, sdraiato (`stand`, `sit`, `straddle`, `drive`, `lie`: `POSTURES` in
   `src/mj/posture.ts`). Le muove lo scheletro, con una funzione pura della statura del corpo: le gambe si piegano al ginocchio, il busto resta dritto,
   ciò che si ha addosso e in mano segue le sue ossa. Una figura senza gambe dichiarate si accorcia (le gambe sono sotto di lei), un animale si accuccia.
   Un corpo più lungo del suo letto ci sta: è disegnato lungo quanto il letto.
2. **Un posto è di una cosa** (`src/kernel/seats.ts`): dove un corpo si appoggia, quanto in alto, dove guarda. Lo dice il modello con una lettera
   della sua tavolozza, come il timone delle navi (`area="seat"`, `"bed"`, `"saddle"`, `"driver"`: `SEAT_AREAS`); se non lo dice, il kernel lo ricava
   dalla forma: un piano libero, all'altezza di una sedia, di una panca o di un letto, col pavimento più basso davanti e di solito qualcosa dietro. Che
   cosa si fa su una cosa lo dice il mondo, col campo `seat` dei generi di mobili (`world.settings`): su una sedia si siede, su un letto ci si sdraia, su un
   tavolo niente; una cosa che nessun genere nomina ha un posto solo se la forma non lascia dubbi. I mobili che ci sono non si riscolpiscono.
3. **Un posto è di uno solo**, e chi ci sta è *portato* da quella cosa (`carrier`, ADR-0298, col segno `seat`): non cammina, va dove va la
   carrozza, si vede uguale sul server e in ogni specchio, si alza dal menu. Come sta lo dice un componente del solo kernel, `posture`: la posa, quanto
   in alto è ciò su cui poggia, quanto è lungo il letto; `pos.z` resta il pavimento dei suoi piedi. Per terra c'è la sola posa, e finisce quando ci si muove.
4. **Ci si siede dove si arriva a piedi, e ci si alza dove il corpo sta** (regola 10): il posto è a due caselle al più, sullo stesso piano, senza niente
   in mezzo che un corpo non passi (un muro, una finestra, una siepe, un bancone); alzandosi si va davanti, accanto o dietro alla cosa, dove si sarebbe
   arrivati camminando da dove si era venuti, se no da dove si era venuti.
5. **Chi le usa.** La gente (`src/kernel/npc/rests.ts`): chi dorme sta sul materasso del suo letto, chi mangia, legge o chiacchiera si siede se ha un
   posto libero accanto, e a casa ci va; una famiglia si siede a una tavola. Il viandante: «Siediti», «Sdraiati», «Alzati» nel menu delle cose, di una casella e da
   «Altro…», dove il giudice ha l'effetto `posture`; una direzione lo rialza. Un'azione scritta prima delle pose («Siediti a tavola») fa sedere: la riconoscono
   le parole della lingua del mondo (`postures` in `world.society`). Quanto rende il riposo lo dice il seme (`sys.needs`).
6. **In un mezzo coi pavimenti si sta dentro**: sul posto più vicino, se no sul pianale; mai sul tetto, se non lo si chiede («top»). Dove non c'è un
   pianale (una moto, un calesse, un'auto) chi guida sta al posto di guida: a cassetta, a cavalcioni, o seduto dentro con le spalle al tetto.
7. **In molti** la posa esce verso i client in `MOVE_FIELDS`, letta senza fidarsi (`sanePosture`); un viandante si siede solo di sua iniziativa.
8. **Da Lua**: `world.posture(id, posa, { on, seat })`, che dice `true` o perché no con una parola di un elenco chiuso, e `world.seats(id)`; il
   componente `posture` si legge e non si scrive. Nel seme le usano `obj.bed` («Dormi») e `sys.needs`.

**Confine** (ADR-0415): nel kernel stanno la posa e i posti perché sono una primitiva (K5) e toccano due cose che sono sue: dove un corpo può stare (regola 10) e
che cosa esce verso i client (8f). Ciò che si fa su un mobile, le parole che fanno sedere e ciò che il riposo rende stanno nel seme.

## Alternative scartate

- **Riscolpire i mobili con le lettere**: ogni mondo già fatto avrebbe pagato lo Scultore; la forma di una sedia dice già dove ci si siede.
- **Un componente «posto» sulle cose, scritto dai moduli**: in un mondo del Concilio le sedie sono modelli senza un modulo, e i pezzi degli interni pure.
- **La posa come uno stato del viandante** (`states`): non dice dove si è, e la gente non ha stati.
- **Camminare fino al posto**: il viandante non ha una guida automatica; si controlla che la strada ci sia e ci si trova seduti.

## Conseguenze

- Un letto a castello ha due posti, un letto largo due affiancati; una panca uno ogni due terzi di casella.
- I modelli dei veicoli a due ruote scolpiti di traverso (T743) hanno chi guida di traverso rispetto a loro: è della classe dei mezzi di terra (T833), che userà le stesse lettere.
- Ciò che sta attorno a chi si siede si cammina una volta, e solo se la via dritta è chiusa: pochi millisecondi, al più quattro volte al secondo per ognuno.
- `saddleOf` non c'è più: dove si sta su un veicolo lo dicono i suoi posti (`seatsOf`), e la sella è il caso di `controls`.
- Un mondo di prima prende le pose senza chiamate: i posti si leggono dalle forme, e i campi nuovi mancanti sono quelli del seme.
- La falla V-081 (sicurezza) nasce chiusa.
