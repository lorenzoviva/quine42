# ADR-0351 — Le promesse: chi nomina dichiara, la terra libera, lo scheletro, il non visto

Data: 2026-12-04 · Stato: accettato (task T667 del backlog, il passo L8 della catena di
[`docs/design/mondo-dalla-libreria.md`](../design/mondo-dalla-libreria.md) § 7 e § 13) · Riferimenti: ADR-0342 (la direzione), ADR-0344 (il
compositore), ADR-0346 (la riserva dei nomi), ADR-0347 (i ruoli e gli interni per ruolo), ADR-0348 (la riserva degli individui), ADR-0350 (il
direttore della libreria), ADR-0247 (il tetto orario delle strutture), ADR-0250 (regola 10), ADR-0109 (gli elenchi di uscita); le risposte
dell'autore in [`docs/pipeline/domande/T659.md`](../pipeline/domande/T659.md) (risposta 1 **B**: la terra libera più il completamento del non
visto; la sostituzione dei luoghi, L10, non si fa)

## Contesto

Online un individuo dice che la chiave è «nel carcere di Slutosta», e il mondo non ha nessuna Slutosta: da quel momento il mondo deve una cosa.
Prima di questo passo una promessa esisteva solo per gli oggetti (ciò che una battuta cita entra fra le cose volute, in memoria); per luoghi,
edifici e persone non c'era niente, e la Genesi ne lasciava già in ogni universo (lo studio, § 3.3: da uno a tre luoghi della bibbia che non
esistono in nessuna forma, sei persone, da 7 a 10 regioni senza un luogo). L'autore ha scelto la via B: la terra libera (una promessa va dove
nessuno ha visto niente, e l'arricchimento la scrive per prima) più il completamento del non visto (dentro un luogo già composto il Concilio
decide ciò che nessuno ha visto: l'interno di un edificio mai entrato, chi ci abita se nessuno l'ha incontrato, un contenitore mai aperto;
l'esterno resta).

## Decisione

1. **Chi nomina dichiara** (`src/kernel/promises.ts`, `Council.ask`). I testi del Concilio che affermano fatti del mondo (`NAMING_TASKS`: la
   battuta di un individuo `npc.reply`, il dialogo fra due `npc.dialogue`, la trama con la sua missione `plot.weave`; del Narratore o
   dell'Attore) hanno nello schema il campo `names`: ciò che nominano e il mondo non ha, col nome, il genere (`place`, `structure`, `person`),
   una riga, il ruolo di un edificio, se è vicino, la direzione, il luogo in cui sta. Il kernel cerca nel testo i nomi propri (le parole
   maiuscole a metà frase, coi «di», «del», «of» fra loro: `properNames`) e li confronta coi nomi che il mondo conosce (i suoi file, i luoghi
   caricati, le persone, i viandanti, ciò che il prompt gli ha detto tranne le parole del viandante: `worldNames`, `knownNames`); un nome che
   il mondo non conosce e il testo non ha dichiarato torna una volta a chi l'ha scritto, col motivo (regola 2); se torna uguale, le frasi che
   lo dicono escono dal testo (`stripNames`: dove la coerenza non c'è, il dettaglio non si genera). I modelli locali nel loro mondo e uno
   specchio non dichiarano niente.
2. **Si narra dalla libreria**: chi scrive riceve i luoghi notevoli che il mondo non ha ancora posato (le promesse aperte, poi i nomi della
   riserva non dati, dalle regioni più vicine, con la loro riga) e sceglie lì quando può. Oltre **sei promesse nuove all'ora del mondo**
   (`PROMISES_PER_HOUR`; quelle della bibbia non contano) lo schema lascia passare solo quei nomi (`enum`), come il tetto delle strutture.
3. **Il registro** `world/promises.json` (`readPromises`, letto senza fidarsi): che cosa, il genere, la riga, il ruolo, chi l'ha detto, a chi,
   dove, il giorno, il legame, lo stato (`open`, `written`, `kept`). Lo scrive e lo committa solo il kernel; non esce ai client (non è
   nominato in `files.ts`, regola 8f); la regione riservata esce coi campi di sempre, senza il segno `promise`.
4. **Il legame, subito** (`bindPromise`): un luogo va nella **terra libera** (dove nessun luogo ha un piano né è caricato: nessuno l'ha visto),
   nella direzione detta o in una del seme, oltre l'esplorato, con una **regione riservata** sull'atlante (`Region.promise`, raggio 1, il nome
   della promessa, l'ambiente detto o quello che il nome dice o uno del seme); un edificio detto **vicino** va nell'edificio del lotto più
   grande di un luogo composto caricato, entro tre luoghi, che nessuno è entrato e la cui porta nessuno ha aperto (**il non visto**), e quella
   porta si sbarra finché la promessa non è scritta; un edificio detto in una regione o in un luogo promesso va in un luogo libero di quella
   regione; altrimenti nella terra libera con una regione di un luogo solo, di un ambiente abitato; una persona va con l'edificio o il luogo in
   cui è stata detta, o con la terra dove è stata detta. Un nome della riserva detto si lega a un luogo libero della sua regione e lì si dà. La
   regione riservata non toglie il suo ambiente alle terre comuni, e quella di un edificio non chiede pesi, nomi né gente per sé.
5. **La scrive l'arricchimento, per prima** (`enrichPromise`, il genere `promise` del direttore): un luogo, i pesi e i nomi della sua regione;
   un edificio, gli interni del suo ruolo se il mondo ha mobili e non li ha, una struttura del suo ruolo se la libreria non ne ha una intera
   (il Cartografo e lo Scultore, dentro «Strutture nuove all'ora»), e la gente detta dentro (un nucleo della riserva coi loro nomi esatti,
   `drawNuclei` con `must`, segnato `Nucleus.promise`: si posa solo lì); una persona da sola, un nucleo della sua terra col suo nome. Poi è
   `written`, in un commit del kernel. Lavora solo quando c'è chi paga per il mondo e il Concilio c'è (`promiseAskable`); se una parte non
   arriva, la promessa aspetta.
6. **La composizione**: un luogo a cui è legato un edificio promesso lo compone il kernel anche dove pianificherebbe il Cartografo, e la
   promessa viene prima di ogni sorteggio (`promisedPlan`): il nome della promessa, sul lotto più grande una struttura della libreria del suo
   ruolo che il lotto regge (dal seme del luogo) o la casa comune, mai un complesso. Il piano ha il segno `promise` (`{ id, shut? }`).
7. **Lo scheletro** (chi arriva prima, offline): il nome, la regione e l'edificio chiuso del mondo, con la porta sbarrata (`shut` sulla
   struttura: il modello non offre di aprirla, il menu dice «La porta è sbarrata», lo specchio riceve solo `shut: true`), nessuno dentro; la
   rete del luogo è quella di sempre, perché la porta resta una porta (regola 10). Mai un prato dove è stato detto un carcere, mai un carcere
   inventato dal kernel. La missione che manda da una persona promessa aspetta (`reviewPlot` la tiene) e si compie parlandole.
8. **Dopo**: scritta la promessa, la porta si apre subito se il luogo è caricato; al caricamento successivo il piano perde `shut`, entra la
   gente detta, dentro (`openShell`), e la promessa è mantenuta (`kept`, con le sue persone). L'esterno resta: le strutture, il seme, le cose
   del piano non si toccano. Una promessa scritta prima che qualcuno arrivi si compone aperta, con la sua gente, al primo arrivo.
9. **I segni del visto** nel piano (`ChunkPlan.seenParts`): gli edifici entrati (per posto fra le strutture del piano, 0 il lotto più grande),
   gli individui incontrati (a nove caselle da un viandante, come l'individuazione), i contenitori aperti; scritti una volta dal kernel. Il
   completamento del non visto non li tocca mai: un edificio entrato non prende una promessa, un individuo incontrato e un contenitore aperto
   restano come erano, e se un edificio sbarrato era stato entrato prima (un modello senza ante) la sua gente arriva da fuori.
10. **Le promesse della bibbia alla Genesi** (`biblePromises`, dopo gli interni per ruolo): i luoghi che la bibbia nomina e il mondo non ha in
    nessuna forma (né regione, né nome della riserva, né cosa) diventano promesse legate alla terra libera attorno al principio (un edificio se
    la prima parola del nome lo dice, `biblePlaceRole`), le persone che nessun individuo è diventano persone promesse. Mai due volte.

## Alternative scartate

- **La sostituzione dei luoghi composti e mai visti** (via C, L10): l'autore ha scelto B; si può aggiungere dopo, se le trame risultano
  costrette.
- **Il nome non dichiarato ripetuto due volte registrato lo stesso**: senza il genere il legame sarebbe un'ipotesi (una regione col nome di una
  persona); meglio togliere la frase.
- **La porta bloccata a caselle** (le caselle solide davanti alla porta): sembrerebbe aperta e non lo sarebbe (regola 10); la porta chiusa del
  modello lo è e lo sembra.
- **Un segno del visto in un file a parte**: il piano è già ciò che si salva di un luogo e ciò che il kernel rilegge; i segni stanno con lui.
- **La gente detta dentro subito, anche a luogo caricato**: farla nascere fra due tick vorrebbe riposare il luogo davanti a chi lo guarda; entra
  al caricamento successivo, la porta si apre subito.

## Conseguenze

- Kernel 0.13.34: un file nuovo dell'universo (`world/promises.json`, già ammesso sotto `world/`), campi facoltativi (`ChunkPlan.promise`,
  `ChunkPlan.seenParts`, `Region.promise`, `Nucleus.promise`, `structure.shut`); gli universi restano buoni.
- Una risposta che nomina cose nuove senza dichiararle costa una chiamata in più, una volta.
- I tre testi coperti sono la battuta, il dialogo e la trama; le storie degli individui e i cartelli scritti dal Narratore non dichiarano ancora
  (le loro famiglie e le loro storie si controllano coi nomi simili, ADR-0346, ADR-0348).
- L9 (una via sola anche online) trova le promesse fatte: un luogo di un edificio promesso lo compone già il kernel.
- Sicurezza: nessuna superficie nuova (nessuna rotta, nessuna API Lua; il registro non esce; al client un solo booleano, `structure.shut`).
