# ADR-0308 — Il debugger dell'editor MJ: la corsa a passi, la riga del nodo, i conti

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T520 (l'autore il 26/11: «come il debugger dei DevTools»)
- **Estende**: ADR-0118 (la traccia dei programmi), T518 (le corse dell'editor in un worker), T519 (l'editor rifà solo ciò che è cambiato)

## Contesto

L'editor MarkovJunior (`lab/editor/`) mostra la generazione a gruppi di passi (i fotogrammi della corsa, T59c, T518) e la traccia in testo
(ADR-0118) dice per nodo che cosa ha fatto in tutta la corsa. L'autore ha chiesto di più, come il debugger del codice: l'istruzione in
esecuzione illuminata nel codice; passo, avanti di un nodo, di N passi, fino a un punto d'interruzione; al passaggio del mouse su
un'istruzione se e quante volte corrisponde, per una probabilistica la stima delle sostituzioni (`one` 1 su 26, `p=0.5` 13 su 26); le
istruzioni già eseguite coi loro conti, i `markov` coi loro giri, quelle con `steps` le loro statistiche. E i dati in una forma che
l'assistente dell'editor (T521) possa leggere.

Tre cose mancavano: il compilatore non diceva dove è scritto un nodo; il motore sapeva solo fare una corsa intera (`run`) o un'altra corsa
a pezzi su una griglia data (`Stepper`, ADR-0164, che non è la corsa di `run`); nessuno contava le corrispondenze di un nodo su una griglia
qualsiasi.

## Decisione

1. **Dove è scritto un nodo** (`compileMjx(…, { sources: true })` → `MjxModel.sources`): una mappa da ogni nodo compilato alla sua fonte
   (`NodeSource`: prima e ultima riga dell'elemento, il tag, le righe delle regole; per un nodo importato il file, la riga lì e `via`, la riga
   dell'`<import>`). Solo a richiesta: il programma compilato resta identico (la chiave di T519 è il suo JSON), e le corse, le forme e il
   Concilio non la vedono. Il lettore XML dà anche la riga di chiusura di ogni elemento (`XmlElement.end`).
2. **La corsa a passi è la corsa di `run`** (`RunCursor` in `src/mj/engine.ts`): il ciclo di `run` diventa un oggetto (`RunLoop`) che `run`
   gira tutto in una volta e il cursore qualche turno alla volta (`advance(turns, stop)`), tenendo fra due chiamate il suo `current`, i suoi
   pezzi e il suo generatore; qualunque taglio dà gli stessi passi e la stessa griglia, voxel per voxel, nelle due semantiche (test anche su 40
   modelli del seme), e una corsa d'altri in mezzo resta la sua. `run` non cambia (la suite intera lo dice). L'osservatore della corsa
   riceve anche i passi del nodo dall'ultima ripartenza (`NodeStep.count`), ciò che `steps` conta.
3. **Le corrispondenze di un nodo** (`countMatches`): pura, su una griglia qualunque, per regola, ogni variante della simmetria contata come la
   tiene la lista del nodo (le varianti dell'originale nella sua semantica): dove l'ingresso sta e dove cambierebbe qualcosa. Le
   corrispondenze del nodo sono le prime nella semantica dell'originale (e per un nodo che inferisce), le seconde nella nostra.
4. **Il debugger** (`MjDebugger`, `src/mj/debug.ts`, puro): i nodi nell'ordine dell'XML (`#n` come la traccia), con la riga e ciò che hanno
   fatto finora (passi, celle, regole applicate, «lettera → lettera», scatola, passi contro `steps`, entrate; un contenitore i passi dentro di
   lui); l'ultimo passo e la catena dalla radice; i traguardi `step` (N azioni), `node` (fino al primo passo di un altro nodo), `break` (le
   righe: un nodo a ogni suo passo, un contenitore quando la corsa ci entra, una riga di regola quando quella regola si applica); le
   corrispondenze di un nodo di regole con la stima (`one` 1, `prl` la somma delle probabilità, `all` al più tutte, «esaurito» se ha fatto i
   suoi `steps`). Un passo del debugger è un nodo che agisce: i turni della semantica dell'originale in cui nessuno agisce si attraversano; il
   numero del passo è quello della corsa (i fotogrammi contano uguale). Lo stato (`DebugState`) è un dato semplice, serializzabile: lo legge
   l'editor e lo leggerà l'assistente (T521); le lettere sono quelle del programma (lo sfondo è il primo dei `values`, non «.»).
5. **Nell'editor**: un worker suo (`lab/editor/debugworker.ts`) tiene la corsa fra due comandi e va a fette di 40 ms, così «⏸ Pausa» la ferma
   dove è e la pagina resta libera; a ogni fermata manda lo stato e la mesh della griglia. La barra (`lab/editor/debugui.ts`): «🐞 Debug»
   (la griglia prima del primo passo), «↓ Passo» (F11), «⤼ Nodo» (F10), N «⏩ Passi», «▶ Continua» (F8), «⟲», «✕»; i punti d'interruzione
   con un clic sui numeri di riga; la riga del nodo del passo accesa in giallo, i contenitori più tenui, la regola applicata in verde, nel
   margine le righe dei nodi che hanno agito; il suggerimento sul nodo sotto il mouse (al tocco, sotto il dito) coi conti; la scatola gialla
   delle celle cambiate nella vista. Una modifica del testo chiude la corsa del debugger: riparte da capo al comando dopo. La riproduzione
   a gruppi di passi resta com'era.

## Conseguenze

- Il debugger gira la corsa senza tempo massimo (la ferma la pausa) col tetto di passi dell'editor: un programma che nel render finisce per
  il tempo qui va oltre. Sul forte dell'autore (37,5 milioni di celle): aperto in 1 s, un passo della `map` 1,5 s con la mesh, la pausa in
  meno di 200 ms, la pagina mai ferma oltre 15 ms; il conto delle corrispondenze sulla griglia intera fino a 1,5 s. Lì il debugger ha già
  mostrato un nodo che gira a vuoto (un `prl` che agisce 700 000 volte senza cambiare una cella).
- I nodi dentro `<pieces>` restano uno solo, il nodo `pieces` (come nella traccia): girano un pezzo alla volta.
- Non c'è il passo indietro: si torna con «⟲» e si va avanti (la corsa è deterministica).
- `RunCursor` e `countMatches` sono del motore e si possono usare altrove (un banco che si ferma a un nodo); `Stepper` resta per ciò che
  la pagina fa girare a ogni tick.
