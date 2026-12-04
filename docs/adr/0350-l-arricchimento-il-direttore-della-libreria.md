# ADR-0350 — L'arricchimento: il direttore della libreria

Data: 2026-12-04 · Stato: accettato (task T666 del backlog, il passo L7 della catena di
[`docs/design/mondo-dalla-libreria.md`](../design/mondo-dalla-libreria.md) § 11.1 e § 13) · Riferimenti: ADR-0342 (la direzione), ADR-0344 (il
compositore), ADR-0345 (le distribuzioni), ADR-0346 (la riserva dei nomi), ADR-0347 (i ruoli e gli interni per ruolo), ADR-0348 (la riserva degli
individui), ADR-0133 (le regolazioni fisse a partita in corso), ADR-0247 (il tetto orario delle strutture), ADR-0245 (il raggio), ADR-0130 (le
mancanze), ADR-0143 (la generazione differita), ADR-0113 (chi paga), ADR-0056 e ADR-0195 (le carte); le risposte dell'autore in
[`docs/pipeline/domande/T659.md`](../pipeline/domande/T659.md) (4 A e 5 A)

## Contesto

Dopo L1-L5 il kernel compone i luoghi dalla libreria, ma la libreria cresceva solo alla Genesi e per i ritmi legati ai luoghi attraversati (un
pacchetto d'oggetti ogni 10 luoghi, un tipo d'abitante ogni 7, una sessione del Concilio al terzo luogo e poi ogni 12). Le riserve dei nomi e degli
individui finiscono, le regioni nuove le disegna solo lo studio, gli interni per ruolo e le strutture per ruolo nascono solo alla Genesi, e i mondi
di prima non hanno niente di tutto questo. Lo studio (§ 11.1) chiede un direttore come quelli dei modelli, degli interni e dei mestieri, che misuri
ciò che manca e lo chieda al Concilio in sottofondo. L'autore (T659, 3/12 sera): un tetto solo nella lobby, «contenuti nuovi all'ora», oltre a
quello delle strutture; la manopola «Luoghi nuovi» ne diventa il ritmo e la stima oraria lo dichiara; i generi li ordina il kernel per ciò che
manca di più (risposta 5 A). La carta va a ciò che l'IA scrive davvero: la regione coi suoi pesi e i suoi nomi, la struttura, la famiglia
(risposta 4 A).

## Decisione

1. **Le mancanze della libreria** (`libraryDeficits`, `src/kernel/library.ts`) sono una funzione pura dello stato che il kernel misura
   (`Kernel.libraryState`): per ogni regione del Concilio e per le terre comuni, i pesi se non li ha, i nomi di luogo quando ne restano meno di un
   quarto di quanti ne vuole (`namesWanted`), i nuclei di una terra abitata quando ne restano meno della metà (`nucleiWanted`); l'interno di un ruolo
   che il mondo usa e non ne ha, se la libreria ha mobili; una struttura di un ruolo che una terra vicina pesa e la libreria non ha intera (né
   unica); una regione nuova dove un viandante cammina nelle terre comuni a più di sei luoghi da ogni regione (una per cella di 8 luoghi, al più 48
   regioni); i ritmi di prima come mancanze: un tipo d'abitante sotto 8 (`CAST_FLOOR`), gli oggetti sotto 120 (`ITEMS_FLOOR`), la soglia per la
   loro manopola, una sessione del Concilio dovuta (la prima dopo tre minuti, poi una al giorno del mondo, stirata dalla manopola). Le promesse
   hanno il loro posto (L8 le registra); oggi nessuna. Contano solo le terre entro 8 luoghi da un viandante; la generazione differita le conta
   tutte.
2. **L'ordine** (`orderDeficits`): le promesse, poi ciò che ha un posto dal più vicino, poi il resto; fra pari ciò che manca di più, poi i generi
   nell'ordine di `LIBRARY_GENRES` (gli interni prima della struttura dello stesso ruolo), poi la chiave. Mai l'ordine in cui le cose accadono.
3. **Il direttore** (`LibraryDirector`, `src/kernel/librarydirector.ts`, `Kernel.enriching`) ogni pochi secondi chiede al Concilio una cosa
   alla volta. Lavora solo quando c'è chi paga per il mondo (`comune`, regola 8i: ogni chiamata dice `chi`), mai su uno specchio, coi modelli
   locali, in un universo che si legge soltanto, a mondo fermo (Genesi, ritmo del master) né con la manopola a zero; ciò che non arriva è una
   mancanza nel registro (ADR-0130) e non si richiede nella stessa sessione; il mondo resta com'era e il gioco non si ferma.
4. **Il tetto**: «Contenuti nuovi all'ora» (`ai.newContentsPerHour`, 12 se non detto, da 0 a 120, nella lobby, fisso a partita in corso come ogni
   regolazione, ADR-0133) per la manopola «Luoghi nuovi» (`chunks`), che ne è il ritmo: a 0,5 la metà, a zero niente. Ogni cosa chiesta conta
   nell'ora del mondo, riuscita o no. Le strutture di un ruolo stanno anche dentro «Strutture nuove all'ora» (lo Scultore, ADR-0247). La
   generazione differita non ha tetto orario.
5. **I compiti** (cinque righe del censimento, ognuna con la manopola `chunks` e il tetto `newContentsPerHour`, regola 8b-bis; compiti comuni,
   pagati dal mondo): `library.region` (il Cartografo: una regione nuova, `drawRegion`, posta con `placeRegion` dove nessuno ha un piano né un
   luogo caricato, nella direzione in cui va il viandante, coi suoi nomi nello stesso commit; o i pesi di una regione o delle terre comuni,
   `weighLand`: una distribuzione del mondo o una nuova, che si aggiunge al modulo e non ne cambia nessuna), `library.names` (`drawNames` per una
   terra sola), `library.people` (`drawNuclei` per una terra sola, i nuclei in coda alla riserva), `library.interiors` (`designRoleInterior` per un
   ruolo), `library.structure` (il concetto di una struttura di un ruolo, un nome comune, `drawStructureConcept`; poi lo Scultore, poi il ruolo e
   l'unicità sulla voce). Ognuno è una voce intera, passa dai controlli di sempre (`cleanText`, la quarta parete, nessun nome come uno scritto,
   `namesErrors`, `reserveErrors`, `distributionsErrors`, il validatore dei manifest), torna una volta col motivo, ed entra in un commit del
   Concilio. I pacchetti, i tipi d'abitante e le sessioni sono quelli di sempre (`growContent`, `growCast`, `holdSession`), coi loro tetti per
   sessione, chiesti dal direttore invece che dai luoghi.
6. **Le carte** (risposta 4 A): una regione del Concilio è una carta (`region:<id>`, coi suoi pesi e i suoi nomi; mai una regione del master né
   un'isola), un nucleo della riserva è una famiglia (`household:<nomi>`), che i suoi individui prendono quando è posato; una struttura è la carta del
   suo modello, che porta anche il costo del concetto. I nomi aggiunti a una regione che c'è e gli interni per ruolo non fanno carte: il loro costo è
   del mondo. Le carte nuove restano sul server: l'atlante ai client esce coi campi di sempre e la riserva non esce.
7. **La stima oraria** dichiara l'arricchimento (la riga «Arricchimento della libreria»): ciò che un'ora di cammino chiede alla libreria (10, un'ipotesi
   finché una run non la misura), entro il tetto per la manopola, per le chiamate di un contenuto secondo un miscuglio dei cinque compiti, una su
   cinque rimandata; i tipi d'abitante, i pacchetti e le sessioni prendono ciò che il tetto lascia, nell'ordine del direttore.
8. **`npm run genera`** usa lo stesso direttore dopo i luoghi della spirale, su tutto il mondo e senza tetto orario: un passo `libreria:<genere>:<cosa>`
   per mancanza, al più 80 a run, mai una sessione.

## Alternative scartate

- **Un tetto per genere** (risposta 5 B): più manopole, e il consumo non si legge in un numero.
- **I ritmi di prima accanto al direttore**: la libreria crescerebbe ancora per i luoghi attraversati, non per ciò che le manca.
- **Le sessioni fuori dal tetto**: sono chiamate che il mondo fa da sé; dentro, il tetto dice davvero il consumo del mondo, e vengono per ultime.
- **Una carta per ogni nome della riserva**: centinaia di carte di una riga; la carta del nome è quella della regione.
- **La regione nuova scelta dal kernel con un nome della riserva**: una regione è un concetto del mondo, la scrive il Cartografo.
- **Le promesse già qui**: il loro registro, il legame alla terra libera e lo scheletro sono di L8; il direttore ha il loro posto in testa all'ordine.

## Conseguenze

- I luoghi non fanno più nascere pacchetti, tipi d'abitante né sessioni: un mondo cresciuto (più di 120 oggetti e 8 tipi) non ne chiede più.
- La manopola «Luoghi nuovi» regola due cose finché c'è il Cartografo (la parte dei luoghi che scrive, e il ritmo dell'arricchimento); con L9
  resterà solo il ritmo.
- I mondi di oggi, giocando online, ricevono i pesi, i nomi, la gente e gli interni delle terre vicine ai viandanti; il giro del generatore (L11)
  li scrive per tutto il mondo con `npm run genera`.
- Kernel 0.13.32: campi facoltativi in più (`ai.newContentsPerHour`, la carta di una regione e di un nucleo), gli universi restano buoni.
- Sicurezza: nessuna superficie nuova (nessuna rotta, nessuna API Lua, nessun campo nuovo al client: `newContentsPerHour` è fra le regolazioni
  della lobby che il client già legge, come `newStructuresPerHour`; i file che il Concilio scrive sono in `councilMayWrite`).
