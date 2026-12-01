# L'assistente dell'editor MarkovJunior

> Livello 3 ([indice](../architettura-dettagli.md)). Studio: [`docs/design/assistente-editor.md`](../design/assistente-editor.md); decisione:
> [ADR-0322](../adr/0322-la-rotta-dell-assistente-dell-editor.md), che aggiorna ADR-0169 (i laboratori dei giocatori).

- **Che cos'è**: nell'editor dei laboratori il giocatore fa una domanda su un programma MarkovJunior e allega ciò che sceglie (il programma o
  una parte, la foto 3/4, lo stato del debugger, i voxel, l'errore); un modello risponde con una spiegazione e con sostituzioni nel testo, che
  il giocatore accetta o scarta. Oggi c'è la rotta (T626, A1); il pannello, gli allegati e il diff sono i task A3-A5 della catena di T521.
- **La rotta** `POST /api/assistant` (`server/assistant.ts`: `assistantHandler` nel server di produzione, `assistantRoute` nel plugin di Vite):
  solo con l'interruttore `laboratori` (`site/beta.json`; spento, 404 anche ai sottopercorsi), poi `gate`, un account (senza account, da questa
  macchina, il viandante detto o `me`), solo POST e JSON; nel server di produzione fra le rotte pesanti (`HEAVY`). Un mondo non la chiama.
- **Il corpo** (`src/mj/assistant.ts`, puro, senza adattatori: lo usano il server e, da A3, l'editor): `assistantRequest` lo rifà dai campi
  nominati con i loro tetti (`ASSISTANT_LIMITS`): `model` (`ASSISTANT_MODELS`: `gemini-3.8-flash` predefinito, `claude-opus-5-5`,
  `claude-sonnet-5-5`, `claude-haiku-5-5`), `prompt` 2 000 caratteri, `class` e `size` (una classe che non c'è vale `object`), `semantics`
  (`ours`, `mj`), `code` 200 KiB, `part` `{from, to, text}` 64 KiB, `photo` (PNG in data URL letto dall'intestazione, `pngOf`: 1 024 px di lato,
  1 MiB), `state` (`cleanState`: i campi di `DebugState` e, in `matches`, di `DebugMatches`; 64 KiB rifatto), `voxels` 64 KiB, `error` 4 000,
  `previous` `{prompt, say}`; il corpo intero 2 MiB (`ASSISTANT_MAX_BODY`). Il resto cade; oltre un tetto, 413.
- **Il prompt** (`assistantSystem`): il nucleo dello Scultore (`sculptorRole`), la sezione del mestiere che `specialtyOf` sceglie da classe e
  taglia (`sculptorSection`; l'Architetto per una struttura che cresce a regole), la sezione `prompts/agents/sculptor/editor.md`; dal seme, mai da
  un universo, senza i principi della quarta parete. Il server di produzione ha questi file nella build (`server/assistantSeed.ts`,
  `ASSISTANT_PROMPT_FILES`), quello di sviluppo li legge dal disco (`seedPromptsFrom`). Il testo dell'utente (`assistantPrompt`): la domanda e la
  volta prima, poi ogni allegato sotto un titolo (`## Program`, `## Lines N-M of the program` con i numeri, `## Debugger state at step S`,
  `## Voxels`, `## Error`), la foto in una parte sua.
- **Chi paga**: la **via A**, la sola in produzione, è la chiave di OpenRouter del giocatore (`OpenRouterGate.forward('chat', body, [who.id])`):
  mai la chiave del server, mai quella di un altro, e senza una chiave propria valida 402 con `link: true` prima di ogni chiamata; il corpo chiede
  la ritenzione zero (`provider.zdr`, che `chatRequest` conserva quando un corpo la chiede) e niente raccolta di dati; `max_tokens` 8 192
  (`ASSISTANT_MAX_TOKENS`). La **via B**, solo nel plugin di Vite (`author`) e solo per chi è su questa macchina senza una chiave propria: Gemini
  da `GeminiGate`, Claude da `AnthropicGate`, altrimenti OpenRouter con la chiave del server; ognuno col suo tetto al giorno. Tutti i modelli
  della rotta, Sonnet e Haiku compresi (T627), sono nell'elenco di OpenRouter; uno che non ci fosse risponderebbe 403 sulla via A.
- **Il ritmo**: `ASSISTANT_PACE` per account (cinque, poi una ogni dieci secondi), oltre a `CALL_PACE` per chiave e al ritmo per indirizzo.
- **La risposta** (`readAssistantAnswer`, sullo schema `ASSISTANT_ANSWER_SCHEMA`): `say` (8 000 caratteri), al più 64 `edits` `{find,
  replace}` con `find` non vuoto, `program` solo se il programma è allegato intero e sotto `WHOLE_PROGRAM_TOKENS` (4 000) token stimati; ciò che
  non è JSON è una spiegazione senza modifiche. La rotta dice `{ ok, via: 'own' | 'author', model, usd?, say, edits, program }`, il costo da ciò
  che il fornitore ha detto (`answerText`); un rifiuto a monte con parole sue. Né domanda né risposta restano sul server.
- **I laboratori restano senza adattatori**: nelle pagine solo una `fetch`; il test di V-053 segue le importazioni statiche delle tre pagine e
  di `src/mj/assistant.ts` e non trova né `server/` né gli adattatori di `src/kernel/ai/`.
- **Sicurezza**: V-053 nel [registro](../sicurezza/registro.md) (la rotta, chiusa con i suoi test) e V-054 (ciò che il modello risponde, fino
  al diff di A5).
