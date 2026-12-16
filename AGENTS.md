# AGENTS.md — QUINE42

> **Unica fonte di verità per gli agenti** (Claude Code, Gemini CLI, chiunque altro).
> Leggi questo file e `docs/` prima di qualsiasi lavoro. Ogni decisione architetturale va
> registrata qui **e** in un ADR in `docs/adr/` (stesso commit).
> **Questo file è il nucleo** (livello 2); il quadro in due pagine è [`docs/panoramica.md`](docs/panoramica.md) (livello 1, da leggere per primo),
> i sottosistemi sono in `docs/architettura/<nome>.md` (indice: [`docs/architettura-dettagli.md`](docs/architettura-dettagli.md), livello 3; ogni `→ <nome>.md` porta lì; ADR-0120, ADR-0266, ADR-0311).

## Visione in breve

QUINE42 (in precedenza Rune, ADR-0062) è un gioco 3D visto dall'alto in 3/4, fatto di voxel semplici e di contenuti ricchissimi, in cui il
mondo è generato da IA in ogni aspetto tranne il kernel, ed è fatto del proprio codice sorgente. Il giocatore
vive in un cerchio di simulazione; un **tappeto** compensa ogni suo passo e lo riporta al centro. Attorno,
ferma e **invisibile finché il tappeto lo tiene**, c'è la **corona**: il codice sorgente dell'universo,
lo studio di una software house di giochi (un edificio per cartella, interni su più piani, gallerie di
modelli e terreni) dove si vedono lavorare le squadre del Concilio. Chi ci arriva è trasceso: ne fa parte.
Un **Concilio di agenti** su Google Gemini scrive storia, ambienti, oggetti, individui e il loro codice,
e scolpisce l'aspetto di ogni cosa come programma MarkovJunior. Nel terreno brillano **rune**: token Lua
veri, una per casella. Ciò che è scritto sul tappeto **si esegue**: componendo frasi il giocatore può rompere
la simulazione, o uscirne e riscriverla. Le rune raccolte sono oggetti (nella borsa delle rune); alcune sono anche **magia**:
pronunciate (T) diventano incantesimi e si consumano. Ciò che il Concilio decide diventa **regola** del mondo.

**Due tavoli** (ADR-0025), come in Dungeons & Dragons: il Concilio (o il giocatore che fa il Dungeon
Master, nella corona) crea e fa evolvere il mondo; dentro il mondo il viandante e gli individui vivono un
mondo reale. Nei contenuti mai meta-gioco: niente codice, simulazione, Concilio, «crepe», bordi misurati.

**L'IA scrive la libreria, il kernel compone il mondo** (ADR-0342, la direzione): alla Genesi e arricchendola in sottofondo il Concilio scrive
solo contenuti della libreria, con tag, pesi e riserve; ogni luogo lo compone il kernel col seme, uguale online e offline; dove la coerenza
manca il dettaglio non si genera. Finché la catena non è fatta valgono i dettagli (→ `concilio.md`).

Design doc originale: [`docs/design.md`](docs/design.md). Decisioni: [`docs/adr/`](docs/adr/README.md).

## Regole inviolabili

Ogni regola dice la norma, con le sue eccezioni, in al più 600 caratteri (`tests/documenti.test.ts`); le funzioni, i file e i casi sono nel file di `docs/architettura/` dopo la `→` (indice: [`docs/architettura-dettagli.md`](docs/architettura-dettagli.md); ADR-0303, ADR-0311).

0. **Niente meta-gioco dentro il mondo** (ADR-0025): i principi del Concilio (`src/kernel/fourthwall.ts`)
   vanno con ogni richiesta; ciò che rompe la quarta parete (anche travestito da leggenda: la piazza che riporta
   indietro, chi osserva ogni viandante, confini invalicabili) o duplica un elemento del gioco (altri «simboli
   luminosi» al posto delle rune) viene richiesto di nuovo o ritirato. Il filtro legge la lingua del mondo, l'italiano e
   l'inglese (ADR-0165).

1. **Il kernel non è mai modificabile da Lua.** Il kernel è TypeScript in `src/kernel/`. Il codice
   dell'universo gira in ambienti Lua che non vedono `_G`, `debug`, `load`, `os`, `io`, `package`.
   Tutto ciò che Lua può toccare passa da `Host` (`src/kernel/sandbox.ts`).
2. **Tutto il generato passa dal validatore** (`src/kernel/validator.ts`): piani dei luoghi,
   programmi degli ambienti (eseguiti di prova su bozze reali), oggetti, manifest, codice (compilazione, API
   esistente, caricamento di prova). L'invalido torna, con il motivo, all'agente responsabile.
   **L'IA non rompe mai il gioco**; se un modulo generato fallisce a runtime, l'Ingegnere lo ripara.
3. **Il giocatore può rompere il gioco.** Il suo input non si blocca: si isola (fault), si mostra
   (glitch), si garantisce il rollback. La riparazione automatica non tocca file modificati da lui.
4. **Stato nei componenti, logica stateless.** Hot reload = sostituzione delle funzioni.
5. **Ogni contenuto è un modulo autosufficiente** con `manifest.json`; il manifest dei moduli
   generati lo assembla il kernel (forma garantita). Gli oggetti stanno in pacchetti di dati.
6. **Due repository** (ADR-0021): il kernel (questo progetto; `universe/` è il seme, immutabile) e l'universo (git su disco, `universes/<nome>/`). Si committano solo stati validi, e un guasto invalida il codice, non i dati (ADR-0137): il codice senza commit è trattenuto, i dati si salvano (non in un universo di un altro kernel o illeggibile); `R` torna all'ultimo valido; ripartire dal seme cestina l'universo. Ogni scrittura che la rete non porta resta in fila, in ordine, anche dopo una ricarica; un rifiuto non si ritenta; lo store la prende solo nel repository della sua testa (→ `stack.md`).
7. **Il kernel è il pavimento**: sopravvive a NaN, nil, cicli infiniti, binding recisi. Le API del
   `Host` validano gli input e restituiscono `undefined` (mai `null`).
8. **Dal cerchio nessuno vede la corona** (ADR-0009, ADR-0124): si disegna solo per chi è fuori dal tappeto (a `circleRadius` o più dal centro) o in un interno dello studio; lo decide solo `kernel.coronaRevealed()`, che non guarda ruolo né camera. Dentro il cerchio niente anello, luci, etichette, hover né sfondo, per il giocatore, per chi è tornato, per il master e in god mode; la camera di base è la 3/4 e l'orbita libera non accende nulla.
8b. **Chi non è il master non riscrive il mondo** (ADR-0102): identità verificata sul server (`server/access.ts`), un'altra origine mai; senza account l'id detto vale solo da questa macchina; una partita di molti è del suo master e del suo mondo, gli altri leggono `publicFiles` e non scrivono; i saldi li scrive solo il mondo; `anonimo`, `offline` e `tetto` non li decide il client. Una route nuova passa da `gate`.
8b-bis. **A partita in corso nessuno cambia `ai`, nemmeno il master** (ADR-0133): le regolazioni entrano con il master (`join`, `applySettings`), si fissano quando entra il primo viandante e si sbloccano quando esce l'ultimo; da soli dalla lobby alla ricarica della pagina. Un compito nuovo in `CENSUS` ha una manopola. Il tetto di ogni viandante resta suo. L'eccezione, solo verso il basso, è il ritmo del mondo (`pace`, ADR-0196): il master rallenta o ferma ciò che il mondo fa da sé, mai oltre la lobby (`src/kernel/worldPace.ts`); non è in `ai`.
8c. **Un universo contiene solo percorsi ammessi** (ADR-0103): un elenco in `src/kernel/paths.ts` (`modules/ models/ world/ maps/ prompts/ universe.json seed.json`, nomi semplici), mai un divieto su `.git`; il server lancia git solo da `server/git.ts`.
8d. **I saldi stanno fuori dall'universo** (ADR-0104): saldi e pagamenti solo in `universes/.balances/`, mai in un file dell'universo; niente Lua, Concilio, ramo o rollback ci arriva; ogni accredito è un passo atomico; a mano solo il master, entro un tetto al giorno; la commissione la decide solo il server. Fuori anche le carte fatte a mano, scritte solo dal loro autore; gli ospiti e gli inviti di un universo privato e il ritmo del mondo, scritti solo per il suo master: il mondo sa solo se è privato e ha il ritmo per valore; le identità del verificatore a inviti (→ `carte-crediti.md`).
8e. **Un giocatore solo non consuma il mondo** (ADR-0107): ritmo per viandante all'arrivo di ogni messaggio (`LIMITS` in `src/session/server.ts`), ciò che può chiamare i modelli (`heavy`) ne ha uno più stretto e una coda per pagante, il testo verso il Concilio è tagliato (`words`), prendere e posare un mobile ne ha uno suo (`moveRate`, ADR-0168). Un messaggio nuovo che chiama i modelli passa da lì.
8f. **Ciò che esce e ciò che il Concilio scrive sono elenchi** (ADR-0109): a un client solo i campi nominati in `src/session/files.ts` (`playerFiles`, `publicFiles`; `game.expenses` è in `GAME_FIELDS`), un campo nuovo resta a casa finché non lo si nomina; `universes/` non si serve mai (`server/hidden.ts`); un commit del Concilio cambia solo `councilMayWrite` (`paths.ts`), `universe.json → ai` si muove solo dal kernel su comando del master, prima di entrare (`setAi`, la lobby, ADR-0133).
8g. **Ogni mondo di molti è un processo senza segreti** (ADR-0110): parte con il solo programma leggibile, il token del suo universo e un limite di memoria, e muore se tace; modelli, TypeSafe e verifica dei token per il canale. Mai una cartella sopra il programma: aprirebbe il `.env`. È sano solo da pronto e si ferma dopo i git del suo universo; le forme le fa un processo accanto, spoglio come lui, che scrive solo in `.forms/<universo>/` (ADR-0340); né thread né figli. Lo stesso programma prova le carte fatte a mano: mai nel processo dell'HTTP di produzione (→ `multigiocatore.md`).
8h. **In pubblico solo il server di produzione** (ADR-0112): senza Vite, serve `dist/` e le rotte del suo elenco, senza `/api/gemini`, `/api/typesafe` né `/api/coda`; non parte senza verificatore (uno solo), segreto del webhook (o pagamenti spenti, detto), origini e, con una chiave, il suo tetto; rotte e intestazioni nuove vanno nel suo elenco; prima della porta d'ingresso solo `/healthz`, che dice solo `ok`. `npm run dev` non si espone. L'immagine per chi ospita: niente `.env`, segreti né universi, il server come `node`, la porta solo su `127.0.0.1` se non è detto (→ `self-hosting.md`).
8i. **Chi paga si dice, non si ricava** (ADR-0113): fuori da un `as`, in una partita di molti, chi paga è `comune`; chi chiama i modelli per un viandante dopo un `await` passa `chi`; con gli account, le comuni senza un collegato con crediti vanno ai modelli locali. Chi viene addebitato lo risolve solo il kernel, in un punto: dove paga il master (scelta della lobby) tutto va a lui, titolare delle carte, e `chi` non cambia; un anonimo resta ai modelli locali finché l'universo non è privato. Ciò che arriva dal filo non getta eccezioni e si legge guardando il tipo (→ `carte-crediti.md`).
8j. **Un socket costa solo se dice chi è, un mondo solo finché c'è qualcuno** (ADR-0114): il mondo parte dopo un `join` con un token verificato, in un universo privato solo per il master e gli ospiti (a chiunque altro l'universo non esiste, né negli elenchi né per nome), e, vuoto per 5 minuti, si salva e si ferma; universi a quota per account, rotte e socket a ritmo per indirizzo: quello del socket o, con `QUINE_PROXY_FIDATI`, ciò che i proxy dichiarati hanno visto, mai ciò che scrive il client. Una rotta nuova che legge o scrive un universo intero sta sotto `HEAVY` (→ `multigiocatore.md`).
9. **La chiave API non arriva mai al browser**: ogni chiave solo nel suo varco: modelli a elenco, corpo limitato o rifatto, un tetto al giorno; le rotte dei modelli da questa macchina, stessa origine (in pubblico solo l'assistente, sulla chiave di chi chiede); i mondi per il canale, senza chiave. A Jev solo dati del mondo; il testo del viandante solo via OpenRouter a ritenzione zero, mai a TypeSafe. Le chiavi dei giocatori nella memoria del server, mai su disco, in un log o in risposta (tranne da soli sul PC); si paga con la propria o con quella del server, mai con un'altra (→ `gemini.md`).
10. **Ciò che sembra invalicabile lo è, ciò che sembra percorribile lo è** (ADR-0250): il terreno blocca a caselle, i modelli a voxel; un dislivello fino al gradino si cammina, oltre mai; si salta fino a una casella, si arrampica fino a tre col mezzo; l'acqua si nuota, non su per una cascata oltre il salto (le persone passano su guadi e passerelle), la lava no, il vuoto solo in capsula; ogni luogo è connesso a piedi o a nuoto salvo le enclavi, e ogni stanza a terra alla porta; ciò che sembra un veicolo si guida; chi porta un corpo lo porta solo dove quel corpo sta (→ `rete.md`, `veicoli.md`).
11. **Solo testo, niente immagini generate** (ADR-0037): contenuti come dati e ogni aspetto come programma
    MarkovJunior; un programma per tipo, le istanze sono semi diversi.

## Stack

- **Vite 7 + TypeScript 5** (strict), **Vitest 4** in Node con modelli offline (`MockAiModels`), **three.js** per il mondo e per le pagine out-game, DOM per HUD e pannelli; il sito in `site/`, senza framework, con `src/theme.css` (→ `sito.md`).
- **Lua 5.4 via wasmoon**, sandbox del kernel: il confine è `Crossing` (`sandbox.ts`, ADR-0101), con limiti di istruzioni, memoria, stringhe e rete (ADR-0105) e di chiamate annidate fra kernel e Lua (`MAX_NESTING`, ADR-0227; → `lua-sandbox.md`).
- **Google Gemini**: modelli, budget e opzioni in `universe/universe.json → ai`, prezzi in `src/kernel/ai/prices.ts`; l'Attore e i coefficienti di generazione (→ `gemini.md`), la lobby (→ `lobby.md`), la coda degli abbonamenti, solo in locale (→ `abbonamenti.md`). **OpenRouter** (ADR-0193): gli stessi modelli e Jev con la chiave del giocatore, più Opus e Fable per lo Scultore delle strutture (`src/kernel/ai/openrouter.ts`, il costo detto da ogni risposta); da soli senza chiave di Google il gioco va su OpenRouter, un mondo quando chi ospita dà `OPENROUTER_API_KEY` o non ha la chiave di Google. **La via diretta ad Anthropic** (ADR-0291): `AnthropicAiModels` (`src/kernel/ai/anthropic.ts`) dal varco `AnthropicGate`, con la chiave di Anthropic e senza quella di Google, o con `QUINE_ANTHROPIC=sempre`. **L'endpoint compatibile** (ADR-0336): un vLLM o un Ollama di chi ospita, solo da `QUINE_MODELLI_*` dell'ambiente del server, al posto di OpenRouter per i compiti che il banco dice retti (→ `gemini.md`).
- **Jev di TypeSafe** per le decisioni chiuse (ADR-0157): stato e domande tipizzate → scelte, con la regola di oggi come pavimento e come risposta dei modelli locali (`src/kernel/ai/decisions.ts`, `Council.decide`): il riuso dei modelli prima dello Scultore (`model.reuse`), le guardie sul testo del viandante (`text.guard`) e la quarta parete sui testi del Concilio (`text.fourthwall`) (→ `gemini.md`).
- **Persistenza**: repository git dell'universo su disco tramite il server; saldi e pagamenti fuori, in `universes/.balances/`; senza server `localStorage` + IndexedDB (→ `stack.md`).

## Comandi

```bash
npm install                 # dipendenze
npm run dev                 # gioco su http://localhost:5173 (proxy Gemini; hot reload anche di universe/)
npm test                    # test (kernel, Concilio offline, MarkovJunior, layout, validatore, contenuti, sandbox)
npm run typecheck           # tsc --noEmit
npm run build               # typecheck + build (npx vite preview la serve, proxy incluso)
npm run test:sicurezza      # solo la suite delle vulnerabilità (tests/sicurezza/, già dentro npm test; ADR-0098)
npm run sicurezza:prove     # le prove dell'autore contro un server vero in un progetto usa e getta (docs/sicurezza/README.md)
npm run build:server        # il server di produzione: dist-server/server.mjs e il programma dei mondi (ADR-0112)
npm run serve               # lo avvia (dopo build e build:server), legge il .env; rifiuta di partire senza configurazione
npm run mancanze -- <universo>  # rapporto di ciò che il Concilio non è riuscito a fare (senza nome: tutti; ADR-0130)
npm run universi:cloud      # installa in universes/ aurora, orichalcum, neapolis e sidera a costo zero
npm run abbonamento [-- --api --tetto-api <usd>]  # serve /api/coda con la CLI di Claude (QUINE_CODA=1, ADR-0077, ADR-0106; con --api coi crediti API, ADR-0262)
npm run genera -- <universo> [--partita singola|multigiocatore] [--luoghi 25] [--tetto 10] [--porta <vecchio>]  # genera un universo dalla coda degli abbonamenti, mai con un mondo acceso (ADR-0143); --porta: prima della Genesi le carte migliori di un universo di prima della stessa era (ADR-0319)
npm run genera -- <universo> --rigenera modelli|terreno|libreria|oggetti|idrografia [opzioni]  # modelli su Opus 5.5 (ADR-0216), copertura/vento/bracci (ADR-0296), libreria (ADR-0354), nomi nel lessico (ADR-0360), fogli dei fiumi (ADR-0385); opzioni → comandi.md
npm run inviti -- padrone [--giorni 30] | elenco | revoca <id>  # sul server senza Firebase (QUINE_ACCOUNT=inviti): link del padrone, identità, revoche (ADR-0194)
npm run immagine            # immagine Docker del server di produzione (quine42:X.Y.Z, guida docs/self-hosting.md, ADR-0203)
```

Famiglie di script (elenco uno per uno, opzioni e variabili `.env` in [`docs/architettura/comandi.md`](docs/architettura/comandi.md)):
- **IA, Concilio, Jev e consumi** (`lab/scripts/`): banco e casi d'uso di Jev, riuso modelli, token dei prompt, lingua delle uscite, prova OpenRouter, prove pagate dello Scultore (Gemini, CLI, specialità), consumi e cache di una run, prova della coda API.
- **Ispezione e pulizia degli universi sul disco** (`lab/scripts/`): apertura e migrazioni, pulizia offline, misura della libreria, usi degli oggetti, veicoli, strutture riusabili, percorsi negli interni, climi, merli civili, piano di rigenerazione, edifici piccoli.
- **Banchi di modelli, taglie, parti e suono** (`lab/scripts/`): programmi sonori (`mjx-sound.ts`), navi, carte fatte a mano, tetto e `<pieces>`, taglie, parti del seme e del mondo, riferimento dell'ottima.
- **Motore MarkovJunior, conformità e strutture modulari** (`lab/scripts/`): confronto e conformità nodo per nodo con mxgmn, varianza fra semi, prestazioni del motore, migrazioni (`0.6`, `0.11`), esportazione verso mxgmn, prove delle strutture modulari (dalla prima alla quinta: `strutture-modulari-coerenti.ts`, le tipologie per edificio, la vestizione delle facciate e i tetti).
- **Terreno, rilievo, rete e automi** (`lab/scripts/`, `lab/terreno-ricco/`, `lab/terreno-3d/`): impronta delle mesh, strade larghe, copertura dal nome, taglio camera, regola 10 dei gradini e scavo, risoluzione del vento, misure del terreno ricco e del terreno 3D.
- **Prestazioni, vesti e server locale** (`lab/scripts/`, `tools/`): profilo GPU dei frame (`misura-frame.mjs`), profilazione V8 di MarkovJunior (`misura-mj.ts`), costi delle vesti (`tools/vesti/misura.mjs`), server di produzione con laboratori (`tools/produzione/laboratori.ts`), mappa dei documenti (`tools/documenti/mappa.ts`).

`.env` (ignorato da git; esempio `.env.example`, elenco completo con predefiniti in [`docs/architettura/comandi.md`](docs/architettura/comandi.md)): chiavi (`GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `TYPESAFE_KEY`, `ANTHROPIC_API_KEY` per la via diretta ad Anthropic e per `--api`), tetti giornalieri, produzione e rete (`QUINE_ORIGINI`, `QUINE_PORTA`/`PORT`, `QUINE_HOST`, `QUINE_UNIVERSI`, `QUINE_PROXY_FIDATI`, `QUINE_VIDEO`), account (`FIREBASE_*` o `QUINE_ACCOUNT=inviti` + `QUINE_SEGRETO_INVITI`), pagamenti (`QUINE_PAGAMENTI`, `QUINE_COMMISSIONE`, `STRIPE_*`), coda (`QUINE_CODA=1`) e Docker (`QUINE_KERNEL`, `CLOUDFLARE_TUNNEL_TOKEN`).
Senza chiave o con `?offline`: modelli locali, texture e ostacoli procedurali. URL: `?skip` salta intro e Genesi; `?classica` mostra il vecchio aspetto al posto del cartone (ADR-0093); `?dev&teleport=46,0` porta oltre il tappeto (o `teleport=X,Y` dovunque, vedi [`docs/architettura/convalida-browser.md`](docs/architettura/convalida-browser.md)); `?universo=<nome>` apre un altro universo di `universes/`; in sviluppo `?viandante=<id>` sceglie il viandante della scheda in multigiocatore.
Graphify (ADR-0045, ADR-0325): fuori dal progetto, nell'ambiente di `grafo.graphify` in `tools/pipeline/config.json` (`pipeline.mjs grafo installa`); fino al 22/12/2026 la pipeline dà il grafo del solo codice a metà dei task di codice, sorteggiati dal numero, e `pipeline.mjs grafo` confronta i due gruppi; niente skill, MCP né hook; come si fa a mano → `comandi.md`.
In console del browser: `window.quine` (o `window.rune`) è il kernel (`.feed()`, `.ai.usage`, `.content`).

## Struttura

> File uno per uno e simboli principali: [`docs/architettura/struttura.md`](docs/architettura/struttura.md).

```
server/                 accesso, CSP, git, varchi chiavi (Gemini, TypeSafe, OpenRouter), store universi, saldi e archivi fuori universo, sessioni WebSocket, processi dei mondi, server di produzione, account, Stripe, inviti, campagne, video e vesti
src/                    bootstrap (main.ts) e strumenti del master caricati a richiesta (master.ts, ADR-0061)
  kernel/               IL PAVIMENTO (mai scrivibile da Lua): orchestratore, ECS, sandbox Lua, validatore, luoghi, rilievo, rete, acqua, idrografia, automi, fisica, veicoli, pianeti, interni, strati, carte, crediti, versioni e migrazioni
    npc/                le persone del mondo dietro la facciata Npc/NpcHost (da fuori solo npc/index.ts e npc/model.ts, ADR-0166)
    ai/                 adattatori Gemini, OpenRouter, Jev, modelli locali, cache esplicita, prezzi, consumi, coda abbonamenti
    agents/             gli agenti del Concilio (Narratore, Cartografo, Scultore, Artista, Fisico, Ingegnere, Arbitro, Referente, Musicista, Scenografo, Attore)
  mj/                   MarkovJunior del gioco: motore 3D, parser/export/porting, infer/wfc/convchain, mesh, rig/hold/worn, navi, suono e sintesi, foto a cartone, analisi, traccia e debugger (ADR-0036, 0038, 0308)
  render/               renderer three.js: camera 3/4, terreno e forme in worker, pianeti, entità, impugnato/vestito, corona e interni, cartone, bloom, overlay
  audio/                suono nel gioco: direttore, rendering in worker, preparazione partitura ed effetti (ADR-0126)
  ui/                   HUD, tocco, profilo, inventario, azioni, chat, lobby, pannelli del master, grafo, consumo e collegamento OpenRouter
  session/              multigiocatore: processo del mondo e canale, protocollo, elenchi di uscita, server e client di sessione, client sottile, account (ADR-0058, 0059)
universe/               il seme immutabile (universe.json: nome, seme, raggio, lato 18, modelli, budget, game, heritage)
  world/                stato, bibbia, imprese, stile, canone, lessico, direttive master, regole, società, trame, atlante, grafo, viandanti, carte, magazzini (ADR-0159)
  prompts/              theme.md, agents/<agente>.md e le sezioni dello Scultore in agents/sculptor/<specialità>.md (ADR-0239)
  models/               index.json + <id>.xml: i programmi MarkovJunior di ogni cosa, uno per tipo (ADR-0041)
  modules/<id>/         manifest.json (+ logic.lua): sistemi, terreni, ambienti, oggetti, mobili, individui, effetti, magia e mestieri
tools/
  pipeline/             pipeline agentica, orchestratore e interfaccia web locale (ADR-0072, 0079)
  sicurezza/            kit delle prove dell'autore su server temporaneo (ADR-0098)
  lingua/               estrazione e controllo dei commenti in inglese del seme
  glossario/            generazione del censimento dei sinonimi da docs/glossario.md (ADR-0117)
  documenti/            livelli della documentazione, controlli della panoramica e mappa (ADR-0266)
  mancanze/             rapporto di world/shortfalls.json degli universi sul disco (ADR-0130)
  generazione/          generazione differita e rigenerazione dei modelli (npm run genera, ADR-0143, 0216)
  bricks/               i costruttori dei set strutturali del seme, delle loro masse e tipologie, scritti in universe/modules/bricks.* (ADR-0295, 0297)
  inviti/               CLI del padrone e delle identità senza Firebase (npm run inviti, ADR-0194)
  produzione/           build del server, immagine Docker e prova dei laboratori; nella radice Dockerfile, docker-compose.yml, .env.example (ADR-0203)
  abbonamenti/          servizio della coda degli abbonamenti con CLI isolata (ADR-0077, 0106)
  vesti/                estrazione loghi/scritte e misure delle vesti del sito su Chrome headless (ADR-0151)
lab/                    laboratorio di MarkovJunior: pagine giocatori (/lab/3d/, /lab/editor/, /lab/suono/ con carte fatte a mano), banchi, modelli di riferimento e script di prova; non importarlo da src/ (ADR-0038)
site/                   sito web senza framework: landing col palco 3D, carte, sessioni e campagna, profilo, crediti, notizie (site/notizie/), video/beta e vesti (site/skins/); condivide src/theme.css (ADR-0095)
tests/  docs/           suite Vitest (incluse tests/sicurezza/) e documentazione a livelli (panoramica, dettagli, glossario, studi, guide, ADR, pipeline)
```

## Il Concilio (ADR-0008, 0011-0014, 0016, 0042)

| Agente | Fa |
|---|---|
| Narratore | bibbia; concetti dei moduli; individui dietro ogni NPC (mestiere, famiglia, routine, repertorio) e la riserva a nuclei (ADR-0348, 0350); chat nel personaggio; pacchetti di oggetti, ricette, bottino; oggetti citati col loro uso (ADR-0251); "Esamina"; combinazioni; giudica azioni e fabbricazioni libere; dà nome agli incantesimi nuovi; scrive i programmi dei mestieri e le imprese (ADR-0339); racconta le vite e fa riflettere (ADR-0343) |
| Cartografo | terreni e ambienti (programmi di riscrittura) alla Genesi, con gli strati del mondo, la copertura, le linee e le rive; i luoghi non li pianifica più, li compone il kernel (ADR-0352); per l'arricchimento regioni, pesi, nomi, quartieri, strutture per ruolo (ADR-0350); a mondo acceso, su richiesta del Referente, la copertura di un terreno; in un mondo di complessi sceglie il quartiere della regione e ciò che chiede di crescere, dentro le strutture nuove dell'ora (ADR-0302) |
| Artista | guida di stile (palette, accenti rari, edifici, forme, luce); guarda le foto dei modelli da quattro lati e li giudica (voto, problemi, consigli; lo stile prima della qualità, ADR-0367); la tavolozza di una tipologia che una regione chiede, dalla sua guida (ADR-0302) |
| Scultore | scrive i programmi MarkovJunior dei modelli (ADR-0042) e le `<action>` che «Altro…» chiede (ADR-0044); un agente con otto specialità che il kernel decide dalla classe, dalla taglia e dalla richiesta (ADR-0239: Paesaggista, Mobiliere, Sarto, Figurinista, Capomastro, Architetto, Carrozziere e le azioni), col prompt a nucleo comune e sezioni e un modello per classe (le strutture ai più forti); i modelli che mancano li trova il `ModelDirector`; prende parti del mondo; ha per esempio modelli scelti senza chiamate e programmi di mxgmn; ogni classe ha i suoi controlli (le case dei lotti piccoli, le navi, la copertura, i bracci, la varianza fra i semi); alla Genesi l'Architetto scrive la massa dei quartieri e il suo sottosuolo, entro le premesse dell'autore (ADR-0301, 0317); a mondo acceso, per il quartiere di una regione, tipologie, masse e varianti dei vani, e i props dai modelli della libreria o scolpiti (ADR-0302) |
| Fisico | fisica di moduli, terreni e oggetti (pesi, pile, effetti) e dei veicoli della Fucina, entro i tetti del kernel; alla Genesi come un corpo attraversa ogni terreno; a mondo acceso, su richiesta del Referente, rimodella un terreno e la gravità (mai ciò che dividerebbe un luogo, regola 10), dichiara, regola o rimuove gli automi cellulari entro il carico fisso, dà la deriva a ciò che il vento rotola |
| Ingegnere | logic.lua (`on_act`, `on_use`, `on_action`…); meccaniche con pannelli (`mechanic.design`); ripara il codice che fallisce |
| Arbitro | coerenza tra narrativa, aspetto, fisica e codice; rimanda all'agente responsabile; tiene le sessioni del Concilio |
| Referente | nella corona accoglie il viandante trasceso e porta le sue richieste alla squadra giusta (Fucina, Cartografo, Scultore, regole, pacchetti, imprese; in multigiocatore dà al master le rune che chiede); scrive per il master le sue direttive e porta al Narratore gli individui che dichiara |
| Musicista | nella casa dell'Artista (ADR-0127): scrive i programmi sonori di ciò che il mondo chiede (un ambiente che non ha un brano) e di ciò che il viandante chiede al Referente; il validatore applica le soglie dell'analisi e l'invalido torna a lui col motivo |
| Scenografo | nella casa dell'Artista (ADR-0214): arreda gli edifici che crescono a regole: per tipo (dall'edificio misurato, mai dal programma) o per ruolo (ADR-0347, 0350) sceglie quali mobili in quale stanza e quanti; li posa il kernel a ogni seme; non da sé coi modelli locali |
| Attore | solo se il master lo accende (`ai.actor`, ADR-0116): interpreta gli individui (`npc.reply`, `npc.dialogue`, i bivi `npc.decide`) dalle **schede** che il Narratore scrive una volta per individuo; non inventa fatti del mondo; nello studio ha il suo gerboa, il posto al tavolo accanto al Narratore e la console, e a opzione spenta resta a riposo |

Le righe per intero, con le funzioni, i file e i casi, e Registro, Luogo, Fucina e Genesi → [`docs/architettura/concilio.md`](docs/architettura/concilio.md).

## Indice architettura del gioco e sottosistemi

> I rimandi `→ <nome>.md` sono file in `docs/architettura/` (indice con i file sorgente: [`docs/architettura-dettagli.md`](docs/architettura-dettagli.md)): prima di toccare un'area leggi il suo.

- **Spazi, tappeto, rune, magia, borse**: cerchio di raggio 42 col tappeto, rune come token Lua eseguiti, canone, frase, `T` e mana → `spazi-rune-magia.md`
- **Lessico**: le parole e le usanze del mondo (`world/lexicon.md`, e `world/lexicon.json` nei mondi non terrestri, ADR-0360), mai spiegate come un glossario → `lessico.md`
- **Regole, effetti, stati, morte, menu, salto, arrampicata, contenuti**: giudizi come regole, effetti chiusi, `states`, azioni su caselle e mobili (`placing.ts`, `moving.ts`), arrampicata (ADR-0252), usi degli oggetti (`itemuse.ts`, ADR-0251) → `regole-effetti.md`
- **La scala a pioli**: un modulo col campo `ladder` (`{ reach }` entro `CLIMB`; `object.ladder` del seme) che il kernel appoggia alla parete più vicina (`ladderSeat`) o non mette: un mezzo del luogo per chiunque, «Sali la scala» (ADR-0305), il tombino (ADR-0314) → `regole-effetti.md`
- **Società, vita degli NPC, personaggi**: individui, legami, routine, trame, missioni, mestieri (`sys.work`) e imprese (`ventures.ts`, ADR-0339), bivi (ADR-0341), vite lunghe (ADR-0343), la riserva (ADR-0348), stadi, fuori vista, dietro `src/kernel/npc/` (`Npc`/`NpcHost`, ADR-0166) → `societa.md`
- **Corona e interni dello studio**: campus, edifici, vetrine, plastico, Nucleo, Biblioteca, Direzione, Galleria, Sala del Concilio → `corona.md`
- **Meccaniche, casi dei sistemi, catena, banco di prova** (Sala sistemi) → `sala-sistemi.md`
- **Geografia**: biomi, ambienti, timbri a 16 (ADR-0211), atlante, strade larghe (`streets.ts`, ADR-0271), climi della bozza (ADR-0261), regioni del master (`master: true`, `filler`/`held`, ADR-0201) → `geografia.md`
- **La partita, i viandanti, le rune per ruolo**: scelte alla Genesi e fisse, `as(id, fn)` sincrono, il master → `partita-viandanti.md`
- **Semi condivisi**: la simulazione non estrae mai dall'orologio → `semi.md`
- **Chi paga, carte, crediti**: `chi` su ogni chiamata, `commitContent`, costo carte (`usd`/`server`, ADR-0195), commissione dal server, spese comuni, chiavi OpenRouter (`payWithKeys`), `game.expenses = master`, carte fatte a mano e laboratori → `carte-crediti.md`
- **Regolazioni del consumo**: manopole fisse a partita in corso (ADR-0133), livello dello Scultore (`ai.sculptorTier`), ritmo del mondo (`pace`, ADR-0196), `lives`, `interiors`, strutture e contenuti nuovi l'ora (ADR-0247, 0350), stima lobby e consumo dichiarato (ADR-0248) → `lobby.md`, `costi.md`
- **Multigiocatore**: kernel sul server, client sottile, file per giocatore, ramo del master, god mode, salto e arrampicata (ADR-0252), doni, PvP, profilo, morte, mobili spostati, impugnato e indossato, vento grossolano, fermi restituiti e forme a parte (ADR-0338, 0340) → `multigiocatore.md`
- **Account, anonimi e verificatore a inviti** (`QUINE_ACCOUNT=inviti`, `npm run inviti`, ADR-0194) → `account.md`
- **Universo privato**: ospiti e inviti fuori dall'universo (`universes/.campaign/`), rotta `guests`, `redeem`, `admit` (ADR-0194) → `multigiocatore.md`
- **La campagna nel sito**: pagina della sessione per ospiti, ritmo, atlante, regioni e direttive senza entrare (ADR-0202) → `sito.md`
- **Stripe Checkout, lobby e coda CLI degli abbonamenti**: ricariche → `stripe.md`; regolazioni → `lobby.md`; coda CLI (anche con crediti API `--api`, ADR-0262), generazione differita, rigenerazione (`npm run genera -- --rigenera modelli|terreno`, ADR-0296) → `abbonamenti.md`
- **Clone, eredità delle carte e carte portate**: radice del contratto, `cardChoice`, `kin`/`bring` (ADR-0170), parti incluse (ADR-0243), carte guaste isolate col generico e rimosse dal master (ADR-0172) → `clone-eredita.md`
- **MarkovJunior, modelli, cache delle forme**: programmi per tipo (`Forms.seedFor`, `instanceSeed`), simboli `#N`, semantica di mxgmn (`mj` dal contratto 0.11, `portProgram`, `StallWatch`, export), `infer`/`wfc`/`convchain`, `<pieces>`, `<worn>`, `meshMerged` (ADR-0287) → `markovjunior-modelli.md`
- **Lo Scultore a specialità**: otto mestieri (`SculptorSpecialty`, ADR-0239), nucleo e sezioni, cache per parti, estrazione di parti del mondo (`model.part`, ADR-0243), esempi mxgmn (ADR-0281), guide provate dai test → `markovjunior-modelli.md`
- **Mondo in 3D, bozze di prova, mappa, voxel luminosi**: `terrainworker.ts` (ADR-0242), grana (`grain.ts`), copertura (`cover.ts`), rientro, modelli allineati (`align.ts`), oggetti impugnati/portati/indossati (`held.ts`, `dressed.ts`), tocco e pannelli → `mondo3d.md`
- **Il suono**: programmi `<sound>` in `models/sound-*.xml`, partitura → campioni con funzione pura, rendering nel worker client senza messaggi, analisi, Musicista nella casa dell'Artista (ADR-0123, 0125-0127) → `suono.md`
- **L'assistente dell'editor**: `POST /api/assistant` solo con `laboratori`, il corpo rifatto da campi nominati, il prompt dello Scultore dal seme sul server, la chiave di OpenRouter di chi chiede (da soli sul PC anche quelle dell'autore), `zdr` (ADR-0322) → `assistente.md`
- **Lotti e strutture, scale, piani**: strutture a regole (ADR-0183), blocchi di luoghi (ADR-0206, 0208), voxel a 16 (ADR-0209), interni dei complessi (ADR-0362), cantine (ADR-0368), case comuni abitabili (ADR-0369), `fitted.ts`, `soil="E"`, fantasma e generici (ADR-0366, 0371, 0372) → `lotti.md`
- **Strutture modulari e complesso**: set `data`, masse, tipologie, ornamenti, quartieri, facce, collaudo, varianti, props, interni, torrino, sottosuolo, stazione, `setting` (ADR-0295, 0297, 0299, 0301-0302, 0304, 0306-0307, 0309-0310, 0313-0315, 0318-0319, 0326-0327, 0379) → `strutture-modulari.md`
- **Le taglie**: scala D&D e metro (1 casella ≈ 1 m, Media 4×4×4, ADR-0377), rare per zona/reame, `claimSizes` (ADR-0289), `HABITABLE` (ADR-0374, 0378, 0382), annessi (ADR-0380) → `taglie.md`
- **Sotterranei e strati**: cantine (`under="N"`, `part-cellar`, taglio in `underground.ts`) sotto tutta la casa e arredate (ADR-0368), strati come regole (ADR-0249, 0253), il sottosuolo dei complessi (ADR-0314), le reti e il passante (ADR-0316, 0319), le premesse (ADR-0317) → `sotterranei.md`
- **Fisica e natura del mondo**: tetti (`nature.ts`), gravità (ADR-0226), nuoto (ADR-0225), arcipelago e porti (ADR-0229, 0230), vuoto/stelle/giorno (ADR-0233), aria/ossigeno (ADR-0238), Fisico a mondo acceso (`reshapePhysics`), spazio e primitive nel Concilio (ADR-0332) → `fisica.md`
- **Il veicolo**: manifest `vehicle` (`water`/`land`/`void`), ponte e timone a rotta (ADR-0357), in molti (ADR-0232), navi `vessel` (ADR-0228), del Concilio e dell'ambientazione (ADR-0244, 0364), la sella (ADR-0300), capsule (`dockCapsules`), scafo e relitto (`wreck.ts`, ADR-0333) → `veicoli.md`
- **Portato da**: un'entità ancora il suo moto a un'altra (`carrier`, `carryTick`, `carrier.ts`), catene senza cerchi, lo sgancio sempre di chi è portato, l'effetto `carry` e `world.carry`; in molti il server porta e lo specchio mostra (ADR-0298) → `portato.md`
- **I pianeti e il viaggio**: fasce lontane nei mondi del vuoto (`nature.planets`, ADR-0236), spazioporto con capsula, viaggio (`travelTo`, 16 s), globo a livelli di dettaglio col rilievo fatto nelle pause (`PlanetLod`, ADR-0361), origine mobile del renderer → `pianeti.md`
- **Rilievo**: `Hills` collinare, rilievo vero `nature.relief: 'true'` (`generate_relief`, terrazze, cascate, fondale, un pelo per massa d'acqua ferma `Relief.still`, ADR-0256, 0258, 0259, 0358), immersione (`dive.ts`, ADR-0323) e taglio verso la camera (ADR-0257) → `rilievo.md`
- **La rete e le enclavi**: regola 10 (`STEP`, `JUMP`, `CLIMB`), rampe (`Chunk.ramps`), asprezza, scavo del layout (`cutLevels`, ADR-0284), cascate, guadi e passerelle (ADR-0379) → `rete.md`
- **Idrografia**: foglio dal mare (`hydro.ts`, ADR-0370); premesse e nomi alla Genesi (ADR-0373); corso, argini, segno `hydro` (`course.ts`, ADR-0376); oltre il visto (ADR-0381); corrente e barche (ADR-0383) → `idrografia.md`
- **Acqua che scorre e mare a schermo**: automa (`water.ts`, `kernel.dig`) o il primo `flow` del mondo dai piani, con sorgenti del disegno e correnti (`currents.ts`, ADR-0328); onde, schiuma, rollio, scia e campo d'onde sulla GPU solo disegno (`sea.ts`, `ripples.ts`, ADR-0329) → `acqua.md`
- **Gli automi cellulari e il vento**: `flow`, `wind`, `diffuse`, `table`, `rules` entro carico fisso (ADR-0254), vento del mondo (`wind.ts`, ADR-0255), vela, `update.wind`, fumo; ciò che il vento porta, le particelle e la deriva delle cose (`windborne.ts`, ADR-0294) → `automi.md`
- **Grafica a cartone**: il predefinito del mondo, fasce toon, contorni a inchiostro e foto dei modelli (`?classica` per confronto, ADR-0093) → `cartone.md`
- **Grafo del mondo**: nodi e archi dai file, `focus` come contesto del Narratore → `grafo.md`
- **Ambientazioni**: sette testi della Genesi con la loro natura, seme senza epoca per universi diversi, modelli locali all'estero inerti (ADR-0134, 0221, 0222) → `concilio.md`
- **Il Concilio al lavoro**: registro, luoghi del kernel, una via sola (ADR-0344, 0352, 0353), raggio per ciò che costa (ADR-0245), riuso e tetto (ADR-0247), arricchimento (ADR-0350), promesse a terra (ADR-0351, 0355), Fucina, Genesi, mancanze (ADR-0130), senza il Concilio (ADR-0349) → `concilio.md`
- **Le direttive del master**: `world/campaign.md` a sezioni per squadra, caricate in cache, quarta parete solo locale, mai ai client (ADR-0191) → `concilio.md`
- **Il sito, il tema e le vesti**: landing launcher, `--skin-*`, scala aurea, veste sobria, a fumetto e futuristica (luci MarkovJunior e labirinto) → `sito.md`
- **Confine e limiti di Lua**: sandbox wasmoon dietro `Crossing`, tetti di istruzioni, memoria e chiamate annidate → `lua-sandbox.md`
- **Gemini, OpenRouter, Anthropic, Attore, coefficienti e Jev**: modelli, via diretta ad Anthropic (`AnthropicGate`, ADR-0291), cache esplicita dell'Attore (ADR-0186), decisioni chiuse (`decisions.ts`, ADR-0157), OpenRouter (ADR-0193) → `gemini.md`
- **Il self-hosting** (ADR-0203): l'immagine Docker con l'etichetta del kernel, compose col tunnel di Cloudflare facoltativo e il backup, `.env.example`, la guida per chi ospita in [`docs/self-hosting.md`](docs/self-hosting.md) → `self-hosting.md`
- **Convalida nel browser**: build, preview, spostarsi fermando il tappeto, `interact()` → `convalida-browser.md`
- **Costi e prestazioni** → `costi.md`; **stato del progetto e prossimi passi** → `stato.md`; da fare: [`docs/plans/backlog.md`](docs/plans/backlog.md)
- **La lingua interna** (ADR-0153): inglese per ciò che il codice legge, latino per i token delle rune magiche, la lingua dell'universo per il mondo; la tabella, i contratti `0.2`-`0.5` e il piano dei task in [`docs/lingua-interna.md`](docs/lingua-interna.md)
- **Fasi e step** (ADR-0128): le quattro fasi dello sviluppo e gli step, obiettivi condivisi tra task, in [`docs/fasi.md`](docs/fasi.md)

### Manifest (`src/kernel/types.ts`)
`id`, `name`, `kind` (`system | entity | item | player | generator | data`), `logic`, `order`,
`appearance` (`glyph`, `color`, `look`, `model`, `class`, `size`), `physics`
(`solid`, `radius`, `pushable`, `mass`, `friction`, `speed`, `drift` 0-1, la deriva al vento, ADR-0294), `components`, `singleton`, `persist`,
`interaction` (`talk | read | lua`), `actions` (`id`, `label`, `requires`, `effects`), `container` (`size`, `loot`),
`ui` (pannello: `title`, `elements`), `spawn`, `persona`, `unique`, `takeable` (si prende e si sposta, ADR-0168), `vehicle` (`medium` `water|land`, `speed`, `accel`, `turn`, `draught` `shallow|deep`, ADR-0227; `sail` 0-1 sull'acqua, la parte della spinta che dà il vento del mondo, ADR-0255; `toughness` 0,25-4 e `sink` 2-30 s, lo scafo e l'affondare, ADR-0333), `ladder` (`true` o `{ reach }`, ADR-0305), `inventory` (id di oggetti), `item`, `context`, `lore`, `tags`, `role` e `weight` (il ruolo su un asse chiuso e il peso fra le cose del ruolo, anche nell'indice dei modelli, ADR-0345), `drops`,
`origin`; generatori: `tiles` (`id` interno dal contratto 0.2, `name` nella lingua del mondo, `color`, `solid`, `layer`, `indoor`, `speed`, `model`, `actions`, `ripens`; dal contratto 0.10 `cross` `walk|swim|none`, e dove si nuota `depth` `shallow|deep|reef` (la secca, ADR-0230) e `fatigue`; `air`, ADR-0224; `grain` `{ color, density }`, le macchie di un voxel del suolo, solo aspetto, ADR-0267; `cover` `[{ model, density, name?, look? }]`, la copertura: al più tre programmi della classe `cover`, 0-4 a casella, solo aspetto, ADR-0269; `name` e `look` di un tipo ancora da scolpire, ADR-0275; `inset` −0,2..0,2, il rientro della cima, solo aspetto, mai sul suolo di base `g`, ADR-0271; `align` `line|none`, i bracci verso i vicini dello stesso codice (classe `arm`), solo aspetto, mai su `g` né su `p`, ADR-0280; `cut` 1-2, i livelli che scende dove il layout lo scrive, un dislivello vero entro il gradino, solo il suolo che si cammina, mai `g`, nei piani col segno `cuts`, ADR-0284; `windborne`, ciò che il vento ne stacca, particelle o cose con la deriva, ADR-0294 → `automi.md`),
`roof`, `commonHouse`, `strata` (i terreni sotto il suolo, `layer: 'stratum'`, ADR-0091), `coverByName` (`false`: niente copertura dal nome per i terreni che non la dicono, l'interruttore del master, ADR-0275); dati: `items` (anche `model`, `look`, `container`, `actions`, `slot`, `bonus`, effetti `mana`, `decoration`, da tenere, ADR-0251), `recipes`, `loot`, `bricks` (il set strutturale: le lettere, i tasselli coi ruoli della massa, le cuciture, i vuoti, i `tags`, i `props` e il `program` in `bricks/<nome>.xml` del modulo, ADR-0295; `storey`, l'altezza dei piani dei suoi complessi, ADR-0297), `under` accanto (il set del sottosuolo, `layer: "under"`, le lettere `UNDER_ROLES`, i programmi in `under/`, ADR-0306; `underPremises`, le reti che i suoi sottosuoli scavano e la quota delle cantine, ADR-0317), `massings` e `typologies` accanto (le masse dei complessi coi programmi in `massings/`, ciò che un edificio sceglie, ADR-0297; `typologies[].massings`, le masse che una tipologia del Concilio veste; `massings[].landmark`, la torre a sé, ADR-0313; `premises.storeyShares`, le quote dei piani, e `typologies[].storeys`, ADR-0365; gli ornamenti `clock`, `gears`, `pipes`, `stacks`, `lantern` e `palette.glass`, solo aspetto, ADR-0318), `quarters` (i quartieri delle regioni: i pesi delle masse, delle tipologie e delle varianti dei vani, `bricks[].variantOf`, ADR-0302), `layouts` (ognuno col suo `program` e, facoltativi, `strata`, il programma degli strati, ADR-0249, `street` `{ width, sidewalk }`, le strade larghe, ADR-0271, `biome`, i biomi della bozza su cui sta, ADR-0345, e `band`, la fascia, ADR-0384), `distributions` e `commons` (i pesi dei ruoli di una regione, `region.distribution`, e le terre comuni a contrade, ADR-0345), `fragments`, `runes`, `spells`, `jobs` (ADR-0140).

### API Lua — l'unica disponibile, il validatore rifiuta il resto
`ecs.each/get/set/spawn/destroy/first`; `world.free/free_real/tile/speed_at/spawn/player/player_pos/wanderers/path/find_tile/act/
nearest/has_tag/break_entity/say/speak/set_tile/open/make_container/store_get/store_set` (il magazzino del modulo, ADR-0138), `world.nature()` (la natura del mondo, una copia, ADR-0224; `climates` dove il mondo ne restringe, ADR-0261), `world.region_at(x, y)` (la regione del luogo e l'isola sotto la casella) e `world.islands(x, y, r)` (le isole vicine col loro nome; ADR-0229, copie), `world.air_at(x, y)` (se vi si respira, ADR-0238), `world.stratum_at(x, y, depth)` (lo strato sotto la casella a `depth` caselle, una copia, ADR-0253), `world.hydro_at(x, y)` (l'idrografia della casella, copia `{kind, level}` o nil, ADR-0376), `world.cover_at(x, y)` (le istanze di copertura della casella, copie `{model, n, x, y}`, ADR-0269), `world.uncover(x, y, module, model?, n?)` (un'istanza di copertura diventa un'entità del modulo nel suo punto col suo aspetto, scritta nel piano, ADR-0269), `world.field(id, x, y)` (campione di un automa cellulare: copia di un vettore o numero, ADR-0254), `world.field_add(id, x, y, amount, amount_y?)` (sorgente o pozzo su eventi entro i tetti per chiamata e per tick, NaN ignorato, V-048, ADR-0254), `world.wind(x, y)` (il vento del mondo lì, una copia `{vx, vy, speed}` nelle unità del mondo, 1 il dominante più forte; nil senza vento, ADR-0255), `world.vehicle(id)` (un veicolo, una copia), `world.vehicle_set(id, {thrust, steer, power, anchored, helm})` (ciò che gli si chiede, entro i limiti, mai dove sta) `world.vehicle_of(id)` (il veicolo su cui sta un'entità; ADR-0227) e `world.vehicle_damage(id, amount)` (un colpo allo scafo, diviso per la robustezza; quanto resta, o nil; a 0 il relitto, ADR-0333), `world.carry(id, by, {lx, ly, lz, yaw, leave})` (`id` portato da `by` nel punto del suo riferimento; il kernel controlla e porta; in molti solo il viandante che agisce), `world.release(id)`, `world.carrier(id)` (una copia) e `world.carrying(id)` (ADR-0298), `world.venture/venture_bring` (il passo dell'impresa e ciò che le si porta, ADR-0147; `impresa/impresa_porta` fino al contratto 0.4); `inventory.add/remove/count/equipped`; `items.find/def/bonus`; `ui.slot`;
`input.held(azione, id?)` (i tasti di ogni viandante, ADR-0139); `bus.emit`; `log`; `hash`; `math string table utf8 pairs pcall…` (`math.random` seminato dal kernel, ADR-0055).
Hook: `update(dt)` (sistemi), `generate_chunk`, `on_spawn(id)`, `on_interact(id, user)`,
`on_act(id, user, action)`, `on_use(user, item)`, `on_action(user, target, item)`, `on_slot(user, slot, item, panel)`, `on_ui(user, azione)`, `on_return(luogo, trascorso)` (un luogo lasciato torna, ADR-0149); `core.items.use(user, item)`;
`core.effects.apply(target, user, effect, x, y)`. Componenti noti (in inglese dal contratto 0.5, ADR-0163; `fino` è `expires`, non `until`, parola riservata di Lua):
`light {radius, lit, color}`, `fire {radius}`, `ephemeral {expires}` (sparisce a tempo), `needs {hunger, thirst, energy, health, mana, oxygen}` (`oxygen` solo dove il mondo conta il respiro, scritto dal kernel, ADR-0238), `shield {expires, off}`, `goal {x, y}` (dove va un NPC),
`activity {kind, still}`, `states` (del viandante, ogni stato `{speed, weight, light, climb, expires}`; `climb` i livelli che lascia arrampicare, ADR-0252), `climb` (l'arrampicata in corso, solo il kernel), `dive {depth, up}` (l'immersione in corso, solo il kernel, ADR-0323), `job`, `work`, `load`, `structure {concept, class, size, stage}`, `vehicle {heading, speed, turn, thrust, steer, power, anchored, helm, bumped}` (solo il kernel lo scrive; Lua lo legge come copia, ADR-0227), `fitted {of, key, model, name, yaw, hx, hy, z, top}` (un mobile di un interno, la cosa accanto ai voxel dell'edificio; solo il kernel lo scrive, ADR-0272), `drift {vx, vy}` (la via di una cosa che il vento porta; solo il kernel lo scrive, ADR-0294), `wreck {of, vessel, water, sink, left}` (un relitto; solo il kernel, ADR-0333), `carrier {by, lx, ly, lz, yaw, leave}` (ciò che porta un'entità e dove su di lui; solo il kernel lo scrive, Lua lo chiede con `world.carry`, ADR-0298).
`bus.emit("death", {hunger, thirst})` da `sys.needs` chiude la sessione.

## Protocollo delle sessioni

Il progetto si porta avanti in **sessioni brevi**, una per task: ogni sessione riparte da zero e lo stato del
lavoro vive nei file, non nella chat.

1. **All'inizio**: leggi questo file. Poi apri [`docs/userchats/to-do.md`](docs/userchats/to-do.md): se nella
   sezione «Modifiche da fare» ci sono richieste dell'autore non ancora pianificate, trasformale in task atomici
   in [`docs/plans/backlog.md`](docs/plans/backlog.md) (contesto, cosa fare, quando è fatto, dipendenze,
   domande per l'autore) e **toglile dal to-do** (il testo originale va in `docs/userchats/to-do-<data>.md` se i
   task lo citano). Questo conta già come lavoro della sessione: committalo.
2. **Il task**: esegui un solo task del backlog, quello indicato nel prompt (o il primo `da fare` con le
   dipendenze fatte). Segnalo `in corso`. Se scopri che è troppo grande, spezzalo nel backlog e fai il primo
   pezzo. Se serve una decisione dell'autore, segnalo `in attesa` con la domanda scritta nel task e chiedila.
3. **Alla fine**: `npm test` e `npm run typecheck` verdi (e la verifica nel browser se tocca il gioco, vedi sotto); ADR e
   questo file aggiornati se la decisione è architetturale; il task segnato `fatto` con il commit e una riga su
   cosa è cambiato rispetto al previsto; commit (mai su `main`). Poi **dai all'autore il prompt per la sessione
   successiva** (quello in testa al backlog, con il numero del prossimo task) e di' in una riga cosa farà.

**La pipeline** (ADR-0072, [`docs/pipeline/README.md`](docs/pipeline/README.md)): la pianificazione (to-do → backlog → stima e
provider nella riga `- Pipeline:` del task) la fa un agente con [`docs/pipeline/pianifica.md`](docs/pipeline/pianifica.md) (`/pipeline` in Claude Code);
l'esecuzione la fa `node tools/pipeline/pipeline.mjs esegui`: task in parallelo su Claude Code e Gemini entro i tetti dell'autore (`limiti`) e gli slot dinamici dalla previsione dei crediti (ADR-0087, mai sotto 1 e sospendi/riattiva), una verifica nel browser, una suite intera di test (al più 6 worker), un typecheck e una build alla volta (`pipeline.mjs turno browser|test|typecheck|build -- <comando>`, ADR-0088), uno per worktree
(`task/<Txx>`), entro il budget di ogni provider, ripresi dopo un limite. **Chi esegue un task lanciato dalla pipeline è in un ambiente
condiviso**: segue le «Regole per chi esegue un task» del README (solo il suo worktree, mai il backlog, niente merge né
domande: le scrive in `docs/pipeline/domande/<Txx>.md`) al posto dei punti 1 e 3 sul to-do e sul prompt successivo.
**Fable** (ADR-0115, ADR-0146): il provider `fable` (tetto 1, dentro i 3 della CLI di Claude) solo per i task più difficili; orchestra solo se l'autore spunta la sua casella, fuori da `orchestra.ordine`, con `/agente`.
**I modelli e lo sforzo** (ADR-0146): `claude` è Opus 5.5 e il predefinito; `sonnet`, `haiku`, `agy-opus`, `agy-sonnet` in prova, a tetto 1, non orchestrano; `- Pipeline:` dice `sforzo low|medium|high|extra|xhigh|max` (`assegna --sforzo`, predefinito `high`), che arriva alla CLI e sta in `consumi.jsonl`; si sceglie da [`docs/pipeline/modelli.md`](docs/pipeline/modelli.md).
**Hydrogen e l'Orchestrator di Antigravity** (ADR-0187): `hydrogen` (Gemini 4 Hydrogen, programmazione ordinaria, test e refactor senza browser) e `orchestrator` (Orchestrator (Argon), task di più passi senza browser, meno settimana di Argon) su `agy`, in prova a tetto 1, orchestrano solo se l'autore li spunta; su `agy` lo sforzo è il suffisso dell'id tra i `livelli` del modello in `config.json` (`-xhigh` solo su Hydrogen, niente sull'Orchestrator), mai `--effort`.
**Gemini 4 Neon** (ADR-0237): `neon` su `agy` (`gemini-4-neon-high`, livelli fino a `-xhigh`), fuori dalla prova per la programmazione e il kernel senza browser (controlli visivi a schermo delegati a Opus; restano fuori la sicurezza come compito principale, gli studi di architettura e MarkovJunior nella pipeline); tetto 2 (`limiti.modello.neon` e `limiti.provider.agy`), sul contatore `Gemini Models` col conto di `gemini` e `hydrogen`, `moltiplicatoreStima` 1,25 sul provider (vince su quello del piano) e `ratioSessioneSettimana` 3,5; orchestra se l'autore lo spunta.
**Il generatore fuori dai posti** (ADR-0177, 0285, 0375): acceso, `esegui` lancia `npm run genera` o `script` ammessi (`edifici-piccoli`, `taglia-minima`) da `config.json → generazione` fuori da `limiti` e slot; `api: true` usa `tettoApi`, `false` le 5 ore; `via` (`coda|diretta`, ADR-0291); `rigenera` (`modelli|terreno|libreria|oggetti`), `argomenti` a elenco (`--giro` nella chiave), `righeStile`, tag di riserva e cancello ADR-0143; `stato` dice esito e speso.
**I piani e il contesto dei task** (ADR-0119, ADR-0356): `abbonamenti` e `piani` scalano le stime e dicono i provider attivi; un task nuovo parte solo se la finestra delle 5 ore lo regge (`windowAdmits`), senza ripiego; `limiti.conto.claude: 1` (letto con `accountOf`) tiene la famiglia Claude (`claude`, `fable`, `sonnet`, `haiku`) a un posto solo in automatico e nelle proposte manuali (priorità 0 lo scavalca come la finestra; orchestratore e generatore restano fuori, ADR-0285; `limiti.provider.claude` resta il tetto CLI); gli agenti leggono `.pipeline-task.md` senza toccare il backlog (stato, esito e ADR li scrive `integra`); `quadro.md` sta sotto 75 righe e 10 000 caratteri (ADR-0312).
**L'orchestratore** (ADR-0078, [`docs/pipeline/orchestra.md`](docs/pipeline/orchestra.md), `/pipeline` in Claude Code e in Antigravity)
è l'agente da cui l'autore lancia sempre la pipeline: pianifica, lancia `esegui`, riporta ogni task, delega a un subagente la verifica nel
browser che il task chiede e non ha fatto (riga `BROWSER:`), integra rinumerando gli ADR che si scontrano, e tiene
[`docs/pipeline/orchestrazione.md`](docs/pipeline/orchestrazione.md) (passaggio di consegne e diario). Il suo provider
(`orchestratore <provider>`, a mano quando i crediti finiscono) sotto `sogliaUnSolo` non riceve task.
**La modalità manuale** (ADR-0324): su richiesta dell'autore (`modalita manuale|automatica [--dopo Txx|--alle <ora>]`) `esegui` non lancia
task nuovi e a ogni posto libero manda all'orchestratore una domanda sola, coi pronti e il rischio della finestra e della settimana;
lui risponde con `lancia Txx [--rischio]` (il rischio scavalca solo finestra e settimana, mai tetti, dipendenze e approvazione) o `aspetta`.
**L'ambiente dell'orchestratore** (ADR-0079): la pipeline si lancia con `node tools/pipeline/pipeline.mjs orchestra [--agente claude|argon|gemini] [--porta 4242]`
(`tools/pipeline/orchestra.mjs`): un processo con `esegui` sempre acceso, l'interfaccia web locale (`tools/pipeline/web.mjs`; anche da sola con `node tools/pipeline/pipeline.mjs web`) e la conversazione con l'orchestratore a turni (`claude -p --resume`,
`agy -p --conversation`), la chat nel terminale e sul web (stessa coda `.pipeline/orchestra/coda.json`), eventi e chat su disco (`.pipeline/orchestra/`), epoche che ripartono dal **quadro**
(`docs/pipeline/quadro.md`) al 35 % della finestra o quando i crediti finiscono (provider successivo di `orchestra.ordine`), con `avvio.md` compatto (senza indice intero, chat troncata e deduplicata) e interpellando l'orchestratore solo per messaggi dell'autore o decisioni (esiti, limiti, conflitti; ADR-0089). L'orchestratore
decide e delega (`interrompi`, `approva`, `assegna`, `dossier`, `indice`, `prossimo`, `ferma --ora|--dopo` quando l'autore chiede di spegnere, ADR-0090: Ctrl+C è `ferma --ora`, i task interrotti riprendono al riavvio e `avvio.md` dice cosa era in corso e cosa è finito; `integra` su un conflitto annulla e la risoluzione
diventa un task); i task sopravvivono al processo (log diretti, `--session-id`, ripresi al riavvio).
**La rete che cade** (ADR-0331): un'uscita senza `ESITO` per rete, SSL, HTML del modem o 5xx/overloaded non segna `fallito` né «in errore» l'universo; task (con la conversazione), turni dell'orchestratore (eventi e coda su disco) e generatore riprovano dopo una sonda HTTPS leggera fino a ogni 30 min senza limite, con una riga nel diario alla caduta e una al ritorno (`tools/pipeline/rete.mjs`, `.pipeline/rete.json`).

**Le vulnerabilità** (ADR-0098, [`docs/sicurezza/README.md`](docs/sicurezza/README.md)): rilevamento → scheda → specifica → task → test → chiusura. Il registro `docs/sicurezza/registro.md` ha una voce `V-NNN` per ognuna;
la suite `tests/sicurezza/` afferma le proprietà, con `it.fails` per le voci aperte (chi chiude una falla toglie `.fails`). Chi esegue un task che tocca `server/`, `src/session/`, la sandbox, il validatore, i crediti o i pagamenti scrive nell'esito
«sicurezza: nessuna superficie nuova» o le voci che ha aggiunto. Non è una vulnerabilità ciò che resta dentro il gioco: a parte i crediti, tutto si può modificare.

### Convalida nel browser

La procedura, con gli snippet per spostarsi nelle stanze, è in [`docs/architettura/convalida-browser.md`](docs/architettura/convalida-browser.md).

## Convenzioni

- **L'inglese è la lingua interna** (ADR-0153, step 42): identificatori, commenti TypeScript, valori che il codice confronta, campi su disco e sul filo,
  percorsi dell'universo, nomi visibili a Lua, commenti di Lua e XML e prompt in **inglese**; i token delle rune magiche in **latino**; documentazione, UI e
  testi del mondo (la lingua del suo universo, oggi l'italiano) in **italiano**; le espressioni regolari sui testi generati restano italiane finché il mondo non sceglie la sua lingua. La tabella
  è `src/kernel/internalNames.ts` (`INTERNAL_NAMES`), raccontata in [`docs/lingua-interna.md`](docs/lingua-interna.md) con il passaggio, una migrazione per contratto (§ 3); un nome nuovo su disco, sul filo o in Lua nasce inglese.
- **Un nome per ogni concetto** (ADR-0117): [`docs/glossario.md`](docs/glossario.md) dice per ogni concetto il nome italiano, quello inglese del codice, i sinonimi da non usare e ciò che è fermo. Un identificatore italiano non è un'eccezione: si rinomina (le righe R del glossario; le eccezioni dette da ADR-0117 sono tolte). Un concetto nuovo ha una voce lì nello stesso commit. Ciò che è su disco, sul filo o visibile a Lua (campi JSON, messaggi del protocollo, API Lua, effetti) non si rinomina senza una migrazione; gli ADR non si riscrivono.
- File in LF (`.gitattributes`). Su Windows niente `Get-Content`/`Set-Content` di PowerShell 5.1 sui sorgenti.
- Nuova API per Lua: `Host` + `prelude.lua` + `LUA_API` nel validatore + prompt dell'Ingegnere + questo file.
- Nuovo compito per un agente: schema Gemini + risposta in `MockAiModels` + voce nel registro.
- Nuovo modello, nel gioco o nella pipeline: i passi in [`docs/guide/nuovo-modello.md`](docs/guide/nuovo-modello.md).
- Nuova decisione chiusa (ADR-0157): una riga di `CENSUS` con `via: 'decide'` e la sua manopola, `Council.decide` con la regola di oggi in `rule` (il pavimento e la risposta dei modelli locali), uno stato scritto dal kernel con soli dati del mondo.
- **La versione del kernel** (ADR-0136): `X.Y.Z` = era, contratto, incremento; l'era sale con la fase di pubblicazione (1 la closed beta, 2 la open beta, 3 il rilascio, eccezioni dell'autore, ADR-0330), in `src/kernel/version.ts` (`KERNEL_VERSION`) e in `package.json`, uguali. Chi cambia `src/kernel/` sale di `Z` se gli universi della stessa `X.Y` restano buoni, di `Y` (e `Z` a 0) se cambia il contratto (formati, senso di una primitiva, regole del terreno, caso): un contratto nuovo vuole un universo nuovo. `universe.json → kernel` lo scrive il kernel, con `kernels`, l'intervallo dei contratti su cui l'universo gira (ADR-0152); un universo fuori intervallo resta in piedi con il guasto `universe:kernel` e **si legge soltanto** (ADR-0156): niente arriva al suo repository e il Concilio usa i modelli locali, ma un universo che le migrazioni portano nell'intervallo non lo è. Le migrazioni da un `X.Y` al successivo stanno solo in `src/kernel/migrations.ts`: pure, deterministiche, i piani dei luoghi idempotenti; un caricamento migra e poi prende il seme (`prepareUniverse`); ogni lettura accetta anche i campi di prima. L'elenco delle migrazioni e il resto → `stack.md`.
- Prima di consegnare: `npm test` e `npm run typecheck` verdi.
- Un sottosistema nuovo o cambiato si descrive in `docs/architettura/<nome>.md` (con la sua riga nell'indice `docs/architettura-dettagli.md`, ADR-0311); qui una riga nell'indice (≤ 300 caratteri, ADR-0120, ADR-0266). I livelli (ADR-0266, ADR-0312): un sottosistema nuovo ha anche il suo link nella panoramica, una regola inviolabile nuova o cambiata la sua riga, un documento nuovo in cima a `docs/` il suo livello in `DOC_LEVELS`; la panoramica non dice versioni né task, il nucleo non dice task (cita solo gli ADR), i link dei livelli 1, 2 e 3 sono controllati, il quadro sta entro 10 000 caratteri e 75 righe (`tests/documenti.test.ts`; la mappa: `npx vite-node tools/documenti/mappa.ts`). Il nucleo sta entro 60 KB, a cricchetto (ADR-0303): il tetto lo abbassano solo i task della catena di ADR-0266 e nessuno lo alza, e chi ha bisogno di spazio sposta il «come» nei dettagli; una regola inviolabile sta in 600 caratteri.
