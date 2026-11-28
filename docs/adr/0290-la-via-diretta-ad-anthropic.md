# ADR-0290 — La via diretta ad Anthropic: `AnthropicGate`

- **Stato**: accettato
- **Data**: 2026-11-28
- **Task**: T585 (D/run-4, risposta dell'autore del 28/11: «sì alla via diretta ad Anthropic»)
- **Estende**: ADR-0099 (il varco della chiave di Gemini), ADR-0193 e ADR-0197 (OpenRouter e il suo varco), ADR-0205 e ADR-0207 (Opus e il livello dello Scultore delle strutture), ADR-0143 (la generazione differita), ADR-0262 (la coda sui crediti API)

## Contesto

Fino a oggi Claude arrivava al gioco in due modi: dalla coda degli abbonamenti (`server/subscriptionQueue.ts`, un processo della CLI per
richiesta; con `--api` sui crediti API, ADR-0262) o da OpenRouter (ADR-0193, ADR-0197), che aggiunge la sua commissione sulle ricariche e una
strada in più. La coda è lenta (un processo per chiamata, la CLI col suo prompt) e la generazione della run 4 deve spendere 100 $ di crediti API
che scadono l'1/12. Chi ospita il gioco usa più spesso una chiave di Anthropic che una di Google: con la sola chiave di Anthropic oggi il mondo
andava ai modelli locali.

## Decisione

1. **Il varco** (`server/anthropicProxy.ts`, `AnthropicGate`), come `GeminiGate`: è l'unico posto che spende `ANTHROPIC_API_KEY` per il gioco.
   - Modelli a elenco (`ANTHROPIC_MODELS` in `src/kernel/ai/anthropic.ts`): Opus 5.5, Sonnet 5.5, Haiku 5.5; Fable 5.1 e 5.2 solo con
     `ANTHROPIC_FABLE=1`. Mai un alias.
   - Il corpo rifatto campo per campo (`messagesRequest`): `model`, `max_tokens` (mai sopra quello dell'elenco: 32 000 per Opus, Sonnet e Fable,
     16 000 per Haiku), `system` in parti di testo coi segni `cache_control` di cinque minuti (al più quattro), `messages` di testo e immagini
     base64 (png, jpeg, webp, gif), `output_config` con `effort` e `format` `json_schema`. Strumenti, server di strumenti, `speed`, `service_tier`,
     `metadata`, `thinking`, campionamento e `stream` restano fuori.
   - A monte ogni chiamata va a flusso (`stream: true`): una risposta lunga dello Scultore delle strutture tiene viva la connessione (il `fetch`
     di Node chiude dopo cinque minuti senza intestazioni) e il varco mette insieme i pezzi (`assembleStream`) nel messaggio che l'adattatore
     legge; il ragionamento resta fuori dal messaggio.
   - Tetto di spesa al giorno, `ANTHROPIC_TETTO_GIORNALIERO` (10 $ se manca), la spesa in `universes/.anthropic-spend.json`
     (`server/folders.ts`, `anthropicSpend`). Una chiamata trattiene il suo prompt e tutta la risposta al listino finché non torna, e poi conta
     ciò che il suo `usage` dice. `ANTHROPIC_WORKSPACE_ID` per una chiave di nessun workspace, come la coda.
   - Due porte: la rotta `/api/anthropic` (`status`, `v1/messages`) solo da questa macchina e dalla stessa origine, nel server di sviluppo e
     nella preview, **mai** in `server/production.ts`; e `direct()` per i mondi di molti, che chiedono per il canale (`op: 'anthropic'`,
     `WorldOpen.anthropic`), e per i comandi di questa macchina. Il server di produzione vuole il tetto scritto se la chiave c'è
     (`productionProblems`).
2. **L'adattatore** (`src/kernel/ai/anthropic.ts`, `AnthropicAiModels`): lo schema del Concilio come uscita strutturata (`outputSchema`:
   `additionalProperties: false` su ogni oggetto, `nullable` come scelta con `null`); uno schema che l'API non prende (un 400 che lo nomina) o un
   oggetto senza proprietà vanno con lo schema nel prompt, come fa la coda, e quel compito va così da allora. Le foto dell'Artista come blocchi
   `image`. Il sistema in parti coi segni della cache (`systemParts`, gli stessi di OpenRouter, `cacheBreaks`). Il ragionamento è
   `output_config.effort` (`off` è `low`: Opus 5.5 non lo spegne); niente temperatura. Il costo dall'`usage` al listino di `prices.ts`
   (`anthropicCost`, data `ANTHROPIC_PRICES_READ_ON`: Haiku 5.5 e Fable 5.2 nuovi, Sonnet 5.5 legge la cache a 0,10). Come gli altri: ciò che non
   ha risposta non si ripete, 429, 5xx e 529 sì, il tetto (402) e un conto senza credito sono un `BudgetError`. Una chiamata per un modello di
   Google va al Claude del suo rango (`claudeFor`: Flash-Lite → Haiku 5.5, Flash → Sonnet 5.5, il resto → Opus 5.5).
3. **La scelta della via** (`withClaude`): con la chiave di Anthropic e senza chiave di Google, o se chi ospita lo dice (`QUINE_ANTHROPIC=sempre`),
   le chiamate per Claude vanno dirette (`ClaudeRoutedAiModels`, sopra Gemini o OpenRouter, che restano per le altre); senza altri modelli ogni
   chiamata va ad Anthropic. Il kernel lo sa da `AiModels.modelsRoute` (`anthropic`): `aiRoute()` è `anthropic`, e `sculptorsOn` vi tratta lo
   Scultore delle strutture come su OpenRouter (Opus 5.5 dall'1/12, i livelli `strong` e `max` del master; il livello `max` vuole Fable, e
   senza `ANTHROPIC_FABLE` la chiamata va a OpenRouter se c'è, altrimenti a Opus). Il gioco da soli lo chiede a `/api/anthropic/status`; un
   mondo di molti lo sa dal canale.
4. **`npm run genera`** sulla via diretta (`--via diretta|coda`): predefinita la diretta quando `ANTHROPIC_API_KEY` è nell'ambiente o nel `.env`
   (letta come la legge la coda, mai messa in `process.env`), altrimenti la coda, che resta per l'abbonamento. Sulla via diretta il varco gira
   nel processo, ogni chiamata va al Claude del suo rango o a `--modello`, `--sforzo` è lo sforzo, e `--tetto` è una percentuale del tetto del
   giorno della chiave. Il generatore della pipeline dice sempre la via (`generatore.via` in `config.json`, predefinita `coda`; con `diretta` non
   avvia la coda): così una generazione sull'abbonamento non trova la chiave nel `.env` e non passa all'API.
5. **La prova pagata** `lab/scripts/anthropic-prova.ts` (tetto 0,50 $; `--offline` senza spendere), rapporto in `lab/banco/anthropic/prova.md`.

## Alternative scartate

- **L'SDK ufficiale `@anthropic-ai/sdk`.** Il varco rifà il corpo campo per campo e lo manda con il suo `fetch`, come quelli di Google, di
  TypeSafe e di OpenRouter; l'adattatore gira anche nel browser e nel processo dei mondi, dove la chiave non c'è e un client dell'SDK non serve.
  Una dipendenza nuova del server per una chiamata sola non vale il suo peso (ADR-0098, V-014).
- **La coda sui crediti API** (ADR-0262) per la generazione: resta, ma un processo della CLI per chiamata e il suo prompt costano tempo e token.
- **OpenRouter per Claude anche con la chiave di Anthropic.** Una strada e una commissione in più; resta dove chi ospita non ha la chiave.

## Conseguenze

- Una chiave e una rotta nuove: la voce V-050 del registro di sicurezza, `tests/sicurezza/anthropic.test.ts`.
- Con la chiave di Google e senza `QUINE_ANTHROPIC=sempre` niente cambia: la via è quella di Google.
- In un mondo di molti con le chiavi dei giocatori su OpenRouter, se chi ospita ha la chiave di Anthropic le chiamate per Claude le paga quella
  (addebitate come ogni chiamata del server), non le chiavi dei giocatori.
- Il generatore della pipeline con `generatore.via: diretta` misura la spesa col tetto del giorno della chiave, non con `tettoApi` (che conta la
  coda).
- Sulla via diretta il tetto del giorno deve superare la spesa almeno di ciò che una chiamata trattiene (la risposta intera di Opus, 0,64 $): sotto, il varco rifiuta la chiamata e il passo della generazione finisce in errore invece di fermarsi al tetto (la prova: con 1,5 $ e 0,92 spesi nella Genesi il primo luogo non si è pianificato; con 2,5 $ sì, per 1,28 $ in tutto).
- Kernel 0.12.3: nessun formato cambia.
