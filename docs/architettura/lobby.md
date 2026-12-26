# La lobby multigiocatore

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

  La **lobby** (ADR-0086, T45d; ADR-0133, T247): il master regola tutto il consumo prima di entrare (preset, ogni coefficiente, ogni modello, ragionamento, Attore, budget, minimi), con la stima di un'ora che segue i valori e, accanto a ogni manopola, cosa fa il gioco a 0; gli altri vedono e non toccano. Il tetto crediti di chi entra incrementa i budget (`addBudgetFromCap`); a crediti esauriti o al tetto, tre scelte (ricarica, offline, abbandona), che restano di ogni viandante anche a partita in corso; la collezione carte fuori dalla partita con utilizzi.

  **Quando compare**: in una partita di molti a ogni apertura della pagina, anche di un universo già avviato, se non c'è `?skip`. Da soli la stessa schermata con `alone` (solo le regolazioni), a ogni apertura di un universo già generato se ci sono i modelli (`?lobby` la forza; senza modelli non c'è nulla da regolare); un universo mai generato ha la Genesi.

  **Partita in corso** (`kernel.settingsLocked`): in una partita di molti da quando il primo viandante entra a quando l'ultimo esce, anche se il mondo resta acceso; da soli da quando si chiude la lobby a quando si ricarica la pagina. In quel tempo nessuno cambia `ai`, nemmeno il master: `setAi` risponde `false`, `keepSettings` riscrive un `universe.json` che dice altro (editor, rollback, pubblicazione), `takeBranch` lo toglie dal ramo, `/api/universe` rifiuta da fuori un cambio di `ai` in un universo di molti. `/api/viandante` dice `inCorso` alla lobby. Le regolazioni entrano con il master nel messaggio `join` (`settings`), riparate da `repairAiSettings`; i minimi valgono per ogni via (`withinMinimums` in `readConfig`), e il server rifiuta un tetto sopra 0 e sotto il minimo.

  **Il mondo fermo prima di entrare** (`kernel.worldHeld`, T829): da soli, finché non si è entrati (schermata del titolo, lobby, Genesi in corso, fino a `lockSettings`, tranne con `?skip`), il kernel tiene ferma la simulazione con un solo stato accanto a `generationHeld`: non avanzano ora del mondo, tempo di gioco, bisogni, gente, automi, veicoli, Lua, pericoli né morte, né si salva lo stato; continuano invece ciò che prepara lo sfondo (i luoghi che si caricano attorno, idrografia e reti, forme, solidi, quote, disegno e camera). `lockSettings()` rilascia `worldHeld` all'ingresso. La partita di molti non usa `worldHeld`. In una partita di molti il mondo è del server e va avanti: chi chiude la lobby entra subito, senza la schermata del titolo (T830).

  **Le spese della partita** (ADR-0188, T372): con le regolazioni il master sceglie chi paga, `settings.game.expenses` (`LobbySettings`): `shared` (assente: ognuno le sue, le comuni divise) o `master` (ogni chiamata del mondo e dei viandanti al master). È l'unico campo di `game` che cambia dopo la Genesi, e solo da qui: `applySettings` lo ripara (`expensesIn`: da soli non c'è nessuno per cui pagare, un valore ignoto resta quello di prima) e lo scrive (`setExpenses`, `shared` come niente), rifiutato a partita in corso come il resto; `keepGame` riscrive un `universe.json` che dice altro. Esce ai client in `GAME_FIELDS`: la lobby di un giocatore dice «paga il master», non chiede un tetto né il tetto minimo (il server non applica `minimums.cap` né `setSessionCap` a chi non paga, e il suo tetto non si somma ai budget); quella del master ha la scelta (`#lobby-spese`) e dice che il suo tetto è quello di tutti.

  **Lo Scultore delle strutture** (ADR-0207, T398, D57): una manopola come le altre, `ai.sculptorTier` (`SculptorTier`): `standard` (assente: ADR-0205,
  Argon, dall'1/12 Neon sulla via di Google e Opus 5.5 su OpenRouter, ADR-0293), `strong` «performante» (Opus 5.5 su OpenRouter da subito), `max` «massimo» (Fable 5.1 su OpenRouter,
  `claude-fable-5-1` nell'elenco dell'adattatore). Solo le strutture e le importanti; sopra `standard` vince sul modello della classe; sulla via di
  Google solo i Gemini, ogni livello è Argon, Neon dall'1/12 (`sculptorsOn(…, tier)`, `TIER_MODELS`). Entra solo come una delle tre parole (`repairAiSettings`,
  `repairSculptorTier` in `readConfig`), si fissa entrando come il resto. La Genesi e la lobby (`src/ui/sculptortier.ts`: `#genesi-scultore-livello`,
  `#lobby-scultore-livello`) mostrano per ogni livello il modello e il costo di una struttura di un concetto nuovo sulla via del mondo (`sculptorTiers`,
  `structureCost` coi pesi di `STRUCTURE_SCULPT`: 0,29 $ Argon, 0,58 Opus, 1,44 Fable al 17/11), la stima oraria che segue (2,67 / 3,83 / 7,29 $ su
  OpenRouter) e chi la paga (chi gioca da soli; il master se paga la partita; altrimenti le spese comuni); Low Detail rimette `standard`. Il varco
  riscrive `max_tokens` dei modelli dell'elenco che ne hanno uno (Opus e Fable, 32 000), così il tetto al giorno regge il modello più caro.

  **L'Ingegnere** (ADR-0424, T777): la stessa forma, `ai.engineerTier` (`EngineerTier`, `src/kernel/agents/engineer.ts`), per i tre compiti che
  scrivono codice (`forge.code`, `forge.fix`, `mechanic.design`): `standard` (assente: il modello del Concilio), `strong` «performante» (Gemini 3.8
  Flash con la chiave di Google, Sonnet 5.5 su OpenRouter e sulla via diretta, al più 0,25 $ a richiesta), `max` «massimo» (Argon, o Opus 5.6, 0,60 $).
  Mai sotto il modello del Concilio: se quello costa di più, resta lui. **Il tetto** conta una richiesta con le sue correzioni (`EngineerRequest`):
  quando un'altra chiamata lo passerebbe, continua il modello del Concilio e il feed lo dice; una risposta sola non si ferma a metà. La Genesi e la
  lobby (`src/ui/engineertier.ts`: `#genesi-ingegnere-livello`, `#lobby-ingegnere-livello`) mostrano modello, costo di una richiesta, tetto e chi la
  paga (da soli chi gioca, il master se paga la partita, altrimenti chi la fa e, per quelle del mondo, le spese comuni: `chi` non cambia); Low
  Detail rimette `standard`. I due livelli arrivano anche a chi entra (`LOBBY_AI_FIELDS` in `src/session/files.ts`).
  **I turni** (ADR-0447, T788): una meccanica (`mechanic.design`) si scrive a turni, provandola sul banco, solo a `max` dove risponde Opus 5.6
  (fino a 8 turni, di solito 0,43 $, al più 0,60 $) e a `standard` dove risponde Haiku 5.5 (fino a 6, di solito 0,014 $, al più 0,10 $):
  `ENGINEER_TURNS`, per il modello che risponde davvero (`Kernel.engineerAnswers`). Oltre quel tetto non continua nessun modello: entra l'ultima
  stesura valida, o niente. La nota del livello lo dice dove il suo modello li ha (`EngineerTierView.turns`). A `strong` e sui modelli di Google
  resta una chiamata, e una seconda coi motivi (→ [`concilio.md`](concilio.md)).

  **Il ritmo del mondo** (ADR-0188 punto 3, ADR-0196, T373): l'eccezione «solo verso il basso» alla partita in corso. Il master, in ogni momento, può
  rallentare (`slow`: la metà dei «Contenuti nuovi all'ora» dell'arricchimento, ADR-0352; le pause dello Scultore e
  del Musicista doppie, almeno 60 s) o fermare (`hold`) ciò che il mondo fa da sé, mai accelerarlo: `src/kernel/worldPace.ts` (`readPace`,
  `paceGap`), `Kernel.setPace` (solo il master) e `applyPace`. I luoghi nuovi non sono più materia del ritmo (ADR-0352): li compone il kernel senza
  chiamate, anche in pausa, e `placesPerMinute` (del ritmo e della lobby, dove non ha più una riga) si legge ancora ma non regola niente. In pausa
  un luogo con il piano su disco torna senza ciò che chiederebbe (oggetti ignoti, concetti nuovi, i battiti dei pacchetti, del cast e
  delle sessioni), e sono fermi i direttori dei modelli e dei brani, le sessioni del Concilio e, nella società (`NpcHost.paused`), gli individui nuovi,
  le trame (le tappe dovute accadono al primo sguardo dopo) e i dialoghi fra individui; ciò che un viandante fa ha la sua risposta. «Normale» riprende
  dalle bozze più vicine ai viandanti. Si cambia col messaggio `pace` (solo il master, `LIMITS.paceRate`), dalla console («Concilio») e dalla
  Direzione (`src/ui/pace.ts`), dalla rotta `/api/universe/<nome>/pace` (il sito, T377); ogni client lo riceve (`welcome`, `update`) e l'HUD dice
  «Il mondo è in pausa: il master lo sta scrivendo» (`#paused`). Sta in `universes/.campaign/<nome>.json → pace`, scritto solo dal server
  (`keepPace`, anche quando il mondo dice che il master l'ha cambiato), al mondo per valore (`WorldOpen.pace`, `WorldCalls.setPace`); da soli non si tiene.

  **Le richieste dei moduli** (ADR-0426, T786): la manopola `scripts` («Richieste dei moduli») regola ciò che il codice del mondo chiede al
  Concilio con `council.ask` (i compiti `lua.choose`, `lua.say`, `lua.write`; → [`contratto.md`](contratto.md#le-domande-al-concilio)). È la sola
  spesa che nessuno ha scritto, quindi **assente vale 0** (`ABSENT` in `src/kernel/coefficients.ts`, come `lives`): un universo di prima non la
  paga, e «Low Detail» la tiene a 0. A 0 nessuna chiamata: a una scelta risponde la regola del modulo, battute e testi tornano senza risposta
  (`why = "off"`) e il modulo fa senza. Fra 0 e 1 è la parte delle domande che va a un modello, in ordine e mai per estrazione (`Rationing`).
  Si fissa entrando come le altre (regola 8b-bis); un modulo la legge con `world.knob("scripts")`. Sotto la manopola stanno i tetti del kernel,
  che la lobby non muove (`LUA_LIMITS.council`): 6 domande l'ora del mondo per modulo, 12 e 5 centesimi l'ora per viandante che paga; quelle che
  paga il mondo stanno dentro i «Contenuti nuovi all'ora» (col loro ritmo: a «Luoghi nuovi» 0 nessuna) e si fermano col ritmo del mondo in pausa. La stima (`hourlyEstimate`) ha la riga
  «Richieste dei moduli»: 12 domande l'ora a manopola 1 (`HOUR.domande`, un'ipotesi: nessun mondo ha ancora moduli che chiedono), metà battute,
  un quarto testi, un quarto scelte (`ASK_MIX`), coi token misurati (`CALL_TOKENS`: una battuta 0,0017-0,0020 $ su Flash-Lite); le scelte
  contano solo dove Jev decide su una via che non conserva niente.
- **Riepilogo regolazioni del consumo, livello Scultore, ritmo e tetti**: ogni compito ha una manopola, si fissano entrando (ADR-0133); lo Scultore delle strutture ha tre livelli (`ai.sculptorTier`: `standard`, `strong` «performante» Opus 5.5 da subito, `max` «massimo» Fable 5.1, solo su OpenRouter; nella Genesi e nella lobby col costo per struttura e chi lo paga, ADR-0207) e l'Ingegnere tre (`ai.engineerTier`, col tetto a richiesta, ADR-0424), e con loro chi paga la partita (`settings.game.expenses`, l'unico campo di `game` che cambia dopo la Genesi, ADR-0188); il ritmo del mondo, che scende soltanto (`pace`: `slow` mai sopra i luoghi al minuto della lobby, `hold` lascia bozze i luoghi nuovi e ferma ciò che il mondo fa da sé, le risposte ai viandanti continuano; il messaggio `pace` del master, la console, la Direzione, la rotta `/api/universe/<nome>/pace`, `.campaign → pace` scritto solo dal server e al mondo per valore, l'avviso dell'HUD; ADR-0196); `lives` (Cronaca, Vita, Teatro; `vite` prima di T307b) assente vale 0 (ADR-0138); `scripts` (le domande dei moduli al Concilio, `council.ask`) assente vale 0, e sotto ha i tetti del kernel per modulo e per chi paga (ADR-0426); `interiors` (gli interni dello Scenografo, ADR-0214) assente vale 1, a 0 gli edifici restano nudi; le strutture nuove all'ora (`ai.newStructuresPerHour`, un budget della lobby, 2 se non detto, 0-60, la riga `tetto` di `model.sculpt` nel censimento, del mondo con più viandanti; il riuso non conta, la generazione differita non ce l'ha, ADR-0247); i contenuti nuovi all'ora (`ai.newContentsPerHour`, un budget della lobby, 12 se non detto, 0-120, la riga `tetto` dei cinque compiti `library.*` del censimento: quante cose la libreria riceve in un'ora del mondo per la manopola «Luoghi nuovi», che ne è il ritmo; dentro ci sono anche i tipi d'abitante, i pacchetti e le sessioni; la generazione differita non ce l'ha, ADR-0350)

**Le manopole a zero, con le parole nuove** (ADR-0349, T665): in un mondo del Concilio una manopola a zero, o la parte che una manopola abbassata non lascia passare, vuol dire che il Concilio non c'è per quei compiti, e nessuno risponde al suo posto: `COEFFICIENT_INFO.minimo` lo dice per `words` (una frase sua dell'individuo), `looks` (ciò che è già scritto), `actions` (niente «Altro…», fabbricazioni libere né combinazioni nuove; valgono le azioni imparate, le ricette e le combinazioni giudicate), `magic`, `studio` e `dialogues`; e la lobby dice che a crediti finiti si gioca senza il Concilio, col mondo che c'è.
