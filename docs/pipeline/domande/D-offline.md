# D/offline — il mondo che si genera da sé, l'IA che arricchisce la libreria (2/12/2026)

L'autore (2/12 19:4x CET), dopo l'ok al task della pianificazione offline dalla libreria:
«Torniamo ad una situazione dove tutto può essere gestito algoritmicamente senza ricorso ai modelli generativi di IA, all'infuori della genesi.
L'IA generativa deve aggiungere contenuti al gioco, che devono auto-generarsi. Distribuiti nell'universo in proporzione coerente.
All'infuori delle interazioni dirette con il concilio, e le conversazioni con l'attore, non devono essere presenti limitazioni a giocare offline.
Arricchiamo anche la documentazione con questa visione per il progetto.»

Lettura dell'orchestratore: l'IA scrive la **libreria** (Genesi, poi arricchimento); il **mondo** (luoghi, edifici, complessi, veicoli,
oggetti, individui, nomi) lo compone sempre il kernel dalla libreria, con un seme, nelle proporzioni che la libreria dichiara.
Offline manca solo ciò che è conversazione: il Referente e gli altri del Concilio interpellati a voce, l'Attore.

Domande (consiglio in grassetto):

1. **Anche online** il luogo si compone dalla libreria (una via sola; l'IA non pianifica più i luoghi) — **A, consiglio** — oppure B: online il Cartografo continua a pianificare e l'algoritmo vale solo offline.
2. Dopo la Genesi l'IA aggiunge contenuti: **A, consiglio:** in sottofondo, quando c'è chi paga, entro il tetto orario delle strutture nuove (ADR-0247), scegliendo ciò che alla libreria manca per le proporzioni; mai bloccando il gioco. B: solo Genesi, generatore e richieste dirette al Concilio.
3. Proporzione coerente: **A, consiglio:** la Genesi scrive una distribuzione (per bioma, regione, quartiere: pesi di strutture, complessi, veicoli, oggetti, mestieri) e ogni contenuto nuovo arriva coi suoi tag e il suo peso; il kernel estrae col seme del luogo.
4. Nomi e descrizioni di luoghi e individui: **A, consiglio:** dalle riserve che la Genesi scrive (toponimi, nomi di persona, epiteti, frammenti di descrizione) combinate dal kernel, senza riscrittura successiva.
5. Individui senza Attore: **A, consiglio:** famiglia, mestiere e routine dal kernel; le battute da repertori per mestiere e carattere scritti dal Narratore (Genesi e arricchimento).
6. Azioni libere, fabbricazioni libere, «Esamina», combinazioni (oggi giudicate dal Narratore): **consiglio:** offline «Esamina» dalla `lore`, fabbricare solo con le ricette e le regole già scritte; ciò che è davvero nuovo conta come interazione diretta col Concilio.
7. Universi esistenti (neapolis, orichalcum, sidera, aurora): **consiglio:** un giro del generatore che scrive le riserve e la distribuzione che mancano (al posto di D/pregenera, che diventa superflua).

Documentazione: un ADR della visione, la riga nella visione di `AGENTS.md`, la panoramica e `docs/design.md`; primo task della catena, dopo le risposte.

## Risposte dell'autore (2/12/2026 sera, epoca 959) → T659

1. **Sì, una via sola**, ma restano dei problemi da risolvere:
   - **i nomi**: del luogo, del complesso, di un negozio o di una bottega, del lago o del fiume che passa di lì;
   - **i mobili dell'Architetto** da adattare (con WFC c'è un flusso con l'IA nel ciclo);
   - **la generazione differita**: un luogo chiesto online e raggiunto offline. Per esempio, online un NPC dice che la chiave è «nel carcere di Slutosta»; offline il viandante arriva lì, ma il kernel non ha nessun modello di carcere;
   - **gli NPC**: avrebbero pochissima varietà, sarebbero «uguali» e rischierebbero di condividere nomi e memorie.
2. **Sì**, insieme a ciò che dice il punto 1.
3. **Sì**, come già fanno le masse dei complessi. Si possono usare anche WFC e/o MarkovJunior.
4. **No.** Gli NPC devono essere realistici, e offline non si generano affatto. Si riusano quelli nati online. Nella generazione si possono aggiungere frasi di circostanza da dire durante le attività, oppure si riprendono le parole dette online. Mai nomi casuali senza IA né storie brutte: **la coerenza deve essere alta, e dove non c'è non si genera il dettaglio problematico.**
5. **Esatto**, vedi il punto 4.
6. **Come i punti 1 e 4:** offline queste azioni non ci sono (azioni libere, fabbricazioni libere, combinazioni nuove).
7. **Va bene.** D/pregenera diventa superflua.

Esito: la catena parte da **T659**, che scrive la visione (ADR e documenti) e lo studio che risolve i punti aperti del punto 1. Dallo studio l'orchestratore ricava i task del kernel.
