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
8e. **Un giocatore solo non consuma il mondo** (ADR-0107): ritmo per viandante all'arrivo di ogni messaggio (`LIMITS` in `src/session/server.ts`), ciò che può chiamare i modelli (`heavy`) ne ha uno più stretto e una coda per pagante, il testo verso il Concilio è tagliato (`words`), prendere e posare un mobile ne ha uno suo (`moveRate`, ADR-0168), girare una porta (`doorRate`, ADR-0393) e usare un pannello (`panelRate`, `lineRate`, ADR-0430) pure. Un messaggio nuovo che chiama i modelli passa da lì.
8f. **Ciò che esce e ciò che il Concilio scrive sono elenchi** (ADR-0109): a un client solo i campi nominati in `src/session/files.ts` (`playerFiles`, `publicFiles`; `game.expenses` è in `GAME_FIELDS`), un campo nuovo resta a casa finché non lo si nomina; `universes/` non si serve mai (`server/hidden.ts`); un commit del Concilio cambia solo `councilMayWrite` (`paths.ts`), e ciò che il kernel scrive con la risposta di un compito sta nei `writes` di quel compito (ADR-0417); `universe.json → ai` si muove solo dal kernel su comando del master, prima di entrare (`setAi`, la lobby, ADR-0133).
8g. **Ogni mondo di molti è un processo senza segreti** (ADR-0110): parte con il solo programma leggibile, il token del suo universo e un limite di memoria, e muore se tace; modelli, TypeSafe e verifica dei token per il canale. Mai una cartella sopra il programma: aprirebbe il `.env`. È sano solo da pronto e si ferma dopo i git del suo universo; le forme le fa un processo accanto, spoglio come lui, che scrive solo in `.forms/<universo>/` (ADR-0340); né thread né figli. Lo stesso programma prova le carte fatte a mano: mai nel processo dell'HTTP di produzione (→ `multigiocatore.md`).
8h. **In pubblico solo il server di produzione** (ADR-0112): senza Vite, serve `dist/` e le rotte del suo elenco, senza `/api/gemini`, `/api/typesafe` né `/api/coda`; non parte senza verificatore (uno solo), segreto del webhook (o pagamenti spenti, detto), origini e, con una chiave, il suo tetto; rotte e intestazioni nuove vanno nel suo elenco; prima della porta d'ingresso solo `/healthz`, che dice solo `ok`. `npm run dev` non si espone. L'immagine per chi ospita: niente `.env`, segreti né universi, il server come `node`, la porta solo su `127.0.0.1` se non è detto (→ `self-hosting.md`).
8i. **Chi paga si dice, non si ricava** (ADR-0113): fuori da un `as`, in una partita di molti, chi paga è `comune`; chi chiama i modelli per un viandante dopo un `await` passa `chi`; con gli account, le comuni senza un collegato con crediti vanno ai modelli locali. Chi viene addebitato lo risolve solo il kernel, in un punto: dove paga il master (scelta della lobby) tutto va a lui, titolare delle carte, e `chi` non cambia; un anonimo resta ai modelli locali finché l'universo non è privato. Ciò che arriva dal filo non getta eccezioni e si legge guardando il tipo (→ `carte-crediti.md`).
8j. **Un socket costa solo se dice chi è, un mondo solo finché c'è qualcuno** (ADR-0114): il mondo parte dopo un `join` con un token verificato, in un universo privato solo per il master e gli ospiti (a chiunque altro l'universo non esiste, né negli elenchi né per nome), e, vuoto per 5 minuti, si salva e si ferma; universi a quota per account, rotte e socket a ritmo per indirizzo: quello del socket o, con `QUINE_PROXY_FIDATI`, ciò che i proxy dichiarati hanno visto, mai ciò che scrive il client. Una rotta nuova che legge o scrive un universo intero sta sotto `HEAVY` (→ `multigiocatore.md`).
9. **La chiave API non arriva mai al browser**: ogni chiave solo nel suo varco: modelli a elenco, corpo limitato o rifatto, un tetto al giorno; le rotte dei modelli da questa macchina, stessa origine (in pubblico solo l'assistente, sulla chiave di chi chiede); i mondi per il canale, senza chiave. A Jev solo dati del mondo; il testo del viandante solo via OpenRouter a ritenzione zero, mai a TypeSafe. Le chiavi dei giocatori nella memoria del server, mai su disco, in un log o in risposta (tranne da soli sul PC); si paga con la propria o con quella del server, mai con un'altra (→ `gemini.md`).
10. **Ciò che sembra invalicabile lo è, ciò che sembra percorribile lo è** (ADR-0250): il terreno blocca a caselle, i modelli a voxel; un dislivello fino al gradino si cammina, oltre mai; si salta fino a una casella, si arrampica fino a tre col mezzo; l'acqua si nuota, non su per una cascata oltre il salto (le persone passano su guadi e passerelle), la lava no, il vuoto solo in capsula; ogni luogo è connesso a piedi o a nuoto salvo le enclavi, e ogni stanza a terra alla porta; ciò che sembra un veicolo si guida; chi porta un corpo lo porta solo dove quel corpo sta (→ `rete.md`, `veicoli.md`).
11. **Solo testo, niente immagini generate** (ADR-0037): contenuti come dati e ogni aspetto come programma
    MarkovJunior; un programma per tipo, le istanze sono semi diversi.

## Stack

- **Vite 7 + TypeScript 5** (strict), **Vitest 4** in Node con modelli offline (`MockAiModels`), **three.js** per il mondo e per le pagine out-game, DOM per HUD e pannelli; il sito in `site/` con `src/theme.css` (→ `sito.md`).
- **Lua 5.4 via wasmoon**, sandbox del kernel: il confine è `Crossing` (`sandbox.ts`, ADR-0101), con limiti di istruzioni, memoria, stringhe e rete (ADR-0105) e di chiamate annidate fra kernel e Lua (`MAX_NESTING`, ADR-0227; → `lua-sandbox.md`).
- **Google Gemini**: modelli, budget e opzioni in `universe/universe.json → ai`, prezzi in `src/kernel/ai/prices.ts`, tetto ai token di risposta per compito in `CENSUS` su tutte le vie con un solo ritentativo e mancanza sul taglio (`TruncatedAnswer`, ADR-0437); l'Attore e i coefficienti di generazione (→ `gemini.md`), la lobby (→ `lobby.md`), la coda degli abbonamenti, solo in locale (→ `abbonamenti.md`). **OpenRouter** (ADR-0193): gli stessi modelli e Jev con la chiave del giocatore, più Opus e Fable per lo Scultore delle strutture (`src/kernel/ai/openrouter.ts`, il costo detto da ogni risposta); da soli senza chiave di Google il gioco va su OpenRouter, un mondo quando chi ospita dà `OPENROUTER_API_KEY` o non ha la chiave di Google. **La via diretta ad Anthropic** (ADR-0291): `AnthropicAiModels` (`src/kernel/ai/anthropic.ts`) dal varco `AnthropicGate`, con la chiave di Anthropic e senza quella di Google, o con `QUINE_ANTHROPIC=sempre`. **L'endpoint compatibile** (ADR-0336): un vLLM o un Ollama di chi ospita, solo da `QUINE_MODELLI_*` dell'ambiente del server, al posto di OpenRouter per i compiti che il banco dice retti (→ `gemini.md`).
- **Jev di TypeSafe** per le decisioni chiuse (ADR-0157): stato e domande tipizzate → scelte, con la regola di oggi come pavimento e come risposta dei modelli locali: il riuso dei modelli prima dello Scultore, le guardie sul testo del viandante e la quarta parete sui testi del Concilio (→ `gemini.md`).
- **Persistenza**: repository git dell'universo su disco tramite il server; saldi e pagamenti fuori, in `universes/.balances/`; senza server `localStorage` + IndexedDB (→ `stack.md`).

## Comandi

> Elenco completo di script (`lab/scripts/`, `tools/`), opzioni, variabili `.env` e parametri URL: [`docs/architettura/comandi.md`](docs/architettura/comandi.md).

```bash
npm install                                    # dipendenze
npm run dev                                    # gioco su http://localhost:5173 (proxy Gemini; hot reload anche di universe/)
npm test                                       # suite Vitest (kernel, Concilio offline, MarkovJunior, validatore, sandbox)
npm run typecheck                              # tsc --noEmit
npm run build                                  # typecheck + build (npx vite preview la serve, proxy incluso)
npm run test:sicurezza | sicurezza:prove       # suite vulnerabilità (ADR-0098) e prove su server reale
npm run build:server && npm run serve          # server di produzione senza Vite (ADR-0112; rifiuta senza configurazione)
npm run contratto | mancanze -- <universo>     # tabelle del Contratto (ADR-0417); rapporto mancanze (ADR-0130)
npm run universi:cloud | inviti | immagine     # universi cloud; inviti senza Firebase (ADR-0194); Docker (ADR-0203)
npm run abbonamento [-- --api --tetto-api <n>] # coda /api/coda via CLI Claude (ADR-0077, 0106; --api ADR-0262)
npm run genera -- <universo> [opzioni]         # generazione/rigenerazione differita, mai a mondo acceso (ADR-0143, 0216, 0296, 0319, 0354, 0360, 0385, 0398, 0445)
```

`.env` è ignorato da git (esempio `.env.example`, chiavi e tetti in [`comandi.md`](docs/architettura/comandi.md)); senza chiave o con `?offline` girano i modelli locali. URL utili: `?skip`, `?classica` (ADR-0093), `?dev&teleport=X,Y` (→ `convalida-browser.md`), `?universo=<nome>`, `?viandante=<id>`; in console `window.quine` (o `window.rune`) espone il kernel.

## Struttura

> File uno per uno e simboli principali: [`docs/architettura/struttura.md`](docs/architettura/struttura.md).

```
server/                 accesso, CSP, git, varchi chiavi, store universi, archivi fuori universo, sessioni WS, processi dei mondi, server di produzione, account, Stripe, inviti, campagne
src/                    main.ts (bootstrap) e master.ts (strumenti del master a richiesta, ADR-0061)
  kernel/               IL PAVIMENTO (mai scrivibile da Lua): orchestratore, ECS, sandbox, validatore, motori del mondo, npc/ (facciata Npc/NpcHost; da fuori solo index.ts e model.ts, ADR-0166), ai/ e agents/ (Concilio)
  mj/                   MarkovJunior 3D, parser/export/porting, infer/wfc/convchain, mesh, rig/hold/worn, navi, suono, foto, traccia e debugger (ADR-0036, 0038, 0308)
  render/ audio/ ui/    renderer three.js + worker forme/terreno, audio in worker (ADR-0126), HUD/tocco/lobby/pannelli
  session/              multigiocatore: processo del mondo/forme, protocollo, elenchi di uscita, server/client di sessione, client sottile, account (ADR-0058, 0059)
universe/               seme immutabile: universe.json, world/ (ADR-0159), prompts/ (sezioni Scultore ADR-0239), models/ (ADR-0041), modules/<id>/
tools/                  pipeline (ADR-0072, 0079), sicurezza (ADR-0098), lingua, glossario (ADR-0117), documenti (ADR-0266), mancanze (ADR-0130), contratto (ADR-0417), generazione (ADR-0143, 0216), bricks (ADR-0295, 0297), inviti (ADR-0194), produzione (ADR-0203), abbonamenti (ADR-0077, 0106), vesti (ADR-0151)
lab/  site/  tests/  docs/  laboratorio MJ (mai importarlo da src/, ADR-0038), sito senza framework (theme.css condiviso, ADR-0095), suite Vitest e documentazione a livelli
```

## Il Concilio (ADR-0008, 0011-0014, 0016, 0042)

| Agente | Fa |
|---|---|
| Narratore | bibbia; concetti dei moduli; individui dietro ogni NPC (mestiere, famiglia, routine, repertorio) e la riserva a nuclei (ADR-0348, 0350); chat nel personaggio; pacchetti di oggetti, ricette, bottino; oggetti citati col loro uso (ADR-0251); "Esamina"; combinazioni; giudica azioni e fabbricazioni libere; dà nome agli incantesimi nuovi; scrive i programmi dei mestieri e le imprese (ADR-0339); racconta le vite e fa riflettere (ADR-0343); risponde ai moduli che chiedono (ADR-0426) |
| Cartografo | terreni e ambienti (programmi di riscrittura) alla Genesi, con gli strati del mondo, la copertura, le linee e le rive; i luoghi non li pianifica più, li compone il kernel (ADR-0352); per l'arricchimento regioni, pesi, nomi, quartieri, strutture per ruolo (ADR-0350); a mondo acceso, su richiesta del Referente, la copertura di un terreno; in un mondo di complessi sceglie il quartiere della regione e ciò che chiede di crescere, dentro le strutture nuove dell'ora (ADR-0302); i tipi di rete alla Genesi e a mondo acceso (ADR-0398), gli impianti e gli ipogei che le terre e le promesse nominano (ADR-0454) |
| Artista | guida di stile (palette, accenti rari, edifici, forme, luce) e gli arredi all'aperto di quel mondo (ADR-0450), con gli ornamenti delle sue case (ADR-0459), i suoi mezzi, mobili e stanze (ADR-0460); guarda le foto dei modelli da quattro lati e li giudica (voto, problemi, consigli; lo stile prima della qualità, ADR-0367); la tavolozza di una tipologia che una regione chiede, dalla sua guida (ADR-0302) |
| Scultore | scrive i programmi MarkovJunior dei modelli (ADR-0042) e le `<action>` che «Altro…» chiede (ADR-0044); un agente con otto specialità che il kernel decide dalla classe, dalla taglia e dalla richiesta (ADR-0239: Paesaggista, Mobiliere, Sarto, Figurinista, Capomastro, Architetto, Carrozziere e le azioni), col prompt a nucleo comune e sezioni e un modello per classe (le strutture ai più forti); i modelli che mancano li trova il `ModelDirector`; prende parti del mondo; ha per esempio modelli scelti senza chiamate e programmi di mxgmn; ogni classe ha i suoi controlli (le case dei lotti piccoli, le navi, la copertura, i bracci, la varianza fra i semi); alla Genesi l'Architetto scrive la massa dei quartieri e il suo sottosuolo, entro le premesse dell'autore (ADR-0301, 0317); a mondo acceso, per il quartiere di una regione, tipologie (con la planimetria, ADR-0395), masse e varianti dei vani, e i props dai modelli della libreria o scolpiti (ADR-0302); la grande opera di una terra, dove il set non ha quella del suo ruolo (ADR-0462) |
| Fisico | fisica di moduli, terreni e oggetti (pesi, pile, effetti) e dei veicoli della Fucina, entro i tetti del kernel; alla Genesi come un corpo attraversa ogni terreno; a mondo acceso, su richiesta del Referente, rimodella un terreno e la gravità (mai ciò che dividerebbe un luogo, regola 10), dichiara, regola o rimuove gli automi cellulari entro il carico fisso, dà la deriva a ciò che il vento rotola |
| Ingegnere | logic.lua (`on_act`, `on_use`, `on_action`…); meccaniche con pannelli (`mechanic.design`), anche in un pacchetto con le loro cose, strumenti e oggetti, e a turni coi cinque strumenti del kernel dove il banco dice che rende (ADR-0447); ripara il codice che fallisce; riceve nel prompt gli oggetti e i moduli posabili del mondo entro il tetto di caratteri (testa in cache ferma, mai testo del viandante) e le trappole aperte nel riferimento (ADR-0437) |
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
- **Società, NPC, personaggi**: individui, legami, trame, mestieri (`sys.work`), imprese, bivi e vite lunghe (ADR-0339, 0341, 0343), riserva e famiglie (ADR-0348, 0444), `world.society`/`calendar`/`outfits`/`forks` (ADR-0425, 0429, 0431), stadi, fuori vista, in `npc/` (ADR-0166) → `societa.md`
- **Corona e interni dello studio**: campus, edifici, vetrine, plastico, Nucleo, Biblioteca, Direzione, Galleria, Sala del Concilio → `corona.md`
- **Meccaniche, casi dei sistemi, catena, banco di prova** (Sala sistemi) → `sala-sistemi.md`
- **Il pacchetto di moduli e l'Ingegnere a turni** (ADR-0447): una meccanica con le sue cose, tutto o niente e ritirata insieme (`bundle`); il banco a passi, la prova del kernel; i turni a `max` su Opus e a `standard` su Haiku, coi tetti → `concilio.md`, `sala-sistemi.md`
- **Geografia**: biomi, ambienti, timbri a 16 (ADR-0211) e nei dati, anche a programma (`world.stamps`, ADR-0441, 0446), atlante, strade larghe (`streets.ts`, ADR-0271), climi della bozza (ADR-0261), regioni del master (ADR-0201), grande opera di una terra (ADR-0452, 0462) → `geografia.md`
- **La partita, i viandanti, le rune per ruolo**: scelte alla Genesi e fisse, `as(id, fn)` sincrono, il master, il rientro sicuro (ADR-0391) → `partita-viandanti.md`
- **Semi condivisi**: la simulazione non estrae mai dall'orologio → `semi.md`
- **Chi paga, carte, crediti**: `chi` su ogni chiamata, `commitContent`, costo carte (`usd`/`server`, ADR-0195), commissione dal server, spese comuni, chiavi OpenRouter (`payWithKeys`), `game.expenses = master`, carte fatte a mano e laboratori → `carte-crediti.md`
- **Regolazioni del consumo**: manopole fisse a partita in corso (ADR-0133), livelli dello Scultore e dell'Ingegnere (`sculptorTier`, `engineerTier`, ADR-0424), ritmo (`pace`, ADR-0196), `lives`, `interiors`, strutture e contenuti l'ora (ADR-0247, 0350), stima (ADR-0248) → `lobby.md`, `costi.md`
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
- **Lotti e strutture, scale, piani**: strutture a regole (ADR-0183), blocchi (ADR-0206, 0208), voxel a 16 (ADR-0209), interni e mobili dei complessi (ADR-0362, 0388), cantine (ADR-0368), case comuni (ADR-0369), `fitted.ts`, `soil="E"`, fantasma e generici (ADR-0366, 0371, 0372) → `lotti.md`
- **Gli ornamenti delle case** (ADR-0459): i segni del mondo sono di ogni universo (`world/ornaments.json`), scritti con gli arredi; la richiesta di una casa ne nomina due o tre → `lotti.md`
- **Strutture modulari e complesso**: masse, castello, tipologie, quartieri, props, interni, sottosuolo, `setting`, planimetria, aperture, porte (ADR-0295, 0297, 0299, 0301-0302, 0304, 0306-0307, 0309-0310, 0313-0315, 0318-0319, 0326-0327, 0379, 0386, 0391-0395, 0452) → `strutture-modulari.md`
- **Gli arredi all'aperto**: l'elenco è di ogni universo (`world/props.json`, `worldprops.ts`), scritto dall'Artista; nei complessi alla loro misura, con menu e luce (ADR-0450) → `strutture-modulari.md`; lungo le strade, coi cartelli e i segnali (ADR-0456) → `reti-del-mondo.md`
- **Le taglie**: scala D&D e metro (1 casella ≈ 1 m, Media 4×4×4, ADR-0377), rare per zona/reame, `claimSizes` (ADR-0289), `HABITABLE` (ADR-0374, 0378, 0382), annessi (ADR-0380) → `taglie.md`
- **Sotterranei e strati**: cantine (`under="N"`, `part-cellar`, taglio in `underground.ts`) sotto tutta la casa e arredate (ADR-0368), strati come regole (ADR-0249, 0253), il sottosuolo dei complessi (ADR-0314), le reti e il passante (ADR-0316, 0319), le premesse (ADR-0317) → `sotterranei.md`
- **Fisica e natura del mondo**: tetti (`nature.ts`), gravità (ADR-0226), nuoto (ADR-0225), arcipelago e porti (ADR-0229, 0230), vuoto/stelle/giorno (ADR-0233), aria/ossigeno (ADR-0238), Fisico a mondo acceso (`reshapePhysics`), spazio e primitive nel Concilio (ADR-0332) → `fisica.md`
- **Il veicolo**: manifest `vehicle` (`water`/`land`/`void`/`rail`), ponte, timone a rotta (ADR-0357), in molti (ADR-0232), navi `vessel` (ADR-0228), mezzi di terra `landcraft` su ruote (ADR-0453), del Concilio (ADR-0244, 0364), la sella (ADR-0300), capsule, scafo e relitto (ADR-0333) → `veicoli.md`
- **Portato da**: un'entità ancora il suo moto a un'altra (`carrier`, `carryTick`, `carrier.ts`), catene senza cerchi, lo sgancio sempre di chi è portato, l'effetto `carry` e `world.carry`; in molti il server porta e lo specchio mostra (ADR-0298); la coda di un treno (ADR-0411) → `portato.md`
- **Le pose e i posti** (ADR-0451): cinque pose dello scheletro, i posti di una cosa con le lettere del modello (`area="seat"`, `"bed"`, `"saddle"`, `"driver"`) o dalla forma, uno per corpo, solo dove si arriva a piedi; la gente, il menu, i mezzi, `world.posture` → `pose.md`
- **I pianeti e il viaggio**: fasce lontane nei mondi del vuoto (`nature.planets`, ADR-0236), spazioporto con capsula, viaggio (`travelTo`, 16 s), globo a livelli di dettaglio col rilievo fatto nelle pause (`PlanetLod`, ADR-0361), origine mobile del renderer → `pianeti.md`
- **Rilievo**: `Hills` collinare, rilievo vero `nature.relief: 'true'` (`generate_relief`, terrazze, cascate, fondale, un pelo per massa d'acqua ferma `Relief.still`, ADR-0256, 0258, 0259, 0358), immersione (`dive.ts`, ADR-0323) e taglio verso la camera (ADR-0257) → `rilievo.md`
- **La rete e le enclavi**: regola 10 (`STEP`, `JUMP`, `CLIMB`), rampe (`Chunk.ramps`), asprezza, scavo del layout (`cutLevels`, ADR-0284), cascate, guadi e passerelle (ADR-0379), porte libere, gradino e passerella alla soglia (ADR-0436) → `rete.md`
- **Idrografia**: foglio dal mare (`hydro.ts`, ADR-0370); premesse e nomi alla Genesi (ADR-0373); corso, argini, segno `hydro` (`course.ts`, ADR-0376); oltre il visto (ADR-0381); corrente e barche (ADR-0383) → `idrografia.md`
- **Le reti del mondo**: tipi `net.<nome>` (ADR-0390); firma, distretto, fronti, riva, Genesi, Lua (ADR-0396-0398); posti, opere, canali (ADR-0399-0401); terra vista, sottosuolo, aeree (ADR-0403-0405); binari, treni, stazioni, vie del campo (ADR-0410-0413, 0420, 0464) → `reti-del-mondo.md`
- **Chi va da sé per le strade** (ADR-0461): `world.net_drive`, il modulo dice dove e il kernel guida, mai addosso a nessuno (`wheelrides.ts`, `wheelway.ts`); il traffico e la linea delle strade maestre del seme (`sys.traffic`), le paline, l'orario → `reti-del-mondo.md`
- **Gli impianti**: voce `precinct` (impronta, programma, sede interna, lotti) posata come una promessa, del seme o del Cartografo (`precinctPremises`, ADR-0454); centro commerciale e ippodromo (ADR-0402), servizio nel seme (ADR-0432) → `impianti.md`
- **Gli ipogei**: miniere e dungeon a blocchi senza complesso sopra, piani di scavi coperti uniti da scale e pozzi, la bocca su un lotto o in un colle, le sale tipi di unità coi posti (ADR-0406), scritti anche dal Cartografo (ADR-0454) → `ipogei.md`
- **Acqua che scorre e mare a schermo**: automa (`water.ts`, `kernel.dig`) o il primo `flow` del mondo dai piani, con sorgenti del disegno e correnti (`currents.ts`, ADR-0328); onde, schiuma, rollio, scia e campo d'onde sulla GPU solo disegno (`sea.ts`, `ripples.ts`, ADR-0329) → `acqua.md`
- **Gli automi cellulari e il vento**: `flow`, `wind`, `diffuse`, `table`, `rules` entro carico fisso (ADR-0254), vento del mondo (`wind.ts`, ADR-0255), vela, `update.wind`, fumo; ciò che il vento porta, le particelle e la deriva delle cose (`windborne.ts`, ADR-0294) → `automi.md`
- **Grafica a cartone**: il predefinito del mondo, fasce toon, contorni a inchiostro e foto dei modelli (`?classica` per confronto, ADR-0093) → `cartone.md`
- **Grafo del mondo**: nodi e archi dai file, `focus` come contesto del Narratore → `grafo.md`
- **Ambientazioni**: sette testi della Genesi con la loro natura, seme senza epoca per universi diversi, modelli locali all'estero inerti (ADR-0134, 0221, 0222); temi, mezzi, mobili e stanze nei dati, a liste di parole (`world.settings`, ADR-0443), ogni universo coi suoi (ADR-0460) → `concilio.md`
- **Il Concilio al lavoro**: registro, luoghi composti, via sola (ADR-0344, 0352, 0353), raggio (ADR-0245), riuso, tetto, ripetizione (ADR-0247, 0387), arricchimento (ADR-0350), promesse (ADR-0351), Fucina, Genesi, mancanze (ADR-0130, 0418), senza Concilio (ADR-0349) → `concilio.md`
- **Le direttive del master**: `world/campaign.md` a sezioni per squadra, caricate in cache, quarta parete solo locale, mai ai client (ADR-0191) → `concilio.md`
- **Il sito, il tema e le vesti**: landing launcher, `--skin-*`, scala aurea, veste sobria, a fumetto e futuristica (luci MarkovJunior e labirinto) → `sito.md`
- **Confine e limiti di Lua**: sandbox wasmoon dietro `Crossing`, tetti di istruzioni, memoria e chiamate annidate, ciò che il kernel dà è una tabella (`flat`, viste; ADR-0435) → `lua-sandbox.md`; i registri letti per elenchi di campi (ADR-0422), le cose che restano (ADR-0428) → `contratto.md`
- **Le domande dei moduli al Concilio** (ADR-0426): `council.ask` dà un biglietto, la risposta è l'evento `council:answer`; tre generi (`lua.choose`, `lua.say`, `lua.write`), chi paga lo decide il kernel, `scripts` a 0 se non detta, il testo libero trattato come di un viandante → `contratto.md`
- **Un modulo si fa richiamare più tardi** (ADR-0465): `world.after`, l'evento `timer` al solo modulo che l'ha chiesto, salvato con la partita (`timers.ts`), coi suoi tetti; `--rigenera codice` richiede il codice di un modulo di prima → `contratto.md`, `abbonamenti.md`
- **Una cosa portata ha i suoi dati** (ADR-0467): `inventory.set_data` del solo suo modulo, `item:moved`, al client solo una barra e una parola (`itemdata.ts`); le casse da Lua (`inventory.list`, `move`) e chiuse per tutti (`world.lock`) → `contratto.md`
- **L'ora e l'atmosfera da Lua** (ADR-0427): `world.day`, `world.daylight` e ciò che un modulo chiede per una regione e per un tempo (`ambient.ts`), solo aspetto, mai nella corona → `contratto.md`
- **Il tempo che fa** (ADR-0455): `sys.weather` del seme, pioggia, neve, nebbia, polvere e cenere per regione dal clima, dal giorno e dal seme, coi numeri nel manifest; la gente lo sa (`weatherAt`) e si ripara → `fisica.md`
- **I pannelli dei moduli** (ADR-0430): `ui` di un sistema o di una cosa, elementi a elenco chiuso (anche `list`, `input`, `grid`), `ui.open` solo a chi agisce o ha causato l'evento, una porta sola (`usePanel`), al client solo quello aperto → `contratto.md`, `sala-sistemi.md`
- **Tasti, mira e vista da Lua** (ADR-0433): `input.pressed`, `input.aim`, `world.los`, `world.cast` → `contratto.md`
- **I suoni e gli effetti da Lua** (ADR-0439): `world.sound` (un effetto della libreria) e `world.flash` (elenco chiuso) a chi è vicino (`cues`), al più tre lampi forti al secondo a schermo, mai nella corona → `contratto.md`
- **Il confine del kernel** (ADR-0415): le cinque ragioni per stare nel kernel, la riga `Confine:` dei task, il seme negli universi già nati, ciò che non lo segue più (ADR-0423) → `confine.md`
- **Ciò che si legge nel gioco** (ADR-0458): quattro testi, ognuno col suo lettore; a schermo e ai client solo ciò che si vede (`glance`), scritto nella stessa risposta degli altri e controllato, o la regola locale; mai l'aspetto né la descrizione → `concilio.md`, `contratto.md`
- **Le librerie `lib.*`** (ADR-0457): poche funzioni pure nel preludio e i moduli `library`, Lua senza `Host` che altri moduli chiamano (`uses`), una copia per ciascuno e mai scritta da fuori; il Concilio solo dentro un pacchetto → `contratto.md`
- **La moneta del mondo** (ADR-0463): il campo `currency`, del Narratore con gli oggetti; `items.currency` e `items.pay`, tutto o niente, mai una moneta che nasce → `contratto.md`, `concilio.md`
- **Il Contratto** (ADR-0417): il registro, ciò che se ne genera, i `writes` di ogni compito, il collaudo, il cricchetto sulle parole → `contratto.md`
- **Gemini, OpenRouter, Anthropic, Attore, coefficienti e Jev**: modelli, via diretta ad Anthropic (`AnthropicGate`, ADR-0291), cache esplicita dell'Attore (ADR-0186), decisioni chiuse (`decisions.ts`, ADR-0157), OpenRouter (ADR-0193) → `gemini.md`
- **Il self-hosting** (ADR-0203): l'immagine Docker con l'etichetta del kernel, compose col tunnel di Cloudflare facoltativo e il backup, `.env.example`, la guida per chi ospita in [`docs/self-hosting.md`](docs/self-hosting.md) → `self-hosting.md`
- **Convalida nel browser**: build, preview, spostarsi fermando il tappeto, `interact()` → `convalida-browser.md`
- **Costi e prestazioni** → `costi.md`; **stato del progetto e prossimi passi** → `stato.md`; da fare: [`docs/plans/backlog.md`](docs/plans/backlog.md)
- **La lingua interna** (ADR-0153): inglese per ciò che il codice legge, latino per i token delle rune magiche, la lingua dell'universo per il mondo; la tabella, i contratti `0.2`-`0.5` e il piano dei task in [`docs/lingua-interna.md`](docs/lingua-interna.md)
- **Fasi e step** (ADR-0128): le fasi dello sviluppo e gli step, obiettivi condivisi tra task, in [`docs/fasi.md`](docs/fasi.md)

### Manifest e API Lua: il Contratto (ADR-0417)
I campi di un manifest, l'API Lua (l'unica: il validatore rifiuta il resto), hook, eventi in ascolto (`events`, `M.on_event`, ADR-0421), tetti (`LUA_LIMITS`), componenti, effetti, tag di MarkovJunior e compiti del Concilio stanno in un registro solo: `src/kernel/contract.ts` e `CENSUS`.
Ne vengono `LUA_API`, il riferimento dell'API in coda al ruolo dell'Ingegnere e le tabelle di [`docs/architettura/contratto.md`](docs/architettura/contratto.md) (`npm run contratto`).
Chi espone una primitiva, un campo, un tag o un compito scrive lì la sua riga: se una faccia non torna, `tests/contratto.test.ts` fallisce.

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

**La pipeline** (ADR-0072, ADR-0087, ADR-0088, [`docs/pipeline/README.md`](docs/pipeline/README.md)): la pianificazione segue [`docs/pipeline/pianifica.md`](docs/pipeline/pianifica.md); i task girano in parallelo in worktree `task/<Txx>` entro `limiti` e slot dinamici (mai sotto 1), con un turno per tutta la pipeline su browser, suite intera (al più 6 worker), typecheck e build (`pipeline.mjs turno browser|test|typecheck|build -- <comando>`). **Chi esegue un task della pipeline è in un ambiente condiviso**: segue le «Regole per chi esegue un task» di [`docs/pipeline/README.md`](docs/pipeline/README.md) al posto dei punti 1 e 3 del protocollo (niente to-do, niente prompt per la sessione successiva; solo il suo worktree, mai il backlog — legge `.pipeline-task.md`, stato, esito e ADR li scrive `integra` — niente merge né domande, che vanno in `docs/pipeline/domande/<Txx>.md`).
**Modelli, sforzo e tetti** (ADR-0115, 0146, 0187, 0237, 0407; [`docs/pipeline/modelli.md`](docs/pipeline/modelli.md)): `claude` (Opus 5.6) è il predefinito; `fable` (tetto 1 nei 3 della CLI di Claude) solo per i task più difficili; `sonnet`, `haiku`, `agy-opus` e `agy-sonnet` in prova a tetto 1 (non orchestrano); `hydrogen` e `orchestrator` in prova a tetto 1; `neon` fuori dalla prova (tetto 2, senza browser, programmazione e kernel). Sforzo in `- Pipeline:` (`low|medium|high|extra|xhigh|max`, predefinito `high`; su `agy` è il suffisso dell'id, mai `--effort`). Nessun modello `agy` ha il browser; `fable`, `hydrogen`, `orchestrator` e `neon` orchestrano solo se spuntati dall'autore.
**Piani, generatore e rete** (ADR-0119, 0143, 0177, 0285, 0291, 0331, 0356, 0375, 0418, 0438): un task nuovo parte solo se la finestra delle 5 ore lo regge (dove `limiti.avanzoFinestra` è configurato, dal conto fino al reset su ritmo osservato e tipico), senza ripiego; `limiti.conto.claude: 2` tiene la famiglia Claude a due posti (priorità 0 lo scavalca; orchestratore e generatore restano fuori; `limiti.browser: 2` ammette due task col browser mentre `turno browser` resta uno alla volta), la guardia (`limiti.guardiaFinestra.claude: 15`, oltre 20 min dal reset) sospende l'ultimo lanciato (mai l'unico né priorità 0) fino al reset liberandone i turni, e chi riprende obbedisce ai tetti di `limiti`, non allo slot dinamico. Il generatore gira fuori da `limiti` e slot solo su `npm run genera` o script ammessi (`edifici-piccoli`, `taglia-minima`), sempre sotto il cancello ADR-0143. Errori di rete/SSL/5xx non segnano `fallito` né «in errore» l'universo: si riprova dopo sonda leggera fino a ogni 30 min senza limite (→ [`docs/pipeline/README.md`](docs/pipeline/README.md)).
**L'orchestratore** (ADR-0078, 0079, 0089, 0090, 0312, 0324, 0408; [`docs/pipeline/orchestra.md`](docs/pipeline/orchestra.md)): decide e delega senza toccare il codice, tiene [`docs/pipeline/orchestrazione.md`](docs/pipeline/orchestrazione.md) e [`docs/pipeline/quadro.md`](docs/pipeline/quadro.md) (≤ 75 righe e 10 000 caratteri), delega le verifiche `BROWSER: da verificare` e integra (su conflitto annulla e apre un task). Il suo provider sotto `sogliaUnSolo` non riceve task; le epoche ripartono dal quadro al 35 % della finestra o a crediti finiti, interpellandolo solo per messaggi dell'autore o decisioni; in modalità manuale `--rischio` scavalca solo finestra e settimana (mai tetti, dipendenze e approvazione). `config.json` è vivo a ogni giro; il codice della pipeline vuole `riavvia --dopo [Txx]`; il come in [`README.md`](docs/pipeline/README.md) e [`orchestra.md`](docs/pipeline/orchestra.md).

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
- **Prima nel seme e nell'universo, poi nel kernel** (ADR-0415): una funzionalità di gioco nasce come dati, programma o Lua del seme o come compito del Concilio; nel kernel solo autorità, invarianti, budget, derivazione o una primitiva generale, dicendo quale; chi tocca una faccia del Contratto le allinea tutte (→ `confine.md`).
- File in LF (`.gitattributes`). Su Windows niente `Get-Content`/`Set-Content` di PowerShell 5.1 sui sorgenti.
- Nuova API per Lua: la riga in `LUA_PRIMITIVES` (`contract.ts`) + `Host` + `prelude.lua` + un modulo del seme che la usa, o una prova in `tests/contratto/` (→ `contratto.md`).
- Nuovo compito per un agente: schema Gemini + risposta in `MockAiModels` + la riga di `CENSUS` con `shape` e `writes`; ciò che il kernel scrive con la sua risposta dice `by`.
- Nuovo modello, nel gioco o nella pipeline: i passi in [`docs/guide/nuovo-modello.md`](docs/guide/nuovo-modello.md).
- Nuova decisione chiusa (ADR-0157): una riga di `CENSUS` con `via: 'decide'` e la sua manopola, `Council.decide` con la regola di oggi in `rule` (il pavimento e la risposta dei modelli locali), uno stato scritto dal kernel con soli dati del mondo.
- **La versione del kernel** (ADR-0136): `X.Y.Z` = era, contratto, incremento; l'era sale con la fase di pubblicazione (1 la closed beta, 2 la open beta, 3 il rilascio, eccezioni dell'autore, ADR-0330), in `src/kernel/version.ts` (`KERNEL_VERSION`) e in `package.json`, uguali. Chi cambia `src/kernel/` sale di `Z` se gli universi della stessa `X.Y` restano buoni, di `Y` (e `Z` a 0) se cambia il contratto (formati, senso di una primitiva, regole del terreno, caso): un contratto nuovo vuole un universo nuovo. `universe.json → kernel` lo scrive il kernel, con `kernels`, l'intervallo dei contratti su cui l'universo gira (ADR-0152); un universo fuori intervallo resta in piedi con il guasto `universe:kernel` e **si legge soltanto** (ADR-0156): niente arriva al suo repository e il Concilio usa i modelli locali, ma un universo che le migrazioni portano nell'intervallo non lo è. Le migrazioni da un `X.Y` al successivo stanno solo in `src/kernel/migrations.ts`: pure, deterministiche, i piani dei luoghi idempotenti; un caricamento migra e poi prende il seme (`prepareUniverse`); ogni lettura accetta anche i campi di prima. L'elenco delle migrazioni e il resto → `stack.md`.
- Prima di consegnare: `npm test` e `npm run typecheck` verdi.
- Un sottosistema nuovo o cambiato si descrive in `docs/architettura/<nome>.md` (con la sua riga nell'indice `docs/architettura-dettagli.md`, ADR-0311); qui una riga nell'indice (≤ 300 caratteri, ADR-0120, ADR-0266). I livelli (ADR-0266, ADR-0312): un sottosistema nuovo ha anche il suo link nella panoramica, una regola inviolabile nuova o cambiata la sua riga, un documento nuovo in cima a `docs/` il suo livello in `DOC_LEVELS`; la panoramica non dice versioni né task, il nucleo non dice task (cita solo gli ADR), i link dei livelli 1, 2 e 3 sono controllati, il quadro sta entro 10 000 caratteri e 75 righe (`tests/documenti.test.ts`; la mappa: `npx vite-node tools/documenti/mappa.ts`). Il nucleo sta entro 54 KB, a cricchetto (ADR-0303, ADR-0417): il tetto lo abbassano solo i task della catena di ADR-0266 e nessuno lo alza, e chi ha bisogno di spazio sposta il «come» nei dettagli; una regola inviolabile sta in 600 caratteri.
