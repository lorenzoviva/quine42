# ADR-0436 — L'Ingegnere sa che cosa c'è nel mondo: contesto, trappole e tetto ai token di risposta

Data: 2026-12-25 · Stato: accettato · Applica: [ADR-0415](0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md) (K3 budget: tetto ai token di risposta per compito sui varchi; Concilio: ciò che l'Ingegnere riceve, senza nuove primitive Lua) · Estende: [ADR-0417](0417-il-contratto-vivente.md) (`CENSUS` e `engineerReference()`), [ADR-0419](0419-le-mancanze-di-primitive-nel-registro-del-concilio.md) (mancanze `gap` per il tetto di risposta), [ADR-0424](0424-il-livello-dell-ingegnere-in-lobby.md) (costi dell'Ingegnere) · Tocca: [ADR-0099](0099-proxy-gemini.md), [ADR-0197](0197-chiavi-openrouter-e-turno.md), [ADR-0291](0291-via-diretta-anthropic.md), [ADR-0336](0336-endpoint-compatibile-modelli-aperti.md), [ADR-0106](0106-coda-cli-isolata.md), [ADR-0435](0435-cio-che-il-kernel-da-a-lua-e-una-tabella.md) · Riferimenti: [`docs/architettura/concilio.md`](../architettura/concilio.md), [`docs/architettura/gemini.md`](../architettura/gemini.md), [`docs/architettura/costi.md`](../architettura/costi.md), [`docs/architettura/contratto.md`](../architettura/contratto.md), la voce V-076 del [registro](../sicurezza/registro.md) (T805)

## Contesto

Il banco dell'Ingegnere (T787) ha mostrato tre limiti di ciò che il kernel dava all'Ingegnere e alle vie dei modelli:

1. **L'Ingegnere non sapeva quali oggetti e moduli posabili esistono nel mondo.** `mechanic.design` riceveva soltanto una riga coi capi vestibili, mentre `forge.code` e `forge.fix` non ricevevano nemmeno gli id esatti degli oggetti (`items.def`, `inventory.*`) né dei moduli posabili (`world.place`). Così l'Ingegnere inventava id inesistenti (`"moneta"`, `"fish"`, `"wood"`) o nomi di moduli che il mondo non aveva.
2. **Le trappole reali del motore restavano fuori dal riferimento.** Dopo che ADR-0435 (T804) ha eliminato le trappole su `userdata` e sulle liste vuote del magazzino, ne restavano tre vere nel comportamento del motore: i campi aggiunti al componente del viandante spariscono alla riapertura se non salvati in `world.store_set` e ricaricati; `ui.slot` prende l'id del pannello del manifest (non l'id del modulo) e un pannello `mode = "thing"` si apre solo da `ui.open`; `world.say` chiamato da `update` raggiunge solo chi ha causato il giro.
3. **Le vie verso i modelli non avevano un tetto comune ai token di risposta per compito.** I modelli Google su Gemini e su OpenRouter uscivano senza tetto (`maxOutputTokens` / `max_tokens` assenti), Anthropic e OpenRouter usavano solo il tetto del modello (fino a 32 000 anche per una battuta), e la coda degli abbonamenti non passava `CLAUDE_CODE_MAX_OUTPUT_TOKENS`. Un modello impantanato o ripetitivo poteva consumare decine di migliaia di token in una singola chiamata, e una risposta tagliata a metà finiva spesso al parser JSON come errore generico invece di essere riconosciuta come troncamento.

## Decisione

1. **Contesto del mondo per l'Ingegnere (`src/kernel/agents/engineer.ts`).**
   `buildEngineerContext(input, limit = ENGINEER_CONTEXT_LIMIT)` costruisce in inglese un elenco compatto degli **oggetti del mondo** (id esatti per `inventory.*` / `items.*`, nome, categoria, se vestibile con zona ed eventuali bonus) e dei **moduli posabili** (`plainThing` per `world.place`, con eventuale `unique`), ordinati per pertinenza con la richiesta senza mai copiare parole del viandante, bilanciati fra categorie (priorità ai vestibili/bonus, poi rotazione fra categorie) e serrati rigidamente entro **`ENGINEER_CONTEXT_LIMIT` = 4 800 caratteri**.
   `Kernel.engineerContext(hint?)` lo assembla da `this.content.items` e `this.modules` (`this.plainThing(m)`), escludendo i moduli fatti a mano (`origin === 'disco'`) e i moduli modificati dal giocatore (`repo.lastAuthorOf(m.manifestPath) === 'player'`).
   Il blocco è passato a `forge.code`, `forge.fix` e `mechanic.design` e inserito nel **prompt variabile** (`prompt`), **mai** nella testa `system` messa in cache: il prefisso stabile (`engineer.md` + `engineerReference()` + bibbia) resta identico per ogni richiesta del mondo, preservando la cache.
   *Scartata*: mettere gli oggetti nel `system`. Ogni pacchetto di oggetti nuovo invaliderebbe la cache dell'Ingegnere.

2. **Le tre trappole aperte nel riferimento dell'Ingegnere (`src/kernel/contract.ts`).**
   In coda a `engineerReference()` (`ROLE_TAILS.engineer`) compare la sezione `### What has tripped who wrote before you` con le sole tre trappole che restano dopo ADR-0435:
   - persistenza dello stato del viandante tramite `world.store_set` + riallineamento in `update`;
   - id del pannello su `ui.slot` e apertura tramite `ui.open` per `mode = "thing"`;
   - destinatario di `world.say` fuori dalle azioni (`update`).
   Nessuna menzione a `userdata` né alle liste vuote nel magazzino (risolti da ADR-0435).

3. **Tetto ai token di risposta per compito su tutte e cinque le vie (`CENSUS` e varchi).**
   - `src/kernel/ai/models.ts` definisce `DEFAULT_MAX_OUTPUT_TOKENS = 8_192`, `MAX_OUTPUT_TOKENS = 32_000`, `clampMaxOutputTokens`, `TextCall.maxOutputTokens` e l'errore **`TruncatedAnswer`**.
   - Ogni riga non-decisione di `CENSUS` (`src/kernel/coefficients.ts`) dichiara `maxOutputTokens` (`maxOutputTokensFor(task)`): **4 096** per testi brevi, dialoghi, giudizi, fisica, regole, domande Lua; **8 192** per bibbia, concetti, trame, individui, pacchetti, interni, reti, azioni; **16 000** per codice e meccaniche (`forge.code`, `forge.fix`, `mechanic.design`), ambienti/masse/tipologie/planimetrie/sottosuoli e musica; **32 000** per `model.sculpt`. `npm run contratto` riporta la colonna `Token` in `docs/architettura/contratto.md`.
   - `Council.write` imposta `maxOutputTokens: maxOutputTokensFor(task)` su ogni chiamata e tutte e cinque le vie lo impongono sul server (il client non può alzarlo né toglierlo, **V-076**):
     1. **Google** (`src/kernel/ai/gemini.ts`, `server/geminiProxy.ts`): `generationConfig.maxOutputTokens` + intestazione `x-quine-task`; `GeminiGate` riscrive il campo con `geminiRequest(body, task)` su `geminiRoute` e `direct()`.
     2. **OpenRouter** (`src/kernel/ai/openrouter.ts`, `server/openrouterProxy.ts`): `max_tokens` su **tutti** i modelli, compresi quelli Google; `OpenRouterGate.chatRequest(body, task)` impone il tetto del compito su tutti i modelli e usa quel limite per trattenere la spesa.
     3. **Anthropic** (`src/kernel/ai/anthropic.ts`, `server/anthropicProxy.ts`): `max_tokens` + `x-quine-task`; `AnthropicGate.messagesRequest(body, fable, task)` prende il minimo fra il tetto del modello e quello del compito.
     4. **Endpoint compatibile** (`src/kernel/ai/compatible.ts`, `server/compatibleModels.ts`): `CompatibleEndpoint.forward(body, signal, task)` serra `compatibleBody` a `min(COMPATIBLE_MAX_TOKENS, maxOutputTokensFor(task))`.
     5. **Coda degli abbonamenti** (`src/kernel/ai/subscription.ts`, `server/subscriptionQueue.ts`, `tools/abbonamenti/api.ts`, `tools/abbonamenti/servi.ts`): `enqueue` e `serveOne` serrano al tetto del compito; `childEnv` rimuove qualunque `CLAUDE_CODE_MAX_OUTPUT_TOKENS` ereditato e passa solo il tetto del compito alla CLI.
   - Il canale IPC dei mondi (`src/session/worldProcess.ts`, `server/worldHost.ts`) inoltra `x-quine-task` validato anche per `gemini` e `anthropic` oltre a `openrouter`.

4. **Riconoscimento del troncamento, singolo ritentativo e registrazione nelle mancanze.**
   Ogni via riconosce la risposta tagliata prima di leggere il JSON e lancia `TruncatedAnswer`: `finishReason === 'MAX_TOKENS'` (Google), `finish_reason === 'length'` o `native_finish_reason` `MAX_TOKENS`/`max_tokens` (OpenRouter), `stop_reason === 'max_tokens'` (Anthropic ed endpoint compatibile), `stop_reason === 'max_tokens'` o errore sul limite di output in `servi.ts` → `QueuedAnswer.truncated` (coda CLI).
   `Council.write` cattura `TruncatedAnswer` e riprova **una sola volta** (due tentativi in tutto); se anche il secondo tentativo è tagliato, chiama `Council.onTruncated` — collegato in `Kernel` a `noteShortfall` con esito `gap` e `needs: { kind: 'limit', name: 'maxOutputTokens' }` in `world/shortfalls.json` — e rilancia l'errore.

5. **Riconto dei token e dei costi dell'Ingegnere.**
   Con `engineer.md` (6 239 caratteri) e `engineerReference()` (54 176 caratteri, totale 60 415, +44 439 sulla base di 15 976 = +12 697 token stabili a 3,5 caratteri/token) più il contesto del mondo sul seme (2 308 caratteri = +659 token nel prompt variabile, mai in `prefix`), `CALL_TOKENS` in `src/kernel/coefficients.ts` sale a `forge.code: { prompt: 32700, prefix: 26000, output: 2259 }` e `forge.fix: { prompt: 32900, prefix: 26000, output: 1100 }`. La tabella in `docs/architettura/costi.md` è aggiornata al 25/12/2026 (`engineerTiers`).

## Misura sul banco dell'Ingegnere (Sonnet 5.5)

Misurata con `lab/scripts/banco-ingegnere.ts` sulle 10 richieste della serie su `strong-claude` (Sonnet 5.5 via CLI Claude in abbonamento, spesa Google `0,000 $`), confrontando la chiamata precedente (`prima`: solo capi vestibili, senza le tre trappole nel riferimento) con la chiamata di questa ADR (`singola`: contesto del mondo nel prompt variabile, scena e tre trappole in `engineerReference()`), con prove nel mondo (`--prove`) e giudizio cieco di `claude-opus-5-6` (`--giudizio claude-opus-5-6 --gruppo t805`):

| Riga | Braccio | Prove | Entra alla prima | Entra | Casi che passano | Senza guasti nel mondo | Ricorda | Voto di `claude-opus-5-6` | Chiamate | Prompt a richiesta | dalla cache | Uscita | $ a richiesta | Secondi |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `strong-claude` | `prima` | 10 | 7/10 | 10/10 | 15/18 | 9/10 | 1/6 | 4,3 | 1,3 | 39k | 70 % | 4,2k | 0,075 | 31 |
| `strong-claude` | `singola` | 10 | 8/10 | 10/10 | 16/18 | 10/10 | 4/5 | 6,6 | 1,2 | 38k | 74 % | 3,9k | 0,067 | 28 |

Nel duello cieco `singola` batte `prima` **9 a 1** (voto medio **6,6 contro 4,3**, +2,3 punti): vince su `costruire` (7 vs 2), `legge` (7 vs 4), `mercato` (7 vs 6), `stagioni` (5 vs 4), `banca` (7 vs 4), `bisca` (8 vs 1), `furtivo` (7 vs 6), `pesca` (8 vs 6) e `giornale` (6 vs 5), perdendo solo su `fionda` (4 vs 5). Il contesto del mondo nel prompt variabile lascia intatta la cache del `system` (74 % dalla cache contro 70 %) e il minor numero di riparazioni riduce sia il costo medio (0,067 $ contro 0,075 $) sia il tempo (28 s contro 31 s). La persistenza alla riapertura (`Ricorda`) sale da 1/6 a 4/5, con 0 guasti nel mondo su 10 richieste.

## Conseguenze

- **Versione**: `Z` (0.14.56). Nessuna primitiva aggiunta a Lua; cambia ciò che il Concilio manda ai modelli e i tetti di sicurezza dei varchi.
- **Sicurezza (V-076)**: nessuna via può più emettere una richiesta senza tetto ai token di risposta; un client o un file di coda manomesso non può alzare né togliere il limite (`tests/sicurezza/tetto-risposta.test.ts`).
- **Impatto sui costi stimati**: +0,001 $/richiesta su Gemini 3.8 Flash (0,052 → 0,053 $) e +0,01 $/richiesta su Sonnet 5.5 (0,10 → 0,11 $) e Opus 5.6 (0,20 → 0,21 $), a fronte di una riduzione attesa degli errori su id inventati e trappole del motore.
- **Che cosa resta**: su `/api/gemini`, `/api/openrouter` e `/api/anthropic` in sviluppo locale (solo loopback), chi invia `x-quine-task: model.sculpt` ottiene il tetto massimo del censimento (32 000), comunque sempre dentro il tetto giornaliero in dollari del varco.
