# ADR-0424 — Il livello dell'Ingegnere in lobby: standard, performante, massimo, col tetto a richiesta

Data: 2026-12-24 · Stato: accettato · Riferimenti: ADR-0207 (i livelli dello Scultore delle strutture, la stessa forma), ADR-0133 (le regolazioni si
fissano entrando), ADR-0113 e ADR-0188 (chi paga), ADR-0248 (il consumo dichiarato), ADR-0291 (la via diretta ad Anthropic), ADR-0336 (l'endpoint
compatibile), ADR-0407 (Opus 5.6), ADR-0417 (il Contratto), studio `docs/design/confine-kernel-universo.md` § 7.2, risposta 7 A dell'autore, T777

## Contesto

Con la norma di ADR-0415 sempre più logica nasce come Lua che l'Ingegnere scrive, col modello di testo dell'universo (di solito Flash-Lite). Un
master che vuole codice migliore poteva solo alzare il modello di tutto il Concilio, e pagarlo su ogni chiamata.

## Decisione

1. **`ai.engineerTier`**: `standard` (assente: il modello del Concilio, come prima), `strong` «performante», `max` «massimo». Vale per i tre compiti
   che scrivono codice, `forge.code`, `forge.fix` e `mechanic.design` (`ENGINEER_TASKS`); il concetto, la fisica e la revisione restano dove sono.
2. **Il modello, a elenco e per via** (`ENGINEER_MODELS`, `src/kernel/agents/engineer.ts`): `strong` Gemini 3.8 Flash con la chiave di Google, Sonnet
   5.5 su OpenRouter e sulla via diretta; `max` Argon, o Opus 5.6. **Un livello non abbassa mai** il modello che il Concilio ha già: se costa più di
   quello del livello, resta lui (la misura dei minimi del master, il prezzo d'uscita).
3. **Il tetto a richiesta** (`ENGINEER_CEILING`: 0,25 $ e 0,60 $). Una richiesta è una cosa forgiata, una riparazione o una meccanica, con le sue
   correzioni (`EngineerRequest`). Prima di ogni chiamata: se lo speso più una chiamata cara quanto la più cara di quelle fatte passa il tetto, la
   richiesta **continua col modello del Concilio**, e il feed lo dice una volta. Non si ferma: a `standard` quelle correzioni ci sarebbero comunque.
   Il conto è quello del registro dei consumi, chiamata per chiamata (`TextCall.onRecord`, che gli adattatori chiamano accanto a `onCall`): due
   richieste insieme non si mescolano.
4. **Una regolazione come le altre**: dalla Genesi e dalla lobby entra solo come una delle tre parole (`repairAiSettings`, `repairEngineerTier` in
   `readConfig`), a partita in corso non cambia per nessuno (8b-bis). **Chi paga non cambia** (8i): `chi` è quello della richiesta.
5. **Il consumo dichiarato**: la Genesi e la lobby (`src/ui/engineertier.ts`) dicono di ogni livello il modello, il costo di una richiesta con una
   correzione, il tetto e chi paga; la stima dell'ora mette le chiamate dell'Ingegnere nella Fucina sul suo modello. Low Detail rimette `standard`.
   I pesi di `forge.code` e `forge.fix` in `CALL_TOKENS` erano di prima che il riferimento dell'API crescesse: ora quelli misurati nello studio.
6. **Chi entra lo legge**: `engineerTier` è fra i campi di `ai` che `publicFiles` nomina, e con lui `sculptorTier`, che mancava: un giocatore vedeva
   sempre `standard`.

## Conseguenze

- Ogni livello fa una chiamata alla volta, come prima: i turni li aggiunge `T788`, se il banco dice che servono, sullo stesso `EngineerRequest`.
- Il tetto si guarda fra una chiamata e l'altra: una risposta sola che scappa può passarlo (al più 32 000 token d'uscita su Claude, 0,64 $ con Opus).
- Dove chi ospita manda `forge.code` a un endpoint compatibile (`QUINE_MODELLI_*`), vince la sua configurazione: lì il livello non cambia modello.
- Che un livello più alto scriva codice migliore non è misurato: lo dirà il banco di `T788`.
- Confine: il Concilio (il modello di un compito) → espone `ai.engineerTier`. A Lua non arriva niente. Kernel 0.14.42, il contratto non cambia.
