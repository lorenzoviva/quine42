# Il multigiocatore: server, client, ramo del master, tra viandanti

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **La regola 8g per intero**, col suo «come» (il nucleo, [`AGENTS.md`](../../AGENTS.md#regole-inviolabili), ne tiene la norma): 8g. **Ogni mondo di molti è un processo senza segreti** (ADR-0110): `server/worldHost.ts` lo avvia con il solo programma leggibile, il token del suo universo e un limite di memoria, e lo uccide se tace; Gemini, TypeSafe (ADR-0157) e la verifica dei token passano dal canale, le rotte da `WorldCalls`. Mai permettere al mondo una cartella sopra il programma: apre anche il `.env`. `healthy` si conta da `pronto` e `stop()` aspetta i git del suo universo (ADR-0121). I programmi MarkovJunior non vi girano più (ADR-0340): li fa **il processo delle forme**, che il server avvia accanto al mondo alla sua prima richiesta, dallo stesso programma (`forms`) e spoglio come lui (`formsFlags`: il programma, il limite di memoria, niente saldi né segreti, mai `--allow-worker` né `--allow-child-process`), e che scrive solo nella cartella delle forme dell'universo, `.forms/<universo>/<motore>/` accanto agli universi; il mondo quella cartella la legge soltanto (`worldFlags`). Il mondo chiede (`make`, `RemoteForms`), il server passa (`WorldHost.toForms`, al più `MAX_FORMS_BACKLOG` in viaggio), il processo fa le forme in ordine, le brevi fra un passo e l'altro di un complesso (`serveForms`), la scrive (`diskForms`, il formato dei test più il suolo di un complesso, `complexGround`) e dice solo il nome del file (`made`: lo SHA-256 della chiave, che il mondo controlla e legge, `readMade`); senza cartella i byte in base64. Il canale resta JSON. Il motore (`__QUINE_FORMS_ENGINE__`, scritto da `buildWorld` con `engineVersion` di `server/formsEngine.ts`) dà il nome alla cartella; all'avvio del processo le altre versioni si tolgono e il resto sta sotto 1 GB (`pruneForms`). Un mondo che si riapre trova lì le forme di prima: neapolis, il blocco da 50 s e i lotti da 8 s, letti in 50 ms. Il processo delle forme che muore fa fallire la forma che faceva (le altre si richiedono, `forms-stopped`); dopo `MAX_DEATHS` il mondo le fa da sé, un turno ciascuna (`TurnRunner` in `host.ts`). Finché una forma non è arrivata la sua entità blocca col suo raggio, come nel browser. Il processo delle forme resta acceso se il mondo muore e riparte (ciò che sta facendo serve ancora), si ferma con lui (`stopForms`). Senza processo delle forme (i programmi finti dei test, `noForms`) una forma lunga è a passi (`Steps`, `src/kernel/steps.ts`, ADR-0335): un complesso rende prima di ogni seme, di ogni vestizione, dopo la pianta e l'arredo di ogni edificio e dopo ogni cammino della guardia (`buildComplexSteps`, `furnishComplexSteps`, `furnishWithRulesSteps`, ADR-0337), e `TurnRunner` dà un turno a ogni passo, senza contare nel tempo del complesso le pause date al mondo: il silenzio è un passo (un blocco di neapolis da 40 s in un colpo a 10 s il passo più lungo). Il battito (`vivo`) dice anche dove stanno i viandanti (`wandererPlaces`); il sorvegliante lo tiene e lo ridà al mondo che riparte dopo una morte (`WorldOpen.places`, `keepPlaces`, letto da `readPlaces`), una volta per viandante: un SIGKILL non salva, e la partita si salva ogni due minuti. Il tempo che un fermo toglie ai tick si restituisce (ADR-0338, `SessionServer.stalled`): il cammino di quei secondi al ritmo di ognuno, letto dai passi arrivati nel fermo (al più 45 s, sommato a ciò che resta del fermo di prima, ADR-0340: i passi di un fermo arrivano spesso dopo il successivo), e l'ora del mondo, così il viandante non torna indietro e la luce neppure. Dopo una correzione i passi già in viaggio non si camminano (ADR-0340): ogni passo dice l'ultima correzione che il client ha sentito (`step.heard`, `SessionClient.corrected`) e il server scarta quelli mandati prima dell'ultima che ha mandato (`Client.corrected`), così il viandante fermo resta fermo; con `me` il server manda l'ultimo passo letto (`update.ack`) e il client sottile confronta dove era a quel passo (`stepsSent`), non dove è adesso: un server qualche secondo indietro non lo rimette indietro; la vestizione di un seme rende anche prima di facciate, tetti e prova. Sulla console del server il mondo dice ogni fermo di un secondo o più col turno più lungo (`Slices`), all'apertura la via dei modelli del Concilio (`councilRoute`: senza chiavi, i modelli locali e dove metterle) e a ogni cambio il perché del Concilio fermo (`Kernel.councilHeld`). Lo stesso programma, avviato per un controllo solo (`check`, `server/programCheck.ts`), prova i programmi delle carte fatte a mano: mai nel processo dell'HTTP del server di produzione (ADR-0161).
- **La regola 8j per intero**, col suo «come» (il nucleo, [`AGENTS.md`](../../AGENTS.md#regole-inviolabili), ne tiene la norma): 8j. **Un socket costa solo se dice chi è, un mondo solo finché c'è qualcuno** (ADR-0114): il mondo parte dopo un `join` con un token verificato (`admit` in `server/session.ts`), in un universo privato solo per il master e gli ospiti (ADR-0194; a chiunque altro l'universo non esiste, né negli elenchi né per nome), e, vuoto per 5 minuti, si salva e si ferma; universi a quota (`QUINE_UNIVERSI_PER_ACCOUNT`), rotte e socket a ritmo per indirizzo (`FRONT_RATES` in `server/production.ts`). L'indirizzo è quello del socket o, con `QUINE_PROXY_FIDATI`, ciò che i proxy dichiarati hanno visto: mai ciò che scrive il client. Una rotta nuova che legge o scrive un universo intero sta sotto `HEAVY`.
- **Il kernel sul server** (ADR-0058, T38): ogni viandante ha il suo tappeto (`as` scambia anche lo scorrimento, `holdCarpet`);
  `core.movement` e `core.carpet` (`PER_WANDERER`) girano una volta per viandante mosso dal kernel e vedono solo lui; la tastiera
  muove `inputFor` (`me`); chunk, ritmo, frase e stati di ogni viandante. Un viandante di un client (`setRemote`) non lo muove il
  kernel: il client manda dove è nel mondo e `stepWanderer` lo porta lì al più per il ritmo (`paceOf`), con la collisione del
  cammino. `src/session/`: protocollo JSON (`entra passo frase incidi pronuncia azione altro chat oggetto contenitore fabbrica pannello
  casella dici dai` → `ingresso aggiorna correzione esito rifiuto`), `SessionServer` (messaggi a ogni tick, aggiornamenti a 10 Hz di ciò che è cambiato vicino, credito di passo di
  mezzo secondo, azioni a 3 caselle, chi esce è salvato e lascia il mondo), `fakeLink` nei test. Nel server di Vite il WebSocket
  `/api/session?universo=<nome>` (`server/session.ts`, pacchetto `ws`) avvia al primo client il mondo dell'universo
  (`host.ts`, in un processo suo, `worldProcess.ts`, ADR-0110, T127), solo se è in multigiocatore. Il client resta collegato se il mondo si ferma o riparte (`mondo` nel protocollo, poi rientra da solo). In singola nulla cambia.
- **Il client sottile** (ADR-0059, T39): se l'universo è in multigiocatore `main.ts` entra nella sessione (`socket.ts`, il
  viandante della scheda: `?viandante=<id>` o uno per scheda) e avvia un **kernel specchio** (`KernelOptions.mirror`: niente
  generazione, salvataggi né Concilio; `mirrorTick` muove solo il suo viandante) che `ThinClient` (`thin.ts`) riempie: luoghi →
  chunk (con i lotti), cose → entità con `ENTITY_PARTS` (le rune per terra, che non hanno `pos`, col centro della loro casella e della
  runa solo `token`, `col`, `row` e `source`, `shownRune`/`readRune` in `protocol.ts`, mai l'origine né chi l'ha scritta; lo specchio le tiene
  senza `pos`, come da solo, così il renderer le disegna, le caselle restano senza copertura ed `E` le raccoglie, T604), altri viandanti → entità `remote` interpolate (`FOLLOW`), con arti e
  fumetti. Il passo è predetto e mandato ogni 50 ms, la `correction` lo rimette a posto, oltre 8 caselle il client segue il server
  (`FAR` sul server). Le azioni (`interact perform freeAction talk inscribePhrase dropSelected castSpell action`) vanno al server
  con esito ottimistico (la cosa raccolta sparisce, la porta si apre, la frase incisa lascia la mano), annullato se rifiutato o
  se il prossimo aggiornamento dice altro. Ciò che si porta (T39b): tasche, borse, contenitori (il contenuto arriva nel `result`),
  fabbricazione, pannelli delle meccaniche, azioni e «Altro…» sulle caselle vanno al server, che li fa con `as`; gli spostamenti di
  slot si vedono subito e, finché sono in viaggio, l'inventario del server non li sovrascrive (`pending`). Ogni
  viandante oltre `me` è un seme suo del `viandante` col mantello del suo colore (`wandererColor`, `tinta: N`).
- **Il pannello aperto di ogni viandante** (ADR-0139, ADR-0430, V-072): il server sa quale pannello è davanti a ognuno (`Kernel.panelsOpen`) e gli manda **solo quello**, in
  `update.panel` (`PanelView`: il modulo, l'id, il numero dell'apertura, i campi che i suoi elementi nominano; `SessionServer.panelChange`): tutti a un'apertura, poi quelli cambiati,
  `null` quando non ce n'è più. Un campo che il pannello non nomina, e che cosa guarda un altro, restano sul server (regola 8f). Il messaggio `panel` porta `open`, `close`,
  `put`, `remove` e ciò che si fa su un elemento (`button`, `select`, `text`, `cell`, `key`): `Kernel.usePanel` prende solo ciò che è sul pannello aperto a quel viandante e su un
  elemento che c'è, al ritmo di `LIMITS.panelRate` (10 al secondo) e `lineRate` (4). Lo specchio apre e chiude una scheda subito (`ThinClient.turnPanel`: finché il server non
  risponde, ciò che ne dicono i suoi aggiornamenti è di prima e non si prende) e tiene ciò che il server dice (`takePanel`), nei componenti del suo viandante e mai in
  quelli del kernel. Ciò che il mondo apre a un viandante **fuori da ciò che fa** gli arriva con l'aggiornamento dopo: un pannello da sé, un contenitore in `update.opened`.
- **I tasti di ogni viandante** (ADR-0139, T263; ADR-0433, T783): il client dice al server ciò che tiene con `keys` (solo quando cambia, senza
  risposta, nel ritmo di ogni messaggio); il server tiene solo `up down left right use alt` (`setHeldOf`). Lua le legge con
  `input.held(azione, id)` e vede ogni viandante con `world.wanderers()` (`{id, chi, x, y}`): un sistema che gira una volta sola sul
  server guida un carro con i tasti di chi guida e rilancia la palla a chiunque la tocchi. Da soli tutto come prima.
- **Le pressioni e la mira** (ADR-0433, T783, V-074; `ThinClient.sayKeys`): lo stesso messaggio porta `pressed`, ciò che si è premuto dall'ultimo invio (anche una pressione
  più breve di un fotogramma: `held` da solo non la direbbe; `Kernel.pressOf`, una per azione a tick, al più quattro in attesa), e `aim`, dove punta il viandante come **vettore dal corpo** in
  quarti di casella. La mira parte solo mentre un modulo che dice `aim` è in mano, ha un pannello aperto o è il veicolo che si guida (`Kernel.aiming`, lo stesso calcolo sul client e sul server),
  quando cambia, al più dieci volte al secondo e una in più con una pressione; `null` quando il cursore esce dalla scena. Il server la taglia a 12 caselle (`setAimOf`, `readAim`), non la tiene se
  nessuno la legge, oltre `LIMITS.aimRate` (20 al secondo) la lascia cadere senza toccare i tasti, e non la manda a nessun altro client.
- **`F` con niente davanti** (T783): `action` con `strumento` può non avere `entity`; il server chiama l'`on_action` di ciò che il viandante ha in mano (`Kernel.action`), dopo aver sentito
  dove punta. A mani vuote lo dice il client, senza messaggio.
- **Luoghi nuovi con il lock** (ADR-0060, T40): il chunk ricorda chi lo ha voluto vedere per primo (`Chunk.chi`); se il piano non è
  in `maps/` il luogo lo compone il kernel dalla libreria, senza chiamate e senza carta (ADR-0352: una via sola; fino a T668 lo pagava lui, col
  Cartografo, entro `ai.placesPerMinute` luoghi al minuto). Le bozze si compongono dalla più vicina a qualunque viandante fuori dallo studio (il
  master nello studio o scollegato non ferma gli altri); resta bozza (`Chunk.held`) solo il luogo di una regione trattenuta. Il Concilio gira solo sul server.
- **Il client del giocatore** (ADR-0061, T41): a un giocatore il server manda solo i file che il client disegna (`playerFiles` in
  `files.ts`, a elenco di campi, ADR-0109: `universe.json` senza `ai`, `models/`, rilievo, atlante, manifest senza storie né `logic` tranne `PER_WANDERER`); prompt, bibbia,
  individui, trame, regole, grafo, carte, consumi e viandanti restano sul server. Il `welcome` dice `master`; il registro del Concilio
  (`concilio`) va solo al master, e `ThinClient` lo versa nello specchio. Corona e strumenti del master (`src/master.ts`: editor,
  console, registro, Genesi, pannelli dello studio, atlante, grafo; `src/render/coronaview.ts`: ciò che il renderer disegna della
  corona) si caricano con `import()` solo dal master (in singola sempre); `window.rune` (e `window.quine`) del giocatore è il `ThinClient`.
- **Chi può scrivere** (ADR-0102, T120): il modello di minaccia e le regole sono nell'ADR. `/api/universe`: `X-Quine-Viandante` su un server senza account, `Authorization: Bearer` con gli account, `X-Quine-Interno` (un segreto del processo) per il mondo di `host.ts`; `GET …/carte` dà le carte misurate sul server e i `publicFiles`. La lobby legge il saldo da `/api/viandante`. `POST …/clone` lo fa solo il master, e nomina il nuovo.
- **Il ramo del master** (ADR-0066, T42b): in multigiocatore i salvataggi validi dell'editor del master sono commit del suo specchio,
  e ciò che l'ultimo ha di diverso dai file del mondo è il suo **ramo**: va intero al server a ogni commit (`ramo`, con l'hash della
  versione del mondo di ogni file), che lo tiene da parte, lo rimanda nel `welcome` del master e lo scrive su disco
  (`refs/heads/rami/master`, senza toccare la cartella di lavoro; `writeBranch`/`readBranch`/`mergeBranch` in `universeStore.ts`).
  I giocatori non lo vedono finché il master non **pubblica** («Pubblica (n)» nell'editor o nei commit della console, `kernel.publisher`):
  `kernel.publish` valida, applica e committa sul principale (se il mondo si rompe, torna com'era); sui file cambiati anche dal mondo
  vince il master e il registro lo dice; su disco il ramo si fonde (`merge -s ours`) e sparisce. Il Concilio committa sul principale.
  I file del mondo che cambiano arrivano a ogni client a 10 Hz (`file`; ai giocatori `playerChanges`) e lo specchio li committa, tranne
  quelli del ramo del master. `R` del master riporta il ramo all'ultimo valido (o a un commit dello specchio); il mondo resta com'è.
  Il master prova da solo ciò che il suo client disegna (modelli, aspetto, terreni, corona, cammino): la logica del mondo gira sul server.
  Il Concilio sul ramo (ADR-0069, T42e): ciò che il master chiede al Referente e alle squadre nella corona (`talkToAgent` dello specchio →
  `agente`) gira sul server, una richiesta alla volta, in un kernel del ramo (`kernel.branchKernel`: file del mondo più il ramo, stessi modelli,
  il master che agisce e paga); ciò che vi si committa entra nel ramo e arriva al master (`ramo`), da pubblicare come l'editor.
  Le rune chieste al Referente (ADR-0070, T42f): l'incarico `runa` (`askedRunes` in `runes.ts`: ogni token che una runa può portare,
  al più 12, mai `concilio`) dà al master le rune nel mondo (`as(master, grantRunes)`), non sul ramo; in singola il Referente non dà rune.
- **Parole e doni tra viandanti** (ADR-0071, T43a): nel menu di un altro viandante (`kernel.otherWanderer`: il registro o l'entità `remote`
  dello specchio) «Parla» e «Dai <cosa>» per ogni tasca della barra rapida (`dai:<tasca>`). `dici {viandante, testo}` → `sayTo`: il fumetto
  di chi parla, a chi è entro `HEAR` (8) caselle, senza filtro della quarta parete; `dai {viandante, slot, quanti}` → `giveTo`: entro `GIVE_REACH`
  (3) caselle, dove andrebbe raccogliendolo, una borsa intera in una tasca vuota, la frase dimentica le rune date. Chi riceve lo sa
  (`wanderer:said`/`wanderer:gave` → `notices` nell'`update`; la chat aperta con chi parla, `ui:heard`). Uno scambio sono due doni.
  Una cosa coi suoi dati (ADR-0467) passa intera, con l'olio che ha; al client va solo ciò che il suo modulo mostra (`show`: una barra, una parola), mai i dati, e di ciò che porta un altro nemmeno quello.
- **I contenitori** (ADR-0467): ciò che c'è dentro va solo a chi lo apre, nella risposta (`boxSeen`), come una borsa (`shownInventory`). Di uno chiuso dal suo modulo (`world.lock`) il server non prende, non mette e non dice niente;
  chi lo aveva davanti lo sa dall'aspetto dell'entità (`container.locked`), e la sua finestra si chiude.
- **«Altro…» e PvP tra viandanti** (ADR-0073, T43b): «Altro…» su un altro viandante solo se `partita.altroTraGiocatori` (`freeOnWanderer`,
  messaggio `altro {viandante, testo}`, entro `GIVE_REACH`), giudicato come su un individuo (`ActionContext.between`); il server applica gli effetti
  sul suo corpo (`touchWanderer`: bisogni, scudo, stati come lui; `spingi` sul suo tappeto, `wanderer:pushed` azzera il suo credito di passo); ciò che
  ferisce (`unharmed`: bisogni che scendono, `spingi`, `fuoco`, `togli_stato`, stati che rallentano) solo con `partita.pvp`; sul master solo `messaggio`.
  Chi lo subisce lo sa (`wanderer:acted` → avviso `altro`).
- **Il profilo del viandante** (ADR-0074, T44a): `Profile {nome, seme, tinta, presentazione}` in `world/players/<id>.json`; `repairProfile`
  (`wanderers.ts`) lo ripara (nome di 2-24 caratteri e non simile a individui o viandanti, altrimenti un nome libero dell'elenco del kernel, `freshName`, o «Viandante» se è finito, ADR-0346; seme tra quelli della classe;
  mantello né scuro né chiaro né grigio; 4 righe) e `kernel.setProfile` lo fa nome e aspetto (`dressWanderer`). `entra {profilo}` e `profilo`
  nel protocollo, il `welcome`/`result` dicono il profilo riparato e `repaired`; agli altri con `OtherView` (+ `introduction`, «Chi è» nel
  menu). Il Narratore riceve la presentazione come affermazione del viandante. Il client lo tiene in `localStorage` sotto `rune:profilo:<universo>:<id>` (T44c); un profilo già salvato sul server non lo
  sostituisce quello che il client porta entrando, solo il messaggio `profilo`. `P` apre il pannello
  (`src/ui/profile.ts`, una foto del modello per seme).
- **Morte e ricollegamento in multigiocatore** (ADR-0076, T43c): a salute zero un giocatore (mai il master: `mortalDies`) muore sul server con la
  punizione della partita (`continueAfterDeath(id, cause)` concatenata da `die` come lui, senza alzare `dead` né fermare gli altri; `wanderer:died` →
  avviso `morte` con `perso` e `dove`, il client mostra la schermata della morte, `ui:died`, e riparte dove il verdetto dice). `world/players/<id>.json` salva anche `pos {x, y}`: chi esce e rientra ritrova
  posizione, inventario, frase, stati, carte e legami.
- **Il master in god mode** (ADR-0065, T42a): in multigiocatore il master (`game.master`, fisso come la partita) è un dio
  (`godMode`): dopo i sistemi di ogni tick `keepGods` gli rimette i bisogni pieni (non il mana), la morte annunciata da Lua passa da
  `spareGods` (muore solo un giocatore), `applyEffects` sul suo corpo da parte di un altro lascia passare solo `messaggio`. Gli altri
  lo vedono solo nel mondo (`inWorld`: sul suo tappeto, dentro il cerchio, non in un interno); uscito con la runa del Concilio è `partiti`.
- **I giocatori dalla corona** (ADR-0067, T42c): al master il server manda l'elenco dei giocatori collegati (`giocatori`, solo a lui);
  `kernel.players()` (lo specchio: `kernel.connected`; il server: il registro) li mette nel tavolo della situazione (operazioni `giocatore`,
  viola, con «Segui» nel pannello) e nell'atlante. `segui {id}` fa mandare al master ciò che è attorno al giocatore (`Client.watch`);
  `kernel.follow`, `watching`, `watched()`: il renderer (`Renderer.offset()`) mette il giocatore al centro, nasconde corona e viandante
  del master, che resta nello studio; Esc o «Torna» sull'insegna (`#watch`, `master.ts`) la lasciano.
- **Le porte vere, tra molti** (ADR-0393, T726, V-059): il client dice solo la casella della porta (`tile` con `_door`, `DOOR_ACTION`);
  il server cerca la porta di un complesso che il viandante raggiunge lì (`useDoorAt`, `doorNear`) e la gira sul suo mondo, mai su un corpo
  dove l'anta va; al più `LIMITS.doorRate` (2) al secondo e 6 di fila. Lo stato esce con la forma (`FormView.doors`, solo chiavi che si
  leggono, `readFlips`); lo specchio gira la porta subito (`turnDoorHere`) e torna a quella del server se il server dice di no; il portinaio
  e le persone girano le porte solo sul server.
- **I mobili che si spostano, tra molti** (ADR-0168, T292): la presa viaggia in `action` (`prendi`), la posa in `tile` (`_posa`) o in
  `item` (`put_down`; il client sottile manda F così), con il raggio del server e nei messaggi che ci sono, al più `LIMITS.moveRate` (4) al
  secondo e 8 di fila (ogni posa rifà le vie attorno: qualche millisecondo). Due che prendono la stessa
  cosa nello stesso momento: il server fa l'una (`takeThing` è un passo solo), l'altra trova che non c'è più (`outOfReach`); per tutti
  sparisce con l'aggiornamento dopo (`gone`). Di una cosa portata a chi la porta esce solo il seme del suo aspetto (`shownInventory`:
  origine e stato restano sul server), agli altri `OtherView.heldSeed` accanto a `held`, letto solo se è un intero. Il manifest dice
  `takeable` anche ai client (`MANIFEST_FIELDS`): il menu del kernel specchio offre «Prendi».
- **Ciò che si indossa, tra molti** (ADR-0180, T290): il messaggio `item` con l'operazione `wear` (`Kernel.wearSlot` sul server), che il
  client sottile fa subito anche da sé, come `wield` (anche «Usa» e il doppio clic su un capo: `useSlot` lo manda come `wear`); il proprio
  inventario arriva intero in `MyState`, i segni `worn` compresi. Agli altri `OtherView.worn` porta zona → id dei capi (`wornItems`, letti
  come li legge il kernel; dell'inventario nient'altro, regola 8f), il client sottile li mette in `remote.worn` (`readWorn`: solo le tre
  zone, testi tagliati) e ne fa il corpo con i suoi file. Gli individui (ADR-0181, T353): `EntityView.worn` porta zona → id dei capi di
  un'entità con segni nell'inventario (`wornItems`; dell'inventario nient'altro), il client sottile lo mette nel componente `worn` dello
  specchio (`readWorn`), che `wornBy` legge dopo `remote.worn` e prima dei segni; se ne va con il prossimo `update` senza segni.
- **Il veicolo tra molti** (ADR-0232, T442): il server porta sul ponte anche chi gioca da un suo client; ai client la posa del veicolo a elenco
  (`EntityView.vehicle`), che lo specchio porta avanti invece di inseguirla; il passo sul ponte nel riferimento del veicolo (`step.on`); gli altri
  a bordo dove stanno sul ponte (`OtherView.on`, `lx`, `ly`); timone, ancora e «Tuffati» dal menu dello specchio; le parole del mondo a un viandante
  fuori dai suoi messaggi con l'avviso `world`, il posto che il mondo gli dà con una correzione subito (`wanderer:pushed`). Il resto → `#veicoli`.
- **Gli eventi in ascolto tra molti** (ADR-0421, T773; → [`contratto.md`](contratto.md#gli-eventi)): gli eventi che i moduli ascoltano sono del
  server; uno specchio non ne dice e non ne sente, e nessun campo nuovo arriva a un client. Un evento che un viandante ha causato si sente
  come lui (`as`), e `world.say` dentro `on_event` gli arriva fuori da ogni suo messaggio con lo stesso avviso `world` (`Kernel.tell` →
  `wanderer:told`): sul suo client e su nessun altro. Prima le parole di un modulo dette fuori da un'azione non arrivavano a nessuno.
- **Chi viaggia in piedi, col ritardo vero** (ADR-0416, T767): il server dice al viandante anche dove lo ha sul pianale (`Me.on`, `lx`, `ly`) e il
  client si confronta lì (`ThinClient.carried`), non nel mondo, dove il treno corre e l'ultimo passo letto resta sulla banchina. Con dei passi in
  viaggio vale il passo letto o l'ultima correzione (`corrected`), senza dov'è adesso; chi è su un pianale si confronta a ogni fotogramma con
  l'ultima parola del server (`lastSaid`), che di chi è rimasto a terra fermo non dice più niente. Nello specchio chi sta su un pianale è di quello
  finché ne ha il pavimento sotto (`Kernel.underfoot`), e un altro veicolo non lo ferma (`carryAboard`): dopo un silenzio le carrozze balzano dov'è
  il treno una alla volta, la prima dov'è ancora la vicina; il balzo muove il tappeto, mai il corpo fuori dal cerchio (`shiftWanderer`). Il banco col ritardo: `tests/ritardo.ts`, `tests/ritardo-pianale.test.ts`; ciò che si
  muove in molti si prova anche lì, perché con `fakeLink` server e client vanno allo stesso passo.
- **Il salto e l'arrampicata tra molti** (ADR-0252, T477, V-047): lo specchio del client salta e si arrampica da sé, come da soli, e lo
  dice al server: il salto col messaggio `jump {dx, dy}` (la direzione dei tasti o del verso, senza risposta), l'arrampicata col messaggio
  `tile` e l'azione `_climb` (l'esito dice se è stata fatta). Il server li rifà sul suo mondo come quel viandante (`SessionServer.leap`,
  `Kernel.jump(dir)`, `climbTo`): le sue regole, i mezzi che il viandante ha lì, la zona del viandante (`inSim`, non quella del kernel); porta
  il corpo spostando il tappeto del viandante (`carryBody`, mai verso la corona), e finché lo porta (`carriedBody`) non prende passi: tiene
  l'ultimo detto (`Client.claim`) e, atterrato, corregge se il client è altrove (`landed`). Lo specchio non manda passi mentre porta il corpo;
  un salto rifiutato ha una correzione, un'arrampicata rifiutata un esito falso e lo specchio la toglie (il corpo dove era). Gli altri vedono
  chi salta o si arrampica scivolare dove il server lo ha, senza l'arco né la parete (niente di nuovo sul filo). «Tuffati» resta.
- **Immergersi tra molti** (ADR-0323, T481, V-055): lo specchio si immerge e risale da sé, come da soli, e lo chiede al server col messaggio
  `tile` e le azioni `_dive` e `_surface` sulla sua casella (l'esito dice se è stata fatta; un'immersione rifiutata, lo specchio la toglie). Il
  server la rifà sul suo mondo come quel viandante (`Kernel.dive`, `surface`), tiene la profondità (`dive`), il fiato e la portata: ogni messaggio
  su una cosa del fondo passa da `acrossTheSurface` in `outOfReach`. Chi si immerge cammina intanto, i passi controllati come in superficie (non è
  «portato»). Agli altri va solo quanto è sotto (`OtherView.dive`, a livelli, `readDive`) e lo specchio li disegna lì; il bisogno `oxygen` che il
  server toglie a immersione finita lo specchio lo toglie anche lui.
- **Chi non sta sul suolo si vede alla sua quota** (ADR-0404): di un altro viandante il server dice anche l'altezza dei piedi quando
  non stanno sul suolo della sua casella (`OtherView.z`, a sedicesimi di casella, oltre `FEET_SLACK`: in una galleria sotto la via, in una
  cantina, a un piano, su un impalcato; mai per chi è portato o si immerge, che hanno il loro campo). Lo specchio la legge senza fidarsi
  (`readFeet`: un numero entro `FEET_LIMIT`), la mette nei piedi di quel viandante, che `settleHeights` tiene sul pavimento più vicino, e
  lo riporta sul suolo quando il server non la dice più. Prima lo specchio lo disegnava in strada, sopra la galleria in cui camminava.
- **Chi si siede e chi si sdraia** (ADR-0451, T832, V-081): il server mette sul posto, ogni specchio mostra. Con `carrier` (e il suo segno `seat`) esce `posture` (`kind`, `up`,
  `long`; per terra anche `yaw` e `slide`: `postureSeen`, elenco chiuso, in `MOVE_FIELDS`), nelle viste delle entità, degli altri viandanti, nella propria e nella
  correzione; lo specchio la legge con `sanePosture`, ricava i posti dalle stesse forme (`seatsAt`, chi c'è compreso) e quindi lo stesso menu. «Siediti» è un messaggio
  d'azione come gli altri, controllato dal server; una direzione premuta da seduti va col messaggio `keys` (chi è giù non cammina da sé) e il server rialza. → [`pose.md`](pose.md)
- **L'universo privato** (ADR-0194, T366; ADR-0188 punto 2): gli ospiti e gli inviti di un universo di molti stanno fuori dall'universo,
  `universes/.campaign/<nome>.json` (`CampaignArchive` in `server/campaign.ts`: `private`, `guests` per id, `invites` per impronta SHA-256 del
  token), scritto intero sotto un lucchetto fra processi (`server/lockedFile.ts`); un file illeggibile vale privato e senza ospiti; un universo
  che nasce con un nome e un clone nascono pubblici. **Chi lo vede** (`letsIn`): il mondo, il master (mai un anonimo), gli ospiti (anche anonimi).
  A chiunque altro non esiste: lo store risponde come per un nome senza universo (`{ exists: false }` allo snapshot e a `carte`, «solo da questa
  macchina» al resto), `/api/universe` non lo elenca (a chi lo vede lo dice in `invite`), `/api/session` non dice mai un universo privato,
  `kin`, `bring`, `/api/viandante`, `/api/crediti` e il `from` di una carta fatta a mano lo saltano. **L'ingresso**: `admit` rifiuta chi non è
  master né ospite («questo mondo è su invito») prima di `open`; il mondo sa solo se è privato (`WorldOpen.private`, `setPrivate` fra le
  `WorldCalls`, `kernel.privateWorld`, che fa pagare al master un ospite anonimo, ADR-0188), mai chi sono gli ospiti; il server tiene chi ha
  ammesso (`wanderersIn`) e chiude i socket di chi è tolto (`expelFrom`). **La rotta** `/api/universe/<nome>/guests` (`guestsAnswer`): `GET`
  la lista e gli inviti vivi (per nome, l'inizio dell'impronta; mai un token); `POST` `{op:'private', value}` (diventando privato chi è nel
  mondo resta come ospite), `{op:'add', id, note?}`, `{op:'invite', days?, uses?, note?}` (7 giorni e un uso se non detto, il token **una
  volta** nella risposta); `DELETE` `{guest}` (chiude i suoi socket; un'identità nata da un invito di quell'universo è revocata) o `{invite}`;
  solo il master, mai il mondo, JSON di al più 4 KiB, `CAMPAIGN_LIMITS`. **L'invito si usa** con `POST {op:'redeem', invite}`, aperto a tutti,
  prima di leggere l'universo: con un account aggiunge l'account agli ospiti (l'invito non è un'identità), un ospite già dentro non lo spende,
  le stesse parole per un token mai esistito, speso o scaduto. Il link è `/?universo=<nome>#invito=<token>`: il frammento non arriva a nessun
  server, la pagina lo toglie dall'indirizzo (`takeFromAddress`) e lo usa (`redeemInvite` in `src/session/login.ts`) prima dello snapshot; uno
  snapshot che non c'è si rilegge come chi è già collegato (`signedIn`, senza chiedere) o, senza account, come il viandante della scheda (T377: prima il master non entrava nel suo universo privato su un server senza account); se non c'è nemmeno così, con gli account da un'altra macchina
  (o su un server a inviti) la pagina dice che non c'è o è su invito. Nella console del master, scheda «Universo», la
  sezione «Ospiti e inviti» (`Console.guests` → `UniverseClient.guests`): privato o pubblico, ospiti con «Togli» a due clic, inviti con
  «Revoca», «Aggiungi ospite», «Crea invito» col link mostrato una volta. Nel sito le stesse cose dalla pagina della sessione (ADR-0202, `#sito`),
  e l'hub delle sessioni mostra «SU INVITO» gli universi privati al master e agli ospiti, gli unici a cui l'elenco li dice.
- **L'atmosfera dei luoghi attorno** (T774, ADR-0427, V-069): `ambient` in `welcome` e in `update`, allo stesso passo del vento (`WIND_VIEW.hz`) e solo quando cambia:
  `looks`, ogni aspetto una volta, e `at`, quale ha ogni luogo entro la vista più un luogo; `null` quando non ce n'è più. Il server la fa con
  `Kernel.ambientViewAt` attorno a chi il client segue; il client la legge con `readAmbientView` e lo specchio la tiene (`applyAmbient`). Mai il modulo, la
  fine, la regione. Uno specchio non chiede: `world.ambient_set` lì risponde `false`.
- **I suoni e gli effetti dei moduli** (T784, ADR-0439, V-077): `cues` in `update` (mai in `welcome`), ciò che i moduli hanno fatto sentire e vedere entro 24 caselle da chi il client segue
  dall'aggiornamento prima, al più 16 (`WorldCue`): un suono con programma, seme e punto; un effetto con tipo, punto, colore, misura e secondi. Una volta sola: ciò che un client
  perde è perso. Mai il modulo. Il client li legge con `readCues` (`Kernel.applyCues`) e li ridice sul bus dello specchio, dove la pagina li sente come da soli; quanti lampi se ne
  mostrano lo decide lui (`cueSeen`). Uno specchio non chiede: `world.sound` lì risponde `false`.
- **Riepilogo multigiocatore, messaggi, impugnati, indossati e vento**: kernel sul server, client sottile, luoghi nuovi, file del giocatore, ramo del master, god mode, il salto e l'arrampicata fatti dal server (il messaggio `jump`, `tile` con `_climb`: lo specchio li prevede, il server li rifà sul suo mondo, porta il corpo e non prende passi finché non atterra, ADR-0252, V-047), doni, PvP, profilo, morte; il pannello aperto di ogni viandante in `update.panel` (a elenco, regola 8f, ADR-0430) e i tasti di ogni viandante (`keys`, `world.wanderers()`, `input.held(azione, id)`, ADR-0139), le pressioni e la mira (`keys.pressed`, `keys.aim`, mai agli altri, ADR-0433); i messaggi e i loro campi in inglese dal contratto 0.5 (`join`, `step`, `welcome`, `update`, `result`…, ADR-0163); ciò che un altro viandante impugna (`OtherView.held`, a elenco, ADR-0167) e indossa (`OtherView.worn`, zona → id, e l'operazione `wear`, ADR-0180); ciò che un individuo indossa (`EntityView.worn`, zona → id, il componente `worn` dello specchio, ADR-0181); di una cosa del mondo portata esce solo il seme del suo aspetto (`shownInventory`, `OtherView.heldSeed`, ADR-0168); degli automi esce solo il vento grossolano (`update.wind`, `WindView`, al più due volte al secondo del mondo, ADR-0255, V-049)
- **L'universo privato**: ospiti e inviti in `universes/.campaign/`, la rotta `guests` del master, l'invito nel frammento del link usato con `redeem` prima di leggere l'universo, `admit`, a un estraneo non esiste, la console «Ospiti e inviti», ADR-0194

## Le sedi delle reti sul filo (T730, ADR-0396)

Un luogo con le sedi delle reti arriva al client sottile com'è sul server: i terreni delle sedi sono fra le sue caselle (`ChunkView.tiles`) e
le loro quote in `ChunkView.pins` (casella → livello, lette senza fidarsi con `readPins`: indici del luogo, livelli entro ciò che una sede
può avere). Il client non calcola niente: né il grafo né il distretto girano su uno specchio (`Kernel.netsWorld` è falso), e la firma del
piano (`nets`) non esce dal server. Dettagli in [`reti-del-mondo.md`](reti-del-mondo.md#la-sede-nei-luoghi).

**I cantieri sulla terra vista** (T733, ADR-0403): li decide e li fa avanzare il mondo (`pumpWorks`, mai uno specchio); al client arrivano le
caselle del luogo com'è a quella fase e le **transenne** in `ChunkView.site` (le caselle dove ne sta una, lette senza fidarsi con
`readSite`: indici del luogo, al più tutte), un muro a terra per il suo corpo come per quello del server. La revisione del piano (`works`),
il rilievo e il registro dei cantieri (`world/nets.json`) non escono dal server. La fase di un luogo aspetta finché un viandante sta sulla
sua fascia, e chi rientra su un luogo rivisto dopo il suo salvataggio va sulla rete del luogo
([`reti-del-mondo.md`](reti-del-mondo.md#la-terra-vista-e-i-cantieri)).
