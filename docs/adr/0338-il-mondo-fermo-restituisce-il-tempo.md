# ADR-0338 — Il mondo fermo restituisce il tempo, e dice perché il Concilio tace

Data: 2026-12-02 · Stato: accettato (task T656 del backlog) · Completa: ADR-0107 (il ritmo di ogni viandante), ADR-0110 (ogni mondo di molti è un processo), ADR-0335 (il complesso a passi)

## Contesto

Il 2/12 l'autore ha giocato orichalcum, appena finito dal generatore, dal server di sviluppo della cartella degli universi: «le casette in
centro sono quelle medievali, fa scatti indietro nel tempo, in 5-10 minuti non si è generato nulla, nessun log sul server». Su una copia
(T656):

- **Gli scatti.** Il processo del mondo resta fermo da 1 a 14 s mentre esegue in un turno un programma MarkovJunior: le case comuni e i
  forni 1-3 s, la vestizione di un seme del blocco steampunk (voxel, facciate, tetti e prova del cammino insieme) 5-14 s. Il client
  intanto cammina e manda i passi (20 al secondo); il mondo, ripartito, recupera al più 5 tick (`CATCH_UP`), così il credito di passo di
  ogni viandante (ADR-0107: il ritmo per 1,15, al più mezzo secondo) cresce di 5/60 s per una camminata di secondi: i passi sono tagliati,
  il server manda la `correction` e il viandante torna indietro. L'ora del mondo perde il fermo, e il client, più avanti di mezzo
  secondo, si rimette all'ora del server: anche la luce torna indietro.
- **Il Concilio muto.** Il `.env` della cartella da cui l'autore gioca non ha chiavi dei modelli: il server non dà al mondo né Gemini, né
  OpenRouter, né Anthropic, e il mondo apre con i modelli locali (`MockAiModels`, `offline`). Su un universo del Concilio i luoghi nuovi
  restano abbozzati (`localModelsAbroad`) e lo Scultore non scrive (`blocked`): tutto detto solo nel feed del master, niente sulla
  console di chi ospita.

## Decisione

1. **Il fermo si restituisce** (`SessionServer.stalled(secondi)`): il tempo che l'host non simula (oltre i tick che recupera) dà a ogni
   viandante il cammino di quei secondi al suo ritmo (per la stessa tolleranza), al più `STALL_CREDIT` (45 s, il silenzio dopo cui il
   sorvegliante uccide il mondo), ricarica per quei secondi il ritmo dei messaggi e porta avanti l'ora del mondo come quella dei client.
   Nel processo del mondo il timer che trova il fermo gira prima che il canale consegni i passi rimasti in attesa: il credito del fermo
   resta per 30 tick (`STALL_TICKS`, mezzo secondo), poi torna al tetto di mezzo secondo: il fermo non si mette da parte.
2. **La vestizione di un seme è a passi** (completa ADR-0335): `buildComplexSteps` rende anche prima delle facciate, dei tetti e della
   prova del cammino; il complesso è lo stesso voxel per voxel.
3. **Il server dice i fermi** (`Slices`, `STALL_MS` in `host.ts`): un silenzio di un secondo o più è una riga sulla console, con il
   turno più lungo (la forma e il suo modello, o un tick del mondo).
4. **Il server dice il Concilio**: all'apertura la via dei modelli che il server ha dato al mondo (`councilRoute`, mai una chiave: senza
   nessuna, dove metterle); a ogni battito il perché del Concilio fermo (`Kernel.councilHeld`: sola lettura, modelli locali, ritmo del
   master, Genesi in corso, comuni senza chi paga, budget, lo Scultore fermo), una riga quando si ferma, quando il motivo cambia e quando
   riprende.

## Alternative scartate

- **Il credito di passo a orologio vero, senza tick**: cambia ADR-0107 per tutti i messaggi e per i test che contano sui tick; il fermo è
  il solo caso in cui tick e orologio si separano.
- **Correggere il client** (ignorare le correzioni piccole): il server ha ragione su dove sta il viandante; il torto era il credito.
- **Recuperare tutti i tick persi**: il mondo correrebbe a raffica dopo ogni fermo (ADR-0110 lo evita apposta).

## Conseguenze

- Sulla copia di orichalcum, dopo la correzione, dieci minuti di cammino nel centro (2919 caselle) con fermi fino a 13 s: nessun ritorno
  indietro dell'ora, e le sole correzioni sono quelle contro i muri attraversati dal percorso di prova. Offline il tick costa ~18 ms di
  Lua (`sys.physics` ~9, `sys.wander` ~4), più dei 16,7 ms di un tick: anche senza fermi il mondo restava indietro e perdeva ora e
  credito a ogni giro del timer; ora non più, ma il costo dei sistemi resta da guardare. Una volta un tick è durato 4,9 s in `runModule`
  (il modulo non è stato riconosciuto).
- Il kernel sale a 0.13.22 (nessun formato cambia; 0.13.21 era già di ADR-0337 nello stesso giro). Il passo più lungo di un blocco resta la prova del cammino (4-6 s): da spezzare a
  sua volta se servirà; i programmi delle strutture (1-3 s) restano un turno ciascuno.
- Sicurezza: nessuna superficie nuova. Il credito di un fermo è il cammino al proprio ritmo nel tempo vero trascorso, quello che un
  client poteva comunque fare; non si accumula oltre il tick che legge i passi; un fermo non lo provoca il client più di prima.
