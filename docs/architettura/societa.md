# Società, NPC, personaggi

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **L'NPC come oggetto** (T327, ADR-0166; il progetto in `docs/design/comportamento-npc.md` §10): tutto ciò che segue vive in
  `src/kernel/npc/`, dietro una facciata, la classe `Npc` (`npc/index.ts`), che ne possiede lo stato (le imprese in memoria, la cache
  dei mestieri e delle vie, le schede che si scrivono, le battute in coda, i saluti, la fase delle trame e della maturazione, la
  contabilità del giorno) e vede il mondo solo dalla porta `NpcHost` (`npc/host.ts`: l'ECS, i file e i commit, i luoghi e le
  collisioni, i viandanti, il tavolo del Concilio, a elenco). Il kernel ha un campo, `npc`, e chiama solo la facciata: `npc.tick()`
  dove era la società, `reset` quando i file si rileggono, `venturesToSave` al salvataggio, `returnToPlace` e `onReturn` quando un
  luogo si stende, `forgetWays` quando cambia il terreno sotto le vie, `buildingFell`, e le cinque primitive dell'Host (`world.path`,
  `find_tile`, `act`, `venture`, `venture_bring`); l'API di prima (`talk`, `quests`, `ventures`, `ensureIdentity`…) resta sul kernel,
  una chiamata ciascuna. Restano del kernel l'orologio (`day`, `DAY_SECONDS`), la stesura delle strutture (`spawnPlannedHouse`,
  `spawnLot`), ciò che sa un locale (`worldFacts`), lo studio dei personaggi. Dentro, le parti in una direzione sola: la facciata →
  `talk.ts` (dialoghi, `npc.reply`, `npc.dialogue`) → `stories.ts` (trame e missioni) → `people.ts` (chi sono: `npc.individuate`,
  `npc.sheet`, ricordi, legami, specie, nascite, le revisioni dell'avvio), `places.ts` (dove vanno, `findTile`, la via con la cache),
  `speech.ts` (le battute a tempo); `worksites.ts` (le imprese al lavoro, il pannello) → `people.ts`, `trades.ts` (i programmi, il
  deposito, `world.act`, ciò che matura) → `places.ts`; `away.ts` (fuori vista) → `worksites.ts`, `trades.ts`; tutte → i dati
  (`society.ts`, `plots.ts`, `jobs.ts`, `ventures.ts`, `route.ts`, puri), `societydata.ts` e la porta. Da fuori si importano solo due facce: `npc/index.ts`
  (il comportamento: il kernel) e `npc/model.ts` (i dati e le loro parole: il grafo, le carte, il sito, il rendering, gli agenti che
  scrivono persone); dentro, niente kernel, viandanti, sessione, rendering, UI, suono, server: l'id di un viandante sta in
  `wandererIds.ts`, che leggono le persone e i viandanti (il ciclo `society` ⇄ `wanderers` non c'è più). Lo dice
  `tests/npc-architecture.test.ts`, che legge gli import del prodotto (`src/`, `server/`, `site/`, `tools/`); test e laboratorio
  possono aprire l'interno per provare un pezzo. Un comportamento nuovo (i mestieri del Narratore, i bivi, le vite lunghe) è una
  parte nuova di `npc/` con una voce della facciata, non un metodo del kernel.
- **Le tabelle della gente nei dati (`world.society`)** (T790, ADR-0425; `universe/modules/world.society/manifest.json`, schema e validatore in
  `src/kernel/societydata.ts`): un modulo di base (`kind: "data"`, senza `origin`, registrato in `MANIFEST_FIELDS.society` con `societyErrors`)
  che porta fuori dal kernel le parole per lingua (`it`, `en`, `fr`, `es`: attività, 22 legami, tratti, filler e pool dei nomi, regole di genere,
  stadi della vita, neonati, modelli di eventi e cronaca, letti/campi/botteghe, verbi umani e particelle delle trame, testi di imprese e bivi,
  routine predefinite), le costanti delle vite lunghe (`life`), le fasi e gli oggetti della casa, i ruoli e le regole delle imprese (`ventures`),
  le inclinazioni e i bivi predefiniti (`forks`). Mai espressioni regolari nei dati (`societyErrors` rifiuta metacaratteri negli elenchi di parole);
  se il modulo manca o è guasto il kernel ripiega sul seme impacchettato (`SEED_SOCIETY`) mentre `seedFaults` segnala `seed:world.society`.
  La porta `NpcHost` passa `society()` e la giornata vera `daySeconds()` (usata da `forks.ts`, `away.ts` e `ventures.ts` al posto di 600 s fissi);
  `npc/life.ts` non legge `e.text` come dato (metadati in `WeakMap` + ripiego su registro/pool); `readPeopleView` mette in cache il parsing di
  `world/people.json` per testo invariato (`readPeople` copia dalla cache senza rifare `JSON.parse`) e `People.individualOf` legge una mappa O(1).
  La parità sulle sei copie (calendario 90 giorni, abiti, bivi, imprese da regole, fuori vista) e la prova sulla giornata da 900 s si verificano
  con `lab/scripts/societa-registra.ts`.
- **La politica del giorno nel seme (`world.calendar`)** (T792, ADR-0429; `universe/modules/world.calendar/`): il calendario delle vite e le
  regole giornaliere delle imprese (casa comune e raccolto; la ricostruzione di un edificio crollato resta immediata) separano calcolo dei
  candidati ed esecuzione (nel kernel, K1 e K3) dalla scelta (nel seme). Una volta al giorno il kernel calcola i candidati validi e non visti
  (`calendarCandidates` in `npc/life.ts`; `house` e `harvest` in `npc/worksites.ts`) e li offre con gli eventi `life:day` e `ventures:day`
  (token a uso singolo, fino a `LUA_LIMITS.offers.candidates` candidati entro 1 900 byte, senza parole di viandanti né ricordi). Il modulo di
  base `world.calendar` (`kind: "data"`, senza `origin`, ordine 80) risponde con `world.choose(offer, choice)` (allargata da `world.day_choose`
  in T791, ADR-0431) — interrogando il Concilio via `council.ask("choose", …)` quando `scripts > 0` e almeno due candidati di `life:day`
  passano, altrimenti con la regola deterministica del giorno — e il kernel scrive `world/life.json`, `world/people.json` e
  `world/ventures.json`, toglie i corpi, committa e chiede `npc.life`. Se nessun modulo ascolta, se tace o fallisce, o se `council.ask` supera
  `LUA_LIMITS.offers.timeout` (15 s del mondo), vale la scelta del kernel; una scelta fuori dai candidati o da un non ascoltatore è rifiutata,
  e alla risposta asincrona il kernel ricontrolla vivi, non consumati e fuori vista (`tests/politica-giorno.test.ts`,
  `tests/sicurezza/politica-giorno.test.ts`, con la prova di un modulo alternativo di marinai).
- **Gli abiti e la via del seme dei bivi in Lua (`world.outfits`, `world.forks`)** (T791, ADR-0431; `universe/modules/world.outfits/`,
  `universe/modules/world.forks/`): lo stesso modello offerta-scelta (`world.choose(offer, choice)`, tetti in `LUA_LIMITS.offers`) regge gli
  abiti per mestiere e la via del seme dei bivi. Quando un individuo si veste (`People.chooseOutfitFor`), il kernel prepara i capi validi per
  zona (`fitDressPayload`, fino a `LUA_LIMITS.offers.garments` 48 capi entro 1 900 byte, dando precedenza ai `wears` e ai capi del mestiere) ed
  emette `people:dress` con consegna sincrona (`deliverOfferNow`): `world.outfits` (`kind: "data"`, senza `origin`, ordine 80) legge nome,
  descrizione e tag dei capi via `items.def(id)` (che espone `description` in copia piana), estrae le radici del mestiere e sceglie con
  `hash_str(who .. "|" .. zone)` come `outfitOf`; il kernel controlla ogni zona e capo contro i soli offerti e applica `dressInventory`. A un
  bivio (`Forks.decide`), il kernel mappa una sola volta il fallimento in `forkKind` (`npc/jobs.ts`; `sys.work` non duplica più la mappa e
  passa `failed:*`, e un fallimento fuori dai bivi del programma avanza senza contare un bivio), filtra le opzioni fattibili ed emette
  `people:fork` (`{ offer, who, job?, kind, item?, day, phase, step, options, traits, draw }`, mai ricordi, schede né parole di viandanti):
  `world.forks` (`kind: "data"`, senza `origin`, ordine 80) pesa le opzioni sui tratti ed estrae su `data.draw` come `seedFork`, rispondendo
  con `world.choose(offer, option)`. La scelta del modulo fa da pavimento anche alla via dei modelli (`npc.decide`, `npc.choose` di Jev); se
  un modulo manca, tace o fallisce valgono `outfitOf` e `seedFork` del kernel e `seedFaults` segnala `seed:world.outfits` / `seed:world.forks`.
  Parità a 0 differenze sulle sei copie (`lab/scripts/societa-registra.ts`), modulo alternativo (`prova.gilda`), misura del costo a bivio e
  sicurezza V-073 in `tests/abiti-bivi-lua.test.ts` e `tests/sicurezza/abiti-bivi.test.ts`.
- **Il confine della gente del mondo: ciò che resta nel kernel e perché** (T793; [`confine.md`](confine.md)): chiusa la Tappa B (dati in
  `world.society`, politica del giorno in `world.calendar`, abiti e via del seme dei bivi in `world.outfits` e `world.forks`), il resto di
  `src/kernel/npc/` resta nel kernel per le ragioni di ADR-0415:
  - *Facciata, porta e battito* (`index.ts`, `host.ts`, `model.ts`): il battito delle routine e `workTick` girano in TypeScript per budget
    (K3: in Lua gli attraversamenti dell'Host per ogni abitante costerebbero mille volte tanto); `model.ts` è la faccia dei tipi letta da
    sedici file fuori da `npc/`.
  - *Validatori e formati* (`society.ts`, `plots.ts`, `jobs.ts`, `ventures.ts`, `reserve.ts`, `life.ts → settleReflection`): `repairSociety`,
    `reviewPlot`, `validateJobProgram`, `validateVenturePlan`, `reserveErrors` e `settleReflection` sono la regola 2 (K2): in un modulo
    riscrivibile dal Concilio si indebolirebbero; i formati `world/people.json`, `plots.json`, `ventures.json` e `life.json` hanno
    migrazioni e lettori nel resto del kernel (grafo, carte, promesse, sessione).
  - *Modelli, crediti e commit* (`people.ts`, `talk.ts`, `stories.ts`, `lifetimes.ts`, `forks.ts`, `jobDirector.ts`, `ventureplans.ts`):
    individuazione, schede, dialoghi, trame, racconti, riflessioni, bivi coi modelli (`npc.decide`, `npc.choose`), mestieri e imprese del
    Narratore sono asincroni, decidono chi paga (`comune` o `chi`), tolgono corpi e committano con `commitContent` (K1, regole 6, 8f, 8i).
  - *Pathfinding, candidati, stadi e fuori vista* (`route.ts`, `places.ts`, `worksites.ts`, `away.ts`, `trades.ts`, `speech.ts`): `world.path`
    (A* con cache), il calcolo dei candidati validi e non visti del giorno, la posa a stadi e la sincronizzazione dei piani prima che Lua li
    veda (`returnToPlace`, K4), la contabilità serale fuori vista (`awayTick`), la maturazione (`matureTick`) e la coda delle battute (K3).
  - *Ripieghi deterministici* (`SEED_SOCIETY`, `outfits.ts → outfitOf`, `forks.ts → seedFork`, `life.ts → calendarDay`, regole di default di
    `worksites.ts`): restano come pavimento (K2/K4) se un modulo di base manca, tace o fallisce (`seed:<modulo>`), garantendo continuità e
    parità sui salvataggi di prima.
  **Componenti condivisi con Lua**: `tests/npc-architecture.test.ts` controlla, oltre agli import delle due facce e all'assenza di cicli, che
  ogni componente ECS toccato da `src/kernel/npc/` e letto o scritto da un modulo del seme (in `logic.lua` o nei campi `field`/`ink`/`paper`
  dei pannelli `ui`) sia dichiarato in `LUA_COMPONENTS` (`src/kernel/contract.ts`) con i propri campi: `activity`, `goal`, `job`, `load`,
  `mind`, `player`, `pos`, `work`, `worksite`. I componenti interni di `npc/` (`identity`, `origin`, `glyph`) restano fuori dal Contratto e
  il test diventa rosso se un modulo ne legge uno non dichiarato.
- **Società** (ADR-0020): `world/people.json`; individui con specie (`persona | animale`, dal tipo) e genere,
  mestiere, famiglia, routine (mattina/giorno/sera/notte → casa/lavoro/piazza/in giro, componente `meta` seguito
  da `sys.wander`). Un legame dice cosa è l'individuo per l'altro, nel suo genere; il validatore della società
  (`repairSociety` in `npc/society.ts`) lo rende possibile per le due specie e simmetrico, un padrone per animale,
  nomi non simili (rinomina anche nelle trame); ripara a ogni aggiunta e all'avvio (`reviewSociety`).
- **Gli abiti degli individui** (ADR-0181, T353): la scheda di `npc.individuate` dice anche cosa indossano (`indossa`: 0–3 capi per testa,
  busto e schiena, i comuni quando vanno bene; un animale niente), nella stessa chiamata di prima; i capi che il mondo non ha entrano con
  `introduceItems` nella stessa chiamata di ciò che portano; la scelta resta in `world/people.json → wears` (`Identity.wearing`). Le zone
  che la scheda lascia nude le veste il **mestiere**, senza chiamate (`outfitOf` in `npc/outfits.ts`, puro, dalla faccia `model.ts`): fra i
  capi del mondo uno il cui nome, descrizione o tag comincia con una radice del mestiere (`tradeStems`: parole di almeno quattro lettere
  tagliate a 4–7, «contadina» e «contadini» una radice sola; `garmentOfTrade`), scelto da un hash del nome e della zona (lo stesso
  individuo sempre uguale, non tutti uguali); un mestiere senza capi non veste. Il seme ha il cappello di paglia (contadini, pastori) e il
  grembiule di cuoio (fabbri, fornai). `People.dress` mette i segni nell'inventario dell'individuo (`dressInventory` in `wearing.ts`: il
  capo nella tasca in cui sta o aggiunto, il segno sulla zona) dopo ogni individuazione, anche di chi è già nel registro (rivisto dopo
  che un luogo è stato lasciato): il renderer li legge come quelli del viandante (`wornBy`), il filo li porta in `EntityView.worn`
  (`#multigiocatore`). La zona la dà la porta (`NpcHost.wornZone`). Gli individui non si cambiano: chi veste è l'individuazione.
- **Il corpo e il passo della gente** (T807, ADR-0434; prima nessuno, nei mondi del Concilio, faceva un passo): chi ha una `persona`, o un `wander`, **non ferma
  nessuno**, nemmeno sé stesso, qualunque cosa dica `physics.solid` del suo manifest (`stopsWalkers` in `src/kernel/body.ts`, letto da `spawnModuleEntity`, da chi posa le
  cose e dall'indice dei solidi), ed è largo al più quanto il viandante (`bodyRadius`, `BODY_R`; una bestia e chi è Grande quanto dicono). Chi non ha un **programma** per il suo
  mestiere va al posto della sua ora **lungo la via** (`npc/walks.ts`: la meta di `sys.wander` è il prossimo punto, chiesto ogni 0,05 s), è arrivato quando la meta è entro 1,3
  caselle senza niente in mezzo (in casa 0,4: non sulla soglia) o si è fermato due secondi il più vicino possibile, e dove nessuna via porta (`state === 'lost'`, T821) `Npc.tick` segna la casella irraggiungibile e passa subito al prossimo impegno non ancora provato della giornata (`identity.routine`, `routineState`; dopo uno stallo fisico `WALK_STUCK`, `walks.blockedDir` scarta le mete il cui primo passo spinge nella stessa direzione bloccata); se nessun impegno ha via, passeggia lì attorno e riprova dopo 20 s (`WALK_AGAIN`). Chi si trova dentro
  qualcosa che gli è calato addosso (una slitta parcheggiata dal piano) ne è messo fuori (`Npc.free`, `Kernel.putOut`: due sguardi a un secondo l'uno dall'altro, anche chi dorme). **I capi
  scelti** si indossano anche a tasche piene: il capo ha un posto suo (`dressInventory`). Il banco è `lab/banco/gente-cammina/`; le prove `tests/gente-cammina.test.ts`.
- **Vita degli NPC** (ADR-0024): attività visibili (`attivita {tipo, ferma}`), dialoghi tra individui,
  ricordi pesati, legami col viandante e figli (effetti `legame ricordo nascita`), trame e missioni
  (`world/plots.json`, diario nell'HUD). Ogni trama passa dal validatore (`reviewPlot` in `npc/plots.ts`): individui che
  esistono, animali da animali, legami del registro, rune del canone, niente quarta parete; ciò che non torna va al
  Narratore con il motivo, all'avvio `reviewPlots` ripara o ritira le trame aperte. Una missione «porta» accettata dà l'oggetto
  solo se è una consegna a un altro («porta questa lettera a Berta», `handsOver`); ciò che va riportato a chi la chiede si trova,
  altrimenti parlargli la compirebbe subito (T501, `tests/missione-porta.test.ts`).
- **Il lavoro** (ADR-0140, T245b; progetto in `docs/design/comportamento-npc.md`): un mestiere con un **programma** (`jobs` di un
  modulo `data`, `job.<trade>/manifest.json`: nomi, posto, i compiti di ogni fase) si abbina per nome, poi per parola
  (`matchJob` in `npc/jobs.ts`); il programma passa dal validatore per riferimento (`validateJobProgram`: comportamenti di un elenco chiuso,
  caselle del terreno, oggetti del registro, durate 5-300 s, al più 6 compiti per fase). A ogni fase del giorno il kernel mette
  all'individuo il componente `job` (`mestiere` fino al contratto 0.4: i compiti della fase in `tasks`, `home`, `square` e `work` da `placeFor` e `findTile`, che non dà mai una casella di un lotto: l'erba sotto una casa non è un pascolo, T281) e non gli sceglie più
  la meta; `sys.work` (seme, ordine 28; `sys.lavoro` prima di T307b) esegue i compiti uno dopo l'altro con lo stato in `work` e ciò che porta in `load`, e
  cammina mettendo `goal` al prossimo punto di `world.path` (A* sulle caselle dei luoghi caricati, `npc/route.ts`, con la cache di `npc/places.ts`), che
  `sys.wander` segue. **Le porte sulla via** (ADR-0393, T726): la via vede ogni porta aperta (`freeAsWay`) e anche la quota del pavimento si legge a porte aperte (`floorAsWay`), se no la soglia di una casa con la cantina si legge alta come il tetto e nessuno entra; chi la cammina apre la porta chiusa
  che ha davanti entro un passo e la richiude dietro di sé appena passato (`DoorKeeper` del kernel, in `doorsTick`: le porte dei complessi e
  quelle di una casa dello Scultore), se nessuno sta sulla sua via (ad aprirsi la ferma solo un viandante: chi sta lì, a dormire o al lavoro, si ritrova accanto all'anta, T807); le vie trovate non cambiano quando una porta gira. **La via va dove va il passo** (T299, ADR-0154): una casella è libera se lo è un corpo al suo centro, e un passo
  fra due caselle libere vale solo se il corpo ci cammina davvero (`stepFree`: senza modelli sulle caselle basta il terreno, altrimenti
  `free` ogni decimo di casella con i piedi sul pavimento, come `stepWanderer`), così un muro sottile sul bordo o il gradino di un modello
  più alto di un passo (una platea, un mobile) non si attraversano; il raggio è di chi chiede (`world.path(x, y, tx, ty, r)`, se no
  quello di un abitante, `ROUTE_BODY`); il punto dato è il più lontano dei due prossimi che si raggiunge dritti da dove si è, ad almeno
  `ROUTE_AHEAD`; una meta che nessuna via raggiunge (il centro di una bottega, un banco nel muro) si raggiunge il più vicino possibile,
  entro `ROUTE_NEAR`; **la via passa dalle porte** che non stanno nel mezzo di una casella (T807, ADR-0434: `Places.doorway`, mezza casella o un quarto di fianco, fino a due
  caselle più in là; chi la cammina si mette in linea e va dritto, `intoLine`), dentro e fuori da una casa piccola va sui punti a un quarto di casella (`HouseWays` di `npc/houses.ts`, tenuti 20 s per casa e separati per piano `SAME_FLOOR` così le scale interne non chiudono le stanze sottostanti, con quota di partenza `fromZ` da `Walks.tick`, T821), e una meta chiusa da ogni parte si scopre dalla meta (`ROUTE_DOUBT`, `ROUTE_POCKET`); quando A* diretto finisce i nodi attorno a un'ansa, `Places.searchWay` prova come tappe intermedie i passaggi noti del mondo (`NpcHost.crossings`: guadi, passerelle, ponti di rete) e cuce i due tratti in una sola via in cache (T821, `MAX_WAY = 180` in `sys.work`); chi è già su una via verso la stessa meta ne prende il resto, le vie impossibili restano in cache negativa (`sealedGoals`, `failedAreas`, contatori interni `Npc.routeStats()` per i banchi, mai esposti a Lua), e i passi provati restano quanto le vie (la cache
  si svuota quando un luogo si carica o si scarica, quando cambia una casella e quando il primo passo di una via non è più libero).
  Senza via `sys.work` fa fallire il compito subito (`failed:no_way`; gli esiti sono `done`, `ongoing`, `failed:<motivo>`, il dominio `esiti-lavoro`) e passa al prossimo: nessuno resta a spingere contro un
  dislivello. `transform` e `gather` cambiano davvero le caselle (`world.set_tile`, quindi `plan.edits`), senza chiamare i
  modelli; al più 12 al lavoro per luogo, chi segue il viandante smette. **Ciò che matura** è del kernel: un terreno con
  `matura {dopo, in}` diventa `in` dopo `dopo` giorni da quando la casella è stata scritta (`plan.days`, il giorno di ogni modifica;
  una modifica senza giorno vale da oggi), a ogni fase del giorno nei luoghi caricati (`matureTick`). Il seme ha il contadino (ara
  `g→m`, semina `m→e`, il seminato matura in grano `u` in un giorno, miete `u→m` con `item.grano`), il boscaiolo (`t→x` con
  `item.ciocco`, la ceppaia ricresce in bosco in tre giorni) e il pescatore (`item.pesce` dalla riva di `w`). Con T245c (ADR-0141) i
  mestieri del seme sono dodici, con i nomi delle sette ambientazioni (pastore, fabbro, oste, mercante, guardia, sacerdote, scrivano,
  cuoco, impiegato in più); `carry` e `take` passano dal **deposito del luogo** (la voce `deposit:<cx>:<cy>` del magazzino di
  `sys.work`, il luogo è `job.chunk`, `placeDeposit`), `produce` consuma `con` e fa un pezzo al banco, `use` chiama l'`on_act`
  di una cosa con l'individuo come chi la usa (`world.act`, solo azioni senza effetti, entro 2,5 caselle). La via vede le forme dei
  modelli (`free`); chi è fermo a meno di tre caselle dalla meta è arrivato, chi è fermo lontano per otto secondi lascia il compito.
- **Nessuno si ferma in mezzo a una strada** (T839, [ADR-0461](../adr/0461-chi-va-da-se-per-le-strade.md)): `Places.placeFor` dà come piazza, campo, lavoro all'aperto e giaciglio una casella fuori dalle strade delle ruote (`NpcHost.wheelsGo`: carreggiata, ciglio, binari in strada), finché nel luogo ce n'è una; chi ci cammina la attraversa come prima.
- **Al coperto quando viene giù forte** (T813, [ADR-0455](../adr/0455-il-tempo-che-fa-e-un-modulo-del-seme.md)): `sys.work` legge `weather_now` di `sys.weather`; chi ora dovrebbe solo stare in piazza (`chat`, o `go` verso `square` per una `chat`: non chi ci porta qualcosa) va a casa e
  aspetta lì (`work.riparo`), e quando smette ricomincia la sua fase; chi lavora continua. Chi non ha un programma resta fuori: la sua giornata la decide `npc/walks.ts`. Che tempo fa
  sopra di loro la gente lo sa: `NpcHost.weatherAt`, una riga in `npc.reply` e `npc.dialogue` (→ [`fisica.md`](fisica.md#il-tempo-che-fa)).
- **Le imprese** (T245d, ADR-0147, `src/kernel/npc/ventures.ts` i dati, `npc/worksites.ts` il lavoro): il lavoro di molti verso un risultato che si vede, in `world/ventures.json`,
  scritto solo dal kernel (in memoria, nel file con il salvataggio come il magazzino; mai ai client; torna indietro con `R`). Il
  **progresso è derivato** da `portati` e `lavorato` (`ventureProgress`: la fase di adesso è la prima con materiali o lavoro che
  mancano; il lavoro conta solo fin dove i materiali lo permettono, `workAllowed`); lo stato si legge (`ventureState`: `active`,
  `waiting` se a nessuno della squadra né ai depositi resta ciò che manca, `stopped` senza squadra, `finished`). Tre **regole del kernel**,
  senza chiamate: un edificio che cade (`breakEntity` di una struttura) si ricostruisce sul suo lotto, che resta vuoto finché l'impresa
  non finisce; un luogo con tre famiglie (gruppi di legami tra chi vi appartiene) più delle sue case e un terreno libero che tiene
  unito il luogo (`freeArea`: caselle di terra fuori dai sentieri e dai lotti, i varchi e le porte ancora collegati) fa una casa comune
  (`commonHouse` del mondo, ADR-0134), che finita sta in piedi come le altre; ogni anno del mondo (`YEAR_DAYS` 24, giorno 16) un luogo
  con almeno quattro caselle di un raccolto seminato (un `gather` di un mestiere su ciò che matura da una casella che un mestiere
  semina) fa il raccolto, che dura al più tre giorni. La **squadra** (`fillTeam`, al più 6, a ogni giorno nuovo): per mestiere, poi per
  vicinanza (lo stesso luogo, poi fino a due luoghi), poi per un'estrazione del seme sul nome; chi non c'è più (non è in `people.json`
  o il suo corpo è stato preso, `consumed`) se ne va e un altro prende il posto. Per chi è in squadra il giorno comincia con
  `build`: `world.venture(id)` dà il passo (`carry` un materiale dal carico o dal deposito del suo luogo, in piazza, al cantiere
  con `world.venture_bring`; `work` fermo al suo posto attorno al cantiere; `gather` per il raccolto) e senza passo si torna al
  mestiere. Il **lavoro lo conta il kernel** guardando chi sta fermo al compito `build` vicino al cantiere (o nel luogo, per un
  raccolto), in secondi del mondo; una fase chiusa è una riga del registro (`impresa.fase`), la fine un ricordo di peso 3 per la squadra.
  Il **pannello** «Il cantiere» (`ui` di `sys.work`): i campi `cantiere.*` sul corpo di ogni viandante, l'impresa più vicina entro 30
  caselle, viaggiano con W (ADR-0139); il pulsante porta dalla borsa ciò che serve, a meno di 6 caselle dal cantiere, e chi è lì lo
  ricorda (peso 2).
- **L'edificio per stadi** (T245e, ADR-0148): il programma della struttura gira una volta; la griglia finita si mostra filtrata per lo
  stadio dell'impresa (`stageGrid` in `src/mj/mesh.ts`, pura: le quote del primo pavimento e della base del tetto dagli strati pieni
  della griglia; 0 niente, 0,2 il piano terra, fino a 0,7 i muri, da 0,9 tutto a luci spente, 1 com'è), con il cantiere attorno (un
  voxel in più per lato: picchetti e corda a 0, impalcature mentre sale). Impronta, pavimenti e piani seguono lo stadio senza il
  cantiere (`groundOf`); le stanze valgono dal tetto. Lo stadio sta nel piano del luogo (`plan.stages` per i lotti, `plan.houses` per
  le case nuove), che il kernel aggiorna quando una fase si chiude (`syncVenturePlan`) e che `settleLots` legge; sul filo va solo
  `struttura.stadio`, e il renderer rifà la mesh dell'istanza (`stagedBody`).
- **Fuori vista** (T245f, ADR-0149): un luogo non caricato non ha Lua; una volta al giorno, quando comincia la sera, il kernel tiene i
  conti (`awayTick`, `npc/away.ts`): un'impresa di un luogo non caricato prende dal deposito ciò che le serve e aggiunge un giorno di lavoro per
  ognuno della squadra (`AWAY_WORK`), i mestieri dei luoghi non caricati e in nessuna impresa portano al deposito del loro luogo ciò
  che portano in un giorno (`dailyProduce`, fino a 60 per oggetto); un orologio spostato in avanti conta una volta. Al **ritorno**
  (`returnToPlace`, prima di posare i lotti) ciò che matura matura per data e il piano prende lo stadio delle imprese, e perde quello che nessuna impresa regge (il piano va su disco prima di `world/ventures.json`: una scheda chiusa in mezzo o `R` non lasciano impalcature per sempre); `plan.visto`
  (quando il luogo è stato lasciato, solo mentre nessuno lo vede) dà a `on_return(luogo, trascorso)` dei moduli quanto è durata
  l'assenza. A mondo fermo il tempo resta fermo (ADR-0114).
- **Il Narratore scrive mestieri e imprese** (T245g, ADR-0339), sulla manopola `lives` (a 0, Cronaca, il mondo non chiede niente da sé):
  un individuo il cui mestiere non ha programma lo mette in coda al **direttore dei mestieri** (`npc/jobDirector.ts`: al più 8 in coda, uno
  alla volta ogni `stretch(180, lives)` secondi del mondo, al più 40 nella vita dell'universo, niente coi modelli locali né su uno
  specchio), che chiede al Narratore `job.program` (`writeJobProgram`): la giornata coi comportamenti del vocabolario chiuso e i codici,
  gli oggetti e i tag che il mondo ha, oppure `same_as`, un programma che c'è già sotto un altro nome. Il kernel lo controlla
  (`validateJobProgram`), lo rimanda una volta col motivo, legge la quarta parete nelle righe `says`, e scrive `modules/job.<id>/`
  (`origin: job.program`; un altro nome in un modulo suo, `readJobAlias`, che `Trades.jobPrograms` aggiunge ai nomi del programma senza
  toccarne il modulo); paga `comune`. Le **imprese del Narratore** (`npc/ventureplans.ts`, `venture.plan`, `planVenture`): da una
  trama aperta i cui individui stanno in un luogo pianificato e caricato (una ogni `stretch(3, lives)` giorni, ogni trama una volta,
  `comune`), dal Referente (incarico `venture`, solo il master, nel luogo nominato o nel più vicino) e dall'effetto `venture` di «Altro…»
  (`start` dove è il viandante, a sue spese, al più ogni cinque minuti del mondo; `stop` e `resume` l'impresa più vicina, `halted`).
  `validateVenturePlan` (puro, `ventures.ts`) vuole materiali che un mestiere del mondo porta (`producibleItems`), ruoli di mestieri
  che esistono, al più 6 fasi e 6 persone; gli stadi li dà il kernel; un edificio nuovo va su terreno libero (`freeArea`) del luogo o di
  uno accanto. `born_from`: `trama:<id>`, `referente`, `azione`. I costi misurati: `lab/banco/mestieri-narratore/misura.md`.
- **I bivi** (T245h, ADR-0341; `npc/forks.ts`, i dati in `npc/jobs.ts`): un compito di un mestiere che fallisce perché manca una cosa
  (`missing:<oggetto>`), la via è chiusa (`blocked`) o il deposito è pieno (`full`) è un **bivio** se il programma lo elenca (`forks`, al
  più 4, ognuno da 1 a 6 opzioni; non detti, `DEFAULT_FORKS`; `[]`, nessuno). Il kernel passa i tipi a `sys.work` in `job.forks`; Lua
  si ferma lì pensoso (`work.fork {reason, step, at}`, posa `chat`) e, se nessuno sceglie entro 30 s, va avanti da sé. Le opzioni sono un
  elenco chiuso (`FORK_OPTIONS`: `continue wait go_home give_up ask_neighbour ask_wanderer buy pray`), ognuna pochi compiti del
  vocabolario scritti dal kernel dopo quello fallito (`forkTasks`; `spot`, il posto di chi si va a chiedere, in `job.spot`); restano solo
  quelle fattibili lì (un vicino entro 15 caselle, un viandante entro 10, la cosa nel deposito). Sceglie il **seme** (`seedFork`: il seme
  dell'universo, il nome, il giorno, la fase, il compito, mai l'orologio, pesato dai tratti con `FORK_LEANING`) a `lives` 0, lontano dai
  viandanti, coi modelli locali e oltre il ritmo; altrimenti chi recita (`npc.decide`, `npcDecide`: l'Attore dalla scheda o il Narratore
  dalla persona, una scelta a `enum` e una battuta), o Jev con l'Attore spento (`npc.choose`, decisione chiusa, il seme come regola). Il
  ritmo: uno alla volta, uno ogni 20 s in tutto il mondo, uno per individuo ogni `forkEvery(lives)` secondi (una fase a 1, un giorno a 0,5),
  al più 2 bivi a fase per individuo; una scelta fuori elenco vale quella del seme. Paga `comune` (il mondo lo fa da sé). Chi va a chiedere
  a un vicino ne riceve una, se la porta (`load`). I costi misurati: `lab/banco/bivi/misura.md` (Narratore) e `misura-attore.md`.
- **Tratti e opinioni** (T245h, ADR-0341): `Individual.traits`, otto assi chiusi da −1 a 1 (`TRAITS`: `courage openness greed loyalty faith
  temper curiosity distrust`, le parole del mondo in `TRAIT_WORDS`), e `opinions`, al più 6 `{about, text, strength 1-3}`, del mondo. Li
  scrive il Narratore in `npc.individuate` (non per gli animali); un asse non detto viene dal seme e dal nome, lieve (`traitsOf`); si
  leggono entro i limiti (`readTraits`, `readOpinions`). Pesano ai bivi, vanno nella scheda (`npcSheet`) e nella sua impronta solo quando
  ci sono (le schede di prima non si riscrivono). Li cambia solo la riflessione (T245i).
- **Le vite lunghe** (T245i, ADR-0343; `npc/lifetimes.ts`, i dati in `npc/life.ts`): la **cronaca** (`Individual.chronicle`, al più 24
  righe `{day, text, weight}`, `addChronicle`) la scrive il kernel senza chiamate: un evento della vita, un bivio (una riga al giorno),
  un'impresa finita; e ciò che un modulo chiede con `world.chronicle` (ADR-0422: controllata, 4 righe all'ora per modulo, del peso più lieve). Il **calendario** (`calendarDay`, puro, una volta al giorno del mondo, `world/life.json`: l'ultimo giorno vissuto,
  da quando durano i legami che guarda, gli ultimi 60 eventi) decide al più **un evento al giorno nell'universo** fra fidanzamenti (due
  adulti liberi dello stesso luogo che non sono niente l'uno all'altra), nozze (dopo 30 giorni di fidanzamento), traslochi (gli sposi che
  non vivono insieme: `livesWith`, la casa e il letto dell'altro; in un altro luogo chi si sposta perde la sua origine ed è atteso là,
  `declared.why: 'move'`), nascite (una coppia sposata da 60 giorni, uno ogni 60, al più 3; il neonato è atteso nel luogo della madre,
  `why: 'birth'`), un mestiere nuovo (un adulto il cui mestiere non ha programma prende quello che il suo luogo chiede: i ruoli delle sue
  imprese aperte, poi un mestiere che nessuno lì fa, `wantedTrades`), la morte naturale di un vecchio (`died`, l'origine presa: il luogo
  non lo fa più; il registro lo tiene) e un'amicizia o una rivalità fra colleghi di tre settimane, dai tratti. Probabilità in
  `LIFE_CHANCE`, estratte dal seme e dal giorno, mai dall'orologio; niente a chi un viandante vede (16 caselle), a chi è legato a un
  viandante come fidanzato o sposo, e niente morti né traslochi a chi è in una trama aperta. **Vicini e colleghi** sono derivati, mai
  scritti (`neighboursOf`: lo stesso luogo; `colleaguesOf`: lo stesso mestiere nello stesso luogo, `tradeStem`, o la stessa impresa
  aperta); il grafo ha `abita` e l'arco `collega` (`GRAPH_BUILD` 6; nel contesto solo i colleghi di chi è chiesto) e dice i morti. A `lives` > 0 il Narratore racconta un evento
  su `lives` (`npc.life`, due righe e un ricordo: il ricordo di chi è toccato, il racconto in `life.json → tale`; a 0 il testo del
  calendario) e fa **riflettere** (`npc.reflect`, uno alla volta, uno ogni 30 s) chi ha il corpo nel mondo caricato e tre righe nuove
  dopo l'ultima riflessione, ogni `stretch(3, lives)` giorni: la storia le raccoglie (al più 400 caratteri), un'opinione si muove di uno
  (le sue parole restano), una nuova al più e leggera, va solo la più debole, un tratto di 0,1 (`settleReflection`); un legame che il
  registro non ha (`bondClaims`) o la quarta parete la rimandano una volta. La scheda si riscrive perché l'impronta cambia. Paga
  `comune`. Nascite e morti sono un commit (`persone: …`). `Kernel.ageWorld(giorni)` (la console, i banchi) muove l'orologio un giorno
  alla volta e vive il calendario.
- **Personaggi** (ADR-0010, 0013, 0017, 0020): tipo + individuo (`identity`: anche `job family routine story`), `mind` (memoria, umore, modo), azioni
  `segui resta vaga dai nessuna`, oggetti citati → `wanted`. Al massimo 2 dello stesso tipo nel mondo
  caricato; nuovi tipi forgiati esplorando (`ai.maxCast`); ogni individuo è un seme del programma del suo tipo (pochi semi per classe).
- **La riserva degli individui, il repertorio, le parole già dette** (ADR-0348, T664; `npc/reserve.ts`, i tipi in `npc/society.ts`): un individuo
  nasce solo dall'IA, all'individuazione col Concilio o **in anticipo** nella riserva (`world/people.json → reserve`, nuclei di due-quattro
  persone legate fra loro, per una regione o le terre comuni e ciò che gli sta, col `world` per cui sono scritti), che la Genesi scrive
  (`genesis.people`, → `concilio.md`) e il compositore posa una volta in un luogo abitato che compone (`Kernel.peopleComposed`: personaggi
  marcati `individual` come i dichiarati, gli individui nel registro con l'origine, il nucleo fuori dalla riserva; un complesso ha i ruoli delle
  sue unità, `UNIT_ROLES`), tanti quante case ha (le famiglie, qui sotto); un nucleo non di questo mondo mai (`foreignNucleus`). Finita la riserva non nasce nessuno, e fuori dalle regioni senza gente non nasce un abitato. **Il
  repertorio** (`repertoire`, al più 12 righe `{ on, text }`; anche da `npc.individuate`): due legati che si incontrano si salutano con
  una riga ciascuno (i saluti scritti nel kernel, `greeting`, non ci sono più; chi non ha righe non dice niente). **Senza il Concilio**
  (`NpcHost.councilAbsent`, `Kernel.councilAbsent`: i modelli locali fuori dal loro mondo, o una chiamata che va ai locali per sola lettura,
  manopola del compito a zero o crediti finiti, in un mondo che non è il loro) nessuna individuazione (resta l'archetipo, niente oggetti nuovi
  per ciò che porta), nessun `npc.dialogue`, e «Parla» non apre il campo di testo: una riga del repertorio per il momento (`occasionOf`:
  a riposo la sera e nel sonno, al lavoro col gesto d'un mestiere, un saluto, ogni tanto un congedo) o una già detta a quel viandante
  (`pickLine`, intera, scelta col seme di chi, a chi e quante volte), altrimenti un cenno; in molti risponde il server alla chat. **Le parole
  già dette**: le battute col Concilio stanno nel registro coi ricordi (`said`, le ultime 8, `People.rememberSaid`) e aprono la
  conversazione della sessione dopo. Prove: `tests/riserva-individui.test.ts`, `tests/npc-talk.test.ts`.
  Una regione del mondo di casa senza nuclei suoi nella riserva prende quelli delle terre comuni che le stanno; una stazione del vuoto è
  abitata ovunque (i suoi interni contano come abitato); il nome di una persona promessa non si confronta coi nomi scritti prima
  (`ReserveContext.said`): è già detto (ADR-0355, T674). **In un complesso** (ADR-0394, T727) chi abita il luogo torna a casa in una casa
  della planimetria con la sua porta (`homeUnitOf` in `homes.ts`, una per famiglia; `Kernel.homePoints` → `Places.placeFor`); di
  sopra aspetta nell'androne o nella sala del suo edificio (`wayHome`): le persone non salgono ancora ai piani.
- **Le famiglie di un luogo** (ADR-0444, T819; `homes.ts`, `Kernel.peopleComposed`): una ogni quattro case, da una a quattro (`HOUSEHOLDS`,
  `householdsWanted`), scelte quando il luogo ha preso il suo lotto (`settleHouseholds`: un complesso che non trova posto non ha gente). **Le case**
  (`homesOf`, `PlaceHome`): le abitazioni di un complesso, contate dalla massa e dalla planimetria al suo seme senza tesserlo (`complexHomes`,
  30-60 ms); in un abitato i lotti, meno quelli di un edificio dove non si vive (`post`: ci sta solo chi è scritto per lui); fuori da un abitato gli
  edifici di `PEOPLED_ROLES` col loro lotto; dove non ce n'è nessuna non vive nessuno. **La casa di ognuna** è nel piano (`PlacedObject.home`: il
  lotto, o quale abitazione del complesso; `homeFor`): quella del mestiere, poi una casa comune, poi quella che resta. `Places.placeFor` la legge
  dall'origine (`NpcHost.homeOf`), anche per i figli e per chi vi si sposa: la famiglia dorme e torna lì, nei letti che stanno lì; senza (i piani di
  prima, i dichiarati dal master) la casa la dice ancora il nome. Due famiglie di un luogo non hanno lo stesso cognome (`surnameOf`). **Il tetto**: 60
  persone nei piani dei 7 × 7 luoghi attorno (`HOUSEHOLDS.near`), poi non ne arrivano più. **La partenza**: nel primo luogo o in uno accanto vive
  qualcuno, se la riserva ha qualcuno (`homelyStart` ridà una casa alla partenza che non ne ha, coi vicini senza; `peopleByStart`: se nessuno sta a
  quelle case viene chi era scritto per altro). **Chi manca** (`ChunkPlan.awaits`) arriva quando il luogo si ricarica e la riserva ha chi gli sta
  (`householdsLate`), finché un viandante non ha avuto il luogo dentro il cerchio (`noteSights`: `awaits` a 0, per sempre). Un piano senza segno (di
  prima di T819) vale come mai visto solo in un universo mai giocato, che da lì in poi lo dice (`world/state.json → sights`). **Chi ha un nome c'è**
  sempre: un tipo `unique` non tiene fuori gli altri individui di quel tipo, e chi non trova una casella libera attorno a un complesso sta accanto
  agli altri. Una famiglia in più non fa costruire una casa comune in un complesso (`NpcHost.homesIn`). Quanto costa una persona: `costi.md`. Il
  banco: [`lab/banco/abitanti/`](../../lab/banco/abitanti/README.md); prove: `tests/famiglie.test.ts`.
- **Individui e trame dichiarati dal master** (ADR-0192, T376; ADR-0188 § 5.2-5.3): l'incarico `individual` del Referente porta al Narratore
  i fatti del master (`npc.individuate` con `facts` e il nome detto, una chiamata, la manopola `people`), solo per il master, puliti
  (`cleanText`) e col filtro locale (`metaBreak`, mai Jev); il luogo è un luogo pianificato per nome o una regione dell'atlante, il tipo
  quello che i fatti nominano (`Kernel.declareIndividual`). L'individuo sta in `world/people.json` con `declared` (`place`, `at` o
  `region`); senza `origin` è **atteso**: il primo `applyPlan` del suo luogo (o subito, se è caricato: `settleLoaded`) mette nel piano un
  personaggio del suo tipo marcato col suo nome (`individual` sull'oggetto, `settleDeclared`), gli dà l'origine `<luogo>#o<n>` e chi
  nasce lì è lui, fuori dalla varietà e dalla manopola delle persone. Il grafo (`atteso`, `dichiarato`) e il silos li mostrano.
  «Scrivi trama» nel tavolo della situazione (solo il master): titolo, mistero, fino a 8 tappe; `masterPlot` (`cleanText`, giorni 0-4,
  momenti e posti del mondo, `reviewPlot`) e `Kernel.writePlot` (`saveFile` di `world/plots.json`, nessuna chiamata, niente missioni);
  le tappe accadono come quelle del Narratore. «Modifica» sul leggio apre la bibbia nell'editor, solo per il master.
- **Che cosa uno sta facendo adesso** (T830, ADR-0449; `npc/doing.ts`): `Npc.doing(id)` dà il gesto (`activity`), se è fermo, le parole e se sono
  quelle della sua giornata (`planned`). Fermo al suo impegno: il `does` della scheda («dorme sul letto»). In cammino: dove va («va a dormire»,
  «torna a casa», «va al lavoro», «va in piazza»), dalla via di `npc/walks.ts` o dal compito di `sys.work`. A zonzo: il `does` solo se è cosa di chi
  cammina (`stroll`, `patrol`, `graze`) e non dice un riposo; chi non trova la via «gira lì attorno». Chi segue, aspetta o è a bordo lo dice. Le parole
  sono `doing` in `world.society` (quattro lingue, ripiego sul seme). In molti la frase già fatta esce dal server con ciò che si vede di lui
  (`Kernel.personShown`, ADR-0458), mai la via. La leggono l'etichetta (`hoverAt`), il fumetto fra parentesi (una volta per
  fase, quando ci è arrivato), `npc.reply` e `npc.dialogue`; a `npc.reply` va anche `waysFromHere`, la strada per le fermate, gli impianti e gli ipogei più vicini (ADR-0456, `Kernel.waysFrom`); `occasionOf` ne ricava l'occasione della battuta: riposa chi dorme, mangia o legge,
  mai l'ora. Uno specchio che non l'ha avuta dice il gesto. Niente nel kernel legge più `routineNow` per dire che cosa uno fa.
- **Dove si dorme** (T830, ADR-0449; `npc/bedding.ts`, `Places.lieDown`): un letto è di uno, quello dei piani di sopra di nessuno (non ci si sale); una coppia
  lo divide, un lato ciascuno. Senza letto `pickSpot` sceglie fra i punti del pavimento di casa: lungo un muro, almeno una casella da ogni porta (`NpcHost.doorDistance`) e da
  ogni passaggio (un varco stretto fra due muri, letto da `freeAsWay`), 0,9 caselle dagli altri, dove una via arriva; in una casa piccola si
  stringe, la porta è l'ultima cosa che si lascia. Un animale sta accanto alla sua gente. Chi ha un posto lo tiene. Chi va a casa prima che la forma della sua casa ci sia (quella di un complesso
  chiede minuti) ha un posto provvisorio, rifatto quando la casa si vede (`Places.waitsForHome`, `NpcHost.houseComing`); senza casa si dorme all'aperto, lungo un muro e fuori dalla via. Chi va a letto arriva a 0,2
  caselle dal posto; chi si ferma su una soglia si sposta accanto (`aside`). Il banco è [`lab/banco/sonno/`](../../lab/banco/sonno/README.md).
- **Chi si sdraia e chi si siede** (T832, ADR-0451; `npc/rests.ts`, classe `Rests`, uno sguardo al secondo dal battito): chi dorme, arrivato, sta sul materasso del suo letto
  (`Places.bedOf` → `NpcHost.takeSeat`), per terra se non ne ha o non c'è posto; un animale si accuccia dov'è. Chi mangia, legge o chiacchiera (`SEATED`) si siede sul posto libero più
  vicino entro 1,7 caselle, e a casa `placeFor` lo manda accanto a uno (`bySeat`: a ognuno il suo, `claims`, dalla stessa tavola). Chi cambia faccenda si alza, e solo se
  l'aveva messo giù questo sguardo: un modulo che siede qualcuno (`world.posture`) lo tiene lui. I letti sono anche i pezzi degli interni che nessun modulo veste, dal nome in
  libreria; un letto a castello è di due (i materassi uno sopra l'altro), uno a due piazze di una coppia. → [`pose.md`](pose.md)
- **La specie di un animale** (T830, ADR-0449; `npc/animals.ts`): `animalOf` la legge dalla scheda, dall'aspetto, dal mestiere, con le parole di `animals` in
  `world.society`; `animalKindFor` dà il modulo del mondo di quella specie, se no una scorta del seme (tag `stock-animal`: `npc.steed`, `npc.animal`), che
  il catalogo dei luoghi, la riserva e la Fucina non mostrano. Si applica ai nuclei che il Narratore scrive (`ReserveContext.fit`), a chi il master
  dichiara e, all'apertura, al registro e alla riserva (`reviewSociety`, un commit, nessuna chiamata); un gatto che per sbaglio aveva il mestiere dei cani
  riprende il suo nome. Un piano di prima dice il modulo di prima: `spawnModuleEntity` fa nascere chi è del registro col tipo che il registro dice
  (`Npc.kindOfOrigin`). Un animale passa una porta chiusa solo se qualcuno della sua gente è entro 8 caselle (`Npc.letIn`).
- **Riepilogo società, NPC, mestieri, imprese, stadi, abiti e dichiarati**: individui, legami, routine, trame, missioni; le tabelle della società per lingua, costanti delle vite, fasi/ruoli delle imprese, bivi e routine nel modulo di base `world.society` (`src/kernel/societydata.ts`, `societyErrors`, ripiego sul seme impacchettato, giornata vera in `forks`/`away`/`ventures`, cache di `readPeople`, ADR-0425); i mestieri come programmi (`sys.work`, esiti `done`/`ongoing`/`failed:<motivo>`, `ripens` nei terreni, il giorno in `plan.days`, ADR-0140); la via va dove va il passo, e chi non ha via rinuncia al compito (`world.path` col raggio di chi cammina, ADR-0154); le imprese (`world/ventures.json`, scritto solo dal kernel, progresso derivato da ciò che è portato e lavorato, regole senza chiamate, `costruisci`, il pannello del cantiere, ADR-0147); l'edificio per stadi (la griglia finita filtrata, `stageGrid`, picchetti e impalcature, `plan.stages` e `plan.houses`, ADR-0148); fuori vista (la contabilità una volta al giorno, il ritorno, `on_return`, ADR-0149); i mestieri e le imprese che scrive il Narratore (il direttore dei mestieri, gli altri nomi, `venture.plan` dalle trame, dal Referente e dall'effetto `venture`, ADR-0339); i bivi dei mestieri (la via del seme in `world.forks` su `people:fork` via `world.choose` con `forkKind` unico e ripiego su `seedFork`, o `npc.decide`/`npc.choose` vicino a un viandante col pavimento del modulo; tratti e opinioni in `world/people.json` e nella scheda, ADR-0341, ADR-0431); le vite lunghe (la cronaca per righe, il calendario di `world/life.json` con un evento al giorno al più, vicini e colleghi derivati, `npc.reflect` e `npc.life`, ADR-0343; la scelta del giorno e delle imprese affidata agli eventi `life:day`/`ventures:day` e al modulo di base `world.calendar` con `world.choose` e ripiego sul kernel, ADR-0429, ADR-0431); tutto questo è un oggetto solo, `src/kernel/npc/`: la facciata `Npc` che il kernel chiama (un campo, `npc.tick()`), la porta `NpcHost` da cui l'NPC vede il mondo, due facce per chi sta fuori (`npc/index.ts`, `npc/model.ts`), una direzione sola di import, nessuna di kernel, viandanti, sessione, rendering, UI o server, e ogni componente ECS condiviso con i moduli del seme dichiarato con i suoi campi in `LUA_COMPONENTS` (ADR-0166, `tests/npc-architecture.test.ts`); gli abiti degli individui dalla scheda del Narratore (`indossa` in `npc.individuate`, la stessa chiamata, `world/people.json → wears`) o dal mestiere fra i capi del mondo (`world.outfits` su `people:dress` via `world.choose`, con ripiego su `outfitOf`, senza chiamate; un mestiere senza capi non veste), coi segni dell'inventario che il renderer legge come per il viandante (`dressInventory`, ADR-0181, ADR-0431); gli individui che il master dichiara (il Narratore coi fatti dati, `world/people.json → declared`; atteso finché il piano del suo luogo, pianificato o di una regione dell'atlante, non lo accoglie come un personaggio marcato col suo nome) e le trame che scrive nella Direzione (`masterPlot`, il validatore delle trame, nessuna chiamata), ADR-0192
