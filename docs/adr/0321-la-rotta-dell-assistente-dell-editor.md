# ADR-0321 — La rotta dell'assistente dell'editor: la chiave del giocatore, il prompt del server, i laboratori che costano solo quando si chiede

- **Stato**: accettato
- **Data**: 2026-11-30
- **Task**: T626 (A1 della catena di T521, D/T521 chiusa dall'autore il 30/11 con tutti i consigli)
- **Aggiorna**: ADR-0169 (i laboratori dei giocatori: «per un giocatore i laboratori non costano crediti»)
- **Riferimenti**: ADR-0193 e ADR-0197 (OpenRouter e le chiavi dei giocatori), ADR-0204 (la ritenzione zero), ADR-0239 (lo Scultore a specialità),
  ADR-0291 (la via diretta ad Anthropic), ADR-0102 (`gate`), ADR-0107 (il ritmo), ADR-0112 (il server di produzione); studio
  [`docs/design/assistente-editor.md`](../design/assistente-editor.md) § 3, 7, 9, 11

## Contesto

L'autore vuole nell'editor MarkovJunior un assistente a consumo: il giocatore scrive una domanda e sceglie che cosa allegare (il programma o
una parte, la foto 3/4, lo stato del debugger, i voxel, l'errore). Lo studio di T521 ha deciso chi paga e come; l'autore ha scelto (D/T521):
1A solo la chiave di OpenRouter del giocatore, e da soli sul PC anche le sue chiavi; 2A Gemini 3.8 Flash predefinito, Opus 5.5 il forte, Sonnet
e Haiku 5.5 accanto; 3A il codice in testo e la foto al posto di uno screenshot; 4A sostituzioni in un diff a pezzi; 5A della volta prima solo
domanda e spiegazione. Oggi in pubblico un browser non può chiamare un modello, nemmeno con la sua chiave (il server di produzione monta
`openrouterRoute` senza la porta `chat`, regola 8h), e i laboratori non chiamano modelli (ADR-0169, punto 2). Serve una rotta nuova, e non
un accesso generico ai modelli.

## Decisione

1. **Una rotta, `POST /api/assistant`** (`server/assistant.ts`, `assistantHandler`), nel server di produzione e nel plugin di Vite
   (`assistantRoute`): con l'interruttore `laboratori` spento **non c'è** (404, come una rotta fuori elenco; anche i suoi sottopercorsi); acceso,
   passa da `gate`, vuole un account (senza account, da questa macchina, il viandante detto o quello di chi gioca da solo), solo POST e JSON,
   ed è fra le rotte pesanti del server di produzione (`HEAVY`). Un mondo non la chiama.
2. **Il corpo rifatto dai campi nominati** (`src/mj/assistant.ts`, `assistantRequest`, puro e senza adattatori: la pagina A3-A5 userà gli
   stessi nomi e tetti): `model` (dall'elenco `ASSISTANT_MODELS`, Flash se non detto), `prompt` (2 000 caratteri), `class` e `size`, `semantics`,
   `code` (200 KiB), `part` (le righe dette e il loro testo, 64 KiB), `photo` (un PNG in data URL, letto dalla sua intestazione: al più 1 024 px
   di lato e 1 MiB), `state` (rifatto dai campi di `DebugState` e `DebugMatches`, `cleanState`, 64 KiB una volta rifatto), `voxels` (64 KiB),
   `error` (4 000), `previous` (solo domanda e spiegazione); il corpo intero al più 2 MiB (`ASSISTANT_MAX_BODY`). Un campo in più cade; un campo
   oltre il suo tetto è un rifiuto (413), non un taglio: l'editor conosce i tetti.
3. **Il prompt lo costruisce il server, dal seme** (`assistantSystem`): il nucleo dello Scultore, la sezione del mestiere che `specialtyOf`
   sceglie dalla classe e dalla taglia, e la sezione nuova `universe/prompts/agents/sculptor/editor.md` (gli allegati, i campi del debugger, le
   due semantiche, la forma della risposta, la lingua della domanda). Mai da un universo, che può aver riscritto i suoi prompt; niente principi
   della quarta parete (il laboratorio è fuori dal mondo). Il server di produzione non ha `universe/` nel suo pacchetto: i file del prompt
   entrano nella sua build (`server/assistantSeed.ts`, solo quelli di `ASSISTANT_PROMPT_FILES`); il server di sviluppo li legge dal disco
   (`seedPromptsFrom`). Il browser non manda mai un testo di sistema.
4. **La via A, la sola in produzione**: `OpenRouterGate.forward('chat', body, [who.id])`, cioè solo la chiave di chi chiede; **mai la chiave
   del server** (`withServerKey` non è raggiungibile con un elenco di chi paga non vuoto) **né quella di un altro**. Senza una chiave propria
   valida, 402 con `link: true` prima di qualunque chiamata. Il corpo chiede `provider.zdr: true`, che `chatRequest` ora conserva quando un
   corpo lo chiede (stringe soltanto chi risponde), con `data_collection: 'deny'` di sempre; `max_tokens` a `ASSISTANT_MAX_TOKENS` (8 192),
   lo schema della risposta come `response_format`.
5. **La via B, solo da soli sul PC**: il plugin di Vite dà alla rotta i varchi dell'autore (`author`); a un chiamante **su questa macchina**
   senza una chiave propria risponde Gemini con `GeminiGate`, Claude con `AnthropicGate`, altrimenti OpenRouter con la chiave del server, ognuno
   col suo tetto al giorno. È la scelta 1A dell'autore: il testo va ai fornitori dell'autore, coi suoi accordi, come il resto del gioco da soli
   (la ritenzione zero è della via A, dove paga e scrive un altro). Il server di produzione non le dà mai `author`.
6. **Il ritmo per account** (regola 8e, `ASSISTANT_PACE`): cinque domande di fila, poi una ogni dieci secondi, oltre al ritmo per chiave di
   `OpenRouterGate` (`CALL_PACE`) e al ritmo per indirizzo delle rotte pesanti.
7. **Ciò che torna** (`readAssistantAnswer`): testo non fidato, letto campo per campo: `say` (8 000 caratteri), al più 64 `edits` con un `find`
   non vuoto, `program` solo se il programma è stato allegato intero ed è sotto 4 000 token stimati (`WHOLE_PROGRAM_TOKENS`); ciò che non è
   JSON è una spiegazione senza modifiche. La rotta risponde `{ ok, via, model, usd?, say, edits, program }`; un rifiuto del fornitore con parole
   di questo server, mai le sue. Né la domanda né la risposta restano sul server.
8. **La regola 9 dice l'eccezione**: le rotte dei modelli restano da questa macchina e dalla stessa origine, e in pubblico c'è solo
   l'assistente, sulla chiave di chi chiede (il nucleo, e per intero `docs/architettura/gemini.md`).
9. **ADR-0169 cambia una frase**: i laboratori **non costano niente finché non si chiede all'assistente, e allora paga la chiave di chi
   chiede**. Le pagine restano senza adattatori: nell'editor ci sarà solo una `fetch` a `/api/assistant` (controllato dal test sul grafo delle
   importazioni statiche delle tre pagine e di `src/mj/assistant.ts`).

## Alternative scartate

- **La porta `chat` di `/api/openrouter` in produzione**: un accesso generico ai modelli con la chiave di chi paga, col prompt del browser.
- **La chiave del server per tutti** (via C/D dello studio): un editor aperto a tutti consumerebbe la chiave di chi ospita.
- **I crediti del sito** (A7): rimandati dall'autore a quando i pagamenti saranno accesi.
- **Il prompt da un universo**: un universo può averlo riscritto, e l'editor sta fuori dai mondi.
- **Tagliare i campi troppo lunghi**: il modello leggerebbe un programma troncato senza saperlo; l'editor conosce i tetti.

## Conseguenze

- Sonnet 5.5 e Haiku 5.5 sono nell'elenco della rotta ma non ancora in quello di OpenRouter: sulla via A rispondono 403 finché T627 (A2) non li
  aggiunge; sulla via B passano da `AnthropicGate`.
- Test: `tests/assistente.test.ts` (i campi, i tetti, la foto, lo stato, il testo per il modello, la risposta, il prompt dal seme e dalla build,
  i corpi delle tre porte, le due vie); `tests/sicurezza/assistente.test.ts` (V-053: senza chiave 402, con la chiave di un altro mai, la chiave
  finita, i campi in più, i tetti, il ritmo, 404 spento, la porta, le chiavi dell'autore solo da questa macchina, nessun adattatore nelle pagine);
  `tests/sicurezza/produzione.test.ts` (sul server di produzione vero: 404 spento, 402 acceso anche con la chiave del server, il prompt nella
  build). Nessun cambio a `src/kernel/`: la versione resta.
- Non provato: una chiamata vera a OpenRouter con `zdr` sui quattro modelli (T627, A2) e la risposta dei modelli al prompt nuovo (T631, A6).
