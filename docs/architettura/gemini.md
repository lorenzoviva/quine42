# Gemini, l'Attore, i coefficienti di generazione

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **La regola 9 per intero**, col suo «come» (il nucleo, [`AGENTS.md`](../../AGENTS.md#regole-inviolabili), ne tiene la norma): 9. **La chiave API non arriva mai al browser**: la tiene solo `GeminiGate` (`server/geminiProxy.ts`, ADR-0099): modelli a elenco, corpo limitato, tetto di spesa giornaliero (un file di spesa che non si legge si prende dalla riserva `.bak`, o vale il tetto: mai zero, `server/spendFile.ts`, ADR-0292), le cache esplicite solo per i modelli con il prezzo della conservazione, scritte da lui, con la conservazione nel tetto (ADR-0186); la route solo da questa macchina e dalla stessa origine, in multigiocatore il server chiama Google senza route. Così `TYPESAFE_KEY` per Jev: solo `TypeSafeGate` (`server/typesafeProxy.ts`, ADR-0157), le versioni fisse di Jev, il corpo rifatto campo per campo, il suo tetto; a Jev solo dati del mondo e del catalogo; il testo libero del viandante (la guardia, `text.guard`) **solo da OpenRouter con la ritenzione zero** (`provider.zdr`, `keepsNothing`), **mai a TypeSafe direttamente** (D45.3, D55.2, ADR-0204): i due varchi lo riconoscono dal corpo (`carriesWandererText`), `TypeSafeGate` lo rifiuta sempre, `OpenRouterGate` senza `zdr`. Il testo che un modulo dà a `council.ask` è trattato come di un viandante (ADR-0426): a Jev per la stessa via, e a un modello che scrive solo dove niente si conserva (`TextCall.freeText`, `AiModels.keepsNothing`: OpenRouter con `provider.zdr` e i modelli locali, mai la chiave di Google né la via diretta ad Anthropic). Così le chiavi di OpenRouter (ADR-0197): quelle dei giocatori stanno **nella memoria del server**, per viandante, solo in `OpenRouterGate` (`server/openrouterProxy.ts`): arrivano col PKCE scambiato dal server (`/api/openrouter/begin`, `/key`) o incollate, mai su disco né in un log né in una risposta (altrove solo l'impronta SHA-256), tranne da soli sul PC: la chiave collegata da questa macchina in `universes/.keys/`, solo col server di sviluppo e la preview (`keysFile`, ADR-0200); il giocatore vede l'impronta e il limite che OpenRouter dice (`GET /api/openrouter/key`), mai la chiave; quella di chi ospita (`OPENROUTER_API_KEY`) col suo tetto; i corpi rifatti campo per campo (il tetto dei token dei modelli che ne hanno uno nell'elenco, Opus e Fable, riscritto dal varco, ADR-0207); un mondo chiede per il canale dicendo **chi può pagare** in ordine (`x-quine-payers`, che il kernel decide: il viandante, o il turno delle comuni) e sa solo chi ha una chiave (`setKeys`, ids), mai la chiave; chi gioca qui paga con la sua chiave o con quella del server, mai con quella di un altro. Così `ANTHROPIC_API_KEY` per il gioco (ADR-0291): solo `AnthropicGate` (`server/anthropicProxy.ts`), Opus, Sonnet e Haiku 5.5 a elenco (Fable solo con `ANTHROPIC_FABLE`), il corpo rifatto campo per campo (niente strumenti, server di strumenti, `speed`, `service_tier`), il tetto dei token riscritto, il suo tetto al giorno (`ANTHROPIC_TETTO_GIORNALIERO`, la spesa in `universes/.anthropic-spend.json`); la rotta `/api/anthropic` solo da questa macchina e dalla stessa origine, mai in `server/production.ts`; i mondi per il canale (`direct()`), mai la chiave; la coda sui crediti API la legge per il solo figlio della CLI (ADR-0262). **In pubblico l'unica rotta che chiama un modello è l'assistente dell'editor** (`POST /api/assistant`, ADR-0322, → [`assistente.md`](assistente.md)): solo con `laboratori`, il corpo rifatto da campi nominati, il prompt del server, e solo sulla chiave di OpenRouter di chi chiede (`forward('chat', body, [who.id])`), a ritenzione zero, mai su quella del server né di un altro; le chiavi dell'autore solo dal plugin di Vite, per chi è su questa macchina.
- **Lo stack dell'IA per intero** (il nucleo, [`AGENTS.md`](../../AGENTS.md#stack), ne tiene una riga per via):
  - **Google Gemini**: modelli, budget e opzioni in `universe/universe.json → ai`, prezzi in `src/kernel/ai/prices.ts`; l'Attore e i coefficienti di generazione (→ `#gemini`), la lobby (→ `#lobby`), la coda degli abbonamenti, solo in locale (→ `#abbonamenti`). **OpenRouter** (ADR-0193, la open beta di ADR-0184): gli stessi modelli e Jev con la chiave del giocatore, più Opus 5.5 per lo Scultore delle strutture dall'1/12 (ADR-0205: senza temperatura, il prompt di sistema in cache) e, a scelta del master, lo Scultore delle strutture «performante» (Opus da subito) o «massimo» (Fable 5.1) (`ai.sculptorTier`, ADR-0207; sulla via di Google Argon, dall'1/12 Gemini 4 Neon, ADR-0293) (`src/kernel/ai/openrouter.ts`, id fissi a elenco, lo schema come schema JSON, il costo detto da ogni risposta in `CallRecord.usd`, che il registro e l'addebito prendono al posto del listino); le chiavi dei giocatori nel varco del server (`OpenRouterGate`, ADR-0197): un mondo ci va quando chi ospita ha dato `OPENROUTER_API_KEY` o non ha una chiave di Google, le comuni **a turno** sulla chiave di chi ne ha pagate meno, il ledger come registro della spesa (`spent`); «Collega OpenRouter» nella lobby, nel pannello `P` e nel profilo del sito (`src/ui/openrouter.ts`, il PKCE dalla pagina, il tetto proposto come consiglio, ADR-0200); da soli senza chiave di Google il gioco va su OpenRouter (→ `#gemini`). **La via diretta ad Anthropic** (ADR-0291): `AnthropicAiModels` (`src/kernel/ai/anthropic.ts`, l'uscita strutturata o lo schema nel prompt, la cache del sistema in parti, il costo dall'`usage`), dal varco `AnthropicGate`; con la chiave di Anthropic e senza quella di Google, o con `QUINE_ANTHROPIC=sempre`, le chiamate per Claude vanno dirette (`withClaude`, `aiRoute` `anthropic`, lo Scultore delle strutture come su OpenRouter), senza altri modelli ogni chiamata al Claude del suo rango (`claudeFor`) (→ `#gemini`) **L'endpoint compatibile** (ADR-0336): un vLLM o un Ollama di chi ospita, solo da `QUINE_MODELLI_*` dell'ambiente, al posto di OpenRouter per i compiti che il banco dice retti (→ `#gemini`).
  - **Jev di TypeSafe** per le decisioni chiuse (ADR-0157): stato e domande tipizzate → scelte, con la regola di oggi come pavimento e come risposta dei modelli locali (`src/kernel/ai/decisions.ts`, `Council.decide`); la prima accesa è `model.reuse`: prima dello Scultore un modello della libreria della stessa classe, solo mobili, piante, rocce e strutture, con la Noul compagna (`ModelDirector.reuse`, T349); poi le guardie sul testo del viandante (`text.guard`: niente si ferma, gli ordini tra virgolette, ciò che è fuori dal mondo riceve una risposta dal mondo; a Jev solo per la via di OpenRouter con la ritenzione zero, su ogni altra la regola locale, `freeText`, `keepsNothing`, D55.2, ADR-0204) e la quarta parete sui testi del Concilio (`text.fourthwall`: `metaBreak` davanti, quattro Noul; `Council.guard`, `Council.fourthWall`, T350; → `#gemini`); e i bivi degli individui con l'Attore spento (`npc.choose`, una scelta fra le opzioni del bivio, la scelta del seme come regola, ADR-0341; → `societa.md`).
- **Un modello nuovo nel Concilio** (T466): il prezzo con la data, gli elenchi a id fissi dei varchi, dove il gioco lo sceglie, la stima, il banco pagato col tetto e la sicurezza, passo per passo, in [`docs/guide/nuovo-modello.md`](../guide/nuovo-modello.md) (parte A).
- **Google Gemini**: `gemini-3.1-flash-lite` (testo), in
  `universe/universe.json → ai` con i budget (`maxText`, `maxForges`, `maxPacks`, `maxCast`; `placesPerMinute` non regola più niente, ADR-0352; i programmi nuovi delle strutture all’ora, `newStructuresPerHour`, 2, ADR-0247),
  il ragionamento (`thinking`, `low`) e il tempo massimo (`timeout`). Prezzi in `src/kernel/ai/prices.ts` (con la data).
  **L'Attore** (`ai.actor`, ADR-0116, T157): spento se non detto, e allora nulla cambia; acceso (un booleano, il nome di un modello o `{acceso, modello}`,
  `repairActor`), il Narratore scrive la scheda di ogni individuo alla sua prima battuta (`npc.sheet`, `Individual.scheda`, riscritta solo se cambiano legami o
  storia, `sheetFingerprint`) e l'agente `attore` recita `npc.reply` e `npc.dialogue` con il suo modello (`ACTOR_MODEL`, `gemini-3.8-flash`): stessi compiti,
  paganti, limiti e modelli locali; si sceglie nella Genesi o nella lobby (solo il master, entrando: → #lobby); `kernel.interpreter()` dice chi recita.
  I **coefficienti di generazione** (`ai.coefficients`, ADR-0085, T45b, `src/kernel/coefficients.ts`): quanto spesso ogni agente chiama l'IA,
  da 0 a 1, riparati dal validatore; diretti (`sessioni dialoghi trame revisioni modelli brani`: ritmi allungati; `luoghi parole sguardi azioni magia morte riparazioni studio`: la quota che va ai modelli, ADR-0133) e indiretti (`persone abitanti
  pacchetti cose`: meno di ciò che causa le chiamate); a 0 nessuna chiamata, per nessuna riga; il censimento delle chiamate in `CENSUS`, dove solo la Genesi non ha una manopola, il preset «Low Detail» (`LOW_DETAIL`, anche
  lo Scultore su Flash-Lite), la stima di un'ora di gioco (`hourlyEstimate`: i token di ogni chiamata compito per compito sono quelli misurati da T325 con `countTokens`, `CALL_TOKENS` con la data in `TOKENS_MEASURED`, il prefisso stabile servito dalla cache implicita al 60 % e mai su 3.8 Flash; si rimisurano con `lab/scripts/jev-casi-d-uso.ts -- --contesto --conta`, T352); nella Genesi si scelgono con i modelli (`kernel.setAi`).
- **Le decisioni chiuse, Jev di TypeSafe** (ADR-0157, T348, kernel 0.6.6): un modello che non scrive ma sceglie. Lo strato è `src/kernel/ai/decisions.ts`, accanto ad
  `AiModels`: una `DecisionCall` porta l'agente, il compito, lo **stato** (scritto dal kernel, solo dati del mondo e del catalogo: il testo libero del
  viandante solo su una via a ritenzione zero, D45.3, D55.2), le **domande** (Choice: la chiave di un'opzione; Noul: un sì o un no; Score: l'indice di un
  livello) e la **regola** di oggi, domanda per domanda. Chiede il Concilio, `Council.decide(agent, task, { state, questions, rule, chi })`: solo per un
  compito che `CENSUS` dice decisione (`via: 'decide'`, `decisionKnob`, ognuno con la sua manopola: il primo è `model.reuse` con `models`); come `write`
  sceglie chi paga e passa ai modelli locali con la manopola a 0, senza crediti o in sola lettura; tiene della risposta solo ciò che sta nelle opzioni
  (`settleDecisions`) e mette la regola al posto del resto, di un errore o del tetto; non getta mai. I modelli locali (`MockAiModels.decide`) rispondono con la
  regola: senza chiave, offline e nei test il gioco è quello di prima. Jev arriva da `JevDecisionModels` (versione fissa `jev-1.13.0`; `jev-1.14.0` ammessa),
  che ripete solo 429 e 529, porta un 402 come `BudgetError` e non manda una richiesta oltre 128 KB o 64 domande. **Il varco** è `TypeSafeGate`
  (`server/typesafeProxy.ts`): la chiave `TYPESAFE_KEY` solo lì, il corpo rifatto campo per campo (`jevRequest`: modello dell'elenco, stato, domande; niente
  immagini), il tetto `TYPESAFE_TETTO_GIORNALIERO` (1 $ se non detto) con la spesa in `universes/.typesafe-spend.json`; la route `/api/typesafe` (`status`,
  `v1/systemone`) solo da questa macchina e dalla stessa origine, nel server di sviluppo e nella preview, mai in quello di produzione; i mondi di molti
  chiedono per il canale (`op: 'typesafe'`, `direct()`). Ogni chiamata va nel registro dei consumi sotto il suo modello e compito, al prezzo di
  `DECISION_PRICES` (`prices.ts`: 0,042 $ al milione di token in ingresso, la risposta gratis), e si addebita come le altre.
- **Il riuso dei modelli, `model.reuse`** (T349, kernel 0.6.7, la prima decisione accesa): prima di chiamare lo Scultore il `ModelDirector` chiede se un
  modello della libreria mostra già ciò che manca (`reuse`, in `make`). Solo per le classi di `REUSE_CLASSES` (mobili, alberi, cespugli, rocce, sassi,
  monumenti, edifici, strutture: mai persone, animali, bestie e oggetti piccoli, D45.2), mai per una richiesta di riscolpire (`previous`, `desiderio`: possono
  essere parole del viandante), un capo da indossare o una forma comune tinta. Le opzioni (`reuseOptions`) sono i modelli della stessa classe che la
  richiesta può indossare così come sono (la stessa taglia, o un programma che scala: `wearable`, lo stesso controllo di `shared`), usabili, non suoni né
  studio, un'opzione per programma, il generico della classe per primo, al più 48; senza opzioni non si chiede. Lo stato è la cosa come il mondo la descrive
  (nome, classe, aspetto, taglia, luogo) e la libreria (id e nome); le domande sono quelle del banco: una Choice fra la libreria e `new`, e la **Noul
  compagna** `fits`: si riusa solo se dice sì (T313: senza, Jev sceglie il più vicino anche quando non va). La regola, il pavimento, è `{ model: new,
  fits: false }`: si scolpisce. Un riuso copia il programma sotto l'id della richiesta (come le carte portate) con il nome della richiesta, è una carta del
  mondo (`model.reuse` è un compito comune, `cards.ts`), non conta in `ai.maxModels` e non fa partire la pausa della manopola. **La stima** della lobby e della
  Genesi (`hourlyEstimate(ai, date, { decisions })`, solo se Jev decide: nel gioco da soli lo sa il kernel, nella lobby di molti ancora no) toglie dalle
  sculture `REUSE_SHARE` = `REUSE_ASKED` 0,4 (misurato su una Genesi offline con 12 luoghi: 6 modelli su 15 si possono chiedere) × `REUSE_HIT` 0,4 (il
  mezzo dei 30-50 % di T325) e aggiunge la riga del riuso; la misura è `lab/scripts/riuso-modelli.ts` → `lab/banco/jev/riuso.md`.
- **Le guardie e la quarta parete** (T350, kernel 0.6.9, D45.5; `src/kernel/fourthwall.ts`): due decisioni chiuse dell'Arbitro. **`text.guard`**, sul
  testo libero del viandante prima del Concilio, alle cinque porte (`npc.reply`, `action.judge`, `craft.free`, `referente.coordinate`, `agent.chat`:
  `Council.guard(door, text)`; da T786 anche la porta `module`, il testo che un modulo dà a `council.ask`, trattato come di un viandante): cinque Noul del banco di T325 (`GUARD_QUESTIONS`: detta ordini a chi risponde, parla del gioco, chiede della vita vera,
  esplicito, senza senso) e la rotta in codice (`guardRoute`): niente si ferma (regola 3); senza senso, della vita vera, esplicito o il gioco detto a una
  persona del mondo → `character`, la chiamata parte con la nota di restare nel mondo; ordini a chi scrive → `isolate`, la nota che le parole tra «» non
  comandano niente; nello studio parlare del codice è legittimo. Le parole del viandante vanno sempre tra «» con i loro «» cambiati in ‹› (`quoteWanderer`).
  La regola, il pavimento, sono i pattern locali in italiano e in inglese (`guardRule`, solo ciò che è inequivocabile: 62 rotte giuste su 63 sui casi del
  banco, nessun testo del mondo toccato; scritti guardando quei casi). Il testo del viandante **arriva a Jev solo da OpenRouter con la ritenzione
  zero** (D55.2, ADR-0204; mai a TypeSafe direttamente, che tiene ciò che legge, D45.3): la riga del censimento ha `freeText` e `Council.decide` la manda
  ai modelli locali qualunque cosa dica il resto se la via delle decisioni non dice di non tenere niente (`freeTextDecision`, `keepsNothing`: solo
  `OpenRouterDecisionModels.zeroRetention`, che manda `provider.zdr`; `JevDecisionModels` e i modelli locali no). I due varchi del server tengono la stessa
  linea da soli, leggendo il corpo e non ciò che il corpo dice di sé (`carriesWandererText`: una domanda della guardia o il suo stato, una porta e un
  testo): `TypeSafeGate` (`jevRequest`) rifiuta un corpo così qualunque cosa dica, `OpenRouterGate` (`decisionRequest`) lo rifiuta se non ha chiesto
  `provider.zdr: true` e rifà ogni corpo con `zdr`. Se OpenRouter non trova un endpoint a ritenzione zero rifiuta, e risponde la regola. La stima conta
  la riga delle guardie solo su quella via (`hourlyEstimate` con `{ guards }`). **`text.fourthwall`**, sui testi che il Concilio scrive per il mondo
  (`Council.fourthWall(text)`): le parole di `metaBreak` prima, senza chiamata; poi quattro Noul (`FOURTH_WALL_QUESTIONS`, le `domande-2` di T313: 91 %,
  94 % con `metaBreak` davanti) con il mondo in una riga accanto al testo; ciò che rompe torna a chi l'ha scritto col motivo (`FOURTH_WALL_REASONS`), come
  `metaBreak`. Lo usano il concetto della Fucina, l'individuo nuovo, la scheda per l'Attore e la trama nuova; non le battute, che possono ripetere le parole
  del viandante e passano una volta sola. Manopole: `words` per la guardia, `sessions` (come `review.fourthwall`) per la quarta parete; la stima con
  `{ decisions }` aggiunge la riga della quarta parete (meno di mezzo centesimo l'ora).
- **Le domande dei moduli al Concilio** (ADR-0426, T786, kernel 0.14.44; `src/kernel/agents/asking.ts`; chi chiede, i biglietti e i tetti →
  [`contratto.md`](contratto.md#le-domande-al-concilio)): tre compiti che partono da `council.ask`, con la manopola `scripts` (0 se non detta).
  **`lua.choose`** è una decisione chiusa (`Council.decide`, `via: 'decide'`, `freeText`): la scelta fra le opzioni del modulo è una Choice
  coi loro significati come criteri, e **accanto, nella stessa chiamata, le cinque Noul della guardia** sul testo del modulo; lo stato porta la
  porta `module` e il testo, quindi è testo libero anche per i varchi (`carriesWandererText`: `TypeSafeGate` lo rifiuta sempre, `OpenRouterGate`
  senza `provider.zdr`). Va a Jev solo da OpenRouter con la ritenzione zero (`keepsNothing`); su ogni altra via, e ogni volta che la guardia
  vede qualcosa, risponde la regola del modulo. `decide` dice a chi chiede chi ha risposto (`told`: il livello o la regola, e l'errore se c'è).
  **`lua.say`** (chi recita le persone: il Narratore, o l'Attore se acceso, col suo modello e dalla persona dell'individuo) e **`lua.write`**
  (il Narratore) sono `Council.ask` con uno schema corto (`line`; `title` e `text`) e il **contesto corto** (`CallOptions.brief`: la testa
  della bibbia, il canone, il lessico, le regole recenti, come un compito col focus; mai la bibbia intera né il catalogo), più il focus del
  grafo su ciò che la domanda nomina. **Il testo libero e la via**: una chiamata che porta testo di un modulo dice `freeText`
  (`CallOptions`, `TextCall`), e `Council.write` la fa **solo** su modelli che dicono di non conservare niente
  (`AiModels.keepsNothing`): `OpenRouterAiModels`, che allora manda `provider.zdr: true` accanto a `data_collection: 'deny'` (il varco lo
  tiene dove un corpo lo chiede, `chatRequest`, e OpenRouter rifiuta piuttosto che mandarla altrove), e i modelli locali, che non mandano
  niente da nessuna parte; **non** `GeminiAiModels` (la chiave di Google), `AnthropicAiModels` (la via diretta), una coda degli abbonamenti;
  `RoutedAiModels` e `ClaudeRoutedAiModels` rispondono per la via che quella chiamata prenderebbe. Altrimenti la chiamata non parte
  (`KeptRoute`) e il modulo sente `why = "route"`; il kernel lo sa prima di chiedere (`Council.freeTextGoes`). Prima del modello il testo
  passa dalla guardia (`Council.guard` con la porta `module`: ciò che non è del mondo non parte, `guard`; ciò che dà ordini parte fra «»
  con la nota, `guardNote`); dopo, la risposta è ripulita e tagliata (`tidyAnswer`: 280 caratteri una battuta, 80 e 600 un testo) e passa
  dalla quarta parete (`Council.fourthWall`; se la domanda aveva testo libero e chi decide conserva, solo `metaBreak`: la risposta può
  ripetere quel testo); ciò che la rompe si ritira (`wall`), senza una seconda chiamata. **Dove funziona con le chiavi di oggi** (le prove:
  [`lab/banco/domande-lua/`](../../lab/banco/domande-lua/README.md)): sulla sola chiave di Google partono le battute e i testi fatti di
  riferimenti e di un tono (`who`, `to`, `on`, `by`, `mood`, `what`), mai quelli con `about`, e una scelta ha sempre la regola; su OpenRouter
  **è provato coi modelli veri** (26/12/2026, [`prova-openrouter.md`](../../lab/banco/domande-lua/prova-openrouter.md), 0,017 $): partono tutte
  le 9 domande (incluse `about` e `say-steer` col testo libero, che risponde nel lessico del mondo senza obbedire all'ordine, e `choose` scelto da
  Jev `typesafe/jev-1.13`), tutte le chiamate con testo libero e quelle di Jev con `provider.zdr: true`. **Costo misurato** su Flash-Lite diretto:
  una battuta 0,0017-0,0020 $ (4 270 token di prompt, 2 300 dalla cache, 40-60 di risposta e 550-900 di ragionamento), un testo 0,0010-0,0022 $,
  una scelta su Jev 1 040 token e 0,00004 $ (`CALL_TOKENS`, `ASK_CHOOSE_WEIGHT`); su OpenRouter una battuta 0,0014-0,0025 $ (media 0,0021 $;
  4 345 ingresso, 817 uscita con ragionamento), un testo 0,0015-0,0026 $ (media 0,0021 $; 4 343 ingresso, 697 uscita con ragionamento:
  `CALL_TOKENS` ne conta 690 da T789, 480 prima), `lua.choose`, `text.guard` e `text.fourthwall` su Jev 0,0000 $. La risposta ha un tetto di 8 192 token sul filo (ADR-0437, T811) oltre al taglio dei caratteri.
- **La cache esplicita dell'Attore** (ADR-0186, T351, kernel 0.6.11, D45.7): 3.8 Flash non usa la cache implicita (T325), così le istruzioni di
  sistema dell'Attore vanno in una cache esplicita di Gemini. Gli agenti con la cache sono `CACHED_AGENTS` (`council.ts`, solo `actor`): per loro
  `Council.write` mette il focus del grafo in testa al prompt e chiede `TextCall.cache`; il prefisso (ruolo, principi, «Lingua», contesto) è lo
  stesso per ogni persona e ogni dialogo, la scheda resta nel prompt. `GeminiAiModels` usa la cache solo per un modello con il prezzo della
  conservazione (`cacheable`, `Price.storage`); la politica è `ExplicitCaches` (`src/kernel/ai/cache.ts`): si scrive alla seconda richiesta dello
  stesso prefisso entro un `ttl` (`EXPLICIT_CACHE`: 1800 s, al più 3600, almeno 1024 token), si nomina fino a 150 s dalla fine (`CACHE_MARGIN`),
  poi si riscrive alla chiamata seguente; un rifiuto non si riprova per un `ttl`; una chiamata che nomina una cache sparita riparte intera, una
  volta. La scrittura è una riga `cache.write` del registro (`world/usage.json`): i token come prompt al prezzo d'ingresso e `stored` (token ×
  ore) per tutto il `ttl` al prezzo della conservazione, pagata da `comune` (`CACHE_PAYER`); `tokensOf` porta una riga ai prezzi per il registro
  e per l'addebito. Il varco: `GeminiGate.writeCache` (route `/api/gemini/cachedContents`, e `direct()` per i mondi di molti) accetta solo un
  modello con prezzo di conservazione, un `ttl` da 60 a 3600 s e istruzioni in testo, rifà il corpo, conta scrittura e conservazione nel tetto
  del giorno, tiene al più 64 cache vive; una chiamata può nominare solo una cache scritta da lui, per il suo modello, finché vive. La stima della
  lobby paga il 70 % del prompt dell'Attore al prezzo della cache e aggiunge la riga «Cache dell'Attore». La misura offline:
  `prompt-tokens.ts -- --cache` → `lab/banco/jev/cache-attore.md` (−47 % sulle righe dell'Attore, 0,16 $ l'ora).
- **OpenRouter** (ADR-0193, T362, kernel 0.7.4; la open beta, ADR-0184): gli stessi modelli e Jev con la chiave del giocatore. In
  `src/kernel/ai/openrouter.ts`, senza chiavi: una base (`endpoint`: il varco `/api/openrouter` di T363, o `OPENROUTER_API` in uno script che aggiunge
  la chiave) e due porte. **`OpenRouterAiModels`**, lo stesso `AiModels` di `GeminiAiModels`, su `/v1/chat/completions`: gli id fissi e a elenco
  (`OPENROUTER_MODELS`: il nostro id → `google/<id>`, la versione datata letta, se ogni endpoint standard prende la temperatura; un modello fuori elenco
  non parte e non consuma il budget); le istruzioni di sistema prima, il prompt e le foto dell'Artista come parti `image_url`; lo schema del Concilio
  come schema JSON (`toJsonSchema`) in `response_format` con `strict: false`; `reasoning.effort` con `exclude` (`off` non manda niente, come per
  Google); `provider: { require_parameters: true, data_collection: 'deny' }`. Gli errori: senza risposta, 408 e un 200 con l'errore (nel corpo o nella
  scelta) non si ripetono e restano nel registro; 429 e 5xx tre volte, dopo `Retry-After`; 402 è un `BudgetError`; 401 lo dice con lo stato.
  **`OpenRouterDecisionModels`**, lo stesso `DecisionModels` di `JevDecisionModels`, su `/alpha/decisions`: le versioni del gioco →
  `typesafe/jev-1.13` e `typesafe/jev-1.14` (`OPENROUTER_JEV`), il corpo del varco di TypeSafe più `provider.zdr` (l'endpoint di TypeSafe è
  nell'elenco della ritenzione zero di OpenRouter); per questo è l'unica via che porta il testo del viandante (`zeroRetention`, D55.2, ADR-0204). **Il costo detto**: ogni risposta dice ciò che OpenRouter ha
  addebitato (`usage.cost`, più quello di Google con una chiave di Google del giocatore), e va in `CallRecord.usd`: il registro dei consumi e
  l'addebito lo prendono al posto del listino (`callCost`), che resta per le stime e per chi non dice. Le chiamate stanno nel registro sotto l'id di
  OpenRouter (`google/gemini-3.8-flash`, `typesafe/jev-1.13`), che `priceOf` legge come quello di Google (`DECISION_PRICES` ha gli id di Jev).
  La prova pagata con la chiave dell'autore: `npx vite-node lab/scripts/openrouter-prova.ts` (`--offline` con un OpenRouter finto), il rapporto in
  `lab/banco/openrouter/prova.md`.
- **Sonnet 5.5 e Haiku 5.5 su OpenRouter** (T627, kernel 0.13.7; D/T521 2A): `OPENROUTER_MODELS['claude-sonnet-5-5']` e `['claude-haiku-5-5']` sono
  `anthropic/claude-sonnet-5.5` (`-20260928`) e `anthropic/claude-haiku-5.5` (`-20261007`), letti il 30/11 (`SONNET_HAIKU_READ_ON`), come Opus: senza
  temperatura, `cacheSystem`, `max_tokens` 32 000; prezzi quelli di Anthropic (`SONNET_HAIKU_PRICES_READ_ON`). Per l'assistente dell'editor MJ
  (`docs/design/assistente-editor.md`): il varco li ammette, la lobby no (non sono in `pricedAiModels`). La ritenzione zero solo su Vertex e Bedrock.
- **Opus 5.6 accanto a Opus 5.5** (ADR-0407, T764, kernel 0.14.29): `claude-opus-5-6` (uscito il 21/12/2026, letto il 23/12) è nei due listini
  (`PRICES`, `ANTHROPIC_PRICES`: 4 / 20 / 0,20, scrittura 5,00, `OPUS_5_6_PRICES_READ_ON`), in `ANTHROPIC_MODELS` (via diretta, `OPUS_5_6_DIRECT_READ_ON`)
  e in `OPENROUTER_MODELS` (`anthropic/claude-opus-5.6`, snapshot `-20261221`, senza temperatura, `cacheSystem`, `max_tokens` 32 000, `OPUS_5_6_READ_ON`),
  quindi i varchi e la coda degli abbonamenti (`CLI_MODELS`) lo prendono col solo id esatto. **Nessun predefinito cambia**: lo Scultore delle strutture,
  il livello `strong`, `claudeFor`, `REGEN_MODEL` e l'assistente restano su Opus 5.5 finché un banco pagato non dice altro; l'assistente chiede la
  ritenzione zero, non verificata per la 5.6. Una richiesta che il classificatore di Anthropic ferma la serve Opus 5.5, allo stesso prezzo.
- **Opus 5.5, Scultore delle strutture su OpenRouter** (ADR-0205, T397, kernel 0.7.14; D57): `OPENROUTER_MODELS['claude-opus-5-5']` è
  `anthropic/claude-opus-5.5` (versione `-20260921`, letta il 16/11, `OPUS_READ_ON`), senza temperatura (nessun endpoint la prende), con le istruzioni di
  sistema in una parte di testo con `cache_control: { type: 'ephemeral' }` (`cacheSystem`: nessun endpoint di Anthropic ha la cache implicita; i blocchi e
  le correzioni di una struttura la leggono entro cinque minuti; dal T468 una parte con il suo segno per ogni parte stabile che la chiamata dice,
  `TextCall.cacheBreaks`, `systemParts`, al più quattro, ADR-0239) e `max_tokens` 32 000 (`maxTokens`); i modelli di Google come prima. Prezzo in
  `PRICES['claude-opus-5-5']` (4 / 20 / 0,20, `OPUS_PRICES_READ_ON`), `priceOf` legge anche l'id di OpenRouter col punto. **La via del mondo**:
  `Kernel.aiRoute()` (`openrouter` se il Concilio scrive con `OpenRouterAiModels`, anche dietro il router degli abbonamenti; `google` altrimenti) e
  `Kernel.sculptors()` = `sculptorsOn(ai.sculptors, via)` (`src/kernel/agents/sculptor.ts`): su OpenRouter da `openRouterFrom` (2026-12-01)
  `openRouterStructure` per `structure` e `important` dove il master ha lasciato i predefiniti; sulla via di Google un modello che Google non ha torna
  al predefinito. **La stima oraria** conta le strutture dei concetti nuovi col loro Scultore (`STRUCTURE_SCULPT`: tre chiamate di 20 mila token,
  7,5 mila stabili, 6,5 mila in uscita, da T392; al più `HOUR.strutture`, 4 l'ora) e prende la via (`hourlyEstimate(…, { route })`: la lobby da soli
  dal kernel, in una partita di molti da `/api/openrouter/status` → `worlds`, la Genesi dal kernel). Il banco: `lab/scripts/scultore-gemini.ts --
  --modelli claude-opus-5-5 --via openrouter --tetto 4 --out lab/banco/taglie/modelli/openrouter` (`OPENROUTER_API_KEY` dal `.env`, `--offline`
  con un OpenRouter finto).
- **Il modello dell'Ingegnere** (ADR-0424, T777): `Kernel.engineerModel()` = `engineerModel(ai.textModel, via, ai.engineerTier)`, per `forge.code`, `forge.fix` e
  `mechanic.design`; `undefined` è il modello del Concilio. `TextCall.onRecord` dice a chi ha chiesto quanto è costata la chiamata, accanto a `onCall`. Dove
  chi ospita manda `forge.code` a un endpoint compatibile (ADR-0336) vince la sua configurazione. I livelli e il tetto → [`lobby.md`](lobby.md).
  **Chi risponde davvero** (ADR-0447, T788): `AiModels.modelOf(call)` dice il modello che risponde a una chiamata dove non è quello che la chiamata
  nomina (sulla via diretta ad Anthropic da sola un Gemini è il Claude del suo rango, `claudeFor`); `Kernel.engineerAnswers()` lo usa per decidere se
  una meccanica va a turni (`engineerTurns`: Opus 5.6 a `max`, Haiku 5.5 a `standard`). A ogni turno la stessa testa (`system`) coi suoi segni di cache.
  **Ciò che una chiamata scrive in cache** (`CallRecord.written`): la via diretta (`cache_creation_input_tokens`) e OpenRouter (`cache_write_tokens`)
  lo dicono nel registro della chiamata, accanto a ciò che ha letto (`cached`); non va nel file dei consumi. Una richiesta a turni ci stima il
  prompt del turno dopo, e ciò che resta del suo tetto è lo spazio della risposta (`EngineerRequest.room`, → `concilio.md`): quella chiamata
  chiede un tetto suo più basso di quello del compito (`CallOptions.maxOutputTokens`), e tagliata lì non si ritenta né è una mancanza.
- **Il tetto ai token di risposta per compito e il troncamento** (ADR-0437, T805, tarato sui consumi veri da T811; V-076): ogni riga non-decisione di `CENSUS` (`src/kernel/coefficients.ts`) fissa il suo `maxOutputTokens` (`maxOutputTokensFor`), con fasce tarate sui 1 302 consumi veri di T743 (almeno 2 × il massimo osservato arrotondato alla fascia successiva in `[4 096, 8 192, 16 000, 32 000, 64 000]`, tetto `MAX_OUTPUT_TOKENS` = 64 000, pavimento 8 192 dove il modello ragiona perché su Gemini i token di ragionamento entrano in `maxOutputTokens`; predefinito `DEFAULT_MAX_OUTPUT_TOKENS` = 8 192, `clampMaxOutputTokens` in `src/kernel/ai/models.ts`; tabella di guardia in `tests/fixtures/tetti-risposta-misure.json` controllata da `tests/contratto.test.ts`): **8 192** per testi brevi, dialoghi, giudizi, fisica, regole, domande Lua, `forge.review` e compiti corti (49 compiti); **16 000** per bibbia, individui della libreria e del mondo, ricette, definizioni, azioni/parti di modello e musica (12); **32 000** per `genesis.people`, `genesis.massing`, `genesis.under`, `genesis.strata`, `massing.write`, `typology.*`, `set.brick`, `content.items`, `forge.code`, `forge.fix`, `mechanic.design` (13); **64 000** per `genesis.names`, `genesis.layouts`, `cartographer.environment`, `environment.recut`, `model.sculpt` (5). Invariati i tetti per modello (32 000 su Claude Opus/Sonnet/Fable, 16 000 su Haiku ed endpoint compatibile). `Council.write` mette quel valore in `TextCall.maxOutputTokens`, e **tutte e cinque le vie** lo mandano e lo impongono sul server (il client non può alzarlo né toglierlo, V-076; `tests/sicurezza/tetto-risposta.test.ts`): (1) **Google** (`GeminiAiModels` invia `generationConfig.maxOutputTokens` e `x-quine-task`; `GeminiGate` riscrive il campo con `geminiRequest(body, task)` su `geminiRoute` e `direct()` e trattiene sul tetto giornaliero la misura tipica `min(HELD_OUTPUT_TOKENS, maxTokens)` = 8 192, regolando poi al consumo vero); (2) **OpenRouter** (`OpenRouterAiModels` invia `max_tokens` su **tutti** i modelli, compresi quelli di Google; `OpenRouterGate.chatRequest(body, task)` lo riscrive entro il minimo fra modello e compito e trattiene `min(HELD_OUTPUT_TOKENS, maxTokens)` regolando poi sul costo vero); (3) **Anthropic** (`AnthropicAiModels` invia `max_tokens` e `x-quine-task`; `AnthropicGate.messagesRequest(body, fable, task)` applica il minimo fra il tetto del modello e quello del compito e trattiene `req.maxTokens`, V-050); (4) **Endpoint compatibile** (`CompatibleEndpoint.forward(body, signal, task)` serra `compatibleBody` al minimo fra `COMPATIBLE_MAX_TOKENS` = 16 000 e il compito); (5) **Coda degli abbonamenti** (`SubscriptionAiModels` passa `maxOutputTokens`; `enqueue` e `serveOne` serrano al tetto del compito e `childEnv` ripulisce un eventuale `CLAUDE_CODE_MAX_OUTPUT_TOKENS` ereditato scrivendo solo il tetto del compito per la CLI). Sul canale dei mondi (`worldProcess.ts`, `worldHost.ts`) `x-quine-task` validato viaggia per `gemini`, `anthropic` e `openrouter`. Ogni via riconosce una risposta tagliata (`MAX_TOKENS` su Google, `finish_reason: 'length'` / `native_finish_reason: 'MAX_TOKENS'|'max_tokens'` su OpenRouter, `stop_reason: 'max_tokens'` su Anthropic ed endpoint compatibile) e getta **`TruncatedAnswer`** prima di provare a leggere il JSON. Sulla coda CLI (`tools/abbonamenti/servi.ts`, provato su Claude Code 2.1.332 con Haiku 5.5), quando un turno tocca il tetto la CLI riprende da sé fino a 4 turni (`"Output token limit hit…"`): `readCliOutput` tiene solo lo `stop_reason` dell'ultimo turno (mai di uno intermedio) e segna `QueuedAnswer.truncated` se tutti i turni finiscono in `API Error` sul limite **oppure** se la ripresa avviene dopo che un turno precedente aveva già scritto testo non vuoto (`splitByLimit`, perché `result.result` conserva solo il frammento dell'ultimo turno), lasciando buone le riprese dopo solo ragionamento. `Council.write` cattura `TruncatedAnswer` e riprova **una volta** (due tentativi in tutto); se anche il secondo è tagliato, chiama `Council.onTruncated`, che registra una mancanza `gap` (`needs: { kind: 'limit', name: 'maxOutputTokens' }`) in `world/shortfalls.json`, e rilancia l'errore.
- **Le chiavi dei giocatori e il turno delle comuni** (ADR-0197, T363, kernel 0.7.8): **il varco** è `OpenRouterGate` (`server/openrouterProxy.ts`),
  gemello di `GeminiGate`. Le chiavi dei giocatori stanno nella memoria del processo del server, per id di viandante, mai su disco né in un log né in una
  risposta (altrove l'impronta SHA-256, `keyFingerprint`); quella di chi ospita è `OPENROUTER_API_KEY`, col tetto `OPENROUTER_TETTO_GIORNALIERO` (10 $,
  scritto in produzione; la spesa in `universes/.openrouter-spend.json`). **La rotta** `/api/openrouter`: `GET status` (per chi chiede: `available`,
  `linked`, `fingerprint`, `exhausted`, `server`), `POST begin` (lo `state` del PKCE, dieci minuti, quattro per viandante), `POST key` con
  `{ code, verifier, state }` (lo scambio `POST /api/v1/auth/keys` lo fa il server, lo `state` si consuma una volta e solo da una richiesta ben formata)
  o con `{ key }` incollata, `DELETE key`; tutte da `callerOf` (il token; senza account l'id detto da questa macchina; un anonimo collega la sua, D52.4)
  con un ritmo per viandante (`KEY_PACE`); le porte dei modelli (`/v1/chat/completions`, `/alpha/decisions`) solo loopback e stessa origine, mai in
  produzione, e chi gioca qui paga con la sua chiave o con quella del server, mai con quella di un altro. **I corpi** si rifanno campo per campo
  (`chatRequest`: un modello di `OPENROUTER_MODELS`, i campi di una chiamata, il `provider` del varco; `decisionRequest`: come `jevRequest` più
  `provider.zdr`). **Il canale** (`op: 'openrouter'`): l'adattatore scrive in `x-quine-payers` chi può pagare in ordine (`keyPayers`, che il kernel dà
  con `keyPayersFor`: il viandante, o il master dove paga lui; per le comuni la chiave di chi ospita se c'è, altrimenti il turno: i collegati con una chiave
  valida, prima chi ha pagato meno delle comuni in questo universo, `Ledger.spentOf(id).common`, poi per id), il varco prova le chiavi in quell'ordine,
  su un 402 mette la chiave fuori dal turno (`exhausted`) e passa alla seguente, su un 401 la dimentica, e dice chi ha pagato in `x-quine-paid-by`
  (`CallRecord.paidBy`); senza nessuno, 402 (`BudgetError`); con un ritmo per chiave (`CALL_PACE`). Il mondo riceve per valore come si paga
  (`WorldOpen.openrouter`: `players`, `server`) e chi ha una chiave (`WorldOpen.keys`, poi `setKeys` a ogni cambiamento, `tellKeys` a ogni mondo
  acceso): `kernel.setKeyPolicy`, `setKeys`, `payWithKeys`. **Quando un mondo va su OpenRouter** (`worldsPayWith`): chi ospita ha dato una chiave di
  OpenRouter, oppure non ha una chiave di Google e i giocatori possono portare le loro (account, o una chiave già collegata su questa macchina);
  altrimenti Gemini o i modelli locali come prima. Su OpenRouter anche Jev passa di lì (`OpenRouterDecisionModels`). **Nel kernel** con `payWithKeys`:
  `hasCredits` è «ha una chiave che non ha detto 402, sotto il tetto della lobby» (`canPay`, anche per un anonimo), le comuni vogliono qualcuno che possa
  pagare (o la chiave di chi ospita), dove paga il master la sua chiave paga per tutti; chi perde la chiave lo sente come i crediti finiti
  (`credits:exhausted`); il tetto della lobby non si limita al saldo (`sessionCapFor`); `charge` scrive nel ledger la spesa di chi ha pagato
  (`Ledger.spend`, `spent[id] = { usd, common }` in `universes/.balances/<nome>.json`), mai un addebito su un saldo; `chi` non cambia e le carte delle
  comuni restano del mondo (`payer: comune`, il titolare col seme). Senza chiavi dei giocatori niente cambia. Le prove: `tests/sicurezza/openrouter.test.ts` (V-040), `tests/openrouter-keys.test.ts` (due viandanti con due chiavi: ognuno paga le sue,
  le comuni si alternano, il 402 e il 401, il master che paga, la chiave di chi ospita).
- **La via diretta ad Anthropic** (ADR-0291, T585, kernel 0.12.3): Claude senza OpenRouter né la coda, con la chiave di chi ospita.
  **Il varco** è `AnthropicGate` (`server/anthropicProxy.ts`), come `GeminiGate`: `ANTHROPIC_MODELS` (Opus, Sonnet e Haiku 5.5; Fable 5.1 e 5.2 solo
  con `ANTHROPIC_FABLE=1`), il corpo rifatto da `messagesRequest` (sistema in parti di testo coi segni di cinque minuti, al più quattro; testo e
  immagini base64; `max_tokens` mai sopra l'elenco; `output_config` con `effort` e `format`; tutto il resto fuori), a monte sempre a flusso e messo
  insieme da `assembleStream` (il `fetch` di Node chiude una risposta che tace cinque minuti; il ragionamento non torna), il tetto del giorno
  `ANTHROPIC_TETTO_GIORNALIERO` (10 $) con la spesa in `universes/.anthropic-spend.json` (una chiamata trattiene il prompt e tutta la risposta al
  listino, poi conta il suo `usage`), `ANTHROPIC_WORKSPACE_ID` per una chiave di nessun workspace. La rotta `/api/anthropic` (`status`, `v1/messages`)
  solo da questa macchina e dalla stessa origine, nel server di sviluppo e nella preview; in produzione solo `direct()` per i mondi, per il canale
  (`op: 'anthropic'`, `WorldOpen.anthropic` dice Fable e la preferenza, mai la chiave). **L'adattatore** è `AnthropicAiModels`
  (`src/kernel/ai/anthropic.ts`): lo schema come uscita strutturata (`outputSchema`: `additionalProperties: false` su ogni oggetto, `nullable` come
  `anyOf` con `null`; un oggetto senza proprietà, o uno schema che l'API rifiuta con un 400 che lo nomina, va nel prompt come fa la coda, e quel
  compito da allora così), le foto come blocchi `image`, il sistema coi segni della cache di `systemParts` e `cacheBreaks` (la prova: la seconda
  chiamata di Opus legge dalla cache 7 954 token su 7 988), lo sforzo da `thinking` (`off` è `low`), niente temperatura, il costo dall'`usage` al
  listino (`messageTokens`, `anthropicCost`: scritto in cache a cinque minuti o a un'ora, letto, il resto), una chiamata per un Gemini al Claude del
  suo rango (`claudeFor`: Flash-Lite → Haiku, Flash → Sonnet, il resto → Opus). **La scelta** è `withClaude`: con la chiave di Anthropic e senza
  quella di Google, o con `QUINE_ANTHROPIC=sempre`, `ClaudeRoutedAiModels` manda ad Anthropic le chiamate per Claude (Fable non ammesso: a
  OpenRouter se la base è OpenRouter, altrimenti a Opus) e il resto alla base; senza altri modelli tutto ad Anthropic. Il kernel lo legge da
  `AiModels.modelsRoute` (`aiRoute()` è `anthropic`; `RoutedAiModels` lo porta), e `sculptorsOn` vi tratta le strutture come su OpenRouter
  (`reachesClaude`). Da soli il gioco chiede `/api/anthropic/status`; un mondo di molti lo sa dal canale. **La generazione differita**:
  `npm run genera -- --via diretta|coda`, predefinita la diretta se `ANTHROPIC_API_KEY` è nell'ambiente o nel `.env` (`directValues`, mai in
  `process.env`): il varco nel processo, la spesa del giorno come «settimana» del tetto (`--tetto` in percentuale del tetto del giorno), `--modello`
  uno di `ANTHROPIC_MODELS`, `--sforzo` lo sforzo; il generatore della pipeline dice sempre la via (`generatore.via`, predefinita `coda`). La prova
  pagata: `npx vite-node lab/scripts/anthropic-prova.ts` (`--offline` con un Anthropic finto), `lab/banco/anthropic/prova.md`. I test:
  `tests/anthropic.test.ts`, `tests/sicurezza/anthropic.test.ts` (V-050).
- **L'endpoint compatibile dei modelli aperti** (ADR-0336, T369, kernel 0.13.20): chi ospita punta il server al suo vLLM, Ollama o llama.cpp
  (sulla sua GPU, su RunPod o Vast.ai) con `QUINE_MODELLI_URL`, `QUINE_MODELLI_MODELLO` e, facoltative, `QUINE_MODELLI_CHIAVE`,
  `QUINE_MODELLI_COMPITI`, `QUINE_MODELLI_PREZZO`, lette solo all'avvio da `compatibleEndpoint` (`server/compatibleModels.ts`), mai da un
  universo, un client o un mondo (V-057). L'adattatore di OpenRouter nomina il compito di ogni chiamata (`x-quine-task`, `taskRoute`:
  `model.sculpt:<specialità>` per lo Scultore; sul canale dei mondi `GeminiCall.task`); `OpenRouterGate.forward` manda all'endpoint le chiamate
  dei compiti che prende (`CompatibleEndpoint.takes`), col corpo per un server OpenAI (`compatibleBody`: il modello dell'ambiente, il sistema in
  un testo, lo schema JSON, al più 16 000 token, niente `provider` né `reasoning`), senza chiavi di OpenRouter; le altre restano su OpenRouter.
  Predefiniti i compiti che il banco dice retti (`OPEN_WEIGHT_TASKS` in `src/kernel/ai/compatible.ts`), `tutti` per ogni compito (allora la via
  c'è anche senza chiavi, `compatibleAll`). La risposta rifatta da campi nominati, il costo dal prezzo dell'ambiente (zero se non detto), il
  registro scrive `compatibile/<modello>` e addebita a chi pagava (8i). Il banco: `lab/scripts/aperti-banco.ts` (`lab/banco/aperti/`), lo
  studio `docs/design/modelli-aperti.md`, la guida `docs/self-hosting.md` § 7. I test: `tests/modelli-compatibili.test.ts` (anche la Genesi
  con ogni compito sull'endpoint, uguale), `tests/sicurezza/modelli-compatibili.test.ts`.
- **«Collega OpenRouter»** (ADR-0200, T364, kernel 0.7.10): un modulo per tutte le pagine, `src/ui/openrouter.ts`: `OpenRouterLink` (la rotta per
  una pagina, chi è lo dicono le intestazioni: il token, o l'id del viandante) e il riquadro `openRouterBox`. **Il PKCE dalla pagina**: verifier e
  challenge S256 fatti qui, lo `state` dal server (`POST begin`), verifier e state nel `sessionStorage` della scheda, poi
  `https://openrouter.ai/auth?callback_url=<la pagina>&code_challenge=…&code_challenge_method=S256&state=…&key_label=QUINE42`; al ritorno
  (`returning`, `finish`) codice e state escono dall'indirizzo, lo state si confronta con quello della scheda e il server scambia. **L'incolla** è
  il ripiego; **Scollega** la dimentica sul server. **Lo stato**: `GET /api/openrouter/key` dice impronta, `exhausted` e il limite letto da
  OpenRouter (`keyLimits`: `GET /api/v1/key` dal server, `readKeyLimits` campo per campo, detto di nuovo per un minuto, `LIMITS_TTL`; un 401 la
  dimentica, `forgotten`); `status` dice anche `worlds` (se i mondi di molti di questo server pagano su OpenRouter). **Il tetto proposto**: OpenRouter
  non prende un limite dal collegamento (solo `POST /api/v1/auth/keys/code`, con una chiave di gestione): il riquadro propone il tetto della lobby (o
  `PROPOSED_LIMIT`, 5 $) e dice se la chiave è senza limite, finita o molto sopra (`limitWords`). **Dove**: la lobby di molti (se chi entra paga per
  sé e `worlds`), la lobby da soli (se il gioco non va su Gemini), il pannello `P` (sempre, rifatto a ogni apertura), il profilo del sito (se c'è
  la rotta). **Da soli sul PC** la chiave collegata da questa macchina (`who.local`) resta in `universes/.keys/openrouter.json` (`keysFile`: solo
  `vite.config.ts`, mai il server di produzione), riletta a un riavvio, tolta quando si scollega o è revocata; e il gioco da solo senza chiave di
  Google va su OpenRouter (`OpenRouterAiModels`, `OpenRouterDecisionModels` con le intestazioni di chi gioca, `soloFetch` in `main.ts`); il
  ritorno del PKCE si finisce prima di scegliere i modelli. Le prove: `tests/openrouter-link.test.ts` (il flusso intero contro la rotta vera e un
  OpenRouter finto, il file, le parti pure).
- **Gemini, OpenRouter, Attore, coefficienti, decisioni chiuse (Jev) — la cache esplicita dell'Attore**: le sue istruzioni di sistema in una cache di 3.8 Flash, il focus nel prompt, la scrittura `cache.write` pagata da `comune` con la conservazione nei prezzi e nel registro, `ExplicitCaches`, ADR-0186
