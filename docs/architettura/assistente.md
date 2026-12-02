# L'assistente dell'editor MarkovJunior

> Livello 3 ([indice](../architettura-dettagli.md)). Studio: [`docs/design/assistente-editor.md`](../design/assistente-editor.md); decisione:
> [ADR-0322](../adr/0322-la-rotta-dell-assistente-dell-editor.md), che aggiorna ADR-0169 (i laboratori dei giocatori).

- **Che cos'è**: nell'editor dei laboratori il giocatore fa una domanda su un programma MarkovJunior e allega ciò che sceglie (il programma o
  una parte, la foto 3/4, lo stato del debugger, i voxel, l'errore); un modello risponde con una spiegazione e con sostituzioni nel testo, che
  il giocatore accetta o scarta. Oggi ci sono la rotta (T626, A1), gli allegati (T628, A3), il pannello (T629, A4), il diff che applica le sostituzioni (T630, A5) e la prova pagata con le sue regolazioni (T631, A6; lo studio, § 15).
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
  (`ASSISTANT_MAX_TOKENS`). Gemini ragiona poco (`ASSISTANT_THINKING`: `thinkingLevel` sulla via diretta, `reasoning.effort` su OpenRouter; al
  predefinito pensava fino al tetto, che conta i pensieri, e la risposta arrivava tagliata, T631); Claude senza ragionamento. Sulla via diretta di
  Google la foto va a risoluzione bassa (`ASSISTANT_MEDIA_RESOLUTION`, ≈ 260 token invece di ≈ 1 080, le stesse risposte); su OpenRouter non si sceglie. La **via B**, solo nel plugin di Vite (`author`) e solo per chi è su questa macchina senza una chiave propria: Gemini
  da `GeminiGate`, Claude da `AnthropicGate`, altrimenti OpenRouter con la chiave del server; ognuno col suo tetto al giorno. Tutti i modelli
  della rotta, Sonnet e Haiku compresi (T627), sono nell'elenco di OpenRouter; uno che non ci fosse risponderebbe 403 sulla via A.
- **Il ritmo**: `ASSISTANT_PACE` per account (cinque, poi una ogni dieci secondi), oltre a `CALL_PACE` per chiave e al ritmo per indirizzo.
- **La risposta** (`readAssistantAnswer`, sullo schema `ASSISTANT_ANSWER_SCHEMA`): `say` (8 000 caratteri), al più 64 `edits` `{find,
  replace}` con `find` non vuoto, `program` solo se il programma è allegato intero e sotto `WHOLE_PROGRAM_TOKENS` (4 000) token stimati; ciò che
  non è JSON è una spiegazione senza modifiche. La rotta dice `{ ok, via: 'own' | 'author', model, usd?, say, edits, program }`, il costo da ciò
  che il fornitore ha detto (`answerText`); un rifiuto a monte con parole sue. Né domanda né risposta restano sul server.
- **Gli allegati** (T628, A3; `src/mj/assistantAttachments.ts`, puro): l'editor li fa entro i tetti della rotta, così lei non rifiuta mai ciò
  che l'editor ha costruito. `assistantPhoto` (la vista davanti a cartone sul fondo dell'Artista, da 1 a 6 pixel per voxel, poi ridotta finché
  il lato più lungo non sta in `PHOTO_SIDE`, 1 024 per Gemini e 384 per Claude, che conta l'area, e il PNG nel megabyte) e `assistantVoxels`
  (`viewsText`, meno sezioni e poi più stretto entro 64 KiB) si fanno in un worker: quello del debugger per la griglia del suo passo
  (`attach` di `lab/editor/debugworker.ts`), `lab/editor/attachworker.ts` per la griglia della corsa sullo schermo. La porzione:
  `selectionPart` (la selezione a righe intere), `nodePart` (il nodo dalla sua riga alla fine del suo elemento), `linesPart` (64 KiB). Lo stato:
  `compactState` del debugger (ogni nodo con riga e nome, i numeri solo per chi ha agito, niente campi vuoti; oltre i 64 KiB restano la catena
  e i nodi che hanno agito per ultimi), e `cleanState` lo prende così com'è, senza riempirlo di valori predefiniti. La memoria: `previousOf`,
  la domanda e la spiegazione di prima, mai i suoi allegati. `assistantBody` fa il corpo (con le note di ciò che ha tagliato o lasciato, e se
  la rotta lo prende; oltre i 2 MiB lascia gli allegati nell'ordine di `ATTACHMENTS`, i voxel per primi), `assistantPreview` il testo coi
  titoli come lo scrive la rotta. I token (`questionTokens`): ogni testo con `estimateTokens` diviso per il rapporto misurato del fornitore e
  della forma (`TOKEN_RATIOS`: il programma 2,0 su Gemini e 1,55 su Claude, lo stato 2,0 e 1,62, i voxel 1,95 e 1,15, le parole 1,85 e
  1,39; ogni allegato dello studio entro −30 % e +50 % del conto), le immagini 1 090 token su Gemini e l'area / 750 su Claude. Li usa il pannello.
- **Il pannello** (T629, A4; `lab/editor/assistantui.ts`, la parte pura in `lab/editor/assistantlogic.ts`): «✦ Assistente» nella barra del
  debugger lo apre sotto il codice (`#assistant-panel`; sotto 800 px a tutta larghezza, le caselle in una colonna). Il modello
  (`MODEL_CHOICES`: Flash predefinito, Opus il forte, Sonnet, Haiku; tenuto in `localStorage`, uno che non è dell'elenco torna al
  predefinito), la domanda (Ctrl+Invio), le caselle degli allegati con i loro token e il loro prezzo d'ingresso: di base (`defaultChecks`) il
  programma intero, o la porzione se supera `WHOLE_CODE_TOKENS` (8 000) e una porzione c'è, la selezione sempre, la foto, lo stato del
  debugger quando è fermo a un passo, l'errore, la domanda di prima; mai i voxel; una casella toccata resta come il giocatore l'ha messa
  (`checkedBoxes`). La porzione è la selezione o il nodo del passo; foto e voxel si fanno nel worker del debugger (il passo) o in
  `attachworker.ts` (la corsa sullo schermo), una volta per griglia e per lato. La stima (`estimateQuestion`): i token di `questionTokens`
  più il sistema che il server aggiunge (`SYSTEM_TOKENS`: il nucleo e la sezione dell'editor, poi il mestiere, l'Architetto per una struttura
  che cresce a regole), una risposta attesa per fornitore (`EXPECTED_OUTPUT`, misurata nella prova pagata di T631: 600 token su Gemini, 1 500 su Claude e 2 500 per una struttura) e al più `ASSISTANT_MAX_TOKENS`, ai prezzi di
  `src/kernel/ai/prices.ts` alla data. La risposta (`readReply`, per tipo, mai un'eccezione): `say` in un `textContent`, le sostituzioni e
  il programma diventano il diff (sotto), il costo detto dal fornitore accanto alla stima (`costWords`); 402
  con `link` mostra il riquadro «Collega OpenRouter» di T364 (`openRouterBox`), che si mostra anche all'apertura se la chiave non c'è (da
  soli senza un id, come `me`, `SOLO`); 404 dice che i laboratori sono chiusi. Chi chiede lo dice la barra delle carte (`CardsBar.who`: il
  token dell'account o l'id di questa macchina). Una domanda partita si può fermare; se il modello aveva cominciato, si paga.
- **Il diff a pezzi** (T630, A5; la parte pura in `lab/editor/assistantdiff.ts`, il disegno in `assistantui.ts`): la risposta si applica al
  testo di adesso, che è quello di quando la domanda è partita se il giocatore non l'ha toccato. Le sostituzioni (`applyEdits`) in ordine, come lo
  strumento di modifica di un agente: ogni `find` una volta sola nel testo che le precedenti hanno lasciato, altrimenti non si applica e si dice
  perché (`editWhy`: non c'è, c'è più volte, o c'era nel testo di allora e il giocatore ha cambiato quelle righe). Il programma intero solo se è
  partito intero e sotto `WHOLE_PROGRAM_TOKENS` (`wholeAllowed`, lo stesso controllo della rotta), e allora le sostituzioni restano fuori; un
  testo cambiato nel frattempo lo riceve a pezzi (`rebase`). Il risultato è un diff a righe (`lineDiff`: le righe comuni in testa e in coda fuori,
  la sottosequenza comune più lunga nel mezzo, oltre `DIFF_CELLS` un pezzo solo), mostrato a una colonna come testo; ogni pezzo con il suo
  verdetto (`validateMjx` del testo con quel pezzo solo, compilato fra un frame e l'altro), «Accetta» e «Scarta», e sopra il verdetto di tutto,
  «Accetta tutto», «Scarta tutto» e «↶ Annulla l'assistente». Il programma lo scrive solo `writeCode`, dal clic: la parte che cambia
  (`changedSpan`) si sostituisce con `execCommand('insertText')`, così è un passo solo del Ctrl+Z della textarea e la pagina la sente come una
  battitura (la corsa, la bozza della barra). «↶» toglie l'ultima accettazione e rimette i suoi pezzi nel diff; su un testo cambiato dopo, solo
  ciò che trova ancora il suo posto. Se il giocatore scrive mentre il diff è aperto, i pezzi rimasti lo seguono (`hunkEdits`: ogni pezzo con le
  righe attorno finché è unico), e quelli che non trovano più il loro posto si dicono. Un pezzo che non compila si può accettare (può reggersi
  solo con un altro): lo dice il verdetto.
- **Correggi** (T630): se il testo lasciato da un'accettazione non compila, o il controllo della carta l'ha rifiutato al salvataggio
  (`CardsBar.refused`, i motivi col programma a cui si riferiscono), il pannello mostra il motivo e «Correggi (a pagamento)»; il clic manda una
  domanda fatta (`fixQuestion`: l'errore, le dieci righe prima e dopo, il programma se è piccolo, la domanda di prima), che si paga come le
  altre. Mai da sola.
- **I laboratori restano senza adattatori**: nelle pagine solo una `fetch`; il test di V-053 segue le importazioni statiche delle tre pagine e
  di `src/mj/assistant.ts` e non trova né `server/` né gli adattatori di `src/kernel/ai/`.
- **Sicurezza**: V-053 nel [registro](../sicurezza/registro.md) (la rotta, chiusa con i suoi test) e V-054 (ciò che il modello risponde: il pannello lo mostra come testo e il programma lo scrive solo `writeCode`, dal clic del
  giocatore; chiusa con T630, provata in `tests/sicurezza/assistente.test.ts`).
