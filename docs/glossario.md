# Il glossario di QUINE42

Un nome per ogni concetto (ADR-0117). Il titolo di ogni voce è il **nome ufficiale in italiano**: quello di documenti, UI e prompt.
**Inglese** è il nome nel codice: il primo della lista è la forma base, gli altri sono i tipi e le funzioni che lo portano. **Da non usare**
sono i sinonimi da non scrivere più nel lavoro nuovo: ciò che c'è già resta finché un task di rinomina non lo cambia (qui sotto, «Le
rinomine»). **Fermo** sono i nomi che non si cambiano senza una migrazione: vanno scritti così anche se non sono ufficiali.
Finché una rinomina non è fatta, **Inglese** dice il nome di oggi e, fra parentesi e senza apici, quello d'arrivo con la sua R: un nome entra tra gli apici con la rinomina che lo crea.

`tests/glossario.test.ts` controlla che ogni voce abbia i suoi campi e che i nomi e i file citati esistano. Il conteggio dei sinonimi è in
[`glossario-censimento.md`](glossario-censimento.md), rifatto da `node tools/glossario/glossario.mjs`.

## La regola

- **Un concetto nuovo ha una voce qui nello stesso commit**; prima di coniare un nome si cerca se la voce c'è.
- **Codice**: identificatori e commenti TypeScript in inglese, con il nome di questo file. Pochi nomi propri restano uguali nelle due lingue (`corona`, `master`, `lobby`, `kernel`). **Nessun'altra eccezione**: quelle che ADR-0117 dice (`Taglia`, `Partita`) l'autore le ha tolte (scelta 6).
- **Dati**: ciò che finisce su disco, sul filo o nei prompt resta com'è (spesso in italiano) finché non lo porta in inglese il suo passo di ADR-0153, con la migrazione del suo contratto: è un formato, non uno stile. **Un nome nuovo** su disco, sul filo o visibile a Lua **nasce inglese** (la lingua interna); i token delle rune magiche sono latini; il testo del mondo è nella lingua del suo universo.
- **Italiano**: nei documenti, nella UI e nei prompt il nome ufficiale; dentro il mondo (bibbia, dialoghi) i termini tecnici non esistono comunque (ADR-0025).
- **Gli ADR sono storia**: non si riscrivono per cambiare un nome.

## Ciò che non si rinomina senza una migrazione

Queste migrazioni le fa lo step 42 (ADR-0153): T307a, T307b, T308a e T308b, un contratto ciascuno; il nome d'arrivo di ogni voce è nella tabella di [`lingua-interna.md`](lingua-interna.md) (`src/kernel/internalNames.ts`). Finché un passo non è fatto, il «Fermo» delle voci qui sotto vale com'è.

| Che cosa | Dove | Perché | Che cosa costa |
|---|---|---|---|
| Campi JSON degli universi | manifest (`tiles`, `layouts`, `items`), `universe.json` (`chunkSize`, `placesPerMinute`, `maxCast`, `game`), `world/*.json` (`legami`, `ricordi`, `scheda`), `maps/` (`place`, `layout`, `strutture`, `scavi`), carte (`carta`, `titolare`, `pagante`) | ogni universo su disco li ha nella sua storia git | lettura che accetta i due nomi (come `readPeople`), più un aggiornamento dal seme |
| Componenti delle entità | `src/session/protocol.ts` (`ENTITY_PARTS`), `world/players/<id>.json`, codice Lua (`hand`, `light`, `fire`, `activity`, `states`, `goal`; italiani fino al contratto 0.4) | salvati nello stato e letti dai moduli generati | migrazione dello stato e del Lua generato (fatta per il contratto 0.5, T308b) |
| API Lua e hook | `LUA_API` in `src/kernel/validator.ts`, `prelude.lua`, prompt dell'Ingegnere (`world.player`, `world.player_pos`, `generate_chunk`, `on_act`) | il Lua generato negli universi li chiama, il validatore rifiuta il resto | un alias per sempre: **sconsigliato** |
| Nomi nel validatore e negli schemi | effetti (`crea_oggetto`, `togli_stato`), categorie, `AgentId`, compiti (`npc.reply`, `npc.sheet`), risposte dei modelli (`usa_ambiente`, `richiesta_fucina`) | stanno nei file generati, nei prompt, in `world/usage.json` | prompt, schemi e validatore insieme, più i file vecchi |
| Messaggi del protocollo | `src/session/protocol.ts` (`join`, `step`, `inscribe`, `wanderers`, `entities`, `chunks`; italiani fino al contratto 0.4) | client e server parlano così | nessun dato; client e server vanno rilasciati insieme (fatto per il contratto 0.5, T308b) |
| Indirizzi | `/api/viandante`, `/api/crediti`, `?viandante=`, `?universo=`, chiavi di `localStorage` (`rune:profilo:`), `window.rune` | link, profili dei browser, abitudini | redirect o doppia lettura |

## Il mondo e lo spazio

### Universo
- **Inglese**: `universe`, `UniverseConfig`
- **Definizione**: il repository git di un mondo: moduli, modelli, prompt, stato e storia.
- **Dove vive**: `universes/<nome>/`, `server/universeStore.ts`, `src/kernel/universes.ts`
- **Da non usare**: `reame` (per l'universo, vedi «Reame»), `realm` (idem)
- **Fermo**: `?universo=`, messaggi e URL che dicono `universo`.

### Universo seme
- **Inglese**: `upgradeFromSeed`, `seedHashes`
- **Definizione**: la cartella `universe/` del kernel, immutabile, da cui nasce ogni universo e da cui arrivano gli aggiornamenti.
- **Dove vive**: `universe/`, `src/kernel/universes.ts`
- **Da non usare**: nessuno (dire «il seme» da solo è ambiguo con «Seme»)

### Ciò che non segue più il seme
- **Inglese**: `seedDrift`, `SeedDrift`, `driftOf`, `seedRows`, `SeedView`, `seedView`, `heldFromSeed`, `fromSeed`, `takeFromSeed`, `baseModules`, `BaseModule`, `seedFaults`
- **Definizione**: i file del seme che un universo ha riscritto o cancellato, e che quindi non ricevono più le correzioni del kernel; `behind` quelli che il seme ha cambiato da allora. Il master ne **riprende** uno dal seme, con un commit. Un **modulo di base** è un modulo del seme senza `origin`: se manca o non si carica c'è il guasto `seed:<modulo>` (ADR-0423).
- **Dove vive**: `src/kernel/seeddrift.ts`, `src/kernel/kernel.ts`, `src/ui/seed.ts`
- **Da non usare**: «deriva» (è del vento e delle cose), «ripristinare» (un ritorno a un commit di prima), «ripartire dal seme» (è l'universo intero)
- **Fermo**: il messaggio `seed` con `path`, la chiave del guasto `seed:<modulo>`, il formato di `seed.json`.

### Fila delle scritture
- **Inglese**: `OwedWrite`, `OwedStorage`, `browserOwedStorage`, `renewAuth`
- **Definizione**: le scritture sull'universo che il server non ha ancora preso (commit, piani, rami, pubblicazioni), in ordine; nel browser sopravvive a una ricarica, ha un tetto (ADR-0122, ADR-0144).
- **Dove vive**: `src/kernel/universes.ts` (`UniverseClient`), `localStorage` `quine:owed:<universo>:<scheda>`
- **Da non usare**: `coda dei commit` (non ha solo commit; «coda» è quella degli abbonamenti)
- **Fermo**: la chiave `quine:owed:` e la forma delle scritture salvate.

### Base di una scrittura
- **Inglese**: `base`, `madeHere`, `COMMIT_ID_RE`
- **Definizione**: la testa dell'universo su cui una scrittura della fila è stata fatta; lo store la prende solo nel repository che ha quel commit nella sua storia, mai in un universo nato dopo con lo stesso nome (ADR-0217).
- **Dove vive**: `src/kernel/universes.ts` (`OwedWrite`, `UniverseClient`), `server/universeStore.ts`
- **Da non usare**: `radice` (la radice di un contratto è comune a tutti gli universi nati dal suo seme)
- **Fermo**: il campo `base` del corpo di `commit`, `branch`, `merge` e il parametro `?base=` del piano di un luogo.

### Seme
- **Inglese**: `seed`, `seedLua`, `rngFor`
- **Definizione**: il numero da cui escono le estrazioni: quello dell'universo e quello che fa di un modello un'istanza.
- **Dove vive**: `src/kernel/rng.ts`, `src/kernel/forms.ts`
- **Da non usare**: nessuno

### Seme mescolato
- **Inglese**: `instanceSeed`
- **Definizione**: il seme con cui il motore fa girare il programma di un'istanza: il seme dell'istanza (1…N, `Forms.seedFor`) passato per un hash, perché semi consecutivi tirano numeri correlati (contratto 0.12, ADR-0286). Il gioco salva, confronta e mostra il seme dell'istanza; solo la corsa prende questo.
- **Dove vive**: `src/kernel/rng.ts`; lo applicano `Forms.request`, i controlli dello Scultore, il validatore, le carte fatte a mano
- **Da non usare**: «seme del motore» per il seme dell'istanza (è questo, non quello)
- **Fermo**: `instanceSeed` (cambiarlo cambia l'aspetto di ogni modello: un contratto nuovo)

### Mondo
- **Inglese**: `world`, `worldProgram`, `WorldHost`
- **Definizione**: la simulazione che gira da un universo: entità, tempo, viandanti collegati.
- **Dove vive**: `src/kernel/kernel.ts`, `src/session/worldProcess.ts`, `server/worldHost.ts`
- **Da non usare**: nessuno
- **Fermo**: la cartella `world/` dell'universo e il namespace Lua `world`.

### Partita
- **Inglese**: `GameSetup`, `repairGameSetup`, `game`
- **Definizione**: come si gioca in un universo, scelto alla Genesi e fisso: modalità, morte, PvP, master.
- **Dove vive**: `src/kernel/gameSetup.ts`, `universe.json → game`
- **Da non usare**: `game of many` (si dice «multigiocatore»), `Partita`, `repairPartita`, `partitaSummary`, `DEFAULT_PARTITA`
- **Fermo**: `game`, `modalita`, `altroTraGiocatori`.

### Multigiocatore
- **Inglese**: `multiplayer`, `manyPlayers`
- **Definizione**: la modalità in cui il mondo gira sul server e ogni viandante è su un client; il contrario di «singola».
- **Dove vive**: `src/session/server.ts`, `universe.json → game.mode`
- **Da non usare**: `partita di molti`, `game of many`
- **Fermo**: il valore `multigiocatore` di `modalita`.

### Sessione
- **Inglese**: `session`, `SessionServer`, `SessionClient`
- **Definizione**: la connessione di un client a un mondo di un multigiocatore (`/api/session`).
- **Dove vive**: `src/session/`, `server/session.ts`
- **Da non usare**: nessuno (per le altre sessioni: «Sessione del Concilio»)

### Luogo
- **Inglese**: `chunk`, `Chunk`, `ChunkInfo`, `ChunkView`, `ChunkLot`, `ChunkMiniature`, `GraphChunk`, `chunkSize`, `chunkHere`, `chunkCardId`, `CHUNK_PHASES`, `chunkMiniature`, `plannedChunks`, `ChunkMask`
- **Definizione**: il quadrato di 18 × 18 caselle: l'unità con cui il mondo si genera, si salva e si carica.
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/chunks.ts`, `src/kernel/layout.ts`
- **Da non usare**: `place` (nel codice), `chunk` (nei documenti e nella UI), `Place`, `PlaceView`, `PlaceLot`, `PlaceMiniature`, `GraphPlace`, `placeHere`, `placeCardId`, `PLACE_PHASES`, `PLACES_PER_MINUTE`, `miniature` (di `Kernel`), `plannedPlaces`, `PlaceMask`
- **Fermo**: `chunkSize`, `generate_chunk`, `placesPerMinute`, `plan.place` in `maps/`, `Chunk.place`, `luoghi` del protocollo.

### Piano del luogo
- **Inglese**: `plan`, `ChunkPlan`, `planOf`
- **Definizione**: ciò che si decide di un luogo: ambiente, nome, cose, rune, strutture. Lo scrive il Cartografo, o il kernel che compone il luogo dalla libreria (T660).
- **Dove vive**: `src/kernel/agents/cartography.ts`, `maps/` dell'universo
- **Da non usare**: `mappa`, `piano` (da solo: è anche di un edificio)

### Composizione del luogo
- **Inglese**: `composePlace`, `ComposeInput`, `ComposeLaid`, `composeAt`, `composedPlan`, `usePlace`, `fitRegion`
- **Definizione**: il piano di un luogo scritto dal kernel dalla libreria del mondo, col seme del luogo, senza chiamate: l'ambiente della regione o uno di quelli liberi, il nome della regione o dell'ambiente, la struttura del lotto più grande fra quelle che la libreria ha per intero (o nessuna), le cose dal loro `spawn`, le rune dei frammenti; mai una persona senza individuo, un nome inventato, una cosa nuova. Da ADR-0352 è la sola via con cui nasce un luogo, online e offline, anche a Valmora (`chunk.plan` non esiste più); in un arcipelago l'ambiente del porto solo dove il luogo ha una costa (`coast`, `shore`), e i veicoli del Concilio che possono muoversi nel luogo: uno in ogni abitato, due o tre nei centri e sulle strade larghe (`rides`, `ridesWanted`, T678). Fino a T668, dove il Cartografo non pianificava: i modelli locali fuori dal loro mondo, un universo che si legge soltanto, chi paga senza crediti, la manopola dei luoghi, il Cartografo che non risponde (T660, ADR-0344). Il nome proprio viene poi dalla riserva dei nomi (T662).
- **Dove vive**: `src/kernel/compose.ts`, `src/kernel/kernel.ts` (`develop`, `compose`, `composedRaw`, `laidFor`, `structuresHeld`)
- **Da non usare**: «composizione» da solo (è ciò che una struttura contiene, `Composition`), «piano di ripiego» (il «Terra senza nome» di prima, che non c'è più)

### Arricchimento della libreria
- **Inglese**: `enrichment`, `LibraryDirector`, `enriching`, `enrich`, `libraryState`, `ENRICHMENT_TASKS`, `LIBRARY_TASKS`, `enrichQuarter`, `growThings`, `THINGS_FLOOR`
- **Definizione**: il Concilio che aggiunge alla libreria del mondo, in sottofondo, ciò che le manca vicino ai viandanti: una regione nuova nelle terre comuni, i pesi di una terra, i nomi e la gente di una terra la cui riserva sta finendo, l'interno di un ruolo, una struttura di un ruolo; e i ritmi di prima (un tipo d'abitante, un pacchetto d'oggetti, una sessione del Concilio), per ciò che manca e non per i luoghi attraversati; da ADR-0352 anche ciò che prima chiedeva un luogo: il quartiere di una regione abitata di un mondo di complessi, e una cosa nuova per i luoghi finché il catalogo ne ha poche. Lo chiede il **direttore della libreria**, una cosa alla volta, entro «Contenuti nuovi all'ora», solo quando qualcuno paga per il mondo e il Concilio c'è (T666, ADR-0350). La generazione differita lo usa senza tetto orario.
- **Dove vive**: `src/kernel/library.ts`, `src/kernel/librarydirector.ts`, `src/kernel/kernel.ts` (`libraryState`, `enrich`), `src/kernel/deferred.ts`
- **Da non usare**: «generazione differita» (è il comando, `npm run genera`), «arricchitore», «rifornimento»
- **Fermo**: i compiti `library.region`, `library.names`, `library.people`, `library.interiors`, `library.structure`; `ai.newContentsPerHour`.

### Giro della libreria
- **Inglese**: `libraryRoundSteps`, `reviewLibraryStructures`, `writePeopleRepertoires`, `peopleOfKind`, `kindsWithoutIndividual`, `BEFORE_LIBRARY_ROUND`
- **Definizione**: il modo della rigenerazione (`npm run genera -- <universo> --rigenera libreria`) che scrive ciò che manca alla libreria di un universo nato prima della catena di ADR-0342: le promesse della bibbia, il ruolo, il nome comune e l'unicità delle strutture (le **voci**), il repertorio degli individui di prima, un nucleo della riserva per ogni tipo di personaggio che non è nessuno, poi il direttore della libreria senza tetto. Prima, sul disco, la **pulizia degli estranei** (`pulisci-offline.ts --estranei`): piani di un altro mondo, individui di un tipo che il mondo non ha, trame di soli estranei (T669, ADR-0354).
- **Dove vive**: `src/kernel/libraryround.ts`, `src/kernel/kernel.ts`, `tools/generazione/genera.ts`, `lab/scripts/pulisci-offline.ts`
- **Da non usare**: «rigenerazione della libreria» (non si rifà niente: si aggiunge ciò che manca), «migrazione» (il contratto non cambia)
- **Fermo**: i compiti `library.review` e `library.repertoire`; il tag `prima-del-giro-della-libreria`; il progresso `rigenera-libreria`.

### Mancanze della libreria
- **Inglese**: `deficits`, `Deficit`, `libraryDeficits`, `orderDeficits`, `LIBRARY_GENRES`, `LibraryState`, `LandState`
- **Definizione**: ciò che la libreria non ha per le sue proporzioni, contato da una funzione pura su ciò che il kernel misura: i pesi che una terra non ha, i nomi e i nuclei che stanno per finire, i ruoli senza interno o senza struttura, le regioni che un viandante sta per raggiungere senza che ce ne sia una, i tipi d'abitante e gli oggetti sotto la soglia della loro manopola, la sessione dovuta, e le promesse aperte (T667, ADR-0351). In ordine: le promesse, poi il più vicino a un viandante, poi il resto, fra pari ciò che manca di più (T666, ADR-0350).
- **Dove vive**: `src/kernel/library.ts`
- **Da non usare**: «mancanze» da sola (è il registro di ciò che il Concilio non è riuscito a fare, `world/shortfalls.json`), «buchi»

### Promessa
- **Inglese**: `promise`, `PromiseEntry`, `PROMISES_FILE`, `readPromises`, `declarePromises`, `bindPromise`, `enrichPromise`, `biblePromises`, `PlanPromise`
- **Definizione**: una cosa che il mondo deve perché qualcuno l'ha detta e il mondo non l'ha: un luogo, un edificio, una persona, nominati in una battuta, un dialogo, una trama (o dalla bibbia alla Genesi). Sta nel registro `world/promises.json` (mai ai client), si lega subito (la terra libera, o il non visto), l'arricchimento la scrive per prima; aperta, scritta, mantenuta (T667, ADR-0351).
- **Dove vive**: `src/kernel/promises.ts`, `src/kernel/kernel.ts` (il blocco «The promises»), `src/kernel/agents/council.ts` (`askNamed`)
- **Da non usare**: «impegno», «debito», «profezia»; «cose volute» (`wanted`) sono gli oggetti citati, che seguono la loro via
- **Fermo**: `world/promises.json`, i generi `place`, `structure`, `person`, gli stati `open`, `written`, `kept`, il campo `names` degli schemi.

### Chi nomina dichiara
- **Inglese**: `naming`, `NamingFrame`, `NAMING_TASKS`, `namesField`, `undeclaredNames`, `properNames`, `stripNames`, `notablePlaces`
- **Definizione**: la regola dei testi che affermano fatti del mondo: ciò che nominano e il mondo non ha lo dichiarano nel campo `names`; un nome proprio non dichiarato e sconosciuto torna una volta col motivo, poi la frase esce. Chi scrive riceve i **luoghi notevoli** (le promesse aperte, i nomi non dati della riserva) e oltre sei promesse nuove all'ora può dire solo quelli (T667, ADR-0351).
- **Dove vive**: `src/kernel/promises.ts`, `src/kernel/agents/council.ts`, `src/kernel/kernel.ts` (`namingFrame`)
- **Da non usare**: «nomi inventati» (il kernel non ne inventa), «censura dei nomi»

### Terra libera
- **Inglese**: `freeLand`, `freeInRegion`, `writePromiseAtlas`
- **Definizione**: la terra dove nessun luogo ha un piano né è caricato, che quindi nessuno ha visto: lì si lega una promessa, nella direzione detta, con una **regione riservata** sull'atlante (il suo nome, l'ambiente del suo genere) che non toglie il suo ambiente alle terre comuni (T667, ADR-0351).
- **Dove vive**: `src/kernel/promises.ts`, `src/kernel/atlas.ts`
- **Da non usare**: «terra vergine», «terra di nessuno», «terre comuni» (sono il mondo fuori dalle regioni)

### Scheletro
- **Inglese**: `shell`, `shut`, `promisedPlan`, `openShell`
- **Definizione**: ciò che vede di una promessa chi ci arriva prima che sia scritta: il nome e un edificio chiuso del mondo (una struttura del suo ruolo o la casa comune), con la porta sbarrata e nessuno dentro; scritta, la porta si apre e la gente detta entra, l'esterno com'era (T667, ADR-0351).
- **Dove vive**: `src/kernel/kernel.ts` (`promisedPlan`, `lotsOf`, `modelActions`, `openShell`)
- **Da non usare**: «segnaposto», «luogo finto», «carcere inventato»

### Visto
- **Inglese**: `seen`, `SeenParts`, `seenParts`, `markSeen`, `noteSeen`, `seenOf`, `unseenHost`
- **Definizione**: ciò che un viandante ha visto di un luogo composto, segnato nel suo piano: gli edifici entrati, gli individui incontrati, i contenitori aperti. Il **non visto** è il resto: dentro un luogo già composto il Concilio può decidere l'interno di un edificio mai entrato e chi ci abita (la via B dell'autore); il visto non cambia mai (T667, ADR-0351).
- **Dove vive**: `src/kernel/promises.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «osservato» (l'osservazione è di MarkovJunior), «esplorato» (sono i luoghi pianificati)
- **Fermo**: `ChunkPlan.seenParts` con `entered`, `met`, `opened` (`ChunkPlan.seen` è un'altra cosa: quando il luogo è stato lasciato).

### Contenuti nuovi all'ora
- **Inglese**: `newContentsPerHour`, `NEW_CONTENTS_PER_HOUR`, `contentsCeiling`, `newContentsCeiling`
- **Definizione**: il tetto della lobby dell'arricchimento (12 se non è detto): quante cose la libreria riceve in un'ora del mondo, per tutto il mondo, per la manopola «Luoghi nuovi», che ne è il ritmo; a zero la libreria non cresce. Oltre a «Strutture nuove all'ora», che vale anche per le strutture di un ruolo (T666, ADR-0350).
- **Dove vive**: `src/kernel/library.ts`, `src/kernel/coefficients.ts`, `src/ui/lobby.ts`
- **Da non usare**: «contenuti all'ora» senza «nuovi», un tetto per genere
- **Fermo**: `ai.newContentsPerHour` in `universe.json`.

### Famiglia
- **Inglese**: `household`, `householdName`, `householdCardId`
- **Definizione**: la carta di un nucleo della riserva degli individui: chi l'ha scritto e chi l'ha pagato (la risposta 4 A dell'autore a T659: la carta passa a ciò che l'IA scrive, la regione coi suoi pesi e i suoi nomi, la struttura, la famiglia). Quando il nucleo è posato, i suoi individui la prendono (T666, ADR-0350), col costo diviso fra loro (T819). Nel mondo, la famiglia di un luogo è un nucleo posato in una casa sua (`PlacedObject.home`): chi ci dorme insieme, parenti o no (T819, ADR-0444, `householdsWanted`, `Kernel.settleHouseholds`).
- **Dove vive**: `src/kernel/cards.ts`, `world/people.json → reserve`
- **Da non usare**: «famiglia» per un nucleo ancora nella riserva (un nucleo può essere una bottega)
- **Fermo**: le carte `household:<nomi>` e `region:<id>`.

### Animale di scorta
- **Inglese**: `stock-animal` (tag), `STOCK_ANIMAL`, `isStockAnimal`, `animalKindFor`, `fitAnimal`
- **Definizione**: un modulo di base del seme per l'animale di una specie che il mondo non ha di suo (`npc.steed` per cavalli, muli e asini, `npc.animal` per gli altri): lo indossa chi il Narratore aveva scritto col modulo di un'altra bestia (T830, ADR-0449). Chi scrive la gente e chi riempie i luoghi non lo vede.
- **Dove vive**: `src/kernel/npc/animals.ts`, `universe/modules/npc.animal/`, `universe/modules/npc.steed/`
- **Da non usare**: «animale generico» (il generico è un modello della libreria)
- **Fermo**: il tag nei manifest, gli id dei due moduli.

### Ciò che uno sta facendo
- **Inglese**: `Doing`, `Npc.doing`, `Doings`; `planned` quando sono le parole della sua giornata
- **Definizione**: il gesto vero di un individuo adesso, fermo o in cammino e verso dove, con le parole che lo dicono (T830, ADR-0449): una risposta sola per l'etichetta, le battute e i due compiti dei modelli. L'**impegno** è ciò che la sua giornata dice per quell'ora (`routine`), che lo stia facendo o no.
- **Dove vive**: `src/kernel/npc/doing.ts`, `world.society → words.<lingua>.doing`
- **Da non usare**: «attività» per l'impegno dell'ora
- **Fermo**: il componente `activity` (`kind`, `still`).

### Riserva dei nomi
- **Inglese**: `reserve`, `NameEntry`, `readNames`, `namesErrors`, `namePlace`, `drawName`, `drawHydroName`, `givenHydro`, `givenNet`, `NAMES_FILE`, `NAME_KINDS`, `unnamed`
- **Definizione**: i nomi propri interi che il Cartografo scrive in anticipo (alla Genesi, poi l'arricchimento), ognuno di un genere (luogo `place`, complesso `complex`, insegna `shop`, acqua `water`, isola `island`, fiume `river`, lago `lake`, via `road` e linea `line` dei cartelli delle reti, T731), di una regione o delle terre comuni e di ciò a cui sta bene; il kernel li dà ai luoghi che compone, ai fiumi e laghi dell'idrografia e alle vie e linee delle reti, mai due volte, e segna dove sono andati. Finita la riserva il luogo si chiama come la regione o l'ambiente, e prende il suo nome quando la riserva ne ha uno (T662, ADR-0346; fiumi e laghi T706, ADR-0373).
- **Dove vive**: `src/kernel/names.ts`, `world/names.json` dell'universo, `Kernel.nameComposed`, `Kernel.nameLate`, `Kernel.drawGenesisNames`
- **Da non usare**: «riserva» da sola (è anche del file di spesa, e degli individui: la riserva degli individui), «elenco dei nomi», «nomi generati»
- **Fermo**: `world/names.json` e i suoi campi (`names`, `name`, `kind`, `region`, `fits`, `description`, `at`); `unnamed` nel piano, `water` nel luogo, `sign` in un oggetto del piano.

### Insegna
- **Inglese**: `sign`, `SignComp`, `SIGN_ROLES`, `SIGN_MODULE`, `signModule`
- **Definizione**: il nome di una bottega, di un laboratorio o di una locanda, dalla riserva dei nomi, scritto sul cartello del seme posato davanti: «Leggi» lo dice senza chiamate (T662, ADR-0346).
- **Dove vive**: `src/kernel/names.ts`, `src/kernel/kernel.ts` (`applyPlan`, `perform`), `universe/modules/object.sign`
- **Da non usare**: «cartello» per il nome (il cartello è la cosa che lo porta), «scritta»

### Distribuzione
- **Inglese**: `distribution`, `DistributionSpec`, `readDistributions`, `distributionsErrors`, `DISTRIBUTIONS_MODULE`
- **Definizione**: i pesi di una regione: quanto pesa ogni ruolo fra le strutture del lotto più grande (con `none`, la casa comune, e `other`, ciò che non ha ruolo o ha un ruolo che non nomina) e fra le cose, una voce per id nei casi particolari, il quartiere dei suoi complessi. Pesa i tag, mai le voci: una voce nuova entra nel sorteggio senza riscriverla. La scrive il Cartografo alla Genesi nel modulo `world.distributions`, la regione la nomina (`region.distribution`), non cambia (T661, ADR-0345).
- **Dove vive**: `src/kernel/distributions.ts`, `modules/world.distributions/manifest.json` dell'universo, `world/atlas.json`
- **Da non usare**: «quartiere» (è dei complessi), «proporzioni», «percentuali»

### Terre comuni
- **Inglese**: `commons`, `CommonsSpec`
- **Definizione**: il mondo fuori dalle regioni dell'atlante, coi suoi pesi: quanto pesa ogni ambiente libero sui biomi su cui sta, e i ruoli delle sue strutture e cose. Si divide in contrade (T661, ADR-0345).
- **Dove vive**: `src/kernel/distributions.ts`, il campo `commons` del modulo delle distribuzioni
- **Da non usare**: «comune» da solo (è chi paga, `COMUNE`), «terra di nessuno»

### Contrada
- **Inglese**: `ward`, `wardOf`, `Ward`, `WARD_SPACING`
- **Definizione**: una cella delle terre comuni, di qualche luogo attorno a un punto di un reticolo spostato dal seme (come le isole di un arcipelago): tira il suo ambiente una volta, dal bioma del suo centro, e i suoi luoghi lo ereditano, salvo dove la bozza è di un bioma su cui quell'ambiente non sta. Non dipende dall'ordine in cui si esplora (T661, ADR-0345).
- **Dove vive**: `src/kernel/distributions.ts`, `Kernel.placeWeights`
- **Da non usare**: «quartiere», «zona» (è delle taglie rare), «regione» (è dell'atlante)

### Ruolo
- **Inglese**: `role`, `ROLES`, `readRole`
- **Definizione**: che cosa fa una struttura o una cosa, su un asse chiuso in inglese (abitazione `dwelling`, bottega `shop`, laboratorio `craft`, locanda `inn`, culto `worship`, di tutti `civic`, difesa `defense`, campi `farm`, porto `harbour`, magazzino `storage`, rovina `ruin`, monumento `monument`, natura `nature`, arredo `furniture`, attrezzo `tool`): lo dicono la voce dell'indice dei modelli e il manifest, la distribuzione lo pesa. I tag liberi nella lingua del mondo restano per il racconto (T661, ADR-0345).
- **Dove vive**: `src/kernel/distributions.ts`, `models/index.json`, `Manifest.role`
- **Da non usare**: «tipo», «categoria» (è degli oggetti), «tag» da solo

### Peso della voce
- **Inglese**: `weight`, `readWeight`, `VOICE_WEIGHT`
- **Definizione**: quanto spesso il compositore tira una voce fra quelle del suo ruolo, dove una distribuzione pesa i ruoli: da 0 (mai) a 10, 1 se non lo dice. Senza distribuzione non conta (T661, ADR-0345).
- **Dove vive**: `src/kernel/distributions.ts`, `models/index.json`, `Manifest.weight`
- **Da non usare**: «peso» da solo (è anche di un oggetto, `item.weight`)

### Tetto alla ripetizione
- **Inglese**: `repeatDamp`, `REPEAT_RADIUS`, `REPEAT_DECAY`, `structureUses`, `plansAround`, `LONE_VOICE`
- **Definizione**: il peso di una voce della libreria che cala con i suoi usi: ogni struttura uguale nei luoghi entro 3 (i 48 attorno, dai piani già scritti) ne dimezza il peso nel compositore, senza mai vietarla; un ruolo con una voce sola cede alla casa comune e agli altri ruoli. La cura vera sono le voci in più: il direttore della libreria arricchisce per primi i ruoli con una voce sola (`LONE_VOICE`; T676d, ADR-0387).
- **Dove vive**: `src/kernel/compose.ts`, `src/kernel/distributions.ts`, `src/kernel/library.ts`
- **Da non usare**: «divieto di ripetizione» (non vieta), «anti-ripetizione»

### Interni per ruolo
- **Inglese**: `ROLE_INTERIORS_FILE`, `readRoleInteriors`, `designRoleInterior`, `designRoleInteriors`, `interiorOfRole`, `genesis.interiors`
- **Definizione**: le regole dello Scenografo per ogni edificio di un ruolo (quali mobili della libreria in quale genere di stanza e a quale piano, mai per area), scritte una volta per ruolo che il mondo usa alla Genesi (al più otto) in `world/interiors.json`. Un tipo senza una scelta sua prende quella del suo ruolo; l'ordine è del tipo, del ruolo, del kernel per i complessi, nessuno (T663, ADR-0347).
- **Dove vive**: `src/kernel/roleinteriors.ts`, `src/kernel/agents/scenographer.ts`, `Forms.interiorSpec`, `world/interiors.json` dell'universo
- **Da non usare**: «arredo di ruolo», «interno generico», «interno di default»
- **Fermo**: `world/interiors.json` e i suoi campi (`roles`, `rules`, `author`); l'autore `role:<ruolo>` sulla voce

### Vestizione di una struttura
- **Inglese**: `dressing`, `dressStructure`, `dressed`
- **Definizione**: la prima volta che un luogo veste un tipo della libreria che ha un ruolo o è unico (o la cui scelta degli interni è dei modelli locali): il kernel scrive sulla sua voce il luogo (`dressed`), il ruolo e l'unicità che il piano dice se la voce non li ha, e, se il tipo non ha un interno suo e il suo ruolo ne ha uno, le regole del ruolo con l'autore `role:<ruolo>`: la scelta è fissata, e un interno visto non cambia più. Un tipo senza ruolo non si tocca (T663, ADR-0347).
- **Dove vive**: `Kernel.dressStructure` (`settleLots`, `wearAgain`, `applyFiles`), `models/index.json`
- **Da non usare**: «vestito» per l'indossato (è `dressed.ts`, dei viandanti), «istanziazione»
- **Fermo**: `dressed` sulla voce dell'indice dei modelli

### Struttura unica
- **Inglese**: `unique`, `mayDress`
- **Definizione**: una struttura di cui il mondo ha una sola (una stazione, un palazzo, una cattedrale): la voce lo dice, e si veste in un luogo solo, quello di `dressed`; il compositore e i piani nuovi non la tirano altrove (T663, ADR-0347). Il suo concetto, come quello di ogni struttura, è un nome comune; il nome proprio viene dalla riserva dei nomi.
- **Dove vive**: `src/kernel/roleinteriors.ts`, `Kernel.structuresHeld`, `Kernel.wearAgain`, `models/index.json`
- **Da non usare**: «unico» per un individuo o una cosa (`Manifest.unique` è della Fucina)
- **Fermo**: `unique` sulla voce dell'indice dei modelli

### Bioma della bozza
- **Inglese**: `biome`, `BIOMES`, `BiomeId`, `placeBiome`, `readBiomes`, `madeBiome`
- **Definizione**: il suolo che il generatore ha disegnato, su un asse chiuso (`grassland`, `forest`, `jungle`, `sand`, `snow`, `mountain`, `water`); un luogo è del bioma che ha più caselle nella sua bozza, un ambiente dice su quali sta (`biome`); uno che non lo dice sta sul bioma che il suo programma fa su un luogo di solo prato, se ne fa uno (`madeBiome`, T673, ADR-0353). Non è il clima della bozza, né il `Biome` degli strati (T661, ADR-0345).
- **Dove vive**: `src/kernel/distributions.ts`, `EnvironmentDef.biome`
- **Da non usare**: «clima» (è di `world.terrain`, ADR-0261), «terreno»

### Bozza
- **Inglese**: `draft`, `sampleDrafts`
- **Definizione**: il luogo come esce dal generatore continuo in Lua, prima del piano.
- **Dove vive**: `src/kernel/kernel.ts`, `Chunk.draft`
- **Da non usare**: nessuno
- **Fermo**: il valore `draft` di `stage`.

### Raggio
- **Inglese**: `reach`, `Reach`, `REACH`, `inReach`, `inReachOf`, `placeInReach`, `Walker`, `nextPace`, `measurePaces`
- **Definizione**: i luoghi che un viandante può raggiungere presto: entro poche caselle da lui, o sulla via che fa per i prossimi secondi al suo passo. Solo per un luogo in raggio il Concilio lavora: il piano, le cose nominate a terra, le cose nuove, il modello della sua struttura (T488, ADR-0245). Le bozze fuori raggio si vedono e si guardano soltanto.
- **Dove vive**: `src/kernel/reach.ts`, `src/kernel/kernel.ts` (`pumpDevelopment`, `pumpAsks`), `src/kernel/modeldirector.ts`
- **Da non usare**: «vista» (è ciò che la camera carica), «raggio del cerchio» (è il cerchio di simulazione, `circleRadius`), «distanza di caricamento»

### Layout
- **Inglese**: `layout`, `LayoutResult`
- **Definizione**: la procedura che porta una bozza al luogo finito: varchi, programma, sentieri, edifici del piano.
- **Dove vive**: `src/kernel/layout.ts`
- **Da non usare**: nessuno (`layouts` dei manifest sono gli ambienti: vedi «Ambiente»)

### Casella
- **Inglese**: `tile`, `tileAt`, `setTile`, `tileOf`, `tileIndex`, `tileNear`, `polarTile`, `CoronaTile`, `freeTile`, `freeTiles`, `runeTiles`, `solidTiles`, `propTiles`, `doorTiles`
- **Definizione**: l'unità del mondo: un'unità di three.js, una casella di terreno.
- **Dove vive**: `src/kernel/kernel.ts`, `src/render/terrain.ts`
- **Da non usare**: `cell` (per il mondo), `cella` (idem), `freeCell`, `freeCells`, `runeCells`, `solidCells`, `cellNear`, `propCells`, `doorCells`, `cellOf`, `cellIndex`, `polarCell`, `CoronaCell`; per le caselle anche i campi `cell` e `cells` (di `Placements`, `HoverInfo`, `Building`, `Overlay`, `water.ts`)
- **Fermo**: `world.tile`, `world.set_tile`, `tiles` nei manifest e in `ChunkView`.

### Cella
- **Inglese**: `cell`, `cells`
- **Definizione**: un posto della griglia di un programma MarkovJunior o di un modello; una cella piena è un voxel.
- **Dove vive**: `src/mj/engine.ts`, `src/kernel/forms.ts`
- **Da non usare**: nessuno

### Voxel
- **Inglese**: `voxel`, `voxels`, `vpt`
- **Definizione**: il cubetto di cui è fatto un modello; quanti per casella lo dice `vpt` (20 se non detto).
- **Dove vive**: `src/mj/mesh.ts`, `src/kernel/forms.ts`
- **Da non usare**: nessuno

### Facce fuse
- **Inglese**: `merge`, `meshMerged`, `voxel` (l'attributo), `VOXEL_ON`, `voxelGrain`, `addVoxelGrain`, `facesFused`, `FUSED`
- **Definizione**: la mesh di una forma del gioco in cui le facce dei voxel di una lettera, rivolte dallo stesso lato e con la stessa luce agli angoli (o una luce che cambia lungo un asse solo), sono rettangoli (il vetro no: l'ordine dei suoi triangoli è come si mescola), con un vertice in più dove il lato passa per l'angolo di un'altra faccia (niente crepe); la grana di ogni voxel la mette lo shader. Lo stesso aspetto con meno triangoli; `?nonfuse` mostra la mesh di prima (ADR-0287).
- **Dove vive**: `src/mj/mesh.ts`, `src/render/formmeshes.ts`, `src/render/materials.ts`
- **Da non usare**: `greedy meshing` (si dice dove si spiega da dove viene), `facce unite`, `mesh ottimizzata`

### Terreno
- **Inglese**: `terrain`, `TerrainDef`, `TerrainLayer`, `VOID_TERRAIN`
- **Definizione**: il tipo di una casella: nome, colore, strato, se blocca, azioni imparate. Dal contratto 0.2 un terreno del seme ha un `id` interno (`meadow`) e un `name` nella lingua del mondo («prato»); il codice e Lua lo cercano per codice, id o nome (`tileCodeOf`).
- **Dove vive**: `src/kernel/types.ts`, i moduli `generator` dell'universo
- **Da non usare**: `tile` (per il tipo), `TileDef`, `TileLayer`, `VOID_TILE`
- **Fermo**: `tiles` nei manifest, `TerrainDef.layer`.

### Grana del suolo
- **Inglese**: `grain`, `Grain`, `TerrainDef.grain`, `readGrain`, `grainOf`, `grainByName`, `grainKind`, `grainErrors`, `GRAIN_CELLS`, `GRAIN_LIMITS`, `MAT.ground`
- **Definizione**: le macchie di un voxel (1/20 di casella) che il materiale di un terreno mostra sopra il suo colore, il brecciolino, la ghiaia della massicciata, le foglie secche: `{ color, density }` (0-0,75 delle celle della cima, 0 nessuna), disegnate dallo shader del suolo, nessun triangolo in più, solo aspetto; un terreno che non la dice prende quella che dice il suo nome (ADR-0267).
- **Dove vive**: `src/kernel/grain.ts`, `src/render/terrainmesh.ts` (l'attributo `grain` delle cime), `src/render/materials.ts` (`addGrain`)
- **Da non usare**: `texture` (non è un'immagine), `copertura` (la copertura sono modelli a istanze, C1), `rumore`
- **Fermo**: `grain` nei manifest (`color`, `density`).

### Copertura del terreno
- **Inglese**: `cover`, `CoverKind`, `TerrainDef.cover`, `readCover`, `coverOf`, `coverErrors`, `coverOnTile`, `COVER_LIMITS`, `COVER_CAP`, la classe `cover`, `CoverLayer`, `Kernel.setCover`, `coverAt`, `Kernel.coverMask`, `coverModelId`, `chooseCover`, `genesis.cover`, `checkCover`, `COVER_CHECK`
- **Definizione**: ciò che cresce o giace sulla terra che si cammina di un terreno (ciuffi d'erba, sassolini, arbusti bassi, spighe): al più tre programmi della classe `cover`, ognuno 0-4 istanze a casella, sparsi con un hash fuori da sentieri, lotti, porte, varchi, cantine, rune e cose solide ferme, disegnati a istanze sulla finestra senza ombre; solo aspetto, si cambia a mondo acceso con un commit del Concilio (ADR-0269). La sceglie la Genesi per ogni terreno dal nome e dalla descrizione; un tipo che la libreria non ha ancora dice il suo `name` e il suo `look` e lo scolpisce il Paesaggista, con al più 600 triangoli a seme, niente che galleggi e i semi forme diverse (ADR-0275).
- **Dove vive**: `src/kernel/cover.ts`, `src/render/terrainmesh.ts` (lo spargimento), `src/render/cover.ts` (lo strato), `src/kernel/agents/cover.ts` (il Cartografo alla Genesi e a mondo acceso), `src/kernel/agents/sculptor.ts` (`checkCover`)
- **Da non usare**: `sottobosco` per il campo (il sottobosco è una copertura), `vegetazione` (è lo strato dei boschi), `decorazione`, `grana` (la grana sono macchie nello shader, ADR-0267)
- **Fermo**: `cover` nei manifest (`model`, `density`, `name`, `look`), la classe `cover`.

### Copertura dal nome
- **Inglese**: `coverByName`, `coverKind`, `withCoverByName`, `COVER_BY_NAME_MODELS`, `Kernel.setCoverByName`, `coverByNameOn`
- **Definizione**: la riparazione senza chiamate degli universi di prima: un terreno della terra che si cammina che non dice una copertura (nessun campo) prende quella del seme che dice il suo nome (prato, bosco, grano, sabbia; mai ciò che si calpesta), in memoria, mai scritta; il master la spegne con `coverByName: false` nel manifest dei terreni (ADR-0275).
- **Dove vive**: `src/kernel/cover.ts`, `Kernel.paletteOf`, la riga «Copertura dal nome» della console (`src/ui/console.ts`)
- **Da non usare**: `migrazione` (non scrive niente), `copertura automatica`
- **Fermo**: `coverByName` nel manifest dei terreni.

### Riparazione dei terreni
- **Inglese**: `terrainRepairSteps`, `terrainRepairPlan`, `TerrainRepairPlan`, `fallbackPatch`, `Kernel.repairTerrains`, `TERRAIN_REPAIR_FIELDS`, `TERRAIN_REPAIR_CLASSES`, `ownArmId`, `beforeTag`, `rolledBy`, il modo `terreno` di `--rigenera`
- **Definizione**: la riparazione a pagamento di un universo di prima (D6 B di T509): il Cartografo sceglie la copertura e ciò che il vento porta dei terreni della terra che si cammina che non li dicono, ogni linea che porta il braccio del seme ne prende uno suo, il Paesaggista scolpisce le coperture e i bracci che la libreria non ha; dove non riesce torna quello del seme. Ciò che i terreni già dicono resta (ADR-0296).
- **Dove vive**: `src/kernel/terrainrepair.ts`, `Kernel.repairTerrains`, `tools/generazione/genera.ts` (`npm run genera -- <u> --rigenera terreno`), `lab/scripts/terreno-ricco-prova.ts` (la prova pagata su Gemini)
- **Da non usare**: `migrazione` (non è del contratto), `rigenerazione dei modelli` (è l'altro modo, T411)
- **Fermo**: il tag `prima-della-rigenerazione-terreno`, il file `universes/.generation/<u>.rigenera-terreno.json`.

### Istanza promossa
- **Inglese**: `uncover`, `Uncovered`, `ChunkPlan.uncovered`, `ChunkView.uncovered`, `uncoveredKey`, `readUncovered`
- **Definizione**: un'istanza di copertura diventata una cosa del mondo (il sasso sotto cui sta la chiave): un'entità di un modulo posata dal kernel nel suo punto col suo aspetto, scritta nel piano del luogo, mai più disegnata come copertura (ADR-0269).
- **Dove vive**: `src/kernel/cover.ts`, `Kernel.uncover`, `src/kernel/agents/cartography.ts` (`ChunkPlan.uncovered`)
- **Da non usare**: `raccolta` (non si raccoglie la copertura), `spawn` (la posa il kernel, dal punto dell'istanza)
- **Fermo**: `uncovered` nei piani (`tile`, `model`, `n`, `module`, `seed`) e sul filo (`tile|model|n`).

### Rientro
- **Inglese**: `inset`, `TerrainDef.inset`, `readInset`, `insetOf`, `insetByName`, `insetKind`, `insetErrors`, `INSET_LIMITS`, `terrainLook`, `onTop`, `insetUnder`
- **Definizione**: quanto più in basso (negativo) o più in alto la cima di un terreno del suolo si disegna, in caselle, fra −0,2 e 0,2, sempre sotto un livello del rilievo; con ciò che vi sta sopra. Dove tocca un terreno più alto il lato che la mesh disegna è il **cordolo**. Solo aspetto: il kernel non lo legge; mai sul suolo di base `g`; un terreno che non lo dice prende quello del suo nome (ADR-0271).
- **Dove vive**: `src/kernel/inset.ts`, `src/render/terrainmesh.ts` (`groundY`, `terrainLook`), `src/render/entities.ts` (`onTop`)
- **Da non usare**: `scavo` (lo scavo cambia i livelli, C6), `offset`, `dislivello` (un dislivello è del rilievo)
- **Fermo**: `inset` nei manifest.

### Strada larga
- **Inglese**: `street`, `Street`, `streetOf`, `widenStreets`, `isRoad`, `sidewalkOf`, `EnvironmentDef.street`, `ChunkPlan.streets`, `STREET_WIDTH`, `MIN_ROAD`, `LayoutResult.widened`
- **Definizione**: dove la via del layout è una strada per il suo nome, le strade di un piano col segno `streets` allargate a 2-4 caselle (3 se l'ambiente non lo dice) sul suolo di base, col **marciapiede** ai lati dove il mondo ne ha uno; cambiano solo codici del suolo che si cammina, la rete è quella delle strade di prima (ADR-0271).
- **Dove vive**: `src/kernel/streets.ts`, `src/kernel/layout.ts`
- **Da non usare**: `sentiero` (un sentiero non si allarga), `viale` per il concetto
- **Fermo**: `streets` nei piani, `street` (`width`, `sidewalk`) negli ambienti.

### Modello allineato
- **Inglese**: `align`, `Align`, `TerrainDef.align`, `readAlign`, `alignErrors`, `alignKind`, `isLine`, `lineLook`, `LineKind`, `lineArms`, `lineShape`, `alignByName`, `withAlignByName`, `ARM_BY_NAME_MODELS`, `isArmModel`, `TerrainLook`
- **Definizione**: un terreno che si posa casella per casella in linee (binari, staccionata, cancellata, siepe, tubo) e si disegna coi **bracci** verso i vicini dello stesso codice invece che con un verso a caso: due opposti sono un tratto dritto, due ad angolo una curva, tre un incrocio, la fine il suo e l'opposto. Solo aspetto: una staccionata resta un muro solido, i binari suolo che si cammina; un terreno che non lo dice prende la linea del suo nome col braccio del seme, in memoria (ADR-0280).
- **Dove vive**: `src/kernel/align.ts`, `src/render/terrainmesh.ts` (i bracci, i sostitutivi), `Kernel.paletteOf`
- **Da non usare**: `muro` per la staccionata (non si disegna più come un muro), `modello orientato`, `tile direzionale`
- **Fermo**: `align` nei manifest (`line`, `none`).

### Braccio
- **Inglese**: `arm`, la classe `arm`, `armYaw`, `ARM_LENGTH`, `ARM_PREFIX`, `armOfKind`, `standInArm`, `checkArm`, `ARM_CHECK`, `ARM_LINE`
- **Definizione**: mezzo pezzo di una linea, dal mezzo di una casella (y = 0) al suo bordo (y = Y − 1, il davanti): un programma della classe `arm` (1 × 0,5 × 1 caselle), del Paesaggista; il kernel ne gira uno verso ogni vicino della linea. La faccia al bordo è uguale a ogni seme e da tutte e due le parti, perché il braccio della casella accanto è questo girato (ADR-0280).
- **Dove vive**: `src/mj/classes.ts`, `universe/models/arm-rails.xml` (e gli altri bracci del seme), `src/kernel/agents/sculptor.ts` (`checkArm`), `universe/prompts/agents/sculptor/landscaper.md` («Arms»)
- **Da non usare**: `segmento`, `mezzo binario` per il concetto (è un esempio), `tassello` (i tasselli sono delle strutture modulari)
- **Fermo**: la classe `arm`, i programmi `arm-rails`, `arm-fence`, `arm-railing`, `arm-hedge`, `arm-pipe` del seme.

### Modo di attraversare
- **Inglese**: `cross`, `Crossing`, `CROSSINGS`, `crossingOf`; i suoi valori `walk` (camminare), `swim` (nuotare), `none` (non attraversabile)
- **Definizione**: come un corpo passa una casella di un terreno: a piedi, a nuoto (solo un liquido: l'acqua `w` e `o` di ogni universo dal contratto 0.10), per niente. `solid` resta ciò che non si cammina; il modo di attraversare dice come si passa ciò che non si cammina (ADR-0224).
- **Dove vive**: `src/kernel/nature.ts`, `TerrainDef.cross`, i moduli `generator` dell'universo
- **Da non usare**: `passabile` (per l'acqua: si nuota, non si cammina), `invalicabile` (per l'acqua), `walkable` (per ciò che si nuota)
- **Fermo**: `cross`, `walk`, `swim`, `none` nei manifest (contratto 0.10).

### Fisica del terreno
- **Inglese**: `TerrainPhysics`, `terrainPhysics`, `terrainPhysicsErrors`, `physicsOf`, `TERRAIN_LIMITS`; i campi `speed` (il passo), `fatigue` (la fatica), `depth` (la profondità, `shallow` o `deep`, `WaterDepth`), `air` (l'aria)
- **Definizione**: le primitive della fisica di un terreno, dati che il Fisico scrive entro i tetti del kernel: il modo di attraversare, il passo (a piedi 0,3-1,5, a nuoto 0,2-0,6), la fatica a nuoto (1-6), la profondità dell'acqua, l'aria (ADR-0224).
- **Dove vive**: `src/kernel/nature.ts`, `src/kernel/agents/genesis.ts` (`genesis.physics`)
- **Da non usare**: `velocità` (per il passo di un terreno), `pescaggio` (per l'acqua: è dello scafo; l'acqua ha la profondità), `stamina`
- **Fermo**: `speed`, `fatigue`, `depth`, `air` nei manifest.

### Rimodellare la fisica
- **Inglese**: `reshape`, `reshapePhysics`, `reshapedTerrain`, `reshapedGravity`, `keptNature`, `crossingBreaks`, `RESHAPE_TASK` (`physics.reshape`), l'incarico del Referente `physics`
- **Definizione**: il Fisico che cambia a mondo acceso la fisica di un terreno (modo di attraversare, passo, fatica, profondità, aria) o la gravità del mondo, entro i tetti del kernel, con un commit del Concilio; ciò che sconnetterebbe un luogo o ne cambierebbe le caselle si rifiuta col motivo (T452, ADR-0235).
- **Dove vive**: `src/kernel/reshape.ts`, `src/kernel/agents/physicist.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «ricalibrare», «aggiornare la fisica» (è il Fisico che rimodella), «patch»
- **Fermo**: il compito `physics.reshape` e l'incarico `physics` del Referente.

### Nuotare
- **Inglese**: `swim`, `swimming`, `swimsAt`, `bodyFree`, `swimmingTick`, `swimTick`, `tooLoadedToSwim`, `SWIM_LOAD`, `SWIM_SINK`, `WALK_ENERGY`, `DROWN_HEALTH`, `deepWaterAt`, `DEEP_WATER`, `DEEP_WIDTH`
- **Definizione**: ciò che fa il corpo di un viandante su una casella che si nuota: il passo del terreno, la fatica che il kernel aggiunge, immerso fino al petto; nell'acqua profonda non entra chi porta più di metà della portata o una cosa sopra la testa. Dove valgono le regole dell'idrografia l'acqua profonda è anche quella col letto a `DEEP_WATER` livelli sotto il pelo (un fiume largo quattro caselle, un lago lontano dalla riva; T703, ADR-0379). Gli NPC e le cose non nuotano (`free`); il viandante sì (`bodyFree`, anche nel passo del server) (T438, ADR-0225).
- **Dove vive**: `src/kernel/swim.ts`, `src/kernel/kernel.ts`, `src/kernel/course.ts`, `src/render/entities.ts` (`swimLimbs`, `swimFloor`)
- **Da non usare**: `camminare sull'acqua`, `guadare` (per nuotare: il guado si cammina, ed è una casella sua), `galleggiare` (per il corpo; è degli scafi, T439)
- **Fermo**: la causa `annegato` di `player.death`.

### Gradino
- **Inglese**: `STEP`, `JUMP`, `CLIMB`, `acrossRise`, `riseBetween`, `riseOnStep`, `steepOf`
- **Definizione**: il dislivello fra due caselle vicine che un corpo cammina sempre, in salita e in discesa: mezza casella (2 livelli, `STEP`). Oltre è un **dirupo**, che non si cammina: fino a una casella si salta (`JUMP`), fino a tre si arrampica con un mezzo (`CLIMB`, ADR-0252), oltre si costruisce. Due caselle nuotate si uniscono qualunque sia il loro livello; nei piani col segno dell'idrografia solo entro il salto (una cascata non si risale, T703, ADR-0379). La collisione lo controlla sui lati fra le caselle sotto un corpo, non sulle diagonali (T474, ADR-0250). Il gradino di un modello è un'altra misura (`stepOf`, un quinto di casella).
- **Dove vive**: `src/kernel/network.ts`, `src/kernel/kernel.ts` (`free`, `bodyFree`, `freeReal`), `src/kernel/npc/places.ts`
- **Da non usare**: «scalino», «pendenza» (un pendio di gradini si cammina; il salto è il movimento che supera un dirupo basso)

### Chi cammina da sé
- **Inglese**: `walksByItself`, `stopsWalkers`, `saidSolid`, `bodyRadius`
- **Definizione**: ciò che si muove coi suoi passi: una persona, un animale (una `persona` nel manifest), una cosa con un `wander`; non un veicolo, che muove il kernel. Non ferma nessuno, sé stesso per primo, qualunque cosa dica `physics.solid`, e fino alla taglia Media è largo al più quanto il viandante (T807, ADR-0434).
- **Dove vive**: `src/kernel/body.ts`, `src/kernel/kernel.ts` (`spawnModuleEntity`, `isSolidModule`)
- **Da non usare**: «corpo solido» per una persona, «NPC mobile», «semovente»

### Vano sulla via
- **Inglese**: `Doorway`, `doorway`, `intoLine`; dentro le case piccole `HouseWays`, `HouseBox`, `houseAt`, `HOUSE_HALF`
- **Definizione**: il passaggio di una porta che non sta nel mezzo delle caselle, sul bordo fra due o a un quarto, in un muro largo fino a una casella: la via della gente lo prova di fianco, fino a due caselle più in là, e chi la cammina si mette in linea e va dritto; in una casa piccola la via va su punti a un quarto di casella (T807, ADR-0434). L'**apertura** è un'altra cosa: la voce con l'anta di un complesso.
- **Dove vive**: `src/kernel/npc/places.ts`, `src/kernel/npc/route.ts`, `src/kernel/npc/houses.ts`
- **Da non usare**: `opening` (è l'apertura dei complessi), «varco» (è di un luogo, verso il luogo accanto)

### Arrampicarsi
- **Inglese**: `climb`, `climbTo`, `climbOffer`, `climbReach`, `climbOf`, `climbLine`, `ClimbComp`, `ClimbRefusal`, `CLIMB_ACTION`, `CLIMB_WORDS`, `fallFromClimb`, `carriedBody`, `bonus.climb`
- **Definizione**: il movimento del kernel che porta un corpo su o giù per un dirupo accanto, più alto di un gradino e al più di tre caselle, con un mezzo la cui portata basta: ciò che si indossa o si impugna (`bonus.climb`, la corda) o uno stato (`climb`, che «Altro…» dà); lento e faticoso, interrotto da un colpo, una spinta o l'energia a zero, e il corpo torna al piede della parete. «Arrampicati» e «Calati giù» nel menu della casella. In molti lo fa il server, che porta il corpo (T477, ADR-0252). Le persone non si arrampicano.
- **Dove vive**: `src/kernel/climb.ts`, `src/kernel/kernel.ts` (`climbTick`), `src/session/server.ts` (`leap`, `landed`), `src/session/thin.ts`, `src/render/entities.ts`
- **Da non usare**: «scalare» (in un identificatore: `climb`), «salire» (è anche il gradino e la scala), «issarsi»
- **Fermo**: `climb` di un bonus e di uno stato, l'azione `_climb` del menu, il messaggio `jump`.

### Immergersi
- **Inglese**: `dive`, `surface`, `diveOffer`, `diveTick`, `diving`, `diveDepthOf`, `DiveComp`, `DiveRefusal`, `DIVE_ACTION`, `SURFACE_ACTION`, `DIVE_WORDS`, `DIVE_DEPTH`, `acrossTheSurface`, `readDive`
- **Definizione**: il movimento del kernel che porta il corpo di chi nuota sotto la superficie fino al letto, dove il mondo ha un fondale (il rilievo vero) e l'acqua è profonda almeno una casella e mezza: «Immergiti» nel menu dell'acqua, «Risali» o Spazio per tornare su, e su da sé quando il fiato (l'ossigeno, in ogni mondo per l'immersione) finisce. Sott'acqua il corpo nuota solo per l'acqua, il letto che sale lo solleva, e ciò che giace sul fondo si raggiunge solo così; da sott'acqua niente di ciò che sta sopra. In molti la profondità la tiene il server (T481, ADR-0323). Le persone non si immergono.
- **Dove vive**: `src/kernel/dive.ts`, `src/kernel/kernel.ts` (`diveTick`, `breathingTick`), `src/session/server.ts` (`outOfReach`), `src/session/thin.ts`, `src/render/entities.ts`, `src/render/renderer.ts`, `src/render/terrain.ts` (`buildCut`)
- **Da non usare**: «tuffarsi» (è un salto nell'acqua), «nuotare sott'acqua» (in un identificatore: `dive`), «affondare» (è di ciò che non galleggia)
- **Fermo**: le azioni `_dive` e `_surface` del menu, il componente `dive`, `OtherView.dive` sul filo.

### Scala a pioli
- **Inglese**: `ladder` (il campo del manifest, `{ reach }`), `ladderOf`, `ladderFace`, `ladderSeat`, `climbTarget`, `LADDER_WORDS`, `LADDER_FATIGUE`
- **Definizione**: una cosa del mondo che il kernel appoggia a una parete del terreno, al piede, sul bordo della casella e girata verso la parete: un mezzo del luogo, che dà l'arrampicata su quella parete (entro la sua portata, al più tre caselle) a chiunque la usi, senza corda e con metà della fatica. «Sali la scala» e «Scendi la scala» nel menu della casella sopra o sotto e della scala stessa. Dove nessuna parete è vicina il kernel non la mette. In molti la sale il server. Le persone non la usano. Nel seme il modulo `object.ladder` (T610, ADR-0305).
- **Dove vive**: `src/kernel/climb.ts`, `src/kernel/kernel.ts` (`climbOffer`, `ladderSeat`, `placementsOf`), `src/kernel/validator.ts`, `universe/modules/object.ladder/`, `universe/models/ladder.xml`, `src/render/entities.ts`
- **Da non usare**: «scaletta», «scala» da sola in un identificatore (è anche la scala di un edificio e la scala di misura), `stair`
- **Fermo**: il campo `ladder` del manifest e `reach`, l'id `object.ladder`, l'azione `_climb`.

### Rete
- **Inglese**: `network`, `Network`, `placeNetwork`, `networkOf`, `PlaceGround`, `NetworkRules`, `apart`, `stranded`
- **Definizione**: ciò che di un luogo è unito sui gradini al suo primo varco: gli altri varchi, le porte, l'orlo del lotto di un blocco e di un approdo, i sentieri, i moli, la partenza del mondo; lì il kernel mette ciò che il mondo dà per raggiungibile, e le persone vi camminano. Derivata dal piano, mai salvata; dove un dislivello ne stacca un pezzo il kernel scava una rampa, e ciò che nessuna rampa raggiunge resta staccato e il kernel lo dice (T474, ADR-0250).
- **Dove vive**: `src/kernel/network.ts`, `src/kernel/kernel.ts` (`networkOf`, `placementsOf`)
- **Da non usare**: «grafo dei gradini» (è come lo si conta), «rete stradale» (e il grafo, `graph`, è quello del mondo)

### Rampa
- **Inglese**: `ramp`, `ramps`, `evenRamp`, `moved`, `addMoved`, `readMoved`, `MAX_RAMPS`, `RAMP_SOURCES`, `MAX_MOVED`
- **Definizione**: la via che il kernel pareggia perché ciò che un dislivello stacca torni sulla rete: la più corta fra le caselle non raggiunte, ognuna il più vicino possibile al suo livello con ogni gradino entro mezza casella, le caselle ferme (il bordo, i lotti, l'acqua) passate come sono. È la terra che muove, casella per casella, come gli scavi: nel luogo (`Chunk.ramps`) e ai client sottili (`ChunkView.ramps`) (T474, ADR-0250).
- **Dove vive**: `src/kernel/network.ts`, `src/kernel/kernel.ts` (`placeLevels`), `src/session/thin.ts`
- **Da non usare**: «scala» (è una cosa del mondo), «sentiero» (è scavato nelle caselle solide; la rampa muove i livelli), «terrapieno»
- **Fermo**: il campo `ramps` di `ChunkView`.

### Scavo del layout
- **Inglese**: `cut`, `TerrainDef.cut`, `readCut`, `cutOf`, `cutErrors`, `CUT_LIMITS`, `cutLevels`, `CutGround`, `Network.cut`, `ChunkPlan.cuts`, `cutGround`, `fillCut`
- **Definizione**: quanti livelli (uno o due, un quarto di casella ciascuno) scendono le caselle di un terreno che si scava dove il layout di un luogo nuovo lo scrive: un fosso lungo il campo, la trincea di una ferrovia, una strada incassata. È un dislivello vero, che il corpo, la rete e l'acqua sentono: mai più di un gradino sotto un vicino aperto a cui era unito, mai sul bordo, sui lotti, sull'acqua; la sua terra va con quella delle rampe, derivata dal piano e mai salvata; l'acqua riempie il fosso che scende sotto la sua superficie (un canale). Solo sul suolo che si cammina, mai sul suolo di base `g`, solo nei piani col segno `cuts` (T550, ADR-0284).
- **Dove vive**: `src/kernel/cut.ts`, `src/kernel/network.ts` (`cutLevels`), `src/kernel/kernel.ts` (`networkOf`, `cutGround`, `fillCut`)
- **Da non usare**: `scavo` da solo (è `dig`, che il mondo salva, `Kernel.dig`), `rientro` (è solo aspetto, sotto un livello), `fosso` per il concetto (è un terreno), `trincea`
- **Fermo**: `cut` nei manifest dei terreni, `cuts` nei piani dei luoghi.

### Enclave
- **Inglese**: `enclave`, `Enclave`, `enclaves`, `ENCLAVE_TILES`, `markBehind`, `leftBehind`
- **Definizione**: una parte di un luogo che si cammina per quattro caselle o più e che solo un dirupo stacca dalla sua rete (una cengia, una mesa, una conca), col suo valico; resta tale solo dove l'asprezza del luogo la concede, altrimenti il kernel la unisce con una rampa. Mai un varco, una porta, un sentiero, se non **dietro una cascata** (`Enclave.fall`): ciò che solo una cascata univa alla rete resta com'è, tenuta qualunque sia l'asprezza, senza rampe, e ci si arriva arrampicando o col mezzo (T703, ADR-0379). Il Cartografo vi può mettere una cosa da trovare col posto `enclave` (T474, ADR-0250).
- **Dove vive**: `src/kernel/network.ts`, `src/kernel/agents/cartography.ts` (`Where`, `reliefLine`), `src/kernel/kernel.ts` (`draftRelief`)
- **Da non usare**: «isola» (è dell'arcipelago), «sacca» (è ciò che caselle solide staccano, e il layout unisce con un sentiero), «zona irraggiungibile»
- **Fermo**: il valore `enclave` di `where` nei piani.

### Valico
- **Inglese**: `pass`, `meansOf`, `Means`
- **Definizione**: il dislivello più piccolo fra un'enclave e la rete, dove la si raggiunge; dice il mezzo che chiede: il salto fino a una casella, l'arrampicata fino a tre, oltre costruire (gradini scavati, una scala, un ponte) (T474, ADR-0250). Nello studio di T459 era «il passo».
- **Dove vive**: `src/kernel/network.ts`
- **Da non usare**: «passo» (è il passo di un terreno e quello del server), «soglia»

### Asprezza
- **Inglese**: `roughness`, `Roughness`, `ROUGHNESS`, `ROUGHNESS_NAME`, `ROUGHNESS_QUOTA`, `ROUGH_EDGES`, `FLAT_SPAN`, `roughnessOf`, `keptPass`, `readRoughness`, `regionRoughness`
- **Definizione**: quanto è aspro un luogo per la regola 10 dei gradini: piana o collinare (ogni parte unita alla rete), montuosa (enclavi fino al 15 % delle sue caselle camminate, col valico entro un salto e, da T477, entro un'arrampicata), impervia (fino al 35 %, ogni valico). Il kernel la misura dal rilievo senza chiamate (la quota dei lati oltre un gradino); il master la può dire per una regione sua, e vale per i luoghi nuovi, scritta nel piano (T474, ADR-0250).
- **Dove vive**: `src/kernel/network.ts`, `src/kernel/atlas.ts` (`Region.roughness`), `src/kernel/agents/cartography.ts` (`ChunkPlan.roughness`), `src/ui/regions.ts`
- **Da non usare**: «difficoltà», «pendenza», «zona» (lo studio di T459 diceva «le zone»)
- **Fermo**: `roughness` e i valori `flat`, `hilly`, `mountainous`, `rugged` nell'atlante e nei piani.

### Automa
- **Inglese**: `automaton`, `AutomatonSpec`, `AutomatonFamily`, `AutomataEngine`, `AUTOMATON_FAMILIES`, `LOAD_BUDGET_MS`, `MAX_AUTOMATA`, `AUTOMATON_TASK` (`physics.automaton`)
- **Definizione**: un automa cellulare del kernel dichiarato in `universe.json → nature.automata`, di una delle cinque famiglie (`flow` a due celle per lato di casella sotto D3, `wind` D2Q9, `diffuse`, `table`, `rules` in MarkovJunior su `Stepper`), con parametri come dati entro un carico statico fisso (`LOAD_BUDGET_MS` 2,0 ms/tick), deterministico dal seme del mondo e fermato da `pace: hold`. Lo dichiara il Fisico (`physics.automaton`), mai il Lua (T482, ADR-0254).
- **Dove vive**: `src/kernel/automata.ts`, `src/kernel/nature.ts`, `src/kernel/agents/physicist.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «simulatore», «shader fisico», «sistema cellulare»
- **Fermo**: `nature.automata`, le famiglie `flow`, `wind`, `diffuse`, `table`, `rules`, il compito `physics.automaton` e l'incarico `automaton` del Referente.

### Campo
- **Inglese**: `field`, `FieldSample`, `FlowSample`, `WindSample`, `FlowField`, `WindField`, `DiffuseField`, `TableField`, `RulesField`, `FIELD_ADD_LIMITS`, `world.field`, `world.field_add`
- **Definizione**: lo stato vivo sulla finestra dei luoghi caricati di un automa del kernel (una o più finestre per gruppi di luoghi vicini, `clusterChunks`), campionato da Lua con `world.field(id, x, y)` (copia fresca: vettore per `flow`/`wind`, numero per scalari e discreti) e alimentato a eventi con `world.field_add(id, x, y, amount)` entro i tetti per chiamata e per tick (V-048). Diverso dal **campo di potenziale** di MarkovJunior (`<field>` in `src/mj/infer.ts`) e dal campo dei livelli del rilievo (`fieldAt`) (T482, ADR-0254).
- **Dove vive**: `src/kernel/automata.ts`, `src/kernel/kernel.ts`, `src/kernel/prelude.lua`, `src/kernel/sandbox.ts`
- **Da non usare**: «griglia» (è del motore MarkovJunior), «mappa fisica»
- **Fermo**: l'API Lua `world.field` e `world.field_add`.

### Vento del mondo
- **Inglese**: `worldWind`, `windId`, `windSpecOf`, `WindHere`, `relativeWind`, `windHere`, `WIND_MAX`, `world.wind`
- **Definizione**: il primo automa `wind` che un mondo dichiara, a una cella per casella (la più fine che il carico fisso regge accanto all'acqua di D3), letto nelle unità del mondo (1 il vento dominante più forte, una raffica fino a 1,5): ciò che sentono la vela, il fuoco di `sys.fire`, l'erba, gli alberi e il fumo; per Lua `world.wind(x, y)`, una copia; in uno specchio ciò che dice la vista grossolana del server (T484, ADR-0255).
- **Dove vive**: `src/kernel/wind.ts`, `src/kernel/kernel.ts`, `src/kernel/prelude.lua`, `src/kernel/sandbox.ts`
- **Da non usare**: «meteo», «brezza» (è testo del mondo), «vento del materiale» (era l'oscillazione uguale dappertutto, `U.wind`)
- **Fermo**: l'API Lua `world.wind` e i campi `vx`, `vy`, `speed` della sua copia.

### Acqua del mondo
- **Inglese**: `waterId`, `waterSpecOf`, `flowing`, `waterCellOf`, `FlowCell`, `flowCell`, `flowTick`, `tileWater`, `waterSays`, `moveBed`
- **Definizione**: il primo automa `flow` che un mondo dichiara, a due celle per lato di casella (D3), al posto di `water.ts`: legato dai piani dei luoghi (il letto, l'acqua, il mare che tiene il suo livello, le sorgenti del disegno, le cascate chiuse, i muri), passato a blocchi che dormono, scavato da `kernel.dig` dentro di lui; ciò che se ne vede va nei piani come andava quello di `water.ts` (la terra che bagna, l'acqua che si asciuga), l'acqua che i luoghi disegnano mai; le sue correnti portano chi nuota e gli scafi. Senza un `flow`, `water.ts` come prima; in uno specchio niente (T483, ADR-0328).
- **Dove vive**: `src/kernel/currents.ts`, `src/kernel/automata.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «idrodinamica», «acqua viva», «acqua del Fisico» (la dichiara il Fisico, ma è del mondo)
- **Fermo**: il primo `flow` di `nature.automata` è l'acqua del mondo.

### Sorgenti del disegno
- **Inglese**: `rest`, `seep`, `DEFAULT_SEEP`, `drawnLevels`, `refreshRest`
- **Definizione**: ciò che tiene l'acqua che un luogo disegna dove la disegna: ogni sua cella dell'acqua del mondo ha il livello del disegno (`rest`: i luoghi col terreno di prima che l'acqua scorresse e senza scavi) e ne riceve o perde `seep` della differenza al secondo (1 se non detto); così un lago a cui una buca ha bevuto torna al suo livello e la pioggia di Lua se ne va. Il mare non ne ha: tiene il suo livello come sorgente (T483, ADR-0328).
- **Dove vive**: `src/kernel/automata.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «falda», «livello di riposo», «sorgenti» da solo (le `sources` di `flow` sono i terreni a livello costante)
- **Fermo**: `seep` nella specifica di un automa `flow` di `nature.automata`.

### Sonno di un campo
- **Inglese**: `FLOW_BLOCK`, `FLOW_SLEEP`, `awake`, `wake`, `wakeAll`, `dirty`
- **Definizione**: un automa `flow` si passa a blocchi di 16 celle per lato: un blocco in cui niente si è mosso dorme coi tubi a zero finché qualcosa lo sveglia (l'acqua da un vicino, uno scavo, una sorgente di Lua); deterministico come il campo, e la quantità è la stessa di quando tutto gira: un lago fermo costa nulla, un'onda i blocchi che attraversa (T483, ADR-0328).
- **Dove vive**: `src/kernel/automata.ts`
- **Da non usare**: «pausa» (è del ritmo del mondo, `pace: hold`), «riposo» (è di `water.ts`, `rest()`)

### Corrente
- **Inglese**: `currentAt`, `currentHere`, `CurrentHere`, `CURRENT`, `currentTick`; dei fiumi `PlaceCourse.current`, `riverCurrent`, `RIVER_CURRENT`, `hydroCurrentAt`
- **Definizione**: la velocità dell'acqua del mondo in un punto, dai tubi che attraversano la sua cella, in caselle al secondo (dove l'acqua è profonda almeno 0,05): porta chi nuota dove il kernel lo muove, al più 0,8 caselle al secondo (sotto il nuoto più lento: se ne esce sempre), e lo scafo non all'ancora al più 1,5, mai contro ciò che lo ferma. In molti porta gli scafi, che muove il server, non chi nuota (T483, ADR-0328). Dove l'acqua non è un automa, sui fiumi dell'idrografia è un dato del corso: a valle, dalla larghezza e dalla pendenza (T705, ADR-0383).
- **Dove vive**: `src/kernel/currents.ts`, `src/kernel/course.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «flusso» (è dei tubi, `fx0`…), «deriva» (è di ciò che il vento porta, `drift`)

### Vento dominante
- **Inglese**: `prevailing`, `prevailingAt`, `PREVAILING`, `days`
- **Definizione**: il vento che entra nella finestra di un automa `wind` e vi soffia dove niente lo devia: la media della specifica (`prevailing`, o una direzione della rosa dal seme) girata e calmata lentamente col giorno del mondo e il seme, quattro chiavi al giorno, mai con l'orologio (T484, ADR-0255).
- **Dove vive**: `src/kernel/automata.ts`
- **Da non usare**: «vento di fondo», «inflow» (è il campo del reticolo)
- **Fermo**: `prevailing` nella specifica di un automa `wind` di `nature.automata`.

### Vista grossolana del vento
- **Inglese**: `WindView`, `windViewOf`, `windViewAt`, `windView`, `readWindView`, `windInView`, `viewCorner`, `WIND_VIEW`, `applyWind`
- **Definizione**: ciò che un client riceve e disegna del vento: una cella ogni tre caselle su 108 × 90 attorno al viandante, due byte con segno a cella in base64 e il vento dominante, al più due volte al secondo del mondo e solo quando cambia (`update.wind`), letta senza fidarsi; da soli il kernel la fa per il renderer (T484, ADR-0255, V-049).
- **Dove vive**: `src/kernel/wind.ts`, `src/kernel/kernel.ts`, `src/session/server.ts`, `src/session/client.ts`, `src/render/materials.ts`
- **Da non usare**: «mappa del vento», «vento compresso»
- **Fermo**: il campo `wind` di `welcome` e `update` e i campi `x`, `y`, `w`, `h`, `cell`, `p`, `data` di `WindView`.

### Vela
- **Inglese**: `sail`, `sailPolar`, `sailPush`, `saysSail`, `SAIL`
- **Definizione**: la parte della spinta di un veicolo sull'acqua che dà il vento del mondo (`vehicle.sail`, 0-1), come la polare dice l'angolo fra la prua e il vento (al traverso tutto, in poppa 0,7, controvento niente); il resto dai remi; senza vento o senza vela la spinta di prima. La Fucina la dà (0,75) a ciò che il nome dice un veliero (T484, ADR-0255).
- **Dove vive**: `src/kernel/vehicle.ts`, `src/kernel/wind.ts`, `src/kernel/vehicleclaim.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «velatura», «potenza del vento» (`power` è ciò che chiede Lua)
- **Fermo**: `sail` nel `vehicle` dei manifest.

### Ciò che il vento porta
- **Inglese**: `windborne`, `Windborne`, `TerrainDef.windborne`, `CoverKind.windborne`, `readWindborne`, `windborneErrors`, `windborneByName`, `sheddingOf`, `Shedding`, `ShedParticle`, `Kernel.shedding`, `PARTICLE_KINDS`, `ParticleKind`, `WINDBORNE_LIMITS`, `WindborneLayer`, `PARTICLE_LOOK`, `WINDBORNE`, `moteStep`
- **Definizione**: ciò che il vento del mondo stacca da un terreno o dalla sua copertura, a due livelli della stessa primitiva: le **particelle** (foglie, petali, polline, lanugine, pula, polvere, sabbia, neve; su un liquido la **spruzzaglia** dove l'onda rompe sulla riva), solo aspetto, mosse sul client dalla vista grossolana del vento, a istanze sotto un tetto misurato sul frame, mai nello stato né sul filo; e le **cose portate**, un modulo con la sua deriva che il kernel posa dal seme sui luoghi di quel terreno (al più tre a luogo, solo in un mondo col vento). Un terreno che non lo dice prende ciò che dice il suo nome (le terre aride il cespuglio rotolante del seme), un tipo di copertura ciò che dice l'id del suo programma; un elenco vuoto, niente (T551, ADR-0294).
- **Dove vive**: `src/kernel/windborne.ts`, `src/kernel/cover.ts`, `src/kernel/kernel.ts` (`shedding`, `scatterWindborne`), `src/render/windbornestep.ts`, `src/render/windborne.ts`
- **Da non usare**: «particellare», «effetti del vento», «spruzzi» per il tipo (è `spray`), «detriti»
- **Fermo**: `windborne` nei terreni e nei tipi di copertura (`kind`, `module`, `rate`, `color`) e i nomi dei tipi di particella.

### Deriva
- **Inglese**: `drift`, `physics.drift`, `body.drift`, il componente `drift` (`vx`, `vy`), `DRIFT`, `driftOf`, `readDrift`, `driftErrors`, `driftWay`, `saysDrift`, `thingsOnPlace`, `Kernel.driftTick`, `rollOn`, `TUMBLEWEED`
- **Definizione**: quanto il vento del mondo porta una cosa leggera e secca (0-1, al più 5 di massa: un cespuglio rotolante 0,85): il kernel la fa andare verso la via del vento nel tick, prima dei solidi, dove una cosa sta (mai l'acqua, ciò che è solido, un dislivello, il mondo non caricato), solo le più vicine a un viandante (`DRIFT.moving`, 32, entro `DRIFT.reach`), spinta da chi ci cammina contro; il renderer la fa rotolare. In molti la muove il server. La scrive il Fisico; un nome che dice un cespuglio rotolante la prende senza chiamate (T551, ADR-0294).
- **Dove vive**: `src/kernel/windborne.ts`, `src/kernel/kernel.ts`, `src/kernel/agents/forge.ts`, `src/render/entities.ts` (`rollOn`), `universe/modules/object.tumbleweed/`
- **Da non usare**: «trascinamento», «rotolamento» per il campo (rotolare è il disegno), `vel` (la spinta di `sys.physics`, un'altra cosa)
- **Fermo**: `drift` nella fisica dei manifest; il componente `drift` lo scrive solo il kernel.

### Rialzo sintetico
- **Inglese**: `syntheticRise`, `Rise`, `riseOn`
- **Definizione**: i livelli che un test o la console aggiungono alla terra dei luoghi caricati (mai all'acqua né ai lotti) per vedere la regola 10 dei gradini al lavoro su dirupi che il rilievo di oggi non ha; mai salvato, mai da Lua, mai sul filo (T474, ADR-0250).
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: «rilievo vero» (è quello del generatore, R1), «scavo» (è `dig`, che il mondo salva)

### Annegare
- **Inglese**: `drown`, `DROWNED`
- **Definizione**: morire nell'acqua: a energia finita la salute scende come per la fame e la sete, e a zero è una morte della partita, con il suo livello (`player.death`, causa «annegato») (T438, ADR-0225).
- **Dove vive**: `src/kernel/swim.ts`, `Kernel.swimmingTick`
- **Da non usare**: `affogare`, `affondare` (per il corpo: è delle navi, T440)
- **Fermo**: la causa `annegato`.

### Segno del nuoto
- **Inglese**: `ChunkPlan.swim`, `LayoutOptions`
- **Definizione**: il segno che il kernel scrive su ogni piano che fa da T438: il layout di quel luogo conta come via l'acqua che si nuota e non la scava mai; un piano senza segno è di prima e tiene i sentieri che ha scavato sull'acqua (ADR-0225, come `vpt` per i timbri a 16).
- **Dove vive**: `src/kernel/agents/cartography.ts`, `src/kernel/layout.ts`, `Kernel.layoutOf`
- **Da non usare**: `nuoto` (per il segno), `water` (per il campo)
- **Fermo**: `swim` nei piani dei luoghi.

### Arcipelago
- **Inglese**: `archipelago` (`nature.geography`), `islandDraft`
- **Definizione**: un mondo di isole nel mare aperto, che la natura dice alla Genesi (i Pirati): la terra sta solo dentro le isole del kernel, attorno il mare (T441, ADR-0229).
- **Dove vive**: `src/kernel/islands.ts`, `src/kernel/nature.ts`, `universe.json → nature`
- **Da non usare**: `reame` (è delle 4 × 4 zone), `oceano` (per la geografia)
- **Fermo**: `archipelago` in `nature.geography`.

### Isola
- **Inglese**: `Island`, `islandOf`, `islandsNear`, `islandOfPlace`, `shoreAt`, `Region.island`, `islandRegion`
- **Definizione**: una terra di un arcipelago, una per cella di 10 luoghi, decisa dal solo seme e ferma; la sua riva è una spiaggia che si cammina, un approdo. Il Cartografo le dà il nome col primo luogo che vi pianifica (una regione dell'atlante con `island`, che non è una regione dei luoghi) (T441, ADR-0229).
- **Dove vive**: `src/kernel/islands.ts`, `src/kernel/atlas.ts`, `world/atlas.json`
- **Da non usare**: `continente` (per un'isola), `regione` (per l'isola: la regione la nomina soltanto)
- **Fermo**: `island` nelle regioni dell'atlante; l'id `i,j` della cella.

### Vuoto
- **Inglese**: `void` (`nature.geography`, lo strato del terreno), `VOID_CODE` (`~`), `voidTerrain`, `isVoid`, `voidDraft`, `voidGates`, `OPEN_VOID`
- **Definizione**: l'assenza del pavimento, in un mondo che la natura dice del vuoto: una casella che non si cammina, non si nuota e non si salta, senz'aria, dove niente si posa e che il layout non scava; a schermo non ha suolo e ci si vedono le stelle. È un terreno del kernel, non di un manifest; fra due terre del vuoto si va solo con la capsula (T445, ADR-0233; T448, ADR-0234).
- **Dove vive**: `src/kernel/nature.ts`, `src/kernel/islands.ts`, `src/kernel/layout.ts`, `src/render/terrain.ts`
- **Da non usare**: `spazio` (per la casella: lo spazio è l'ambientazione), `abisso`, `baratro` (si cade: nel vuoto non si cade, ci si ferma al bordo); il «vuoto» del codice `?` è la casella che manca, un'altra cosa
- **Fermo**: `void` in `nature.geography`, il codice `~` e lo strato `void`.

### Stazione
- **Inglese**: `station`, `body` di `Island`, `Body`
- **Definizione**: una terra costruita del vuoto, squadrata, sul reticolo delle isole; il suo pavimento è il sentiero della palette (la lamiera, i ponti), su cui gli ambienti costruiscono. La partenza è una stazione (T445, ADR-0233).
- **Dove vive**: `src/kernel/islands.ts`
- **Da non usare**: `base`, `astronave` (è un veicolo, T448)
- **Fermo**: `body: station` di `world.islands`.

### Asteroide
- **Inglese**: `asteroid`, `body` di `Island`, `ASTEROID_ONE_IN`, `ASTEROID_RADIUS`
- **Definizione**: una terra di roccia, polvere e ghiaccio del vuoto, più piccola di una stazione, una su tre sul reticolo delle isole (T445, ADR-0233).
- **Dove vive**: `src/kernel/islands.ts`
- **Da non usare**: `pianeta` (è un'altra cosa: una fascia lontana dello stesso piano, T449), `meteora`
- **Fermo**: `body: asteroid` di `world.islands`.

### Aria
- **Inglese**: `air` (dei terreni, degli ambienti, delle regioni del master e dei veicoli), `EnvironmentDef.air`, `airAt`, `airOf`, `regionAir`, `world.air_at`
- **Definizione**: se un corpo respira in un punto del mondo: una proprietà di caselle, luoghi e veicoli, mai un gas. La dice la prima fonte che parla: il ponte di un veicolo che la tiene, il terreno senz'aria (il vuoto), la regione del master, l'ambiente, l'asteroide; altrove c'è (T446, ADR-0238).
- **Dove vive**: `src/kernel/air.ts`, `Kernel.airAt`
- **Da non usare**: `atmosfera` (per la casella), `gas`, `pressione` (non c'è un fluido)
- **Fermo**: `air` nei terreni, negli ambienti, nelle regioni e nei veicoli; `world.air_at`.

### Ossigeno
- **Inglese**: `oxygen` (il bisogno, `nature.oxygen`), `breathingTick`, `breathTick`, `bonus.breath`
- **Definizione**: il fiato del viandante, un bisogno da 0 a 100 che esiste solo dove la natura del mondo conta il respiro: il kernel lo fa calare fuori dall'aria (una tuta lo rallenta) e risalire dentro; una bombola lo ricarica; a zero l'asfissia (T446, ADR-0238).
- **Dove vive**: `src/kernel/air.ts`, `Kernel.breathingTick`, `universe.json → nature`, l'HUD
- **Da non usare**: `respiro` (per il bisogno: il respiro è il campo della natura che lo accende), `aria` (per il bisogno), `fiato` (nei campi)
- **Fermo**: `oxygen` nei bisogni e nella natura; la causa `asfissia` di `player.death`.

### Asfissia
- **Inglese**: `ASPHYXIATED`, `ASPHYXIA_HEALTH`
- **Definizione**: morire senz'aria: a ossigeno finito la salute scende in fretta, e a zero è una morte della partita, con il suo livello (`player.death`, causa «asfissia») (T446, ADR-0238).
- **Dove vive**: `src/kernel/air.ts`, `Kernel.breathingTick`
- **Da non usare**: `soffocare` (nei testi del codice), `annegare` (è nell'acqua)
- **Fermo**: la causa `asfissia`.

### Cielo di stelle
- **Inglese**: `stars` (`nature.sky`), `Stars`, `STAR_SKY`
- **Definizione**: il cielo di un mondo che la natura dice di stelle: nero anche di giorno, con le stelle sopra e sotto il pavimento (dove c'è il vuoto) e un campo lento sotto che dà la profondità. Solo disegno (T445, ADR-0233).
- **Dove vive**: `src/render/stars.ts`, `src/render/renderer.ts`
- **Da non usare**: `spazio` (per il cielo), `notte` (il cielo di stelle c'è anche di giorno)
- **Fermo**: `stars` in `nature.sky`.

### Luce ferma
- **Inglese**: `STILL_DAY`, `stillLight`, `clockDay`, `daySeconds` (`nature.day` 0)
- **Definizione**: la luce di un mondo il cui giorno è 0: sempre pieno giorno (le lampade di una stazione, il sole fermo su un asteroide); l'orologio del mondo, per le routine e ciò che matura, tiene allora il giorno della terra, 600 secondi (T445, ADR-0233).
- **Dove vive**: `src/kernel/nature.ts`, `src/kernel/kernel.ts`
- **Da non usare**: `giorno eterno`, `tempo fermo` (il tempo va avanti)
- **Fermo**: `day: 0` in `nature`.

### Isolotto
- **Inglese**: `islet`, `isletBetween`, `ISLET_RADIUS`
- **Definizione**: la lingua di sabbia che il kernel mette a metà dell'acqua fra due isole vicine quando sarebbe più lunga dello stretto più lungo: un riposo dall'acqua, non dalla fatica (T441, ADR-0229).
- **Dove vive**: `src/kernel/islands.ts`
- **Da non usare**: `scoglio` (è roccia, non si cammina), `secca` (è sotto il pelo dell'acqua, T443)
- **Fermo**: l'id `i,j~k,l` delle due isole.

### Stretto
- **Inglese**: `MAX_STRAIT`, `routeGap`, `straitCost`
- **Definizione**: l'acqua fra due rive di un arcipelago; il più lungo che un viandante deve nuotare è di 144 caselle, 8 luoghi, misurato sul corpo che nuota (T441, ADR-0229).
- **Dove vive**: `src/kernel/islands.ts`
- **Da non usare**: `canale` (è un'opera), `distanza` (per lo stretto: è l'acqua fra le rive, non fra i centri)
- **Fermo**: —

### Mare aperto
- **Inglese**: `openSea`, `seaPlan`, `OPEN_SEA`
- **Definizione**: un luogo la cui bozza è tutta acqua profonda che si nuota: lo pianifica il kernel, senza chiamate, in ogni mondo (T441, ADR-0229).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/islands.ts`
- **Da non usare**: `oceano`, `acqua aperta`
- **Fermo**: —

### Porto
- **Inglese**: `harbour` (il timbro e l'ambiente del seme), `ARCHIPELAGO_ENVIRONMENTS`, `stampShapes`, `SHORE_CHANCE`
- **Definizione**: il luogo su una riva dove una nave si affianca: il timbro `harbour` vi posa un molo e qualche secca al largo; l'ambiente «Porto» del seme, senza epoca, gli mette attorno le case. In un luogo senza riva il timbro non disegna niente (T443, ADR-0230).
- **Dove vive**: `src/kernel/stamps.ts`, `universe/modules/world.layouts` (`harbour`), `src/kernel/agents/cartography.ts`
- **Da non usare**: `darsena`, `approdo` (per il porto: l'approdo è ogni riva che si cammina), `scalo`
- **Fermo**: `harbour` come forma di timbro e come id dell'ambiente.

### Molo
- **Inglese**: `pier`, `Pier`, `harbour`, `pierTouches`, `PIER_INTO_DEEP`, `MAX_PIER`, `SHALLOW_PIER`
- **Definizione**: una fila di caselle che si camminano sopra l'acqua, dritta da una riva fino a dove l'acqua è profonda (due caselle dentro), o corto dove l'acqua è bassa fino in fondo; la sua testa tocca sempre l'acqua (il kernel la allunga di una casella, se no la riva non si prende). Il seme ha il terreno `i` «molo» (T443, ADR-0230).
- **Dove vive**: `src/kernel/stamps.ts`, `universe/modules/world.terrain` (`i`, id `pier`)
- **Da non usare**: `pontile` (anche quello corto di un lago è un molo), `banchina`, `ponte` (per il molo: il ponte attraversa)
- **Fermo**: `pier` come ruolo di un timbro e come id del terreno del seme.

### Guado
- **Inglese**: `ford`, `fordTerrain`, `FORD_WIDTH`, `FORD_DEPTH`, `FORD_SPAN`, `FORD_APART`, `FORD_PACE`
- **Definizione**: le caselle di un ruscello dell'idrografia (largo al più due caselle) che si camminano piano, per tutti, persone comprese: acqua bassa su un letto di ciottoli, al pelo del ruscello, metà del passo. Il kernel lo posa dove un sentiero del luogo incontra un ruscello di fronte (al più uno ogni `FORD_APART` caselle lungo lo stesso sentiero) e dove un'acqua così stretta divide un luogo abitato; mai sul bordo, mai a una cascata. È un terreno del kernel, in ogni mondo nato con l'idrografia, al primo codice di `CROSSING_CODES` libero; il Fisico non lo rimodella (T703, ADR-0379).
- **Dove vive**: `src/kernel/crossings.ts`, `src/kernel/kernel.ts` (`paletteOf`, `crossed`)
- **Da non usare**: «guadare» per nuotare, «secca» (è la roccia sotto il pelo, `reef`), «passaggio»
- **Fermo**: l'id `ford` del terreno.

### Passerella
- **Inglese**: `footbridge`, `footbridgeTerrain`, `FOOTBRIDGE_SPAN`, `placeCrossings`, `CrossingGround`, `CrossingNeeds`, `crossingCodes`, `CROSSING_CODES`, `isCrossingTerrain`, `crossingCodesOf`
- **Definizione**: assi su pali da una riva all'altra, dritte, dove un'acqua dell'idrografia divide un luogo abitato (una casa, un blocco, una persona del suo piano) e un guado non basta: il collaudo del luogo (`placeCrossings`) unisce alla parte della partenza ogni parte con qualcosa da raggiungere (un varco, una porta, un sentiero) che solo il nuoto univa, con le traversate più corte i cui capi stanno entro un gradino. Si cammina al pelo dell'acqua, la rete la unisce come una via, niente vi si posa; mai sul bordo, mai a una cascata. Terreno del kernel come il guado (T703, ADR-0379).
- **Dove vive**: `src/kernel/crossings.ts`, `src/kernel/kernel.ts` (`crossed`, `networkOf`, `placementsOf`)
- **Da non usare**: «ponte» (è delle reti, quello delle strade), «molo» (va dentro l'acqua da una riva sola); le passerelle della stazione del vuoto sono del suo complesso
- **Fermo**: l'id `footbridge` del terreno.

### Secca
- **Inglese**: `reef` (un valore di `depth`), `onReef`, `aground`
- **Definizione**: roccia appena sotto il pelo dell'acqua: si nuota come ogni acqua, nessuno scafo vi galleggia (la nave si ferma, «tocca la secca»). È una profondità dell'acqua, accanto a bassa e profonda; il seme ha il terreno `y` «secca», il porto ne mette al largo del molo (T443, ADR-0230).
- **Dove vive**: `src/kernel/nature.ts` (`DEPTHS`), `src/kernel/vehicle.ts` (`carries`), `src/kernel/stamps.ts`, `universe/modules/world.terrain` (`y`, id `reef`)
- **Da non usare**: `scoglio` (è roccia, non si nuota), `bassofondo` (è l'acqua bassa, `shallow`), `scogliera`
- **Fermo**: `reef` come valore di `depth`, come ruolo di un timbro e come id del terreno del seme.

### Chiglia
- **Inglese**: `KEEL`, `underKeel`
- **Definizione**: quanto uno scafo arriva sotto la superficie su cui va: mezza casella per un pescaggio basso, una per uno profondo, niente per un carro o una capsula. Ciò che sta sotto la superficie e non arriva più su (la cassa affondata sul fondale, il barile di una cantina) passa sotto la chiglia: lo scafo gli va sopra, come chi nuota (T540).
- **Dove vive**: `src/kernel/vehicle.ts` (`KEEL`, `underKeel`), `src/kernel/kernel.ts` (`hullFits`)
- **Da non usare**: `pescaggio` (è `draught`, basso o profondo: dice su quale acqua lo scafo galleggia, non quanto arriva sotto)
- **Fermo**: niente su disco né sul filo.

### Veicolo
- **Inglese**: `vehicle`, `VehicleSpec`, `VehicleState`, `vehicleSpecOf`, `VEHICLE_LIMITS`, `VEHICLE_MEDIA`, `vehicleTick`, `MAX_VEHICLES`, `VehicleRecord`
- **Definizione**: una cosa del mondo che porta chi sta sul suo ponte: una barca sull'acqua che si nuota, un carro su ciò che si cammina, una capsula sul vuoto (T448). Il manifest dice su che cosa sta e quanto va, entro i tetti del kernel; lo muove solo il kernel; non è di un luogo e il salvataggio lo tiene dov'è (T439, ADR-0227). Ciò che sembra un veicolo lo è: una cosa del mondo il cui nome dice un mezzo ha `vehicle`, che la Fucina scrive, il validatore dei moduli forgiati vuole e la riparazione dà ai moduli del Concilio di prima (T487, ADR-0244).
- **Dove vive**: `src/kernel/vehicle.ts`, `src/kernel/vehicleclaim.ts`, `src/kernel/kernel.ts`, `world/state.json → vehicles`
- **Da non usare**: `mezzo`, `nave` e `barca` (per la primitiva: sono ciò che il Concilio ne fa), `cavalcatura`
- **Fermo**: `vehicle` nei manifest e come componente, `vehicles` in `world/state.json`, `medium` `water`/`land`/`void`/`rail` (T737), l'azione `board` («Sali a bordo», T448).

### Mezzi dell'ambientazione
- **Inglese**: `SETTING_RIDES`, `SEED_RIDES`, `SettingRide`, `settingRides`, `ridesOf`, `ridesLacking`, `isRide`, `asksRide`, `RIDES_FLOOR`, `GENESIS_RIDES`, `growRides`, il genere `rides` della libreria
- **Definizione**: i veicoli che la gente di un mondo usa, come il suo tempo li ha: per ognuno dei sette temi della Genesi un elenco (la città moderna motorino, moto, bicicletta, utilitaria, barca; il medioevo carretto, carro, barca…), per un tema scritto a mano uno suo su terra e uno sull'acqua. La Genesi chiede alla Fucina i primi tre che il cast non chiede, l'arricchimento della libreria quelli che una libreria di prima non ha; il compositore li parcheggia dove la gente vive (T678, ADR-0364).
- **Dove vive**: `universe/modules/world.settings/manifest.json` (`rides`, dal T778), `src/kernel/rides.ts`, `src/kernel/settingsdata.ts`, `src/kernel/library.ts`, `src/kernel/agents/genesis.ts`, `src/kernel/kernel.ts`
- **Da non usare**: `parco veicoli`, `flotta` (un mondo non ha una flotta: ha i mezzi del suo tempo), `mezzi d'epoca`
- **Fermo**: `rides` in `world.settings` con `key`, `medium`, `request`, `words`, `line` e la chiave `own`; niente sul filo: le chiavi (`scooter`, `cart`…) anche nelle mancanze della libreria.

### Mobili per funzione
- **Inglese**: `FURNITURE_KINDS`, `FurnitureKind`, `FurnitureSpec`, `Furnishing`, `furnishingOf`, `wantedFurniture`, `furnitureLacking`, `essentials`, `FURNITURE_PIECE`, `ForgePiece`, `growFurniture`, `completeUseRules`, il genere `furniture` della libreria
- **Definizione**: le cose che una stanza di una funzione chiede (il tavolo, la sedia, il letto, l'armadio, il fornello, la credenza; in un mondo di complessi anche il bancone e lo scaffale), lette nei nomi dei mobili della libreria. Quelle che la libreria non ha le chiede l'arricchimento: la Fucina forgia il mobile nel tempo del mondo, lo Scultore (il Mobiliere) il suo modello; le regole del kernel per funzione, e quelle dello Scenografo completate con ciò che una funzione deve avere, lo mettono nelle stanze appena c'è (T711, ADR-0389).
- **Dove vive**: `universe/modules/world.settings/manifest.json` (`furniture`, `rooms`, dal T778), `src/kernel/furniture.ts`, `src/kernel/settingsdata.ts`, `src/kernel/complexinterior.ts`, `src/kernel/library.ts`, `src/kernel/kernel.ts`
- **Da non usare**: `arredamento` per il genere (è ciò che le regole fanno), `mobilio`
- **Fermo**: `role: "furniture"` nei manifest dei mobili forgiati; `furniture` e `rooms` in `world.settings`; le chiavi (`table`, `chair`…) anche nelle mancanze della libreria e nei passi del generatore (`libreria:furniture:table`).

### Elenco intero
- **Inglese**: `whole`, `WHOLE_FIELDS`, `wholeOf`, `ownLists`, `OwnLists`, `listsOf`, `writeLists`, `takeLists`, `ListsStart`
- **Definizione**: un elenco di `world.settings` (i mezzi, i mobili, le stanze) che un universo ha per intero di suo: niente del seme vi si aggiunge, né quando si legge né quando l'universo si apre, così ciò che quel mondo non ha non torna. Lo scrive l'Artista, come differenza dall'elenco del tema (T823, ADR-0460).
- **Dove vive**: `src/kernel/settingsdata.ts`, `src/kernel/agents/ownlists.ts`, `src/kernel/universes.ts`, `src/session/files.ts`
- **Da non usare**: `elenco completo`, `catalogo proprio`
- **Fermo**: il campo `whole` di `world.settings` coi valori `rides`, `furniture`, `rooms`; la mancanza `props:lists`.

### Ormeggio
- **Inglese**: `berths`, `atBerth`, `leaveBerth`, `placeVehicle`, `vehicleSpot`, `parkingGround`, `MAX_PARKED`, `parkedCount`
- **Definizione**: il posto dove il piano di un luogo ha messo un veicolo (sull'acqua che lo porta, vicino a una riva; su terra parcheggiato lungo la strada contro il marciapiede, mai sopra un altro né dove taglia la via, T678). Finché nessuno lo muove il veicolo è del suo luogo: non si salva, se ne va col luogo e torna con lui; mosso, lascia l'ormeggio ed è di nessun luogo (T487, ADR-0244). I veicoli all'ormeggio hanno un tetto loro, `MAX_PARKED` (ADR-0364).
- **Dove vive**: `src/kernel/vehicleclaim.ts`, `src/kernel/kernel.ts`
- **Da non usare**: `attracco` (è l'approdo della capsula, `dockOf`), `posto barca`, `banchina` (è un luogo)

### Capsula
- **Inglese**: `CAPSULE` (`vehicle.capsule`), `CAPSULE_TILES`, `dockCapsules`, `idleCapsule`
- **Definizione**: il veicolo del vuoto del seme: uno scafo senza tetto di 2,5 × 4 caselle, il portello a poppa e i comandi a prua, che il kernel mette all'approdo di ogni terra del vuoto quando il suo luogo entra nel mondo; lasciata ferma e vuota torna al suo approdo. Fra due terre del vuoto si va solo con lei (regola 10) (T448, ADR-0234).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/islands.ts`, `universe/modules/vehicle.capsule`, `universe/models/capsule.xml`
- **Da non usare**: `astronave` (per la capsula del seme: un'astronave è ciò che il Concilio farà di un veicolo del vuoto), `navetta`, `shuttle`, `modulo` (è un'altra cosa)
- **Fermo**: l'id del modulo `vehicle.capsule`, il modello `capsule`, le origini `dock:<terra>`.

### Pianeta
- **Inglese**: `Planet`, `nature.planets`, `repairPlanets`, `MAX_PLANETS`, `planetSeed`, `planetCalled`, `natureOfBand`
- **Definizione**: in un mondo del vuoto, un mondo con l'aria sotto il suo cielo, lontano un giorno e una notte di cammino dall'orbita: una **fascia** lontana dello stesso piano, con il suo seme, il suo rilievo, il suo mare, la sua gravità, il suo cielo e il suo giorno; la sua terra è quella del generatore attorno al suo centro (T449, ADR-0236).
- **Dove vive**: `src/kernel/nature.ts`, `src/kernel/planets.ts`, `src/kernel/kernel.ts`, `universe.json → nature.planets`
- **Da non usare**: `piano` e `livello` (per il pianeta: il piano è uno solo, il livello è del dettaglio o del rilievo), `mondo` (il mondo è l'universo intero), `dimensione`
- **Fermo**: `planets` in `universe.json → nature` e i suoi campi (`name`, `seed`, `geography`, `sky`, `day`, `gravity`, `sea`).

### Nome comune di un pianeta
- **Inglese**: `planetCalled`
- **Definizione**: ciò che si dice di un pianeta che la Genesi non ha nominato: il suo posto sotto l'orbita nella lingua del mondo («il secondo pianeta»), mai un nome proprio inventato. Il kernel non conia più nomi a sillabe: quelli di T462 (un pianeta senza nome, una persona a nomi finiti, il filtro `coined.ts`) se ne sono andati con ADR-0346 (T662).
- **Dove vive**: `src/kernel/planets.ts`
- **Da non usare**: «nome coniato» (non ce ne sono più), «nome casuale»
- **Fermo**: niente su disco: si ricava ogni volta.

### Fascia
- **Inglese**: `band`, `bandOf`, `bandAt`, `bandOfPlace`, `bandOfTile`, `PLANET_SPAN`, `planetPitch`, `planetPlace`, `planetLocal`
- **Definizione**: la striscia di luoghi attorno a (k · 2^20, 0) caselle che è il pianeta k; la fascia 0 è l'orbita, il vuoto con le stazioni e gli asteroidi, e ogni mondo senza pianeti (T449, ADR-0236).
- **Dove vive**: `src/kernel/planets.ts`
- **Da non usare**: `zona` (è dello studio), `regione` (è dell'atlante), `piano` (`plane`, la coordinata nuova scartata, via B)
- **Fermo**: niente su disco: la fascia si ricava dalla coordinata. Su disco c'è solo la fascia di un ambiente (`EnvironmentDef.band`, `environmentBand`, `onBand`, `layoutsOfBand`: dove stanno i suoi luoghi, assente ogni fascia; T713, ADR-0384).

### Viaggio
- **Inglese**: `travelTo`, `Transit` (`transit` del veicolo), `transitTick`, `jumpVehicle`, `TRAVEL_SECONDS`, `TRAVEL_JUMP`, `transitView`, `Destination`, `destinations`, `TRAVEL_WORDS`
- **Definizione**: la rotta di un veicolo del vuoto verso un altro corpo del mondo (un pianeta, l'orbita), scelta ai comandi («Rotta per …»); dura 16 secondi, a metà il kernel porta il veicolo e chi è a bordo all'approdo della destinazione spostando lo scorrimento del tappeto di ognuno, mai la sua posizione nel cerchio (T449, ADR-0236).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/planets.ts`, `src/render/renderer.ts`
- **Da non usare**: `salto` (è del corpo), `teletrasporto`, `warp`, `iperspazio`
- **Fermo**: `transit` (`from`, `to`, `t`, `total`, `jumped`) nel componente `vehicle` e in `EntityView.vehicle`, l'azione `travel:<fascia>`.

### Spazioporto
- **Inglese**: `PAD`, `planetDock`, `padTiles`, `landingOf`, `PAD_BOX`
- **Definizione**: l'approdo di un pianeta: la piazzola nel suo primo luogo dove arriva un viaggio e dove il kernel mette la sua capsula, con le caselle sotto lo scafo e al portello che il layout tiene camminate e libere (T449, ADR-0236) e il rilievo piane, a un livello (`ReliefFlats`, `FlatOver`, T695).
- **Dove vive**: `src/kernel/planets.ts`, `src/kernel/kernel.ts`
- **Da non usare**: `hangar` (è un ambiente della stazione, T450), `aeroporto`, `pista`
- **Fermo**: l'isola `planet:<k>` del suo `Dock`.

### Livelli di dettaglio
- **Inglese**: `PlanetLod`, `LOD_CELLS`, `LOD_LEVELS`, `lodCell`, `lodPoint`, `lodWanted`, `GLOBE_RADIUS`, `globePoint`, `planetTile`, `Planets`, `levelGeometry`, `rises`, `lodRelief`, `planetLevel`, `Relief.sample`, `warmLanding`, `Relief.warm`
- **Definizione**: come si vede un pianeta dallo spazio: sedici livelli, dal pianeta intero in celle di 32 768 caselle alla casella, ognuno 32 × 32 celle campionate dal generatore e precalcolate nelle pause fra un frame e l'altro (tenute nel browser); più vicino, un livello più fine entra a retino sopra quello più grosso, fino ai luoghi veri all'atterraggio. Sui livelli fini ogni cella tiene anche il rilievo sopra il mare, campionato una casella alla volta con il codice (il campione del rilievo: una casella del generatore, mai il luogo intero), così fare la mesh di un livello non chiede niente al rilievo; e prima del salto di un viaggio le pause fanno il rilievo attorno all'approdo della destinazione e l'acqua ferma che raggiunge. Solo disegno e cache (T449, ADR-0236; T684, ADR-0361).
- **Dove vive**: `src/kernel/planets.ts`, `src/render/planet.ts`
- **Da non usare**: `LOD` da solo nei testi italiani, `mipmap`, `risoluzione` (per il livello)
- **Fermo**: la chiave della cache `quine:pianeta:v<LOD_VERSION>:…` nel `localStorage`.

### Origine mobile
- **Inglese**: `arrays(origin)`, `swellPhases`, `phaseAttribute`, `foamPhase`
- **Definizione**: i vertici di un luogo relativi al suo angolo e il gruppo posto lì in doppia precisione, le fasi delle onde calcolate in doppia precisione, il taglio sotto terra in caselle intere relative: a un milione di caselle dall'origine un sessantaquattresimo di casella resta tale (T449, ADR-0236).
- **Dove vive**: `src/render/terrainmesh.ts`, `src/render/terrain.ts`, `src/render/seawave.ts`, `src/render/sea.ts`, `src/render/renderer.ts`
- **Da non usare**: `floating origin` nei testi italiani, `origine fluttuante`
- **Fermo**: niente su disco né sul filo.

### Approdo
- **Inglese**: `Dock`, `dockOf`, `DOCK_OVERLAP`, `DOCK_NEAR`, `docksOf`, `dockApron`
- **Definizione**: dove una terra si lascia. Nell'arcipelago ogni riva che si cammina (T441); nel vuoto il punto del bordo di ogni stazione o asteroide, deciso dal seme, dove la capsula aspetta con la poppa contro il bordo, e la terra al portello, che il layout tiene raggiunta dai varchi (T448, ADR-0234).
- **Dove vive**: `src/kernel/islands.ts`, `src/kernel/kernel.ts`
- **Da non usare**: `hangar` (per l'approdo: l'hangar della stazione è un ambiente, T450), `molo` (nel vuoto), `porto` (nel vuoto), `attracco`
- **Fermo**: `land` dell'approdo, l'origine `dock:<terra>` delle capsule.

### Nave
- **Inglese**: `vessel`, `VESSEL_TILES`, `VESSEL_VPT`, `isVessel`, `measureVessel`, `vesselErrors`, `VESSEL_LEAST`, `mockVesselProgram`
- **Definizione**: la classe dei modelli che galleggiano e portano chi sta sul ponte (scialuppa, barca a vela, brigantino, galeone): scatole lunghe a 16 voxel per casella, la prua verso y grande, la linea di galleggiamento sulla radice, le aree del timone, dell'imbarco e della stiva; lo scafo alla linea chiuso e lungo il doppio, il ponte raggiunto dall'imbarco. È l'aspetto: il veicolo è la primitiva che la muove (T440, ADR-0228).
- **Dove vive**: `src/mj/classes.ts`, `src/mj/vessel.ts`, `src/kernel/agents/sculptor.ts`, `src/kernel/ai/mockVessel.ts`, `universe/models/vessel.xml`
- **Da non usare**: `ship` come classe, `imbarcazione`, `natante`
- **Fermo**: `vessel` come classe nelle voci di `models/index.json`, `area="helm"`, `area="boarding"`, `area="hold"`.

### A bordo
- **Inglese**: `aboard`, `deckAt`, `Deck`, `wanderersAboard`, `thingsAboard`, `carried`, `carryAboard`, `carriedOn`, `onAnyDeck`, `OnDeck`
- **Definizione**: stare sul ponte di un veicolo: i piedi su un pavimento della sua forma, alla loro altezza (il disco del suo corpo finché la forma non c'è). Chi è a bordo non nuota e vi cammina al passo di chi cammina, va e gira con il veicolo dove un corpo può stare, e ciò che giace sul ponte con lui; in molti anche chi gioca da un suo client, e ai client va dove sta sul ponte (`on`, `lx`, `ly`; T439, ADR-0227; T442, ADR-0232).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/vehicle.ts`
- **Da non usare**: `seduto` (è una posa: a bordo si sta anche in piedi), `imbarcato`
- **Fermo**: —

### Sella
- **Inglese**: `saddleNear`, `controlsOf`, `controls`, `BENCH_RIDES`
- **Definizione**: il posto di chi guida un veicolo sul cui ponte non sta un corpo (un motorino, una bicicletta, una canoa, un calesse, un'auto): a cavalcioni di ciò che in cima è stretto, a cassetta, o dentro con le spalle al tetto (T832, ADR-0451: prima era sempre la cima della forma, in piedi); se il modello lo dice con `area="saddle"` o `area="driver"`, lì. Chi sale vi è portato dal veicolo e lo guida, chi scende va accanto. Tiene un corpo solo. È a bordo come chi sta sul ponte (T512, ADR-0300).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/seats.ts`, `src/kernel/vehicleclaim.ts`
- **Da non usare**: `groppa` (per un veicolo; la groppa è di una bestia, che porta con una regola del Concilio), `sellino`
- **Fermo**: `area="saddle"`, `area="driver"` nei programmi dei modelli.

### Posa
- **Inglese**: `posture`, `Posture`, `POSTURES`, `PostureComp`, `BodyPosture`, `postureOf`, `posed`, `Posed`, `statureOf`, `Stature`
- **Definizione**: come sta un corpo quando non sta soltanto in piedi, un elenco chiuso di cinque: in piedi, seduto, a cavalcioni, alla guida, sdraiato. La fa lo scheletro della figura dai suoi voxel, con ciò che ha addosso e in mano; la scrive solo il kernel (T832, ADR-0451). Un animale si accuccia. Non è un gesto (`activity`: chi mangia può farlo seduto o in piedi) né uno stato (`states`).
- **Dove vive**: `src/mj/posture.ts`, `src/kernel/posture.ts`, `src/render/posed.ts`
- **Da non usare**: `posizione` (è dove uno è), `postura`, `pose` (in inglese, nel codice, è il punto e il verso di una cosa: `CarrierPose`, `VehiclePose`)
- **Fermo**: il componente `posture` con `kind`, `up`, `long`, `yaw`, `slide`; l'effetto `posture`; i valori `stand`, `sit`, `straddle`, `drive`, `lie`; `world.posture`.

### Posto di un corpo
- **Inglese**: `seat`, `ModelSeat`, `BodySeat`, `WorldSeat`, `seatsOf`, `seatsAt`, `takeSeat`, `standUp`, `SEAT_AREAS`, `SEAT_LIMITS`
- **Definizione**: il punto di una cosa dove un corpo si appoggia (il sedile di una sedia, un materasso, una panca di carrozza, una sella), con la posa di chi ci sta, l'altezza e il verso. Lo dice il modello con una lettera della sua tavolozza (`area="seat"`, `"bed"`, `"saddle"`, `"driver"`), se no lo ricava il kernel dalla forma e dal genere del mobile. È di un corpo solo, che la cosa porta finché non si alza (T832, ADR-0451). Nel testo «il posto» quando si parla di sedersi.
- **Dove vive**: `src/kernel/seats.ts`, `src/kernel/kernel.ts`
- **Da non usare**: `sedile` (è il pezzo della sedia), `seduta`, `place` (è un luogo, o dove uno va)
- **Fermo**: `area="seat"`, `area="bed"` nei programmi dei modelli; il campo `seat` di `carrier` e dei generi di mobili in `world.settings`; `world.seats`.

### Timone
- **Inglese**: `helm`, `takeHelm`, `leaveHelm`, `atHelm`, `nearHelm`, `HELM_REACH`, `helmOrders`, `HELM_POWER`, `HELM_EASE`, `HELM_TURN_WAY`, `HELM_BEHIND`, `HELM_KEEP`, `HELM_STILLS`, `HELM_VIEW`, `ZOOM.helm`, `seizesHelm`
- **Definizione**: chi governa un veicolo: lo prende dal menu chi è sul ponte, se è libero (vicino alla sua area `helm`, se la forma ne ha una, T440); non cammina, i suoi tasti dicono dove andare, come quando si cammina: la prua gira verso la direzione premuta e lo scafo ci va (indietro, facendo manovra, se è dietro), e la spinta non scende sotto `HELM_POWER` (T677, ADR-0357); lo lascia dal menu o scendendo. In molti anche da un client (i tasti col messaggio `keys`); uno tenuto da un altro lo prende solo il master, o chiunque se la partita dice `pvp` (T442, ADR-0232). Sui carri «la guida» (T439, ADR-0227).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/vehicle.ts` (`VEHICLE_WORDS`), `src/render/camera.ts`
- **Da non usare**: `pilota`, `guidatore` (per chi lo tiene: è il timoniere), `volante`
- **Fermo**: `helm` nel componente `vehicle`.

### Scafo
- **Inglese**: `hull` (nel componente `vehicle`), `hullAfter`, `hullPace`, `HULL`, `MAX_BLOW`, `LEAKING_PACE`, `toughness`, `sink`, `damageVehicle`, `mayHarmVehicle`
- **Definizione**: quanto resta di un veicolo, 0-100: lo consumano i colpi (`world.vehicle_damage`, divisi per la sua robustezza `toughness`; l'effetto `destroy` tutto), mai un urto; uno scafo danneggiato imbarca acqua e fa meno strada; a zero il veicolo affonda (sull'acqua, in `sink` secondi) o si sfascia e lascia il suo relitto. Robustezza e affondare li scrive il Fisico entro i tetti del kernel. In molti il veicolo su cui sta un altro viandante si colpisce solo con `pvp` (T444, ADR-0333).
- **Dove vive**: `src/kernel/vehicle.ts`, `src/kernel/kernel.ts`, `src/kernel/agents/forge.ts`
- **Da non usare**: `vita`, `punti ferita`, `danno` (per ciò che resta: il danno è il colpo), `carena`
- **Fermo**: `hull` nel componente `vehicle` e in `state.json → vehicles`, `toughness` e `sink` nel manifest `vehicle`, `world.vehicle_damage`.

### Relitto
- **Inglese**: `wreck`, `WRECK` (`object.wreck`), `WreckComp`, `WreckRecord`, `wreckVehicle`, `spawnWreck`, `readWrecks`, `shownWreck`, `wreckHeight`, `MAX_WRECKS`
- **Definizione**: ciò che resta di un veicolo il cui scafo è finito: una cosa del modulo del seme `object.wreck` con l'aspetto del veicolo che era, non solida, un contenitore con ciò che portava (la stiva, ciò che giaceva sul ponte) che si fruga con E; sull'acqua va giù e giace sul fondale (dove il mondo ne ha uno, raggiunto immergendosi) o appena sotto la superficie. Non è di un luogo: il salvataggio lo tiene (T444, ADR-0333).
- **Dove vive**: `src/kernel/wreck.ts`, `src/kernel/kernel.ts`, `universe/modules/object.wreck/`, `world/state.json → wrecks`
- **Da non usare**: `rottame`, `carcassa`, `naufragio` (per la cosa: il naufragio è l'evento)
- **Fermo**: il componente `wreck`, `wrecks` in `world/state.json`, l'origine `wreck:<origine del veicolo>`, il modulo `object.wreck`.

### Passo sul ponte
- **Inglese**: `step.on`, `onDeck`, `offDeck`, `deckNear`, `DECK_REACH`
- **Definizione**: il passo di chi gioca da un suo client e sta sul ponte di un veicolo: il punto del ponte dove è, nel riferimento del veicolo (caselle dal suo mezzo, la prua verso y grande), che il server mette dove ha il veicolo; così il ponte lo porta e il passo è solo ciò che ha camminato sul ponte, e il credito del passo non conta il viaggio. Come ogni passo, al più quanto il ritmo concede e mai oltre `FAR` (T442, ADR-0232, V-046).
- **Dove vive**: `src/session/thin.ts`, `src/session/server.ts`, `src/session/client.ts`, `src/kernel/vehicle.ts`
- **Da non usare**: `passo relativo` (nei nomi del codice: è `step.on`), `coordinate locali`
- **Fermo**: `on`, `lx`, `ly` sul filo (`step`, `correction`, `EntityView`, `OtherView`).

### Andare avanti nello specchio
- **Inglese**: `coast`, `sail`, `carryMirrored`, `VehicleView`, `readVehicleView`, `vehicleSeen`, `SETTLE`, `COAST`, `JUMP_TURN`
- **Definizione**: come lo specchio di un client muove un veicolo fra due aggiornamenti del server: lo porta avanti col suo abbrivio e il suo giro dall'ultima parola del server (sull'arco della prua), e chiude a poco a poco lo scarto da dove il server lo ha; non lo insegue, così il ponte non trema. Il client non predice il timone: il veicolo lo muove il server (T442, ADR-0232).
- **Dove vive**: `src/session/thin.ts`, `src/kernel/vehicle.ts`, `src/kernel/kernel.ts`
- **Da non usare**: `predire` (il veicolo non si predice), `interpolare` (si interpola chi cammina, `FOLLOW`)
- **Fermo**: `vehicle` in `EntityView` (`heading`, `speed`, `turn`, `anchored`, `helm`).

### Tuffarsi
- **Inglese**: `leaveDeck`, `over`, `LEAVE_REACH`
- **Definizione**: scendere dal ponte di un veicolo dal suo menu: il posto più vicino fuori dallo scafo dove il corpo sta, l'acqua accanto o la terra accanto al carro (`Scendi`), entro `LEAVE_REACH` caselle; sempre, chiunque governi (in molti un client non salta: nessuno è portato dove non vuole), e il timone, se lo teneva, si lascia (T442, ADR-0232).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/vehicle.ts` (`VEHICLE_WORDS`)
- **Da non usare**: `sbarcare` (è dal molo, a piedi), `abbandonare la nave`
- **Fermo**: l'azione `over` del menu di un veicolo.

### Spinta dello scafo
- **Inglese**: `pushAside`, `overHull`, `PUSH_REACH`, `PUSH_STEP`
- **Definizione**: ciò che uno scafo che va fa a chi è dove arriva e non sta sul suo ponte: lo sposta da parte, per dove va quel punto dello scafo, quanto basta perché il corpo stia, al più `PUSH_REACH` caselle; mai schiacciato, mai sotto lo scafo; chi è spinto lo sente (T442, ADR-0232).
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: `urto` (è dello scafo contro la costa: lo ferma), `speronare` (danneggia: T444)
- **Fermo**: —

### Ancora
- **Inglese**: `anchored`, `setAnchor`, `ANCHOR_BRAKE`
- **Definizione**: ciò che tiene fermo un veicolo: gettata, l'abbrivio si perde e niente lo spinge né lo gira; un veicolo senza nessuno a bordo la getta da sé. Sui carri «il freno» (T439, ADR-0227).
- **Dove vive**: `src/kernel/vehicle.ts`, `src/kernel/kernel.ts`
- **Da non usare**: `ormeggio` (è del porto: il molo, T443), `parcheggio`
- **Fermo**: `anchored` nel componente `vehicle` e in `world/state.json → vehicles`.

### Portato da
- **Inglese**: `carrier`, `Carrier`, `carry`, `release`, `releaseMe`, `carryTick`, `carrierPose`, `carriedAt`, `carrierChain`, `showCarried`, `carryHere`, `CARRY_REACH`, `CARRY_LIFT`, `MAX_CHAIN`, `MAX_CARRIED`, `CARRY_WORDS`
- **Definizione**: un'entità che ancora il suo moto a quello di un'altra, chi porta (una cosa, una persona del mondo, un veicolo, un viandante): un punto fisso del suo riferimento, un'altezza sui suoi piedi e un giro; il kernel la mette lì a ogni tick, dove un corpo di quel tipo può stare e per una strada che può fare, e la lascia a comando, sull'ostacolo o quando chi porta sparisce (lo **sgancio**). Chi porta può essere portato (vagone dietro vagone), mai in cerchio e al più `MAX_CHAIN` anelli; un veicolo portato è un vagone. Il viandante portato non cammina e scende sempre dal menu di chi lo porta; in molti lo fa portare solo una sua azione. Il Concilio lo concede con l'effetto `carry` di una regola o col codice (`world.carry`); in molti il server porta e lo specchio mostra (T511, ADR-0298).
- **Dove vive**: `src/kernel/carrier.ts`, `src/kernel/kernel.ts`, `src/session/thin.ts`
- **Da non usare**: `trasportato`, `rimorchio`, `traino` (per la primitiva: il treno, la sella, il drone sono ciò che il Concilio ne fa)
- **Fermo**: `carrier` come componente e sul filo (`EntityView.carrier`, `OtherView.carrier`, `Me.carrier`, la correzione), il messaggio `release`, l'effetto `carry` (`height`, `leave`), `world.carry`, `world.release`, `world.carrier`, `world.carrying`.

### Onda lunga
- **Inglese**: `swell`, `SWELL`, `swellAt`, `seaSwell`, `seaWeight`, `seaLift`
- **Definizione**: il moto dell'acqua a schermo: tre onde sinusoidali di dove sta un punto del tappeto e del tempo, le creste più chiare; ferma dove l'acqua tocca altro (la riva, l'acqua di un altro livello), piena in mare aperto; chi nuota ci galleggia sopra. Solo disegno, nessun dato (T451).
- **Dove vive**: `src/render/seawave.ts`, `src/render/sea.ts`, `src/render/terrain.ts`
- **Da non usare**: `marea` (l'acqua non sale né scende nei dati), `moto ondoso`
- **Fermo**: —

### Campo d'onde
- **Inglese**: `Ripples`, `RIPPLE`, `RIPPLE_U`, `RippleSources`, `STIR`, `ripplefieldStep`, `STEP_GLSL`, `chunkMask`, `composeMask`, `currentsInto`, `windowCorner`
- **Definizione**: le increspature dell'acqua a schermo: un campo di onde a otto celle per lato di casella su una finestra di 64 caselle attorno a ciò che la camera segue, passato sulla GPU in due texture che si scambiano; le correnti dell'acqua del mondo lo portano, gli scafi e chi nuota lo muovono, le rive lo rimandano, e il materiale dell'acqua ne disegna la pendenza verso il sole, le creste, le chiazze che corrono con la corrente e la schiuma. Solo disegno, non deterministico: niente nel kernel né sul filo, ogni client il suo (T485, ADR-0329).
- **Dove vive**: `src/render/ripples.ts`, `src/render/ripplefield.ts`, `src/render/sea.ts`, `src/render/renderer.ts`
- **Da non usare**: «simulazione dell'acqua» (la fisica è dell'acqua del mondo, nel kernel), «onde» da solo (l'onda lunga è un'altra cosa), «shader dell'acqua»
- **Fermo**: —

### Schiuma
- **Inglese**: `foam`, `FoamBuilder`, `FoamStrips`, `FOAM_WIDTH`
- **Definizione**: la striscia bianca sull'acqua lungo ciò che la ferma alla sua altezza (una riva, un molo, una roccia), che va e viene; la stessa tinta fa la scia. Solo disegno (T451).
- **Dove vive**: `src/render/seawave.ts`, `src/render/sea.ts`
- **Da non usare**: `spuma`, `risacca`
- **Fermo**: —

### Scia
- **Inglese**: `wake`, `WakePoint`, `wakePuffs`, `dropsWake`, `Sea`
- **Definizione**: la schiuma che un veicolo lascia sull'acqua dietro la poppa quando va: due bracci che si allargano e il ribollire nel mezzo, che svaniscono in pochi secondi. Solo disegno, dal moto che si vede (T451).
- **Dove vive**: `src/render/sea.ts`, `src/render/entities.ts`
- **Da non usare**: `traccia` (è del programma MarkovJunior, ADR-0118), `solco`
- **Fermo**: —

### Worker del terreno
- **Inglese**: `ChunkMesher`, `chunkInput`, `ChunkInput`, `chunkArrays`, `ChunkArrays`, `ChunkSource`, `chunkView`, `CHUNK_MARGIN`
- **Definizione**: il worker che fa le mesh del terreno dei luoghi fuori dal thread della pagina, da una **copia** di ciò che la mesh di un luogo legge del kernel (le sue caselle, le caselle e il suolo fino a due caselle oltre i bordi, i buchi delle cantine, la tavolozza coi colori, i terreni coi modelli pronti); rende gli array, uguali byte per byte a quelli che la pagina farebbe; un luogo alla volta, l'ultimo fatto vince; se si ferma o tace la pagina fa da sé (T486, ADR-0242).
- **Dove vive**: `src/render/chunkmesher.ts`, `src/render/terrainworker.ts`, `src/render/terrainmesh.ts`, `src/render/terrain.ts`
- **Da non usare**: `worker delle forme` (è il pool dei programmi dei modelli, `WorkerRunner`), `specchio del kernel` (il worker non tiene uno stato: riceve una copia per luogo)
- **Fermo**: —

### Rollio
- **Inglese**: `roll`, `rollOf`, `ROLL`
- **Definizione**: come uno scafo sull'acqua dondola sui suoi due assi con l'onda lunga (di più in mare aperto) e si inclina in fuori in una virata. Solo disegno: il ponte dei dati resta piano (T451).
- **Dove vive**: `src/render/sea.ts`, `src/render/entities.ts`
- **Da non usare**: `beccheggio` per il moto intero (è solo l'asse di prua, `pitch`), `oscillazione`
- **Fermo**: —

### Linea di galleggiamento
- **Inglese**: `waterline`, `waterlineOf`, `Form.base`
- **Definizione**: quanti voxel di uno scafo stanno sotto l'acqua, detto sulla radice del suo programma (`waterline="6"`): la forma si posa tanto più in basso, come una cantina ma senza suolo (T439, ADR-0227; lo Scultore delle navi lo scrive con T440).
- **Dove vive**: `src/kernel/forms.ts`
- **Da non usare**: `pescaggio` (per i voxel: il pescaggio, `draught`, è quale acqua regge lo scafo), `chiglia`
- **Fermo**: l'attributo `waterline` dei programmi.

### Ambiente
- **Inglese**: `environment`, `EnvironmentDraft`, `EnvironmentDef`, `environmentsFor`, `designEnvironments`, `validateEnvironment`, `checkEnvironment`, `EnvironmentCheck`
- **Definizione**: un programma di riscrittura che dà forma a un luogo (bosco, villaggio…), scritto dal Cartografo.
- **Dove vive**: `src/kernel/types.ts`, `src/kernel/agents/cartography.ts`, `manifest → layouts`
- **Da non usare**: `layout`, `LayoutDef`, `layoutsFor` (per l'ambiente), `designLayouts`, `validateLayout`, `checkLayout`, `LayoutCheck`, `bioma` (è un'altra cosa: le lettere del generatore)
- **Fermo**: `layouts` nei manifest, `layout` in `maps/`, `usa_ambiente`.

### Lotto
- **Inglese**: `lot`, `Lot`, `lots`, `findLots`, `lotAt`, `LotBox` (la sola scatola)
- **Definizione**: il rettangolo piano di un luogo su cui sta una struttura.
- **Dove vive**: `src/kernel/relief.ts`, `src/kernel/layout.ts`
- **Da non usare**: `building`, `Building`, `buildings`, `findBuildings`, `buildingAt` (per il lotto: sono l'edificio dello studio)
- **Fermo**: `lotti` del protocollo.

### Blocco
- **Inglese**: `block`, `Block`, `BlockMark`, `blocks`, `blockLot`, `blockPlaces`, `blockOfPlace`; il suo lato in luoghi `side` (`sideOf`, `BLOCK`, `MAX_BLOCK`, `LEAST_BLOCK`), il lato del suo lotto in caselle `lot` (`lotSideOf`), la sua forma `BlockShape` (`blockShapeFor`, `complexShapeFor`), l'anello `RING`
- **Definizione**: luoghi in un quadrato, 2 × 2 o 3 × 3, con nel mezzo il lotto di una struttura gargantuesca (quanto la struttura e mai sotto 25 × 25 caselle: 32 × 32 per una nuova a 16 voxel per casella, fino a 50 × 50 su 3 × 3) e attorno l'anello dei loro sentieri; il luogo che l'ha chiesta tiene la struttura, gli altri hanno il piano del kernel (T370, ADR-0206; il lato dalla voce della struttura, T404, ADR-0208). Un complesso sta sul lotto di un blocco di 2 × 2 (30 caselle) o di un blocco di 1 × 1, il lotto di un luogo solo (14 caselle nell'anello di due, T592, ADR-0297). Il lato di un blocco non è la taglia di una struttura (`size`).
- **Dove vive**: `src/kernel/block.ts`, `src/kernel/kernel.ts`
- **Da non usare**: `megachunk`, `quadrante`, `gruppo di luoghi`
- **Fermo**: `block` nei piani di `maps/` (con `side` e `lot`) e nel protocollo, `blocks` in `world/state.json` (`anchor`, `side`, `lot`).

### Varco
- **Inglese**: `gate`, `gates`, `gateTiles`
- **Definizione**: il punto del bordo di un luogo per cui si passa nel vicino, deterministico.
- **Dove vive**: `src/kernel/layout.ts`
- **Da non usare**: `gateCells`

### Sentiero
- **Inglese**: `carvePath`, `carved`
- **Definizione**: il passaggio che il kernel scava perché ogni luogo sia connesso.
- **Dove vive**: `src/kernel/layout.ts`
- **Da non usare**: nessuno

### Rilievo
- **Inglese**: `relief`, `Relief`, `groundAt`
- **Definizione**: le altezze del terreno: a ogni casella un livello, dal programma `Hills` o, nei mondi col rilievo vero, dal generatore del terreno (`generate_relief`, T475, ADR-0256).
- **Dove vive**: `src/kernel/relief.ts`
- **Da non usare**: nessuno
- **Fermo**: `rilievo` in `universe.json` e nell'effetto.

### Rilievo vero
- **Inglese**: `TrueRelief`, `ReliefKind`, `RELIEF_KINDS`, `hasTrueRelief`, `generate_relief`, `parseRelief`, `readRelief`, `RELIEF_PEAK`, `RELIEF_DEPTH`, `gateEdgeLevel`, `mendPits`, `islandRelief`, `chunkReliefOf`
- **Definizione**: il rilievo con massicci, terrazze, dirupi, passi, conche e letto sotto l'acqua generato da `generate_relief(cx, cy, seed, size)` quando `universe.json → nature.relief` vale `true` (fissato alla Genesi come `game`; portato da Far West, Pirati e Spazio). Il kernel lo legge senza fidarsi entro `[-RELIEF_DEPTH, RELIEF_PEAK]`, allinea i varchi fra luoghi vicini (`gateEdgeLevel`), chiude le buche piccole senza uscita (`mendPits`), conserva i dirupi in `worldLevels`/`chunkLevels`/`blockLevel`, rende camminabile la roccia di montagna `k` e invia i livelli ai client sottili (`ChunkView.relief`, `readRelief`) (T475, ADR-0256).
- **Dove vive**: `src/kernel/relief.ts`, `src/kernel/nature.ts`, `src/kernel/islands.ts`, `src/kernel/kernel.ts`, `universe/modules/world.terrain/logic.lua`
- **Da non usare**: «terreno 3D» (il terreno resta a colonne), «rilievo del generatore»
- **Fermo**: `nature.relief` (`hills`, `true`) in `universe.json`, `generate_relief` nel generatore Lua, `ChunkView.relief` sul filo.

### Letto
- **Inglese**: `bed`, `bedAt`, `bedLevelAt`, `chunkBedAt`, `chunkBedOf`, `SHALLOW_BED_DEPTH`, `ChunkReliefData`
- **Definizione**: la quota del fondo sotto l'acqua (mare profondo, acqua bassa, secca) restituita da `generate_relief` accanto alla superficie e letta dal kernel con `Relief.bed` e `Kernel.bedAt`/`bedLevelAt` (fino a `RELIEF_DEPTH` livelli sotto il mare, mai sopra la superficie; uguale al livello sulla terra). Usato dal fondale (R4, T480), dall'automa dell'acqua (`WaterWorld.bed`) e inviato ai client sottili in `ChunkView.bed` (T475, ADR-0256; T480, ADR-0259).
- **Dove vive**: `src/kernel/relief.ts`, `src/kernel/islands.ts`, `src/kernel/kernel.ts`, `src/kernel/water.ts`, `src/session/protocol.ts`, `universe/modules/world.terrain/logic.lua`
- **Da non usare**: nessuno (il mobile da riposo è un omonimo: vedi «Gli omonimi»)

### Fondale
- **Inglese**: `seabed`, `underwater`, `bedStratum`, `waterAlpha`, `clearWater`
- **Definizione**: nei mondi col rilievo vero (`nature.relief: 'true'`), la colonna del letto sotto l'acqua nuotabile (`isClearWater`, mai la lava) disegnata con il suo strato superiore (`bedStratum`: roccia viva sulle secche e sui bassifondi a un livello, fango o sabbia altrove) e le bande degli strati su sponde e salti sommersi, visibile attraverso una superficie ondosa trasparente (`SEA_MAT.clear`) la cui opacità cresce con la profondità (`waterAlpha`). Il Cartografo riceve `PlanContext.seabed` e può collocare dettagli sommersi sul letto con `"where": "underwater"` (posati con `below`, mai persone né veicoli, senza bloccare chi nuota in superficie) (T480, ADR-0259).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/strata.ts`, `src/kernel/agents/cartography.ts`, `src/render/terrainmesh.ts`, `src/render/terrain.ts`, `src/render/sea.ts`
- **Da non usare**: «fondo marino» (vale anche per fiumi, laghi e porti), «sottosuolo» (sono gli strati sotto la terra asciutta)
- **Fermo**: `"underwater"` in `Where` (`maps/*.json → objects[].where`, `fresh[].where`), `ChunkView.bed` sul filo.

### Cascata
- **Inglese**: `fallBetween`, `WaterWorld.joined`, `cascadeSides`, `SHUT`, `WaterFall`, `fallsOf`, `fallStops`, `fallStopsAt`, `shallowFall`
- **Definizione**: dove due caselle d'acqua vicine del rilievo vero stanno a più di un gradino: fra due masse d'acqua ferma, dove il rilievo ha un dirupo, anche dentro un luogo (T687, ADR-0358), o sul bordo fra due luoghi più di un gradino distanti nel campo del mondo (col rilievo vero ogni luogo si livella da solo, per la rete e per i piedi). L'acqua che scorre non la passa (T504, ADR-0258), né quella di `water.ts` né l'acqua del mondo come automa, che vi chiude i suoi tubi (T483, ADR-0328). Nel foglio idrografico, dove il pelo di un fiume cade più di un gradino fra due sue celle, in ciò in cui finisce o uscendo da un lago (`fallsOf`; `high` oltre il salto: D3 A di T698, T701, ADR-0370). **Oltre il salto non si risale a nuoto**, e ci si butta solo se sotto l'acqua è profonda (`fallStops`), col passo, col cammino, con la corrente e col salto; la rete non la unisce, e ciò che solo lei univa resta dietro di lei; accanto non si posa niente, né sentiero, né scala, né traversata: dove la regola dell'idrografia vale (il segno `hydro`; nei piani di prima e entro il salto si nuota nei due sensi; T703, ADR-0379).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/network.ts`, `src/kernel/water.ts`, `src/kernel/relief.ts`, `src/kernel/automata.ts`, `src/kernel/hydro.ts`
- **Da non usare**: «dirupo» (è della terra, `STEP`), «salto» (è `jump`)

### Acqua ferma
- **Inglese**: `still`, `STILL_REACH`, `stillAt`, `stillHeld`, `laidStill`
- **Definizione**: l'acqua del rilievo vero (dove il letto sta sotto la superficie: secche, stagni, fiumi; il mare aperto a parte) divisa in masse, unite dove le superfici di due caselle vicine stanno entro un gradino; ogni massa ha un pelo solo, la superficie più bassa delle sue caselle (quella del mare se lo tocca entro un gradino), lo stesso in ogni luogo che attraversa, qualunque luogo sia caricato. Il campo del mondo, la rete di un luogo da solo e il client sottile lo appuntano; fra due masse a più di un gradino c'è una cascata. Una massa oltre `STILL_REACH` caselle tiene le superfici delle sue caselle (T687, ADR-0358).
- **Dove vive**: `src/kernel/relief.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «specchio d'acqua» (è quello dei collinari, livellato sul mondo caricato da `worldLevels`), «lago» (è un ambiente, non l'acqua del rilievo)

### Idrografia
- **Inglese**: `hydro`, `routeSheet`, `sheetFrom`, `makeSheet`
- **Definizione**: lo strato 2a della catena delle scale, fra la carta del mondo e il terreno dei luoghi: dove va l'acqua del mondo, decisa a bacini su un foglio prima dei luoghi (i fiumi dalla sorgente alla foce, i laghi nelle conche, i fronti d'acqua di ogni luogo), dal seme, dal campione del mondo e dalle premesse dell'ambientazione, mai da ciò che è caricato. Oggi è pura: niente nel gioco la usa ancora (T701, ADR-0370; lo studio è `docs/design/idrografia.md`).
- **Dove vive**: `src/kernel/hydro.ts`, `src/kernel/hydrosample.ts`
- **Da non usare**: «idrologia», «rete dei fiumi» (una rete è una sede su un confine, della catena delle scale), «acqua che scorre» (è l'automa, `water.ts`)

### Foglio idrografico
- **Inglese**: `HydroSheet`, `SheetFrame`, `sheetFrame`, `sheetOfPlace`, `sheetPath`, `SHEET_PLACES`, `HYDRO_CELL`, `HYDRO_VERSION`, `encodeSheet`, `parseSheet`, `sheetErrors`, `startCells`
- **Definizione**: 48 × 48 luoghi di una fascia del mondo (il primo centrato sulla sua origine) in celle di un terzo di luogo, inondati dal mare: di ogni cella dove va la sua acqua e a che livello. Ciò che se ne scrive sono i fiumi (catene di celle col pelo, la portata, il letto scavato), i laghi, ciò che entra dai fogli accanto. Un foglio dopo il primo prende come fissi i fronti di quelli già scritti; il visto, i lati verso un foglio scritto e la partenza della fascia sono muri, e nessun lago vi si ferma contro. Si legge senza fidarsi: un foglio che rompe una sua garanzia non è un foglio (T701, ADR-0370).
- **Dove vive**: `src/kernel/hydro.ts`
- **Da non usare**: «mappa dei fiumi», «griglia dei bacini», «foglio» da solo dove c'è un altro foglio della catena delle scale
- **Fermo**: `world/hydro/<fascia>_<i>_<j>.json` e i suoi campi (`version`, `band`, `i`, `j`, `place`, `cell`, `seed`, `sea`, `premises`, `inflows`, `lakes`, `rivers`; `seen`, e `from` e `at` di un ingresso, T704).

### Campione del foglio
- **Inglese**: `HydroSamples`, `HydroSource`, `SheetSampling`, `sampleSheet`, `hydroSource`, `sample_relief`, `sample_climate`, `parseReliefRow`, `parseClimateRow`
- **Definizione**: ciò che il kernel legge del mondo sulle celle di un foglio senza fare un luogo: il livello della terra (il più basso della cella, mai sotto il mare), se è mare aperto, quanto è umido il clima. Dal rilievo del kernel, dalle sue isole, e dalle due funzioni del generatore (`sample_relief`, `sample_climate`: una riga di celle a chiamata); un generatore che non le ha, o che risponde ciò che non è una riga, si legge casella per casella e dalla bozza di ogni luogo (T701, ADR-0370).
- **Dove vive**: `src/kernel/hydrosample.ts`, `src/kernel/kernel.ts`, `universe/modules/world.terrain/logic.lua`
- **Da non usare**: «campionamento del rilievo» (campiona anche il mare e il clima), «campione» da solo (è quello di un suono)
- **Fermo**: `sample_relief` e `sample_climate` nel generatore Lua (i loro argomenti e le loro righe).

### Premesse dell'idrografia
- **Inglese**: `HydroPremises`, `HYDRO_LIMITS`, `HYDRO_TEMPERATE`, `HYDRO_DRY`, `HYDRO_ISLANDS`, `repairHydroPremises`, `hydroPremisesOf`, `sameHydro`, `hydroPremises`, `themeHydro`
- **Definizione**: ciò che un'ambientazione fissa delle sue acque, dati del mondo e mai un programma: quanta pioggia e quanta evaporazione, la portata di un ruscello, da che profondità e larghezza una conca è un lago e fin dove può esserlo, quanti laghi di pianura, i delta, la larghezza di un fiume, i letti asciutti, i fiumi gelati, la cella del foglio. Ognuna sta nel tetto del kernel. La Genesi le scrive in `universe.json → hydro` accanto alla natura e restano fisse (`keepHydro`); nei mondi di prima si ricavano dalla natura e dal tema (T701, ADR-0370; T706, ADR-0373).
- **Dove vive**: `src/kernel/hydro.ts`, `src/kernel/themes.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «parametri dei fiumi», «regolazioni dell'acqua» (le regolazioni sono quelle dell'IA)

### Portata
- **Inglese**: `riverWidth`, `DRY_SHARE`
- **Definizione**: quanta acqua porta una cella del foglio: la pioggia del suo clima, meno ciò che la terra secca si riprende, sommata lungo la via dell'acqua, in celle di riferimento di pioggia piena (36 caselle). Dalla portata di un ruscello nasce un fiume, che resta fiume finché ne porta la metà; la larghezza di un fiume cresce col suo logaritmo. Il campo è `q` (dei fiumi, cella per cella, e dei laghi, ciò che ne esce) (T701, ADR-0370).
- **Dove vive**: `src/kernel/hydro.ts`
- **Da non usare**: «flusso» (è `flow`, l'automa), «corrente» (è ciò che porta chi nuota)

### Sorgente di un fiume
- **Inglese**: `spring`
- **Definizione**: dove un fiume del foglio comincia da niente: la prima cella in cui la portata arriva a quella di un ruscello. Un fiume comincia anche dove un lago versa (`lake`) o dove entra nel foglio (`inflow`): mai da uno spezzone (T701, ADR-0370).
- **Dove vive**: `src/kernel/hydro.ts`
- **Da non usare**: «fonte» (è il mobile), `source` (è la sorgente dell'automa dell'acqua, e qui il campo che dice da quale lago o ingresso nasce un fiume)

### Lago di pianura
- **Inglese**: `dug`, `PLAIN_REACH`, `PLAIN_RISE`, `PLAIN_APART`
- **Definizione**: un lago di un mondo collinare, dove il rilievo non ha conche: dove un fiume attraversa una piana il seme scava ogni tanto una conca (quanto spesso lo dicono le premesse, `plainLakes`), l'inondazione la riempie fino all'orlo e il fiume entra da un lato ed esce dall'altro. Il suo letto non è del rilievo: lo scava chi posa il luogo (T701, ADR-0370; D2 A di T698).
- **Dove vive**: `src/kernel/hydro.ts`
- **Da non usare**: «stagno» (è l'acqua bassa del rumore della bozza), «lago» da solo per l'ambiente «lago»

### Lago salato
- **Inglese**: `terminal`, `SALT_ROUNDS`
- **Definizione**: un lago che la terra secca beve prima che arrivi al suo orlo: non versa, nessun fiume ne esce, e sta alto solo quanto ciò che arriva lo tiene, dalla sua cella più bassa in su; è la fine del suo bacino, come il mare. Dove non arriva niente la conca resta asciutta (T701, ADR-0370).
- **Dove vive**: `src/kernel/hydro.ts`
- **Da non usare**: «lago chiuso», «lago endoreico», «salina»

### Letto asciutto
- **Inglese**: `dryBeds`, `DRY_BED_MAX`
- **Definizione**: la via che l'acqua di un fiume prenderebbe oltre il punto in cui si secca, dove le premesse dell'ambientazione la tengono (la frontiera): celle senz'acqua, fino alla prossima acqua o a un tetto di celle (T701, ADR-0370).
- **Dove vive**: `src/kernel/hydro.ts`
- **Da non usare**: «arroyo» fuori dai testi del mondo, «fiume secco»

### Gola
- **Inglese**: `cut`
- **Definizione**: dove il pelo di un fiume sta più di un gradino sotto il suolo della sua cella: il letto scavato perché il livello non salga a valle (l'orlo di un lago oltre la sua profondità o la sua larghezza, un fiume che entra da un foglio scritto più in basso della terra che trova, una conca contro un muro). Le pareti restano muri (T701, ADR-0370).
- **Dove vive**: `src/kernel/hydro.ts`
- **Da non usare**: «canyon» fuori dai testi del mondo, «trincea», «scavo» (è `dig`, che il mondo salva)

### Fronte d'acqua
- **Inglese**: `WaterFront`, `placeWater`, `frontAt`, `mirrorFront`, `WaterReach`, `PlaceWater`, `inflowsFrom`, `exitsOf`
- **Definizione**: dove un fiume (o un ramo di delta, o un letto asciutto) passa un lato di un luogo: la prima casella lungo il lato, la larghezza, il pelo a monte, se esce. È funzione del legame fra due celle del foglio, mai del luogo che chiede: i due luoghi di un lato lo hanno uguale in ogni ordine di caricamento, anche da due fogli. Sta dentro il lato e, se si dicono i varchi, fuori dal varco. Con i fronti un luogo riceve i tratti dei fiumi dentro di sé, le parti dei laghi, le sorgenti (T701, ADR-0370).
- **Dove vive**: `src/kernel/hydro.ts`
- **Da non usare**: «fronte» da solo (è il lato di un lotto su una sede), «varco d'acqua» (il varco è della rete del luogo), «foce» (è dove un fiume entra nel mare)

### Corso
- **Inglese**: `course`, `placeCourse`, `PlaceCourse`, `courseOf`, `courseDraft`, `courseTiles`, `LAND`, `RIVER`, `LAKE`, `DELTA`, `SPRING`, `DRY`, `hasHydro`, `hydro_at`
- **Definizione**: ciò che l'idrografia di un foglio è sulle caselle di un luogo: i fiumi fra i suoi fronti d'acqua per i centri delle loro celle, lisci, coi meandri, larghi quanto la portata, col pelo delle loro celle e il salto sulle caselle dove cade la terra; i laghi sulle caselle delle loro celle sotto il loro livello; la sorgente, i rami di un delta, il letto di un fiume che si è seccato. Funzione pura del foglio, del luogo, dei suoi varchi e del livello della sua terra: un luogo lo disegna da solo, e combacia col vicino perché i fronti sono del foglio. Il kernel lo posa sulla bozza come le isole, ne appunta il pelo nei livelli e lo tiene fermo per i programmi degli ambienti, nei mondi la cui natura dice l'idrografia (`nature.hydro`) e nei piani che ne portano il segno (T702, ADR-0376).
- **Dove vive**: `src/kernel/course.ts`, `src/kernel/kernel.ts`, `src/kernel/relief.ts`
- **Da non usare**: «tracciato» (è di una rete), «alveo», «canale» (è un ambiente, e una sede delle reti), «letto» per il corso (il letto è ciò che sta sotto l'acqua; quello asciutto è `dry`)
- **Fermo**: `universe.json → nature.hydro`, il segno `hydro` dei piani (`ChunkPlan.hydro`), `world.hydro_at(x, y)` e i suoi campi (`kind`: `river`, `lake`, `delta`, `spring`, `dry`; `level`; `frozen`).

### Tratto
- **Inglese**: `WaterStrand`, `StrandNode`, `StrandRole`, `placeStrands`, `lakesAround`
- **Definizione**: una serie di celle di una stessa acqua del foglio (un fiume, un ramo di delta, un letto asciutto) come la disegna un luogo: le sue celle nel luogo, con la cella da cui arriva e quella in cui prosegue, che possono stare oltre un lato (il legame fra le due è un fronte d'acqua) o essere l'acqua da cui parte o in cui finisce (il lago che lascia, il mare, un altro fiume). I tratti e i fronti escono dalle stesse catene di celle: non possono non combaciare (T702, ADR-0376).
- **Dove vive**: `src/kernel/hydro.ts`
- **Da non usare**: «tratta» (è di una rete, fra due nodi), «ramo» (è di un delta), «segmento», «reach» in italiano (`WaterReach` sono le sole celle nel luogo)

### Argine
- **Inglese**: `leveeOf`, `LEVEE_REACH`, `courseRelief`, `CourseRelief`, `HydroHills`, `hillsWater`
- **Definizione**: la terra accanto all'acqua dell'idrografia tenuta mai più bassa del suo pelo, perché nessun fiume stia sopra la sua riva. Nelle colline è una piramide: accanto all'acqua il suo pelo, una casella più in là due livelli in meno, per quattro caselle, anche dall'acqua dei luoghi attorno (così la terra si sale ancora di due livelli a casella); nel rilievo vero è la sola casella accanto, e dove la terra stava oltre un gradino sopra l'acqua scende a un gradino sopra (**la valle**: una riva su cui uscire), tranne lungo una gola, che resta muro (T702, ADR-0376).
- **Dove vive**: `src/kernel/course.ts`, `src/kernel/relief.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «diga», «sponda» (è la terra che scende verso ogni acqua nei collinari, `worldLevels`), «terrapieno»

### Acqua vecchia
- **Inglese**: `OldExit`, `oldExits`, `Inflow.from`, `HydroSheet.seen`, `lateHydro`, `hydroWorld`, `ofBefore`, `prepareLateHydro`, `seenOn`, `OLD_STREAMS`, `TrueRelief.seen`
- **Definizione**: in un universo nato prima dell'idrografia, l'acqua dei suoi luoghi visti dove esce verso un luogo non visto: un tratto d'acqua sul lato di un luogo visto, al livello dell'acqua di prima. Quando il kernel le dà l'idrografia oltre il visto (D1 B di T698), il foglio la riceve come un ingresso (la cella del visto da cui viene, la casella del lato dove passa) e ne fa un fiume che scende fino al mare; i luoghi visti sono muri del foglio, scritti con lui, e restano com'erano (T704, ADR-0381).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/hydro.ts`, `src/kernel/relief.ts`
- **Da non usare**: «sorgente» (è dove un fiume nasce dal nulla), «fiume vecchio» per l'acqua di un luogo visto che non esce dal visto, «idrografia tarda» fuori dal codice

### Rigenerazione dell'idrografia
- **Inglese**: `Kernel.regenerateHydro`, `HydroRegeneration`, il modo `idrografia` di `--rigenera`
- **Definizione**: il comando che rifà col kernel di oggi i fogli idrografici scritti su cui nessun luogo col segno `hydro` è posato (né su un luogo accanto) e da cui nessun foglio tenuto prende i fiumi, e fa quelli che mancano sotto la terra pianificata; il visto di un universo di prima torna muro, niente di posato cambia, nessun modello è chiamato (D1 D di T698, T708, ADR-0385).
- **Dove vive**: `src/kernel/kernel.ts`, `tools/generazione/genera.ts` (`npm run genera -- <u> --rigenera idrografia`)
- **Da non usare**: «migrazione» (il contratto non cambia), «rifare i fiumi» (i fogli tenuti restano)
- **Fermo**: il tag `prima-della-rigenerazione-idrografia`.

### Rete del mondo
- **Inglese**: `WorldNets`, `NetSource`, `netSource`, `netOrder`
- **Definizione**: ciò che attraversa più luoghi (strade, rotaie, fogne, tubi), lo strato 3 della catena delle scale: **le reti stanno sui confini fra i luoghi, i lotti dentro i luoghi**. Un grafo deciso dal seme, dai tipi di rete e da ciò che la sorgente dice del suolo (il livello e l'acqua di una casella): nodi, tratte, linee, la sede di ogni confine. Puro: risponde uguale in ogni ordine di domande, e non scrive nessun luogo (T729, ADR-0390).
- **Dove vive**: `src/kernel/worldnet.ts`, `src/kernel/netseat.ts`, `src/kernel/netproof.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «rete» da sola (è la rete di un luogo, `Network`, la regola 10), «rete stradale», «grafo» da solo (è il grafo del mondo, `graph`), «demanio» fuori dai documenti di studio

### Tipo di rete
- **Inglese**: `NetType`, `NetSpec`, `netTypes`, `readNet`, `netErrors`, `NET_LIMITS`, `NET_PREFIX`, `NET_LEVELS`, `NET_OFFSETS`
- **Definizione**: una rete di un universo come dato di un modulo `net.<nome>` (il campo `net` del manifest): il livello (`above` sopra il suolo, `ground`, `under`, `deep`), il rango (chi prende un confine per primo), la sezione, la pendenza, il raggio delle curve, le opere che costruisce, il tracciato, l'appoggio. Letto senza fidarsi, entro i tetti del kernel; uno scritto male resta fuori. Il kernel non sa che cos'è una strada: lo sa l'universo.
- **Dove vive**: `src/kernel/worldnet.ts`, `src/kernel/validator.ts`, `src/kernel/types.ts`
- **Da non usare**: «genere di rete», «classe» (è dei modelli), `kind` per il tipo (è del modulo)
- **Fermo**: il campo `net` del manifest e i suoi campi (`support`, `level`, `rank`, `route`, `section`, `narrow`, `station`, `tiles`, `slope`, `radius`, `works`, `offset`, `every`, `density`, `shared`, `spots`, `supports`, `service`), l'id `net.<nome>`, la cartella `routes/`.

### Confine
- **Inglese**: `Border`, `borderKey`, `sideBorder`, `borderPlaces`, `borderCorners`
- **Definizione**: il lato che due luoghi hanno in comune, da un angolo al successivo: lungo x fra il luogo sopra e quello che gli dà il nome, o lungo y fra quello a sinistra e quello che gli dà il nome (come i varchi nominano i loro lati). È l'unica cosa su cui due luoghi vicini sono d'accordo per costruzione: lì stanno le reti.
- **Dove vive**: `src/kernel/worldnet.ts`
- **Da non usare**: «bordo» (è l'anello di un luogo che il layout non scrive), «lato» per il confine (il lato è di un luogo: `NetSide`), «frontiera» (è l'ambientazione)

### Nodo di una rete
- **Inglese**: `NetNode`, `NodeArm`, `masterNode`
- **Definizione**: un angolo di quattro luoghi a cui arriva una sede: ciò che vi arriva dai quattro lati, la sua quota, il quadrato che occupa a terra, le curve, le linee che vi finiscono. Il **nodo di una contrada** è l'angolo della sua cella più vicino al suo punto che sta all'asciutto: fra i nodi di due contrade vicine corrono le tratte.
- **Dove vive**: `src/kernel/worldnet.ts`
- **Da non usare**: «incrocio» per ogni nodo (può essere una curva o un capolinea), «nodo» da solo dove c'è il nodo guidato di MarkovJunior, «nodo maestro» nel codice (`masterNode` resta)

### Tratta
- **Inglese**: `NetSpan`, `spansIn`, `NET_WHY`, `NetWhy`, `refusedIn`
- **Definizione**: la via di una rete dal nodo di una contrada a quello della contrada accanto, lungo i confini (e, per un tipo fuori griglia, fuori città su una **via del campo** fra due tratti di confine): **intera o assente**. Fra i tracciati possibili prende il meno caro che si può costruire; dove nessuno regge (i nodi troppo distanti in quota per la pendenza, un'opera più lunga di quanto il tipo costruisce, un confine di un'altra rete) non c'è, e dice perché: è un **rifiuto**, mai una strada che finisce contro un dirupo.
- **Dove vive**: `src/kernel/worldnet.ts`
- **Da non usare**: «tratto» (è dell'idrografia, `WaterStrand`), «arco», «segmento» (è il tassello di una scala), «spezzone» per una tratta (lo spezzone è ciò che non si posa, `NET_PIECE`)

### Linea di una rete
- **Inglese**: `lineOf`, `onLine`, `NET_SALTS`
- **Definizione**: le tratte di uno stesso tipo lungo una fila o una colonna di contrade, una dopo l'altra. Le reti a linee (`route: 'line'`: la ferrovia, i tralicci) ne hanno una ogni tante file, la prima dal seme; dove una tratta manca la linea ha un **capolinea** al nodo prima e riprende dopo. Il nome di una linea verrà dalla riserva dei nomi.
- **Dove vive**: `src/kernel/worldnet.ts`
- **Da non usare**: «linea» per un terreno allineato (ADR-0280: lì si dice «terreno allineato»), «riga della linea» (è `lineBay`, della metropolitana di oggi), «percorso»

### Sede
- **Inglese**: `BorderSeat`, `seatsOn`, `PlaceSeat`, `placeSeat`, `SeatLayer`, `SeatPass`, `borderSign`, `NO_SEAT`
- **Definizione**: la striscia di una rete su un confine, metà in ognuno dei due luoghi: la sua sezione e, casella per casella, la quota e l'opera. Una sede sola per confine a ogni livello; una rete che divide il confine con una di rango più alto ne prende il profilo, con la sezione scritta per le due. Sulle caselle di un luogo è la **sede del luogo**: le fasce lungo i lati, i quadrati dei nodi agli angoli, gli archi delle curve, e ciò che passa sopra o sotto un'altra sede.
- **Dove vive**: `src/kernel/worldnet.ts`, `src/kernel/netseat.ts`
- **Da non usare**: `course` (è il corso dell'idrografia: lo studio lo proponeva per la sede), «corsia», «carreggiata» per tutta la sede (è una sua fascia)

### Fascia di una sede
- **Inglese**: `Strip`, `STRIPS`, `StripKind`, `STRIP_TRAITS`, `stripsAcross`
- **Definizione**: una parte della sezione di una sede, su un asse chiuso: carreggiata `roadway`, marciapiede `sidewalk`, binario `track`, banchina `platform`, ciglio `verge`, sosta `parking`, acqua `channel`, sentiero `path`, condotto `conduit`. Di ognuna il kernel sa se si cammina, se è un binario, se vi si posa l'arredo; il terreno che scrive è un codice della tavolozza dell'universo.
- **Dove vive**: `src/kernel/worldnet.ts`
- **Da non usare**: «fascia» da sola (è la fascia di un pianeta, `band`), «corsia», «striscia»

### Sezione di una sede
- **Inglese**: `SECTIONS`, `sectionWidth`, `symmetric`
- **Definizione**: le fasce di una sede in ordine, da un lotto all'altro, larga un numero pari di caselle (metà per luogo). Il kernel ne sa alcune per nome, larghe il doppio di quelle del primo studio: la via 2 · 4 · 2, la via col tram, il viale, la strada maestra, la ferrovia e la sua stazione, il canale, il sentiero, e le strette. Una sezione che gira con un raggio è uguale dai due lati.
- **Dove vive**: `src/kernel/worldnet.ts`
- **Da non usare**: «sezione» da sola (è anche del prompt dello Scultore e di ciò che si indossa), «sagoma», «profilo» (è la quota lungo la tratta)

### Profilo di una tratta
- **Inglese**: `makeStretch`, `groundPin`, `crossPin`, `levelAt`
- **Definizione**: la quota di una sede casella per casella: fra due **punti fermi** (i capi, le svolte, dove due reti si incontrano), il profilo più dolce entro la pendenza del tipo (il mezzo fra i due inviluppi del suolo a quella pendenza), in piano attorno a ogni punto fermo. È funzione del tronco e dei suoi due punti fermi: due tratte che dividono un tronco hanno lo stesso profilo.
- **Dove vive**: `src/kernel/worldnet.ts`
- **Da non usare**: «profilo» da solo (è come si presenta un viandante, `Profile`), «pendenza» per il profilo (la pendenza è il suo tetto, `slope`), «rampa» (è della rete di un luogo)

### Opera
- **Inglese**: `WORKS`, `GroundWork`, `workName`
- **Definizione**: ciò che il profilo di una sede chiede al suolo su una casella: niente (`level`), un terrapieno (`embankment`) o una trincea (`cutting`) entro i livelli di terra che il tipo muove, un ponte (`bridge`) dove l'acqua sta dai due lati del confine, un ponte alto (`high`) sopra un'acqua che una barca naviga, un viadotto (`viaduct`) o una galleria (`tunnel`) oltre; `aerial` e `buried` per ciò che non sta a terra. Un'opera più lunga di quanto il tipo costruisce è un rifiuto. Sul luogo il viadotto e il ponte alto sono un **impalcato**, la galleria uno **scavo coperto** (T734, ADR-0400).
- **Dove vive**: `src/kernel/worldnet.ts`, `src/kernel/seatworks.ts`
- **Da non usare**: «lavoro» (è dei mestieri, `work`), «cantiere» (è l'opera a fasi di una tratta sulla terra vista, `PlanWorks`), «struttura»

### Impalcato
- **Inglese**: `deck`, `workDeck`, `PlaceWorks`
- **Definizione**: il piano di un viadotto o di un ponte alto su un luogo, alla quota del profilo della sede: si cammina, e sotto resta la terra (o l'acqua) del luogo com'è, dove la soletta lascia passare un corpo. Le sue **pile** stanno sulla riga di fuori della sede ogni sei caselle del mondo, mai nell'acqua; i suoi lati che non sono della sede sono il **parapetto**: un impalcato si entra e si lascia solo lungo la sua sede (T734, ADR-0400).
- **Dove vive**: `src/kernel/seatworks.ts`, `src/kernel/netseat.ts`, `src/render/terrainmesh.ts`
- **Da non usare**: «ponte» per il piano (il ponte è l'opera, e un ponte basso è il terreno ponte steso sull'acqua), «deck» di un veicolo (è il ponte di una nave, `Deck` di kernel.ts), «soletta» per tutto l'impalcato (è il suo spessore)

### Scavo coperto
- **Inglese**: `bore`, `workBore`
- **Definizione**: la galleria su un luogo: il pavimento alla quota del profilo della sede, la volta cinque livelli sopra, il terreno sopra intatto e camminato come prima. Si apre solo ai **portali**, dove incontra la sede a terra (la trincea): lì il fronte di pietra sopra la volta, l'apertura sotto. Dove la terra non ne copre la volta la sede sta sulla terra, una trincea aperta di lato (T734, ADR-0400).
- **Dove vive**: `src/kernel/seatworks.ts`, `src/kernel/netseat.ts`, `src/render/terrainmesh.ts`
- **Da non usare**: «tunnel» in italiano, «buca» (è di una cantina: lo scavo coperto non apre il terreno), «sottopasso» (è il passante fra due complessi, ADR-0321)

### Campata
- **Inglese**: `span`, `spanTooLow`, `AERIAL_CLEAR`
- **Definizione**: la sede di una rete aerea (`above`: un tubo, la linea di un elettrodotto) su una casella di un luogo, alla quota del suo profilo, almeno quattro livelli sopra il suolo: nessuno ci sta sopra e chi passa sotto non è fermato da niente (regola 10). Le sue caselle non hanno lotti; chi è portato lungo la rete (`world.net_ride`) ci viaggia dentro e scende a terra all'arrivo (T740, ADR-0405).
- **Dove vive**: `src/kernel/seatworks.ts`, `src/kernel/netseat.ts`, `src/render/terrainmesh.ts`
- **Da non usare**: «impalcato» (si cammina), «cavo» per la sede (è ciò che una linea porta), «tubo» per la campata di un tipo qualunque (il tubo è di un modulo dell'universo)

### Sostegno
- **Inglese**: `mast`, `aerialWorks`, `supports` (il campo del tipo), `pole` (il posto ai suoi piedi)
- **Definizione**: il palo che porta una campata: sul **ciglio** (la prima casella dal confine che la sede a terra lascia: niente, o il marciapiede, mai la carreggiata, un binario, un nodo, un varco), ogni `supports.every` caselle del mondo, sui due lati del confine (il traliccio a due gambe). A terra è un muro. Sulla terra vista è l'unica casella che una rete aerea chiede, e sale alla fase del fondo; ai suoi piedi il posto `pole` (T740, ADR-0405).
- **Dove vive**: `src/kernel/netseat.ts` (`aerialWorks`), `src/kernel/netsite.ts` (`siteAerial`), `src/kernel/netspots.ts` (`poleSpots`)
- **Da non usare**: «pila» (è di un impalcato), «palo» per il posto (`pole` è il posto ai piedi, non il sostegno), «traliccio» per uno solo dei due (il traliccio sono le due gambe e il braccio)

### Ponte alto
- **Inglese**: `high` (in `WORKS`), `HIGH_RUN`, `HIGH_CLEAR`, `overCanal`
- **Definizione**: l'opera di una sede sopra un'acqua che una barca naviga (almeno quattro caselle lungo la sede): l'impalcato almeno otto livelli (due caselle) sopra il pelo, l'acqua lasciata sotto; dove la pendenza del tipo non lo lascia salire, il ponte basso di prima (T734, ADR-0400). Anche dove una via che costruisce viadotti incrocia un canale in un nodo: sopra tutta la sede del canale, o tutta la sua darsena (T741, ADR-0401).
- **Dove vive**: `src/kernel/worldnet.ts`
- **Da non usare**: «viadotto» per il ponte alto (il viadotto passa sopra la terra), «ponte levatoio»

### Darsena di un canale
- **Inglese**: `basinOf`, `BASIN_HALF`, `BASIN_WATER`, `canalReach`, `basin` (il rifiuto)
- **Definizione**: dove un canale finisce (in un nodo dove arriva un solo suo confine, e nessuna sua curva) il quadrato del nodo: l'acqua quattro caselle per parte attorno all'angolo, la banchina di due attorno. Un canale finisce nell'angolo prima del confine dove il terreno sale oltre ciò che il suo tipo scava, o nel nodo della sua contrada (T741, ADR-0401).
- **Dove vive**: `src/kernel/netseat.ts`, `src/kernel/worldnet.ts`
- **Da non usare**: «porto» (è l'ambiente e il timbro su una riva), «bacino» (è dell'idrografia: le acque che scendono a un mare), `dock` (`dockOf` è l'approdo della capsula)

### Banchina di un canale
- **Inglese**: `platform` (la fascia), `QUAY_RISE`
- **Definizione**: le fasce che si camminano di una sede d'acqua, un livello sopra l'acqua (un quarto di casella, dentro il gradino): chi nuota nel canale vi risale, chi scende dalla barca vi mette piede (regola 10). La sede nel grafo resta alla quota dell'acqua; il livello in più lo scrive la sede del luogo (T741, ADR-0401).
- **Dove vive**: `src/kernel/netseat.ts`
- **Da non usare**: «molo» (è la fila di caselle che il timbro del porto stende sull'acqua), «riva» (è la sede lungo un fiume)

### Bitta
- **Inglese**: `bollard` (in `SPOT_PLACES`), `canal.bollard`
- **Definizione**: il posto di una sede sul bordo di una banchina di due caselle verso l'acqua di un canale, dove una barca si lega; fra le regole del kernel una ogni sei caselle. Vi sta ciò che la libreria fa per quel nome, come sugli altri posti (T741, ADR-0401).
- **Dove vive**: `src/kernel/netspots.ts`, `src/kernel/worldnet.ts`
- **Da non usare**: «ormeggio» (è il posto dove il piano mette un veicolo, `berths`), «attracco» (è della capsula)

### Fianco di una sede
- **Inglese**: `MASONRY` (il disegno)
- **Definizione**: il lato di una sede a terra (un terrapieno, una trincea) verso la terra accanto quando è più alto di un gradino: un muro di sostegno, che non si cammina (regola 10) e si vede di pietra (T734, ADR-0400).
- **Dove vive**: `src/render/terrainmesh.ts`
- **Da non usare**: «scarpata» (è la terra che piega, nei colli), «argine» (è del fiume, `course.ts`)

### Quarta via della scala
- **Inglese**: `over` (di `WorldNets`), `overHeld`
- **Definizione**: come una rete passa un confine che il mondo tiene (la terra già vista): sotto, in galleria (prima: niente in superficie), o sopra, su un viadotto o un ponte alto, mai sulla terra; solo un tipo a terra che costruisce viadotti o gallerie. La quarta delle cinque vie della scala (posare, stringere, girare, sopra o sotto, capolinea): resta spenta anche con la terra vista, perché uno scavo sotto un luogo già visto ne appunterebbe il terreno (T734, ADR-0400; T733, ADR-0403).
- **Dove vive**: `src/kernel/worldnet.ts`
- **Da non usare**: «demolire» (è fuori dalla scala, e solo del master)

### Curva di un nodo
- **Inglese**: `NetCurve`
- **Definizione**: l'arco con cui una rete col raggio (un binario, ciò che corre su linee: almeno 6 caselle) passa da un confine all'altro di un nodo: taglia l'angolo del luogo dentro la svolta, che lo riserva, e sta in piano alla quota del nodo. Un binario non gira mai a gomito: due confini ad angolo retto di una rete col raggio hanno sempre il loro arco, e dove tre o quattro confini di una rete di binari a terra si incontrano ogni coppia ad angolo retto ha il suo (T737, ADR-0410).
- **Dove vive**: `src/kernel/worldnet.ts`, `src/kernel/netseat.ts`
- **Da non usare**: «gomito» (è ciò che non c'è), «raccordo», «svolta» per la curva (la svolta è del tracciato)

### Percorso del binario
- **Inglese**: `track.ts`, `TrackPiece`, `PlaceTrack`, `placeTrack`, `TrackIndex`, `centredTrack`, `RailAt`, `ChunkView.track`, `TrackView`, `readTrack`
- **Definizione**: il binario come via a una dimensione di ciò che vi corre: **pezzi** (un rettilineo lungo un confine, l'arco di una curva, un quarto di cerchio del raggio della rete, o un **pezzo libero** di una via del campo, `free`: un rettilineo di qualunque direzione o un arco, ADR-0413) fra **vertici** a due lati, dove chi arriva da un lato prosegue dall'altro con la stessa tangente. Lo ha una sede col binario a cavallo del confine; un luogo lo ricava dalla firma del suo piano e i client lo ricevono col luogo (T737, ADR-0410).
- **Dove vive**: `src/kernel/track.ts`, `src/kernel/kernel.ts`, `src/render/terrainmesh.ts` (`drawTrack`)
- **Da non usare**: «tracciato» (è quali confini prende una rete), «rotta» (è dei tasti di chi guida), «binario» per il pezzo (il binario è la fascia `track`)

### Scambio
- **Inglese**: `TrackSwitch`, `switchStates`, `throwSwitchAt`, `pickBranch`, `SWITCH_ACTION` (`_switch`), `readSwitches`, `SWITCH_WORDS`
- **Definizione**: un vertice del percorso del binario con più di un pezzo su un lato: dove un arco lascia un binario che prosegue. Ha uno stato, il **ramo** a cui è girato (il rettilineo per primo): chi vi arriva dall'altro lato lo prende, chi arriva da un ramo passa comunque. Lo gira la rotta di chi guida un veicolo su rotaia quando sceglie un ramo, e a mano chi gli sta accanto («Gira lo scambio …»); mai sotto le ruote (T737, ADR-0410).
- **Dove vive**: `src/kernel/track.ts`, `src/kernel/kernel.ts`, `world/state.json → switches`
- **Da non usare**: «deviatoio», «bivio» (è una scelta di un individuo, ADR-0341), «incrocio» (due binari che si incrociano senza un arco non sono uno scambio)
- **Fermo**: `switches` in `world/state.json`, l'azione di casella `_switch`.

### Veicolo su rotaia
- **Inglese**: `rail` (`vehicle.medium`), `driveRail`, `railOrders`, `railHeight`, `railFollow`, `laysRails`, `VEHICLE_WORDS.rail`
- **Definizione**: un veicolo che il suo binario porta e gira: sta sul percorso del binario e vi si muove in una dimensione, avanti o indietro, la prua lungo la tangente; nessuna casella lo porta. Un tram, un treno, il carrello di una miniera sono ciò che il Concilio ne fa, e solo in un mondo le cui reti posano binari (T737, ADR-0410).
- **Dove vive**: `src/kernel/vehicle.ts`, `src/kernel/vehicleclaim.ts`, `src/kernel/kernel.ts`
- **Da non usare**: `tram`, `treno` (per la primitiva: sono ciò che il Concilio ne fa), «mezzo su rotaia» per il campo (il campo è `medium: rail`)
- **Fermo**: `medium: "rail"` nei manifest.

### Carrozza su rotaia
- **Inglese**: `railcar` (la classe), `isRailcar`, `RAILCAR_ROOM`, `railcarFits`, `measureRailcar`, `railcarErrors`, `RAILCAR_LEAST`, `carriesLine`, `LINE_CAR`, `SILL`, `sillOf`
- **Definizione**: la classe dei modelli di ciò che va su rotaia: una carrozza di un treno, un mezzo che corre da solo o, alla taglia Media, il carrello di una miniera. È lunga quanto la curva più stretta e le banchine le lasciano, col pianale alla loro quota e un cancelletto per fianco (T770, ADR-0420).
- **Dove vive**: `src/mj/classes.ts`, `src/kernel/railcar.ts`, `src/kernel/vehicleclaim.ts`, `src/kernel/agents/sculptor.ts`, `universe/models/railcar.xml`
- **Da non usare**: `carriage`, «carrozza» da sola per la classe (c'è quella di città, coi cavalli, un mezzo di terra), `wagon`
- **Fermo**: `railcar` in `appearance.class` e in `models/index.json`.

### Mezzo di terra
- **Inglese**: `landcraft` (la classe), `LANDCRAFT`, `LandKind`, `landcraftOf`, `isLandcraft`, `measureLandcraft`, `landcraftErrors`, `LANDCRAFT_LEAST`, `landcraftIn`, `landKindIn`, `landStandIn`, `LANDCRAFT_GENERICS`
- **Definizione**: ciò che va su terra e si guida: una bicicletta, un carro, un'auto. È la classe dei suoi modelli, lunga verso y grande, col posto di chi guida e i comandi detti da una lettera; quanto è grande e come ci si sta lo dice il suo **genere**, uno di otto (T833, ADR-0453). Finché lo Scultore non ne ha fatto uno suo veste il generico del suo genere.
- **Dove vive**: `src/mj/classes.ts`, `src/kernel/landcraft.ts`, `src/kernel/vehicleclaim.ts`, `tools/generici/mezzi.ts`, `universe/models/landcraft.xml` e gli altri `landcraft-…`, `world.settings`
- **Da non usare**: `cart` (è un genere), `wagon`, «mobile» (era la sua classe prima), «taglia» (non ne ha), «tipo» per il genere
- **Fermo**: `landcraft` in `appearance.class` e in `models/index.json`; `vehicle.kind` con `bicycle`, `motorbike`, `handcart`, `cart`, `carriage`, `car`, `van`, `bus`; il campo `landcraft` di `world.settings`.

### Ruote
- **Inglese**: `wheels.ts`, `landStep`, `wheelsOf`, `WHEELS`, `axleOf`, `HelmWay`, `HELM_WAYS`
- **Definizione**: il moto di un mezzo di terra: gira attorno all'asse dietro, non più stretto e non più veloce di quanto la sua lunghezza e la tenuta gli lasciano, e frena. Una barca vira, un mezzo di terra curva (T833, ADR-0453).
- **Dove vive**: `src/kernel/wheels.ts`, `src/kernel/vehicle.ts`, `src/session/thin.ts`
- **Da non usare**: «sterzo» per l'ordine (è `steer`, il timone di ogni veicolo)
- **Fermo**: —

### Chi guida guarda avanti
- **Inglese**: `drive`, `Driver`, `Driving`, `driveBy`, `driveOrders`, `LOOK_AHEAD`, `lane`, `wayBack`
- **Definizione**: ciò che fa chi tiene la guida di un mezzo di terra con una via detta dai tasti: tiene la **linea** in cui è, la sposta attorno a ciò che ha davanti, aspetta la svolta, torna indietro quanto basta per riprenderla. Non è una guida automatica: va solo dove il tasto dice, e un muro lo ferma (T833, ADR-0453).
- **Dove vive**: `src/kernel/wheels.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «autopilota», `path` (è un cammino trovato), `lane` per un vicolo (nel codice dei mezzi è la linea)
- **Fermo**: —

### Striscio
- **Inglese**: `grazed`, `GRAZE`, `squeeze`
- **Definizione**: ciò che uno spigolo di un mezzo di terra tocca appena, un lampione, un angolo, lo scosta di lato e lo lascia passare piano; oltre sei decimi di casella è un urto, e lo ferma (T833, ADR-0453).
- **Dove vive**: `src/kernel/wheels.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «scivolamento», `slide` (è di chi dorme)
- **Fermo**: —

### Passaggio accanto a un mezzo fermo
- **Inglese**: `PASSAGE`, `parking`, `outWays`, `standsWithin`
- **Definizione**: la larghezza, due caselle e mezza, che un mezzo parcheggiato lascia da un lato per tutta la sua lunghezza a un altro che passa. Dove non c'è, o da dove non si uscirebbe larghi quanto lui, il mezzo non nasce (T833, ADR-0453).
- **Dove vive**: `src/kernel/vehicleclaim.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «varco» (è di un luogo), «corsia»
- **Fermo**: —

### Traffico
- **Inglese**: `ridesSeen` (i mezzi fra cui sceglie), `netRoadsSeen` (le strade), `themeId` (il tema dei suoi numeri)
- **Definizione**: i mezzi del mondo che passano per le strade attorno a chi gioca, ognuno con qualcuno alla guida: entrano ed escono dove nessuno guarda. Quanti, quali e quanto vanno sono numeri del modulo, per tema e per ora (T839, ADR-0461).
- **Dove vive**: `universe/modules/sys.traffic/`, `universe/modules/npc.driver/`
- **Da non usare**: «circolazione», «veicoli autonomi» (alla guida c'è qualcuno)
- **Fermo**: `sys.traffic` e i suoi componenti (`traffic`, i numeri; `on_road`, `drives`, `traffic_now`), i posti `road.driver` e `road.line`.

### Chi va da sé per le strade
- **Inglese**: `WheelRides`, `net_drive`, `RideAsk`, `RoadWorld`, `ROAD_WORDS`, `RIDE`
- **Definizione**: un mezzo di terra che un modulo manda lungo una strada e il kernel guida: tiene la sua corsia, gira attorno a ciò che c'è, sta dietro a chi è fermo e prima di chi attraversa, mai addosso a qualcuno. Il modulo dice dove, e sente quando è vicino in fondo, in fondo, fermo da tanto, senza una via (T839, ADR-0461).
- **Dove vive**: `src/kernel/wheelrides.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «corsa» (è di una linea su rotaia), «autopilota», `ride` da solo nei documenti (è anche chi viaggia lungo una rete)
- **Fermo**: `world.net_drive`, gli eventi `net:near`, `net:arrived`, `net:held`, `net:left`.

### Traiettoria
- **Inglese**: `Course`, `courseAlong`, `courseAbout`, `wheelway.ts`, `COURSE`, `Clear`
- **Definizione**: dove sta e dove guarda, passo per passo, un mezzo di terra che va da sé per un tratto, e quanto veloce al più: fatta una volta, un po' per tick, dalle ruote che ha e da ciò che c'è (T839, ADR-0461). Chi la segue guarda solo ciò che si muove.
- **Dove vive**: `src/kernel/wheelway.ts`
- **Da non usare**: «corsa», «rotta» (è di uno scafo), `path` (è un cammino trovato a piedi)
- **Fermo**: —

### Tratto di strada
- **Inglese**: `RoadPiece`, `RoadNode`, `RoadEnd`, `placeRoads`, `carriageway`, `roads.ts`, `net_roads`
- **Definizione**: la carreggiata fra due incroci, o fra due pezzi di una via del campo, come la trovano le ruote: il suo mezzo punto per punto, quante caselle ha per lato, i due capi. Due capi con la stessa chiave sono lo stesso; dove le banchine di una stazione attraversano, la strada finisce (T839, ADR-0461).
- **Dove vive**: `src/kernel/roads.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «tratta» (è di una rete, da contrada a contrada), «arco», `segment`
- **Fermo**: i campi che `world.net_roads` dà.

### Passarsi accanto
- **Inglese**: `Passing`, `passing`, `Itinerary`, `faces`, `letsBy`, `unties`, `makesRoom`
- **Definizione**: come due che vanno da sé si incrociano, un passo dell'uno contro un passo dell'altro: dove si toccherebbero, e dove nessuno dei due potrebbe più andare avanti, chiunque aspetti. Finché nessuno entra lì uno dei due può sempre passare; chi ci si trova torna indietro (T839, ADR-0461).
- **Dove vive**: `src/kernel/wheelrides.ts`
- **Da non usare**: «precedenza» per la tabella (è chi va per primo), «collisione»
- **Fermo**: —

### Linea delle strade maestre
- **Inglese**: `line` (di una voce di `rides`), `road.line`, `LINE_SPOT`, `lineRide`, `lineStops`, `road.stop`, `STOP_SPOT`
- **Definizione**: ciò che porta la gente lungo le strade maestre a orario: una diligenza, un omnibus, un autobus, secondo il tema. Si ferma alle **paline**, dopo il nodo di una contrada e dove finisce, con le porte aperte: ci si sale a sedere. L'orario è una somma, la stessa per chi guida e per chi legge la palina (T839, ADR-0461).
- **Dove vive**: `universe/modules/sys.traffic/`, `universe/modules/lib.line/`, `universe/modules/object.road-stop/`, `src/kernel/roads.ts`, `src/kernel/rides.ts`
- **Da non usare**: «servizio» (è di una rete su rotaia), «autobus» per la linea (è uno dei suoi mezzi)
- **Fermo**: `line` in `world.settings → rides`, i posti `road.line` e `road.stop`.

### Ciò che manca a una linea
- **Inglese**: `lineCarsLacking`, `LineCar`, `ServedNet`, `linesLacking`, `lineRequest`, `ForgeLine`, `growLineCar`, `nameLineCar`, `COACH`, `ride`
- **Definizione**: la prima carrozza di una linea servita che non ha un mezzo suo, poi quella che la segue: una mancanza della libreria, che la Genesi e il direttore chiedono alla Fucina con le parole del tipo di rete (`ride`: che cosa vi corre, come lo dice la gente del mondo). Il tipo di rete poi nomina il modulo (T770, ADR-0420).
- **Dove vive**: `src/kernel/rides.ts`, `src/kernel/library.ts`, `src/kernel/agents/forge.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «mezzo dell'ambientazione» per questi (sono di un elenco per tema, ADR-0364)
- **Fermo**: `ride` in `net.service`; le chiavi `rides:net.<nome>` e `rides:net.<nome>:coach` nei passi del generatore.

### Coda di un treno
- **Inglese**: `trail` (in `carrier`), `saneTrail`, `trainOf`, `inTrain`, `TrackIndex.tail`, `trailHere`, `COUPLING`, `couple`, `uncouple`
- **Definizione**: come una **carrozza** sta dietro quella che segue: non in un punto rigido ma a una distanza lungo il binario, ognuna sulle rotaie sotto di lei, così il treno si piega in curva e nessuna si stacca. La prima (la **motrice**, chi la guida) le muove tutte; si agganciano e si sganciano da ferme, e il salvataggio le tiene agganciate (T738, ADR-0411).
- **Dove vive**: `src/kernel/carrier.ts`, `src/kernel/track.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «vagone» per il campo, «rimorchio», «convoglio»
- **Fermo**: `trail` in `carrier`, in `world.carry` e in `world/state.json → vehicles`, le azioni `couple` e `uncouple`.

### Servizio di una linea
- **Inglese**: `net.service`, `LineService`, `lineService`, `servedLines`, `Timetable`, `timetable`, `runs` e `cars` (la risposta del Cartografo)
- **Definizione**: che cosa corre sui binari di un tipo di rete, di quante carrozze, ogni quanti secondi e quanto si ferma; il suo **orario** è la tavola di un giro, da cui dove sta la corsa a ogni ora (T738, ADR-0411). Solo su binari a terra fra le contrade; senza un mezzo su rotaia i binari restano vuoti.
- **Dove vive**: `src/kernel/worldnet.ts`, `src/kernel/trains.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «servizio» da solo (c'è anche quello di un impianto), «frequenza»
- **Fermo**: `service` in `net` (`vehicle`, `coach`, `ride`, `cars`, `every`, `stop`).

### Corsa di linea
- **Inglese**: `run`, `LineRun`, `runsTick`, `runAt`, `runsSeen`, `RunDoors` (`open`, `shut`), `TRAIN_WORDS`
- **Definizione**: il treno che il kernel fa andare su una percorrenza: dove sta è una funzione dell'ora del mondo; è nel mondo solo dove c'è il luogo sotto di lui, si ferma alle fermate coi cancelletti aperti, e nessuno lo guida, lo frena o lo rompe. Ciò che ingombra il binario lo fa tardare (T738, ADR-0411). Corre a terra o in una **galleria sotto il suolo**: allora il veicolo dice lo strato del suo binario (`vehicle.layer`) e chi sta in strada non lo incontra né lo vede (T851, ADR-0464).
- **Dove vive**: `src/kernel/trains.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «tram», «treno» per la corsa (il treno sono le sue carrozze), «viaggio» (è fra i pianeti)
- **Fermo**: `run` in `vehicle`, sul filo e in `world.vehicle(id)`; `layer` in `vehicle` e sul filo (`under`, `deep`).

### Fermata e stazione
- **Inglese**: `StopSide`, `stopSides`, `railStop`, `stationLot`, `stationSpots`, `STATION_ID`; «stop», «station»
- **Definizione**: la **fermata** è dove una linea su rotaia passa per il nodo di una contrada: una **banchina** (`platform`) per parte, un livello sopra i binari, con la **pensilina** (`shelter`) e il **tabellone** delle corse (`timetable`, `board`) sulla fila lontana dai binari. La **stazione** è il suo edificio, uno per fermata, sul lotto dietro una banchina col fronte ai binari; altrove non ce n'è (T739, ADR-0412).
- **Dove vive**: `src/kernel/stations.ts`, `src/kernel/netseat.ts`, `src/kernel/kernel.ts`, i moduli `object.shelter` e `object.timetable`, il modello `impianto-stazione`
- **Da non usare**: «stazione» per una terra del vuoto senza dirlo (`island.body: 'station'`), per una tappa della catena della Sala sistemi (`StationKind`); «marciapiede» per la banchina
- **Fermo**: i nomi dei posti `station.shelter` e `station.board`, `station` in `net` e in `precinct.id`, il componente `timetable`.

### Orario della banchina
- **Inglese**: `metro.board` (`UNDER_BOARD_SPOT`), `platformBoard`, `underBoards`
- **Definizione**: il leggio che su ogni banchina di una stazione sotto il suolo dice la prossima corsa della sua linea nei due versi. È ricavato come l'arredo di strada, mai scritto in un piano; un mondo può mettere al suo posto un modulo suo fatto per `metro.board` (T851, ADR-0464).
- **Dove vive**: `src/kernel/netunder.ts`, `src/kernel/kernel.ts`, il modulo `object.platform-board`, il modello `stazione-orario`
- **Da non usare**: «tabellone» (è quello di una fermata a terra, `station.board`)
- **Fermo**: il nome del posto `metro.board`, il campo `net` del componente `timetable`.

### Percorrenza
- **Inglese**: `Stretch`, `stretchOf`, `spanServed`, `spansServed`, `lineWay`, `LineWay`, `TrackPath`
- **Definizione**: le tratte di fila di una linea che una corsa serve, avanti e indietro, e la loro via lungo il binario con le **fermate** accanto ai nodi delle contrade. Due percorrenze non dividono mai una casella di binario, tranne dove due linee si incrociano (T738, ADR-0411).
- **Dove vive**: `src/kernel/trains.ts`, `src/kernel/track.ts`
- **Da non usare**: «tratta» (è fra due nodi), «linea» (è tutta la fila), «tragitto»

### Tracciato
- **Inglese**: `NET_ROUTES`, `NetRoute`, `routesBetween`, `ROUTE_SHEET`, `ROUTE_LETTER`, `routeProgramErrors`, `NET_DENSITIES`, `NetDensity`, `NET_PIECE`
- **Definizione**: quali confini prende una rete. Tre li traccia il kernel: `wards` (fra i nodi delle contrade vicine: le maestre), `line` (su file e colonne di contrade tirate dal seme) e `grid` (i confini di un distretto abitato, ognuno o uno su due); oppure un **programma** della libreria sul foglio del distretto, che lascia la sua lettera sui confini che prende. Un pezzo di pochi confini che non tocca nient'altro non si posa.
- **Dove vive**: `src/kernel/worldnet.ts`, `src/kernel/districtsheet.ts`
- **Da non usare**: «percorso» (è la via di un corpo o di un file), «rotta» (è dei veicoli), «corso» (è dell'idrografia)

### Foglio del distretto
- **Inglese**: `districtSheet`, `districtCells`, `runDistrict`, `MeshCell`, `MeshKind`, `DISTRICT_MESH`, `districtOf`, `meshOf`
- **Definizione**: il foglio alla scala dei luoghi, a **maglia doppia**: una cella un luogo, fra due celle il loro confine, agli incroci l'angolo. Copre una cella del reticolo delle contrade con un anello di un luogo di contesto; ogni confine del mondo è di un foglio solo (quello del luogo che gli dà il nome), così un programma decide solo i confini suoi e nessun foglio ne aspetta un altro.
- **Dove vive**: `src/kernel/districtsheet.ts`, `src/kernel/worldnet.ts`
- **Da non usare**: «foglio» da solo, «distretto» per il foglio (il distretto è lo strato che dice che cosa è ogni luogo di una città), «griglia» per la maglia

### Appoggio
- **Inglese**: `NET_SUPPORTS`, `NetSupport`, `NetFront`, `FieldPart`, `FieldStrand`, `BorderCrossing`, `waterPart`, `waterCrossings`, `WATER_NET`
- **Definizione**: su che cosa corre una rete: i **confini** (`border`, il grafo del kernel) o il **campo** (`field`, un corso tracciato casella per casella dal terreno: i fiumi dell'idrografia, e fuori città le **vie del campo** delle strade maestre e delle ferrovie fuori griglia). Un luogo legge una sede allo stesso modo qualunque sia: i **fronti** sui suoi lati, uguali per i due luoghi di un lato, e le caselle dentro. L'idrografia si legge già così, e una sede sul confine passa un fronte d'acqua su un ponte.
- **Dove vive**: `src/kernel/worldnet.ts`, `src/kernel/netseat.ts`
- **Da non usare**: «appoggio» per ciò su cui sta una cosa posata (`support` di `placing.ts`), «supporto», «fronte» da solo per il fronte di una sede (è anche il lato di un lotto)
- **Fermo**: `net.support` (`border`, `field`).

### Via del campo
- **Inglese**: `fieldway.ts`, `WayCurve`, `WayPiece`, `traceWay`, `cutWay`, `wayRaster`, `wayId`, `wayTrack`, `adoptWays`, `waysNear`, `offGrid`, `onBorders`, `OFF_GRID_ROUTES`, `WAY_NODE`, `WAY_REACH`
- **Definizione**: fuori città, il tratto con cui una tratta di una strada maestra o di una ferrovia lascia i confini: una **linea** di rettilinei in otto direzioni e archi ampi (mai un gomito: un binario mai sotto il raggio 6), che il kernel cerca sul suolo fra l'angolo dove la tratta lascia i confini e quello dove li ritrova. Tagliata sui lati dei luoghi dà i **pezzi di via**: ogni luogo firma nel suo piano quelli che gli passano vicino e li **incide** nelle sue caselle, così due luoghi vicini sono d'accordo senza parlarsi. La ha un tipo **fuori griglia** (`support: field` col tracciato `wards` o `line`); in città e accanto ai nodi delle contrade la tratta resta sui confini, e due vie non si incontrano mai fuori da un nodo (T744, ADR-0413).
- **Dove vive**: `src/kernel/fieldway.ts`, `src/kernel/worldnet.ts`, `src/kernel/netseat.ts`, `src/kernel/netsign.ts`, `src/kernel/track.ts`
- **Da non usare**: «tracciato» per la linea (il tracciato è quali confini prende una rete), «corso» (è dell'idrografia), «diagonale» per la via, «strada di campagna» (una via è di qualunque rete fuori griglia), «pezzo» da solo (c'è anche il pezzo del percorso del binario), «via» da sola (è anche la via di città, `net.street`)
- **Fermo**: `fields` nel segno `nets` di un piano, `support: "field"` con `route` `wards` o `line` nei manifest, i pezzi `w` in `ChunkView.track`, `offGrid` nella risposta del Cartografo.

### Prova di un tipo di rete
- **Inglese**: `proveNet`, `proofSource`, `NetProof`, `NetMeasure`, `NET_PROOF_SEEDS`, `NET_PROOF_RELIEFS`, `netMeasureText`, `seatsIn`, `unwalked`
- **Definizione**: se un tipo di rete può entrare nel suo universo (regola 2): la forma entro i tetti, il programma del tracciato come testo, e poi il tipo sul suolo, su otto semi e due rilievi del kernel fatti dal solo seme (colline con le loro acque, terrazze coi loro dirupi), ogni sede camminata. Ciò che non posa niente, un programma che non finisce, un gradino che non si cammina tornano a chi l'ha scritto col motivo e le misure.
- **Dove vive**: `src/kernel/netproof.ts`
- **Da non usare**: «collaudo» per la prova di un tipo (il collaudo è il cammino dentro una forma), «validazione»

### Premesse delle reti
- **Inglese**: `netPremises`, `NetPremises`, `netPremisesOf`, `netPremisesErrors`, `DEFAULT_NET_PREMISES`, `SeedNet`, `NET_PREMISES_MODULE`
- **Definizione**: ciò che l'autore fissa per le reti di un'ambientazione, nel modulo dati del seme `world.nets`: i livelli, i tracciati e le fasce che le sue reti possono avere, quanti tipi al più, e i **tipi del seme** dell'ambientazione (ciò che scrivono i modelli locali e ciò che resta dove i tipi del Concilio non reggono). Un tipo fuori dalle premesse torna a chi l'ha scritto col motivo; un mondo senza premesse sue ha quelle del kernel e nessun tipo del seme (T732, ADR-0398).
- **Dove vive**: `src/kernel/netgenesis.ts`, `universe/modules/world.nets/manifest.json`
- **Da non usare**: «regole delle reti» (le regole sono del mondo), «limiti» (i tetti sono del kernel, `NET_LIMITS`)
- **Fermo**: il modulo `world.nets`, il campo `netPremises` e i suoi campi (`types`, `levels`, `routes`, `strips`, `seed`)

### Genesi delle reti
- **Inglese**: `genesis.nets`, `library.net`, `net.design`, `writeNets`, `judgeNet`, `assembleNet`, `addNetKind`, `regenerateNets`, `netRegenSteps`
- **Definizione**: il Cartografo scrive i tipi di rete di un mondo entro le sue premesse: alla Genesi i primi, a mondo acceso uno che una terra abitata vicina chiede (il genere `nets` della libreria) o che il master chiede al Referente, e con `--rigenera reti` quelli di un universo di prima. Il kernel assembla il modulo, lo giudica e lo prova sul suolo; un tipo scritto non cambia, uno nuovo si aggiunge e vale per i luoghi nuovi (T732, ADR-0398).
- **Dove vive**: `src/kernel/agents/nets.ts`, `Kernel.genesisNets`, `Kernel.addNetKind`
- **Da non usare**: «rete generata» (ogni rete è posata dal kernel dai suoi tipi)

### Terra già vista
- **Inglese**: `netsBefore`, `netsLand`, `landOf`, `landSurvey`
- **Definizione**: i luoghi che un universo aveva pianificato prima di avere tipi di rete, e il **rilievo** del loro suolo: per ogni casella, se una sede vi si può posare. È libero il suolo aperto che si cammina e ciò che vi cresce, e un'acqua che si nuota dove il suolo non sta sotto il pelo; è tenuto, come un muro, tutto il resto: muri, pavimenti, roccia, lotti, scatole delle strutture, moli e guadi, un dirupo, e ciò che un viandante ha cambiato o posato. Rilevato una volta, scritto, mai ricalcolato (T733, ADR-0403).
- **Dove vive**: `src/kernel/netsite.ts`, `Kernel.prepareNets`
- **Da non usare**: «terra esplorata» (è ciò che un viandante ha percorso), «luoghi vecchi», «suolo occupato» per il tenuto
- **Fermo**: `world/nets.json → before` (le chiavi `cx,cy`), `land` (chiave → una cifra esadecimale ogni quattro caselle, riga per riga)

### Stanza di un confine
- **Inglese**: `NetSource.room`, `NetSource.corner`, `borderRoom`, `cornerRooms`, `sideRoom`, `cornerRoom`
- **Definizione**: quanto posto la terra già vista lascia a una sede: di un confine, le caselle libere di traverso sul suo lato più stretto, il minimo lungo le sue caselle (fino a 6); di un angolo, il quadrato libero di ognuno dei quattro luoghi attorno (fino a 8). Una sede vi sta se la sua metà entra nella stanza e il quadrato dei suoi nodi negli angoli (T733, ADR-0403).
- **Dove vive**: `src/kernel/netsite.ts`, `src/kernel/worldnet.ts`
- **Da non usare**: «larghezza libera» nel codice (è la misura dello studio, sui due lati insieme), «spazio» (è il vuoto fra le stelle), «stanza» da sola dove c'è la stanza di un edificio (`room` di `complexplan.ts`)

### Scala della terra vista
- **Inglese**: `narrowOf`, `DETOUR_PLACES`, `narrowed`, `detour`
- **Definizione**: ciò che il grafo prova in ordine per una tratta che tocca la terra già vista: **posare** (la sezione intera), **stringere** (la sezione stretta del tipo: quella che dice, o le sue fasce dimezzate senza cigli né sosta; per tutta la tratta), **girare** (un tracciato fino a tre luoghi oltre il rettangolo dei suoi due nodi), altrimenti il **capolinea** (la tratta non c'è, e la linea finisce al nodo prima). Mai una demolizione. La quarta via (sopra o sotto) è una voce a sé (T733, ADR-0403).
- **Dove vive**: `src/kernel/worldnet.ts`
- **Da non usare**: «strettoia» nel codice (`narrowed`), «deviazione» (`detour`), «demolire» (non è una via della scala)

### Sede posata
- **Inglese**: `laid` (di `WORKS`), `workLaid`
- **Definizione**: una sede su un confine della terra già vista: sta sul suolo com'è, senza terra mossa e senza una quota sua; le sue caselle non si appuntano, così niente di costruito accanto si muove. Sopra un'acqua è un ponte basso al pelo che l'acqua aveva (T733, ADR-0403).
- **Dove vive**: `src/kernel/worldnet.ts`, `src/kernel/netseat.ts`
- **Da non usare**: «in piano» (è `level`: la sede alla quota del suolo del suo profilo), «posata» per ogni sede di un luogo
- **Fermo**: il valore `laid` (9) nei testi delle firme e delle revisioni

### Cantiere di una rete
- **Inglese**: `ChunkPlan.works`, `PlanWorks`, `SitePart`, `PlaceSite`, `sitePlace`, `startWorks`, `advanceWorks`
- **Definizione**: l'impresa del mondo che posa una tratta di una rete sulla terra già vista, a fasi di un giorno del mondo: le transenne, il fondo, la sede, l'arredo. È di una tratta intera (o di un confine della griglia); i piani di tutti i luoghi che tocca prendono la **revisione** insieme, in un commit. Il luogo non si ricompone: cambiano solo le caselle libere della fascia. In molti la fase aspetta chi sta sulla fascia (T733, ADR-0403).
- **Dove vive**: `src/kernel/netsite.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «impresa» (è delle persone, `Venture`), «opera» (è ciò che il profilo chiede al suolo, `WORKS`), `worksite` (è il pannello delle imprese), «lavori in corso»
- **Fermo**: `ChunkPlan.works` (`v`, `sides`, `corners`, `parts` con `id`, `start`, `stage`, `sides`, `corners`, e `at`), `world/nets.json → works` (`id`, `net`, `start`, `places`, `narrowed`, `detour`), le fasi `fence`, `bed`, `seat`, `furnish`

### Transenna
- **Inglese**: `fence` (di `PlaceSite`), `ChunkView.site`, `SITE_GAP`
- **Definizione**: la recinzione di un cantiere di una rete finché dura: sulle caselle della fascia che danno sul resto del luogo, coi **varchi** dove passava una via del luogo, davanti alle porte, nell'acqua e ogni sei caselle del mondo. Un muro a terra, disegnato dal terreno; se staccasse qualcosa dalla rete del luogo non si posa (T733, ADR-0403).
- **Dove vive**: `src/kernel/netsite.ts`, `src/render/terrainmesh.ts`
- **Da non usare**: «steccato» e «recinto» (sono terreni e timbri degli ambienti, `fence` di `StampCodes`), «barriera», «parapetto» (è di un impalcato)

### Galleria sotto il suolo
- **Inglese**: `gallery` (in `WORKS`), `workGallery`, `isBuried`, `BURIED_COVER`, `PlaceUnder` (`upper`, `lower`), `UNDER_KINDS`, `placeUnder`, `underOf`
- **Definizione**: una rete sotto il suolo (`under`, `deep`) abbastanza profonda per un corpo (sei livelli almeno: la volta di cinque e uno di terra), scavata sotto la sede del suo confine dove la sua fascia si cammina: le fogne sotto le vie, la metropolitana sotto le fogne. Sul luogo sono **scavi coperti** su due strati (sopra e sotto), ricavati dalla firma del piano; il terreno sopra resta intatto. Misura la sua profondità da ciò che ha sopra (la via, il letto di un'acqua, la galleria dello strato di sopra). Una rete più vicina al suolo resta `buried`: un tubo, che non si scava (T735, ADR-0404).
- **Dove vive**: `src/kernel/worldnet.ts`, `src/kernel/netunder.ts`, `src/kernel/seatworks.ts`, `src/render/terrainmesh.ts`
- **Da non usare**: «tunnel»; «galleria» da sola dove serve distinguere (la galleria di una rete a terra è l'opera `tunnel`, il suo scavo `bore`); «condotto» (è la fascia `conduit`, che non si cammina e non si scava); «dorsale» e «linea del mondo» (sono le reti per file di luoghi di ADR-0316, dei complessi già visti)
- **Fermo**: il valore `gallery` (10) nei testi delle firme; `nets.v` 2 nei piani che scavano (`UNDER_MARK`); `ChunkView.under` (`a`, `b`, `p`, `o`, `m`)

### Bocca di una stazione
- **Inglese**: `mouths`, `pits` (di `PlaceUnder`), `stair`, `link` (in `UNDER_KINDS`), `MOUTH_STEPS`, `PLATFORM_RISE`
- **Definizione**: la scala che dalla strada scende alla banchina di una stazione sotto il suolo (la sede di una linea accanto al nodo di una contrada, dove la sezione ha le banchine): le prime due caselle sono **pozzi** a cielo aperto, il terreno stesso posato più in basso sulla fila del marciapiede verso la carreggiata; poi scavi sotto il marciapiede, un gradino a casella. Dove una fogna corre sopra la linea un **passaggio** la unisce alla scala alla sua quota. In due dei quattro luoghi attorno al nodo, su una diagonale dal seme; davanti non si posa niente (T735, ADR-0404).
- **Dove vive**: `src/kernel/netunder.ts`, `src/kernel/seatworks.ts` (`pinnedLevels`), `src/render/terrainmesh.ts`
- **Da non usare**: «uscita» (è la porta di un luogo), «ingresso della metro», «botola»; «pozzo» per la scala a pioli di un tombino (un pozzo con la scala a pioli è quello di un ipogeo); la **bocca** di una scala di un complesso (`mouthAllowed`, ADR-0314) è la stessa parola per la stessa cosa dentro una forma

### Allaccio
- **Inglese**: `spur` (in `UNDER_KINDS`), `Spur`, `spurOf`, `withSpurs`, `laySpurs`, `borderPiece`, `BlockMark.under`
- **Definizione**: gli scavi che uniscono la cucitura della fogna di un complesso alla galleria sotto la via accanto al suo lotto: le caselle fra i due, alla quota del pavimento della cucitura. Il pezzo del complesso ha le cuciture sui lati accanto a cui corre una galleria, ognuna **alimentata** dalla linea (che è sempre raggiunta: ha i suoi tombini e le scale delle sue stazioni). Posato quando la forma è pronta, mai salvato; dove la galleria sta oltre un gradino dalla cucitura non c'è (T735, ADR-0404).
- **Dove vive**: `src/kernel/netunder.ts`, `src/kernel/undernet.ts`, `src/kernel/block.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «passante» (unisce due complessi sotto l'anello, ADR-0321: nei luoghi che scavano non serve più), «raccordo», «derivazione»
- **Fermo**: `block.under` nel piano (i lati, una maschera da 1 a 15)

### Tratta chiesta
- **Inglese**: `world.net_ask`, `NetAsk`, `askErrors`, `readAsks`, `netAsks`
- **Definizione**: una tratta di un tipo di rete del mondo fra due nodi che un modulo di Lua chiede mentre il mondo gira: il kernel la controlla (un tipo dei confini, due nodi entro 16 luoghi, mai due volte, al più quattro all'ora per modulo, dentro i contenuti nuovi dell'ora) e la tiene in `world/nets.json → asks`; tracciarla e posarla sulla terra vista è delle reti sulla terra vista (C11) (T732, ADR-0398).
- **Dove vive**: `src/kernel/netlua.ts`, `Kernel.netAsk`
- **Da non usare**: «tratta posata» (la tiene soltanto: non è ancora tracciata), «richiesta di strada»
- **Fermo**: `world/nets.json → asks` (`id` `ask-N`, `net`, `from`, `to`, `by`, `at`)

### Viaggio lungo una rete
- **Inglese**: `world.net_ride`, `netRide`, `rideTick`, `readPoints`, `routeOn`, `NET_LUA`
- **Definizione**: un corpo portato dal kernel lungo una via delle reti (i punti che `world.net_route` dà, ogni passo entro il gradino), come «portato da» lungo una spezzata invece che fermo su un ponte: a sei caselle al secondo, dove il corpo può stare; un viandante solo per una sua azione in molti; chi viaggia scende sempre (si allontana dalla via, o `world.release`) e il viaggio finisce dove un luogo si scarica. Il bus dice `net:arrived` (T732, ADR-0398).
- **Dove vive**: `src/kernel/netlua.ts`, `Kernel.netRide`
- **Da non usare**: «teletrasporto», «treno» (il mezzo su rotaia è un altro, C15)

### Firma delle reti
- **Inglese**: `PlanNets`, `SignedNets`, `NetsView`, `signOf`, `adopt`, `readPlanNets`, `borderText`, `nodeText`, `NETS_MARK`, `SIGN_LIMITS`, `SIGN_NEAR`
- **Definizione**: ciò che il piano di un luogo scrive delle reti (`nets`): i testi delle sedi dei suoi quattro lati e dei nodi dei suoi quattro angoli, e il ruolo che il distretto gli ha dato. **Ciò che è scritto vince sul calcolo**: un luogo si posa dalla sua firma, mai dal grafo (riaperto con altri tipi di rete o con nessuno è il luogo che è stato visto, e non costa una lettura del suolo), e chi compone accanto a un luogo scritto ne prende il lato e gli angoli che dividono, così una cucitura non si spezza. Un testo è uguale per chiunque lo scriva; uno che non regge si legge come niente (T730, ADR-0396).
- **Dove vive**: `src/kernel/netsign.ts`, `src/kernel/agents/cartography.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «segno» per la firma (il segno è che il piano la porta: `nets`), «firma» da sola (è anche del mondo, `worldSignature`, e di un pianeta), «impronta»
- **Fermo**: il campo `nets` del piano (`v`, `sides`, `corners`, `role`) e la forma dei suoi testi.

### Sede sulle caselle
- **Inglese**: `SeatGround`, `seatGround`, `SeatCodes`, `seatOf`, `seatCodes`
- **Definizione**: ciò che la sede delle reti è sulla griglia di un luogo, prima che giri il programma del suo ambiente: i terreni che il kernel scrive (quello che dice il tipo di rete per la fascia, o quello del mondo: la carreggiata col codice dei sentieri, il marciapiede col marciapiede della tavolozza, il ponte col terreno ponte), le caselle che tiene (ferme per il programma, nessun lotto le prende, niente vi si posa, nessuna rampa le muove), la quota di ognuna, il varco a metà di ogni lato che porta una sede.
- **Dove vive**: `src/kernel/netseat.ts`, `src/kernel/layout.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «fascia» per le caselle tenute (la fascia è una parte della sezione), «strada» per la sede (una sede è anche un binario o un canale), «riservate» (sono le caselle sotto il lotto di un blocco, `reserved`)

### Riva (sede)
- **Inglese**: `FIELD_ROUTES` (`bank`), `NET_ALONG`, `NetAlong`, `bankPart`, `bankAcross`, `riverRuns`, `BankPart`, `SeatCell`, `BankSign`, `bankText`, `readBankText`, `bankKey`, `bankRuns`, `banksOf`
- **Definizione**: una rete del campo che corre lungo i fiumi dell'idrografia (`route: 'bank'`): il **lungofiume** degli abitati (`along: 'settled'`) o l'**alzaia** di ogni fiume (`along: 'all'`). Sulle due rive le caselle fino alla metà della sua sezione, dall'acqua verso fuori; sul bordo solo accanto ai tratti dove un fiume attraversa il lato, e solo dove anche il luogo di fronte la posa. Sta sul suolo com'è, senza quota sua. Il piano la firma (`banks`) coi lati dove continua (T707, ADR-0397).
- **Dove vive**: `src/kernel/netseat.ts`, `src/kernel/netsign.ts`, `src/kernel/worldnet.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «riva» per la casella di terra accanto all'acqua che il kernel alza (è l'argine, `leveeOf`), «sponda», «banchina» (è la fascia di una stazione o di un canale, `platform`)
- **Fermo**: `net.route: "bank"`, `net.along` (`settled`, `all`), `nets.banks` nel piano e la forma dei suoi testi.

### Posti della riva
- **Inglese**: `BANK_SPOTS` (`mill`, `wash`, `jetty`), `BankSpotPlace`, `BankSpot`, `bankSpots`, `JETTY_WIDTH`, `MILL_CURRENT`, `BANK_SALT`
- **Definizione**: i posti di una rete lungo i fiumi, che il suo tipo nomina fra i suoi `spots`: il **mulino** dove il fiume cade o corre forte, il **lavatoio** sull'acqua ferma e lenta di un abitato, il **pontile** dove il fiume è largo quanto una barca chiede; uno per luogo al più, su una casella della riva accanto all'acqua, tirati dal seme. Sono anche posti delle sedi: le cose che vi stanno le mette il kernel come sugli altri posti, appoggiate verso l'acqua (T707, ADR-0397; T761, ADR-0399).
- **Dove vive**: `src/kernel/netseat.ts`, `src/kernel/worldnet.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «molo» per il pontile (il molo è dei porti), «approdo», «posto» da solo
- **Fermo**: `net.spots[].spot` (`mill`, `wash`, `jetty`).

### Presa di un canale
- **Inglese**: `isWaterNet`
- **Definizione**: il punto dove un canale prende il suo pelo: la prima acqua (un fiume, un lago, il mare) che il suo tracciato incontra dal primo nodo. Una rete d'acqua è piana e sta tutta a quel pelo; sull'acqua a quel livello vi entra in piano, sopra un'acqua più bassa ha il suo ponte; una tratta che non incontra acqua non c'è (`dry`) (T707, ADR-0397).
- **Dove vive**: `src/kernel/worldnet.ts`
- **Da non usare**: «sorgente» (è dove nasce un fiume), «chiusa» (è fra due tratti di canale a peli diversi, C19), «foce»

### Quota appuntata
- **Inglese**: `pins`, `readPins`
- **Definizione**: la quota di una casella di sede, quella del profilo della sua tratta: assoluta, uguale nei due luoghi di un confine, sul bordo come dentro. Il suolo del luogo sta lì qualunque sia il rilievo, e la terra accanto piega verso di lei come attorno a un lotto. Ai client sottili arriva col luogo.
- **Dove vive**: `src/kernel/relief.ts`, `src/kernel/netsign.ts`, `src/kernel/kernel.ts`, `src/session/protocol.ts`
- **Da non usare**: «terra mossa» per le quote di una sede (la terra mossa è delle rampe, `ramps`, ed è relativa), «punto fermo» (è del profilo nel grafo, `Pin`)
- **Fermo**: `ChunkView.pins` sul filo.

### Distretto
- **Inglese**: `districtAt`, `gridOf`, `readGrid`, `gridErrors`, `destinedEnvironment`
- **Definizione**: lo strato 4 della catena delle scale, fra le reti del mondo e i luoghi: dice quanto è fitta la griglia delle vie di una città (un dato dell'ambiente a cui i suoi luoghi sono destinati, o del quartiere della regione), che cosa è ogni suo luogo e dove stanno i blocchi di più luoghi. È della carta del mondo (l'atlante, le contrade, la libreria) e del seme, mai di ciò che è caricato.
- **Dove vive**: `src/kernel/district.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «quartiere» (sono i pesi dei complessi di una regione, `quarter`), «contrada» (è la cella dell'atlante, `ward`), «zona»
- **Fermo**: il campo `grid` di un ambiente e di un quartiere (`every`, `sparse`, `none`).

### Ruolo di un luogo
- **Inglese**: `PlaceRole`, `PLACE_ROLES`, `drawnRole`, `placeRole`, `SQUARE_WAYS`
- **Definizione**: che cosa è un luogo di una città con la griglia: un **isolato** di case (`block`, ciò che fa il suo ambiente; un complesso è un isolato che il kernel tesse intero), una **piazza** (`square`: dove si incontrano almeno due vie, lastricata, senza edifici) o un **parco** (`park`: la terra com'è). Un luogo che nessuna via tocca non è mai abitato. Lo tira il seme e lo scrive la firma delle reti.
- **Dove vive**: `src/kernel/district.ts`, `src/kernel/netsign.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «ruolo» da solo (è ciò che fa una struttura o una cosa, `role` su un asse chiuso), «tipo di luogo», «isolato» per un blocco di più luoghi
- **Fermo**: `nets.role` nel piano (`square`, `park`; assente, un isolato).

### Blocco del distretto
- **Inglese**: `blockCell`, `blockDrawn`, `districtBlock`, `composeBlock`, `blockCellOf`, `DISTRICT_SHARES`, `DISTRICT_SALTS`
- **Definizione**: un blocco di 2 × 2 luoghi deciso dal distretto: una cella fra le linee della griglia rada, tirata dal seme, mai a cavallo di un confine che porta una sede, sulla terra, di una regione sola. I suoi quattro piani si scrivono insieme dal suo primo luogo, chiunque dei quattro sia chiesto per primo: in un mondo con le reti un complesso non prende più il blocco perché ha pianificato per primo.
- **Dove vive**: `src/kernel/district.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «cella» da sola (è di un foglio, di un automa, di un corridoio), «isolato» (è il ruolo di un luogo), «superblocco»

### Impianto
- **Inglese**: `precinct`, `PrecinctSpec`, `PrecinctVoice`, `readPrecincts`, `precinctErrors`, `provePrecinct`, `PrecinctBound`, `bindPrecincts`, `composePrecinct`, `precinctPlans`, `PlanPrecinct`
- **Definizione**: un edificio grande o speciale di un mondo (il centro commerciale, l'ippodromo), né un blocco né una rete: una voce della libreria con la sua impronta in luoghi, il suo programma sul foglio dei suoi luoghi, le parti di ogni luogo (un complesso, un lotto coi ruoli, un piazzale, la terra com'è), la sua sede interna, le premesse e il servizio. Si posa come una promessa, nella regione dell'atlante che lo dice o sulla terra libera, e tutti i suoi luoghi si compongono insieme, ognuno col segno che lo posa di nuovo (T742, ADR-0402).
- **Dove vive**: `src/kernel/precinct.ts`, `src/kernel/kernel.ts`, `universe/modules/world.precincts/`
- **Da non usare**: «complesso» (è un pezzo di un impianto, non l'impianto), «distretto» (è lo strato), «blocco», «struttura» per l'impianto
- **Fermo**: `precincts` nel manifest, `world/precincts.json`, `precinct` nel piano.

### Premesse degli impianti e degli ipogei
- **Inglese**: `precinctPremises`, `delvePremises`, `GroundPremises`, `GroundKind`, `groundPremisesOf`, `GROUND_FAMILIES`
- **Definizione**: che cosa un'ambientazione regge delle due famiglie di opere più grandi di un edificio, scritto dall'autore nel seme: quanti suoi ne ha un mondo e i **generi**, ognuno con le parole con cui una regione o una promessa lo dice, che cos'è, la voce del seme a cui somiglia, ciò che corre sul suo anello (T795, ADR-0454). Il Cartografo scrive dentro di loro; un'ambientazione che non ne ha non ne chiede.
- **Dove vive**: `src/kernel/groundasks.ts`, `universe/modules/world.precincts/`, `universe/modules/world.delves/`
- **Da non usare**: «premesse di un impianto» per queste (sono l'anello e i lotti che una voce promette, `premises`), «catalogo»
- **Fermo**: `precinctPremises` e `delvePremises` nei manifest, le famiglie di moduli `precinct.<nome>` e `delve.<nome>`.

### Sede interna di un impianto
- **Inglese**: `PrecinctSeatSpec`, `seatArms`, `seatLines`, `seatField`, `ringPath`, `markField`, `sectionRings`, `FieldStrand` (col suo `tile`)
- **Definizione**: la sede che un impianto ha dentro di sé (la pista di un ippodromo): passa per il mezzo dei luoghi che il suo programma le dà e attraversa i confini fra loro, gira su un arco dove gira, piana alla quota dell'impianto, con la sezione di fasce della voce; si posa coi corsi del campo delle reti, sotto le sedi dei confini del luogo (T742).
- **Dove vive**: `src/kernel/precinct.ts`, `src/kernel/netseat.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «sede» da sola (è delle reti, sui confini), «percorso», «strada» per la pista
- **Fermo**: `precinct.strands` e `precinct.fronts` nel piano, le reti `precinct.<id>.<anello>` di un luogo.

### Servizio di un impianto
- **Inglese**: `PrecinctService`, `net_ride`, `netRide`, `rideTick`, `readRideOptions`, `rideTarget`
- **Definizione**: ciò che corre sulla sede interna di un impianto a ogni fase del giorno tranne la notte (i cavalli di un ippodromo): un modulo di base del seme (`world.precinct-service`, guidato solo da eventi senza `update`, ADR-0432) legge da `world.precincts` quali impianti in piedi hanno un servizio (anche quelli scritti dal Concilio, ADR-0454), scopre l'anello con `world.net_route`, mette i corridori con tinta e corsia e li affida a `world.net_ride(who, via, { speed, laps, lane })` (`rideTick` nel kernel); cose del luogo che nessuno monta, tolte allo scarico (T742, T781). Fra due corse e di notte i corridori stanno nei box delle scuderie (T831, ADR-0448).
- **Dove vive**: `universe/modules/world.precinct-service/`, `src/kernel/netlua.ts`, `src/kernel/precinct.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «linea» (è una tratta delle reti), «corsa» per il servizio intero (la corsa è una delle sue)

### Ipogeo
- **Inglese**: `delve`, `DelveSpec`, `DelveVoice`, `readDelves`, `delveErrors`, `composeDelve`, `DelveLayout`, `bindDelves`, `DelveBound`, `PlanDelve`, `readPlanDelve`, `delveOn`, `withDelve`, `DELVES_FILE`
- **Definizione**: una miniera o un dungeon di un mondo: un sottosuolo a blocchi senza complesso sopra, su più piani di scavi coperti del kernel uniti da scale e da pozzi, entrato da una bocca su un lotto o nel fianco di un colle. Ogni piano lo divide in unità un programma di piano della libreria sullo scheletro del kernel; le sue sale (la cripta, la cella, la sala delle vene) sono tipi di unità dell'universo coi loro posti, e ciò che vi accade è Lua. Una voce della libreria legata una volta sotto una regione che la dice o sotto la terra libera, composta lì e allora, ogni suo luogo posato dalla sua firma (T736, ADR-0406).
- **Dove vive**: `src/kernel/delve.ts`, `src/kernel/netunder.ts`, `src/kernel/kernel.ts`, `universe/modules/world.delves/`
- **Da non usare**: «sotterraneo» per l'ipogeo (i sotterranei sono le parti delle strutture sotto il suolo, ADR-0091), «labirinto», «livello» per un piano (un livello è un quarto di casella)
- **Fermo**: `delves` nel manifest, `world/delves.json`, `delve` nel piano.

### Scheletro di un piano
- **Inglese**: `skeletonOf`, la lettera `O` sul foglio di un piano di un ipogeo
- **Definizione**: i corridoi che il kernel disegna su un piano di un ipogeo dalla cella da cui si entra (il piede della bocca, il piede della scala da sopra) a ogni pianerottolo, pozzo e galleria, il più vicino per primo: ciò che è di tutti. Il programma del piano dice solo chi sta dove, e le sale vi si aprono di una porta sola (T736, ADR-0406).
- **Dove vive**: `src/kernel/delve.ts`
- **Da non usare**: «corridoio principale», «spina»

### Pozzo di un ipogeo
- **Inglese**: `shaft`, `climbs`, `Kernel.SHAFT`, `SHAFT_WORDS`
- **Definizione**: in una miniera, accanto a ogni scala fra due piani: il buco nel piano di sopra e il piede coi pioli in quello di sotto, otto livelli entro la scalata (regola 10); si scende e si sale come un tombino, dal piano di sopra accanto al buco e dal piede (T736, ADR-0406).
- **Dove vive**: `src/kernel/delve.ts`, `src/kernel/netunder.ts`, `src/kernel/kernel.ts`, `src/kernel/climb.ts`, `src/render/terrainmesh.ts`
- **Da non usare**: «tombino» (è sotto un coperchio nella strada), «pozzi» per i gradini a cielo aperto di una bocca (sono il terreno posato più in basso, `pits`), «botola»

### Bocca di un ipogeo
- **Inglese**: `chooseMouth`, `mouthAt`, `mouth` (`lot`, `hill`), `head`
- **Definizione**: la scala da una casella del suolo al primo piano di un ipogeo, lungo una fila di celle, fino a tredici gradini: dove il suolo non copre la volta di un gradino è a cielo aperto (il primo sempre, la soglia), altrove uno scavo coperto. Su un lotto dove il suolo è piano e basso, col modello della voce accanto; nel fianco di un colle dove il suolo sale di più, il portale subito dopo la soglia (T736, ADR-0406).
- **Dove vive**: `src/kernel/delve.ts`, `src/kernel/netunder.ts`, `src/render/terrainmesh.ts`
- **Da non usare**: «ingresso» (è la stanza d'ingresso di un edificio), «portale» per tutta la bocca (il portale è dove lo scavo coperto incontra la soglia)

### Bordo aperto di un complesso
- **Inglese**: `openMask`, `openRing`, `turnMask`, `OPEN_MARK`, `complexMarks`, `lotOpenBySeats`, `lotLevelBySeats`
- **Definizione**: i lati e gli angoli del lotto di un complesso che danno su una sede: lì i vani del suo anello non si disegnano, perché c'è il marciapiede della sede, e il lotto sta alla quota delle sedi su cui dà. Il segno del blocco li tiene (`open`, `level`) e l'id della forma li dice, girati come guarda.
- **Dove vive**: `src/kernel/complex.ts`, `src/kernel/block.ts`, `src/kernel/forms.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «anello» per il bordo aperto (l'anello è ciò che la massa fa strada, `RING`), «fronte» (è di un lotto qualunque)
- **Fermo**: `block.level` e `block.open` nel piano, `~w` nell'id della forma di un complesso.

### Fronte di un lotto
- **Inglese**: `lotFronts`, `lotFrontsOf`, `FRONT_REACH`
- **Definizione**: un lato di un lotto che dà su una sede (una casella di via entro tre caselle, dritto fuori dal lato): ciò che un edificio riceve come «la strada», dove staranno il portone, le vetrine, il passo carraio.
- **Dove vive**: `src/kernel/netseat.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «fronte» da solo (è anche il fronte di una sede su un lato, `NetFront`, e un fronte d'acqua), «facciata» (è dei voxel di un edificio)

### Posto di una sede
- **Inglese**: `SpotRule`, `SPOT_PLACES`, `standTiles`, `seatSpots`, `SeatSpot`, `PlanSpot`, `ChunkPlan.spots`, `DEFAULT_SPOTS`, `placeSpots`, `composeSpots`, `Manifest.spot`
- **Definizione**: un punto della sede dove il kernel posa una cosa della libreria: il bordo di un marciapiede di due caselle verso la carreggiata (mai quello verso il muro), l'angolo interno del marciapiede di un nodo, il ciglio, la sosta. Nasce dalla geometria a passo fisso sulla coordinata del mondo; vi sta, col seme, niente o ciò che il suo nome chiede (il cartello con il nome della via, un mezzo, una cosa fatta per quel posto, il prop dell'ambientazione); tre garanzie del kernel: mai in carreggiata né davanti a una porta, un corpo e mezzo libero, l'origine `#k` (T731, ADR-0399).
- **Dove vive**: `src/kernel/netspots.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «slot» (è di un pannello o di un indumento), «posizione», «props» per i posti (i props sono dei tasselli di un complesso)
- **Fermo**: `spots` nel piano e nel tipo di rete, `spot` nel manifest, i nomi dei posti (`road.lamp`, `road.sign`, `line.sign`, `road.parking`).

### Cosa di strada
- **Inglese**: `StreetRec`, `placeStreet`, `raiseStreet`, `streetStandIn`, `kerbRow`, `kerbPoint`, `KERB_DEPTH`, `streetThings`, `SpotComp`, `PROP_SPOTS`, `PropSpot`, `SPOT_ACTS`
- **Definizione**: ciò che l'elenco dell'universo mette lungo le sue strade, sul cordolo, lungo quante caselle è, e i quattro lavori che una cosa può fare lì (portare i nomi, dire dove si va, dire chi passa, segnare una bocca). Si ricava ogni volta che il luogo si posa, mai scritta nel piano; finché il mondo non ha il suo modello ne tiene il posto un generico del seme scelto dalla misura (T835, ADR-0456).
- **Dove vive**: `src/kernel/streetthings.ts`, `src/kernel/worldprops.ts`, `src/kernel/kernel.ts`, `tools/generici/strada.ts`
- **Da non usare**: «arredo urbano» (vale anche in un borgo), «prop» nei testi
- **Fermo**: l'origine `#t<casella>`, il campo `spot` di `world/props.json` e i suoi valori, il posto `road.prop`.

### Palo dei cartelli
- **Inglese**: `Landmark`, `signLines`, `signText`, `boardFor`, `cornerWork`, `waysidePosts`, `road.signpost`
- **Definizione**: il palo di un incrocio, di una strada che finisce, di un sentiero: dice i nomi delle vie e, di ciò che il mondo ha di notevole, la direzione e i passi; ha una tavola verso ogni strada che ci va. Lo scrive il kernel con ciò che il mondo sa, senza chiamate (T835, ADR-0456).
- **Dove vive**: `src/kernel/signposts.ts`, `src/kernel/netspots.ts`, `src/kernel/kernel.ts`, `universe/modules/object.signpost`
- **Da non usare**: «cartello» (è quello coi nomi delle vie, delle botteghe e delle linee, `object.sign`), «insegna» (è il nome che un cartello porta)

### Segnale di un incrocio
- **Inglese**: `signal`, `road.signal`, `form_show`, `showForm`, `status`
- **Definizione**: ciò che agli angoli di due strade carrabili dice chi passa e chi aspetta (il semaforo di una città), solo nei mondi che ne hanno uno nel loro elenco; cambia con l'ora del mondo, uguale per tutti, e chi guida lo legge nel componente `signal` (T835, ADR-0456).
- **Dove vive**: `universe/modules/sys.signals`, `universe/modules/object.signal`
- **Da non usare**: «semaforo» fuori dal mondo che lo chiama così
- **Fermo**: i campi di `signal` (`x`, `y`, `expires`) e i loro valori (`go`, `wait`, `stop`), le azioni `go-x`, `wait-x`, `go-y`, `wait-y`.

### Passo carraio
- **Inglese**: `complexFronts`, `applyFronts`, `STREET_DOORS`
- **Definizione**: davanti alla porta di un box di un complesso il marciapiede della sede prende il terreno della carreggiata (il cordolo abbassato) e nessun posto vi tiene una cosa; davanti alle altre porte di strada del pian terreno la sede resta solo sgombra. Ricavato dalla forma del complesso quando è pronta, mai salvato (T731, ADR-0399).
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: «rampa» (è della rete dei gradini), «accesso»

### Luoghi di prima delle reti
- **Inglese**: `netsBefore`, `prepareNets`, `NETS_FILE`, `borderHeld`
- **Definizione**: i luoghi che un universo aveva già pianificato quando ha ricevuto i suoi tipi di rete: restano com'erano, sui loro confini non si posa nessuna sede, e le linee del mondo girano o si fermano prima. L'elenco si scrive una volta, la prima volta che un kernel trova tipi di rete nell'universo, legato al mondo della sua bibbia.
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: «terra vista» per l'elenco (la terra vista è ciò che un viandante ha visto, e le reti vi entreranno coi cantieri), «luoghi vecchi»
- **Fermo**: `world/nets.json` (`world`, `before`).

### Fascia di prova
- **Inglese**: `TRIAL_STRIP`
- **Definizione**: la fascia delle vie fra le bozze di prova di un ambiente che dice quanto è fitta la sua griglia: quattro caselle ferme dai lati che avranno una via (i quattro per `every`, due per `sparse`), posate come il kernel posa una sede. I suoi edifici reggono la Media anche lì, e un ambiente scritto per l'isolato deve lasciarvi un edificio.
- **Dove vive**: `src/kernel/validator.ts`
- **Da non usare**: «fascia» da sola, «margine», «bordo» (è l'anello che il layout non scrive)

### Reti nelle pause
- **Inglese**: `pumpNets`, `netsWarm`, `NET_WAIT`, `NET_EVERY`, `NET_READS`, `NET_AHEAD`, `netGroundOf`
- **Definizione**: come il mondo legge il suolo delle reti senza fermarsi: chiede al grafo i luoghi davanti ai viandanti con un tetto di bozze lette per tick; la lettura che ne vuole di più si ferma e riprende alla pausa dopo con ciò che ha letto. Un luogo aspetta le sue reti come aspetta i fogli dell'idrografia; quello sotto i piedi di un viandante, e chi genera a mondo spento, leggono subito.
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: «precarica», «cache» per ciò che è letto (il suolo letto resta finché il mondo è quello)

### Terrazza
- **Inglese**: `onTerrace`
- **Definizione**: una superficie del rilievo vero in cui nessun lato fra caselle vicine supera il gradino (`STEP`) e il salto complessivo resta contenuto; nei mondi col rilievo vero timbri, regole edilizie e lotti di struttura si posano solo su una terrazza, mai a cavallo di un dirupo (T475, ADR-0256).
- **Dove vive**: `src/kernel/relief.ts`, `src/kernel/stamps.ts`, `src/kernel/mj.ts`
- **Da non usare**: «ripiano» (è quello di un mobile), «altopiano» (è il lotto del blocco in montagna)

### Livello
- **Inglese**: `level`, `levels`, `seaLevel`, `chunkLevels`
- **Definizione**: l'unità di altezza del suolo, un quarto di casella.
- **Dove vive**: `src/kernel/relief.ts`
- **Da non usare**: nessuno (`Form.levels` sono i pavimenti di una colonna: vedi «Gli omonimi»)

### Zona
- **Inglese**: `zoneOf`
- **Definizione**: un'area di 56 × 56 luoghi, con al più una struttura Enorme.
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: nessuno (`kernel.zone`, che dice se si è in `sim`, `corona` o `studio`, è un omonimo)

### Reame
- **Inglese**: `realm`, `realmOf`
- **Definizione**: 4 × 4 zone, con al più una struttura Gargantuesca.
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: nessuno (il sito diceva così per «universo» fino alla rinomina R15; l'ancora `#reami` e la chiave `quine:sito:reame` fino a T266, che legge ancora la chiave vecchia una volta)

### Regione
- **Inglese**: `Region`, `region`, `placeRegion`
- **Definizione**: una zona con un nome sull'atlante; la geografia che individui e Cartografo conoscono.
- **Dove vive**: `src/kernel/atlas.ts`, `world/atlas.json`
- **Da non usare**: nessuno

### Atlante
- **Inglese**: `atlas`, `Atlas`, `AtlasWater`, `watersAt`, `waterSummary`
- **Definizione**: le regioni geolocalizzate del mondo, i fiumi e i laghi nominati dai fogli idrografici (`waters`, ADR-0373) e le direzioni tra loro.
- **Dove vive**: `src/kernel/atlas.ts`, `src/ui/atlas.ts`
- **Da non usare**: nessuno

### Cerchio
- **Inglese**: `circleRadius`
- **Definizione**: il cerchio di simulazione, raggio 42, fermo in (0,0), in cui il viandante vive.
- **Dove vive**: `universe.json`, `src/kernel/kernel.ts`
- **Da non usare**: nessuno

### Tappeto
- **Inglese**: `carpet`, `carpetLine`, `holdCarpet`
- **Definizione**: lo scorrimento che compensa ogni passo del viandante e lo riporta al centro; ognuno ha il suo.
- **Dove vive**: `universe/modules/core.carpet/`, `src/kernel/kernel.ts`
- **Da non usare**: nessuno
- **Fermo**: il binding `carpet` delle rune, `core.carpet`.

### Corona
- **Inglese**: `corona`, `Corona`, `coronaRevealed`, `coronaShown`, `coronaNear`, `coronaNearby`
- **Definizione**: ciò che sta attorno al cerchio, invisibile finché il tappeto tiene: il codice dell'universo come studio.
- **Dove vive**: `src/kernel/corona.ts`, `src/render/corona3d.ts`
- **Da non usare**: `crown`, `anello`

### Studio
- **Inglese**: `studio`, `StudioItem`
- **Definizione**: la software house della corona; come zona (`kernel.zone`), gli interni dei suoi edifici.
- **Dove vive**: `src/kernel/corona.ts`, `src/ui/studio.ts`
- **Da non usare**: nessuno

### Campus
- **Inglese**: `CAMPUS`, `CampusStructure`, `CampusProp`, `placeCampus`
- **Definizione**: l'esterno dello studio: l'anello con viale, edifici, prati e arredi.
- **Dove vive**: `src/kernel/corona.ts`
- **Da non usare**: nessuno

### Edificio
- **Inglese**: `Building`, `building`, `buildingOf`
- **Definizione**: una casa dello studio, una per cartella dell'universo, con interni su più piani.
- **Dove vive**: `src/kernel/corona.ts`
- **Da non usare**: `edificio` (per ciò che sta in un luogo: è una «Struttura»)

### Piano
- **Inglese**: `Storey`, `storeys`
- **Definizione**: un livello di un edificio dello studio, con le sue stanze.
- **Dove vive**: `src/kernel/corona.ts`
- **Da non usare**: `Floor`, `floors` (`floor` è «Pavimento»: vedi «Gli omonimi»), «ground floor» nei commenti (si scrive «ground storey»)

### Pavimento
- **Inglese**: `floorAt`, `floorBelow`, `floors`, `surfaces`
- **Definizione**: la superficie su cui un corpo sta, in quella colonna e a quell'altezza; nelle strutture un tratto di pavimento su una colonna.
- **Dove vive**: `src/kernel/forms.ts`, `src/kernel/kernel.ts`
- **Da non usare**: nessuno
- **Fermo**: lo strato `floor` di `TerrainLayer`.

### Lettera del suolo
- **Inglese**: `soil`, `soilAt`
- **Definizione**: la lettera che un programma nomina con `suolo` e che il kernel scrive sullo strato `base`, prima che parta: dice dov'è il suolo del mondo, a ogni taglia.
- **Dove vive**: `src/mj/engine.ts`, `src/mj/model.ts`, `src/kernel/forms.ts`
- **Da non usare**: nessuno
- **Fermo**: l'attributo `suolo` nei programmi.

### Cantina della radice
- **Inglese**: `under`, `underOf`, `rootVptOf`, `withRoot`, `withoutRootDensity`
- **Definizione**: `under="N"` sulla radice di un programma, i voxel che scava sotto il suolo (la lettera del suolo sta allo strato N dove chi lo fa girare non dice un'altra `base`); `vpt="N"`, la densità per cui un programma fatto a mano è disegnato. Sono predefiniti: la voce che non dice `cellar` ne ricava le caselle (`under / vpt`, per eccesso), quella che non dice `vpt` lo prende; la voce che li dice vince, e lo Scultore non li scrive mai (T494, ADR-0246).
- **Dove vive**: `src/mj/model.ts`, `src/kernel/forms.ts`, `src/kernel/agents/sculptor.ts` (`withoutRootDensity`)
- **Da non usare**: `sotto` (è il nome di prima del campo `cellar` della voce), `profondità`
- **Fermo**: gli attributi `under` e `vpt` della radice dei programmi.

### Cantina sotto tutta la casa
- **Inglese**: `widenCellar`, `spreadCellars`, `cellarSeedRule`, `CELLAR_RULE`, `CELLAR_WALL`, `CELLAR_ROUND`
- **Definizione**: la regola del kernel per cui la cantina di un edificio sta sotto tutto il pavimento coperto del suo pian terreno, dentro i muri, una stanza sola che la scala raggiunge tutta (`widenCellar`, se la regola delle cantine regge ancora), e quella di un complesso sotto tutto il suo edificio (`spreadCellars`); arredata con più pezzi se è grande (`CELLAR_ROUND`) e, dove lo Scenografo non la nomina, con **la regola della cantina del kernel** (`cellarSeedRule`: botti, scaffali, rastrelliere, casse, attrezzi, dispensa; nel vuoto il magazzino) (T683, ADR-0368).
- **Dove vive**: `src/kernel/cellar.ts`, `src/kernel/complexunder.ts`, `src/kernel/complexinterior.ts`, `src/kernel/furnish.ts`
- **Da non usare**: «cantina grande» come campo o taglia (non è una scelta del Concilio), «scantinato»
- **Fermo**: niente su disco: la cantina allargata è una funzione della forma.

### Via della cantina
- **Inglese**: `houseCellar`, `CellarWay` (`foot`, `door`, `stair`), `cellarSeat`
- **Definizione**: ciò che il kernel apre, dopo il programma di un edificio e prima dei controlli, perché dalla porta si scenda nella cantina che il programma ha scavato: il piede della scala libero, un vano nel muro che divide, la scala posata dove si arriva; una casa la cui via regge resta com'è (T820, ADR-0442).
- **Dove vive**: `src/kernel/cellar.ts`; la usano `src/kernel/forms.ts`, `src/kernel/validator.ts`, `src/kernel/agents/sculptor.ts`
- **Da non usare**: «porta della cantina» (il vano è in un muro della casa), «riparazione»
- **Fermo**: niente su disco: è una funzione della forma.

### Struttura procedurale
- **Inglese**: `procedural`, `growsByRules`, `shareableProgram`, `structureModel`, `STRUCTURE_SEEDS`, `ModelInfo.seeds`, `STRUCTURE_SIDE`, `densityFor`, `entryBox`
- **Definizione**: una struttura grande (classe `structure`, da Grande in su) il cui programma cresce a regole, senza una scatola sua: un seme è un altro edificio dello stesso genere, e lo stesso programma serve più taglie, una voce della libreria per taglia.
- **Dove vive**: `src/kernel/agents/sculptor.ts`, `src/kernel/modeldirector.ts`, `src/kernel/forms.ts`
- **Da non usare**: «struttura parametrica»
- **Fermo**: il campo `seeds` in `models/index.json`; il suffisso della taglia negli id `struttura-<concetto>-<taglia>`.

### Struttura riusata
- **Inglese**: `reusableStructures`, `ReusableStructure`, `reusableOf`, `SHORT_NAME_WORDS`, `reusableEntry`, `wearAgain`, `reuseSeed`, `newSeedFor`
- **Definizione**: una struttura che il mondo ha già (scolpita per lui, o venuta con le carte; quelle del seme solo in un mondo della sua epoca), che un luogo nuovo veste di nuovo (la sceglie il compositore fra quelle della libreria; fino a T668 la chiedeva il Cartografo col suo concetto): il kernel la veste con un seme suo, dal luogo (un altro edificio dello stesso genere), senza chiamare lo Scultore né l'Artista; una con la cantina e una carta portata tengono il seme del loro lotto (T495, ADR-0247).
- **Dove vive**: `src/kernel/reuse.ts`, `src/kernel/kernel.ts` (`wearAgain`, `structureModelFor`, `claimSizes`), `src/kernel/agents/cartography.ts`
- **Da non usare**: «struttura copiata», «clone della struttura» (il clone è un universo, ADR-0068), «riuso dei modelli» (è `model.reuse`, la decisione di Jev prima dello Scultore)
- **Fermo**: il campo `seed` delle strutture dei piani in `maps/`.

### Strutture nuove all'ora
- **Inglese**: `newStructuresPerHour`, `NEW_STRUCTURES_PER_HOUR`, `StructureHour`, `structureHour`, `newStructureAllowed`, `overHour`, `noteProgram`
- **Definizione**: il tetto dei programmi nuovi delle strutture dei luoghi in un'ora del mondo, per tutto il mondo (2 se la lobby non dice altro, 0-60): oltre, lo Scultore non comincia un programma nuovo di struttura (una struttura di un ruolo chiesta dall'arricchimento, una tipologia, una massa o un vano di un quartiere); il riuso con un seme nuovo non conta mai. Da ADR-0352 nessun luogo chiede un concetto nuovo: i luoghi vestono le strutture della libreria. Una regolazione della lobby, ferma a partita in corso (T495, ADR-0247).
- **Dove vive**: `src/kernel/reuse.ts`, `src/kernel/kernel.ts`, `src/kernel/modeldirector.ts`, `src/kernel/universe.ts` (`BUDGET_SCALE`), `src/ui/lobby.ts`
- **Da non usare**: «strutture all'ora» senza «nuove» (le strutture riusate non hanno tetto), «quota delle strutture» (la quota è dei luoghi al minuto)
- **Fermo**: il campo `ai.newStructuresPerHour` di `universe.json`.

### Consumo della sessione
- **Inglese**: `SpendView`, `spendView`, `setSpendSeen`, `spendLines`, `hourlyPace`, `PACE_SECONDS`, `shownSpend`, `readSpend`, `played`
- **Definizione**: ciò che i modelli sono costati da quando la sessione è cominciata, come un viandante lo vede, e il suo ritmo orario (i dollari sui secondi giocati, dopo i primi due minuti): da soli e al master il consumo del mondo, agli altri viandanti ciò che hanno chiesto e, dove ognuno paga, le spese comuni; sempre detto, nel pannello `P` e nel pannello del Concilio, mai dentro il mondo (T496, ADR-0248).
- **Dove vive**: `src/kernel/ai/usage.ts`, `src/kernel/kernel.ts`, `src/ui/spend.ts`, `src/ui/profile.ts`, `src/session/server.ts`
- **Da non usare**: «stima» per il consumo misurato (la stima è quella della lobby, `hourlyEstimate`), «spesa oraria» per il ritmo (è una proiezione della sessione, non un tetto)
- **Fermo**: il campo `spend` dello stato del viandante (`MyState`) sul filo.

### Cache implicita
- **Inglese**: `IMPLICIT_CACHE`, `implicitCacheShare`, `IMPLICIT_CACHE_SHARE`, `CACHE_MEASURED`
- **Definizione**: la parte del prefisso stabile di una richiesta che Google serve da sé al prezzo della cache, senza che nessuno la scriva; la stima della lobby la conta per modello, misurata sul registro di un mondo che ha giocato (Flash-Lite 0,8, 3.8 Flash 0,25, Argon 0,05, Neon 0,05, 3.5 Flash 0; un modello non misurato 0,6; T496, ADR-0248). Non è la cache esplicita, che il varco scrive e paga (ADR-0186).
- **Dove vive**: `src/kernel/coefficients.ts`, `lab/scripts/cache-registro.ts`
- **Da non usare**: «cache» da sola quando si parla della stima (si dice quale: implicita o esplicita)
- **Fermo**: nessuno.

### Densità delle strutture
- **Inglese**: `STRUCTURE_VPT`, `structureVoxels`, `vptOf`
- **Definizione**: i voxel per casella a cui si mostra una struttura che cresce a regole: 16 dal T405 (ADR-0209), con i voxel che aveva a 20 (100, 150, 500 di lato), un quarto più grande accanto al viandante; una voce che non dice la sua densità (`vpt`) è a 16, una che la dice resta alla sua. È la densità per voce (`vpt`, ADR-0049) quando la voce non la scrive.
- **Dove vive**: `src/mj/classes.ts`, `src/kernel/forms.ts`, `src/kernel/migrations.ts`
- **Da non usare**: «scala delle strutture» (la scala è quella di D&D, le taglie), «zoom»
- **Fermo**: il campo `vpt` in `models/index.json` (la migrazione 0.8 → 0.9 lo scrive, 20, nelle voci di prima).

### Timbro
- **Inglese**: `stamp`, `StampShape`, `StampDef`, `SEED_STAMPS`, `STAMP_SIZES`, `StampCut`, `stampsErrors`, `stampShapeErrors`
- **Definizione**: una struttura che il kernel disegna nel programma di un ambiente (castello, fortezza, torre, tempio, capanne…), con i codici del mondo per ogni ruolo; dal T407 (ADR-0211) ogni suo edificio tiene la struttura della taglia che `STAMP_SIZES` dice, nei due versi, i timbri di un luogo non si coprono e i loro ingressi danno su caselle raggiungibili; un piano di prima (senza `vpt`) ha i timbri di prima. Dal T779 (ADR-0441) le dieci forme non procedurali vivono come dati nel modulo di base `world.stamps` (`Manifest.stamps`) nelle loro tre generazioni (`metric`, `at16`, `at20`, con le generazioni di prima lette dal seme impacchettato, K4) e il Cartografo può scrivere forme nuove (`new_stamps`, validate da `stampShapeErrors`); `dungeon` e `lair` sono timbri a programma, `harbour` resta una procedura del kernel.
- **Dove vive**: `universe/modules/world.stamps/manifest.json`, `src/kernel/stamps.ts`, `src/kernel/mj.ts`, `src/kernel/layout.ts`
- **Da non usare**: «stampo», «prefabbricato»
- **Fermo**: i nomi delle forme (`castle`, `fortress`…) nei programmi degli ambienti; il campo `vpt` dei piani dei luoghi (`maps/`, scritto dal kernel, 16); le lettere-ruolo (`W F D ~ B G R K X P E .`) e il campo `stamps` in `world.stamps`.

### Timbro a programma
- **Inglese**: `StampProgram`, `drawProgram`, `drawStamp`, `StampDrawing`, `stampProgramOf`, `stampProgramErrors`, `STAMP_PROGRAM_LETTERS`, `STAMP_PROGRAM_LIMITS`, `ChunkPlan.stampPrograms`
- **Definizione**: un timbro che non è una griglia: un programma MarkovJunior di `world.stamps` che disegna sulla terra che il luogo ha, girando attorno al fiume e alla via; il kernel prepara la terra (`stampLand`), prova il disegno (un ingresso, tutto raggiunto) e gli dà i codici dell'ambiente. Nel seme il sotterraneo (`dungeon`) e la tana (`lair`); i piani senza il segno `stampPrograms` hanno le due procedure di prima (T780, ADR-0446).
- **Dove vive**: `universe/modules/world.stamps/manifest.json`, `src/kernel/stampprogram.ts`, `src/kernel/stamps.ts`, `src/kernel/layout.ts`
- **Da non usare**: «timbro procedurale» (è il porto), «ipogeo» per il sotterraneo di un luogo
- **Fermo**: `program`, `dug`, `least` in `world.stamps`, `stampPrograms` nei piani, le lettere dei ruoli (quelle delle griglie, l'acqua `L`) e quelle del kernel (`H`, `L`).

### Sale scavate
- **Inglese**: `dug`, `isDugStamp`, `halls`, `dugOut`, `ChunkPlan.carved`
- **Definizione**: ciò che si cammina di un disegno scavato nella roccia, fuori dagli ingressi: non è mai il lotto di una struttura, ed è dove stanno le cose che il piano mette dentro (T743, ADR-0440; T780, ADR-0446).
- **Dove vive**: `src/kernel/stampprogram.ts`, `src/kernel/layout.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «stanza» (è di un edificio), «sala» da sola dove c'è un ipogeo (le sue sono unità, `hall`)
- **Fermo**: `carved` nei piani, `dug` in `world.stamps`.

### Edificio né casetta né Grande
- **Inglese**: `oddLot`, `oddBuildings`, `SMALL_LOT`, `LARGE_LOT`
- **Definizione**: un edificio di un ambiente di 5 o più caselle sul lato lungo, muri compresi, che non regge una Grande a 16 voxel per casella (sotto 7 × 7): né il lotto di una casetta né quello di una struttura. Una struttura chiesta più piccola vi resta Media, una casa in miniatura accanto alle case comuni Grandi; il validatore rifiuta il programma nuovo che ne disegna (T651, ADR-0334).
- **Dove vive**: `src/kernel/stamps.ts`, `src/kernel/validator.ts`, `src/kernel/regenerate.ts`, `lab/scripts/edifici-piccoli.ts`
- **Da non usare**: «lotto strano», «lotto spaiato»

### Parti abitabili
- **Inglese**: `PARTS`, `partVoxels`, `habitableParts`, `partErrors`, `HabitableMeasure`
- **Definizione**: le parti di una struttura in cui si vive (porta, piano, stanza, tettoia), con le loro misure minime in caselle, le stesse a ogni taglia: una struttura piccola ne ha meno, non più piccole (ADR-0179); dal T405 i voxel di prima letti a 16 voxel per casella, una porta e un piano di 1,25 viandanti (ADR-0209).
- **Dove vive**: `src/mj/classes.ts`, `src/mj/check.ts`, `src/kernel/forms.ts`, `src/kernel/agents/sculptor.ts`
- **Da non usare**: «stanze minime», «misure abitabili»
- **Fermo**: nessuno (le misure stanno nel codice, non su disco).

### Abitazione
- **Inglese**: `dwelling`, `DWELLING`, `isDwelling`, `dwellingOf`, `dwellingErrors`, `storeyFloors`, `StoreyFloor`
- **Definizione**: una struttura che cresce a regole in cui si abita (una casa, una fattoria, una baita, una locanda), detta dalla richiesta (le case comuni del mondo) o dalle parole del suo concetto, e nessuna di un forte, una torre, un tempio; dà alla casa il pavimento della sua taglia: almeno 10 caselle² di pavimento coperto dove sta il centro di un corpo al piano terra e a un altro piano, il piano terra in almeno due stanze (la sala e una stanza di 1,5 caselle² o più), misurato come il banco dello Scenografo (T413, ADR-0213).
- **Dove vive**: `src/mj/classes.ts`, `src/mj/check.ts`, `src/kernel/interior.ts`, `src/kernel/agents/sculptor.ts`
- **Da non usare**: «casa» per il concetto del controllo (una casa è una delle abitazioni), «residenza»
- **Fermo**: nessuno (nulla su disco: la misura e la soglia stanno nel codice).

### Pavimento abitabile
- **Inglese**: `HABITABLE`, `HabitableFloor`, `habitableFloor`, `habitableErrors`, `isHabitable`, `ModelInfo.floor`, `readFloor`, `measureStructureFloor`, `ensureStructureFloors`, `habitableStructure`
- **Definizione**: la soglia minima di ogni edificio in cui si entra (abitazione o no: cappelle, capanni, torri, magazzini): al piano terra, raggiunte a piedi dalla porta, almeno 9 caselle² di pavimento coperto dove un corpo cammina (i centri allargati del mezzo corpo), larghe almeno 3 caselle dentro i muri (il lato corto del riquadro sulle righe e colonne più larghe di una porta, con un voxel di tolleranza per lato; una casella è circa un metro, un monolocale di ~9 m²). Ciò che sta sotto non si entra: è paesaggio costruito. Imposta sia dallo Scultore (T717, ADR-0374; T718, ADR-0377) sia dal validatore all'ingresso della libreria (`Validator.validateFile`, `Kernel.addModel`, editor), dalle carte (`handmadeProgramErrors`, `admitCard`), dal compositore (`structuresHeld`) e dal riuso (`model.reuse`, `ModelDirector.free`) col motivo `pavimento:`; il kernel ne scrive la misura al seme 1 in `ModelInfo.floor` (puro, mai fidato dal Concilio; T719, ADR-0378).
- **Dove vive**: `src/mj/classes.ts`, `src/mj/check.ts`, `src/kernel/forms.ts`, `src/kernel/validator.ts`, `src/kernel/kernel.ts`, `src/kernel/modeldirector.ts`, `src/kernel/handmade.ts`, `server/bring.ts`, `src/kernel/agents/sculptor.ts`, `lab/scripts/edifici-piccoli.ts`
- **Da non usare**: «superficie minima», «area minima» (si dice «pavimento abitabile»; «pavimento dove si entra» è `enteredFloor` di ADR-0369)
- **Fermo**: il campo `floor` (`{ floor, side }`) sulle voci `structure` di `models/index.json`, scritto solo dal kernel.

### Media dal metro
- **Inglese**: `fromMetre`, `MEDIUM_TILES`, `MEDIUM_OVERHANG`, `MEDIUM_LOT`, `narrowLot`, `lotClass`, `lotSize`, `lotHolds`, `MEDIUM_HOUSE`, `mediumErrors`, `metric`
- **Definizione**: la struttura di taglia Media come il monolocale di 4 × 4 × 4 caselle a 16 voxel per casella (64 voxel), un piano e il suo tetto, alla grana delle Grandi, non più la metà della Grande per la scala di D&D (2,5 caselle a 20, dove 9 caselle² di pavimento non entrano): capanno, casetta, bottega, la casa comune dei lotti sotto 7. Sta sui lotti da 3 × 3 a 6 × 6 dei piani dal metro (il segno `metric` del piano), sporgendo al più mezza casella su quelli di 3; gli ambienti nuovi non disegnano edifici più stretti di 4 × 4; lo Scultore la misura come un edificio in cui si entra (un piano solo col tetto, porta e piano, pavimento abitabile). Una voce Media di prima dice `vpt` 20 e tiene i suoi 2,5 (T700, T718, ADR-0377, contratto 0.14).
- **Dove vive**: `src/mj/classes.ts`, `src/kernel/stamps.ts`, `src/kernel/kernel.ts`, `src/kernel/agents/sculptor.ts`, `src/kernel/migrations.ts`
- **Da non usare**: «casetta» per la classe `building` (il paesaggio costruito che non si entra: pozzo, fontana, edicola, chiosco, forno, pompa), «Media di D&D» per un edificio
- **Fermo**: il segno `metric` dei piani in `maps/`, l'id della casa comune Media (`casa-comune-medium-` e l'hash della descrizione), il `vpt` 20 delle voci di prima in `models/index.json`.

### Accento raro
- **Inglese**: `accents`, `accentAllowed`, `ACCENT_SHARE`, `inStyle`, `critiqueOf`, `OFF_STYLE_SCORE`, `styleLine`
- **Definizione**: un colore saturo che la guida di stile vuole su poche cose (un tetto su più, una bandiera, una lanterna), mai su ogni tetto o muro; la guida della Genesi lo dice nella riga «Accenti rari», accanto a «Edifici» (di che cosa sono fatti gli edifici dell'età e della terra). Un edificio può portarne uno su una parte solo se il suo concetto è fra uno su quattro (`accentAllowed`), e la richiesta glielo dice; l'Artista giudica lo stile prima della qualità, e un modello fuori stile (`inStyle` falso) ha al più 5 e torna allo Scultore (T688, ADR-0367).
- **Dove vive**: `src/kernel/agents/sculptor.ts`, `src/kernel/agents/genesis.ts`, `universe/prompts/agents/artist.md`
- **Da non usare**: «colore speciale», «tinta d'accento» per il concetto
- **Fermo**: le righe «Accenti rari» ed «Edifici» di `world/style.md` (testo, nella lingua del mondo); il campo `inStyle` della risposta dell'Artista.

### Fortificazione
- **Inglese**: `fortified`, `isFortified`, `fortifiedOf`, `FORT_PARTS`
- **Definizione**: una struttura il cui concetto è una fortificazione militare (forte, castello, rocca, mastio, bastione, cittadella, mura, torre di guardia), detta dalla richiesta o dalle parole del suo nome; solo lei ha merli e feritoie (`part-battlements`, `part-slits`), che la richiesta le elenca; ogni altra struttura finisce le cime piatte in cornicioni, parapetti pieni, ringhiere, lucernari o cupole. Il forte dell'autore è il metro della ricchezza, non della forma (T434).
- **Dove vive**: `src/mj/classes.ts`, `src/kernel/agents/sculptor.ts`, `src/kernel/regenerate.ts`, `universe/prompts/agents/sculptor.md`
- **Da non usare**: «struttura militare», «edificio difensivo»
- **Fermo**: nessuno (nulla su disco: le parole stanno nel codice).

### Guardia degli interni
- **Inglese**: `InteriorGuard`, `interiorPlan`, `stageGrid`, `STAGE`, `furnishFromStage`, `interiorKey`, `Refusal`, `keepDoors`, `DOOR_SPAN`
- **Definizione**: ciò che il kernel fa di un interno scritto a parte dall'edificio (lo Scenografo): il palco, le classi dello strato dei piedi (`W` l'edificio, `F` il pavimento libero coperto, `C` la cantina, `P` il protetto, con ogni porta e la casella davanti da entrambi i lati, T681, ADR-0359, `A` il posto degli animali), e la guardia che tiene un mobile solo se non tocca l'edificio né gli animali, lascia la cantina che regge (T419, ADR-0215), lascia la stanza dello Scultore e non chiude il cammino dalla porta (ADR-0212).
- **Dove vive**: `src/kernel/interior.ts`, `src/kernel/forms.ts`
- **Da non usare**: «Guardia» da sola fuori dal banco (`lab/banco/scenografo/`, la guardia del banco di T259), «palcoscenico»
- **Fermo**: nessuno (nulla su disco: un interno è una funzione dell'edificio e della sua chiave).

### Stanza chiusa
- **Inglese**: `roomsReached`, `GroundRoom`, `closedRoomErrors`, `CLOSED_ROOM`, `insideWalk`, `shutsInside`, `withSolid`
- **Definizione**: una stanza del piano terra di una struttura (almeno `CLOSED_ROOM`, 1 casella² dove sta il centro di un corpo) in cui il cammino dalla porta non entra: i controlli dello Scultore la rifiutano col motivo; e una cosa solida del piano posata dentro una struttura non ne chiude nessuna, misurato con la collisione del mondo su un ottavo di casella (T513, ADR-0260).
- **Dove vive**: `src/kernel/interior.ts`, `src/mj/check.ts`, `src/kernel/agents/sculptor.ts`, `src/kernel/kernel.ts`, `lab/scripts/interni-percorsi.ts`
- **Da non usare**: «stanza murata», «stanza irraggiungibile» per il controllo
- **Fermo**: nessuno (nulla su disco).

### Tassello
- **Inglese**: `Brick`, `BrickSpec`, `loadBricks`, `BRICK_FAMILIES`, `BrickVoxels`
- **Definizione**: il mattone di un complesso delle strutture modulari: uno o più vani (2 × 2 caselle e un piano l'uno, 32 × 32 × 32 voxel), un programma MarkovJunior della cartella del suo modulo, col peso, le lettere della massa su cui sta (`roles`), le cuciture per cui si cammina, i vani dove nessuno sta (`void`), i tag e i props; le facce non si dichiarano, il kernel le legge dai voxel (T591, ADR-0295; lo studio `docs/design/strutture-modulari.md`).
- **Dove vive**: `src/kernel/bricks.ts`, `universe/modules/bricks.neapolis/`, `tools/bricks/builders.ts`
- **Da non usare**: `modulo` (è il modulo dell'universo), `blocco` (il blocco di luoghi), `pezzo` (`<pieces>`), `parte` (le parti del mondo), `tessera` (del tileset)
- **Fermo**: `bricks` dei manifest, i campi di ogni tassello (`name`, `family`, `size`, `weight`, `roles`, `walk`, `void`, `tags`, `props`, `program`).

### Set strutturale
- **Inglese**: `BrickSet`, `BrickSetSpec`, `brickSet`, `structuralSet`, `brickModules`, `BAY`, `STOREY`
- **Definizione**: i tasselli di un'ambientazione che dicono solo la struttura (stanze, corridoi, porte, scale, la tromba delle scale, soppalchi, portici, cortili, giardini, terrazzi), uno per ambientazione: l'aspetto lo danno la tipologia di ogni edificio e i due passi sopra la massa. È un modulo `data` dell'universo, autosufficiente: il manifest con `bricks` e un programma per tassello in `bricks/`, portato in un altro universo tutto intero (T591, ADR-0295).
- **Dove vive**: `src/kernel/bricks.ts`, `universe/modules/bricks.aurora/`, `tools/bricks/seme.ts`
- **Da non usare**: «tileset» per il set strutturale (è il tileset di MarkovJunior), «set» da solo per quelli che portano l'aspetto (T543, T559)
- **Fermo**: gli id `bricks.<ambientazione>` dei moduli del seme.

### Set del sottosuolo
- **Inglese**: `under` (il campo del manifest), `BrickLayer`, `BRICK_LAYERS`, `layerOf`, `UNDER_ROLES`, `UNDER_TAGS`, `underSetErrors`, `underTestMassings`
- **Definizione**: il set strutturale di ciò che sta sotto i complessi di un'ambientazione (la terra, le cantine, le fogne col tombino, la galleria, il binario della stazione e la banchina della metropolitana, le scale a segmenti), accanto al set della superficie nello stesso modulo: il formato è quello dei tasselli con `layer: "under"`, le lettere della **massa del sottosuolo** (`UNDER_ROLES`, una lettera per vano, così due spazi sotto terra non si sovrappongono), i suoi tag (`earth`, `cellar`, `crypt`, `sewer`, `manhole`, `tunnel`, `station`, `platform`) e i programmi in `under/`; il collaudo lo cammina dai pavimenti dei passaggi e sulle sue masse di prova (T611, ADR-0306; lo studio `docs/design/sottosuolo-a-blocchi.md`). Ogni ambientazione ha il suo: `neapolis` cantine, fogne e metropolitana; `aurora` cantine e cripte; lo steampunk fogne e gallerie del vapore (T614, ADR-0317).
- **Dove vive**: `src/kernel/bricks.ts`, `src/kernel/brickproof.ts`, `universe/modules/bricks.<ambientazione>/under/`, `tools/bricks/under.ts`
- **Da non usare**: «strato» per il set (gli strati sono quelli del terreno, ADR-0249), «cantina» per tutto il sottosuolo (le cantine dei modelli sono di ADR-0091), «dungeon»
- **Fermo**: `under` dei manifest, `layer`, le lettere del sottosuolo nei `roles`, i valori dei suoi tag.

### Premesse dei sottosuoli
- **Inglese**: `underPremises` (il campo del manifest), `UnderPremises`, `UNDER_KINDS`, `underPremisesErrors`, `underPremisesOf`, `proveUnder`, `UnderMeasure`, `underDug`
- **Definizione**: ciò che l'autore vuole sotto i complessi di un universo, accanto al set del sottosuolo nel modulo: le reti che i programmi del sottosuolo possono scavare (`nets`: le cantine, le fogne, la metropolitana o ciò che l'ambientazione ne fa; mai un'altra, nessuna obbligatoria) e la quota dei nuclei del pian terreno che scendono a una cantina (`cellars`, in media sui semi di prova). Il collaudo di un programma del sottosuolo (`proveUnder`) le misura sul complesso tessuto intero; il mondo offre a un complesso solo le reti che il set scava (`askWithin`) (T614, ADR-0317).
- **Dove vive**: `src/kernel/complex.ts`, `src/kernel/massing.ts`, `src/kernel/complexunder.ts`, `tools/bricks/massings.ts`
- **Da non usare**: «premesse» da sole per queste (sono quelle delle masse, ADR-0301), «reti ammesse»
- **Fermo**: `underPremises` dei manifest, i valori di `nets`.

### Cripta
- **Inglese**: `crypt` (il tag)
- **Definizione**: un vano di cantina di pietra col pilastro in mezzo e la volta a crociera, con le facce e il ruolo della cantina (`C`): l'onda lo sceglie al posto di una cantina per il suo peso; oggi l'aspetto di una parte delle cantine di `aurora`, non uno spazio a sé né sotto una chiesa (T614, ADR-0317).
- **Dove vive**: `tools/bricks/under.ts`, `universe/modules/bricks.aurora/under/`
- **Da non usare**: «sepolcro», «catacomba»
- **Fermo**: il valore del tag `crypt`.

### Galleria del vapore
- **Inglese**: le lettere della metropolitana (`G`, `I`, `P`) nel set dello steampunk
- **Definizione**: ciò che lo steampunk scava dove `neapolis` ha la metropolitana: la galleria di mattoni scuri coi tubi di rame del vapore, la stazione con la banchina di assi e la scala fino alla bocca; le stesse lettere, la stessa linea del mondo, un altro aspetto (T614, ADR-0317).
- **Dove vive**: `tools/bricks/under.ts`, `universe/modules/bricks.steampunk/under/`
- **Da non usare**: «metropolitana» per quella dello steampunk nei testi del mondo

### Massa del sottosuolo
- **Inglese**: `UnderMassing`, `preparedUnder`, `readUnder`, `UNDER_INPUT`, `UNDER_LAYERS`, `UNDER_BASE`, `weaveUnderground`
- **Definizione**: i due strati di vani sotto un complesso (il −1 subito sotto la strada: cantine e fogne; il −2: la metropolitana), una lettera per vano (`UNDER_ROLES`), scritti dal **programma del sottosuolo** della massa (quelli del seme a mano, quello della massa della Genesi dall'Architetto, `genesis.under`, `writeUnder`, ADR-0317) (il campo `under` di una massa, MarkovJunior) sulla griglia che il kernel prepara: la proiezione del complesso (il vicolo, le strade, gli edifici coi colori, i nuclei che scendono, dove una bocca può aprirsi), i candidati delle fogne e le cuciture. Prima le bocche, poi le reti cresciute dalle loro scale, le cantine per ultime: ciò che nessuna scala raggiunge non si scava (T612, ADR-0314).
- **Dove vive**: `src/kernel/complexunder.ts`, `src/kernel/complex.ts`, `tools/bricks/undermassing.ts`, `universe/modules/bricks.neapolis/massings/`
- **Da non usare**: «mappa del sottosuolo», «livello» per uno strato di vani (un livello è un quarto di casella)
- **Fermo**: il campo `under` di una massa, le lettere della griglia preparata (`UNDER_INPUT`).

### Giunto del sottosuolo
- **Inglese**: `joinUnder`, `undoJoints`, `JointUndo`
- **Definizione**: dove il sottosuolo tocca il complesso, gli unici voxel del complesso che cambia: il nucleo che scende (il suo segmento del pian terreno diventa quello di un piano, le rampe continuano fino al piede in cantina), la **bocca** di una scala che sale al vicolo (la lastra aperta sulle rampe, ciò che stava sui due vani via, la ringhiera), il coperchio di ferro del **tombino**. Un sottosuolo che il cammino non raggiunge si toglie e i giunti con lui (T612, ADR-0314).
- **Dove vive**: `src/kernel/complexunder.ts`
- **Da non usare**: «innesto», «raccordo»

### Bocca
- **Inglese**: `mouthAllowed`, `mouthBays`
- **Definizione**: l'apertura nel vicolo, nella strada o in un cortile di una scala del sottosuolo che sale alla superficie (la scala di servizio delle fogne, quella della metropolitana), con la ringhiera; mai davanti a una porta (ADR-0064) né su un recinto, e i suoi vani non vestono varianti (T612, ADR-0314).
- **Dove vive**: `src/kernel/complexunder.ts`, `src/kernel/complex.ts`
- **Da non usare**: «ingresso» (è la stanza d'ingresso di un edificio), «botola»

### Tombino
- **Inglese**: `ManholeClimb`, `ManholeLine`, `manholeWay`, `MANHOLE_WORDS`, `manholesAround`
- **Definizione**: un vano di fogna con i pioli d'una scala sotto un coperchio di ferro nella strada: la scala a pioli di T610 portata sui voxel di una forma. Il kernel legge la sua arrampicata dalla forma del complesso (la faccia dei pioli, il camminamento ai piedi, la strada in cima) e la offre come mezzo del luogo, dalla strada sopra il coperchio («Apri il tombino e scendi») e dal camminamento ai suoi piedi («Sali la scala e apri il tombino»); l'arrampicata apre il coperchio (T612, ADR-0314). Lungo le vie i tombini delle gallerie sotto il suolo sono **posti** (`spot: 'manhole'`, `PlaceUnder.manholes`): il coperchio è del terreno, la scala va dal camminamento della galleria alla strada, e si usa allo stesso modo (T735, ADR-0404).
- **Dove vive**: `src/kernel/climb.ts`, `src/kernel/kernel.ts`, `src/kernel/complexunder.ts`, `src/kernel/netunder.ts`
- **Da non usare**: «botola», «chiusino» per il passaggio (il chiusino è il solo coperchio)

### Cucitura del sottosuolo
- **Inglese**: `exits`, `UnderSeam`, `edges`
- **Definizione**: dove una rete del sottosuolo esce dal blocco verso quello accanto: le fogne al mezzo dei lati che una dorsale del mondo attraversa, dove arriva una strada (su un lotto senza strade il vicolo da una cucitura all'altra), la galleria della metropolitana ai due capi della sua fila, lungo l'asse della linea; dove il pezzo del blocco le dice, e solo lì (T613, ADR-0316). Fra due complessi vicini della stessa forma le unisce il passante sotto l'anello (T635, ADR-0321); altrove si aprono sulla terra del luogo.
- **Dove vive**: `src/kernel/complexunder.ts`
- **Da non usare**: «uscita» (è la porta di un luogo), «portale»

### Rete del sottosuolo del mondo
- **Inglese**: `UNDER_NETS`, `UNDER_NET`, `lineAt`, `UnderNet`
- **Definizione**: le **dorsali delle fogne** e le **linee della metropolitana** che il kernel disegna sulla scala del mondo, come le strade larghe: una linea lungo una fila o una colonna di luoghi, una ogni due luoghi le dorsali, una ogni quattro le linee, la prima dal seme; i blocchi che attraversano ne ricevono il pezzo (T613, ADR-0316; D2 A di T598).
- **Dove vive**: `src/kernel/undernet.ts`
- **Da non usare**: «tracciato», «rete fognaria» per la sola dorsale (la rete è anche ciò che il blocco scava sotto le sue strade)

### Pezzo delle reti
- **Inglese**: `UnderPiece`, `underPiece`, `localSide`, `pieceCode`, `readPieceCode`, `PIECE_MARK`, `complexBaseId`, `UnderAsk`
- **Definizione**: ciò che un complesso col sottosuolo riceve delle reti del mondo, nel verso della sua forma: i lati che una dorsale delle fogne attraversa, l'asse della linea della metropolitana (solo sotto un blocco di 2 × 2), le cuciture che il blocco accanto raggiunge, ciò che il mondo offre e il blocco non può prendere (due linee che si incrociano). Sta nell'id del modello del complesso dopo `~u`; la voce della libreria e l'interno sono del complesso senza pezzo (T613, ADR-0316).
- **Dove vive**: `src/kernel/undernet.ts`, `src/kernel/complex.ts`, `src/kernel/forms.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «tratto», «segmento» (il segmento è il tassello di un nucleo o di una scala che passa un piano)
- **Fermo**: il codice del pezzo nell'id (`~u<codice>`).

### Regola per rete
- **Inglese**: `fed`, `FedSeam`, `fedFloors`, `renounced`, `UNDER_NET_TASK`
- **Definizione**: uno spazio sotto terra è raggiunto dal pian terreno del suo blocco o, per una cucitura, da un blocco vicino che lo è (come la regola 10 dei luoghi): le cuciture che il blocco accanto raggiunge (`fed`) sono per il programma del sottosuolo come una sua scala e per il collaudo e la regola delle cantine come la strada. Il mondo le dà dove c'è il passante e le scale proprie del blocco accanto raggiungono la sua cucitura, mai una raggiunta solo perché alimentata (T635, ADR-0321); ciò che il pezzo offriva e il blocco non scava è una mancanza (`complex.under`) (T613, ADR-0316).
- **Dove vive**: `src/kernel/undernet.ts`, `src/kernel/complexunder.ts`, `src/kernel/complex.ts`, `src/kernel/forms.ts`
- **Da non usare**: «rete autosufficiente» per la regola (è il contrario, D2 B)

### Passante
- **Inglese**: `Underpass`, `underpassesBetween`, `buildUnderpass`, `underpassMassing`, `underpassModelId`, `knitUnderground`
- **Definizione**: i voxel sotto l'anello fra i lotti di due complessi vicini della stessa forma che uniscono le cuciture di una rete che si guardano (le fogne al vano di mezzo, la metropolitana sulla riga della linea): un vano di larghezza, lungo quanto l'anello, una forma del kernel tessuta col set del sottosuolo, con la terra delle sue colonne e una lastra al suolo; il corpo passa per lui da una forma all'altra sotto terra. Il mondo lo mette quando le due forme sono pronte e hanno la rete alla cucitura, e lo toglie quando non l'hanno più (T635, ADR-0321).
- **Dove vive**: `src/kernel/undernet.ts`, `src/kernel/complex.ts`, `src/kernel/forms.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «ricucitura» (è la riparazione del tessuto di un complesso), «galleria» per il solo passante (la galleria è la rete della metropolitana)

### Riga della linea
- **Inglese**: `lineBay`, `localBay`, `row`, `metroBeside`
- **Definizione**: il vano accanto al vicolo attorno al lotto, dalla parte del luogo della linea, sotto cui corre una linea della metropolitana in un blocco (lì la scala della stazione trova le bocche), la stessa casella per i blocchi accostati lungo la linea: il pezzo la porta nel verso della forma e il programma del sottosuolo che la sa leggere ha i candidati della linea solo lì e la banchina accanto, così le gallerie di due blocchi lungo la linea si incontrano (T635, ADR-0321).
- **Dove vive**: `src/kernel/undernet.ts`, `src/kernel/complexunder.ts`
- **Da non usare**: «binario» per la riga (il binario è il vano della stazione, `I`)

### Faccia di un vano
- **Inglese**: `Face`, `sideFace`, `bottomFace`, `sidesMeet`, `stacks`, `faceText`
- **Definizione**: ciò che un lato di un vano è per chi gli sta accanto, letto dai voxel sulla fascia dei suoi due strati esterni e del primo dentro: aria, muro, parapetto, passaggio (aperto, dentro o fuori, con l'altezza del pavimento e dove sta lungo il lato) o porta; sopra e sotto un solaio o l'aperto; due vani si accostano solo dove le facce si incontrano (la regola 10 in piccolo, T543, T591).
- **Dove vive**: `src/kernel/bricks.ts`
- **Da non usare**: «connettore», «socket»
- **Fermo**: nessuno (le facce non si salvano: si leggono).

### Tessuto
- **Inglese**: `Fabric`, `fabricVoxels`, `reachedBays`, `walkable`, `goes`
- **Definizione**: la griglia di vani di un complesso con il motivo di ognuno (un tassello in una sua simmetria), su cui il grafo delle facce dice dove arriva un corpo; i suoi voxel sono i motivi messi al loro posto (T591; l'onda che lo tesse è di M2).
- **Dove vive**: `src/kernel/bricks.ts`, `src/kernel/brickfabric.ts`
- **Da non usare**: «trama» (è delle storie), «composizione» (ciò che una struttura contiene)
- **Fermo**: nessuno (un tessuto è una funzione del seme, non si salva).

### Massa
- **Inglese**: `MassingView`, `MASSING_ROLES`, `builtRole`
- **Definizione**: lo scheletro di un complesso prima dell'onda: la lettera di ogni vano (strada, cortile, giardino, stanza del pian terreno o di sopra, terrazzo, tromba delle scale, torrino, ponte, scala esterna), l'edificio di ogni colonna e se ha le botteghe; un programma MarkovJunior per ambientazione (M2, M4), letto dal kernel così (T591).
- **Dove vive**: `src/kernel/brickfabric.ts`, `src/kernel/bricks.ts`
- **Da non usare**: «inviluppo» (la massa letta come volume massimo di T559), «sagoma»
- **Fermo**: le lettere della massa nei `roles` dei tasselli.

### Premessa della massa
- **Inglese**: `MassingPremises`, `PremiseBound`, `premisesErrors`, `premisesFor`, `measureMassing`, `MassingMeasure`, `premisesBroken`, `proveMassing`, `apartBuildings`, `landmark`
- **Definizione**: ciò che una massa tiene dei suoi edifici, un limite `{ min, max }` misurato dal kernel sulle lettere della massa nei sei semi di prova (l'onda del set, invece, sui primi tre, `MASSING_WEAVE_SEEDS`: una massa che uno non tesse è fragile, T617): i piani di stanze e i vani di ogni edificio, gli edifici di un seme, la quota degli edifici accostati a un altro e la quota di giardino della terra libera in media; quelle dell'autore per l'universo stanno nel modulo (`premises`), quelle che una massa promette nella sua voce, e una massa tiene le une e le altre, tranne la **massa a sé** (`landmark`, la torre di `neapolis`, solo nel seme), che degli edifici tiene solo il limite suo (T615, ADR-0313); una massa che ne rompe una non entra (T594, ADR-0301).
- **Dove vive**: `src/kernel/complex.ts`, `src/kernel/massing.ts`, `src/kernel/agents/architect.ts`
- **Da non usare**: «vincolo», «requisito», «regola» (le regole sono del mondo)
- **Fermo**: i campi di `premises` nei manifest (`storeys`, `footprint`, `buildings`, `touching`, `green`, `min`, `max`) e `massings[].landmark`.

### Quote dei piani
- **Inglese**: `storeyShares` (la premessa), `StoreyShares`, `storeySharesErrors`, `storeySharesFor`, `normalShares`, `storeysByShares`, `ownStoreys`, `storeyTakes`, `SHARE_SEEDS`, `structureStoreys`, `storeys` (di una tipologia)
- **Definizione**: la parte degli edifici di un universo per numero di piani (i piani «1»-«12» → il peso), una premessa dell'autore nel modulo dei complessi che il kernel legge, non un tetto: ogni edificio di un complesso tira i suoi piani e il kernel abbassa i più alti, contando prima i piani che la massa dà da sé; una tipologia può dire i piani degli edifici che veste; le strutture dello Scultore tirano i loro e il controllo rifiuta oltre il più alto (T689, ADR-0365). In `aurora` 45 % un piano, 50 % due, 5 % tre.
- **Dove vive**: `src/kernel/complex.ts`, `src/kernel/massing.ts`, `src/kernel/agents/sculptor.ts`, `tools/bricks/massings.ts`
- **Da non usare**: «distribuzione delle altezze» (l'altezza di un piano è `bricks.storey`), «tetto dei piani» (è `storeys.max`)
- **Fermo**: `premises.storeyShares` e `typologies[].storeys` nei manifest, le chiavi dei piani come stringhe di interi.

### Maschera
- **Inglese**: `cellMasks`, `Masks`, `partyWalls`
- **Definizione**: i motivi che un vano può tenere: quelli della lettera della massa, e sui lati ciò che il suo edificio chiede: mai un passaggio verso un altro edificio (il **muro di confine**), la porta di ogni vano di una bottega sulla strada, la porta in cima alla scala esterna, il recinto del giardino sulla strada e solo lì, nessun tassello di più vani fuori dalla griglia (T568, nel kernel con T591).
- **Dove vive**: `src/kernel/brickfabric.ts`
- **Da non usare**: «filtro», «vincolo» da solo
- **Fermo**: nessuno.

### Collaudo di un set
- **Inglese**: `proveSet`, `walkBrick`, `testMassings`, `compareWalk`, `fabricConflicts`, `SetProof`, `stackedOnly`, `fromFloors`
- **Definizione**: la prova di un set strutturale col cammino del kernel (`walkIn`, a piedi): in ogni tassello un corpo va da un suo passaggio a ogni altro e in ogni vano che le cuciture dicono camminato (la scala si sale, il ballatoio del soppalco si raggiunge), e su una massa di prova tessuta a mano (la tromba delle scale dalla strada al torrino, una casa col soppalco) il cammino sui voxel arriva negli stessi vani del grafo delle facce: ciò che chiude una porta senza che le facce lo dicano non passa (D8 di T568, T591). Il cammino parte dal pavimento dei passaggi (`fromFloors`, T611: la banchina a sei voxel dal fondo), e un segmento di scala senza passaggi suoi si collauda solo impilato in una massa di prova (`stackedOnly`).
- **Dove vive**: `src/kernel/brickproof.ts`, `src/kernel/forms.ts`
- **Da non usare**: «verifica del set», «test del set»
- **Fermo**: nessuno.

### Tag di un tassello
- **Inglese**: `BrickTag`, `BRICK_TAGS`, `stairwell`, `mezzanine`, `fire-escape`
- **Definizione**: che cosa è un tassello, detto dal suo modulo e scritto nella distinta del tessuto: stanza, ingresso, porta, corridoio, scala, **tromba delle scale** (`stairwell`, il nucleo di T543), torrino, scala esterna, **scala d'emergenza** (`fire-escape`, di ferro scuro nello steampunk), **soppalco** (`mezzanine`: una stanza alta due piani col ballatoio e la sua scala), terrazzo, tetto, cortile, giardino, recinto, strada, vialetto, portico, ponte, aria (T591).
- **Dove vive**: `src/kernel/bricks.ts`, `tools/bricks/builders.ts`
- **Da non usare**: «mezzanino» (per il soppalco), «nucleo» da solo nei testi (è la tromba delle scale)
- **Fermo**: i valori di `tags` nei manifest.

### Prop di un tassello
- **Inglese**: `BrickProp`, `BRICK_PROPS`, `propBox`, `PropRecord`, `propShown`, `replaceable`, `propPlace`, `placesOf`
- **Definizione**: una cosa che un tassello porta, detta per genere e per le sue lettere: il kernel la trova nei voxel e ne scrive il riquadro (T591). Il voxel non si disegna mai (T645, ADR-0327) e il genere non decide niente (T834, ADR-0450): dice solo che lì c'è un **posto** (tetto, cortile, giardino, vicolo, strada), e che cosa ci sta lo dice l'elenco degli **arredi all'aperto** dell'universo. Il lucernario solo resta del suo tetto.
- **Dove vive**: `src/kernel/bricks.ts`, `src/kernel/brickfabric.ts`, `src/kernel/complexprops.ts`
- **Da non usare**: «decoro», «oggetto» (gli oggetti sono gli `items`), «prop» per ciò che si vede nel posto (è un arredo all'aperto)
- **Fermo**: i valori di `props.kind` nei manifest.

### Arredo all'aperto
- **Inglese**: `WorldProp`, `PROPS_FILE`, `PropPlace`, `PropVoice`, `propsOf`, `ownProps`, `SEED_PROPS`, `propModelId`, `propPieceOf`, `propFit`, `dressProps`, `complexThings`, `PROP_WAY`, `PROP_NOTHING`, `propStandIn`
- **Definizione**: una cosa che sta fuori negli abitati di un universo (una panchina, un cassonetto, un pozzo, un lampione), della lista che quel mondo ha di suo e che l'Artista scrive alla Genesi: nome e parole, aspetto, posti, misura in caselle, peso, se fa luce (ADR-0450). Nei complessi sta in un posto di un tassello, alla sua misura, in un vano o in due in fila, e lascia le vie; è una cosa del mondo, col menu e, di notte, la sua luce. Uno per tema nel seme, solo come punto di partenza.
- **Dove vive**: `world/props.json`; `src/kernel/worldprops.ts`, `src/kernel/complexprops.ts`, `src/kernel/agents/props.ts`
- **Da non usare**: «props» nei testi, «arredo urbano» (vale anche in campagna), «variante» (era la tabella del kernel, tolta), «mobile» (sta al chiuso)
- **Fermo**: i campi di `world/props.json` (`key`, `name`, `description`, `look`, `class`, `places`, `tiles`, `weight`, `tall`, `light`, `spot`) e i valori di `places` e di `spot`.

### Ornamento di una casa
- **Inglese**: `WorldOrnament`, `ORNAMENTS_FILE`, `OrnamentPlace`, `OrnamentBearer`, `ornamentsOf`, `ownOrnaments`, `ornamentsFor`, `SEED_ORNAMENTS`, `ornamentsLine`, `ornamentPartsOf`
- **Definizione**: uno dei pochi segni grandi da cui si dice da lontano di che mondo è una casa (la ciminiera, il tubo del vapore, l'antenna, la tenda), dell'elenco che quell'universo ha di suo e che l'Artista scrive con gli arredi all'aperto: aspetto, posto sulla casa, quali edifici lo portano, peso, la parte che lo fa (ADR-0459). La richiesta di una struttura ne nomina due o tre; nei testi inglesi della richiesta è un `sign`.
- **Dove vive**: `world/ornaments.json`; `src/kernel/ornaments.ts`, `src/kernel/agents/ornaments.ts`
- **Da non usare**: «decorazione» (di un oggetto, `decoration`), «insegna» (è un cartello), «ornamento di una facciata» (è dei complessi, lo dice la tipologia)
- **Fermo**: i campi di `world/ornaments.json` (`key`, `name`, `look`, `places`, `on`, `weight`, `large`, `part`), i valori di `places` e di `on`, `ornament` nelle voci di `models/index.json`.

### Vano aperto di un complesso
- **Inglese**: `openGround`, `OPEN_FAMILIES`, `openOut`, `PERSON_R`
- **Definizione**: un vano del pian terreno di un complesso a cielo aperto o coperto ma pubblico, dove si entra da fuori: strada, vicolo, cortile, giardino, portico (le famiglie `street`, `yard`, `portico`). La ricucitura lo vuole raggiunto come una stanza; il collaudo del seme lo cammina a piedi col corpo di una **persona del mondo** (`PERSON_R`, 0,35 caselle, più largo del viandante), e quelli che non raggiunge (un cortile senza ingresso, un vicolo che un carretto chiude) fanno passare al seme seguente (T697, ADR-0363).
- **Dove vive**: `src/kernel/complex.ts`, `src/kernel/forms.ts`
- **Da non usare**: «spazio pubblico», «vicolo» per ogni vano aperto (il vicolo è il tag `lane`)
- **Fermo**: —

### Funzione di una stanza
- **Inglese**: `RoomUse`, `ROOM_USES`, `assignRoomUses`, `FabricRoom`, `fabricRooms`, `BuildingUse`, `BUILDING_USES`, `roomUseAt`, `RoomsOf`, `roomUsesOf`, `furnishComplex`, `furnishingRooms`, `complexStoreyAt`, `USE_ROUND`, `BAY_KEEP`
- **Definizione**: a che cosa serve una stanza di un complesso (le stanze: i vani di stanza dello stesso edificio i cui lati aperti si incontrano, mai attraverso una porta): in un'abitazione ingresso, soggiorno, camera, cucina, bagno, ripostiglio; in una bottega la bottega; in un edificio pubblico taverna, saloon, bar, sala del ristorante, cucina, stanza d'albergo, ripostiglio; il kernel la dà da ciò che l'edificio è (`BuildingUse`, della tipologia), dal piano, dalla grandezza e dalla porta da fuori, e lo Scenografo la legge nelle sue regole (`InteriorRule.use`, T591); dal T592 la richiesta dello Scenografo per un complesso dice la funzione di ogni stanza e lo schema la offre, e l'arredo del complesso, edificio per edificio, posa una regola solo nei vani della funzione che dice; dal T682 (ADR-0362) il numero di una regola cresce con la stanza (`USE_ROUND`; le celle di corridoio con una funzione sono tolte dal T727). Di ogni vano di una stanza con una funzione resta un quarto dei posti dove si sta (`BAY_KEEP`, ADR-0391): i mobili non chiudono il vano in fondo a una stanza di più vani. Dal T727 (ADR-0394) anche l'androne e il ballatoio (`hall`), il box (`garage`), i camerini (`fitting`) e i distributori (`vending`), le funzioni che dà la planimetria; una regola senza funzione non li prende mai (`NAMED_ONLY`).
- **Dove vive**: `src/kernel/brickfabric.ts`, `src/kernel/furnish.ts`, `src/kernel/agents/scenographer.ts`, `src/kernel/complexinterior.ts`
- **Da non usare**: «tipo di stanza» (è `RoomKind`: sala, stanza, piccola, cantina), «destinazione»
- **Fermo**: i valori di `use` nelle regole dello Scenografo.

### Zona di una stanza
- **Inglese**: `ZONE_KINDS`, `ZoneKind`, `ZoneSpec`, `KIND_ZONES`, `zonesOf`, `planZones`, `zoneColumns`
- **Definizione**: ciò che in una stanza di un complesso è più piccolo di un vano: i camerini (`fitting`), la cassa vicino alla porta (`till`), un distributore (`vending`), l'angolo cottura (`kitchenette`), lo sgabuzzino a muro (`closet`). È arredo, mai muri: una striscia di mezzo vano contro un muro di un vano della stanza, che il tipo di unità dice (`units[].zones`: quale, nella prima stanza di quale funzione, vicino alla porta o in fondo; senza, la cassa di una bottega) e che solo una regola che la nomina arreda (T727, ADR-0394).
- **Dove vive**: `src/kernel/complexplan.ts`, `src/kernel/complexinterior.ts`, `src/kernel/furnish.ts`, `tools/bricks/plans.ts`
- **Da non usare**: «area» (è l'area del terreno di un edificio scolpito, `InteriorRule.area`), «angolo» per il concetto
- **Fermo**: `units[].zones` nel manifest del modulo (`zone`, `use`, `at`) e i valori di `zone`; `zone` e `unit` nelle regole d'arredo.

### Casa di una famiglia in un complesso
- **Inglese**: `homeUnits`, `homeUnitOf`, `frontDoorOf`, `wayHome`, `homePoints`
- **Definizione**: l'unità della planimetria dove vive chi abita un luogo di un complesso: un'abitazione con un ingresso e una porta della planimetria su di esso (a terra prima; senza abitazioni una camera da affittare), una sua per ogni luogo di un blocco finché ce ne sono. Non si salva: si ricava dalla planimetria e dal luogo (T727, ADR-0394).
- **Dove vive**: `src/kernel/homes.ts`, `src/kernel/kernel.ts` (`homePoints`), `src/kernel/npc/places.ts`
- **Da non usare**: «alloggio» per il concetto (è un nome del mondo di un tipo di unità)
- **Fermo**: nessuno.

### Regole del seme di un complesso
- **Inglese**: `complexSeedInterior`, `COMPLEX_SEED_AUTHOR`, `ownInterior`, `CROP_MARGINS`
- **Definizione**: l'interno che un complesso porta finché la sua voce non ha quello dello Scenografo (T646, ADR-0326): una regola per funzione di una stanza coi mobili della libreria il cui id o nome dice una cosa di quella stanza, autore `kernel`; lo Scenografo resta da chiamare e le sue regole la sostituiscono.
- **Dove vive**: `src/kernel/complexinterior.ts`, `src/kernel/forms.ts`, `src/kernel/interiordirector.ts`
- **Da non usare**: «interno di ripiego» nei nomi del codice, «arredo di default»
- **Fermo**: nessuno (non si scrive su disco: è una funzione della libreria).

### Distinta del tessuto
- **Inglese**: `FabricRecord`, `fabricRecord`, `BayRecord`, `describeRooms`
- **Definizione**: ciò che il kernel scrive di un complesso, vano per vano: il tassello e la sua simmetria, i tag, i props col loro riquadro, l'edificio e la stanza; e le stanze con la loro funzione. È ciò che M2 scrive nella forma e dà allo Scultore e allo Scenografo, perché i passi dopo l'onda restino coerenti con ciò che l'onda ha fatto (T591).
- **Dove vive**: `src/kernel/brickfabric.ts`
- **Da non usare**: «scheda» (è degli individui), «registro» (del Concilio), «inventario»
- **Fermo**: nessuno (sta nella forma del complesso, `FormResult.complex`, rifatta dal seme; non si salva).

### Complesso
- **Inglese**: `buildComplex`, `ComplexModule`, `ComplexInfo`, `ComplexRequest`, `complexModules`, `complexModelId`, `complexModuleOf`, `settles`
- **Definizione**: molti edifici tessuti insieme da un modulo dell'universo (il set strutturale, le sue masse e le sue tipologie) sul lotto di un luogo o di un blocco di 2 × 2 luoghi: la massa col livello degli edifici, le maschere, l'onda, la ricucitura, i voxel nella tavolozza di ogni edificio, le facciate e i tetti, l'altezza dei piani dell'universo, il collaudo del seme col cammino del kernel e la distinta con le stanze e la loro funzione. Nel mondo è una struttura che indossa il modello `complex-<ambientazione>-<massa>`, una forma fatta dal kernel (non un programma di `models/`); un abitato lontano dalla partenza lo è a volte, in un mondo che lo dice (`universe.json → complexes`, scritto dalla Genesi), del quartiere della sua regione (T592, ADR-0297; T595, ADR-0302).
- **Dove vive**: `src/kernel/complex.ts`, `src/kernel/forms.ts`, `src/kernel/kernel.ts`, `src/kernel/block.ts`
- **Da non usare**: «quartiere» (è la concentrazione di una regione, T595) o «isolato» per il concetto, «struttura modulare» da sola
- **Fermo**: gli id `complex-<ambientazione>-<massa>` dei modelli, `structures[].complex` dei piani, `universe.json → complexes`.

### Attico
- **Inglese**: `attic` (le premesse delle masse), `atticFor`, `setBackAttics`, `ATTIC`
- **Definizione**: l'ultimo piano di un edificio di un complesso arretrato dalla strada, più piccolo di quello sotto, col terrazzo della casa davanti e la sua portafinestra. È una premessa delle masse (la quota degli edifici che lo hanno, dell'autore per il modulo o di una massa): il kernel la applica dopo i piani dell'universo, senza mai cambiare quanti piani ha un edificio, e solo dove all'ultimo piano restano almeno tre vani di stanza accanto al pianerottolo (T728, ADR-0395).
- **Dove vive**: `src/kernel/complex.ts`, `tools/bricks/massings.ts`
- **Da non usare**: «sopraelevazione», «superattico» per il concetto
- **Fermo**: `premises.attic` dei manifest dei set.

### Balcone praticabile
- **Inglese**: `balcony`, `BalconyPlace`, `balconyPlaces`, `balconyClear`, `layBalconies`, `BALCONY`, `ComplexProof.balconiesOut`
- **Definizione**: un solaio profondo una casella fuori dal muro di una stanza, con la ringhiera sui tre lati liberi e una porta `terrace` (la portafinestra del pool) nel muro; sta nei voxel dell'aria accanto, sopra la terra libera, e il kernel lo posa dopo l'onda e dopo le facciate, se niente della terra (un lampione, un albero) gli sale contro. Il collaudo ci cammina sopra. Diverso dal **balcone disegnato** della facciata (il solaio di quattro voxel sotto una portafinestra, `balconies` della tipologia), che resta sulle altre finestre (T728, ADR-0395).
- **Dove vive**: `src/kernel/balconies.ts`, `src/kernel/complex.ts`, `src/kernel/complexpasses.ts`
- **Da non usare**: «terrazzino» per il concetto (è il terrazzo dello steampunk), «loggia»
- **Fermo**: nessuno (sta nella forma, rifatta dal seme; non si salva).

### Planimetria dell'Architetto
- **Inglese**: `typology.plan` (`PLAN_TASK`), `writePlan`, `readPlan`, `provePlanned`, `samplePlan`, `withFallbacks`, `likeTypology`
- **Definizione**: la planimetria di una tipologia che una regione chiede, scritta dall'Architetto: i programmi dei suoi piani per nome fra quelli del modulo e, se il genere di edificio lo vuole, un tipo di unità suo col programma delle stanze e i minimi e un programma di piano che lo tiene (`like` un piano del modulo, o suo). Il kernel la prova con `provePlan` e la rimanda una volta col motivo; senza, la tipologia prende la planimetria della più simile (T728, ADR-0395).
- **Dove vive**: `src/kernel/agents/plans.ts`, `src/kernel/agents/quarters.ts`, `universe/prompts/agents/sculptor/plan.md`
- **Da non usare**: «pianta» per il concetto
- **Fermo**: i nomi dei tipi di unità e dei programmi di piano scritti (una voce scritta non si riscrive, ADR-0386).

### Annesso
- **Inglese**: `annex`, `SMALL_BUILDINGS`, `annexCap`, `smallBuildings`, `SmallRun`, `openWalls`, `ANNEX_ROOMS`
- **Definizione**: un edificio di un complesso di un vano solo (2 × 2 caselle): ripostiglio, rimessa, camerino, deposito, mai abitato (le sue stanze sono ripostigli) e raro, al più uno ogni tre edifici in cui si vive e uno almeno. Chi ci vive ha a terra almeno 2 × 2 vani coperti; il kernel, dopo il programma della massa, fonde un edificio più piccolo con quello accanto (il muro interno aperto, la stanza allungata), ne tiene pochi come annessi e fa del resto una terrazza a terra (T700, T721, ADR-0380).
- **Dove vive**: `src/kernel/complex.ts`, `src/kernel/massing.ts`, `lab/scripts/taglia-minima.ts`
- **Da non usare**: «dependance», «casotto» per il concetto (è un nome del mondo), «tettoia» (era la proposta di prima, D6 A di T700)
- **Fermo**: nessuno (`ComplexInfo.buildings[].annex` sta nella forma, rifatta dal seme; non si salva).

### Foglio
- **Inglese**: `Sheet`, `newSheet`, `runSheet`, `sheetParts`, `stepDown`, `drawOrder`, `SHEET_LIMITS`
- **Definizione**: la griglia di lettere che il kernel prepara per un programma della libreria alla scala di uno strato della catena delle scale (una cella un vano, una cella un luogo…): le lettere di ciò che lo strato sopra ha già deciso, le celle libere, un anello di contesto attorno. Il programma la riscrive col seme, entro tetti di passi e di celle (mai l'orologio); il kernel la legge a parti di una lettera, ne conta i minimi e, dove il programma non regge, scende a scalini: il seme seguente, la voce seguente del pool, la sua regola (T723, ADR-0386). Oggi: il foglio del piano e quello dell'unità di una planimetria.
- **Dove vive**: `src/kernel/sheet.ts`, `src/kernel/complexplan.ts`
- **Da non usare**: «griglia preparata» (è `preparedGround` della massa, che resta), «foglio» da solo per il foglio idrografico (ha la sua voce)
- **Fermo**: nessuno (un foglio non si salva).

### Planimetria
- **Inglese**: `ComplexPlan`, `planOf`, `checkPlan`, `complexPlan`, `PlanRoom`, `PlanDoor`, `DOOR_TYPES`, `PLAN_USES`
- **Definizione**: che cosa c'è dentro gli edifici di un complesso, piano per piano, deciso prima dell'onda dalla massa, dalle tipologie, dalle voci del modulo e dal seme: le unità, le stanze di ogni unità con la funzione, una porta per unità e una per stanza col tipo (portone, porta di casa, fra due stanze, di bottega, di rimessa, di terrazzo, della scala), i lati di ogni vano, di chi è ogni terrazzo. La dispongono due programmi della libreria (del piano e del tipo di unità) e, dove non reggono, la regola del kernel; il kernel garantisce l'ingresso solo, i minimi e la regola 10 (`checkPlan`). Per ora è un dato: nessun voxel la veste (T723, ADR-0386).
- **Dove vive**: `src/kernel/complexplan.ts`, `src/kernel/planproof.ts`, `lab/scripts/catena-piani.ts`
- **Da non usare**: «pianta» per il concetto (è la stampa a lettere del laboratorio), «piano del luogo» (è `ChunkPlan`), «layout»
- **Fermo**: nessuno (la planimetria non si salva: si rifà uguale dal seme).

### Unità di un piano
- **Inglese**: `PlanUnit`, `UNIT_KINDS`, `UnitKind`
- **Definizione**: un insieme di vani di un piano di un edificio (di più piani per una casa intera) con un ingresso solo: una parte comune (`common`: l'androne, il ballatoio), un'abitazione (`dwelling`), camere in affitto (`lodging`), una bottega (`shop`), la sala di un locale (`hall`), una rimessa (`garage`), un ripostiglio (`storage`). L'asse è chiuso; ciò che il mondo chiama ognuna sta nel suo tipo di unità.
- **Dove vive**: `src/kernel/complexplan.ts`
- **Da non usare**: «appartamento» per il concetto (è un tipo di unità), «cella», «locale»
- **Fermo**: nessuno.

### Tipo di unità
- **Inglese**: `units`, `UnitTypeSpec`, `UnitType`, `unitsErrors`
- **Definizione**: una voce del modulo del set (`units`) che dice come si dispone un'unità: ciò che il mondo la chiama, che cosa è (`unit`), il programma delle sue stanze sul foglio dell'unità (`plans/<nome>.xml`), la funzione delle stanze di ogni lettera, i suoi minimi. La nomina un programma del piano per una sua lettera. Nel seme: l'appartamento, la casa intera, la camera, la bottega, la rimessa (il box auto), il ripostiglio, l'androne, il ballatoio e quelli di ogni ambientazione (T723, ADR-0386).
- **Dove vive**: `src/kernel/complexplan.ts`, `tools/bricks/plans.ts`, `universe/modules/bricks.neapolis/manifest.json`
- **Da non usare**: «tipologia» (è dell'edificio), «specie di unità» per la voce (la specie è `unit`)
- **Fermo**: `units[]` nel manifest del modulo e i suoi campi (`id`, `name`, `unit`, `program`, `letters`, `needs`, `bays`, `whole`, `tags`, `zones`); i valori di `unit`.

### Casa intera
- **Inglese**: `whole`
- **Definizione**: un tipo di unità che è un'abitazione sola su tutti i piani del suo edificio: le parti dei piani che danno sulla stessa scala si uniscono, la scala è sua (le sue porte sono porte della casa, e non ha un portone suo), la porta di casa sta sul terreno aperto dove la casa ci arriva, i minimi si contano su tutti i piani insieme. Nel seme le case di `aurora`, le case strette dello steampunk sopra la bottega, la villetta di `neapolis`.
- **Dove vive**: `src/kernel/complexplan.ts`, `tools/bricks/plans.ts`
- **Da non usare**: «house» per il campo (lo studio lo proponeva sulla tipologia: lo dice il tipo di unità), «villa»
- **Fermo**: `units[].whole` nel manifest.

### Programma del piano
- **Inglese**: `plans`, `StoreyPlanSpec`, `StoreyPlan`, `TypologyPlan`, `plansErrors`, `typologyPlanErrors`
- **Definizione**: una voce del modulo del set (`plans`) col programma che divide un piano di un edificio in unità sul foglio del piano: ciò che il mondo chiama un piano così, il tipo di unità (o più, coi pesi) di ogni lettera che lascia, per quanti vani è scritto (`bays`), da quanti vani una parte tiene due unità o tre (`split`), che cosa diventa una parte troppo piccola (`small`). La tipologia nomina i programmi dei suoi piani (`plan`: a terra, sopra, all'ultimo piano), uno o pochi in ordine.
- **Dove vive**: `src/kernel/complexplan.ts`, `tools/bricks/plans.ts`
- **Da non usare**: «piano tipo», «layout del piano», «plan» per il piano di un luogo
- **Fermo**: `plans[]` nel manifest del modulo e i suoi campi (`name`, `concept`, `program`, `letters`, `bays`, `split`, `small`), `typologies[].plan` (`ground`, `upper`, `top`), la cartella `plans/` del modulo.

### Minimi di un'unità
- **Inglese**: `needs`, `KIND_NEEDS`, `needsOf`, `leastBays`, `PLAN_RULE`
- **Definizione**: ciò che un'unità deve avere qualunque programma l'abbia disposta: le stanze che il kernel chiede a ciò che è (un'abitazione una cucina, un bagno e una camera, quindi almeno tre vani; le camere in affitto una camera, il bagno facoltativo) e quelle che chiede il suo tipo (`needs`: un negozio di vestiti i camerini), i vani minimi e massimi (`bays`). Li conta il kernel dopo ogni esecuzione: sotto il minimo il programma è rifiutato, e in fondo dispone la regola del kernel, che li tiene.
- **Dove vive**: `src/kernel/complexplan.ts`
- **Da non usare**: «premesse» (sono delle masse e dell'ambientazione), «requisiti»
- **Fermo**: `units[].needs` e `units[].bays` nel manifest.

### Massa riparata
- **Inglese**: `mendWays`, `Mended`
- **Definizione**: la massa di un complesso come la legge la planimetria, con una via per ogni stanza: una parte di un piano alto che nessuna porta della scala raggiunge (sta oltre le rampe) scende a tetto col tetto che aveva; una parte a terra chiusa fra altri edifici passa all'edificio che incontra di più. Dal kernel 0.14.13 (ADR-0391) i complessi si tessono su questa massa: ciò che è sceso è un tetto o un terrazzo anche nei voxel.
- **Dove vive**: `src/kernel/complexplan.ts`
- **Da non usare**: «massa corretta», «massa ricucita» (la ricucitura è dell'onda)
- **Fermo**: nessuno.

### Stanza a pareti
- **Inglese**: `planKit`, `PlanKit`, `roomPattern`, `roomVoxels`, `sidesKey`, `dressPlan`
- **Definizione**: un vano di stanza detto dai suoi quattro lati (aperto dentro una stanza, muro, porta in mezzo al lato o a un suo capo), che il kernel compone dai tasselli del set per vestire una planimetria: il pavimento del set e su ogni lato il suo muro cieco o il suo muro con la porta, letti come strisce di voxel dai tre tasselli di stanza di un vano che il set ha (trovati dalle facce, mai dal nome). Un set dice tre stanze, non le decine che una planimetria può chiedere; i corridoi a celle non servono più. Il set di un complesso sono i motivi che l'onda decide ancora, le stanze a pareti e i nuclei che la sua planimetria chiede.
- **Dove vive**: `src/kernel/planfabric.ts`, `src/kernel/brickfabric.ts` (`cellMasks` con `MaskPlan`), `lab/scripts/catena-vesti.ts`
- **Da non usare**: «stanza composta» per il tassello del set, «cella» (era il vano di un corridoio di prima), «parete» per il lato (è `side`)
- **Fermo**: nessuno (si compone a ogni forma: i voxel di un complesso cambiano con `COMPLEX_VERSION`).

### Porte del nucleo
- **Inglese**: `coreVariant`, `CORE_DOORS`, `downTwin`
- **Definizione**: le porte del pianerottolo di un segmento della tromba delle scale come le dice la planimetria: quella davanti (del set) o murata, e una su ogni fianco, al capo del lato dove sta il pianerottolo. Il kernel le compone dal segmento del set (otto configurazioni), col pianerottolo profondo quanto la porta sotto le porte dei fianchi; sotto terra scende il segmento con le porte del pian terreno.
- **Dove vive**: `src/kernel/planfabric.ts`, `src/kernel/complexunder.ts` (`coresOf`)
- **Da non usare**: «variante del nucleo» accanto alle varianti dei vani (`variantOf`, che veste solo l'aspetto)
- **Fermo**: nessuno.

### Apertura
- **Inglese**: `opening` (la classe), `OpeningTags`, `ModelInfo.opening`, `openingPool`, `drawOpening`, `fitOpening`, `dressOpenings`, `OpeningRecord`
- **Definizione**: l'anta di una porta di un complesso, un modello della libreria della classe `opening` coi tag su assi chiusi (il tipo di porta, la luce che chiude, come si apre, di che cosa è fatta, l'ambientazione): la planimetria dice il tipo di ogni porta, il kernel tira dal pool una voce per tipo e per edificio, la porta alla misura del vano, la prova chiusa (riempie il vano) e aperta (sta nell'aria della stanza senza chiudere una via) e la disegna aperta; dove non regge resta il vano nudo. Il seme ne ha sei per ambientazione; un tipo senza voci lo scolpisce il Capomastro.
- **Dove vive**: `src/kernel/openings.ts`, `src/kernel/complexpasses.ts` (la muratura e le finestre per funzione), `tools/bricks/aperture.ts`, `universe/models/` (`opening-<ambientazione>-<tipo>.xml`), `lab/scripts/catena-aperture.ts`
- **Da non usare**: «porta» per il modello (la porta è il vano della planimetria, `PlanDoor`), «serramento», «infisso»
- **Fermo**: la classe `opening` e i valori dei tag (`OPENING_TYPES`, `OPENING_LIGHTS`, `OPENING_HOWS`, `OPENING_STUFF`), su disco in `models/index.json`.

### Porta vera
- **Inglese**: `DoorLeaf`, `doorOpen`, `withDoor`, `doorGround`, `DoorKeeper`, `freeAsWay`, `floorAsWay`, `modelDoorBoxes`, `DOOR_ACTION`
- **Definizione**: la porta di un complesso la cui anta si apre e si chiude: l'anta esce dalla griglia della forma, che la porta a parte nei suoi due stati (chiusa nel vano, aperta nella stanza); l'istanza tiene solo le porte che non stanno come dice la regola (chiuse le porte di casa, fra le stanze, delle terrazze e dei box; aperti di giorno portoni e botteghe, chiusi di notte; una porta dell'ora girata vale per la sua metà del giorno). La gira il viandante con `E`, la apre e la richiude dietro di sé una persona sulla sua via (anche la porta di una casa dello Scultore, con le sue azioni), la gira il portinaio all'alba e al tramonto; mai su chi sta dove l'anta va. La via delle persone le vede tutte aperte.
- **Dove vive**: `src/kernel/doors.ts`, `src/kernel/kernel.ts` (`setComplexDoor`, `porterTick`, `doorsTick`, `useDoorAt`, `wayGroundOf`), `src/render/leaves.ts`, `src/session/server.ts` (`LIMITS.doorRate`)
- **Da non usare**: «porta automatica», «serratura» (non c'è: si apre senza chiave), «stato della porta» per il vano della planimetria (`PlanDoor`)
- **Fermo**: `state.json → doors` e `FormView.doors` (le chiavi `colonna,riga,piano,lato`, `@metà` del giorno per una porta dell'ora), l'azione `_door` di `tile`.

### Rientro sicuro
- **Inglese**: `safeReturn`, `nearestFree`, `SafeWorld`, `SAFE_RETURN`, `safeReturnWanderer`
- **Definizione**: riportare un corpo sul libero più vicino quando il posto dov'era è cambiato mentre era via (un complesso rifatto sulla planimetria ha un muro lì): resta dov'è se è libero; se no va sul posto libero più vicino del suo piano; un viandante, se vicino non ce n'è, sulla casella più vicina della rete del suo luogo, poi dei luoghi accanto, l'origine in fondo. Vale per i viandanti, per le cose spostate da un viandante, per quelle messe da un modulo e per quelle posate sui mobili; le persone si posano a ogni caricamento sui pavimenti di oggi. Vale anche quando a cambiare è la forma di una cosa sotto chi le sta dentro (una porta che si chiude, T775): lì per i viandanti e per le persone (`freeBodies`).
- **Dove vive**: `src/kernel/safereturn.ts`, `src/kernel/kernel.ts` (`safeReturnWanderer`, `safeReturnThings`, `safeReturnIn`, `safeReturnAround`)
- **Da non usare**: «rientro» da solo (è `inset`, l'aspetto della cima di un terreno), «teletrasporto», «respawn»
- **Fermo**: nessuno (non scrive niente di suo: la posizione salvata è quella di sempre).

### Ambientazione del mondo
- **Inglese**: `setting`, `setSetting`, `settingFor0_13`, `isSettingName`, `THEME_SETTINGS`
- **Definizione**: di quale set strutturale sono i complessi di un universo (`aurora`, `neapolis`, `steampunk`: il `setting` del set, `bricks.<ambientazione>`), detta una volta in `universe.json → setting`: la scrive la Genesi coi complessi per un tema dell’elenco, la migrazione 0.12 → 0.13 per un universo di prima dal suo nome o dal titolo del suo tema, e la sceglie il master; il kernel la legge prima del nome e del testo del tema (`complexModuleOf`) (T620, ADR-0310). Con gli stessi nomi un impianto, un ipogeo e un ambiente del seme dicono per quali mondi sono (`EnvironmentDef.setting`, `settingsOf`, `environmentFor`, T780, ADR-0446).
- **Dove vive**: `src/kernel/complex.ts`, `src/kernel/migrations.ts`, `src/kernel/kernel.ts`, `src/kernel/themes.ts`
- **Da non usare**: «tema» (il testo della Genesi, `prompts/theme.md`), «stile» (della guida dell’Artista)
- **Fermo**: `universe.json → setting`, i `setting` dei set del seme.

### Tipologia
- **Inglese**: `TypologySpec`, `TypologyPalette`, `TypologyRooms`, `typologiesErrors`, `typologyErrors`, `WINDOW_KINDS`, `STAIRWELLS`, `PLINTHS`
- **Definizione**: ciò che un edificio di un complesso sceglie una volta, prima dell'onda: a che cosa serve (`use`, la funzione delle sue stanze), la tavolozza, le finestre, il ritmo delle campate, i balconi, i marcapiani, la cornice, lo zoccolo (anche il pian terreno tutto di mattoni, `brick`), il pian terreno, il tetto, il graticcio, la grana del muro; dal T593 anche come si vede da fuori la tromba delle scale (`stairwell`: le finestre delle stanze, una feritoia vetrata a ogni piano, nessuna), se le sue stanze prendono il soppalco (`mezzanine`) e le funzioni delle sue stanze (`rooms`, al pian terreno e sopra, la più grande prima); dal T616 gli ornamenti (orologio, ingranaggi, tubi di rame, ciminiere di ferro, la lanterna sulla cupola) e il vetro delle finestre (`palette.glass`). È un dato del modulo accanto al set (`typologies`), letto dai due passi, tenuto dal kernel alla coerenza della quinta prova: i dati (`typologyErrors`, nel validatore dei moduli) e la prova misurata (`proveTypology`) (T568, T592, T593).
- **Dove vive**: `src/kernel/complex.ts`, `tools/bricks/massings.ts`
- **Da non usare**: «archetipo» (del personaggio), «stile» (della guida dell'Artista), «tipo» da solo
- **Fermo**: `typologies` dei manifest e i loro campi.

### Quartiere di una regione
- **Inglese**: `QuarterSpec`, `quartersErrors`, `quarterOf`, `quarterTypologies`, `wearableTypologies`, `chooseQuarter`, `ruleQuarter`, `complexSeed`, `quartersOfBand`, `bandQuarterRule`
- **Definizione**: la concentrazione dei complessi di una regione (D10 A di T568): un dato del modulo dei complessi (`quarters`) col nome, ciò che il mondo lo chiama, i pesi delle masse (quanto spesso ognuna sta in un luogo della regione), quelli delle tipologie (quanto spesso ognuna veste un edificio, fra quelle che la sua massa veste) e le quote delle varianti dei vani; il Cartografo lo sceglie per una regione la prima volta che un suo luogo è un complesso, fra quelli del modulo o scrivendone uno nuovo con ciò che deve crescere, e l'atlante lo tiene; scritto, non cambia più. In un quartiere ogni edificio come si vede tira la sua tipologia, mai la stessa di un vicino se ce n'è un'altra (T595, ADR-0302). In un mondo coi pianeti un quartiere è di una **fascia** (`band`): le città di un pianeta tirano solo i suoi, il primo scritto per il pianeta quando un suo luogo è il primo complesso, dal Cartografo o, coi modelli locali, dalla regola del kernel (un quartiere della terra coi pesi tirati di nuovo dal seme del pianeta); mai uno della terra o di un altro pianeta (T597, ADR-0307).
- **Dove vive**: `src/kernel/complex.ts`, `src/kernel/agents/quarters.ts`, `src/kernel/kernel.ts`, `tools/bricks/massings.ts`
- **Da non usare**: «concentrazione» come nome nel codice, «distretto», «rione» per il concetto (è un nome del mondo)
- **Fermo**: `quarters` dei manifest e i loro campi (`name`, `concept`, `massings`, `typologies`, `variants`, `band`), `Region.quarter` dell'atlante, `structures[].quarter` dei piani, gli id `complex-<ambientazione>-<massa>.<quartiere>`.

### Grande opera di una terra
- **Inglese**: `QuarterSpec`, `EnvironmentDef`, `greatWorkOf`, `greatWorks`, `greatQuarter`, `greatGround`, `greatBlock`, `greatStands`, `GREAT_FEET`, `leadingRole`, `mergeWorks`, `workOf`, `WorkPremise`, `workPremises`, `greatAsked`, `greatSeat`, `greatRoles`, `assembleWork`, `proveWorkSteps`, `writeWork`
- **Definizione**: ciò che una terra ha una volta sola perché lo chiede per intero (T837, ADR-0452): il castello di una regione che vuole una difesa. È un quartiere dei complessi con un **ruolo** (`role`, l'asse delle distribuzioni), che nessun abitato tira. La chiede un campo e mai un nome: l'ambiente che dichiara quel ruolo, la distribuzione che ne è guidata, la regione che nomina il quartiere. Sta sul luogo più vicino al mezzo della regione, o della contrada fuori dalle regioni, che il suolo regge, prima su un blocco e poi sul lotto di un luogo, e nessun altro ne prende il suolo (`greatStands`); gli altri luoghi sono la **sua terra** (`ChunkPlan.land`), senza il disegno a caselle dell'ambiente, con le case ai suoi piedi (un abitato tiene il suo). Dove il set non ne ha una di quel ruolo e le **premesse** dell'autore lo dicono, la scrive l'Architetto (T846, ADR-0462).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/complex.ts`, `src/kernel/distributions.ts`, `src/kernel/universes.ts`, `src/kernel/workgenesis.ts`, `src/kernel/agents/works.ts`
- **Da non usare**: «monumento» (è una classe di modelli), «impianto» (sta su più lotti, una volta per mondo), «quartiere» da solo per l'opera
- **Fermo**: `quarters[].role`, `quarters[].beside`, `quarters[].land` e `workPremises` dei manifest dei complessi, `layouts[].role` degli ambienti, `land` dei piani, la chiave `land:ward:<i>,<j>` della riserva dei nomi.

### Cinta
- **Inglese**: `TypologySpec`, `walk`, `entry`, `outerGround`, `wings`, `looks`, `lookAt`, `namedBuildings`
- **Definizione**: un edificio di un complesso che chiude una corte (`walk`, T837, ADR-0452): profondo un vano, col tetto che è una via sola, il **camminatoio**, da una scala a chiocciola all'altra e su dalla corte; ci si entra solo da dentro la porta (`entry: 'court'`). Le torri e la porta sono le sue **ali** (`wings`): colonne con un'altra tipologia, un edificio solo. Nessuno la conta fra gli edifici in cui si vive.
- **Dove vive**: `src/kernel/complex.ts`, `src/kernel/complexplan.ts`, `src/kernel/planfabric.ts`
- **Da non usare**: «muro» (ne è un lato), «recinto» (è il bordo di un giardino), «cortina» per l'intera cinta (è il tratto fra due torri)
- **Fermo**: `walk`, `entry`, `relief`, `parapet`, `cellar` delle tipologie, `typologies`, `wings` e `props` delle masse nei manifest.

### Scala a chiocciola
- **Inglese**: `WINDING`, `fronts`, `frontOf`
- **Definizione**: la tromba delle scale di una torre, in un vano solo (T837): il pianerottolo nella metà davanti, la rampa che gira attorno al suo nocciolo in quella dietro, la cima col pozzo e i parapetti (i tasselli `chiocciola-*` di `aurora`). Le lettere della massa sono `i` a terra, `I` a ogni piano, `W` la piattaforma; guarda dal lato che lascia fuori meno (`frontOf`), lo stesso a tutti i piani.
- **Dove vive**: `src/kernel/planfabric.ts`, `src/kernel/complexplan.ts`, `tools/bricks/builders.ts`
- **Da non usare**: «tromba delle scale» per questa (è il nucleo di due vani), «elicoidale»
- **Fermo**: le lettere `i`, `I`, `W` nei `roles` dei tasselli.

### Merlo
- **Inglese**: `MERLONS`, `merlonAt`, `layMerlons`, `layRelief`, `parapet`, `relief`
- **Definizione**: i denti sopra il parapetto di ciò che difende (T837): un passo del kernel sui voxel di un complesso, dopo i tetti, dove la tipologia dice `parapet: 'merlons'`: il parapetto del tassello esce di due voxel su una fila di **beccatelli** e porta un merlo ogni otto voxel, a passo da un vano all'altro e attorno agli spigoli. Con lui lo sbalzo delle torri (`relief`) e la **feritoia** (la finestra `slit`, delle facciate). Mai su un edificio in cui si vive e basta.
- **Dove vive**: `src/kernel/battlements.ts`, `src/kernel/complexpasses.ts`
- **Da non usare**: «merlatura» per un merlo solo (è la fila), `part-battlements` per questi (è la parte dello Scultore)
- **Fermo**: `merlons` e `slit` nei manifest.

### Sala della stazione
- **Inglese**: `MassingSpec`, `MassingBody`, `MASSING_BODIES`, `complexDrawn`
- **Definizione**: il complesso di un luogo di una stazione del vuoto (D11 A di T568): la massa `station` del modulo dei complessi (`body: station`, sul lotto di un luogo), una sala di due piani con la tromba delle scale dentro e la **cupola** per tetto, i moduli bassi dello scafo accanto dove l'ambientazione lascia un edificio di un piano, staccati, e le **passerelle** che da un edificio vanno dritte al bordo del lotto, sul pavimento della stazione. Sta solo su un luogo tutto di pavimento di una stazione, e lì solo una massa di stazione; mai su un asteroide, mai alla partenza (T597, ADR-0307).
- **Dove vive**: `src/kernel/complex.ts`, `src/kernel/kernel.ts`, `tools/bricks/massings.ts`
- **Da non usare**: «molo» o «attracco» per le passerelle (l'approdo della capsula è un'altra cosa, sul bordo della stazione), «base»
- **Fermo**: `body` delle `massings` dei manifest, la massa `station` e le tipologie `stazione-cupola` e `stazione-modulo` del seme.

### Cupola
- **Inglese**: `domeXml`, `DOME`, `ROOF_SHAPES`
- **Definizione**: il tetto di una tipologia (`roof: dome`) che il passo dei tetti alza sull'ellisse dentro il contorno della cima di un edificio: il tamburo dritto, poi il guscio che si chiude, ripido in basso e più piatto in cima, a fasce dei due colori del tetto; il solaio attorno resta un solaio. Un programma MarkovJunior del kernel come gli altri tetti (T597, ADR-0307); in cima, se la tipologia la chiede, la lanterna (T616).
- **Dove vive**: `src/kernel/complexpasses.ts`, `src/kernel/complex.ts`
- **Da non usare**: «volta» (è dentro), «calotta»
- **Fermo**: il valore `dome` di `roof` nelle `typologies`.

### Ornamento di una facciata
- **Inglese**: `clockOf`, `drawClock`, `layGears`, `layPipes`, `ORNAMENTS`, `FacadeRun`, `Dial`
- **Definizione**: ciò che una tipologia può avere sulle facciate oltre a finestre, cornici e insegne, solo aspetto (la Londra vittoriana di orichalcum): il **quadrante d'orologio** sull'ultimo piano di ogni facciata, sull'asse della campata di mezzo al posto della sua finestra, di vetro opalino nel muro con la ghiera e le lancette (`clock`); gli **ingranaggi** e i volani d'ottone sullo spigolo fra due campate (`gears`); i **tubi di rame** che escono dal muro fra due finestre, salgono un piano davanti alla facciata e rientrano (`pipes`). Il passo delle facciate li dispone dove il muro è intero e mai al pian terreno, davanti a un pavimento dove sta un corpo o sopra una porta (T616, ADR-0318).
- **Dove vive**: `src/kernel/complexpasses.ts`, `src/kernel/complex.ts`, `tools/bricks/massings.ts`
- **Da non usare**: «decorazione» (di un oggetto, `decoration`), «prop» (le cose dei tasselli), «pluviale» per il tubo di rame (è il discendente agli angoli)
- **Fermo**: `clock`, `gears`, `pipes` delle `typologies`.

### Ciminiera di ferro
- **Inglese**: `STACK`, `RoofRun`
- **Definizione**: la ciminiera alta e tonda di un'officina che il passo dei tetti fa crescere attraverso un tetto a falde o a padiglione, ben sopra il colmo, con un anello di rame ogni cinque voxel e l'orlo in cima (`stacks`, da 0 a 3, mai su una cupola), sui vani più lontani dalle gronde dopo i comignoli; solo aspetto (T616, ADR-0318). Sui terrazzi dello steampunk c'è anche il tassello `tetto-stack`.
- **Dove vive**: `src/kernel/complexpasses.ts`, `src/kernel/complex.ts`
- **Da non usare**: «comignolo» (quello di mattoni, `chimneys`), «camino»
- **Fermo**: `stacks` delle `typologies`.

### Lanterna della cupola
- **Inglese**: `crownLantern`, `LANTERN`
- **Definizione**: in cima alla cupola di una tipologia che la chiede (`lantern`, solo con `roof: dome`), sulla corona che il programma della cupola lascia: il tamburo di montanti d'ottone e vetri, il cappello, il pinnacolo e il pomo; solo aspetto (T616, ADR-0318).
- **Dove vive**: `src/kernel/complexpasses.ts`
- **Da non usare**: «lucernario» (quello di un terrazzo, il prop `skylight`), «cupolino»
- **Fermo**: `lantern` delle `typologies`.

### Vetro di una tipologia
- **Inglese**: `TypologyPalette`, `GLASS_COLOUR`
- **Definizione**: il colore del vetro delle finestre di una tipologia (`palette.glass`, facoltativo; la luce calda delle finestre della Londra vittoriana), al posto del vetro che i complessi condividono; il suo nome resta «vetro», così la coerenza delle facciate legge ancora le finestre, e non è una sfumatura del muro (T616, ADR-0318).
- **Dove vive**: `src/kernel/complex.ts`, `src/kernel/complexpasses.ts`
- **Da non usare**: «luce» per il colore (la luce è un componente), «vetrata» (la finestra `glazing`)
- **Fermo**: `palette.glass` delle `typologies`.

### Variante di un vano
- **Inglese**: `variantOf`, `VARIANT_FAMILIES`, `variantProblems`, `wearVariants`, `writeBrick`, `variantBase`
- **Definizione**: un tassello con cui il set cresce col mondo (D11 di T568): lo stesso vano di un tassello di un vano solo di strada, cortile o terrazzo con un altro aspetto, le facce del suo tassello e il cammino del kernel che lo attraversa; l'onda non la vede (la struttura di un complesso non cambia mai), e dopo l'onda la indossano, per la loro quota, solo i complessi di un quartiere che la nomina. La scrive l'Architetto quando una regione la chiede (T595, ADR-0302).
- **Dove vive**: `src/kernel/bricks.ts`, `src/kernel/complex.ts`, `src/kernel/agents/quarters.ts`
- **Da non usare**: «tassello nuovo» per la variante, «skin», «vestito»
- **Fermo**: `variantOf` dei tasselli nei manifest.

### Prova di una tipologia
- **Inglese**: `proveTypology`, `probeXml`, `PROBE_MASSING`, `TypologyProof`, `TYPOLOGY_COHERENCE`
- **Definizione**: il controllo misurato di una tipologia: un edificio solo di 4 × 3 vani e tre piani sul lotto di un luogo, con la tromba delle scale su un lato, fatto dai passi del complesso nel set del suo modulo e misurato con la coerenza delle facciate; regge se le finestre stanno una sopra l'altra, le campate a ritmo, i lati hanno un'apertura e forme e colori restano entro `TYPOLOGY_COHERENCE` (T593).
- **Dove vive**: `src/kernel/complex.ts`
- **Da non usare**: «test della tipologia», «sonda» nei testi

### Coerenza delle facciate
- **Inglese**: `facadeCoherence`, `Coherence`, `CoherenceOptions`
- **Definizione**: ciò che l'occhio legge come «un edificio», in numeri, sui voxel di un complesso prima dello stiramento: le finestre una sopra l'altra (`aligned`), le campate di una fila allo stesso passo (`rhythm`), i lati con un'apertura (`filled`), le forme di finestra (`shapes`) e i colori (`colours`) di un edificio; dalla quinta prova (T568) nel kernel (T593).
- **Dove vive**: `src/kernel/coherence.ts`
- **Da non usare**: «consistenza»

### Programma della massa
- **Inglese**: `MassingSpec`, `massingsErrors`, `runMassing`, `preparedGround`, `massingFor`, `FIRST_BUILDING_SYMBOL`, `GROUND_BAYS`
- **Definizione**: il programma MarkovJunior di un modulo che scrive la massa di un complesso sulla griglia di vani che il kernel prepara (l'anello del lotto, la croce di strade di un blocco), col **livello degli edifici** in cima: ogni colonna di un edificio tiene il simbolo `#100 + 4k + h`, la tipologia k, tirato una volta dal programma stesso (la scelta); nel modulo accanto al set (`massings`, i programmi in `massings/`), su un terreno, il lotto di un luogo o di un blocco (T568, T592).
- **Dove vive**: `src/kernel/complex.ts`, `universe/modules/bricks.neapolis/massings/`, `tools/bricks/massings.ts`
- **Da non usare**: «distribuzione della massa» per il programma
- **Fermo**: `massings` dei manifest (`name`, `concept`, `ground`, `program`, `layers`, `weight`, `flow`).

### Ricucitura
- **Inglese**: `stitch`, `wantedBay`, `fabricSources`, `weave`
- **Definizione**: ciò che il kernel fa dopo l'onda di un complesso: dove un vano che la regola 10 vuole (stanze, corridoi, scale, la tromba delle scale, i terrazzi) non si raggiunge e uno raggiunto gli sta accanto, i due vani sono vestiti di nuovo con motivi che le loro maschere permettono, con un passaggio fra loro; le maschere tengono i muri di confine (T543, T568, nel kernel con T592).
- **Dove vive**: `src/kernel/complex.ts`
- **Da non usare**: «riparazione» (è dell'Ingegnere sul codice che fallisce)
- **Fermo**: nessuno.

### Vestizione delle facciate
- **Inglese**: `dressFacades`, `FACADE_XML`, `FacadeRun`
- **Definizione**: il passo sopra la massa che impagina e disegna le facciate di un complesso: il kernel gli assi delle finestre dal ritmo delle campate (gli stessi a ogni piano), i piani dei balconi, i marcapiani, la cornice, lo zoccolo, i pluviali, le insegne, il graticcio, le lame; un programma MarkovJunior del kernel, uno per ogni ambientazione, li disegna su un foglio con tutte le facciate, rimesse poi nella tavolozza del loro edificio (T568, T592).
- **Dove vive**: `src/kernel/complexpasses.ts`
- **Da non usare**: «vestizione» da sola (la `map` di T557), «veste» (del sito)
- **Fermo**: nessuno.

### Passo dei tetti
- **Inglese**: `roofComplex`, `roofPlans`, `roofXml`, `RoofPlan`, `ROOF_KINDS`
- **Definizione**: il passo che alza i tetti di un complesso sul contorno della massa: una terrazza resta solo dove una scala arriva (D7 di T568), gli altri tetti a padiglione o a falde con la pendenza, i comignoli e gli abbaini della tipologia; un programma MarkovJunior del kernel per tipo e pendenza (T568, T592).
- **Dove vive**: `src/kernel/complexpasses.ts`
- **Da non usare**: «copertura» (è dei terreni)
- **Fermo**: nessuno.

### Altezza dei piani
- **Inglese**: `stretchVoxels`, `stretchedHeight`, `complexStorey`, `STOREY_RANGE`
- **Definizione**: l'altezza di un piano dei complessi di un universo, in voxel a 16 per casella, la stessa per tutti i suoi edifici (D3 di T568): i tasselli sono scritti a 32 e il kernel stira i voxel del complesso fino a lei, dentro le celle del mondo (un blocco di cinque strati al più a 34); il set si collauda anche a quell'altezza (T592).
- **Dove vive**: `src/kernel/bricks.ts`, `src/kernel/complex.ts`, `src/kernel/brickproof.ts`
- **Da non usare**: «interpiano»
- **Fermo**: `bricks.storey` dei manifest.

### Collaudo del seme
- **Inglese**: `proveComplex`, `ComplexProof`, `COMPLEX_RETRIES`, `nextComplexSeed`
- **Definizione**: la prova di un complesso col cammino del kernel sui voxel finali, coi tetti e le facciate, da fuori: ogni vano che il grafo delle facce raggiunge lo raggiunge il cammino, e ogni stanza di un pian terreno si raggiunge; un seme che ne lascia fuori una, o la cui onda non si chiude, passa al seguente (per conto, mai per orologio, fino a otto: T617, ADR-0309), e se nessuno regge si tiene il migliore coi suoi problemi (D8 di T568, T592); se nessuno si tesse, la mancanza della massa.
- **Dove vive**: `src/kernel/complex.ts`
- **Da non usare**: «collaudo» da solo (è del set)
- **Fermo**: nessuno.

### Vani in contrasto
- **Inglese**: `waveWhy`, `WaveWhy`, `WaveConflict`, `WAVE_WHY`, `waveWhyText`
- **Definizione**: i vani di una massa i cui divieti (le maschere) contraddicono l'onda del set prima della prima osservazione, nessuno superfluo: il kernel li trova nella scatola più piccola attorno al vano che si svuota per primo, togliendo i divieti a blocchi che si dimezzano (il filtro per eliminazione), e li dice all'Architetto col tassello che più si avvicina a starci, i lati e le facce che non si accordano e le lettere che il set metterebbe lì; solo nel collaudo di una massa, entro i suoi tetti (T618, ADR-0315).
- **Dove vive**: `src/kernel/wavewhy.ts`
- **Da non usare**: «colpevoli»
- **Fermo**: nessuno.

### Regole dei tasselli sulle lettere
- **Inglese**: `bayErrors`, `stairFeetOf`, `turretErrors`
- **Definizione**: ciò che l'onda del set non può mai chiudere, letto sulle lettere di una massa prima dell'onda, vano per vano, uguale nei tre set del seme: la porta del pianerottolo (`q` `k` `j`, e del torrino `T`) sta solo sul lato opposto alla rampa, e lì non c'è aria (se non dove una scala esterna del set può stare sotto), una rampa né un altro edificio; ogni stanza ha da dove entrare; sopra una stanza, un portico e la cima del nucleo un solaio, e il nucleo sale coi suoi segmenti. Nel collaudo di una massa che si tesse, su ogni seme di prova; il motivo torna all'Architetto (T596, T634, ADR-0320).
- **Dove vive**: `src/kernel/massing.ts`
- **Da non usare**: «vincoli» da solo
- **Fermo**: nessuno.

### Composizione
- **Inglese**: `Composition`, `compositionOf`, `varietyError`, `MIN_PART`
- **Definizione**: ciò che una struttura contiene a una taglia, contato in parti (i pezzi di una lettera di almeno `MIN_PART` voxel) e tipi di parti (le lettere): a una taglia più grande lo stesso programma deve contenere di più, «ciò che entra» (ADR-0179).
- **Dove vive**: `src/mj/check.ts`, `src/kernel/agents/sculptor.ts`
- **Da non usare**: «varietà delle parti» per il dato (è il controllo)
- **Fermo**: nessuno.

### Cantina
- **Inglese**: `cellar`, `cellarOf`, `cellarVoxels`, `sunk`, `restsAt`, `cellarHeight`, `cellarFor`, `hasCellar`, `cellarOfRequest`, `cellarStoreys`, `cellarPoints`, `cellarLots`, `solidAtGround`, `part-cellar`
- **Definizione**: la parte di una struttura sotto il suolo, con il buco nel terreno (`Form.hole`). La chiede il Cartografo (`structures[].cellar`), la scava lo Scultore con la parte del seme `part-cellar` (T417); non è un piano (`reachableStoreys` non la conta, ADR-0162).
- **Dove vive**: `src/kernel/forms.ts`, `src/kernel/kernel.ts`, `src/kernel/agents/cartography.ts`, `src/kernel/agents/sculptor.ts`, `src/kernel/modeldirector.ts`, `universe/models/part-cellar.xml`
- **Da non usare**: `sottoOf`, «seminterrato» per la cantina di una struttura (è l'edificio della corona, T52c)
- **Fermo**: `cellar` nelle voci dei modelli (`sotto` prima del contratto 0.4), nel piano (`structures[].cellar`) e nel componente `structure`.

### Sotto (dove di una cosa)
- **Inglese**: `under` (`Where`)
- **Definizione**: il quarto «dove» di una cosa di un piano (T417, ADR-0091 punto 4): sul pavimento della cantina di una struttura del piano che ne ha una; senza, dentro.
- **Dove vive**: `src/kernel/agents/cartography.ts`, `src/kernel/kernel.ts` (`placementsOf`, `placeInside`), `src/kernel/validator.ts`
- **Da non usare**: `sotto` sul disco o sul filo (lo si legge, si scrive `under`)
- **Fermo**: `under` in `objects[].where` e `fresh[].where` dei piani; il componente `below` (`{z}`, l’altezza del pavimento della cantina, sul filo fra le `ENTITY_PARTS`).

### Taglio sotto terra
- **Inglese**: `underground`, `Underground`, `cutDisc`, `inCutDisc`, `towardsCamera`, `buildCut`, `CUT_EARTH`, `dimAt`, `strataSide`
- **Definizione**: ciò che si vede quando si sta in una cantina (il pavimento più di un gradino sotto il suolo): in un disco di caselle attorno al viandante (raggio 6, 3 caselle più lungo verso la camera) non si disegna ciò che sta più di 1,15 caselle sopra il suo pavimento, terreno, strutture e cose; le colonne tagliate hanno un tappo all'altezza del taglio, del colore dello strato a cui arrivano, i fianchi attorno al disco sono a bande di strati (T418), e il sole e il cielo si attenuano con la profondità (ADR-0091 punto 6, T416).
- **Dove vive**: `src/kernel/underground.ts`, `src/kernel/kernel.ts`, `src/render/terrain.ts`, `src/render/materials.ts`, `src/render/renderer.ts`
- **Da non usare**: «clipping», «scavo» (il kernel non scava)
- **Fermo**: nessuno (nulla su disco né sul filo: ogni client lo calcola da sé).

### Taglio verso la camera
- **Inglese**: `cameraCut`, `cameraCutAt`, `hiddenFromCamera`, `CameraLine`, `CAMERA_AIM`, `Cut` (`around`), `cutBack` (`cutBackOf`)
- **Definizione**: ciò che si vede quando il terreno davanti copre il viandante dalla camera 3/4 (col rilievo vero: un dirupo, una terrazza, la parete di una gola): il disco del taglio sotto terra all'altezza della sua testa, solo dal lato della camera (le caselle dietro la sua riga restano intere), con i tappi e le bande degli strati; si accende quando la linea dal mezzo del corpo alla camera passa sotto la cima di una colonna, fin dove la camera sta e mai oltre il disco (T476, ADR-0257, la riga 3 di T459).
- **Dove vive**: `src/kernel/underground.ts`, `src/kernel/kernel.ts`, `src/render/renderer.ts`, `src/render/materials.ts`, `src/render/terrain.ts`
- **Da non usare**: «occlusione», «trasparenza» (non si vede attraverso: si toglie), «taglio della camera» (la camera non si taglia)
- **Fermo**: nessuno (nulla su disco né sul filo: ogni client lo calcola da sé).

### Strato
- **Inglese**: `stratum`, `strata`, `SEED_STRATA`, `strataPalette`, `draftStrata`, `readStrata`, `stratumAt`, `stratumInfoAt`, `strataOf`, `strataRowsAt`, `STRATA_DEPTH`, `STRATA_DEPTH_BEFORE`, `strataDepth`, `strataDepthOf`, `stratumKey`, `sameStratum`, `strataSummary`, `summarizePlaceStrata`, `sampleLotStrata`, `dominantCellarStratum`, `lotStrataAt`, `cellarStratumAt`, `world.stratum_at`, `SculptRequest.strata`, `InteriorRule.stratum`, `FormComp.stratum` (e `strata` in `GraphChunk`, `stratum` in `FormView`)
- **Definizione**: ciò che sta sotto una casella, una riga per casella di profondità (6 in un piano nuovo, che lo dice con `strataDepth`; 4 in uno di prima): un terreno con `layer: 'stratum'` fra gli `strata` del generatore (terra, argilla, sabbia compatta, fango, roccia viva, falda, vena, radici nel seme; alla Genesi il Cartografo scrive quelli del mondo), scelto dal programma degli strati dell'ambiente e, dove non decide, per colonna dalla bozza degli strati (il bioma della bozza procedurale e un hash della casella e del seme). Si vede nei tagli sotto terra (ADR-0091 punto 5, T418, T478) e lo leggono Lua (`world.stratum_at`), il Narratore (`GraphChunk.strata` / `focus`, `worldFacts.sotto`), lo Scultore Architetto (`SculptRequest.strata`) e lo Scenografo (`InteriorRule.stratum`, `FormComp.stratum`, T479, ADR-0253).
- **Dove vive**: `src/kernel/strata.ts`, `src/kernel/kernel.ts`, `src/kernel/graph.ts`, `src/kernel/furnish.ts`, `src/kernel/forms.ts`, `src/kernel/agents/sculptor.ts`, `src/kernel/agents/scenographer.ts`, `src/render/terrain.ts`, `universe/modules/world.terrain/manifest.json`
- **Da non usare**: «strato» per `TerrainDef.layer` in generale (è il tipo di disegno di un terreno: `ground`, `wall`…; uno strato del terreno è `stratum`), `sottosuolo` (è il programma degli strati), `layer` per uno strato sotto terra
- **Fermo**: `strata` nei manifest dei generatori, nel piano (`maps/`, `ChunkPlan.strata`, `ChunkPlan.strataDepth`), nel grafo (`GraphChunk.strata`) e sul filo (`ChunkView.strata`); `stratum` in `TerrainLayer`, `InteriorRule.stratum` (`models/index.json`) e `FormView.stratum`; `world.stratum_at` in Lua.

### Programma degli strati
- **Inglese**: `EnvironmentDef.strata`, `programStrata`, `runStrata`, `strataProgramErrors`, `STRATA_LIMITS`, `STRATA_EXAMPLE`, `genesis.strata`, `designStrata`, `ownStrata`
- **Definizione**: il programma MarkovJunior in 3D di un ambiente che dice che cosa sta sotto che cosa nei suoi luoghi: in cima la superficie, il codice della bozza procedurale di ogni colonna, sotto la terra ancora da decidere (il primo valore); solo regole e il loro ordine, con una simmetria che tiene l'alto e il basso (`symmetry="(xy)"`); dove non scrive uno strato vale la bozza degli strati. Lo prova il validatore sulle bozze di prova; lo scrive il Cartografo alla Genesi coi terreni degli strati del mondo (T478, ADR-0249).
- **Dove vive**: `src/kernel/strata.ts`, `src/kernel/agents/genesis.ts`, `src/kernel/validator.ts`, `src/kernel/kernel.ts`, `universe/modules/world.layouts/manifest.json`
- **Da non usare**: `sottosuolo` (il nome del progetto in ADR-0091), «programma del sottosuolo», «layout degli strati» (il layout è la pianta)
- **Fermo**: `strata` negli ambienti dei manifest (`layouts.<id>.strata`), `genesis.strata`.

### Dispositivo
- **Inglese**: `device`, `DEVICE_MARGIN`, `DEVICE_SLOTS`
- **Definizione**: ciò che sta al centro di un piano terra dello studio: vetrina, grafo, tavolo, banco.
- **Dove vive**: `src/kernel/corona.ts`
- **Da non usare**: nessuno

### Vetrina
- **Inglese**: `showcase`, `SHOWCASES`, `stepShowcase`, `showcaseOf`
- **Definizione**: il dispositivo che mostra uno per uno i contenuti di un edificio: schermo, silos, stampante, plastico.
- **Dove vive**: `src/kernel/corona.ts`
- **Da non usare**: nessuno

## Le cose del mondo

### Entità
- **Inglese**: `entity`, `ecs`, `EntityView`, `ENTITY_PARTS`, `Entities`
- **Definizione**: qualunque cosa nel mondo: un id con i suoi componenti.
- **Dove vive**: `src/kernel/ecs.ts`
- **Da non usare**: `thing`, `ThingView`, `THING_PARTS`, `Things`, `cosa` (come termine tecnico; nel testo comune «cosa» resta una parola italiana)
- **Fermo**: `ecs.*` di Lua, `entita` e `cose` del protocollo, `cose` nei prompt del Cartografo.

### Componente
- **Inglese**: `component`, `components`
- **Definizione**: un dato con un nome su un'entità: la logica è stateless, lo stato sta qui.
- **Dove vive**: `src/kernel/ecs.ts`
- **Da non usare**: nessuno
- **Fermo**: i nomi dei componenti (`light`, `goal`, `hand`, `form`…; `luce`, `meta` fino al contratto 0.4).

### Modulo
- **Inglese**: `module`, `Manifest`, `ModuleEntry`, `ModuleKind`
- **Definizione**: un contenuto autosufficiente dell'universo: `manifest.json` e, se serve, `logic.lua`.
- **Dove vive**: `universe/modules/`, `src/kernel/types.ts`
- **Da non usare**: `mod`
- **Fermo**: i valori di `kind` (compreso `player`).

### Magazzino
- **Inglese**: `ModuleStores`, `stores`, `store_get`, `store_set`, `STORE_DIR`
- **Definizione**: ciò che un modulo tiene da un'apertura del mondo all'altra e che non è una casella (un prezzo, un contatore, un tabellone), sotto chiavi semplici, in un file per modulo, con un tetto in byte per modulo e per universo (T245a, ADR-0138). Ogni modulo vede solo il suo; non va mai ai client.
- **Dove vive**: `src/kernel/store.ts`, `world/stores/<modulo>.json`
- **Da non usare**: `store` (nei documenti e nella UI), `deposito` (per il magazzino di un modulo), `memoria del modulo`
- **Fermo**: `world.store_get`, `world.store_set`, la cartella `world/stores/`.

### Sistema
- **Inglese**: `system`
- **Definizione**: un modulo con `update(dt)`, eseguito a ogni tick nell'ordine di `order`.
- **Dove vive**: `src/kernel/kernel.ts`, moduli `sys.*` e `core.*`
- **Da non usare**: nessuno

### Meccanica
- **Inglese**: `mechanic`, `MechanicDraft`, `forgeMechanic`
- **Definizione**: un sistema nato dal Concilio, spesso con un pannello.
- **Dove vive**: `src/kernel/agents/mechanics.ts`, moduli `mech.*`
- **Da non usare**: nessuno

### Pannello
- **Inglese**: `panel`, `UiPanel`, `ModulePanel`, `panelsOf`, `ui.open`, `usePanel`
- **Definizione**: l'interfaccia che un modulo porta nel gioco, dichiarata in `ui` e disegnata dal kernel: quella di una meccanica è una scheda dell'inventario, quella di una cosa (un terminale, una scacchiera) si apre da lei. Davanti a un viandante ce n'è uno alla volta, solo per la sessione; mostra i campi dei componenti di chi guarda (T782, ADR-0430).
- **Dove vive**: `src/kernel/modulepanel.ts`, `src/kernel/kernel.ts`, `src/ui/modulepanel.ts`, `src/ui/inventory.ts`
- **Da non usare**: nessuno (anche i pannelli dello studio si chiamano così: `ui:showcase`)
- **Fermo**: il campo `ui` di un manifest, i messaggi `panel` e `update.panel`, gli eventi `panel:opened` e `panel:closed`.

### Elemento di un pannello
- **Inglese**: `UiElement`, `PANEL_ELEMENTS`, `readElement`, `panelUse`
- **Definizione**: ciò di cui è fatto un pannello, un elenco chiuso: slot, barra, testo, pulsante, etichetta (`label`), elenco (`list`), riga da scrivere (`input`), griglia (`grid`: uno schermo a caratteri, coi colori in due strati, che può sentire i tasti). Ciò che vi si fa arriva a `M.on_ui` (T782, ADR-0430).
- **Dove vive**: `src/kernel/contract.ts`, `src/kernel/modulepanel.ts`, `src/ui/modulepanel.ts`
- **Da non usare**: «widget», «controllo» (è il tasto o il comando del gioco)
- **Fermo**: i valori di `type` e i campi `field`, `cols`, `rows`, `ink`, `paper`, `palette`, `tall`, `keys`.

### Mira
- **Inglese**: `aim`, `Aim`, `readAim`, `input.aim`, `aiming`, `pointed`
- **Definizione**: dove punta un viandante: il punto del terreno sotto il cursore, detto come vettore dal suo corpo in quarti di casella, entro 12 caselle; senza cursore, tre caselle dove guarda. La legge un modulo che dice `aim` nel manifest, mentre è in mano, aperto o al timone. Non è una verità: la dice il client (T783, ADR-0433).
- **Dove vive**: `src/kernel/aim.ts`, `src/kernel/kernel.ts`, `src/session/thin.ts`
- **Da non usare**: «puntamento», «bersaglio» (è ciò che un modulo colpisce)
- **Fermo**: il campo `aim` di un manifest, i campi `aim` e `pressed` del messaggio `keys`.

### Pressione
- **Inglese**: `press`, `input.pressed`, `takePresses`, `pressOf`, `pressTick`
- **Definizione**: un tasto che va giù, contata una volta: vera per un tick, anche se il tasto è già tornato su. Le azioni sono sei (`INPUT_ACTIONS`): le quattro direzioni del mondo, `use` (F) e `alt` (B) (T783, ADR-0433).
- **Dove vive**: `src/kernel/input.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «clic» (è del mouse), «tasto tenuto» (è `held`)
- **Fermo**: i nomi delle sei azioni.

### Linea di vista
- **Inglese**: `line of sight`, `sightLine`, `SightWorld`, `world.los`, `world.cast`, `sees`, `castLine`
- **Definizione**: la retta fra due punti all'altezza degli occhi, e ciò che la ferma: il terreno solido, un dislivello, un'opera, i voxel di una cosa solida; non l'acqua, né ciò che è basso (T783, ADR-0433).
- **Dove vive**: `src/kernel/sight.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «raggio» (è il `radius` di un cerchio)
- **Fermo**: i valori di `hit` (`ground`, `thing`, `edge`).

### Struttura
- **Inglese**: `structure`, `structureAt`, `placeStructure`
- **Definizione**: un'entità che è un modello intero in cui si entra, posata su un lotto di un luogo.
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/forms.ts`
- **Da non usare**: `edificio` (nel mondo: è dello studio), `building` (idem)
- **Fermo**: il componente `structure` (`struttura` fino al contratto 0.4), `strutture`, `struttura-<concetto>`, la classe `struttura`.

### Libreria del mondo
- **Inglese**: `library`, `libraryIndex`, `reusableStructures`
- **Definizione**: tutto ciò che il Concilio scrive una volta e il mondo usa molte: gli ambienti e i terreni, i moduli, gli oggetti e le ricette, i programmi dei modelli (`models/`, la libreria in senso stretto), i set, le masse, le tipologie e i quartieri, le regole degli interni, i programmi dei mestieri, i suoni, le rune. La scrive l'IA, alla Genesi e arricchendola; ogni luogo lo compone il kernel dalla libreria col seme del luogo, uguale online e offline, e dove una voce manca il dettaglio non si genera: è la direzione di ADR-0342, e le riserve, le distribuzioni e le promesse entrano qui coi task della sua catena (`docs/design/mondo-dalla-libreria.md`).
- **Dove vive**: `universes/<nome>/` (i suoi `modules/`, `models/` e `world/`), `src/kernel/reuse.ts`, `src/kernel/agents/sculptor.ts`
- **Da non usare**: nessuno (la «Biblioteca» è l'edificio della corona col leggio e le tavole delle regole; il «catalogo» è l'elenco dei moduli che un piano può posare, o dei mobili dello Scenografo)
- **Fermo**: nessuno (è l'insieme dei file dell'universo, ognuno col suo formato).

### Modello
- **Inglese**: `model`, `ModelInfo`, `maxModels`
- **Definizione**: una voce della libreria `models/`: un programma per tipo di cosa, con la sua classe e taglia.
- **Dove vive**: `src/kernel/forms.ts`, `src/kernel/modeldirector.ts`, `models/` dell'universo
- **Da non usare**: `modello` (per Gemini: vedi «Modello di IA»)
- **Fermo**: `appearance.model`, `models/index.json`.

### Stella
- **Inglese**: `STAR`, `isStar`, `starPulse`
- **Definizione**: l'aspetto di ciò che non ha un modello suo: il modello generico della classe `object` (`models/object.xml`), una stella a quattro punte nel colore della cosa, che il renderer fa girare e stirare in altezza e larghezza; nell'inventario la sua icona fa lo stesso (ADR-0220).
- **Dove vive**: `universe/models/object.xml`, `src/render/star.ts`, `src/render/entities.ts`, `src/ui/hud.ts`
- **Da non usare**: `pozione`, `sacco` (era l'aspetto di prima)
- **Fermo**: l'id `object` del modello generico.

### Fantasma
- **Inglese**: `ghost`, `ghostModelId`, `readGhostId`, `ghostProgram`, `isGhostModel`, `GHOST_CLASSES`
- **Definizione**: l'aspetto di un edificio (classe `structure` o `building`) che aspetta il suo modello: un blocco ciano semitrasparente delle sue misure, un programma che il kernel scrive dall'id `ghost-<x>-<y>-<z>`; blocca come l'edificio, non si apre, e il modello vero lo sostituisce (ADR-0366).
- **Dove vive**: `src/kernel/forms.ts` (`Forms.resolve`, `ghostTiles`), `src/kernel/kernel.ts` (`lotsOf`)
- **Da non usare**: `prefabbricato`, `segnaposto` (per l'aspetto di ciò che aspetta: era il generico del seme, che resta per ciò che non aspetta niente)
- **Fermo**: il prefisso `ghost-` degli id, che arrivano dal filo.

### Impronta visibile di una struttura
- **Inglese**: `overhangCells`, `StructureBox`, `structureBoxes`
- **Definizione**: le caselle di un luogo che la scatola del modello di un lotto copre, quadrata attorno al mezzo del lotto e larga quanto la scatola della classe alla taglia del piano (la casa comune Grande, 6,25 caselle, su un lotto di 5 × 5 ne sborda di 0,6), tolto il pavimento del lotto: ciò che il piano mette fuori dai lotti la evita, se il luogo ha altro posto. Dal piano e dalle classi, mai dalla libreria: il luogo è lo stesso col fantasma e col modello (ADR-0371).
- **Dove vive**: `src/kernel/overhang.ts`, `src/kernel/kernel.ts` (`placementsOf`, `placeInside`)
- **Da non usare**: `impronta del lotto` (il lotto sono le sue caselle; l'impronta visibile è del modello)

### Casa generica dell'ambientazione
- **Inglese**: `GENERIC_SETTINGS`, `settingGenericId`, `isSettingGeneric`, `genericSettingOf`
- **Definizione**: la casa del seme che veste un edificio che non aspetta niente (un lotto senza struttura in un mondo senza casa comune sua, un modulo di classe edificio senza modello) nell'ambientazione del mondo: `structure-<ambientazione>` sui lotti di 5 e più, `building-<ambientazione>` su quelli piccoli, una casa che si entra; il medievale tiene la Casetta e la Casa a graticcio (ADR-0372).
- **Dove vive**: `src/kernel/forms.ts` (`Forms.resolve`), `tools/generici/`, `universe/models/` (`structure-<ambientazione>.xml`, `building-<ambientazione>.xml`)
- **Da non usare**: `prefabbricato` (è ciò che il mondo è, non un segnaposto)
- **Fermo**: gli id `structure-<ambientazione>` e `building-<ambientazione>` e gli id dei temi della Genesi.

### Programma
- **Inglese**: `program`, `checkProgram`, `repairProgram`
- **Definizione**: il testo MarkovJunior (XML) di un modello o di un ambiente. Come gira lo dice MarkovJunior di mxgmn: dal T500 (la scelta A1 dell'autore) il metro è la **conformità** voxel per voxel all'originale, con lo stesso programma, la stessa griglia di partenza e lo stesso seme (il caso dell'originale si riproduce), misurata contro il C# e contro la sua traduzione riga per riga nel laboratorio (il riferimento, `lab/banco/conformita/`); le differenze di oggi, una per una, in `docs/design/markov-allineamento.md` e `tests/mj-conformita.test.ts`.
- **Dove vive**: `src/mj/`, `src/kernel/mj.ts`
- **Da non usare**: `codice` (è il Lua), `xml` (nei documenti)

### Simbolo
- **Inglese**: `symbol`, `symbolTokens`, `readSymbols`, `symbolName`, `showSymbols`, `numberedSymbol`, `MAX_SYMBOLS`
- **Definizione**: il colore di una cella di un programma MarkovJunior, come il programma lo scrive: una lettera, oppure `#` e un numero (`#12`, il **simbolo numerato**), letto avidamente; una cifra da sola non lo è (dal contratto 0.6, ADR-0175). Dentro il motore ogni simbolo è un carattere; fuori si mostra col suo nome. Un programma ne ha al più 255 oltre la cella vuota.
- **Dove vive**: `src/mj/symbols.ts`, `src/mj/model.ts`, `src/kernel/migrations.ts` (`programFor0_6`)
- **Da non usare**: `lettera` quando può essere un `#12` (nei documenti nuovi), `codice` (è il numero della cella nel motore), `colore` (è ciò che la palette gli dà)
- **Fermo**: `#` e il numero nei programmi, l'attributo `symbol` di `<union>` e `<color>`.

### Programma incluso
- **Inglese**: `import`, `importNode`, `mjxIncludes`, `MjxFiles`, `files`, `includesOf`
- **Definizione**: il programma di un altro modello di `models/` eseguito dentro un programma come un nodo, con `<import file="<nome>"/>`: ne vengono le lettere, i colori e le unioni, non la scatola né le animazioni (ADR-0171). I file che un programma legge (programmi inclusi e file di regole) si danno al compilatore per nome semplice.
- **Dove vive**: `src/mj/model.ts`, `src/kernel/forms.ts`, `lab/3d/catalog.ts`
- **Da non usare**: `include` (nei documenti: è l'azione), `sottoprogramma`, `percorso` (un file si nomina, non si cerca)
- **Fermo**: il nodo `<import>` e il suo attributo `file`.

### Parte abitabile
- **Inglese**: `PARTS`, `partVoxels`, `habitableParts`, `partErrors`
- **Definizione**: ciò di una struttura in cui si vive e si passa: la porta, il piano, la stanza, la tettoia, con le misure minime in caselle di ADR-0179; dal T346 la scala, la porta, i merli e le feritoie sono anche **sottoblocchi del seme**, programmi di `models/` che una struttura include con `<import file="part-…"/>` invece di riscriverli, con il loro contratto (le lettere che leggono e scrivono, le unioni `+ = %` che chi include ridefinisce) e che da soli sono modelli che si validano (ADR-0182). Dal T471 il seme ha anche le parti dei mestieri (la ruota, le finestre, le ante e i coperchi, ADR-0241), che non sono abitabili: vedi «Parte del mondo».
- **Dove vive**: `universe/models/`, `lab/banco/taglie/parti.mjs`, `src/mj/classes.ts`, `src/kernel/forms.ts`
- **Da non usare**: `componente` (è dell'ECS), `blocco` (le strutture a blocchi di ADR-0032), `modulo` (è un modulo dell'universo)
- **Fermo**: i nomi `part-<nome>` dei file, l'attributo `file` di `<import>`; il nome di una parte del mondo (`part-<parole>-<hash>`), `part: true` e `from` della sua voce, il compito `model.part`.

### Area di un modello
- **Inglese**: `area`, `areasOf`, `areaNames`, `formAreas`, `AreaMap`, `AREA_RE`
- **Definizione**: ciò che il programma di una struttura dice del suo suolo, casella per casella, per chi vi mette persone e animali: una lettera della palette porta `area="pasture"` (un nome semplice minuscolo), anche nascosta; ogni casella è dell'area con più celle sullo strato del suolo (ADR-0182). Una struttura non disegna animali né persone: marca dove vanno.
- **Dove vive**: `src/mj/areas.ts`, `src/mj/model.ts`, `src/kernel/forms.ts`
- **Da non usare**: `zona` (è l'area di 56 × 56 luoghi, o del corpo), `regione` (è dell'atlante)
- **Fermo**: l'attributo `area` di `<color>`.

### File di regole
- **Inglese**: `fin`, `fout`, `file`, `ruleFileErrors`, `patternText`
- **Definizione**: un file di testo di `models/` (`<nome>.txt`) con un lato di una regola (`fin`, `fout`) o i due separati da una riga `->` (`file`), nella stessa sintassi del testo di `<in>` e `<out>` (ADR-0171). Solo lettere, mai immagini.
- **Dove vive**: `src/mj/model.ts`, `src/kernel/validator.ts`
- **Da non usare**: `file di pattern`
- **Fermo**: gli attributi `fin`, `fout`, `file` delle regole, l'estensione `.txt`.

### Passo persistente
- **Inglese**: `Stepper`, `advance`, `rewind`
- **Definizione**: un programma MarkovJunior tenuto compilato sulla sua griglia fra una chiamata e l'altra, per ciò che si muove un poco a ogni tick di una pagina: `advance` prosegue la stessa corsa (a pezzi è quella di `runOn`), `tick` rifà il programma dal primo nodo con le corrispondenze tenute al passo dal registro della griglia invece di cercarle di nuovo (ADR-0164).
- **Dove vive**: `src/mj/engine.ts`, `site/skins/futuristica/lights-mj.ts`, `site/skins/futuristica/program.ts`
- **Da non usare**: nessuno

### Semantica dell'originale
- **Inglese**: `Semantics`, `semantics`, `semanticsOf`, `runSemantics`, `RunRandom`, `SystemRandom`, `randomFor`
- **Definizione**: quale senso segue la corsa di un programma MarkovJunior: `ours`, il motore di sempre col suo generatore (mulberry32), o `mj`, il senso di MarkovJunior di mxgmn con `System.Random` di .NET e lo stesso ordine di ogni estrazione, che la catena A1 allinea nodo per nodo dietro l'interruttore, spento per ogni programma di oggi fino al contratto 0.11 (ADR-0263).
- **Dove vive**: `src/mj/random.ts`, `src/mj/engine.ts`, `src/mj/model.ts`
- **Da non usare**: `modalità`, `flusso` (per l'interruttore; «il flusso di prima» nello studio è `ours`)
- **Fermo**: i valori `ours` e `mj`.

### Lista dell'originale
- **Inglese**: `OriginalList`, `originalFor`, `originalTurns`, `scanOriginal`, `catchUp`, `turnStart`
- **Definizione**: con la semantica dell'originale (`mj`), le corrispondenze di un nodo di regole come le tiene MarkovJunior di mxgmn: pigra, fatta al primo passo con la scansione dell'originale (ogni variante al suo passo, le varianti nell'ordine di `SymmetryHelper`), poi in coda ciò che le celle scritte dall'inizio del **turno** in cui il nodo ha combaciato l'ultima volta rendono nuovo (le marche contro i doppi), una corrispondenza ricontrollata solo quando si estrae. Il turno è una chiamata del **ramo che ha il turno** (la radice per prima, ADR-0273): con `mj` ogni turno è un passo della corsa, anche l'ultimo (ADR-0268).
- **Dove vive**: `src/mj/engine.ts`
- **Da non usare**: `insieme delle corrispondenze` (è il nostro, `MatchSet`, ADR-0142), `coda` (la lista non è una coda: si estrae a caso)

### Ramo che ha il turno
- **Inglese**: `OriginalBranch`, `current.branch`, `originalTurn`, `originalRoot`, `rootFor`, `grid` (il segno della sequenza di una `map`)
- **Definizione**: con la semantica dell'originale (`mj`), un `<sequence>` o un `<markov>` come il `Branch` di MarkovJunior di mxgmn, e il ramo al lavoro (l'`ip.current` dell'originale), che la corsa chiede a ogni turno al posto della radice. Va avanti dal figlio a cui era (un `markov` dal primo), dà il turno a un figlio ramo, e quando nessun figlio fa niente lo rende al padre con un passo vuoto e ricomincia coi figli, che ripartono solo allora. La `map` e la `wfc` sono rami senza padre: quando i loro nodi finiscono, la corsa è finita (ADR-0273).
- **Dove vive**: `src/mj/engine.ts`, `src/mj/model.ts` (il segno `grid`)
- **Da non usare**: `ramo corrente`, `nodo attivo`
- **Fermo**: il segno `grid` sulla sequenza compilata di una `map`.

### Cambi che la lista non vede
- **Inglese**: `unseen`, `unseenFrom`
- **Definizione**: con la semantica dell'originale (`mj`), i tratti del registro della griglia che la lista di un nodo di regole salta: ciò che una `convolution` e un `convchain` scrivono (ADR-0274), ciò che un'osservazione riscrive del presente e gli stati della traiettoria di una ricerca (ADR-0276), che MarkovJunior di mxgmn non mette nella sua lista dei cambi (`ip.changes`). Il registro li tiene (la traccia li vede); un nodo che ha già cercato li vede solo se qualcos'altro cambia lì o se cerca di nuovo da capo.
- **Dove vive**: `src/mj/engine.ts`
- **Da non usare**: `cambi nascosti`, `scritture silenziose`

### Scansione dall'àncora
- **Inglese**: `fromAnchor`, `cellsWith`, `anchorKeys`, `ANCHOR_SHARE`
- **Definizione**: con la semantica dell'originale (`mj`), la scansione di tutta la griglia di un nodo di regole (`RuleNode.Go` di MarkovJunior di mxgmn: le celle al passo del pattern e, per ognuna, le origini dove il pattern ne accetta il codice) fatta partire dalle celle della sua cella più rara (l'àncora), quando sono al più una su otto della griglia: ogni corrispondenza trovata prende la chiave dell'ordine dell'originale (la cella del passo che sta in lei, poi il posto del pattern su quella cella), e le chiavi ordinate sono la lista della scansione, corrispondenza per corrispondenza. Le celle dell'àncora si trovano una volta per scansione per tutte le varianti, nelle sole righe dove il censimento ne conta (ADR-0142, ADR-0277).
- **Dove vive**: `src/mj/engine.ts`
- **Da non usare**: `scansione veloce`, `scansione parziale` (la lista è quella intera)

### Registro compattato
- **Inglese**: `compactLog`, `logFrom`, `logShift`, `logReaders`, `LOG_CAP`, `LOG_HARD`, `pass`, `passed`
- **Definizione**: con la semantica dell'originale (`mj`), il registro delle scritture della griglia che fra un turno e l'altro, oltre i 2 milioni di voci (`LOG_CAP`), perde ciò che nessun nodo leggerà più: prima della prima voce che un nodo di regole può ancora leggere (dove comincia il turno in cui gli è stato chiesto l'ultima volta); un nodo che la sua sequenza ha passato, o che è ai suoi `steps`, dimentica dov'era come farebbe il suo `reset`. Le liste restano quelle della lista dei cambi dell'originale, che li tiene tutti; solo oltre gli 8 milioni (`LOG_HARD`, la memoria) il registro ricomincia e le liste si ritrovano con una scansione. Nella nostra semantica il registro ricomincia ai 2 milioni come sempre (ADR-0268, ADR-0277).
- **Dove vive**: `src/mj/engine.ts`
- **Da non usare**: `registro` da solo (vedi «Gli omonimi»), `log pulito`

### Porto dei programmi
- **Inglese**: `portProgram`, `programFor0_11`, `Ported`, `PortNote`, `portShortfalls`
- **Definizione**: un programma MarkovJunior del contratto 0.10 scritto per la semantica dell'originale, che dal contratto 0.11 è di ogni programma: ciò che voleva con la nostra semantica, riga per riga, dove si può (le `sequence` annidate aperte, i nodi dopo una `map` dentro di lei, le regole che non cambiano niente tolte e quelle che possono scrivere ciò che c'è ristrette a ciò che cambiano, i **pesi come copie**, `p="0"`, i passi di `convolution` e `path`, `d="2"`); ciò che non riscrive (i cicli di un `markov` con dentro un ramo) lo dice, e la migrazione 0.10 → 0.11 lo mette nelle mancanze (ADR-0278).
- **Dove vive**: `src/mj/port.ts`, `src/kernel/migrations.ts`, `lab/scripts/mj-0-11.ts`
- **Da non usare**: `conversione`, `traduzione` (la traduzione è del testo dell'originale, ADR-0265)

### Guardia della corsa che non finisce
- **Inglese**: `StallWatch`, `stallReason`, `unfinished`, `StallKind` (`grows`, `idle`, `loop`)
- **Definizione**: chi controlla un programma (il validatore, lo Scultore, le carte fatte a mano) lo fa girare guardato: dalla seconda metà della corsa i passi di ogni nodo foglia, una copia della griglia e la sua impronta; di una corsa che non finisce dice in parole il **motivo**: chi fa i passi, se la griglia cambia ancora, non cambia più o torna com'era, e che cosa fare. La corsa guardata è la stessa (ADR-0279).
- **Dove vive**: `src/mj/stall.ts`
- **Da non usare**: `diagnosi`, `stallo` per il motivo (lo stallo è della corsa, il motivo è ciò che se ne dice)

### Avviso dei cicli
- **Inglese**: `loopHints`, `LoopHint`, `loopWarnings`, `ruleEffect`
- **Definizione**: ciò che il testo di un programma compilato dice di come, con la semantica dell'originale, potrebbe non finire: una regola che non cambia niente o può scrivere ciò che c'è in una `prl` o in una `all` senza `steps`, un `path` senza `steps` che niente ferma, un ramo dentro un altro senza un **segno** o col segno rimesso da chi non è una moneta. Un avviso, mai un errore da solo: nel motivo di una corsa che non finisce e nell'editor (ADR-0279).
- **Dove vive**: `src/mj/stall.ts`
- **Da non usare**: `errore statico`, `lint`

### Varianza fra i semi
- **Inglese**: `VARIANCE_CHECK`, `mustVary`, `seedVariance`, `fillDistance`
- **Definizione**: quanto i semi di un programma riempiono voxel diversi (la **forma**: delle celle disegnate in almeno un seme, quelle disegnate in uno solo; i colori non contano), la mediana delle coppie. Nei controlli dello Scultore un modello delle classi che devono cambiare a ogni seme (alberi, cespugli, rocce, edifici, strutture) sotto 0,01 riceve un **avviso**, che non lo ferma; un errore solo con l'interruttore dell'autore (ADR-0282).
- **Dove vive**: `src/kernel/agents/sculptor.ts`, `src/mj/views.ts`, `lab/banco/varianza.ts`
- **Da non usare**: `varietà` (è ciò che una taglia più grande contiene in più, `varietyError`)

### Pesi come copie
- **Inglese**: `copiesOf`
- **Definizione**: i pesi `p` delle regole di una `one` del contratto 0.10 (la nostra semantica pesava la scelta fra le corrispondenze) scritti come copie delle regole, in interi piccoli nei loro rapporti (entro il 5 %, al più 24 copie): l'originale sceglie uniforme fra le corrispondenze, e una regola scritta tre volte pesa tre (ADR-0278).
- **Dove vive**: `src/mj/port.ts`
- **Da non usare**: `duplicati`, `pesi` da soli per l'originale (che non li legge)

### Onda a passi
- **Inglese**: `WfcRunner` (con `mj`), `pending`
- **Definizione**: con la semantica dell'originale (`mj`), la `wfc` nei passi di MarkovJunior di mxgmn (`WFCNode.Go`): il primo trova il seme buono e la griglia diventa quella nuova, vuota; poi un passo per ogni osservazione del tentativo buono, che non scrive niente; poi il passo che scrive i motivi; poi i nodi della `wfc`. Le due correzioni restano nostre: la contraddizione su ogni cella, le finestre del campione contate sul campione (ADR-0263, ADR-0276). La nostra `wfc` osserva tutta l'onda in un passo.
- **Dove vive**: `src/mj/engine.ts`
- **Da non usare**: `wfc lenta`, `wfc animata`

### Ricerca dell'originale
- **Inglese**: `search` (con `original`), `DotnetQueue`, `dotnetQueue`, `SearchError`, `searchZero`
- **Definizione**: con la semantica dell'originale (`mj`) su una griglia piana, `search` come `Search.Run` di MarkovJunior di mxgmn: la frontiera è la coda con priorità di .NET 6 (un heap a quattro figli, che fra priorità pari toglie ciò che toglie .NET), la stima in avanti non prende un potenziale di 1000, `limit="0"` è venti tentativi che non tengono uno stato, una `prl` cerca senza rifare la traiettoria, una `all` con un `*` nell'uscita si ferma; un nostro tetto che la ferma ferma la corsa, non finita. In 3D resta la nostra (ADR-0276). Il riferimento del banco ne ha la sua traduzione e la sua coda (`searchRun`, `DotnetPriorityQueue`).
- **Dove vive**: `src/mj/infer.ts`, `src/mj/engine.ts`; `lab/banco/conformita/riferimento.ts`, `lab/banco/conformita/dotnet-priority-queue.ts`
- **Da non usare**: `ricerca a 2D` (è la ricerca dell'originale su una griglia piana), `coda .NET` per la frontiera nostra (`Frontier`)

### Testo dell'originale
- **Inglese**: `original`, `originalProgram`, `originalPort`, `originalText`, `ORIGINAL_FILE_RE`
- **Definizione**: un programma MarkovJunior scritto come lo scrive mxgmn, dove ogni carattere è un simbolo (cifre, `#`, segni), che il compilatore legge così com'è con `compileMjx(…, { original: true })`: traslitterato all'ingresso nei nostri simboli (una cifra `#` e la cifra, un'unione `#` un segno libero, un altro valore che non è una lettera un simbolo numerato da `#10`), anche nei file di testo che legge, con le unioni, i nomi delle simmetrie e gli errori dell'originale (con `strict`). Non è la semantica della corsa (ADR-0265).
- **Dove vive**: `src/mj/original.ts`, `src/mj/source.ts`, `src/mj/model.ts`
- **Da non usare**: `dialetto mxgmn`, `formato originale`
- **Fermo**: l'opzione `original` di `compileMjx`.

### Esportazione verso l'originale
- **Inglese**: `exportMjx`, `exportModel`, `MjExport`, `MjRefusal`, `startText`, `startVox`, `ORIGINAL_MAX_VALUES`
- **Definizione**: un nostro programma, compilato con la semantica dell'originale, scritto come programma di MarkovJunior di mxgmn: l'XML, la riga di `models.xml` coi colori, i file del campione e, dove serve, la griglia di partenza (`ground`, `soil`, l'origine in basso, le forme in testa) come lettere per il `Program.cs` del banco e come `.vox`. Ciò che non si esporta lo dice col motivo (`refused`), ciò che si toglie perché è del gioco anche (`dropped`), `<pieces>` la rende non esatta (`inexact`). È l'inverso del testo dell'originale (ADR-0283).
- **Dove vive**: `src/mj/export.ts`; `lab/editor/exportmj.ts`, `lab/scripts/esporta-mj.ts`, `lab/banco/conformita/esporta.ts`
- **Da non usare**: `traduzione` (è il testo dell'originale letto da noi), `conversione`

### Debugger dell'editor
- **Inglese**: `MjDebugger`, `DebugState`, `DebugNode`, `DebugGoal`, `DebugMatches`, `nodeTip`
- **Definizione**: la corsa di un programma nell'editor un passo alla volta, come il debugger del codice: la riga del nodo che ha fatto l'ultimo passo accesa, i punti d'interruzione sulle righe, per ogni nodo ciò che ha fatto finora e, per un nodo di regole, le sue corrispondenze sulla griglia di ora con la stima delle sostituzioni. Un passo del debugger è un nodo che agisce; il suo numero è quello della corsa (ADR-0308).
- **Dove vive**: `src/mj/debug.ts`; `lab/editor/debugworker.ts`, `lab/editor/debugui.ts`
- **Da non usare**: `traccia` (è il testo di tutta la corsa, ADR-0118), `profiler`

### Cursore della corsa
- **Inglese**: `RunCursor`, `RunLoop`
- **Definizione**: la corsa di `run` fatta qualche turno alla volta, che fra due chiamate aspetta com'è (griglia, nodi, generatore): comunque la si tagli, gli stessi passi e la stessa griglia voxel per voxel. Non è lo `Stepper` (ADR-0164), che fa un'altra corsa su una griglia data (ADR-0308).
- **Dove vive**: `src/mj/engine.ts`
- **Da non usare**: `stepper` per lui

### Campo di potenziale
- **Inglese**: `field`, `FieldSpec`, `fieldPotential`
- **Definizione**: in un nodo di regole di un programma, per una lettera, la distanza di ogni cella dalla cella `to` più vicina passando solo per le celle `on` (con `from` è rovesciato: il nodo se ne allontana); il nodo preferisce le corrispondenze che scrivono quella lettera dove il campo scende. Il suo valore in una cella è il potenziale; -1 dove non arriva (ADR-0173).
- **Dove vive**: `src/mj/infer.ts`, `src/mj/engine.ts`, `src/mj/model.ts`
- **Da non usare**: `potenziale` (per il campo intero: è il suo valore in una cella)
- **Fermo**: `<field for to from on recompute essential>`, come nell'XML di MarkovJunior.

### Temperatura
- **Inglese**: `temperature`
- **Definizione**: quanto a caso sceglie un nodo con campi o osservazioni: a 0 sempre la corrispondenza dall'euristica migliore, sopra con probabilità proporzionale a exp(-h/T); senza campi né osservazioni non fa niente (ADR-0173).
- **Dove vive**: `src/mj/engine.ts`
- **Da non usare**: nessuno
- **Fermo**: l'attributo `temperature` dell'XML di MarkovJunior.

### Osservazione
- **Inglese**: `observe`, `ObserveSpec`, `backwardPotentials`, `goalReached`
- **Definizione**: in un nodo di regole, ciò che le celle di una lettera devono diventare alla fine (`to`) e ciò che diventano subito (`from`): la griglia diventa un presente e un futuro, e il nodo cammina verso il futuro lungo i potenziali propagati all'indietro dalle sue regole, fermandosi quando ci arriva (ADR-0173).
- **Dove vive**: `src/mj/infer.ts`, `src/mj/engine.ts`
- **Da non usare**: `vincolo`, `obiettivo` (per l'osservazione)
- **Fermo**: `<observe value from to>`, come nell'XML di MarkovJunior.

### Ricerca della traiettoria
- **Inglese**: `search`, `SearchOutcome`, `INFERENCE_LIMITS`
- **Definizione**: con le osservazioni, la ricerca best-first di tutta la sequenza di stati dal presente al futuro, prima del primo passo, che il nodo poi rigioca uno stato a passo; entro tetti di stati, byte e figli che contano unità (deterministici) e un tetto di tempo oltre il quale la corsa non è finita (ADR-0173).
- **Dove vive**: `src/mj/infer.ts`
- **Da non usare**: nessuno
- **Fermo**: `search`, `limit`, `depthCoefficient`, come nell'XML di MarkovJunior.

### Onda
- **Inglese**: `wfc`, `WfcNode`, `WfcSolver`, `WfcOutcome`, `WFC_LIMITS`
- **Definizione**: il nodo `<wfc>` di un programma MarkovJunior (wave function collapse): ogni cella della griglia tiene i motivi che può ancora essere, le regole del nodo ne tolgono alcuni, poi i tentativi osservano la cella più incerta, estraggono un motivo per peso e propagano ai vicini, fino a una cella un motivo; il primo tentativo senza contraddizioni dà la griglia nuova, su cui girano i nodi dentro la `wfc`. A tessere (`tileset`) o a sovrapposizione (`sample`), deterministica dal seme, con tetti di motivi, tentativi, byte e tempo (ADR-0174).
- **Dove vive**: `src/mj/wfc.ts`, `src/mj/engine.ts`, `src/mj/model.ts`
- **Da non usare**: `collasso` (per il nodo)
- **Fermo**: `<wfc tileset sample values periodic overlap overlapz tiles n periodicInput shannon tries>` e le sue `<rule in out>`, come nell'XML di MarkovJunior.

### Tileset
- **Inglese**: `tileset`, `TileSource`, `NeighborSource`, `tileModel`
- **Definizione**: il file di `models/` che una `<wfc tileset>` legge: `<tileset values fullSymmetry>` con le tessere (`<tile name weight file>`, i voxel come testo di un pattern) e i vicini (`<neighbor left right>` o `top bottom`, con le rotazioni x, y, z davanti al nome). Una tessera vale con tutte le sue rotazioni attorno a z (o del cubo con `fullSymmetry`); le lettere del tileset vanno su quelle del nodo per posizione (ADR-0174). Solo testo: niente `.vox`.
- **Dove vive**: `src/mj/wfc.ts`, `src/mj/model.ts`, `lab/mjx/official/resources/`
- **Da non usare**: `tilemap`, `set di tessere`
- **Fermo**: `<tileset>`, `<tiles>`, `<tile>`, `<neighbors>`, `<neighbor>`, come i tileset di MarkovJunior.

### Tetti del mondo (dei nodi)
- **Inglese**: `WORLD_NODE_LIMITS`, `worldNodeErrors`, `NodeCeilings`, `ceilings`
- **Definizione**: ciò che il mondo prende dei nodi di T333-T335, più stretto di ciò che il motore regge: le celle e i byte di un'onda, i motivi, `tries` di una `wfc` e `limit` di una ricerca scritti, i passi di una `convchain`, i file di `models/` letti e gli import uno dentro l'altro, i byte dei potenziali; tutti in unità, non in tempo (ADR-0176). Il validatore, le carte fatte a mano, i controlli dello Scultore e il banco li vogliono; quelli che dipendono dalla griglia li controlla la corsa (`RunOptions.ceilings`), che sotto non cambia niente.
- **Dove vive**: `src/kernel/validator.ts`, `src/mj/engine.ts`
- **Da non usare**: `limiti del mondo` (i limiti sono quelli del motore e della griglia, `*_LIMITS`)
- **Fermo**: niente su disco né sul filo.

### Campione
- **Inglese**: `sample`, `overlapModel`, `convchainWeights`
- **Definizione**: un pattern piano di `models/<nome>.txt` da cui la `wfc` a sovrapposizione (nelle lettere del nodo) e `convchain` (nelle sue due lettere, black e white) imparano quali finestre N×N possono stare insieme e quanto spesso (ADR-0174). Al posto dell'immagine PNG dell'originale. Quello di `convchain` si può scrivere anche nel nodo, come testo del figlio `<sample>` (righe separate da `/`): un programma che non legge file, come quelli dello Scultore (T469, ADR-0240).
- **Dove vive**: `src/mj/wfc.ts`, `src/mj/model.ts`
- **Da non usare**: `esempio`, `immagine` (per il campione)
- **Fermo**: l'attributo `sample` dell'XML di MarkovJunior; il figlio `<sample>` di `<convchain>`.

### ConvChain
- **Inglese**: `convchain`, `ConvChainNode`
- **Definizione**: il nodo `<convchain>` di MarkovJunior: le celle `on` di una griglia piana diventano black o white, poi a ogni passo una passata di Metropolis le fa somigliare alle finestre N×N del campione (`temperature` le ammorbidisce), per `steps` passi (ADR-0174). Su una griglia di più strati (non nell'originale) ogni strato che ha celle `on` è una griglia piana a sé, passato a ogni passo dal basso: la trama di un piano o di un pavimento in una struttura; nel mondo al più 65 536 celle degli strati che lavora (`convchainCells` dei tetti del mondo), nel motore 2^20 (T469, ADR-0240).
- **Dove vive**: `src/mj/engine.ts`, `src/mj/wfc.ts`
- **Da non usare**: nessuno
- **Fermo**: `<convchain sample n temperature on black white steps>`, come nell'XML di MarkovJunior, e il figlio `<sample>`.

### Ciclo
- **Inglese**: `MarkovRunner`, `SequenceRunner`
- **Definizione**: un `<markov>` che ripete: a ogni passo il primo figlio che trova qualcosa fa un passo, e quando lavora l'**ultimo** ripartono tutti (i loro passi contati di nuovo, una sequenza dal suo primo figlio); finisce quando nessun figlio trova niente. `<markov><sequence>…</sequence></markov>` è un ciclo il cui corpo riparte dal primo figlio a ogni passo, un passo a giro: prima l'**uscita** (un segno raro), poi ciò che lo propaga, ultima la crescita; una sequenza che non è l'ultimo figlio tiene il suo posto da un passo all'altro (i piani a moneta del forte dell'autore). Nell'originale di mxgmn una sequenza dentro un `markov` corre fino in fondo: il nostro motore no, e `tests/mj-markov.test.ts` lo fissa voxel per voxel (T469). Nell'originale, fatto girare in T498, un ramo che comincia tiene il turno finché non ha finito e ogni `sequence` o `markov` che non è la radice si ripete finché, dal suo inizio, trova da fare: le differenze una per una, con ciò che l'originale vi stampa, in `docs/design/markov.md` e `tests/mj-markov-originale.test.ts`. Il ciclo finisce in un passo in cui nessun figlio cambia niente, qualunque sia l'ultimo. **Dal contratto 0.11** (ADR-0278) ogni programma gira con la semantica dell'originale e il prompt dello Scultore la insegna (T535): una `sequence` o un `markov` dentro un nodo è un ciclo, chiesto di nuovo dal primo figlio finché un giro intero non trova niente, e `<markov><sequence>…</sequence></markov>` ripete il corpo, ogni figlio finché lavora; il nostro di prima resta in `tests/mj-markov.test.ts` (`semantics: 'ours'`).
- **Dove vive**: `src/mj/engine.ts`, `universe/prompts/agents/sculptor.md`, `universe/prompts/agents/sculptor/architect.md`
- **Da non usare**: `iterazione` (per il ciclo di un programma; «anello» è la crescita di un giro)
- **Fermo**: `<markov>`, `<sequence>`, come nell'XML di MarkovJunior.

### Scala frazionaria
- **Inglese**: `divide`
- **Definizione**: una `map` con `scale="5/3 5/3 6/3"`: la griglia nuova è M·N/D celle per asse e una regola scrive a x·N/D, quindi 1/3 rimpicciolisce e 5/3 ingrandisce senza essere un intero; solo con la griglia nuova vuota (ADR-0174).
- **Dove vive**: `src/mj/engine.ts`, `src/mj/model.ts`
- **Da non usare**: nessuno
- **Fermo**: l'attributo `scale` di `<map>`, come nell'XML di MarkovJunior.

### Griglia a pezzi
- **Inglese**: `pieces`, `PiecesNode`, `PieceLimits`, `PieceReport`, `FORM_PIECES`, `FORM_RUN_LIMITS`
- **Definizione**: il nodo `<pieces piece margin time>` di un programma MarkovJunior (non c'è nell'originale): i suoi nodi girano su un **pezzo** della griglia alla volta (`piece` celle per lato, tutta l'altezza), ognuno su una finestra che ha il **margine** attorno, col suo generatore, il suo tempo e le sue corrispondenze; della finestra si tiene solo il pezzo. Ciò che il modello deve decidere una volta sta prima, sul piano grossolano, e una `map` lo porta ai voxel: le parti combaciano perché vengono dallo stesso piano, e una regola che non dipende dall'ordine e guarda non più lontano del margine dà nei pezzi ciò che dà la griglia intera. `one` sceglie nel suo pezzo (i passi sono del pezzo); dentro non vanno `map`, `wfc`, forme, `observe`, `search` né un altro `pieces` (ADR-0178).
- **Dove vive**: `src/mj/engine.ts`, `src/mj/model.ts`, `src/mj/run.ts`
- **Da non usare**: `chunk` (è il luogo), `blocchi` (le strutture a blocchi di ADR-0032), `tessere` (sono della `wfc`), `finestre` (per il pezzo: la finestra è il pezzo col suo margine)
- **Fermo**: `<pieces piece margin time halo edge>`.

### Cartella delle regole
- **Inglese**: `folder`
- **Definizione**: l'attributo `folder` della radice, di una `map` o di una `wfc`: le regole da file della sua griglia si leggono da `models/<cartella>-<nome>.txt`, il posto che nell'originale è `resources/rules/<cartella>/` (ADR-0174).
- **Dove vive**: `src/mj/model.ts`
- **Da non usare**: nessuno
- **Fermo**: l'attributo `folder` dell'XML di MarkovJunior.

### Nodo guidato
- **Inglese**: `GuidedRunner`, `inferenceIn`, `newNodesIn`
- **Definizione**: un nodo di regole con almeno un campo di potenziale o un'osservazione: vede una corrispondenza dovunque il suo ingresso combacia, anche se non cambierebbe niente, e sceglie con l'euristica; ogni altro nodo resta quello di sempre. Il mondo lo prende dal T336 entro i suoi tetti (ADR-0173, ADR-0176: `worldNodeErrors`).
- **Dove vive**: `src/mj/engine.ts`, `src/mj/model.ts`, `src/kernel/validator.ts`
- **Da non usare**: nessuno

### Programma sonoro
- **Inglese**: `SOUND_CLASS`, `soundPrograms`, `SoundSettings`, `soundSettings`
- **Definizione**: un programma con `<sound>` sulla radice: la sua griglia si ascolta invece di guardarla; sta in `models/` con la classe `suono`.
- **Dove vive**: `src/mj/sound.ts`, `universe/models/`
- **Da non usare**: `preset` (per il programma nell'universo: i preset sono solo i quattro venuti dal SoundLab)

### Partitura
- **Inglese**: `Score`, `ScoreEvent`, `scoreOf`, `scoreOfProgram`
- **Definizione**: gli eventi che una griglia sonora dice: X il tempo, Y la traccia, Z l'altezza, la lettera il tipo.
- **Dove vive**: `src/mj/sound.ts`
- **Da non usare**: `spartito`, `piano roll`

### Sintetizzatore
- **Inglese**: `renderScore`, `RenderedSound`, `renderSoundProgram`
- **Definizione**: la funzione pura partitura + seme → campioni, l'unica fonte del suono del gioco.
- **Dove vive**: `src/mj/synth.ts`
- **Da non usare**: `SoundEngine` (il motore Web Audio del mockup)

### Direttore del suono
- **Inglese**: `SoundDirector`, `chooseMusic`, `SoundState`, `SOUND_CUES`
- **Definizione**: ciò che nel client decide quale brano suona dallo stato del mondo e quale effetto risponde a un momento del gioco; non produce suono.
- **Dove vive**: `src/audio/director.ts`
- **Da non usare**: `jukebox`, `mixer`

### Uscita del suono
- **Inglese**: `Sfx`, `SoundOut`, `SoundPrefs`
- **Definizione**: il tratto fra i campioni già fatti e gli altoparlanti: dissolvenze, volume, muto, l'analizzatore; niente voci.
- **Dove vive**: `src/audio/sfx.ts`
- **Da non usare**: `AudioManager`

### Ritocco
- **Inglese**: `retouch`, `retouchBoxes`, `withoutRetouches`, `retouchCount`
- **Definizione**: ciò che il piano roll del SoundLab cambia rispetto alle regole, scritto nel programma sonoro come `<box>` in fondo alla `<sequence>` radice.
- **Dove vive**: `lab/suono/logic.ts`
- **Da non usare**: `patch`, `correzione` (per questo blocco)

### Analisi del suono
- **Inglese**: `analyzeSound`, `SoundReport`, `SoundIssue`, `SoundDefect`, `SOUND_THRESHOLDS`, `soundReportText`
- **Definizione**: ciò che un programma sonoro suona e cosa non va, misurato dalla partitura e dai campioni, con le soglie che dicono i difetti (`vuoto`, `piatto`, `ripetitivo`, `stonato`, `fuori volume`, `giuntura`).
- **Dove vive**: `src/mj/soundanalysis.ts`, `lab/scripts/mjx-sound.ts`
- **Da non usare**: `check audio`, `QA del suono`

### Forma
- **Inglese**: `Form`, `FormResult`, `FormComp`, `FormView`, `FormRunner`
- **Definizione**: ciò che esce da programma più seme più scatola: griglia, impronta, pavimenti, azioni.
- **Dove vive**: `src/kernel/forms.ts`, `src/render/forms.ts`
- **Da non usare**: nessuno (i modelli `forma-…` degli oggetti sono modelli, con un nome storico)
- **Fermo**: il componente `form`, `forma` del protocollo, gli id `forma-…`.

### Lavoro a passi
- **Inglese**: `Steps`, `drain`, `buildComplexSteps`, `furnishComplexSteps`, `runFormSteps`, `furnishWithRulesSteps`, `findRouteSteps`, `RouteCache.seek`
- **Definizione**: un lavoro lungo del kernel come generatore che rende fra un passo e l'altro e sa quanto è stato fermo; nel processo del mondo ogni passo ha il suo turno, altrove si scola in un colpo (ADR-0335; l'arredo di un edificio rende dopo ogni cammino, ADR-0337). Anche la ricerca di una via di `world.path`: entro le prove del tick (`ROUTE_PROBES`), poi al tick dopo da dove era (ADR-0340).
- **Dove vive**: `src/kernel/steps.ts`, `src/kernel/complex.ts`, `src/kernel/complexinterior.ts`, `src/kernel/furnish.ts`, `src/session/host.ts` (`TurnRunner`), `src/kernel/npc/route.ts`
- **Da non usare**: `fette`, `chunk` (è il luogo)

### Processo delle forme
- **Inglese**: `RemoteForms`, `serveForms`, `formsFlags`, `FormsLink`, `diskForms`, `pruneForms`, `complexGround`, `MadeGround`
- **Definizione**: il processo che il server avvia accanto a un mondo di molti, dallo stesso programma e spoglio come lui, per farne le forme: scrive solo nella cartella delle forme dell'universo (`.forms/<universo>/`), il mondo la legge e sul canale passa solo il nome del file; un mondo che si riapre vi trova le forme di prima (ADR-0340).
- **Dove vive**: `src/session/formsProcess.ts`, `src/session/formsDisk.ts`, `src/session/worldProcess.ts`, `server/worldHost.ts`, `server/formsEngine.ts`
- **Da non usare**: `worker delle forme`, `thread delle forme` (un thread del mondo potrebbe avere permessi suoi)
- **Fermo**: i messaggi `forms`, `make`, `made`, `forms-ready`, `forms-stopped` del canale; la cartella `.forms/`.

### Correzione sentita
- **Inglese**: `heard`, `corrected`, `ack`, `stepsSent`
- **Definizione**: l'ultima correzione che un client ha sentito, detta con ogni passo: il server non cammina i passi mandati prima dell'ultima che ha mandato. Con dove lo ha, il server dice l'ultimo passo letto, e il client sottile confronta dove era a quel passo (ADR-0340).
- **Dove vive**: `src/session/client.ts`, `src/session/server.ts`, `src/session/thin.ts`, `src/session/protocol.ts`
- **Da non usare**: `ultima correzione` (per il campo), `riconciliazione`
- **Fermo**: `heard` su `step`, `ack` su `update`.

### Inchiostro
- **Inglese**: `Ink`, `idsOf`, `thingOf`; nelle foto dei modelli `inkRaster`
- **Definizione**: i contorni della grafica a cartone: una riga scura dove cambia la cosa o la parte, o dove la profondità salta (ADR-0093).
- **Dove vive**: `src/render/cartoon.ts`, `src/render/materials.ts`, `src/mj/photo.ts`
- **Da non usare**: `outline`, `bordo` (per questa riga)

### Interruttore dell'aspetto
- **Inglese**: `cartoonOn`, `CARTOON`
- **Definizione**: la scelta tra il cartone, il predefinito, e l'aspetto classico: nel gioco si decide una volta dall'URL (`?classica`), nel laboratorio anche dal vivo con un bottone (ADR-0093).
- **Dove vive**: `src/render/cartoon.ts`, `lab/look.ts`
- **Da non usare**: nessuno
- **Fermo**: il parametro `?classica`.

### Fondo di una mesh
- **Inglese**: `underside` (di `MeshOptions`)
- **Definizione**: le facce di una mesh rivolte in basso sul fondo della griglia (z = 0), che una cosa posata a terra non mostra mai: le forme del gioco le lasciano fuori (corpi, fotogrammi, stadi), un arto le tiene (la suola di un piede che si alza), il laboratorio e l'editor le tengono (T356, ADR-0185).
- **Dove vive**: `src/mj/mesh.ts`, `src/render/formmeshes.ts`, `src/render/models.ts`
- **Da non usare**: `base` (è lo strato del suolo di una forma, `Form.base`), `bottom`, `sotto`

### Parte di un modello
- **Inglese**: `partTable`, `part`
- **Definizione**: ciò che l'inchiostro separa dentro un modello: le lettere della palette che sono sfumature di un colore, o quelle di una stessa `<color part>`. Non è un arto: gli arti sono le `<color part>`, e questa ne è solo una conseguenza.
- **Dove vive**: `src/mj/mesh.ts`
- **Da non usare**: nessuno
- **Fermo**: `part` di `<color>`.

### Istanza
- **Inglese**: `instanceGrid`
- **Definizione**: un'entità con il modello del suo tipo e un seme suo.
- **Dove vive**: `src/kernel/forms.ts`
- **Da non usare**: nessuno

### Classe
- **Inglese**: `AssetClass`, `classOf`, `CLASSES`
- **Definizione**: ciò che dà a un modello la forma della scatola e il modello di IA che lo scolpisce (figura, struttura…).
- **Dove vive**: `src/mj/classes.ts`
- **Da non usare**: nessuno
- **Fermo**: `classe` nel manifest, nell'indice e nel piano.

### Taglia
- **Inglese**: `SizeTier`, `SIZE_TIERS`, `tilesOf`, `boxOf`
- **Definizione**: la scala di D&D, da minuscola a gargantuesca, per creature e strutture.
- **Dove vive**: `src/mj/classes.ts`
- **Da non usare**: `size` (da solo, per la taglia), `Taglia`, `TAGLIE`
- **Fermo**: `taglia` nei file e i suoi valori.

## Viandanti e individui

### Viandante
- **Inglese**: `wanderer`, `Wanderer`, `wanderers`, `wandererId`, `wandererEntity`, `wandererPos`, `wandererCarpet`, `wandererComp`, `wandererModule`, `wandererTile`, `wandererText`, `wandererPrompt`
- **Definizione**: il personaggio di chi gioca nel mondo, con un id stabile (`me` in singola).
- **Dove vive**: `src/kernel/wanderers.ts`, `world/players/<id>.json`
- **Da non usare**: `player` (per il personaggio), `giocatore` (idem), `hero`, `playerPos`, `playerCarpet`, `playerId`, `playerComp`, `playerMod`, `playerCell`, `playerText`, `playerPrompt`
- **Fermo**: `world.player`, `world.player_pos`, `kind: player`, `core.player`, `world/players/` (`world/giocatori/` fino al contratto 0.3), `viandante` nel protocollo (T308b).

### Giocatore
- **Inglese**: `player`, `players`, `PlayerSpot`, `playerFiles`
- **Definizione**: chi sta al client: chi è collegato; in multigiocatore, chi non è il master.
- **Dove vive**: `src/session/server.ts`, `src/session/files.ts`, `src/kernel/situation.ts`
- **Da non usare**: `player` (per il personaggio), `utente`
- **Fermo**: `giocatori` del protocollo, `altroTraGiocatori`.

### Master
- **Inglese**: `master`, `isMaster`
- **Definizione**: chi ha creato un universo multigiocatore: lo guida, fisso; in singola chi gioca.
- **Dove vive**: `src/kernel/gameSetup.ts`, `src/master.ts`, `universe.json → game.master`
- **Da non usare**: `dio`, `admin`, `DM` (salvo il paragone con D&D)

### God mode
- **Inglese**: `godMode`, `keepGods`, `spareGods`
- **Definizione**: ciò che il master è nel mondo in multigiocatore: bisogni pieni, non muore, non lo si ferisce.
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: `dio`, `modalità dio`

### Profilo
- **Inglese**: `Profile`, `repairProfile`, `setProfile`
- **Definizione**: come un viandante si presenta: nome, seme, tinta, presentazione.
- **Dove vive**: `src/kernel/wanderers.ts`, `src/ui/profile.ts`
- **Da non usare**: nessuno
- **Fermo**: `profilo` del protocollo, `rune:profilo:`.

### Individuo
- **Inglese**: `Individual`, `people`, `readPeople` (`people` e `readPeople` restano: dicono il file)
- **Definizione**: un membro della società: uomo o animale, con mestiere, famiglia, routine, legami.
- **Dove vive**: `src/kernel/npc/society.ts`, `src/kernel/npc/people.ts`, `world/people.json`
- **Da non usare**: `npc` (per l'individuo), `persona` (idem: è il valore di `specie`), `person`, `Person`, `DialoguePerson`, `addPerson`, `updatePerson`, `personOf`, `personFacts`, `personByName`, `personNode`, `noPerson`
- **Fermo**: `world/people.json`, `persone`, il valore `persona` di `specie`, `npc.reply`, `npc.dialogue`, `npc.sheet`, `persona` nel manifest, `identity` e `mind` dei componenti.

### Riserva degli individui
- **Inglese**: `reserve`, `Nucleus`, `readReserve`, `reserveErrors`, `drawNucleus`, `settleNucleus`, `unsettleNucleus`, `nucleiWanted`, `drawNuclei`, `drawGenesisPeople`, `peopleComposed`, `PEOPLE_TASK`
- **Definizione**: gli individui interi che il Narratore scrive in anticipo (alla Genesi, poi l'arricchimento), a **nuclei** di due-quattro persone legate fra loro (una famiglia, una bottega) per una regione o le terre comuni e ciò a cui stanno bene, senza un posto; il kernel ne posa uno, una volta, in un luogo abitato che compone, e i suoi individui passano al registro con l'origine del loro personaggio. Un nucleo scritto per un altro mondo, o di un tipo che il mondo non ha, non si posa mai. Finita la riserva non nasce nessuno (T664, ADR-0348).
- **Dove vive**: `src/kernel/npc/reserve.ts`, `src/kernel/npc/society.ts`, `world/people.json → reserve`, `src/kernel/agents/content.ts` (`genesis.people`), `Kernel.peopleComposed`
- **Da non usare**: «riserva» da sola (è anche dei nomi), «famiglia» per il nucleo (un nucleo può essere una bottega), «NPC pregenerati»
- **Fermo**: `reserve` in `world/people.json` e i campi di un nucleo (`region`, `fits`, `world`, `members`); `individual` in un oggetto del piano.

### Repertorio
- **Inglese**: `repertoire`, `RepertoireLine`, `OCCASIONS` (`greet`, `work`, `rest`, `bye`, `busy`), `pickLine`, `occasionOf`, `lines` (nello schema del Narratore)
- **Definizione**: le righe corte di un individuo, sue, per occasione (il saluto, il lavoro, il riposo, il congedo, quando ha da fare), scritte dal Narratore con lui; il kernel ne dice una intera, mai cambiata e senza nomi inseriti: quando due legati si incontrano, e a «Parla» senza il Concilio. Al posto dei saluti scritti nel kernel (`greeting`, tolti) (T664, ADR-0348).
- **Dove vive**: `src/kernel/npc/reserve.ts`, `src/kernel/npc/talk.ts`, `world/people.json`
- **Da non usare**: «frasi fatte», «battute del kernel», «saluti»
- **Fermo**: `repertoire` di un individuo, le righe `{ on, text }` e i valori di `on`.

### Parole già dette
- **Inglese**: `said`, `SaidLine`, `rememberSaid`, `addSaid`
- **Definizione**: le ultime battute che un individuo ha detto a un viandante col Concilio, tenute nel registro coi ricordi (le ultime otto) invece di perdersi con la sessione: aprono la conversazione dopo, e senza il Concilio «Parla» può ridirne una (T664, ADR-0348).
- **Dove vive**: `src/kernel/npc/people.ts`, `src/kernel/npc/talk.ts`, `world/people.json`
- **Da non usare**: «cronologia» (è `mind.history`, della sessione), «ricordi» (sono `memories`)
- **Fermo**: `said` di un individuo e i campi `wanderer`, `text`, `day`.

### Il Concilio non c'è
- **Inglese**: `councilAbsent`, `Council.absent`, `CouncilAbsent` (la chiamata che non parte), `strangerModels`, `absentTasks`, `WANDERER_TASKS`
- **Definizione**: per un compito, la chiamata non arriverebbe a nessun modello di questo mondo: i modelli locali fuori dal loro mondo, o una chiamata che va ai locali (sola lettura, manopola del compito a zero o la parte che una manopola abbassata non lascia passare, chi paga senza crediti) in un mondo che non è il loro. È il predicato solo di tutto ciò che si spegne: non nasce nessuno, gli individui non dialogano, «Parla» dà una riga del repertorio, il menu non ha «Altro…», fabbricazioni libere né combinazioni nuove, «Esamina» e «Leggi» dicono ciò che è scritto, e nessuno è chiamato. Nel mondo dei modelli locali (il seme) loro sono il Concilio (T664, T665, ADR-0348, ADR-0349).
- **Dove vive**: `src/kernel/agents/council.ts`, `src/kernel/kernel.ts`, `src/kernel/npc/host.ts`
- **Da non usare**: «offline» per dire questo (offline è solo uno dei casi), «modalità locale»
- **Fermo**: nessuno.

### Ciò che si vede
- **Inglese**: `glance`, `glanceFault`, `trimGlance`, `glanceOf`, `placeGlance`, `GLANCE`
- **Definizione**: il testo di una persona, di una cosa, di un oggetto, di una regione o di un ambiente che si legge nel gioco (l'etichetta, la borsa, la riga sotto il nome di un luogo): una o due frasi, ciò che coglierebbe un passante, vere a ogni ora, senza il passato, istruzioni né parole di chi lo disegna. È uno di quattro testi, ognuno col suo lettore: l'**aspetto** (`look`) lo Scultore e l'Artista, la **storia** (`story`, `lore`) chi parla ed «Esamina», la **descrizione** (`description`) il Concilio (ADR-0458). Dove manca lo dice la **regola locale**: la prima frase della descrizione senza gergo
- **Dove vive**: `src/kernel/glance.ts`, `src/kernel/glanceround.ts`, `src/kernel/fourthwall.ts` (`craftBreak`), `src/kernel/contract.ts` (`WORLD_TEXTS`)
- **Da non usare**: «descrizione in gioco», «aspetto» (è per lo Scultore), «sguardo» (è ciò che il Narratore scrive per «Esamina»)
- **Fermo**: il campo `glance` nei manifest, negli oggetti, in `world/people.json`, in `world/atlas.json` e negli ambienti; `identity.glance` e `identity.doing` sul filo.

### Sguardi scritti
- **Inglese**: `looks`, `LOOKS_FILE`, `lookOf`, `keepLook`
- **Definizione**: i testi che il Narratore scrive per «Esamina» e «Leggi», tenuti nell'universo per chiave (la cosa, chi è): chi guarda di nuovo legge lo stesso, e senza il Concilio si legge quello che è stato scritto online (T665, ADR-0349).
- **Dove vive**: `src/kernel/kernel.ts`, `world/looks.json`
- **Da non usare**: «cache degli sguardi» (resta nell'universo, non è una cache), `examined` (la mappa in memoria di prima)
- **Fermo**: `world/looks.json` e il campo `looks`.

### Facciata delle persone
- **Inglese**: `Npc`, `NpcHost`, `npcHost`, `NpcPlace`, `NpcWanderer`
- **Definizione**: l'oggetto che tiene tutto il comportamento degli individui (chi sono, la giornata e il mestiere, le imprese, fuori vista, la via, i dialoghi, le trame) e il suo stato, dietro una classe sola che il kernel chiama; la porta è ciò che quell'oggetto chiede al mondo, a elenco (T327, ADR-0166).
- **Dove vive**: `src/kernel/npc/index.ts`, `src/kernel/npc/host.ts`, `src/kernel/npc/model.ts`, `src/kernel/kernel.ts`
- **Da non usare**: `NpcSubsystem` (il nome della proposta di T326), `NpcContext` (idem), `sottosistema NPC`
- **Fermo**: nessuno.

### Programma di mestiere
- **Inglese**: `JobProgram`, `jobPrograms`, `validateJobProgram`, `matchJob`
- **Definizione**: com'è fatta la giornata di un mestiere, scritta una volta per mestiere e usata da ogni individuo che lo ha: i compiti di ogni fase, ognuno un comportamento con i suoi parametri (T245b, ADR-0140). Dati, mai codice.
- **Dove vive**: `src/kernel/npc/jobs.ts`, `src/kernel/npc/trades.ts`, `universe/modules/job.farmer/manifest.json`
- **Da non usare**: `routine` (per il programma: la routine è il testo di oggi), `script`, `job`
- **Fermo**: `jobs` nei manifest, `giornata`, `nomi`, `posto`, i componenti `job`, `work`, `load` (`mestiere`, `lavoro`, `carico` fino al contratto 0.4).

### Direttore dei mestieri
- **Inglese**: `JobDirector`, `job.program`, `writeJobProgram`, `MAX_WRITTEN_JOBS`
- **Definizione**: la parte dell'NPC che, quando un individuo ha un mestiere senza programma, mette il mestiere in coda e ne chiede al Narratore il programma, uno alla volta, al ritmo della manopola delle vite, al più 40 nella vita di un universo; il programma, controllato come quelli del seme, va in un modulo `data` suo (`modules/job.<id>/`, `origin: job.program`) (T245g, ADR-0339).
- **Dove vive**: `src/kernel/npc/jobDirector.ts`, `src/kernel/agents/minds.ts`
- **Da non usare**: `ModelDirector` (è dei modelli), `job director` (nei documenti), `coda dei mestieri` per il direttore intero
- **Fermo**: il compito `job.program`, `origin: "job.program"` nei moduli che scrive.

### Bivio
- **Inglese**: `JobFork`, `FORK_WHEN`, `FORK_OPTIONS`, `forkKind`, `forkTasks`, `seedFork`, `npc.decide`, `npc.choose`, `Forks`
- **Definizione**: il solo punto in cui due individui con lo stesso programma di mestiere farebbero cose diverse: un compito che fallisce perché manca una cosa, la via è chiusa o il deposito è pieno, se il programma lo elenca (`forkKind`, una sola volta nel kernel). `sys.work` si ferma lì; il kernel calcola le opzioni fattibili e offre la scelta del seme con l'evento `people:fork` al modulo di base `world.forks` (`world.choose`, ripiego su `seedFork`, ADR-0431); vicino a un viandante chi recita l'individuo (l'Attore, il Narratore) o Jev decide col risultato del modulo come pavimento (T245h, ADR-0341).
- **Dove vive**: `src/kernel/npc/forks.ts`, `src/kernel/npc/jobs.ts`, `universe/modules/world.forks/`, `universe/modules/sys.work/logic.lua`
- **Da non usare**: `scelta` (è ciò che si decide al bivio, non il bivio), `crossroad`, `dilemma`
- **Fermo**: `forks` nei programmi dei mestieri, `job.forks`, `job.spot`, `work.fork`, l'evento `people:fork`, i valori di `FORK_WHEN` e `FORK_OPTIONS`, i compiti `npc.decide` e `npc.choose`.

### Tratti
- **Inglese**: `traits`, `TRAITS`, `Trait`, `traitsOf`, `readTraits`, `traitWords`, `TRAIT_WORDS`
- **Definizione**: il carattere di un individuo su otto assi chiusi da −1 a 1 (coraggio, apertura, avidità, lealtà, fede, collera, curiosità, diffidenza): li scrive il Narratore, un asse non detto viene lieve dal seme; pesano ai bivi e vanno nella scheda (T245h, ADR-0341).
- **Dove vive**: `src/kernel/npc/society.ts`, `world/people.json`
- **Da non usare**: `personalità` (per i soli assi: la personalità è anche persona, storia, opinioni), `carattere` nel codice
- **Fermo**: `traits` in `world/people.json` e gli otto nomi degli assi.

### Opinioni
- **Inglese**: `opinions`, `Opinion`, `readOpinions`, `opinionLines`, `MAX_OPINIONS`
- **Definizione**: ciò che un individuo pensa di cose, persone e poteri del suo mondo, al più sei, ognuna con la sua forza (1-3): le scrive il Narratore, le cambierà solo la riflessione; cambiano ciò che fa ai bivi e ciò che dice dalla scheda (T245h, ADR-0341).
- **Dove vive**: `src/kernel/npc/society.ts`, `world/people.json`
- **Da non usare**: `idee` (nel codice), `convinzioni` (nel codice)
- **Fermo**: `opinions` in `world/people.json`, coi campi `about`, `text`, `strength`.

### Cronaca di un individuo
- **Inglese**: `chronicle`, `ChronicleLine`, `addChronicle`, `CHRONICLE_MAX`, `newLines`
- **Definizione**: ciò che un individuo ha fatto, una riga per volta col giorno del mondo, scritta dal kernel senza chiamate (un evento della sua vita, un bivio, un'impresa finita) o chiesta da un modulo con `world.chronicle` (ADR-0422), al più 24 righe: la memoria di ciò che ha fatto, distinta dai ricordi (ciò che gli è stato detto). Una riflessione raccoglie le righe nella storia (T245i, ADR-0343).
- **Dove vive**: `src/kernel/npc/society.ts`, `src/kernel/npc/lifetimes.ts`, `world/people.json`
- **Da non usare**: `diario`, `log`, `storia` (la storia è il racconto dell'individuo che la riflessione riscrive), `Cronaca` da sola nel codice (è il grado 0 della manopola delle vite)
- **Fermo**: `chronicle` in `world/people.json`, coi campi `day`, `text`, `weight`; `reflected`.

### Calendario delle vite
- **Inglese**: `calendarDay`, `calendarCandidates`, `LifeEvent`, `LifeCandidate`, `LifeState`, `LIFE_FILE`, `LIFE_CHANCE`, `Lifetimes`, `npc.life`, `ageWorld`
- **Definizione**: il motore del kernel che, una volta al giorno del mondo, calcola i candidati validi e fuori vista di un evento di vita (fidanzamento, nozze, trasloco, nascita, mestiere nuovo, morte naturale, amicizia o rivalità fra colleghi) e li offre con `life:day` al modulo di politica del seme (`world.calendar`, ADR-0429); senza risposta vale la scelta del kernel, e il Narratore lo racconta (`npc.life`) quando la manopola delle vite lo lascia (T245i, ADR-0343).
- **Dove vive**: `src/kernel/npc/life.ts`, `src/kernel/npc/lifetimes.ts`, `universe/modules/world.calendar/`, `world/life.json`
- **Da non usare**: `destino`, `eventi casuali` (non c'è niente di casuale: è il seme), `lifecycle`
- **Fermo**: `world/life.json` (`day`, `since`, `events`), i valori di `LIFE_KINDS`, `died` e `livesWith` in `world/people.json`, `declared.why`, il compito `npc.life`.

### Politica del giorno
- **Inglese**: `world.choose`, `choose`, `chooseAsked`, `offerPolicy`, `chooseOffer`, `deliverOfferNow`, `describeLifeCandidate`, `selectLifeCandidates`, `VentureOfferItem`, `fitDressPayload`
- **Definizione**: i moduli di base del seme che ascoltano le offerte della gente calcolate dal kernel (`world.calendar` su `life:day` e `ventures:day`, ADR-0429; `world.outfits` su `people:dress` e `world.forks` su `people:fork`, ADR-0431) e rispondono con `world.choose(offer, choice)` (anche con `council.ask("choose", …)` su calendario, imprese e bivi); ogni offerta è a uso singolo, una scelta fuori dalle opzioni o dai capi offerti è rifiutata, e senza risposta o allo scadere del tempo vale la scelta del kernel, che scrive registri, veste i corpi e committa.
- **Dove vive**: `universe/modules/world.calendar/`, `universe/modules/world.outfits/`, `universe/modules/world.forks/`, `src/kernel/npc/life.ts`, `src/kernel/npc/lifetimes.ts`, `src/kernel/npc/worksites.ts`, `src/kernel/npc/outfits.ts`, `src/kernel/npc/people.ts`, `src/kernel/npc/forks.ts`, `src/kernel/kernel.ts`, `src/kernel/contract.ts`
- **Da non usare**: «regole del calendario» (per il modulo: le tabelle sono in `world.society`, la politica decide)
- **Fermo**: gli eventi `life:day`, `ventures:day`, `people:fork` e `people:dress`, la funzione `world.choose`.

### Riflessione
- **Inglese**: `npc.reflect`, `npcReflect`, `settleReflection`, `bondClaims`, `REFLECT_LINES`
- **Definizione**: un individuo che un viandante incontra ripensa alle righe nuove della sua cronaca: il Narratore riscrive la storia e, solo se c'è una causa, muove di poco un'opinione o un tratto, entro ciò che il kernel tiene; è la sola cosa che cambia tratti e opinioni (T245i, ADR-0343).
- **Dove vive**: `src/kernel/npc/life.ts`, `src/kernel/npc/lifetimes.ts`, `src/kernel/agents/minds.ts`
- **Da non usare**: `introspezione`, `memoria` (i ricordi sono un'altra cosa), `reflection` nei documenti
- **Fermo**: il compito `npc.reflect`.

### Vicini e colleghi
- **Inglese**: `neighboursOf`, `colleaguesOf`, `tradeStem`, l'arco `collega` del grafo
- **Definizione**: chi vive nello stesso luogo di un individuo, e chi fa lo stesso mestiere nello stesso luogo o sta nella stessa impresa aperta: derivati dai fatti che il grafo ha (`abita`, `lavora`, il mestiere), mai scritti; chi trasloca ha altri vicini (T245i, ADR-0343).
- **Dove vive**: `src/kernel/npc/life.ts`, `src/kernel/graph.ts`
- **Da non usare**: `vicinato` nel codice, `coworker`
- **Fermo**: l'arco `collega` del grafo.

### Altro nome di un mestiere
- **Inglese**: `JobAlias`, `readJobAlias`, `same_as`
- **Definizione**: un mestiere che il Narratore dice essere un programma che c'è già sotto un'altra parola («bracciantessa» è il contadino): sta in un modulo `data` suo, `jobs: [{ id, names, same_as }]`, e le sue parole si aggiungono ai `names` di quel programma senza toccarne il modulo (T245g, ADR-0339).
- **Dove vive**: `src/kernel/npc/jobs.ts`, `src/kernel/npc/trades.ts`
- **Da non usare**: `sinonimo` (è del glossario), `alias` (nei documenti)
- **Fermo**: `same_as` nei manifest.

### Comportamento
- **Inglese**: `JOB_BEHAVIOURS`, `JobBehaviour`
- **Definizione**: uno dei compiti di un elenco chiuso (`go`, `transform`, `gather`, `carry`, `produce`, `use`…; T307b) che `sys.work` sa fare e che cambia il mondo davvero (T245b, ADR-0140).
- **Dove vive**: `src/kernel/npc/jobs.ts`, `universe/modules/sys.work/logic.lua`
- **Da non usare**: `azione` (per il comportamento: l'azione è del viandante), `task`
- **Fermo**: i valori di `fa`.

### Deposito del luogo
- **Inglese**: `placeDeposit`
- **Definizione**: ciò che i mestieri di un luogo portano e prendono (il grano, i ciocchi, il pane), una voce `deposit:<cx>:<cy>` del magazzino di `sys.work`; il luogo è quello a cui l'individuo appartiene (`job.chunk`). Dura con la partita, non va ai client (T245c, ADR-0141).
- **Dove vive**: `universe/modules/sys.work/logic.lua`, `src/kernel/npc/trades.ts`
- **Da non usare**: `magazzino` (per il deposito: il magazzino è di un modulo), `granaio`, `scorta`
- **Fermo**: la chiave `deposit:<cx>:<cy>`, `chunk` di `job` (`deposito:` e `mestiere.luogo` fino al contratto 0.4).

### Impresa
- **Inglese**: `Venture`, `ventures`, `ventureProgress`, `ventureState`
- **Definizione**: un lavoro di molti verso un risultato che si vede, lungo giorni o mesi: una costruzione, un raccolto (e, con i task che le portano, una festa, una ricerca…). Ha fasi con materiali e lavoro, una squadra e uno stato; il progresso si ricava da ciò che è stato portato e lavorato, mai da un contatore (T245d, ADR-0147).
- **Dove vive**: `src/kernel/npc/ventures.ts`, `src/kernel/npc/worksites.ts`, `world/ventures.json`
- **Da non usare**: `progetto` (per l'impresa: il progetto è un documento), `cantiere` (è il posto dell'impresa e il suo pannello), `quest`, `obiettivo`, `job`
- **Fermo**: `world/ventures.json`, `imprese`, `fasi`, `materiali`, `lavoro`, `stadio`, `portati`, `lavorato`, `squadra`, `ruoli`, `nato_da`, i valori di `tipo` e di `stato`; l'API Lua `world.venture`, `world.venture_bring` (`world.impresa`, `world.impresa_porta` fino al contratto 0.4); il comportamento `costruisci`.

### Squadra di un'impresa
- **Inglese**: `fillTeam`, `VentureMember`, `staffVentures`
- **Definizione**: chi lavora a un'impresa, con il suo ruolo (capomastro, manovale, mietitore): la fa il kernel per mestiere, vicinanza e un'estrazione del seme, e la rifà a ogni giorno nuovo (chi non c'è più se ne va, un altro prende il posto) (T245d, ADR-0147).
- **Dove vive**: `src/kernel/npc/ventures.ts`, `src/kernel/npc/worksites.ts`
- **Da non usare**: `squadra` da sola dove si confonde con quella del Concilio nello studio, `team` (nei documenti), `gruppo`, `ciurma`
- **Fermo**: `squadra`, `ruolo`, `ruoli` in `world/ventures.json`.

### Piano di un'impresa
- **Inglese**: `VenturePlan`, `validateVenturePlan`, `venture.plan`, `VenturePlans`
- **Definizione**: ciò che il Narratore scrive di un'impresa che nasce da una trama, dal Referente o da un'azione del viandante: titolo, tipo, se fa un edificio nuovo, le fasi con i materiali che i mestieri del mondo portano e le ore di lavoro, i ruoli; il kernel lo controlla, lo rimanda una volta col motivo e dice dove sta e chi ci lavora (T245g, ADR-0339). Con l'effetto `venture` (`impresa`) un viandante la propone, la ferma (`halted`) o la fa riprendere.
- **Dove vive**: `src/kernel/npc/ventures.ts`, `src/kernel/npc/ventureplans.ts`, `src/kernel/agents/minds.ts`
- **Da non usare**: `progetto` (è un documento), `piano` da solo (è il piano di un luogo)
- **Fermo**: il compito `venture.plan`, l'effetto `venture` con `action` `start | stop | resume`, `halted` e i valori `trama:<id>`, `referente`, `azione` di `born_from`.

### Stadio di un edificio
- **Inglese**: `stageGrid`, `stageHeights`, `stagedBody`, `stadio`
- **Definizione**: a che punto è un edificio che un'impresa costruisce, da 0 (il lotto segnato) a 1 (finito): la griglia del suo modello, finita, mostrata fino a una quota (il piano terra, i muri, il tetto), con il cantiere attorno (picchetti, impalcature) (T245e, ADR-0148).
- **Dove vive**: `src/mj/mesh.ts`, `src/render/models.ts`, `src/kernel/kernel.ts`, `src/kernel/npc/worksites.ts`
- **Da non usare**: `fase` (per lo stadio: la fase è dell'impresa), `livello` (è del rilievo), `step`, `stage` (nei documenti)
- **Fermo**: `stadio` nelle fasi di `world/ventures.json`, `stage` nel componente `structure`, `stadi` e `case` nel piano del luogo, `c.structure.stage` sul filo (`struttura.stadio` fino al contratto 0.4).

### Impalcatura
- **Inglese**: `SCAFFOLD_LETTER`, `STAKE_LETTER`, `site` (di `stageGrid`)
- **Definizione**: il cantiere che il kernel aggiunge attorno a un edificio che sale: i picchetti con la corda allo stadio 0, i pali e le tavole finché non è finito. Voxel derivati dalla griglia e dallo stadio, non un modello (T245e, ADR-0148).
- **Dove vive**: `src/mj/mesh.ts`
- **Da non usare**: `ponteggio`, `scaffold` (nei documenti)
- **Fermo**: le due lettere del cantiere.

### Contabilità fuori vista
- **Inglese**: `awayTick`, `dailyProduce`, `AWAY_WORK`
- **Definizione**: ciò che il kernel conta una volta al giorno per i luoghi che nessuno vede, senza Lua e senza chiamate: le imprese prendono dal deposito e vanno avanti del lavoro della squadra, i mestieri riempiono il deposito del loro luogo (T245f, ADR-0149).
- **Dove vive**: `src/kernel/npc/away.ts`, `src/kernel/npc/jobs.ts`
- **Da non usare**: `simulazione` (per la contabilità: nessuno simula), `offline`, `background`
- **Fermo**: nessuno.

### Ritorno
- **Inglese**: `returnToPlace`, `onReturn`, `on_return`
- **Definizione**: quando un luogo lasciato torna a caricarsi: ciò che matura matura per data, gli edifici prendono lo stadio delle loro imprese, e i moduli che lo chiedono sentono `on_return(luogo, trascorso)` (T245f, ADR-0149).
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: `reload`, `ricarica` (per il ritorno: la ricarica è della pagina)
- **Fermo**: l'hook `on_return`, `visto` nel piano del luogo.

### Cantiere
- **Inglese**: `worksitePanels`, `worksite` (il componente e il pannello), `spot` (dell'impresa)
- **Definizione**: dove un'impresa si lavora (`posto`), e il pannello «Il cantiere» che dice dell'impresa più vicina a che punto è, cosa manca e chi ci lavora (T245d, ADR-0147).
- **Dove vive**: `universe/modules/sys.work/manifest.json` (`ui`), `src/kernel/kernel.ts`
- **Da non usare**: `impresa` (per il posto o il pannello), `sito`, `site` (nei documenti)
- **Fermo**: il pannello `worksite`, i campi `worksite.title`, `worksite.phase`, `worksite.state`, `worksite.missing`, `worksite.team`, il pulsante `bring` (dal contratto 0.5, T308b; prima `cantiere`, `cantiere.titolo`… e `porta`).

### Maturazione
- **Inglese**: `ripens`, `matureTick`
- **Definizione**: ciò che una casella diventa da sola dopo qualche giorno del mondo (il seminato in grano, la ceppaia in bosco), contato dal giorno in cui la casella è stata scritta (`plan.days`). La fa il kernel, non Lua (T245b, ADR-0140).
- **Dove vive**: `src/kernel/kernel.ts`, `universe/modules/world.terrain/manifest.json`
- **Da non usare**: `crescita` (per la maturazione), `ripen`
- **Fermo**: `matura {dopo, in}` nei `tiles`, `giorni` nel piano del luogo.

### Tipo di individuo
- **Inglese**: `persona`
- **Definizione**: il modulo `entity` con la `persona`, il modello e l'aspetto comuni, di cui ogni individuo è un'istanza.
- **Dove vive**: `src/kernel/types.ts`, `universe/modules/`
- **Da non usare**: nessuno

### Cast
- **Inglese**: `CastEntry`, `growCast`, `maxCast`
- **Definizione**: i primi abitanti e le prime cose che la Genesi chiede alla Fucina, e quelli che si aggiungono esplorando.
- **Dove vive**: `src/kernel/agents/genesis.ts`, `src/kernel/kernel.ts`
- **Da non usare**: nessuno
- **Fermo**: `maxCast`, il compito `genesis.cast`.

### Scheda
- **Inglese**: `sheet`, `IndividualSheet`, `ensureSheet`, `sheetFingerprint`
- **Definizione**: il foglio che il Narratore scrive di un individuo perché l'Attore la reciti.
- **Dove vive**: `src/kernel/npc/society.ts`, `src/kernel/npc/people.ts`
- **Da non usare**: `Scheda` (nel codice)
- **Fermo**: `scheda` in `world/people.json`.

### Legame
- **Inglese**: `bond`, `bonds`, `bondWith`, `bondOf`; il tipo `kind` (`RELATION_KINDS`, `relationKind`)
- **Definizione**: ciò che un individuo è per un altro o per un viandante, simmetrico e possibile per le specie: la parola (`bond`, nella lingua del mondo: «madre») e il suo tipo come id (`kind`: `parent`, `child`, `sibling`, `spouse`, `apprentice`…, dal contratto 0.7, ADR-0190), che il Narratore scrive accanto alla parola e il kernel ricava dalla parola italiana quando manca.
- **Dove vive**: `src/kernel/npc/society.ts`, `src/kernel/wandererIds.ts`
- **Da non usare**: `tipo` (per il tipo di legame: è `kind`)
- **Fermo**: `legami`, l'effetto `legame`; `world/people.json → family[].kind`.

### Posto di una cosa
- **Inglese**: `slot` (`ItemDef.slot`), gli id del dominio `posti` (`head`, `torso`, `legs`, `feet`, `hands`, `weapon`, `shield`, `ring`, `neck`, `back`)
- **Definizione**: dove una cosa si indossa o si impugna, come la scrive il Narratore nei pacchetti; ciò che uno slot di un pannello accetta lo nomina così. Dal contratto 0.7 (ADR-0190) è un id; prima era la parola italiana (`testa`, `corpo`…). Non è lo slot di un pannello (un id del modulo) né la tasca dell'inventario.
- **Dove vive**: `src/kernel/agents/content.ts`, `src/kernel/wearing.ts` (`SLOT_ZONES`), `src/mj/hold.ts` (`SLOT_MOUNTS`)
- **Da non usare**: `posizione`, `zona` (è la zona del corpo)
- **Fermo**: `slot` nei manifest (`items[].slot`), i valori del dominio `posti`.

### Ricordo
- **Inglese**: `memory`, `memories`, `memoriesFor`
- **Definizione**: ciò che un individuo ha vissuto, pesato e legato a un viandante.
- **Dove vive**: `src/kernel/npc/society.ts`, `src/kernel/wandererIds.ts`
- **Da non usare**: nessuno
- **Fermo**: `ricordi`, l'effetto `ricordo`.

### Trama
- **Inglese**: `Plot`, `plot`, `reviewPlot`
- **Definizione**: una storia orizzontale tra individui, a tappe, validata.
- **Dove vive**: `src/kernel/npc/plots.ts`, `src/kernel/npc/stories.ts`, `world/plots.json`
- **Da non usare**: `storia` (è di un individuo)

### Missione
- **Inglese**: `Quest`, `quest`, `quests`
- **Definizione**: ciò che una trama chiede a un viandante; sta nel suo diario.
- **Dove vive**: `src/kernel/npc/plots.ts`, `src/kernel/npc/stories.ts`, `src/ui/hud.ts`
- **Da non usare**: `quest` (nei documenti e nella UI)
- **Fermo**: `missione` nei file e nelle risposte del Narratore.

## Oggetti, azioni, bisogni

### Oggetto
- **Inglese**: `item`, `items`, `ItemDef`
- **Definizione**: ciò che si raccoglie e si porta, definito in un pacchetto di dati.
- **Dove vive**: `src/kernel/content.ts`, `src/kernel/types.ts`
- **Da non usare**: `cosa` (per ciò che si porta)
- **Fermo**: `items` nei manifest, l'API Lua `items`, l'effetto `crea_oggetto`, il messaggio `oggetto`.

### Tasca
- **Inglese**: `slot`, `slots`, `Slot`
- **Definizione**: un posto dell'inventario, con una pila; la barra rapida sono le prime.
- **Dove vive**: `src/kernel/inventory.ts`
- **Da non usare**: `pocket`
- **Fermo**: `slot` nel protocollo e in `on_slot`.

### Borsa
- **Inglese**: `bag`, `bagSlot`, `bagAccepts`
- **Definizione**: un oggetto che contiene oggetti; la borsa delle rune accetta `runa`.
- **Dove vive**: `src/kernel/inventory.ts`
- **Da non usare**: nessuno
- **Fermo**: `ItemDef.container`, `borsa` del protocollo.

### Contenitore
- **Inglese**: `container`, `make_container`, `ContainerView`
- **Definizione**: un'entità nel mondo che contiene oggetti.
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: nessuno
- **Fermo**: il componente `container`, il messaggio `contenitore`.

### Mobile
- **Inglese**: `isFurniture`, `mobile` (la classe)
- **Definizione**: una cosa del mondo della classe `mobile` (cassa, banco, letto, credenza, barile, altare), solida e ferma: ci si posano gli oggetti.
- **Dove vive**: `src/kernel/kernel.ts`, `src/mj/classes.ts`
- **Da non usare**: `arredo`, `furniture` (nei documenti)
- **Fermo**: la classe `mobile` nell'indice dei modelli.

### Ripiano
- **Inglese**: `Support`, `shelvesOf`, `findSpot`, `Spot`
- **Definizione**: un pavimento della forma di un mobile sopra il suo suolo, dove si posa un oggetto; ne tiene tanti quante impronte ci stanno.
- **Dove vive**: `src/kernel/placing.ts`
- **Da non usare**: `piano` (da solo: è di un edificio e di un luogo), `superficie`

### Impronta di un oggetto
- **Inglese**: `ItemShape`, `itemShape`, `cellsOf`
- **Definizione**: il modello di un oggetto visto dall'alto: le sue colonne stanno sul ripiano, il loro rettangolo prende il posto.
- **Dove vive**: `src/kernel/placing.ts`
- **Da non usare**: `footprint` (è dove un corpo non passa, `Form.foot`)

### Oggetto posato
- **Inglese**: `placeOn`, `PlacedComp`, `PlacedRecord`, `restorePlaced`, `supportOf`
- **Definizione**: un oggetto che un viandante ha posato sul ripiano di un mobile: sta alla sua altezza, si raccoglie come da terra, resta nel salvataggio e per tutti.
- **Dove vive**: `src/kernel/placing.ts`, `src/kernel/kernel.ts`
- **Da non usare**: `appoggiato`
- **Fermo**: il componente `placed` (`posato` fino al contratto 0.4), il campo `placed` di `world/state.json`, l'azione `posa`.

### Cosa che si prende
- **Inglese**: `takeable`, `takeThing`, `takeableOf`, `TAKEABLE_CLASSES`, `takeRefusal`
- **Definizione**: una cosa del mondo il cui manifest dice `takeable` (la credenza sì, il pozzo no; assente vale no): si prende se è vuota e niente e nessuno le sta sopra, e si posa altrove come sé stessa (T292, ADR-0168).
- **Dove vive**: `src/kernel/types.ts`, `src/kernel/kernel.ts`, `src/kernel/moving.ts`, `src/kernel/agents/forge.ts`
- **Da non usare**: `raccoglibile` (si raccoglie un oggetto da terra), `prendibile`
- **Fermo**: il campo `takeable` del manifest, l'azione `prendi`.

### Cosa portata
- **Inglese**: `CarriedThing`, `thingItem`, `thingModule`, `isThing`, `THING_PREFIX`, `placeCarried`, `putRefusal`, `shownInventory`, `heldSeedOf`
- **Definizione**: una cosa del mondo presa: nell'inventario è l'oggetto `thing:<modulo>` con la sua origine (chi è), il seme del suo aspetto e il suo stato (i componenti che non sono del kernel); in mano si porta sopra la testa; posata a terra torna sé stessa, se il luogo resta connesso (T292, ADR-0168).
- **Dove vive**: `src/kernel/moving.ts`, `src/kernel/inventory.ts`, `src/kernel/kernel.ts`, `src/render/held.ts`, `src/mj/hold.ts`
- **Da non usare**: `mobile in tasca`, `oggetto mobile` (l'oggetto è la cosa mentre la si porta)
- **Fermo**: gli oggetti `thing:<modulo>`, il campo `thing` di una tasca nei file dei viandanti, `heldSeed` di `OtherView`, l'opzione `_posa` del menu di una casella.

### Cosa spostata
- **Inglese**: `moved`, `MovedRecord`, `movedToSave`, `restoreMoved`, `readMoved`
- **Definizione**: una cosa del mondo posata altrove da dove il suo luogo la faceva: sta lì nel salvataggio, senza luogo, e il luogo non la rifà (`consumed`) (T292, ADR-0168).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/moving.ts`
- **Da non usare**: `trasferita`
- **Fermo**: il campo `moved` di `world/state.json`.

### Cosa messa da un modulo
- **Inglese**: `world.place`, `world.unplace`, `PlacedThing`, `placeThing`, `placedOrigin`, `readPlacedThings`
- **Definizione**: una cosa del mondo che un modulo ha messo in un luogo perché resti: scritta nel piano del luogo col modulo, il punto, il verso, chi l'ha messa e il viandante che agiva, va e torna col luogo come quelle con cui il luogo è nato, col suo contenitore, la sua forma e il suo stato. Presa da un viandante diventa una cosa portata, poi spostata, e non è più del modulo (T775, ADR-0428).
- **Dove vive**: `src/kernel/placedthings.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «oggetto posato» (è ciò che un viandante mette su un mobile), «entità di Lua» (è ciò che `world.spawn` crea e che non resta)
- **Fermo**: i campi `placed` e `placedNext` del piano di un luogo, l'origine `<luogo>#p<numero>`, i perché di `LUA_PLACE_REASONS`.

### Origine di una cosa
- **Inglese**: `origin`, `world.origin`, `originSeen`
- **Definizione**: chi è una cosa a ogni apertura del mondo (`0,0#o3`, `3,-2#p7`), mentre il suo id cambia: sotto di lei il kernel tiene il contenitore, le azioni di forma, ciò che è stato preso, e un modulo tiene nel suo magazzino ciò che ne sa. Ciò che non resta non ne ha.
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/placedthings.ts`, `src/kernel/store.ts` (la chiave di un magazzino può esserlo)
- **Da non usare**: «id» (è il numero dell'entità in questa sessione), «chiave» da solo (è anche quella di un magazzino o di un modello)
- **Fermo**: il componente `origin`, le chiavi di `world/state.json → containers, forms, consumed, moved`.

### Azione di forma
- **Inglese**: `doModelAction`, `resetForm`, `modelActions`, `world.form_do`, `world.form_actions`, `world.form_reset`
- **Definizione**: una `<action>` del programma di un modello fatta su un'istanza: la porta si apre, la vela si ammaina. La fanno il menu, ciò che un viandante scrive in «Altro…», una persona a una porta e un modulo; resta per origine, e chi sta dove la forma diventa solida va sul pavimento libero più vicino (`freeBodies`, T775, ADR-0428).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/forms.ts` (`instanceGrid`, `withAction`)
- **Da non usare**: «animazione» (è `<animation>`: si muove e torna), «azione» da solo per una di forma (è ciò che si fa a una cosa dal menu)
- **Fermo**: il campo `forms` di `world/state.json`, `done` di una forma sul filo.

### Oggetto impugnato
- **Inglese**: `heldBy`, `hold`, `Holding`, `held`
- **Definizione**: ciò che una figura tiene in mano (la tasca `equipped` del suo inventario), disegnato sul suo corpo con la mesh che ha a terra, appeso al braccio del suo punto di aggancio; gli altri viandanti lo vedono (`OtherView.held`) (T288, ADR-0167).
- **Dove vive**: `src/render/held.ts`, `src/mj/hold.ts`, `src/session/server.ts`
- **Da non usare**: `equipaggiato` (per ciò che è in mano: si equipaggia un pannello)
- **Fermo**: `inventory.equipped`, l'operazione `wield` del protocollo, `held` di `OtherView`.

### Presa
- **Inglese**: `Grip`, `gripOf`, `gripFor`, `Hand`, `handsOf`, `holdPose`, `aimOf`, `HOLD_AIM`
- **Definizione**: come una mano tiene un oggetto, letto dai voxel di entrambi: la mano è l'estremità libera di un braccio del rig (in basso lungo il fianco, in alto se alzato); un oggetto lungo si tiene per un'estremità (quella che non brilla, poi il legno, poi la più leggera, poi quella accanto all'elsa, altrimenti dal basso) e punta avanti e in fuori, uno spesso al centro (un arco) al centro, uno compatto pende dalla cima (T288, ADR-0167).
- **Dove vive**: `src/mj/hold.ts`, `src/render/held.ts`, `src/render/models.ts`
- **Da non usare**: `impugnatura` (è la parte dell'oggetto per cui lo si tiene, non il modo di tenerlo)

### Punto di aggancio
- **Inglese**: `MOUNTS`, `Mount`, `MountId`, `SLOT_MOUNTS`, `mountOf`, `overheadPose`, `OVERHEAD`
- **Definizione**: dove va sul corpo ciò che si impugna, secondo il posto dell'oggetto (`ItemDef.slot`): la mano destra per tutto, l'avambraccio sinistro per uno scudo; scritto una volta per punto (T288, ADR-0167); una cosa del mondo portata va sopra la testa, sul corpo, con le braccia alzate (T292, ADR-0168).
- **Dove vive**: `src/mj/hold.ts`
- **Da non usare**: `attacco` (per il punto)

### Capo indossato
- **Inglese**: `worn`, `wearSlot`, `outfit`, `wornBy`, `wornItems`, `wornSlots`, `keepWornMarks`, `dressInventory`; per gli individui `Outfit`, `outfitOf`, `Garment`, `tradeStems`, `garmentOfTrade`, `fitDressPayload`, `wears`, `wearing`
- **Definizione**: ciò che una figura ha addosso: il segno `worn` del suo inventario (zona → tasca), come `equipped` per ciò che è in mano; il capo resta nell'inventario, e gettato, dato o messo in una borsa non è più indossato. Si vede sul corpo (il corpo vestito) e gli altri viandanti lo vedono (`OtherView.worn`) (T290, ADR-0180). Un individuo lo riceve dal kernel: dalla scheda del Narratore (`indossa`, in `world/people.json` `wears`) o dal mestiere fra i capi del mondo via l'evento `people:dress` e il modulo di base `world.outfits` (`world.choose`, ripiego su `outfitOf`, ADR-0431), e gli altri lo vedono (`EntityView.worn`) (T353, ADR-0181).
- **Dove vive**: `src/kernel/wearing.ts`, `src/kernel/inventory.ts`, `src/render/dressed.ts`, `src/kernel/npc/outfits.ts`, `universe/modules/world.outfits/`
- **Da non usare**: `equipaggiato` (per ciò che è addosso: si equipaggia un pannello), `abito`/`vestito` come identificatore (è un capo indossato, `worn`; `Outfit` è l'insieme per zona)
- **Fermo**: `inventory.worn`, l'operazione `wear` del protocollo, `worn` di `OtherView` e di `EntityView`, `indossa` nella scheda di `npc.individuate`, `wears` in `world/people.json`, l'evento `people:dress`.

### Zona del corpo
- **Inglese**: `WornZone`, `WORN_ZONES`, `Zone`, `bodyOf`, `SLOT_ZONES`, `wornZoneOf`
- **Definizione**: dove va sul corpo ciò che si indossa: la testa, il busto, la schiena (`head`, `torso`, `back`), trovate dai voxel e dal rig di ogni figura, in piedi o a quattro zampe, senza una tabella per corpo; la zona di un capo la dice il suo posto (`ItemDef.slot`) o, per un capo senza posto, le parole del suo nome (T289, T290, ADR-0180).
- **Dove vive**: `src/mj/worn.ts`, `src/kernel/wearing.ts`
- **Da non usare**: `slot` (è il posto dell'oggetto o la tasca dell'inventario), `parte` (è un arto del rig)
- **Fermo**: i valori `head`, `torso`, `back` in `inventory.worn`, in `OtherView.worn` e nell'attributo `zone` della sezione indossata.

### Sezione indossata
- **Inglese**: `WornSection`, `wornSections`, `wornProgram`, `compileWorn`, `wornErrors`, `WORN_MARKS`, `trialBodies`
- **Definizione**: l'elemento `worn` del programma di un capo, accanto alla radice: le regole che lo mettono addosso a chi lo indossa (via B), su una copia del corpo con le quattro lettere del kernel (`z` la zona, `o` il resto del corpo, `r` l'aria dove il capo può stare, `m` quell'aria sulla linea di mezzo). La scrive lo Scultore; il validatore e i suoi controlli la provano su due corpi del kernel; quando manca o fallisce il capo si mostra con i suoi colori (via C) (T290, ADR-0180).
- **Dove vive**: `src/mj/worn.ts`, `src/kernel/validator.ts`, `src/kernel/agents/sculptor.ts`, `universe/prompts/agents/sculptor.md`
- **Da non usare**: `programma indossato` (era la via A del banco, un secondo programma: scartata)
- **Fermo**: l'elemento `worn` con `zone`, le lettere `z o r m`.

### Corpo vestito
- **Inglese**: `dressBody`, `dressMeshes`, `DressRequest`, `DressedMeshes`, `dressedFor`, `keepGeometry`
- **Definizione**: la figura con ciò che indossa: la griglia del suo corpo in una scatola più grande, i capi messi dal più esterno (schiena, busto, testa), le mesh fatte nel worker con il rig del corpo nudo, quindi gli stessi arti attorno agli stessi giunti; gli stessi capi sulla stessa forma sono un corpo solo, condiviso (T290, ADR-0180).
- **Dove vive**: `src/mj/worn.ts`, `src/render/formmeshes.ts`, `src/render/forms.ts`, `src/render/dressed.ts`
- **Da non usare**: `skin` (è la veste del sito)

### Bottino
- **Inglese**: `loot`, `LootTable`, `LootEntry`
- **Definizione**: le tabelle per tag da cui escono gli oggetti di un luogo o di un contenitore.
- **Dove vive**: `src/kernel/content.ts`, `src/kernel/types.ts`
- **Da non usare**: nessuno

### Ricetta
- **Inglese**: `Recipe`, `recipes`
- **Definizione**: ciò che con certi oggetti ne fa un altro.
- **Dove vive**: `src/kernel/content.ts`, `src/kernel/types.ts`
- **Da non usare**: `crafting` (per la ricetta; il gesto è «fabbricare»)
- **Fermo**: il messaggio `fabbrica`, `items.scoperte`.

### Uso di un oggetto
- **Inglese**: `ItemUse`, `usesOf`, `UseWorld`, `useWords`, `useError`, `validateItemUses`, `DECLARED_USES`, `useWorld`, `itemUseWords`
- **Definizione**: ciò che il kernel sa fare con un oggetto, letto dai dati: si consuma con i suoi effetti, si accende, è una borsa, si indossa o entra in un posto di una scheda, ha un'azione propria con effetti, un'azione del mondo lo chiede, taglia, entra in una ricetta (consumato o come attrezzo), un mestiere ci lavora, un cantiere lo prende, una missione lo aspetta. Il Narratore lo dà quando definisce un oggetto (`use`), il validatore rifiuta col motivo un oggetto senza uso, l'inventario e «Esamina» lo dicono in parole del mondo. Uscire da una ricetta non è un uso (`madeBy`); il ruolo (cibo, attrezzo, chiave…) non è un uso (T489, ADR-0251).
- **Dove vive**: `src/kernel/itemuse.ts`, `src/kernel/agents/content.ts`, `src/kernel/validator.ts`, `src/kernel/kernel.ts`
- **Da non usare**: `funzione` (dell'oggetto), `utilità`

### Da tenere
- **Inglese**: `decoration`, `markDecorations`, `markedPacks`
- **Definizione**: il segno di un oggetto che si tiene per com'è o per ricordo, non per un lavoro: lo dichiara il Narratore (`use: decoration`), il kernel lo scrive sugli oggetti di prima senza uso, senza chiamate; un uso trovato dopo vince sul segno (T489, ADR-0251).
- **Dove vive**: `src/kernel/types.ts`, `src/kernel/itemuse.ts`, `src/kernel/kernel.ts`
- **Da non usare**: `soprammobile`, `inutile`
- **Fermo**: il campo `decoration` degli oggetti dei pacchetti.

### Bisogni
- **Inglese**: `needs`
- **Definizione**: i valori del corpo del viandante (salute, fame…, e il mana), tenuti da `sys.needs`.
- **Dove vive**: `universe/modules/sys.needs/`, `src/kernel/kernel.ts`
- **Da non usare**: nessuno
- **Fermo**: il componente `needs`, l'effetto `bisogni`.

### Stato
- **Inglese**: `states`
- **Definizione**: un effetto a tempo sul viandante (velocità, peso, luce), con una durata.
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: `status`, `buff`
- **Fermo**: il componente `states` (`stati` fino al contratto 0.4; ogni stato `{speed, weight, light, expires}`), gli effetti `stato` e `togli_stato`.

### Effetto
- **Inglese**: `Effect`, `applyEffects`, `core.effects`
- **Definizione**: una delle cose che possono accadere, da un insieme chiuso, validata dal kernel.
- **Dove vive**: `src/kernel/types.ts`, `src/kernel/validator.ts`, `universe/modules/core.effects/`
- **Da non usare**: nessuno
- **Fermo**: i nomi degli effetti.

### Azione
- **Inglese**: `ActionDef`, `action`, `perform`
- **Definizione**: una voce del menu di un'entità, di un oggetto o di una casella.
- **Dove vive**: `src/kernel/types.ts`, `src/ui/actions.ts`
- **Da non usare**: nessuno
- **Fermo**: il messaggio `azione`, le `<action>` dei programmi.

### Azione libera
- **Inglese**: `freeAction`, `judgeAction`
- **Definizione**: ciò che il viandante scrive in «Altro…» e il Concilio giudica.
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/agents/effects.ts`
- **Da non usare**: nessuno (la voce del menu resta «Altro…»)
- **Fermo**: il messaggio `altro`.

## Rune e magia

### Runa
- **Inglese**: `rune`, `RuneComp`, `RuneFragment`
- **Definizione**: un token Lua vero, una lastra su una casella, un oggetto quando si raccoglie.
- **Dove vive**: `src/kernel/runes.ts`
- **Da non usare**: `simbolo`, `glifo` (è il suo disegno)
- **Fermo**: `rune:<token>`, `runa`, il componente `rune`.

### Runa magica
- **Inglese**: `MagicRune`, `magic.runes`, `validateNewRune`
- **Definizione**: una runa che si pronuncia e si consuma: `luce fuoco acqua terra vita scudo vento` e quelle nuove del Concilio. I token diventano latini, uguali in ogni lingua (ADR-0153, T307a): `lux ignis aqua terra vita scutum ventus`; il nome della runa (Sowilo) resta testo del mondo.
- **Dove vive**: `src/kernel/magic.ts`, `universe/modules/`
- **Da non usare**: nessuno

### Frase
- **Inglese**: `phrase`, `syncPhrase`
- **Definizione**: le rune scelte, in ordine, che si possono incidere o pronunciare.
- **Dove vive**: `src/kernel/kernel.ts`, `src/ui/inventory.ts`
- **Da non usare**: `hand` (nel codice nuovo), `syncHand`, `inscribeHand`, `sentence`, `mano`
- **Fermo**: il componente `hand` e `hand.tokens`, il messaggio `frase`.

### Riga
- **Inglese**: `line`, `set_line`, `run_line`, `carpetLine`
- **Definizione**: rune in fila sul terreno: una riga orizzontale di Lua eseguita a ogni tick.
- **Dove vive**: `src/kernel/runes.ts`, `src/kernel/prelude.lua`
- **Da non usare**: nessuno

### Incidere
- **Inglese**: `inscribe`, `inscribePhrase`
- **Definizione**: posare a terra la frase, che diventa una riga.
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: `engrave`, `scrivere` (per le rune)
- **Fermo**: il messaggio `incidi`.

### Pronunciare
- **Inglese**: `castSpell`
- **Definizione**: dire le rune magiche della frase (`T`): diventano un incantesimo e si consumano.
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: `lanciare`
- **Fermo**: il messaggio `pronuncia`.

### Incantesimo
- **Inglese**: `Spell`, `spell`, `nameSpell`, `SPELL_GUIDE`
- **Definizione**: una sequenza di rune magiche con il suo nome e i suoi effetti.
- **Dove vive**: `src/kernel/agents/effects.ts`, `src/kernel/types.ts`
- **Da non usare**: `magia` (è il sistema)
- **Fermo**: `magic.spells`, `spells` nei manifest.

### Canone
- **Inglese**: `canon`, `canonSummary`
- **Definizione**: ciò che è vero delle rune, che ogni storia deve rispettare.
- **Dove vive**: `world/canon.md`
- **Da non usare**: nessuno

### Lessico
- **Inglese**: `lexicon`, `lexiconSummary`, `glossaryBreak`, `worldOrigin`, `earthNameIssues`, `WORLD_LEXICON_FILE`
- **Definizione**: come parla la gente del mondo: parole sostituite, saluti, usanze (`world/lexicon.md`) e, nei mondi non terrestri, le parole coniate per cibi, piante, animali e materiali (`world/lexicon.json`).
- **Dove vive**: `world/lexicon.md`, `src/kernel/fourthwall.ts`, `src/kernel/worldlexicon.ts`
- **Da non usare**: `glossario` (è questo file)

## Il Concilio

### Concilio
- **Inglese**: `council`, `Council`
- **Definizione**: gli agenti su Gemini che creano e fanno evolvere il mondo.
- **Dove vive**: `src/kernel/agents/council.ts`
- **Da non usare**: nessuno
- **Fermo**: il messaggio e la runa `concilio`.

### Agente
- **Inglese**: `agent`, `AgentId`, `AGENTS`
- **Definizione**: un membro del Concilio, con il suo prompt e i suoi compiti.
- **Dove vive**: `src/kernel/agents/council.ts`, `universe/prompts/agents/`
- **Da non usare**: nessuno
- **Fermo**: i valori di `AgentId`, in italiano.

### Narratore
- **Inglese**: `Narrator`, `narratore`
- **Definizione**: l'agente della bibbia, degli individui, dei pacchetti di oggetti e dei giudizi.
- **Dove vive**: `src/kernel/agents/minds.ts`, `src/kernel/agents/content.ts`
- **Da non usare**: nessuno

### Cartografo
- **Inglese**: `Cartographer`, `cartografo`
- **Definizione**: l'agente dei terreni, degli ambienti e dei piani dei luoghi.
- **Dove vive**: `src/kernel/agents/cartography.ts`
- **Da non usare**: nessuno

### Artista
- **Inglese**: `Artist`, `artista`
- **Definizione**: l'agente della guida di stile, che giudica le foto dei modelli.
- **Dove vive**: `src/kernel/agents/genesis.ts`, `src/kernel/agents/council.ts`
- **Da non usare**: nessuno

### Scultore
- **Inglese**: `Sculptor`, `scultore`, `SculptorAiModels`
- **Definizione**: l'agente che scrive i programmi dei modelli e le loro azioni, con otto specialità e un prompt in nucleo e sezioni (ADR-0239); le strutture grandi le scrive a blocchi, dal concetto, con le parti del seme (ADR-0183).
- **Dove vive**: `src/kernel/agents/sculptor.ts`
- **Da non usare**: `SculptorModels`

### Esempio dello Scultore
- **Inglese**: `examplesFor`, `ExampleRequest`, `EXAMPLE_SCORE`, `EXAMPLE_CHARS`
- **Definizione**: un programma della libreria che lo Scultore riceve nel suo sistema per vedere come si scrive una cosa della sua classe (il few-shot, T467): al più due, scelti senza chiamate e sempre gli stessi per la stessa libreria; un modello scritto a mano della classe (il generico per primo) e, se c'è, il migliore dell'universo della stessa classe, taglia e densità con un voto dell'Artista di almeno `EXAMPLE_SCORE`, 6. Mai dello studio, della vetrina, una parte del seme, la richiesta stessa né una struttura che cresce a regole, che non ne riceve. Non è il riferimento dell'ottima, il forte dell'autore, che il prompt delle strutture descrive come metro e non mostra (ADR-0210).
- **Dove vive**: `src/kernel/agents/sculptor.ts`, `lab/scripts/prompt-tokens.ts`
- **Da non usare**: `campione` (è il testo di `wfc` e `convchain`), `modello di riferimento`
- **Fermo**: nessuno.

### Esempi di mxgmn
- **Inglese**: `originalExamples`, `ORIGINAL_EXAMPLES`
- **Definizione**: la terza fonte degli esempi dello Scultore (T536, ADR-0281): per mestiere, programmi di MarkovJunior di mxgmn così come l'originale li scrive, con l'attribuzione e la licenza MIT, in un file del seme (`prompts/agents/sculptor/mxgmn/`); al Paesaggista tre terreni interi, al Capomastro e all'Architetto un estratto commentato di SeaVilla e ModernHouse, agli altri niente. Una parte stabile del sistema dopo la sezione, prima degli esempi della libreria.
- **Dove vive**: `src/kernel/agents/sculptor.ts`, `universe/prompts/agents/sculptor/mxgmn/`
- **Da non usare**: `modelli ufficiali` (sono la copia del laboratorio, `lab/mjx/official/`), `campione`
- **Fermo**: i percorsi dei file del seme.

### Specialità dello Scultore
- **Inglese**: `SculptorSpecialty`, `SPECIALTIES`, `SPECIALTY_NAMES`, `SPECIALTY_CLASSES`, `specialtyOf`, `requestSpecialty`, `bySpecialty`
- **Definizione**: uno degli otto ruoli dello Scultore, che resta un agente solo (ADR-0239): il Paesaggista (`landscaper`: alberi, cespugli, rocce, sassi), il Mobiliere (`joiner`: mobili e oggetti), il Sarto (`tailor`: ciò che si indossa), il Figurinista (`figurist`: persone, animali, bestie), il Capomastro (`mason`: edifici, monumenti, strutture sotto la Grande), l'Architetto (`architect`: le strutture che crescono a regole), il Carrozziere (`coachbuilder`: le navi) e le azioni (`actions`, le `<action>` di «Altro…»). La decide il kernel dalla classe, dalla taglia e dalla richiesta; dice quale sezione del prompt legge, va con la chiamata nel registro dei consumi (`specialties`) e mette in fila ciò che manca. Nei documenti anche «il mestiere dello Scultore»; non è il mestiere di un individuo (`job`), e il Capomastro dello Scultore non è il capomastro della squadra di un'impresa (ADR-0147).
- **Dove vive**: `src/kernel/agents/sculptor.ts`, `src/kernel/modeldirector.ts`, `src/kernel/ai/usage.ts`
- **Da non usare**: «Scultori specializzati» per gli agenti (lo Scultore è uno), `role` per la specialità (è il prompt dell'agente), `classe` (un mestiere ha più classi, e una classe cambia mestiere con la taglia o se si indossa)
- **Fermo**: le parole `landscaper`, `joiner`, `tailor`, `figurist`, `mason`, `architect`, `coachbuilder`, `actions` in `world/usage.json` e nei nomi dei file delle sezioni.

### Nucleo e sezione dello Scultore
- **Inglese**: `sculptorRole`, `sculptorSection`, `sectionPath`, `hasCore`, `CORE_MARK`, `SCULPTING_MARK`, `FILES_MARK`, `withoutNotes`, `promptSections`
- **Definizione**: le due parti del prompt dello Scultore (ADR-0239): il **nucleo** (`prompts/agents/sculptor.md`, con la nota `<!-- core: … -->`) è ciò che ogni specialità legge per primo, uguale per tutte, così la cache ne serve il prefisso; la **sezione** (`prompts/agents/sculptor/<specialità>.md`) è ciò che è di una sola, letta dopo i principi, la «Lingua» e la guida di stile, prima degli esempi. L'Architetto ha il suo prompt intero e nessun nucleo. Sotto un titolo del nucleo, la nota `sculpting` lo toglie alle azioni e la nota `files` lo dà solo dove `models/` ha file da leggere; le note non arrivano al modello. Un universo senza il segno del nucleo riceve il prompt di prima, intero.
- **Dove vive**: `src/kernel/agents/sculptor.ts`, `universe/prompts/agents/sculptor.md`, `universe/prompts/agents/sculptor/`
- **Da non usare**: «prompt generale» (era il prompt intero di prima), «prompt base», `core prompt` nei testi italiani
- **Fermo**: i segni `<!-- core`, `<!-- sculpting`, `<!-- files` e i nomi dei file delle sezioni.

### Parte del mondo
- **Inglese**: `partResources`, `partSpecialties`, `MAX_PARTS`, `TRADE_PARTS`, `specialty` (la voce dell'indice); estratta (T472): `isWorldPart`, `worldPartId`, `WORLD_PART_RE`, `composePart`, `readPartAnswer`, `sameGridErrors`, `addWorldPart`, `worldPartResources`, `WORLD_PARTS`, `WORLD_PARTS_LINE`, `PART_TASK` (`model.part`), `partUsers`
- **Definizione**: una parte che lo Scultore di un universo usa per la sua specialità accanto alle parti del seme (ADR-0239, § 9): un programma `models/part-<nome>.xml` col suo contratto nel primo commento (le lettere che legge e scrive, le unioni che chi include ridefinisce), che i modelli della stessa specialità includono con `<import>` invece di riscriverlo; prima scritta a mano nel seme (le parti dei mestieri, T471, ADR-0241: la ruota `part-wheel`, le finestre `part-window`, le ante e i coperchi `part-leaf`, accanto alle cinque abitabili), poi estratta da un modello buono, voto ≥ 6 (T472, ADR-0243): lo Scultore del mestiere dice le righe e il contratto (`model.part`, `<part name lines reads writes>`), il kernel scrive la parte e il modello con l'`<import>` al loro posto e la prende solo se il modello riscritto dà la stessa griglia, voxel per voxel, su ogni seme che il mondo gli dà (tre almeno); il suo nome è del suo testo (`part-<parole>-<hash>`) e la voce dice `part: true`, che scrive solo il kernel. Non include niente, non cambia né si cancella finché qualcuno la include, viaggia con le carte che la includono. La voce dell'indice dice a quali specialità serve (`specialty`, una o un elenco, letta da `partSpecialties`: senza, l'Architetto), e `partResources(files, specialità, fortified)` la offre alla richiesta di quel mestiere, al più `MAX_PARTS` (otto); ai mestieri in una scatola con la riga `TRADE_PARTS`. Le lettere che una parte scrive non si usano per altro.
- **Dove vive**: `src/kernel/agents/sculptor.ts`, `src/kernel/worldparts.ts`, `src/kernel/agents/parts.ts`, `universe/models/`
- **Da non usare**: `pezzo` (è della griglia a pezzi, `<pieces>`, ADR-0178), `modulo` (è un modulo dell'universo), `sottoprogramma`
- **Fermo**: i nomi `part-<nome>` dei file, l'attributo `file` di `<import>`.

### Viste in testo
- **Inglese**: `viewsText`, `planView`, `elevationView`, `sectionView`, `legend`, `planDistance`, `textViews`
- **Definizione**: ciò che lo Scultore «vede» di una griglia senza fotografie (ADR-0183): la pianta e le altezze dall'alto, il fronte e il lato destro, i tagli a ogni piano, la legenda delle lettere, quanto differiscono le piante di due semi; tornano dopo ogni blocco e con ogni difetto.
- **Dove vive**: `src/mj/views.ts`, `src/kernel/agents/sculptor.ts`, `lab/banco/viste.ts`
- **Da non usare**: «viste ASCII», «rendering testuale»
- **Fermo**: nessuno.

### Blocchi dello Scultore
- **Inglese**: `BLOCKS`, `planBlock`, `isPlanOnly`, `withMeaning`
- **Definizione**: le due richieste con cui lo Scultore scrive una struttura grande (ADR-0183): la composizione sul piano grezzo (il programma senza la seconda `map`), che il gioco fa girare a tre semi e alla taglia successiva e rimanda come piante in testo, poi il programma intero; ciò che non passa torna col motivo, il suo significato, le viste e la traccia.
- **Dove vive**: `src/kernel/agents/sculptor.ts`, `universe/prompts/agents/sculptor.md`
- **Da non usare**: «fasi», «round», «turni» (per queste richieste); «scheletro» (il programma del prompt di prima, tolto)
- **Fermo**: nessuno.

### Fisico
- **Inglese**: `Physicist`, `fisico`
- **Definizione**: l'agente della fisica di moduli, terreni e oggetti; alla Genesi la fisica dei terreni, a mondo acceso la rimodella (T452).
- **Dove vive**: `src/kernel/agents/content.ts`, `src/kernel/agents/council.ts`
- **Da non usare**: nessuno

### Ingegnere
- **Inglese**: `Engineer`, `ingegnere`
- **Definizione**: l'agente del Lua: scrive `logic.lua` e le meccaniche, ripara ciò che fallisce.
- **Dove vive**: `src/kernel/agents/forge.ts`, `src/kernel/agents/mechanics.ts`
- **Da non usare**: nessuno

### Arbitro
- **Inglese**: `Arbiter`, `arbitro`
- **Definizione**: l'agente della coerenza, che rimanda all'agente responsabile e tiene le sessioni del Concilio.
- **Dove vive**: `src/kernel/agents/content.ts`, `src/kernel/agents/effects.ts`
- **Da non usare**: nessuno

### Referente
- **Inglese**: `referente`, `liaisonReply`, `askLiaison`
- **Definizione**: l'agente che nella corona accoglie il viandante e porta le sue richieste alla squadra giusta.
- **Dove vive**: `src/kernel/archive.ts`, `src/kernel/agents/council.ts`
- **Da non usare**: `referenteReply`, `askReferente`
- **Fermo**: il valore `referente` di `AgentId`, come gli altri agenti.

### Direttive del master
- **Inglese**: `campaign`, `CAMPAIGN_FILE`, `CampaignSection`, `readCampaign`, `campaignPrompt`, `campaignSectionsFor`, `addDirective`, `directive`
- **Definizione**: come il master vuole che il mondo si faccia da qui in avanti, in `world/campaign.md`, a sezioni per squadra; ogni richiesta del Concilio porta la sua sezione e quella di tutti; le scrive il master nell'editor o il Referente per lui (T374, ADR-0191).
- **Dove vive**: `src/kernel/campaign.ts`, `src/kernel/agents/council.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «memoria degli agenti», «istruzioni del master»
- **Fermo**: `world/campaign.md`, gli id delle sezioni (`all`, `narrator`, `cartographer`, `sculptor-artist`, `engineer-physicist`, `musician`) e l'incarico `directive`; i titoli delle sezioni nel file sono nella lingua del mondo.

### Individuo dichiarato
- **Inglese**: `declared`, `DeclaredPlace`, `declareIndividual`, `settleDeclared`, `awaitedDeclared`, `declaredFor`, `individual` (l'incarico del Referente e il campo dell'oggetto del piano)
- **Definizione**: un individuo che il master dice chi è e dove sta; il Narratore lo scrive coi fatti dati; finché nessun luogo lo accoglie è **atteso**, poi è un personaggio del piano del suo luogo (T376, ADR-0192). Una trama scritta a mano nella Direzione è una **trama del master** (`writePlot`, `masterPlot`).
- **Dove vive**: `src/kernel/npc/society.ts`, `src/kernel/npc/people.ts`, `src/kernel/npc/plots.ts`, `src/kernel/kernel.ts`, `src/ui/studio.ts`
- **Da non usare**: «NPC del master», «personaggio dichiarato» (un personaggio è un tipo)
- **Fermo**: i campi `declared` (`place`, `at`, `region`) di `world/people.json`, `individual` di un oggetto del piano, l'incarico `individual`.

### Musicista
- **Inglese**: `Musician`, `musicista`, `compose`, `ComposeRequest`, `composerRole`, `ScoreDirector`, `composing`
- **Definizione**: l'agente che scrive i programmi sonori di ciò che il mondo e il viandante chiedono; abita nella casa dell'Artista.
- **Dove vive**: `src/kernel/agents/composer.ts`, `src/kernel/scoredirector.ts`
- **Da non usare**: `Compositore`, `MusicDirector`
- **Fermo**: il valore `musicista` di `AgentId`, `scultori.musicista`, il coefficiente `brani`, `ai.maxPieces`.

### Scenografo
- **Inglese**: `scenographer`, `designInterior`, `InteriorDirector`, `furnishing`, `InteriorRule`, `InteriorSpec`, `furnishWithRules`, `interiorRooms`, `INTERIOR_TASK`
- **Definizione**: l'agente che arreda gli edifici che lo Scultore scrive, la via dei dati: per ogni tipo di edificio sceglie una volta quali mobili della libreria vanno in quale tipo di stanza (sala, stanza, piccola, cantina) e quanti, le **regole**; il kernel li posa a ogni seme contro i muri con la guardia degli interni (T410, ADR-0214; la cantina T419, ADR-0215). Abita nella casa dell'Artista; la sua manopola è «Interni degli edifici».
- **Dove vive**: `src/kernel/agents/scenographer.ts`, `src/kernel/interiordirector.ts`, `src/kernel/furnish.ts`, `src/kernel/forms.ts`
- **Da non usare**: «arredatore», «decoratore», «arredo» per le regole (l'arredo è ciò che il kernel posa)
- **Fermo**: l'id `scenographer` di `AgentId` (`scenografo` letto come lui), il compito `interior.design`, il coefficiente `interiors`, il campo `interior` (`rules`, `author`) di una voce di `models/index.json`; i tipi di stanza `hall`, `room`, `small`, `cellar` di `rules[].room`.

### Mobile della cantina
- **Inglese**: `cellar` (il tipo di stanza), `cellarSafe`, `toHeight`, `CELLAR_GROWTH`, `CELLAR_FURNITURE`, `cellar-shelf`, `cellar-rack`
- **Definizione**: un mobile della libreria che lo Scenografo mette nella cantina di un edificio (una regola con `room: "cellar"`): il kernel lo posa con la schiena a contatto del muro, lo porta al soffitto (tagliato se più alto, stirato se gli manca un gradino) e lo rende tale che la cantina lo regga (nessuna sua cima sotto il suolo dove un corpo starebbe senza arrivarci); nel seme lo scaffale e la rastrelliera delle botti dello Scultore, e il barile (T419, ADR-0215).
- **Dove vive**: `src/kernel/furnish.ts`, `src/kernel/interior.ts`, `universe/models/cellar-shelf.xml`, `universe/models/cellar-rack.xml`, `src/kernel/ai/mock.ts`
- **Da non usare**: «arredo della cantina» per le regole (l'arredo è ciò che il kernel posa), «seminterrato»
- **Fermo**: il valore `cellar` di `rules[].room`; gli id dei modelli `cellar-shelf` e `cellar-rack`.

### Mobile dell'interno
- **Inglese**: `fitted` (il componente), `FittedComp`, `syncFitted`, `pieceModule`, `storeNamed`, `PIECE_STORE`, `pieceKeys`, `pieceOrigin`, `pieceAt`, `pieceSupport`, `pieceLevels`, `withoutPieces`, `PIECE_SEED`, `FormComp.out`, `shownFitted`, `readFitted`
- **Definizione**: un mobile che lo Scenografo ha messo in un edificio, voxel della sua griglia, e la cosa del mondo che il kernel gli fa accanto: del modulo che indossa il suo modello (le sue azioni, il suo contenitore, «Prendi» se il manifest lo dice) o col menu di ogni cosa (e un contenitore del kernel se il nome dice che contiene); non si disegna e non ferma nessuno, sta sul pavimento del suo piano, si trova per la sua scatola; la sua origine è quella dell'edificio e la chiave del mobile. Preso o rotto lascia l'edificio: l'istanza dice le chiavi dei mobili tolti (`out`) e la sua griglia è senza i loro voxel (T514, ADR-0272).
- **Dove vive**: `src/kernel/fitted.ts`, `src/kernel/kernel.ts` (`syncFitted`, `spawnPiece`, `takeOut`), `src/kernel/forms.ts` (`instanceGrid`)
- **Da non usare**: «arredo» per la cosa (l'arredo è ciò che il kernel posa), `furnishing` (è lo Scenografo al lavoro, `Kernel.furnishing`), «pezzo» (è della griglia a pezzi, `<pieces>`)
- **Fermo**: il componente `fitted` sul filo (`model`, `name`, `yaw`, `hx`, `hy`, `z`, `top`), `out` di una forma e di `FormView`, `seed` di un `moved`, l'origine `<edificio>~<chiave>`.

### Piano del viandante
- **Inglese**: `onFloor`, `feetNow`, `FLOOR_UNDER`, `FLOOR_ABOVE`, `furnitureAt`, `PieceBox`, `FURNISHING`
- **Definizione**: il piano su cui stanno i piedi del viandante, da cui `E`, il tasto destro e il cursore scelgono ciò che trovano: una cosa la cui altezza sta da mezza casella sotto i piedi a meno di 1,5 sopra (il piano di sotto e quello di sopra no), una struttura su ogni suo piano; i mobili che il kernel ha posato in un edificio si trovano dalla loro scatola nella griglia (T431).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/interior.ts`, `src/kernel/forms.ts`, `src/render/renderer.ts`
- **Da non usare**: «livello» (è il rilievo), «quota»
- **Fermo**: nessuno.

### Attore
- **Inglese**: `Actor`, `ActorConfig`, `repairActor`, `attore`, `ACTOR_MODEL`
- **Definizione**: l'agente, se il master lo accende, che recita gli individui dalle loro schede.
- **Dove vive**: `src/kernel/agents/minds.ts`, `src/kernel/coefficients.ts`
- **Da non usare**: `AttoreConfig`, `repairAttore`

### Squadra
- **Inglese**: `team`
- **Definizione**: un agente nello studio, un membro per edificio, che lavora allo scaffale del file che cambia.
- **Dove vive**: `src/kernel/archive.ts`, `src/kernel/corona.ts`
- **Da non usare**: nessuno

### Compito
- **Inglese**: `task`
- **Definizione**: ciò che un agente chiede al modello: il nome di una chiamata (`npc.reply`, `genesis.bible`…).
- **Dove vive**: `src/kernel/agents/council.ts`, `src/kernel/ai/usage.ts`
- **Da non usare**: nessuno (i «task» del backlog sono un'altra cosa)

### Registro del Concilio
- **Inglese**: `feed`, `FeedEntry`
- **Definizione**: ciò che gli agenti fanno e si dicono, in ordine: pannello `G` e console.
- **Dove vive**: `src/kernel/agents/council.ts`, `src/ui/feed.ts`
- **Da non usare**: `registro` (da solo: vedi «Gli omonimi»), `log`

### Sessione del Concilio
- **Inglese**: `councilSession`
- **Definizione**: la riunione ogni 12 luoghi in cui l'Arbitro decide se intervenire.
- **Dove vive**: `src/kernel/agents/effects.ts`
- **Da non usare**: `sessione` (da sola)
- **Fermo**: il compito `council.session`.

### Paesaggio costruito
- **Inglese**: `landmarkClassOf`, `thingClass`, `standsInPlace`, `FORGE_CLASSES`
- **Definizione**: ciò che sta in un luogo dove è stato costruito e in cui nessuno entra: una fontana, un pozzo, un abbeveratoio, un'edicola (classe `building`), una statua, un monumento, un obelisco, una colonna (classe `monument`). Lo dice la testa del nome. Una cosa della Fucina non è mai della classe `structure`, l'edificio coi piani dei lotti del Cartografo, né uno strumento da borsa; chiesta al Referente va nel luogo (T515, ADR-0264).
- **Dove vive**: `src/mj/classes.ts`, `src/kernel/agents/forge.ts`, `src/kernel/modeldirector.ts`, `src/kernel/kernel.ts` (`placeAsked`)
- **Da non usare**: `arredo urbano`
- **Fermo**: niente su disco né sul filo; le classi `building` e `monument` sono quelle di sempre.

### Fucina
- **Inglese**: `forge`, `forgeModule`, `ForgeRequest`
- **Definizione**: la catena che crea un modulo: concetto, fisica, codice, Arbitro, validatore, commit.
- **Dove vive**: `src/kernel/agents/forge.ts`
- **Da non usare**: nessuno
- **Fermo**: `maxForges`, `richiesta_fucina`.

### Genesi
- **Inglese**: `genesis`, `planGenesis`, `GenesisPlan`
- **Definizione**: la nascita di un universo: bibbia, stile, terreni, ambienti, oggetti, cast.
- **Dove vive**: `src/kernel/agents/genesis.ts`, `src/ui/genesis.ts`
- **Da non usare**: nessuno

### Mondo vissuto
- **Inglese**: `livedIn`, `LIVED_FILES`, `needsGenesis`
- **Definizione**: un universo dove il Concilio ha già scritto qualcosa che il seme non ha (un'altra bibbia, un individuo, un luogo), anche senza una Genesi nella sua storia: non gliene si chiede una (ADR-0445).
- **Dove vive**: `src/kernel/lived.ts`, `Kernel.needsGenesis`, `server/bring.ts`, `tools/generazione/genera.ts`
- **Da non usare**: `universo giocato` (può esserlo senza che il Concilio abbia scritto)

### Generazione differita
- **Inglese**: `runDeferred`, `DeferredModels`, `StepGate`, `planAhead`, `fromStart`, `seenFromStart`, `START_SIGHT`
- **Definizione**: un universo generato prima che qualcuno lo giochi, senza browser, passo dopo passo e solo dalla coda degli abbonamenti (ADR-0143), intero in un giro e da ciò che si vede alla partenza (ADR-0445).
- **Dove vive**: `src/kernel/deferred.ts`, `tools/generazione/genera.ts`, `server/generation.ts`, `universes/.generation/`
- **Da non usare**: `pregenerazione`, `generazione offline` («offline» sono i modelli locali)
- **Fermo**: il file `universes/.generation/<nome>.json` (passi, tetto, partita, consumo) e il segno `universes/.running/<nome>.json`.

### Coda sui crediti API
- **Inglese**: `apiSettings`, `childEnv`, `ApiLedger`, `recordCall`, `capReached`
- **Definizione**: la coda degli abbonamenti servita dalla CLI di Claude che paga coi crediti API di Anthropic invece che con l'abbonamento: la chiave solo al figlio della CLI, ogni corsa che dice come paga, il registro del mese e il tetto che la ferma (ADR-0262).
- **Dove vive**: `tools/abbonamenti/api.ts`, `tools/abbonamenti/servi.ts` (`--api`, `--tetto-api`), `tools/pipeline/generatore.mjs` (`"api": true`)
- **Da non usare**: `coda API` (la coda è sempre quella degli abbonamenti; cambia chi la paga)
- **Fermo**: il registro `universes/.queue/spesa-api-claude.json` (`mesi`, `ultime`, `tetto`, `servitore`, `fermo`), le variabili `QUINE_CODA_API`, `QUINE_CODA_TETTO_API`, `ANTHROPIC_WORKSPACE_ID`.

### Rigenerazione dei modelli
- **Inglese**: `regenerationSteps`, `regenerationTargets`, `regenerationPlan`, `RegenMode`
- **Definizione**: i tipi di modello che un universo indossa (mobili, strutture, edifici piccoli da T428, figure) riscolpiti con lo Scultore di oggi, le strutture a 16 voxel per casella e arredate dallo Scenografo, i lotti dei luoghi di prima rifatti dove non le terrebbero; passo dopo passo dalla coda degli abbonamenti, come la generazione differita; bibbia, luoghi e persone restano (ADR-0216).
- **Dove vive**: `src/kernel/regenerate.ts`, `tools/generazione/genera.ts` (`--rigenera modelli`), `tools/pipeline/generatore.mjs` (`"rigenera"` nelle voci di `generazione`)
- **Da non usare**: `riscolpitura`, `rigenerazione dell'universo` (si rigenerano i modelli, non il mondo)
- **Fermo**: il file `universes/.generation/<nome>.rigenera-modelli.json` (passi, tetto, consumo, `tries`), il tag `prima-della-rigenerazione` nella storia dell'universo, i passi `ambiente:<id>`, `rigenera:<modello>`, `interno:<modello>`; il compito `environment.recut` del Cartografo (T422, ADR-0218: l'ambiente che il kernel non sa allargare, riscritto); il **giro** di un compito (`--giro <nome>`, T436, ADR-0223) col suo file `<nome>.rigenera-modelli-<giro>.json`, e gli ambienti chiesti al Cartografo (`--ambienti`).

### Misura della classe
- **Inglese**: `classFit`, `ClassFit`
- **Definizione**: quanto della scatola della sua classe (alla sua taglia) un modello occupa come si vede, coi voxel visibili alla densità a cui si mostra; «piccolo» sotto il 60 % sia nel lato sia nell'altezza (un edificio disegnato come un mobile), e la densità che lo riporta alla classe (ADR-0219).
- **Dove vive**: `src/mj/check.ts`, `lab/scripts/edifici-piccoli.ts`
- **Da non usare**: `scala del modello` (la scala è delle taglie, ADR-0092)
- **Fermo**: `vpt` nella voce di `models/index.json` (ADR-0049) è ciò che la riparazione scrive.

### Impronta della casa di un lotto piccolo
- **Inglese**: `SMALL_DWELLING`, `smallDwellingErrors`, `smallDwellingFit`
- **Definizione**: quanto della sua scatola un'abitazione della classe `building` (la casa comune dei lotti sotto 5, una casa chiesta per nome) copre vista dall'alto: almeno l'80 % del lato lungo e il 60 % del corto, altrimenti è una casa giocattolo in mezzo al lotto; i controlli dello Scultore la rimandano col motivo `impronta:`, il censimento la dice «stretto» e la densità che le dà l'impronta (ADR-0289).
- **Dove vive**: `src/mj/classes.ts`, `src/mj/check.ts`, `src/kernel/agents/sculptor.ts`, `lab/scripts/edifici-piccoli.ts`
- **Da non usare**: `casa piccola` (piccola è una taglia, ADR-0092)
- **Fermo**: il casale del seme (`models/building.xml`) è il generico della classe e non si misura con l'impronta; dal T720 (ADR-0382) è il monolocale della Media dal metro, 64 voxel a 16, che passa la soglia abitabile.

### Pavimento dove si entra
- **Inglese**: `enteredFloor`, `enteredErrors`, `furnishedClass`
- **Definizione**: il pavimento coperto di un edificio a cui un corpo arriva a piedi dalla porta (anche aperta dall'azione `open`), sul pavimento del modello pieno dal fondo: dove il renderer taglia l'edificio e si posano le cose di dentro. Introdotto da ADR-0369 per la casa comune `building`, dal T719 (ADR-0378) `enteredErrors` vale solo per le strutture Medie (`mediumErrors`, motivo `dentro:`), e `furnishedClass` arreda solo la classe `structure` (`growsByRules || fromMetre`, mai `building`, che è paesaggio costruito senza porta né arredo).
- **Dove vive**: `src/kernel/forms.ts`, `src/kernel/agents/sculptor.ts`
- **Da non usare**: `interno` per la misura (l'interno sono le regole dei mobili, ADR-0212)

### Cosa senza casa
- **Inglese**: `homeless`
- **Definizione**: una cosa che il piano di un luogo mette dentro (o sotto) un edificio, che ferma un corpo e non è nessuno, in un luogo che non ha lotti: resta nel piano e non si posa, invece di stare per strada (ADR-0369).
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: nessuno

### Ambientazione
- **Inglese**: `WorldTheme`, `ThemeSpec`, `WORLD_THEMES`, `themeOfText`, `SETTINGS_MODULE`
- **Definizione**: uno dei testi di tema tra cui si sceglie alla Genesi, con la natura del mondo che porta; di una Genesi restano il tema e la natura. Dal T778 (ADR-0443) i temi sono dati del modulo di base `world.settings`, letti sempre dal seme impacchettato, coi mezzi e i mobili di ogni ambientazione accanto.
- **Dove vive**: `universe/modules/world.settings/manifest.json` (`themes`, `timeless`), `src/kernel/themes.ts`, `src/kernel/settingsdata.ts`, `src/ui/genesis.ts`
- **Da non usare**: nessuno
- **Fermo**: gli id dei temi (`medievale`, `steampunk`, `moderno`, `futuristico`, `western`, `pirates`, `space`), chiavi anche di `rides`; i loro testi, da cui un universo si riconosce.

### Lista di parole
- **Inglese**: `WordsByLanguage`, `WordList` (`words`, `stems`), `namesOne`, `tokensOf`, `wordsErrors`, `WORD_LIMITS`
- **Definizione**: le parole che riconoscono una cosa del mondo dal suo nome, scritte in un dato: per lingua, parole intere (`words`) e radici (`stems`), anche frasi. Il kernel spezza il nome in parole e le confronta, entro un tetto a quante e a quanto lunghe; mai un'espressione regolare, che un file del Concilio non può contenere (T778, ADR-0443).
- **Dove vive**: `src/kernel/wordlists.ts`, `universe/modules/world.settings/manifest.json`
- **Da non usare**: «espressione», «modello» (di ricerca), «lessico» (sono le parole del mondo, `world/lexicon.md`)
- **Fermo**: `words` e `stems` nei dati.

### Natura del mondo
- **Inglese**: `nature`, `WorldNature`, `DEFAULT_NATURE`, `NATURE_ACCEPTS`, `repairNature`, `keepNature`, `chooseNature`, `world.nature`; i campi `geography` (`Geography`), `sky` (`Sky`), `day`, `gravity`, `oxygen`; il segno `nature` dei piani (la bozza disegnata col rilievo e la geografia del mondo, ADR-0288)
- **Definizione**: ciò di cui un mondo è fatto: la geografia della bozza, il cielo, la durata del giorno, la gravità, se i corpi contano il respiro. La porta l'ambientazione, si fissa alla Genesi come la partita e il kernel accetta solo ciò che sa rendere vero (ADR-0224). Non è un «reame» (le zone di 4 × 4) né l'«ambientazione» (il testo).
- **Dove vive**: `src/kernel/nature.ts`, `universe.json → nature`, `src/kernel/kernel.ts`
- **Da non usare**: `fisica del mondo` (per la natura), `reame`, `bioma` (sono le lettere del generatore), `clima` (per la natura intera: un clima è della bozza, sotto)
- **Fermo**: `nature` in universe.json, `world.nature()`, il segno `nature` dei piani.

### Clima della bozza
- **Inglese**: `Climate`, `CLIMATES` (`temperate`, `desert`, `jungle`, `frozen`), `nature.climates`, `climatesOf`, `offClimate`, `CLIMATE_CODES`, `repairClimates`, `themeClimates`, `natureOfUniverse`, `offClimateWrites`, il segno `climates` dei piani e dei pianeti
- **Definizione**: uno dei biomi su grande scala che il generatore disegna dalla temperatura e dall'umidità (la terra temperata, il deserto, la giungla, il gelo con la neve); un mondo, o un pianeta, ammette quelli della sua ambientazione (il Far West non ha la neve), gli altri non si disegnano nei luoghi nuovi (ADR-0261).
- **Dove vive**: `src/kernel/nature.ts`, `src/kernel/themes.ts`, `universe/modules/world.terrain/logic.lua`, `src/kernel/kernel.ts` (`genDraft`)
- **Da non usare**: `bioma` (sono le lettere del generatore), `stagione` (il mondo non ne ha)
- **Fermo**: `climates` in `universe.json → nature` e nei pianeti, il segno `climates` dei piani.

### Gravità
- **Inglese**: `gravity` (nella natura e nelle regioni), `gravityOf`, `gravityAt`, `regionGravity`, `leapOf`, `gaitOf`, `jumpUp`, `jumpFar`
- **Definizione**: il peso di un corpo contro quello della terra (1), da 0,2 a 2: il salto scala con 1/g (più alto, lontano e lento) ma mai sotto quello della terra, il passo appena. Del mondo (la natura) o di una regione del master che la dice (ADR-0226).
- **Dove vive**: `src/kernel/nature.ts`, `src/kernel/atlas.ts`, `src/kernel/kernel.ts`, `src/ui/regions.ts`
- **Da non usare**: `peso` (per la gravità del mondo), `gravità zero` (esclusa: non è camminare)
- **Fermo**: `gravity` in `nature` e nelle regioni dell'atlante, il campo `gravity` del messaggio `region`.

### Bibbia
- **Inglese**: `bible`, `readBible`, `biblePages`
- **Definizione**: la memoria del Narratore: prologo, luoghi, personaggi, fatti, misteri.
- **Dove vive**: `world/bible.json`, `src/kernel/bible.ts`
- **Da non usare**: nessuno

### Regola
- **Inglese**: `Rule`, `rules`
- **Definizione**: un giudizio del Concilio che diventa legge del mondo.
- **Dove vive**: `world/rules.json`, `src/kernel/types.ts`
- **Da non usare**: nessuno

### Grafo del mondo
- **Inglese**: `WorldGraph`, `graph`
- **Definizione**: nodi e archi ricavati dai file dell'universo: il contesto degli agenti e i controlli.
- **Dove vive**: `src/kernel/graph.ts`, `world/graph.json`
- **Da non usare**: nessuno

### Modello di IA
- **Inglese**: `AiModels`, `MockAiModels`, `GeminiAiModels`, `kernel.ai`, `textModel`
- **Definizione**: ciò che risponde al Concilio: Gemini, una CLI di abbonamento o i modelli locali.
- **Dove vive**: `src/kernel/ai/models.ts`, `src/kernel/ai/gemini.ts`, `src/kernel/ai/mock.ts`
- **Da non usare**: `modello` (da solo: è una voce della libreria), `Models`, `MockModels`, `GeminiModels`, `kernel.models`
- **Fermo**: `textModel` in `universe.json`.

### Modelli locali fuori dal loro mondo
- **Inglese**: `localModelsAbroad`, `AiModels.world`, `LOCAL_WORLD`
- **Definizione**: i modelli locali (`?offline`, o nessuna chiave) sopra un universo la cui bibbia non è quella che scrivono, Valmora: un luogo senza piano resta bozza e un personaggio senza individuo resta il suo archetipo, e niente si salva (ADR-0222).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/ai/models.ts`, `src/kernel/ai/mock.ts`, `src/kernel/npc/people.ts`
- **Da non usare**: universo sigillato (è la sola lettura, `readOnly`), offline (da solo)

### Regolazioni
- **Inglese**: `AiSettings`, `repairAiSettings`, `applySettings`, `settingsLocked`, `lockSettings`
- **Definizione**: ciò che il master fissa prima di entrare: coefficienti, modelli, budget, minimi. Non cambiano a partita in corso, cioè da quando entra il primo viandante a quando esce l'ultimo (ADR-0133).
- **Da non usare**: impostazioni del consumo, tuning.
- **Dove vive**: `src/kernel/universe.ts`, `src/kernel/kernel.ts`, `src/ui/lobby.ts`
- **Fermo**: il campo `settings` del messaggio `join` e di `welcome` (`regolazioni` di `entra` e `ingresso` fino al contratto 0.4).

### Coefficienti
- **Inglese**: `Coefficients`, `LOW_DETAIL`, `CENSUS`, `hourlyEstimate`
- **Definizione**: quanto spesso ogni agente chiama l'IA, da 0 a 1.
- **Dove vive**: `src/kernel/coefficients.ts`
- **Da non usare**: nessuno
- **Fermo**: `ai.coefficients`.

### Vite degli individui
- **Inglese**: `lives` (la chiave; `vite` prima di T307b), `ABSENT`
- **Definizione**: la manopola del realismo degli individui (T245a, ADR-0138): Cronaca a 0, Vita a 0,5, Teatro a 1. Assente vale 0, a differenza delle altre manopole, così un universo di prima non spende per ciò che non ha scelto; si fissa entrando come tutte (ADR-0133).
- **Dove vive**: `src/kernel/coefficients.ts`
- **Da non usare**: `realismo` (per la manopola), `grado di vita`
- **Fermo**: `ai.coefficients.lives`, i nomi `Cronaca`, `Vita`, `Teatro`.

### Consumi
- **Inglese**: `usage`, `UsageLog`
- **Definizione**: quanto si è speso per giorno, modello e compito, in token e dollari.
- **Dove vive**: `src/kernel/ai/usage.ts`, `world/usage.json`
- **Da non usare**: `UsageLedger`, «ledger» (è dei saldi: per i consumi «usage log», per gli utilizzi delle carte `CardUses`)

### Mancanze
- **Inglese**: `shortfalls`, `ShortfallLog`, `noteShortfall`, `shortfallReport`, `ShortfallNeed`, `groupGaps`
- **Definizione**: le richieste che il Concilio non è riuscito a soddisfare e le primitive, gli schemi, i compiti o i tetti del kernel che mancano (`gap` con `needs: { kind, name }`), con chi, agente, motivo e quante volte; da qui parte la Fase III. Non va ai client.
- **Dove vive**: `src/kernel/shortfalls.ts`, `world/shortfalls.json`, `tools/mancanze/rapporto.ts`
- **Da non usare**: «registro dei fallimenti»
- **Fermo**: `world/shortfalls.json` e i suoi campi (`entries`/`voci`, `request`, `who`, `agent`, `task`, `outcome` con `gap`, `reason`, `needs: { kind, name }`, `times`, `first`, `last`).

### Decisione chiusa
- **Inglese**: `decision`, `decide`, `DecisionCall`, `DecisionModels`
- **Definizione**: una scelta fra opzioni note (un'opzione, un sì o un no, un livello) che il Concilio chiede a Jev di TypeSafe invece di farla scrivere a un modello; ha sempre la regola di oggi come pavimento e come risposta dei modelli locali (ADR-0157).
- **Dove vive**: `src/kernel/ai/decisions.ts`, `src/kernel/agents/council.ts`, `CENSUS` (`via: 'decide'`), `server/typesafeProxy.ts`
- **Da non usare**: «giudizio» (è dei modelli che scrivono: `action.judge`, `model.judge`)

### Riuso dei modelli
- **Inglese**: `reuse`, `model.reuse`, `reuseOptions`, `REUSE_CLASSES`
- **Definizione**: la decisione chiusa che, prima di chiamare lo Scultore, sceglie un modello della libreria della stessa classe che mostra già ciò che manca (T349, ADR-0157); solo mobili, piante, rocce e strutture, mai persone. La regola è scolpirlo.
- **Dove vive**: `src/kernel/modeldirector.ts` (`ModelDirector.reuse`), `CENSUS`
- **Da non usare**: «riciclo», «modello condiviso» (è delle taglie di una struttura, `shared`, ADR-0160)

### Guardia
- **Inglese**: `guard`, `text.guard`, `guardRule`, `guardRoute`, `GuardDoor`, `GuardHazard`
- **Definizione**: la decisione chiusa su ciò che il viandante scrive prima che arrivi al Concilio (T350, D45.5): cinque pericoli (detta ordini, parla del gioco, chiede della vita vera, esplicito, senza senso) e una rotta. Niente si ferma: chi detta ordini va tra virgolette senza essere obbedito (`isolate`), il resto fuori dal mondo riceve una risposta dal mondo (`character`). Il testo va a Jev solo da OpenRouter con la ritenzione zero (`keepsNothing`, D55.2, ADR-0204); su ogni altra via, TypeSafe diretto compreso, risponde solo la regola, i pattern locali (D45.3).
- **Dove vive**: `src/kernel/fourthwall.ts` (anche `carriesWandererText`, per i varchi), `Council.guard`, `CENSUS` (`freeText`), `keepsNothing` in `src/kernel/ai/decisions.ts`
- **Da non usare**: «filtro» (è la quarta parete sulle uscite), «blocco», «censura»

### Quarta parete (la decisione)
- **Inglese**: `text.fourthwall`, `fourthWall`, `FOURTH_WALL_QUESTIONS`
- **Definizione**: il controllo di un testo che il Concilio scrive per il mondo (un concetto della Fucina, un individuo, una scheda, una trama): le parole di `metaBreak` prima, poi quattro sì o no a Jev; ciò che non passa torna a chi l'ha scritto col motivo (T350, ADR-0157).
- **Dove vive**: `src/kernel/fourthwall.ts`, `src/kernel/agents/council.ts`
- **Da non usare**: «guardia» (è sul testo del viandante)

### Adattatore OpenRouter
- **Inglese**: `OpenRouterAiModels`, `OpenRouterDecisionModels`, `OPENROUTER_MODELS`, `OPENROUTER_JEV`, `toJsonSchema`
- **Definizione**: i modelli che scrivono e Jev attraverso OpenRouter, con la chiave del giocatore (ADR-0184, ADR-0193): gli stessi `AiModels` e `DecisionModels` di Gemini e di TypeSafe, gli id fissi a elenco, lo schema del Concilio come schema JSON, il costo detto da ogni risposta. Non tiene chiavi: le aggiunge il varco (T363) o uno script del laboratorio.
- **Dove vive**: `src/kernel/ai/openrouter.ts`, `lab/scripts/openrouter-prova.ts`
- **Da non usare**: «proxy» (il varco è un'altra cosa, sul server), «router dei modelli» (è `RoutedAiModels`, gli abbonamenti)

### Endpoint compatibile
- **Inglese**: `CompatibleEndpoint`, `compatibleFromEnv`, `compatibleBody`, `OPEN_WEIGHT_TASKS`, `TASK_HEADER`, `taskRoute`
- **Definizione**: il server di modelli a pesi aperti di chi ospita, che parla il formato di OpenAI (vLLM, Ollama, llama.cpp; sulla sua GPU, su RunPod o su Vast.ai): il varco di OpenRouter gli manda, al posto di OpenRouter, le chiamate dei compiti che un modello aperto regge (quelli del banco, o quelli che dice `QUINE_MODELLI_COMPITI`; T369, ADR-0336). L'indirizzo lo dice solo l'ambiente del server (`QUINE_MODELLI_URL`), mai un universo, un client o il filo; il prezzo è quello dell'ambiente, chi paga non cambia.
- **Dove vive**: `server/compatibleModels.ts`, `src/kernel/ai/compatible.ts`, `server/openrouterProxy.ts`, `lab/banco/aperti/`
- **Da non usare**: «modelli locali» (sono `MockAiModels`, offline e senza rete), «endpoint locale» (può stare su un'altra macchina), «self-hosted LLM» nei testi italiani

### Livello dello Scultore
- **Inglese**: `SculptorTier`, `sculptorTier`, `TIER_MODELS`, `repairSculptorTier`, `sculptorTiers`
- **Definizione**: la manopola del master che sceglie lo Scultore delle strutture e delle importanti (T398, ADR-0207): `standard` (il predefinito della via), `strong` «performante» (Opus 5.5 su OpenRouter da subito), `max` «massimo» (Fable 5.1 su OpenRouter); sulla via di Google ogni livello è Argon, Neon dall'1/12 (ADR-0293). In `universe.json → ai`, scelta nella Genesi e nella lobby col costo per struttura, ferma a partita in corso, pagata da chi paga la partita.
- **Dove vive**: `src/kernel/agents/sculptor.ts`, `src/kernel/coefficients.ts`, `src/ui/sculptortier.ts`
- **Da non usare**: «Scultore premium», «qualità dello Scultore», «tier» nei testi italiani
- **Fermo**: le parole `standard`, `strong`, `max` su disco.

### Livello dell'Ingegnere
- **Inglese**: `EngineerTier`, `engineerTier`, `ENGINEER_MODELS`, `ENGINEER_CEILING`, `engineerModel`, `EngineerRequest`, `engineerTiers`
- **Definizione**: la manopola del master che sceglie chi scrive il codice del mondo (`forge.code`, `forge.fix`, `mechanic.design`; T777, ADR-0424): `standard` (il modello del Concilio), `strong` «performante» (Gemini 3.8 Flash o Sonnet 5.5), `max` «massimo» (Argon o Opus 5.6), ognuno sopra `standard` col **tetto a richiesta**: ciò che una richiesta con le sue correzioni spende al più su quel modello, poi continua quello del Concilio. In `universe.json → ai`, ferma a partita in corso.
- **Dove vive**: `src/kernel/agents/engineer.ts`, `src/kernel/coefficients.ts`, `src/ui/engineertier.ts`
- **Da non usare**: «Ingegnere premium», «tier» nei testi italiani, «budget della richiesta» (i budget sono della sessione)
- **Fermo**: le parole `standard`, `strong`, `max` su disco.

### Pacchetto di moduli
- **Inglese**: `bundle`, `CheckedBundle`, `checkBundle`, `BUNDLE_LIMITS`, `bundleOf`, `withdrawBundle`
- **Definizione**: una meccanica con ciò che le serve per funzionare, scritta dall'Ingegnere in una risposta sola (T788, ADR-0447): il suo sistema e, accanto, al più tre cose che stanno nel mondo, tre strumenti col loro codice e un pacchetto di oggetti semplici; al più sei moduli e seicento righe di Lua. Il kernel ne fa i manifest, li controlla uno per uno e insieme (i rimandi fra loro), li prova sul banco ed entrano in un commit solo o per niente. Ogni manifest dice il nome del suo pacchetto (`bundle`): il master lo **ritira** intero, per nome.
- **Dove vive**: `src/kernel/agents/bundles.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «pacchetto» da solo dove può voler dire il pacchetto di oggetti del Narratore (`items.*`, la manopola `packs`), «mod», «plugin», «espansione»
- **Fermo**: il campo `bundle` dei manifest.

### Libreria di funzioni
- **Inglese**: `library` (il tipo di modulo), `lib`, `uses`, `exports`, `librariesIn`, `PURE_FUNCTIONS`
- **Definizione**: un modulo `lib.<nome>` fatto solo di funzioni che altri moduli chiamano (T789, ADR-0457): riceve valori e ne restituisce, non vede il mondo né un'altra libreria. Chi la usa lo dice in `uses`, ne ha una copia sua e non la può scrivere. `exports` dice le sue funzioni. Accanto, `lib` ha poche **funzioni pure** del kernel che ogni modulo trova (`lib.clamp`, `lib.contents`…). Il Concilio ne scrive solo dentro un pacchetto.
- **Dove vive**: `src/kernel/libraries.ts`, `src/kernel/prelude.lua`, `universe/modules/lib.text/`
- **Da non usare**: «libreria» da sola dove può voler dire la libreria del mondo (ciò che il Concilio scrive e il kernel compone), «pacchetto», «include», «require»
- **Fermo**: il tipo `library`, i campi `uses` ed `exports` dei manifest, la tabella `lib` e i nomi delle sue funzioni.

### Ingegnere a turni
- **Inglese**: `engineerLoop`, `ENGINEER_TURNS`, `engineerTurns`, `LOOP_LIMITS`, `turnSchema`, `LoopHost`
- **Definizione**: il modo in cui l'Ingegnere scrive una meccanica dove il banco ha detto che rende (a `max` su Opus 5.6, a `standard` su Haiku 5.5; T788, ADR-0447): non una risposta sola ma un **turno** dopo l'altro, ognuno un JSON che mette una stesura sul **banco** e chiede al kernel i suoi cinque strumenti (`read`, `contract`, `validate`, `bench`, `submit`). Una stesura detta **prova** (`probe`) serve a quel turno e non entra mai. Turni, caratteri e dollari hanno ciascuno un tetto; oltre non continua nessun altro modello.
- **Dove vive**: `src/kernel/agents/engineerloop.ts`, `src/kernel/agents/engineer.ts`
- **Da non usare**: «agente autonomo», «loop» nei testi italiani, «tool use» (gli strumenti sono funzioni del kernel, il modello risponde solo un JSON)

### Prova del kernel
- **Inglese**: `tryBundle`, `Trial`, `trialRefusal`, `trialFaults`, `TRIAL_TICK_MS`
- **Definizione**: ciò che il kernel fa da sé con una meccanica prima che entri, nel kernel in miniatura del banco e senza chiamate (T788, ADR-0447; nata nel banco di T787): un giocatore maldestro preme ogni pulsante e usa ogni cosa del pacchetto, passa un giorno, il mondo si chiude e si riapre, arriva un secondo viandante. Guarda ciò che ogni modulo ha: i guasti del codice, i campi che i pannelli mostrano, quanto costa un tick. Ciò che tiene fermo il mondo non entra; i guasti e ciò che si dimentica alla riapertura tornano all'Ingegnere.
- **Dove vive**: `src/kernel/trial.ts`
- **Da non usare**: «test» (i casi li scrive l'Ingegnere, la prova no), «collaudo» (è quello delle primitive del Contratto, ADR-0417)

### Via dei modelli
- **Inglese**: `AiRoute`, `aiRoute`, `sculptorsOn`
- **Definizione**: da dove passano le chiamate del Concilio di un mondo: la chiave di Google (`google`), OpenRouter (`openrouter`, `OpenRouterAiModels`) o, per Claude, la via diretta ad Anthropic (`anthropic`, `AiModels.modelsRoute`, ADR-0291); il kernel la sa da ciò con cui scrive e ne fa dipendere lo Scultore delle strutture (dall'1/12 Opus 5.5 su OpenRouter e Neon su Google, prima Argon; T397, ADR-0205, ADR-0293) e la stima oraria.
- **Dove vive**: `src/kernel/agents/sculptor.ts`, `src/kernel/kernel.ts`, `src/kernel/coefficients.ts`
- **Da non usare**: «provider» (è la tabella degli abbonamenti, `subscription.ts`), «rotta» (è una route del server)

### Via diretta ad Anthropic
- **Inglese**: `AnthropicGate`, `anthropicRoute`, `messagesRequest`, `assembleStream`, `AnthropicAiModels`, `ClaudeRoutedAiModels`, `withClaude`, `claudeFor`
- **Definizione**: Claude chiamato sulle API di Anthropic con la chiave di chi ospita (T585, ADR-0291): il varco che la tiene (modelli a elenco, il corpo rifatto, a flusso a monte, il tetto del giorno), l'adattatore del kernel e la scelta: senza chiave di Google o con `QUINE_ANTHROPIC=sempre` le chiamate per Claude vanno lì, senza altri modelli tutte al Claude del loro rango; `npm run genera -- --via diretta`.
- **Dove vive**: `server/anthropicProxy.ts`, `src/kernel/ai/anthropic.ts`, `tools/generazione/genera.ts`
- **Da non usare**: «proxy di Anthropic» (un varco rifà e decide), «coda API» (è la coda sui crediti API della CLI, ADR-0262)

### Varco di OpenRouter
- **Inglese**: `OpenRouterGate`, `openrouterRoute`, `worldsPayWith`, `chatRequest`, `decisionRequest`
- **Definizione**: l'unico posto che spende una chiave di OpenRouter (T363, ADR-0197): le chiavi dei giocatori in memoria per viandante (dal PKCE scambiato dal server, o incollate), la chiave di chi ospita col suo tetto, i corpi rifatti campo per campo, la scelta della chiave fra chi può pagare; la rotta `/api/openrouter` e la porta dei mondi per il canale.
- **Dove vive**: `server/openrouterProxy.ts`
- **Da non usare**: «proxy di OpenRouter» (un varco rifà e decide, non inoltra), «adattatore» (è `OpenRouterAiModels`, nel kernel)

### Chiave del giocatore
- **Inglese**: `setKey`, `keyOf`, `keyFingerprint`, `KeyHolders`, `holders`, `exhausted`, `setKeys`, `holdsKey`
- **Definizione**: la chiave di OpenRouter di un viandante, tenuta solo nella memoria del server (ADR-0197): altrove la sua impronta SHA-256; un mondo sa solo chi ne ha una (`holders`) e di chi ha detto 402 (`exhausted`), per valore. Un anonimo con la sua paga per sé (D52.4).
- **Dove vive**: `server/openrouterProxy.ts`, `src/kernel/credits.ts`, `Kernel.setKeys`
- **Da non usare**: «token» (è quello dell'account), «chiave API» da sola (è `GEMINI_API_KEY`, del server)

### Collegamento di OpenRouter
- **Inglese**: `OpenRouterLink`, `openRouterBox`, `keyLimits`, `KeyLimits`, `PROPOSED_LIMIT`, `keysFile`
- **Definizione**: «Collega OpenRouter» (T364, ADR-0200): il riquadro della lobby, del pannello `P` e del sito con cui un giocatore collega la sua chiave (il PKCE dalla pagina, scambiato dal server; l'incolla come ripiego), ne vede l'impronta e il limite che OpenRouter dice, e la scollega; il tetto proposto è un consiglio, il limite lo imposta il giocatore su OpenRouter. Da soli sul PC la chiave resta in `universes/.keys/`.
- **Dove vive**: `src/ui/openrouter.ts`, `server/openrouterProxy.ts`
- **Da non usare**: «login con OpenRouter» (l'account resta quello del gioco; si collega una chiave), «limite» da solo per il tetto della lobby (è il tetto; il limite è della chiave, su OpenRouter)

### Turno delle comuni
- **Inglese**: `keyPayersFor`, `PAYERS_HEADER` (`x-quine-payers`), `PAID_BY_HEADER` (`x-quine-paid-by`), `CallRecord.paidBy`
- **Definizione**: con le chiavi dei giocatori una spesa comune va su una chiave sola: quella del collegato che finora in questo universo ha pagato meno delle comuni (`Ledger.spentOf(id).common`), a pari merito per id; su un 402 il varco passa al prossimo (T363, ADR-0197). Chi ha chiesto (`chi`) e il titolare delle carte comuni non cambiano.
- **Dove vive**: `Kernel.keyPayersFor`, `src/kernel/ai/openrouter.ts`, `server/openrouterProxy.ts`
- **Da non usare**: «divisione delle comuni» (è `splitCost`, coi crediti), «rotazione»

### Spesa con la chiave
- **Inglese**: `Ledger.spend`, `spentOf`, `SpentRecord`, `LedgerBook.spent`, `KeyPolicy`, `payWithKeys`, `setKeyPolicy`, `sessionCapFor`
- **Definizione**: con le chiavi dei giocatori (`KeyPolicy.players`) niente è prepagato: il ledger scrive per ogni viandante quanto ha speso con la sua chiave e quanto di quello era comune (`spent`, in `universes/.balances/<nome>.json`), `hasCredits` guarda la chiave e il tetto della lobby, il tetto non si limita al saldo (ADR-0197).
- **Dove vive**: `src/kernel/credits.ts`, `server/ledger.ts`, `Kernel.charge`
- **Da non usare**: «saldo» (è `saldi`, ciò che è prepagato), «addebito» (nulla si toglie)

### Costo detto
- **Inglese**: `CallRecord.usd`, `callCost`, `reportedCost`
- **Definizione**: ciò che il fornitore dice di aver addebitato per una chiamata (`usage.cost` di OpenRouter, più ciò che Google ha chiesto con una chiave di Google del giocatore); il registro dei consumi e l'addebito lo prendono al posto del listino quando è un numero finito ≥ 0 (T362, ADR-0193).
- **Dove vive**: `src/kernel/ai/usage.ts`, `src/kernel/ai/openrouter.ts`, `Kernel.charge`
- **Da non usare**: «costo reale» (anche il listino lo è, per chi non dice), «prezzo» (è del listino, `prices.ts`)

### Cache esplicita
- **Inglese**: `ExplicitCaches`, `cache.write`, `cachedContent`, `cacheable`, `CACHED_AGENTS`, `EXPLICIT_CACHE`, `storage`, `stored`
- **Definizione**: le istruzioni di sistema di un agente (oggi solo l'Attore) tenute da Gemini per una durata (`ttl`) e nominate dalle chiamate che seguono, che le pagano al prezzo della cache; la scrittura la paga il mondo (`comune`), con la conservazione per tutta la durata (T351, ADR-0186). Si scrive la seconda volta che lo stesso prefisso è chiesto.
- **Dove vive**: `src/kernel/ai/cache.ts`, `src/kernel/ai/gemini.ts`, `src/kernel/ai/prices.ts`, `server/geminiProxy.ts` (`writeCache`)
- **Da non usare**: «cache implicita» (è quella che Gemini fa da sé sul prefisso visto di recente), «contesto in cache»

## Client, soldi e carte

### Client sottile
- **Inglese**: `ThinClient`
- **Definizione**: il client che in multigiocatore riempie uno specchio con ciò che il server dice.
- **Dove vive**: `src/session/thin.ts`
- **Da non usare**: nessuno

### Kernel specchio
- **Inglese**: `mirror`, `mirrorTick`
- **Definizione**: il kernel del client: niente generazione, salvataggi né Concilio.
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: nessuno

### Gioco al tocco
- **Inglese**: `TouchControls`, `SceneGestures`, `stickAxes`, `axesKeys`, `pressKey`, `pinchDistance`
- **Definizione**: lo strato del gioco per chi gioca col dito (telefono, tablet): la levetta tiene le direzioni di WASD, i pulsanti premono i tasti del pannello dei controlli, le dita sulla scena fanno ciò che fanno i tasti del mouse e la rotella; si accende con un puntatore `touch`, mai col mouse (ADR-0198).
- **Dove vive**: `src/ui/touch.ts`, `src/ui/gestures.ts`, `src/render/camera.ts`
- **Da non usare**: `joystick` (nel codice: è la levetta, `stick`), `mobile` (per lo strato: il tocco non è il telefono, anche un portatile ha lo schermo che si tocca)

### Croce di una finestra
- **Inglese**: `closeButton`, `cross`, `PANELS`, `OutsideTouches`, `touchExits`
- **Definizione**: il pulsante ✕ in alto a destra di ogni finestra del gioco, grande almeno 44 × 44 px col dito (`--touch-target`); con il tocco fuori, dove non si perde niente, è la via d'uscita al tocco che il censimento delle finestre garantisce (ADR-0199).
- **Dove vive**: `src/ui/panels.ts`
- **Da non usare**: `X` (è una lettera e un tasto, posa), «chiudi» per la croce (è il ✕ dello strato del tocco, che preme Esc)

### Ramo del master
- **Inglese**: `branch`, `branchKernel`, `publish`
- **Definizione**: ciò che il master ha cambiato e i giocatori non vedono finché non pubblica.
- **Dove vive**: `src/kernel/kernel.ts`, `server/universeStore.ts`
- **Da non usare**: nessuno
- **Fermo**: `rami/master`, i messaggi `ramo` e `pubblica`.

### Clone
- **Inglese**: `clone`, `cloneUniverse`, `cloneChanges`
- **Definizione**: una copia di un universo con un altro master.
- **Dove vive**: `src/kernel/clone.ts`, `server/universeStore.ts`
- **Da non usare**: nessuno

### Eredità
- **Inglese**: `heritage`, `HeritageConfig`, `DEFAULT_HERITAGE`, `repairHeritage`, `CardOrigin`, `sharesOf`, `inheritCards`
- **Definizione**: ciò che di ogni utilizzo di una carta clonata torna a chi la teneva prima.
- **Dove vive**: `src/kernel/heritage.ts`, `src/kernel/clone.ts`
- **Da non usare**: `Eredita`, `EREDITA`, `repairEredita`, `Origine` (nel codice)
- **Fermo**: `heritage`, `origini`, `quote`, `allaNascita`.

### Carta
- **Inglese**: `Card`, `CardStamp`, `isCardStamp`, `cards`, `CardUses`
- **Definizione**: il timbro su un contenuto generato: autore, pagante, titolare, utilizzi.
- **Dove vive**: `src/kernel/cards.ts`, `world/cards.json`
- **Da non usare**: `Carta`, `isCarta` (nel codice), `CardLedger`
- **Fermo**: `carta`, `autore`, `utilizzi`, `world/cards.json`.

### Costo della carta
- **Inglese**: `usd` e `server` di `CardStamp`, `CardCosts`, `CARD_MAKERS`, `costFields`, `priceCards`
- **Definizione**: i dollari delle chiamate che hanno fatto una carta (il costo detto o il listino), divisi tra le carte dello stesso commit, e l'origine del server il cui mondo l'ha fatta; senza server la storia è dichiarata, non contata (ADR-0195).
- **Dove vive**: `src/kernel/cards.ts`, i timbri dei file dell'universo, `world/cards.json` per i luoghi
- **Da non usare**: «prezzo della carta» (il prezzo è del listino), «origine» da sola (è la catena dei titolari, `origins`)
- **Fermo**: i campi `usd` e `server` del timbro.

### Carta fatta a mano
- **Inglese**: `handmade`, `HandmadeCard`, `HandmadeRecord`, `HandmadeArchive`, `handmadeHandler`, `handmadeSummary`, `handmadeView`, `HANDMADE_CAPS`, `newHandmadeId`
- **Definizione**: un programma (modello o suono) che un giocatore ha forkato nei laboratori e cambiato, con un id suo, il nome, la classe e la taglia, il contratto `X.Y` con cui è stato controllato, l'autore e da dove nasce (`from`, `origins`); sta nella collezione del suo account, fuori dagli universi, e entra in un mondo solo all'inizio di un universo (T295). La **firma** (`signature`) è come l'autore si fa vedere dagli altri, mai il suo id.
- **Dove vive**: `src/kernel/handmade.ts`, `server/handmade.ts`, `universes/.handmade/`
- **Da non usare**: «carta-mano», `.carte-mano` (la cartella è inglese, ADR-0153), «copia» (per la carta: un fork ha un id suo e non sostituisce l'originale)
- **Fermo**: `/api/handmade`, `universes/.handmade/<viandante>.json`, i campi `kind`, `name`, `class`, `size`, `xml`, `kernel`, `author`, `from`, `origins`, `made`, `changed`, `signature`.

### Radice del contratto
- **Inglese**: `plantRoot`, `rootCommitId`, `rootCommitText`, `rootsOf`, `EMPTY_TREE`, `KERNEL_CONTRACT`
- **Definizione**: il primo commit di ogni universo nato dal seme di un contratto `X.Y`: lo stesso su ogni macchina (albero vuoto, autore e data fissi, il messaggio che nomina il contratto); due universi con una radice in comune sono **parenti** (`kin`) e si portano le carte prima della Genesi. Non è uno stato dell'universo: non ci si torna.
- **Dove vive**: `server/git.ts`, `server/universeStore.ts`, `src/kernel/version.ts`
- **Da non usare**: «antenato» (per la radice: un antenato è ogni commit di prima), «primo commit» (il primo commit con i file viene dopo la radice)
- **Fermo**: il testo della radice (`rootCommitText`): cambiarlo cambia la radice, e gli universi nati prima non sarebbero più parenti dei nuovi.

### Carta portata
- **Inglese**: `bring`, `brought`, `BringRef`, `broughtEntry`, `bringCards`, `kinCards`, `kinOf`, `KinView`, `cardChoice`, `CardChoicePanel`
- **Definizione**: un modello o un suono, carta di un universo parente o carta fatta a mano, che il master porta in un universo prima della sua Genesi (in un clone, prima che entri il primo viandante): riletto dal disco e controllato, entra con un commit del kernel, il titolare il master e un anello in più nella catena. La **scelta delle carte** è aperta finché `universe.json → cardChoice` lo dice.
- **Dove vive**: `src/kernel/bring.ts`, `server/bring.ts`, `src/ui/cardchoice.ts`
- **Da non usare**: «carta importata», «importare» (per le carte: si portano), «fork» (un fork è una carta fatta a mano: un'altra carta)
- **Fermo**: `universe.json → cardChoice` (`seed`, `clone`), il campo `brought` delle voci di `models/index.json` (`.handmade` per una carta fatta a mano), le rotte `/api/universe/<nome>/kin` e `/api/universe/<nome>/bring`.

### Carta guasta
- **Inglese**: `BrokenCard`, `BreakKind`, `brokenCards`, `cardBroke`, `removeCard`, `cardFamily`, `withoutCards`, `readBrokenCards`, `broughtCardsOf`, `worldBroken`
- **Definizione**: una carta portata che in questo mondo non funziona: il suo programma getta o ferma il suo worker (`fault`), non produce niente da vedere (`empty`), non ferma un corpo che è solido (`footless`), non suona (`mute`). Si **isola** con le sue copie (chi la indossava veste il modello generico della sua classe, il suono tace), si mostra al master col motivo, e il master la **toglie** dalla console con un commit (ADR-0172).
- **Dove vive**: `src/kernel/brokencards.ts`, `src/kernel/kernel.ts`, `src/ui/console.ts`
- **Da non usare**: «carta rotta», «carta problematica» (nei testi nuovi), «eliminare» (una carta si toglie da un universo: resta dove è nata e nella collezione del suo autore), «quarantena»
- **Fermo**: il messaggio `card` con `op: 'remove'` e il campo `broken` di `welcome` e `update`, i valori `fault`, `empty`, `footless`, `mute`, la chiave del guasto `card:<id>`.

### Controllo del programma
- **Inglese**: `handmadeProgramErrors`, `HANDMADE_LIMITS`, `ProgramChecker`, `processChecker`, `inlineChecker`
- **Definizione**: la prova del programma di una carta fatta a mano sul motore vero, entro tetti misurati sui programmi del seme (griglia, passi, tempo, azioni, animazioni, soglie del suono); nel server di produzione la fa il programma dei mondi, un processo per controllo senza segreti.
- **Dove vive**: `src/kernel/handmade.ts`, `server/programCheck.ts`, `src/session/worldProcess.ts`
- **Da non usare**: «validazione» (per questo controllo: il validatore è quello del Concilio, `validator.ts`, che qui presta le soglie del suono)
- **Fermo**: i messaggi `check` e `checked` del canale dei mondi.

### Laboratori dei giocatori
- **Inglese**: `PLAYER_LABS`, `startCards`, `CardsBar`, `CardsClient`, `forkables`, `Draft`, `draftKey`, `labsOpen`, `labsPage`
- **Definizione**: le tre pagine (sandbox 3D, editor dei modelli, SoundLab) come le serve il server di produzione con l'interruttore `laboratori` acceso, senza gli strumenti degli sviluppatori; il **fork** apre la copia di un modello o di un suono di un universo (o di una propria carta) nel laboratorio giusto, la **bozza** è ciò che non è salvato, tenuto su questa macchina (ADR-0169).
- **Dove vive**: `lab/handmade/`, `lab/3d/cards.ts`, `site/laboratori.html`, `site/carte-mano.ts`, `site/labs-nav.ts`
- **Da non usare**: «lab» per le pagine dei giocatori nei testi (si dice «laboratori»); «copia» per la carta salvata (è un fork con un id suo)
- **Fermo**: i parametri `?fork=<universo>/<modello>` e `?card=<id>`, le chiavi `quine:lab:<laboratorio>:<sorgente>` di `localStorage`.

### Assistente dell'editor
- **Inglese**: `assistant`, `AssistantRequest`, `assistantRequest`, `AssistantAnswer`, `readAssistantAnswer`, `assistantHandler`, `assistantSystem`
- **Definizione**: il modello che nell'editor MarkovJunior risponde a una domanda del giocatore sul suo programma, con ciò che lui sceglie di allegare (il programma o una parte, la foto 3/4, lo stato del debugger, i voxel, l'errore): una spiegazione e delle **sostituzioni** (`edits`, un testo esatto → un altro) che il giocatore accetta o scarta. La rotta `POST /api/assistant` rifà il corpo dai campi nominati, costruisce il prompt dal seme (lo Scultore del mestiere e la sezione dell'editor) e paga con la chiave di OpenRouter di chi chiede; da soli sul PC anche con le chiavi dell'autore (ADR-0322).
- **Dove vive**: `server/assistant.ts`, `server/assistantSeed.ts`, `src/mj/assistant.ts`, `universe/prompts/agents/sculptor/editor.md`
- **Da non usare**: «chat» o «copilota» per l'assistente; «patch» o «diff» per una sostituzione (il diff è come il pannello le mostra)
- **Fermo**: la rotta `/api/assistant`, i campi del corpo (`prompt`, `class`, `size`, `semantics`, `code`, `part`, `photo`, `state`, `voxels`, `error`, `previous`) e della risposta (`say`, `edits`, `program`).

### Allegati dell'assistente
- **Inglese**: `assistantBody`, `AssistantDraft`, `assistantPhoto`, `assistantVoxels`, `linesPart`, `selectionPart`, `nodePart`, `previousOf`, `questionTokens`, `TOKEN_RATIOS`
- **Definizione**: ciò che il giocatore sceglie di mandare con una domanda all'assistente, fatto nell'editor entro i tetti della rotta: la **porzione** (una selezione o un nodo, a righe intere), la foto 3/4 (al più 1024 px di lato, 384 per Claude, e un megabyte) e i voxel in testo di un passo (fatti in un worker), lo **stato ridotto** del debugger, la domanda di prima con la sua spiegazione; con i token stimati per fornitore (la stima divisa per il rapporto misurato) (T628, ADR-0322).
- **Dove vive**: `src/mj/assistantAttachments.ts`, `lab/editor/attachworker.ts`, `lab/editor/debugworker.ts` (`attach`)
- **Da non usare**: «screenshot» per la foto 3/4 (la pagina non si cattura, D/T521 3A); «contesto» per gli allegati
- **Fermo**: i campi del corpo della rotta (vedi Assistente dell'editor).

### Pannello dell'assistente
- **Inglese**: `startAssistant`, `AssistantUi`, `MODEL_CHOICES`, `defaultChecks`, `checkedBoxes`, `estimateQuestion`, `readReply`, `costWords`
- **Definizione**: il riquadro dell'editor MarkovJunior, aperto da «✦ Assistente» nella barra del debugger, in cui il giocatore scrive la domanda, sceglie il modello e le **caselle** degli allegati (ognuna coi suoi token e il suo prezzo stimati), manda, e legge la risposta come testo con il costo detto accanto alla stima; senza una chiave di OpenRouter mostra il collegamento (T629, ADR-0322).
- **Dove vive**: `lab/editor/assistantui.ts`, `lab/editor/assistantlogic.ts`
- **Da non usare**: «chat» per il pannello

### Diff dell'assistente
- **Inglese**: `propose`, `Proposal`, `applyEdits`, `lineDiff`, `Hunk`, `applyHunks`, `rebase`, `hunkEdits`, `writeCode`, `fixQuestion`
- **Definizione**: come l'editor mostra e applica le sostituzioni (o il programma intero) che l'assistente propone: un diff a righe sul testo di adesso, diviso in **pezzi** (le righe di seguito che cambiano), ognuno compilato prima e accettato o scartato dal giocatore, tutti con «Accetta tutto»; un'accettazione è un passo dell'annullamento e «↶» la toglie; «Correggi» rimanda l'errore come domanda, a pagamento e solo dal clic (T630, ADR-0322).
- **Dove vive**: `lab/editor/assistantdiff.ts`, `lab/editor/assistantui.ts`
- **Da non usare**: «patch» per il diff, «hunk» nei testi italiani (è il **pezzo**), «blocco» per un pezzo

### Stato ridotto del debugger
- **Inglese**: `compactState`, `CompactState`, `CompactNode`
- **Definizione**: lo stato del debugger per chi lo legge: ogni nodo con la sua riga e il suo nome, e solo chi ha agito con i suoi numeri, senza campi vuoti; circa metà dell'intero, entro 64 KiB (oltre, restano la catena e i nodi che hanno agito per ultimi). La rotta lo prende così com'è: un campo che manca resta mancante, mai un valore predefinito (T628).
- **Dove vive**: `src/mj/debug.ts`, `cleanState` di `src/mj/assistant.ts`
- **Da non usare**: «stato compatto», «riassunto dello stato»
- **Fermo**: i nomi dei campi, gli stessi di `DebugState` e `DebugNode`.

### Titolare
- **Inglese**: `holder`, `cardHolderOf`
- **Definizione**: di chi è una carta: chi l'ha pagata o, per le comuni, un viandante estratto col seme; dove paga il master (le «spese della partita»), il master.
- **Dove vive**: `src/kernel/cards.ts`
- **Da non usare**: `owner` (per le carte; `owns` è chi può leggere e scrivere), `titolareOf`
- **Fermo**: `titolare`, `titolari`.

### Pagante
- **Inglese**: `payer`, `payerOf`, `payerNow`
- **Definizione**: chi paga una chiamata: un viandante o `comune`.
- **Dove vive**: `src/kernel/cards.ts`, `src/kernel/credits.ts`
- **Da non usare**: nessuno
- **Fermo**: `pagante`, `paganti`, il campo `chi`.

### Spese della partita
- **Inglese**: `expenses`, `GameExpenses`, `masterPays`, `billedTo`
- **Definizione**: chi viene addebitato per le chiamate di una partita di molti: `shared` (ognuno le sue, le comuni divise fra i collegati) o `master` (tutte al master, che è anche il titolare delle carte). La sceglie il master nella lobby e si fissa entrando; non cambia il pagante che una chiamata dice (`chi`), solo chi viene addebitato (ADR-0188).
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/types.ts`, `src/ui/lobby.ts`, `server/wallet.ts`
- **Da non usare**: «il master paga tutto» come nome del campo (è il valore `master`), `payerOf` per chi viene addebitato (dice chi chiede), «sponsor»
- **Fermo**: `universe.json → game.expenses` (`shared` assente, `master`), `world/usage.json → masterPaid`, `settings.game` del messaggio `join`.

### Universo privato
- **Inglese**: `Campaign`, `CampaignArchive`, `letsIn`, `privateWorld`, `setPrivate`
- **Definizione**: un universo di molti dove entrano solo il master e gli ospiti; a chiunque altro non esiste, né nell'elenco né per nome (ogni rotta risponde come per un nome senza universo). Lo decide il master quando vuole, anche a partita in corso (chi era nel mondo diventa ospite); nasce pubblico, e un clone anche (ADR-0188, ADR-0194).
- **Dove vive**: `server/campaign.ts`, `server/universeStore.ts`, `server/session.ts`, `src/ui/console.ts`
- **Da non usare**: «campagna» per il file (la campagna è il modo di giocare: privato, spese al master, direttive), «universo chiuso», «whitelist»
- **Fermo**: `universes/.campaign/<nome>.json → private`, il campo `private` del canale dei mondi (`WorldOpen`), la chiamata `setPrivate`.

### Ritmo del mondo
- **Inglese**: `WorldPace`, `PaceMode`, `setPace`, `applyPace`, `paceHeld`, `worldPace`, `readPace`, `keepPace`, `keptPace`
- **Definizione**: la manopola del master che scende soltanto (ADR-0188 § 3, ADR-0196): `normal` (ciò che la lobby ha regolato), `slow` (la metà dei contenuti nuovi all'ora dell'arricchimento, le pause dello Scultore e del Musicista raddoppiate) o `hold` («in pausa»: il mondo non fa niente da sé, le risposte ai viandanti continuano). I luoghi nuovi li compone il kernel qualunque sia il ritmo (ADR-0352). Si cambia a partita in corso; l'HUD dice ai giocatori che il mondo è in pausa.
- **Dove vive**: `src/kernel/worldPace.ts`, `src/kernel/kernel.ts`, `src/session/server.ts`, `server/campaign.ts`, `src/ui/pace.ts`
- **Da non usare**: «pausa» da sola per `generationHeld` (la lobby e la Genesi: un'altra cosa), «velocità», «ritmo» per i limiti dei messaggi (`Pace` di `src/session/server.ts` e di `server/rates.ts`: «ritmo per viandante»)
- **Fermo**: il messaggio `pace` (`mode`, `placesPerMinute`) del client e del mondo, il campo `pace` di `welcome` e `update`, `universes/.campaign/<nome>.json → pace`, `WorldOpen.pace`, la chiamata `setPace`, la rotta `/api/universe/<nome>/pace`.

### Regione del master
- **Inglese**: `MASTER_REGION_LIMITS`, `RegionKind`, `declareRegion`, `releaseRegion`, `masterRegion`, `withoutMasterRegion`, `regionKind`
- **Definizione**: una regione dell'atlante che il master dichiara nell'Ufficio dei luoghi o nella Direzione (ADR-0188 § 5, ADR-0201): nome, descrizione, centro, raggio, ambiente e che cosa fa ai luoghi nuovi dentro (l'ambiente col Cartografo, il riempitivo, la trattenuta). Dove copre un luogo vince su quella del Cartografo; «Libera» la toglie. I luoghi già pianificati restano come sono.
- **Dove vive**: `src/kernel/atlas.ts`, `src/kernel/kernel.ts`, `src/ui/regions.ts`, `src/ui/atlas.ts`, `src/ui/studio.ts`
- **Da non usare**: «zona», «area» (le aree sono di una struttura, ADR-0182), «regione `mare`» (riformulata in riempitivo, D54.6)
- **Fermo**: `world/atlas.json → regions[].master`, `regions[].kind` (`filler`, `held`), il messaggio `region` (`op`: `declare` con `region`, `release` con `id`).

### Riempitivo
- **Inglese**: `filler`, `fillerPlan`
- **Definizione**: una regione del master i cui luoghi nuovi ripetono un ambiente che il mondo ha già (il mare, un deserto, un bosco), stesi dal kernel col programma dell'ambiente e il seme del luogo, senza nessuna chiamata al Concilio: niente cose, persone, rune né carte. Indirizza i viandanti senza dirlo e senza pagare luoghi che il master non vuole (D54.6).
- **Dove vive**: `src/kernel/kernel.ts` (`develop`, `fillerPlan`)
- **Da non usare**: «mare» per la regione, «confine», «muro»
- **Fermo**: `kind: filler`.

### Regione trattenuta
- **Inglese**: `held` (di una regione)
- **Definizione**: una regione del master i cui luoghi nuovi restano bozze finché il master non la libera o la cambia: una pausa locale («questa valle la scrivo io, dopo»). Ai giocatori non esce.
- **Dove vive**: `src/kernel/kernel.ts` (`pumpDevelopment`, `develop`), `src/session/files.ts`
- **Da non usare**: «in pausa» (è del ritmo del mondo), `Chunk.held` (un luogo che aspetta la quota)
- **Fermo**: `kind: held`.

### Pagina della campagna
- **Inglese**: `CampaignPanel`, `campaignEdit`, `CampaignEdit`, `campaignSeen`, `campaignAnswer`, `siteCaller`
- **Definizione**: nel sito, il pannello che il master di un universo di molti apre con «CAMPAGNA» dall'hub delle sessioni: ospiti e inviti, il ritmo del mondo, l'atlante con le regioni del master e le direttive, ciò che nel gioco fanno la console e la Direzione, anche senza entrare (ADR-0202). Il design la chiama «pagina della sessione».
- **Dove vive**: `site/campagna.ts`, `site/sessioni.ts`, `server/campaignSite.ts`, `src/kernel/campaignEdit.ts`
- **Da non usare**: «pannello di controllo», «dashboard», «campagna» da sola per il pannello (la campagna è ciò che il master fa, ADR-0188)
- **Fermo**: la rotta `/api/universe/<nome>/campaign` (`op`: `text`, `region`, `release`), la chiamata `campaign` del canale dei mondi, il parametro `?campagna=<nome>` di `site/sessioni.html`.

### Ospite
- **Inglese**: `guests`, `guestOf`, `Guest`
- **Definizione**: un viandante, per id, che il master lascia entrare nel suo universo privato: aggiunto per id o entrato con un invito; tolto, l'universo sparisce per lui e il suo socket si chiude.
- **Dove vive**: `server/campaign.ts`
- **Da non usare**: «invitato» per l'ospite (l'invito è il link), «membro», «giocatore ammesso»
- **Fermo**: `universes/.campaign/<nome>.json → guests` (`since`, `by`, `note`, `invite`), la rotta `/api/universe/<nome>/guests`.

### Invito
- **Inglese**: `invites`, `Invite`, `redeem`, `redeemInvite`, `inviteHash`, `inviteName`
- **Definizione**: un link che il master crea per il suo universo privato: un token casuale mostrato una volta sola, che vale 7 giorni e un uso se non dice altro; chi lo usa diventa ospite. Il server ne tiene solo l'impronta SHA-256; il master lo vede col suo nome (l'inizio dell'impronta) e lo revoca. Non è un'identità: lo diventa solo sul server senza Firebase (il verificatore a inviti).
- **Dove vive**: `server/campaign.ts`, `src/session/login.ts`
- **Da non usare**: «codice», «chiave», «pass»
- **Fermo**: `universes/.campaign/<nome>.json → invites` (per impronta: `made`, `expires`, `uses`, `left`, `by`, `note`), `#invito=` nel link, l'operazione `redeem`.

### Verificatore a inviti
- **Inglese**: `inviteVerifier`, `IdentityBook`, `InviteIdentities`, `INVITE_PREFIX`, `OWNER_ID`
- **Definizione**: chi dice chi è un viandante su un server senza Firebase (`QUINE_ACCOUNT=inviti`): un'identità è un token firmato col segreto del server (`QUINE_SEGRETO_INVITI`), con una scadenza, per un id `inv-…` che nessun account di Firebase può avere; nasce da un invito (o, per il padrone del server, da `npm run inviti`), è scritta nel libro delle identità e si revoca lì (ADR-0184 § 8, ADR-0194).
- **Dove vive**: `server/invites.ts`, `server/account.ts`, `tools/inviti/cli.ts`
- **Da non usare**: «login a inviti», «account a inviti» (non è un account: niente da recuperare se il browser lo perde)
- **Fermo**: `universes/.identities.json`, il prefisso `inv-`, l'id `inv-owner`, `#accesso=` nel link del padrone, la chiave `quine:identity` di `localStorage`.

### Pacchetto del self-hosting
- **Inglese**: `buildServer`, `KERNEL_VERSION`
- **Definizione**: il server di produzione consegnato a chi ospita un mondo suo: un'immagine Docker con l'etichetta della versione del kernel (`quine42:X.Y.Z` e `quine42:X.Y`, mai solo `latest`), `docker-compose.yml` con il tunnel facoltativo e il backup, `.env.example` senza valori veri, o le stesse build come pacchetto Node; la guida è `docs/self-hosting.md` (ADR-0203).
- **Dove vive**: `Dockerfile`, `docker-compose.yml`, `.env.example`, `tools/produzione/immagine.mjs`, `tools/produzione/immagine/`, `server/buildServer.ts`
- **Da non usare**: «template» (nel marketplace di Railway non c'è, D52.6), «container ufficiale»
- **Fermo**: le variabili `QUINE_KERNEL`, `QUINE_PUBBLICA_SU`, `QUINE_PUBBLICA_PORTA`, `CLOUDFLARE_TUNNEL_TOKEN`, l'argomento `KERNEL_VERSION`, l'etichetta `quine42.kernel`, il volume su `/app/universes`, i comandi `inviti` e `quine-avvio` nell'immagine, `dist-server/inviti.mjs`.

### Moneta del mondo
- **Inglese**: `WorldCurrency`, `WorldCoin`, `Currency`, `Money`, `CURRENCY_MODULE`, `readCurrency`, `pay`, `settle`, `items.currency`, `items.pay`
- **Definizione**: ciò con cui ci si paga dentro un universo: il nome dell'unità e gli oggetti che sono moneta, ognuno col suo valore in unità; o il dire che si baratta (ADR-0463). La scrive il Narratore con gli oggetti; un pagamento la fa solo passare di mano, mai nascere.
- **Dove vive**: `modules/world.currency/manifest.json` (nel seme, accanto agli oggetti di `items.base`); `src/kernel/currency.ts`
- **Da non usare**: «credito» (è di chi gioca, fuori dal mondo), «valuta», «soldi», `coin` per l'unità (è un pezzo, un oggetto)
- **Fermo**: il campo `currency` (`unit`, `one`, `coins`, `item`, `value`, `barter`), i motivi di `items.pay` (`PAY_REASONS`), l'id `items.money`.

### Credito
- **Inglese**: `credits`, `creditsOf`, `deductCredits`, `grantCredits`
- **Definizione**: la moneta del gioco: un credito è un dollaro.
- **Dove vive**: `src/kernel/credits.ts`, `server/wallet.ts`
- **Da non usare**: nessuno
- **Fermo**: `crediti`, `/api/crediti`.

### Saldo
- **Inglese**: `balance`, `Ledger`, `FileLedger`
- **Definizione**: i crediti di un viandante in un universo, tenuti fuori dal repository.
- **Dove vive**: `src/kernel/credits.ts`, `server/ledger.ts`, `universes/.balances/`
- **Da non usare**: nessuno

### Commissione
- **Inglese**: `platformFee`, `DEFAULT_PLATFORM_FEE`, `platformFeeOf`, `costWithFee`
- **Definizione**: ciò che la piattaforma aggiunge al costo di ogni chiamata addebitata, come frazione del costo; la decide solo il server.
- **Dove vive**: `src/kernel/credits.ts`, `server/ledger.ts`, `server/wallet.ts`
- **Da non usare**: `fee` (nei documenti e nella UI)
- **Fermo**: `QUINE_COMMISSIONE`, `commissione` del protocollo e di `/api/crediti`.

### Pagamenti spenti
- **Inglese**: `paymentsOf`, `PAYMENTS`, `rechargesAvailable`
- **Definizione**: la modalità del server senza incassi (la open beta): `QUINE_PAGAMENTI=spenti`, detto; niente rotte di Stripe, commissione 0, nessuna ricarica mostrata (ADR-0189).
- **Dove vive**: `server/ledger.ts`, `server/production.ts`, `src/ui/recharges.ts`
- **Da non usare**: «modalità beta», «senza Stripe» (nei documenti)
- **Fermo**: `QUINE_PAGAMENTI`, i valori `accesi` e `spenti`.

### Controllo di salute
- **Inglese**: `HEALTH_PATH`, `health`
- **Definizione**: la risposta del server di produzione a chi controlla che serva (un bilanciatore, il runtime di un container): `/healthz`, con qualunque `Host`, solo `ok` (ADR-0189).
- **Dove vive**: `server/production.ts`
- **Da non usare**: «health check» (nei documenti)
- **Fermo**: `/healthz`.

### Tetto
- **Inglese**: `tetto`, `sessionCap`, `setSessionCap`, `sessionCapOf`, `capBudgeted`, `addBudgetFromCap`
- **Definizione**: quanto si può spendere al più, per sessione, per giorno o per universo.
- **Dove vive**: `src/kernel/credits.ts`, `src/session/server.ts`, `server/geminiProxy.ts`
- **Da non usare**: `cap` (nei documenti e nella UI), `sessionTetto`, `addBudgetFromTetto`
- **Fermo**: `tetto` del protocollo e di `ai.minimums`, `GEMINI_TETTO_GIORNALIERO`, `QUINE_TETTO_RICARICHE`.

### Riserva del file di spesa
- **Inglese**: `writeSpendFile`, `readSpendFile`, `restoreDaily`, `spareOf`, `SPARE_SUFFIX`, `illeggibile`
- **Definizione**: l'ultimo testo buono di un file di spesa che fa da tetto (la coda sui crediti API, i varchi), tenuto accanto prima di sostituirlo; un file che non si legge si prende da lì, e se neanche lei si legge la coda si ferma e un varco conta il giorno al tetto, mai zero (ADR-0292).
- **Dove vive**: `server/spendFile.ts`, `tools/abbonamenti/api.ts`, `server/geminiProxy.ts`, `server/typesafeProxy.ts`, `server/openrouterProxy.ts`
- **Da non usare**: `backup` (nei documenti e nella UI), `copia` (la copia di un universo è un'altra cosa)
- **Fermo**: i suffissi `.bak` e `.rovinato` accanto ai file di spesa.

### Lobby
- **Inglese**: `lobby`, `AiMinimums`, `repairMinimums`
- **Definizione**: la sala d'attesa prima di entrare in un mondo multigiocatore: modelli, coefficienti, tetto, carte.
- **Dove vive**: `src/ui/lobby.ts`
- **Da non usare**: `sala d'attesa` (nei documenti)

### Notizia
- **Inglese**: `NewsItem`, `parseNews`, `loadNews`
- **Definizione**: un file Markdown con un'intestazione in `site/notizie/`, che alla build diventa una voce del sito: aggiornamenti del kernel, universi nuovi, sessioni di generazione, sondaggi, server.
- **Dove vive**: `site/notizie-testo.ts`, `site/notizie/`
- **Da non usare**: nessuno

### Video del sito
- **Inglese**: `videoHandler`, `videoRoute`, `parseRange`, `parseVideoList`
- **Definizione**: un file video in una cartella del server (`QUINE_VIDEO`), mai nel repository né nella build, che il sito mostra se è nell'elenco `video.json` e il file c'è.
- **Dove vive**: `server/video.ts`, `site/video-testo.ts`
- **Da non usare**: nessuno

### Istruzioni della beta
- **Inglese**: `betaGuide`, `guideParts`, `secondPartOn`
- **Definizione**: la pagina per i tester, dal Markdown di `docs/beta/`: la prima parte se c'è, la seconda solo se `site/beta.json` la accende; spenta non entra nella build.
- **Dove vive**: `server/betaGuide.ts`, `site/istruzioni.ts`
- **Da non usare**: nessuno

### Laboratori per i giocatori
- **Inglese**: `labsOn`, `labs`
- **Definizione**: l'interruttore `laboratori` di `site/beta.json`, separato da `laCorona`: spento (il predefinito) le rotte delle carte fatte a mano rifiutano chiunque e il server di produzione non serve `/lab`; acceso, i giocatori forkano modelli e suoni nei tre laboratori (T294).
- **Dove vive**: `server/betaGuide.ts`, `server/production.ts`, `server/serve.ts`
- **Da non usare**: «lab» (nei documenti e nella UI)
- **Fermo**: `laboratori` in `site/beta.json`.

## Il kernel

### Kernel
- **Inglese**: `Kernel`, `kernel`
- **Definizione**: il pavimento in TypeScript che Lua non può modificare: tick, luoghi, azioni, salvataggi.
- **Dove vive**: `src/kernel/kernel.ts`
- **Da non usare**: nessuno

### Confine del kernel
- **Inglese**: `boundary`
- **Definizione**: la norma «prima nel seme e nell'universo, poi nel kernel» (ADR-0415): una funzionalità di gioco nasce come dati, programma o Lua del seme o come compito del Concilio; nel kernel entra solo ciò che è autorità (K1), invariante (K2), budget (K3), derivazione (K4) o una primitiva generale (K5), e chi lo mette lì dice quale. Nel seme i dati vengono prima di Lua; il kernel legge un campo dichiarato, mai le parole di un nome. Ogni task di gioco dice da che parte sta con la riga `- Confine:` del suo blocco e con `CONFINE:` nell'esito.
- **Dove vive**: `docs/architettura/confine.md`, `docs/adr/0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md`, `docs/design/confine-kernel-universo.md`; `src/kernel/universes.ts` (`upgradeFromSeed`: come il seme arriva agli universi già nati)
- **Da non usare**: «perimetro», «frontiera» (per il confine del kernel); «confine» da solo dove si può confondere col confine fra due luoghi (`border`, le reti) o con quello di Lua (`Crossing`)

### Primitiva
- **Inglese**: `primitive`
- **Definizione**: un meccanismo generale del kernel, senza nomi di dominio, che più contenuti diversi usano: una funzione dell'API Lua, un hook, un evento, un effetto, uno schema di manifest, un tag MarkovJunior. Ha i suoi tetti e una riga nel Contratto; il primo che la usa è un modulo del seme (ADR-0415). Le lettere di T183 (`D`, `W`, `K`, `E`, `L`…) sono primitive.
- **Dove vive**: `src/kernel/prelude.lua`, `src/kernel/sandbox.ts`, `src/kernel/validator.ts`; `docs/design/espressivita.md`, `docs/design/confine-kernel-universo.md`
- **Da non usare**: `builtin`, «funzione di sistema» (per una primitiva); «primitiva» per una cosa che ha un nome di dominio (quella è dominio, e sta nel seme)

### Contratto
- **Inglese**: `Contract`, `contractOf`, `compareContracts`
- **Definizione**: ciò che il kernel promette agli universi e che la `Y` della versione `X.Y.Z` conta (ADR-0136): un universo di un altro contratto si migra o si legge soltanto. Ha quattro facce (ADR-0415): l'API Lua con gli hook, gli eventi, i componenti e gli effetti; i campi dei manifest; i tag di MarkovJunior; i compiti del Concilio. Dal contratto 0.14 è scritto una volta sola nel **registro del Contratto** (ADR-0417); uno **scollamento** è una faccia che non dice ciò che dice un'altra (una funzione che l'Ingegnere non conosce, un campo che nessun compito scrive), e lo trova `tests/contratto.test.ts`: si chiude, o si dichiara col suo motivo.
- **Dove vive**: `src/kernel/version.ts`, `src/kernel/contract.ts`, `src/kernel/coefficients.ts`; `docs/architettura/contratto.md`, `docs/architettura/confine.md`
- **Da non usare**: «interfaccia», «protocollo» (per il Contratto: il protocollo è quello fra server e client); «contratto» per un accordo dentro il mondo

### Registro del Contratto
- **Inglese**: `LUA_PRIMITIVES`, `LUA_HOOKS`, `LUA_EVENTS`, `LUA_COMPONENTS`, `EFFECTS`, `MANIFEST_FIELDS`, `MJ_TAGS`
- **Definizione**: le tabelle in cui ogni faccia del Contratto è scritta a mano una volta sola, una riga per primitiva, hook, evento, componente, effetto, campo di manifest e tag (ADR-0417); la quarta faccia è il censimento (`CENSUS`). Da esso si generano l'elenco del validatore (`LUA_API`), il riferimento dell'API e le tabelle del documento; ciò che non si genera lo controlla il test. Una riga dice da quale contratto esiste (`since`): aggiungerne una è un incremento, toglierla o cambiarne il senso un contratto nuovo.
- **Dove vive**: `src/kernel/contract.ts`; `tools/contratto/`; `docs/architettura/contratto.md`
- **Da non usare**: «matrice» (era il prototipo dello studio), «manifest dell'API»; «registro» da solo dove si può confondere col registro degli individui, col registro del Concilio o con quello delle vulnerabilità

### Riferimento dell'API
- **Inglese**: `engineerReference`, `ROLE_TAILS`, `REFERENCE_TITLE`
- **Definizione**: il testo che dice all'Ingegnere tutta l'API (gli hook, ogni funzione sezione per sezione, i componenti, gli eventi), fatto dal registro del Contratto e messo dal kernel in coda al suo ruolo a ogni chiamata (ADR-0417). Non sta nel file del prompt, che è dell'universo e può essere riscritto o vecchio: nel file resta la prosa.
- **Dove vive**: `src/kernel/contract.ts`, `src/kernel/agents/council.ts`; `universe/prompts/agents/engineer.md` (la prosa)
- **Da non usare**: «documentazione dell'API» (per ciò che legge l'Ingegnere), «prompt dell'API»

### Percorsi di un compito
- **Inglese**: `writes`, `inLane`, `inLanes`, `taskMayWrite`, `Writer`
- **Definizione**: i percorsi dell'universo che il kernel scrive con la risposta di un compito del Concilio, detti nella sua riga del censimento (ADR-0417, la regola 8f più stretta): famiglie di file, `*` dentro un segmento e `**` in fondo per tutto ciò che sta sotto (`modules/job.*/manifest.json`), sempre dentro `councilMayWrite`. Una scrittura che il kernel dice di un compito (`by`) non avviene fuori dai suoi percorsi; un file fatto da più risposte nomina tutti i suoi compiti.
- **Dove vive**: `src/kernel/coefficients.ts`, `src/kernel/paths.ts`, `src/kernel/repo.ts`; `docs/architettura/contratto.md`
- **Da non usare**: «permessi», «ACL», «corsie» (nei documenti: `lane` è il nome del codice); «percorsi ammessi» (quelli sono i percorsi che un universo può contenere, regola 8c)

### Evento in ascolto
- **Inglese**: `events`, `on_event`, `EventQueue`, `Pending`, `KERNEL_EVENTS`, `happened`, `hearEvents`
- **Definizione**: ciò che succede nel mondo, detto a un modulo che lo ascolta (ADR-0421, la primitiva `E` di T183): il modulo nomina gli eventi nel campo `events` del suo manifest e ha `M.on_event(name, data)`. Gli **eventi del kernel** sono un elenco chiuso del registro del Contratto (una cosa rotta, un oggetto preso, un luogo caricato, la fase del giorno); ciò che un modulo dice con `bus.emit("nome")` un altro lo ascolta come `lua:nome`. Un evento si sente al tick dopo, nell'ordine in cui è stato detto, mai dentro la chiamata che lo dice, come il viandante che l'ha causato; `data` è una tabella piana. Non si salva e non esce a un client.
- **Dove vive**: `src/kernel/eventqueue.ts`, `src/kernel/contract.ts`, `src/kernel/kernel.ts`, `src/kernel/prelude.lua`; `docs/architettura/contratto.md`
- **Da non usare**: «callback», «segnale», «messaggio» (per un evento in ascolto); «evento» da solo dove si può confondere con gli eventi del bus del kernel (`EventBus`, che Lua non ascolta) o con quelli del calendario delle vite

### Tabella piana
- **Inglese**: `flat`, `Flat`
- **Definizione**: ciò che il kernel dà a Lua come **copia** e non come vista (ADR-0421): una tabella Lua vera coi soli dati di un oggetto del kernel, e tabelle dentro, fatta una volta nell'attraversamento. Lua la legge, la scorre con `pairs` e la tiene senza altri attraversamenti, e ciò che ci scrive è suo. Dal kernel 0.14.54 (ADR-0435) lo è tutto ciò che una funzione dell'`Host` restituisce, tranne ciò che è vivo: per quello c'è la vista.
- **Dove vive**: `src/kernel/sandbox.ts`; `docs/architettura/lua-sandbox.md`, `docs/design/confine-kernel-universo.md`
- **Da non usare**: «tabella copiata», «snapshot» (per la copia data a Lua); «piana» per dire senza tabelle dentro (ne può avere, entro i suoi tetti)

### Vista (di un oggetto del kernel)
- **Inglese**: `view`, `Crossing`, `LIVE`
- **Definizione**: un oggetto del kernel dato a Lua com'è, per essere scritto sul posto (ADR-0101, ADR-0435): un componente di `ecs.get`, il tappeto. Ogni campo letto o scritto riattraversa il confine; per un modulo è una tabella come le sue (`type` dice `"table"`), anche se per Lua è uno userdata.
- **Dove vive**: `src/kernel/sandbox.ts`, `src/kernel/luatable.ts`; `docs/architettura/lua-sandbox.md`
- **Da non usare**: «proxy», «riferimento» (per ciò che Lua tiene di un componente); «vista» da sola per la camera o per la linea di vista

### Registri letti da Lua
- **Inglese**: `LUA_REGISTRY_FIELDS`, `named`, `PeopleSeen`, `placesSeen`, `peopleSeen`, `venturesSeen`
- **Definizione**: ciò che un modulo sa del mondo senza che sia caricato (ADR-0422, la primitiva `O` di T183): i luoghi scritti, gli individui, le imprese, con `world.places`, `world.people`, `world.person`, `world.ventures`. Per **elenchi di campi**: escono solo quelli che il registro del Contratto nomina, mai ricordi, schede, legami né parole di un viandante, e la risposta non dipende da chi guarda. In un registro un modulo scrive una cosa sola, una riga di cronaca (`world.chronicle`).
- **Dove vive**: `src/kernel/registries.ts`, `src/kernel/contract.ts`, `src/kernel/kernel.ts`; `docs/architettura/contratto.md`
- **Da non usare**: «database», «query» (per queste letture); «registro» da solo dove si può confondere col registro del Contratto o del Concilio

### Luogo scritto
- **Inglese**: `WrittenPlaces`, `WrittenPlace`, `writtenPlace`
- **Definizione**: un luogo che ha un piano, sul disco dell'universo o salvato in questa sessione, che sia caricato o no e che qualcuno lo abbia visto o no (ADR-0422). Diverso da un luogo caricato, che ha le sue cose adesso, e da una bozza, che un piano non l'ha.
- **Dove vive**: `src/kernel/registries.ts`
- **Da non usare**: «luogo pianificato» (per dire che ha un piano sul disco: `planned` è lo stadio di un luogo caricato), «luogo esplorato»

### Estrazione dell'universo
- **Inglese**: `world.draw`, `steadyDraw`
- **Definizione**: un numero da 0 a 1 che è di un universo e di una domanda (un testo e due numeri interi), dal suo seme: lo stesso ogni volta che si chiede e su ogni macchina, un altro in un altro universo (ADR-0422). Diverso da `math.random` dei moduli, che estrae di nuovo a ogni chiamata, e da `hash` e `hash_str`, uguali in ogni universo.
- **Dove vive**: `src/kernel/rng.ts`, `src/kernel/prelude.lua`
- **Da non usare**: «numero casuale» (è fermo), «sorte»

### Domanda di un modulo al Concilio
- **Inglese**: `council.ask`, `LUA_ASKS`, `AskQuestion`, `Asks`, `askCouncil`
- **Definizione**: ciò che un modulo chiede al Concilio mentre il mondo va (ADR-0426, la primitiva `R` di T183): una scelta fra opzioni sue (`choose`), una battuta di qualcuno del mondo (`say`), un testo breve (`write`); tre generi, un elenco chiuso, ognuno un compito del censimento. Il modulo dà dati e il prompt è del kernel; chi paga lo decide il kernel quando la domanda è fatta; la manopola è `scripts`, 0 se l'universo non la dice. La risposta arriva dopo, come evento `council:answer`, al solo modulo che ha chiesto.
- **Dove vive**: `src/kernel/asks.ts`, `src/kernel/agents/asking.ts`, `src/kernel/contract.ts`, `src/kernel/kernel.ts`; `docs/architettura/contratto.md`
- **Da non usare**: «prompt» (per i dati di una domanda: il prompt lo scrive il kernel), «query», «chiamata» (una domanda può non diventare una chiamata); «richiesta» da sola dove si può confondere con ciò che un viandante chiede al Referente

### Biglietto
- **Inglese**: `Ticket`, `ticket`, `SavedAsk`, `savedAsks`
- **Definizione**: ciò che `council.ask` dà subito a un modulo: il nome di una domanda in attesa della sua risposta (ADR-0426). Porta il modulo che ha chiesto, il genere, chi paga e la generazione (quante risposte lo separano da ciò che ha dato inizio: oltre la prima il kernel rifiuta, «un salto solo»). Quelli aperti si salvano con la partita (`world/state.json → asks`); uno che il mondo trova aperto riaprendosi torna al suo modulo come perso (`lost`), e non si richiede da sé.
- **Dove vive**: `src/kernel/asks.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «promessa» (è un'altra cosa: ciò che un testo del Concilio nomina, ADR-0351), «token», «id della richiesta»

### Richiamo a tempo
- **Inglese**: `Timer`, `Timers`, `world.after`, `world.after_cancel`, l'evento `timer`, `timersTick`
- **Definizione**: ciò che un modulo chiede per farsi chiamare fra tanti secondi del mondo: un nome, dei dati, un biglietto suo (diverso da quello di una domanda al Concilio). Lo sente solo lui, una volta; sta fermo col mondo e si salva con la partita. La **cosa di cui parla** (`thing`) la ritrova il kernel (ADR-0465).
- **Dove vive**: `src/kernel/timers.ts`, `src/kernel/kernel.ts`; `world/state.json → timers`
- **Da non usare**: «allarme», «sveglia», «timeout», «cron»; `update` per ciò che succede una volta
- **Fermo**: `timers` e i suoi campi (`id`, `by`, `at`, `name`, `data`, `thing`, `chi`, `hop`, `chain`), i motivi di `world.after` (`AFTER_REASONS`).

### Dati di una cosa
- **Inglese**: `ItemData`, `Kept`, `KEPT`, `inventory.set_data`, `inventory.data`, l'evento `item:moved`
- **Definizione**: ciò che una cosa sola, che non si impila, sa di sé: l'olio di questa lanterna, gli scatti di questa scheda (ADR-0467). Li scrive il suo modulo, li leggono tutti, vanno con lei ovunque vada. Ciò che la borsa ne **mostra** (`ItemShow`: una barra, una parola) è l'unica parte che un client conosce.
- **Dove vive**: `src/kernel/itemdata.ts`, `src/kernel/inventory.ts`, `src/kernel/kernel.ts`; nel posto di una borsa o di un contenitore
- **Da non usare**: «metadati», «istanza» (è quella di un programma), «durabilità»; «stato» dove si confonde con gli stati del viandante
- **Fermo**: `data`, `show`, `bar`, `word` nei posti salvati e sul filo, i motivi di `inventory.set_data` (`DATA_REASONS`).

### Contenitore chiuso
- **Inglese**: `locked`, `LOCKED`, `world.lock`, `world.locked`, l'evento della pagina `ui:container:shut`
- **Definizione**: una cassa, un armadietto, un baule che il suo modulo tiene chiuso (ADR-0467): nessun viandante lo apre, ne prende o ci mette finché quel modulo non lo riapre, da soli e in molti; dura alla riapertura e quando lo si porta altrove. Non è una porta: quelle dei complessi hanno la loro voce.
- **Dove vive**: `src/kernel/kernel.ts`; `world/state.json → containers.<origine>.locked`
- **Da non usare**: «bloccato», «sigillato» (un universo che si legge soltanto); «serratura» per il segno del kernel (è una cosa del mondo)
- **Fermo**: `locked`.

### Testo libero di un modulo
- **Inglese**: `freeText`, `hasFreeText`, `keepsNothing`, `KeptRoute`
- **Definizione**: ciò che un modulo scrive di suo in una domanda al Concilio (la domanda di una scelta, il significato delle opzioni, `about`), diverso da ciò che nomina per **riferimento** (un'entità, un individuo, un oggetto, un luogo: lo cerca il kernel e lo dice lui) e da ciò che sceglie da un elenco chiuso. Il kernel non sa se l'ha scritto un viandante, quindi lo tratta come suo (regola 9, ADR-0426): passa dalla guardia, va fra «» come dato, e parte solo su una via che non conserva niente di ciò che legge; dove non c'è, la domanda è risposta senza un modello.
- **Dove vive**: `src/kernel/asks.ts`, `src/kernel/agents/asking.ts`, `src/kernel/agents/council.ts`, `src/kernel/ai/models.ts`
- **Da non usare**: «input» (per il testo di un modulo), «testo del viandante» (per dire questo: può esserlo, non si sa)

### Atmosfera
- **Inglese**: `ambient`, `Ambience`, `AmbientAsk`, `AmbientLook`, `AmbientView`, `LUA_AMBIENT`, `world.ambient_set`, `ambientSeen`, `ambientViewAt`, `AmbienceLayer`
- **Definizione**: come appare una regione per un tempo, chiesto da un modulo (ADR-0427, la primitiva `A` di T183): un colore sulla luce (`tint`), una nebbia (`fog`), un cielo (`sky`), ciò che cade (`precip`), il colore che si posa sul suolo (`ground`). Solo aspetto: nessuna casella cambia e nessuno rallenta. Vale per la regione dell'atlante sotto un punto, per la terra fra le regioni dove non ce n'è, o per tutto il mondo se la chiede un sistema; finisce da sé alla sua ora. Mai nella corona né nello studio.
- **Dove vive**: `src/kernel/ambient.ts`, `src/kernel/contract.ts`, `src/kernel/kernel.ts`, `src/render/ambience.ts`; `docs/architettura/contratto.md`, `docs/architettura/cartone.md`
- **Da non usare**: «ambiente» (è il programma che dà forma a un luogo), «meteo», «aria» (è se un corpo respira), «clima» (è della bozza di un luogo)
- **Fermo**: `world/state.json → ambient` (`key`, `value`, `amount`, `tiles`, `region`, `land`, `until`, `by`), il campo `ambient` di `welcome` e `update` (`looks`, `at`), le chiavi e i valori di `world.ambient_set`.

### Tempo che fa
- **Inglese**: `weather`, `weatherAt`, `weatherWords`
- **Definizione**: il cielo di ogni regione in un'ora del mondo (sereno, coperto, pioggia, neve, nebbia, polvere, cenere), dal clima dei suoi terreni, dal giorno e dal seme: un sistema del seme lo chiede al kernel come **atmosfera** (ADR-0455). Uno spazio di tempo dura qualche ora e sfuma nel successivo; il fronte è la parte dell'estrazione che tutte le terre hanno in comune.
- **Dove vive**: `universe/modules/sys.weather/` (i componenti `weather`, `weather_now`, `weather_here`; uno spazio di tempo è `spell`, il fronte `front`), `src/kernel/ambient.ts` (`weatherWords`), `src/kernel/kernel.ts` (`weatherAt`); `docs/architettura/fisica.md`
- **Da non usare**: «meteo», «clima» (è ciò da cui dipende: `climates`), «tempo» da solo dove si può confondere coi secondi del mondo (`time`)

### Effetto di un modulo
- **Inglese**: `flash`, `LUA_FLASHES`, `WorldFlash`, `WorldCue`, `cues`, `world.flash`, `Flashes`, `cueSeen`
- **Definizione**: ciò che un modulo mostra a chi è vicino per un momento, in un punto: scintille, fumo, polvere, uno schizzo, un bagliore, una scossa (ADR-0439, la primitiva `X` di T183). Solo aspetto: non è nella simulazione e non resta. Coi suoni che un modulo chiede forma ciò che va a un client una volta sola (`cues`).
- **Dove vive**: `src/kernel/cues.ts`, `src/kernel/contract.ts`, `src/kernel/kernel.ts`, `src/render/flashes.ts`; `docs/architettura/contratto.md`, `docs/architettura/mondo3d.md`
- **Da non usare**: «effetto» da solo dove si può confondere con gli effetti chiusi di un oggetto o di una regola (`EFFECTS`), «particella» (è ciò che il vento porta)
- **Fermo**: `world.flash` coi suoi tipi e opzioni, il campo `cues` di `update` (`flash`, `x`, `y`, `z`, `color`, `size`, `seconds`).

### Lampo forte
- **Inglese**: `StrongLights`, `strengthOf`
- **Definizione**: un bagliore grande o una scossa della vista: in un secondo un client ne mostra al più tre, chiunque li chieda, perché uno schermo che lampeggia fa male a qualcuno. Un bagliore sotto una casella conta quanto è grande (ADR-0439).
- **Dove vive**: `src/kernel/cues.ts`, `src/kernel/kernel.ts`
- **Da non usare**: «flash» in italiano

### Suono del mondo
- **Inglese**: `WorldSound`, `worldSounds`, `world.sound`, `SoundPlace`, `loudness`
- **Definizione**: un effetto sonoro della libreria che un modulo fa suonare una volta attorno a un punto: lo sente chi è entro 24 caselle, più piano da lontano. Il server dice quale, il client lo rende (ADR-0439, ADR-0126).
- **Dove vive**: `src/kernel/cues.ts`, `src/kernel/kernel.ts`, `src/audio/director.ts`, `src/audio/sfx.ts`; `docs/architettura/suono.md`
- **Da non usare**: «rumore», «jingle»
- **Fermo**: `world.sound`, il campo `cues` di `update` (`sound`, `seed`, `x`, `y`), il nome di un suono senza `sound-effect-`.

### Ora del mondo
- **Inglese**: `world.day`, `hourNow`, `world.daylight`, `daylight`
- **Definizione**: il giorno del mondo, la sua fase (mattina, giorno, sera, notte), i secondi dall'alba e quanto dura, letti insieme da un modulo; la luce dell'ora è un numero da 0 (notte fonda) a 1 (pieno giorno), del punto in cui si chiede dove un pianeta ha il suo giorno (ADR-0427). È il sole, non ciò che si vede: un'atmosfera non la cambia.
- **Dove vive**: `src/kernel/kernel.ts`, `src/kernel/npc/society.ts` (`dayPhase`)
- **Da non usare**: «orario», «tempo» (per l'ora: `time` sono i secondi del mondo)

### Tetti di Lua
- **Inglese**: `LUA_LIMITS`, `LuaLimit`
- **Definizione**: la tabella sola dei limiti di ciò che Lua chiede al kernel (ADR-0421, regola 8e), nel registro del Contratto: quanti eventi un modulo ascolta e dice a tick, quanti ne aspettano, quanto grandi sono i loro dati. Ogni primitiva nuova ci scrive i suoi, e ognuno ha il suo test in `tests/sicurezza/`. I tetti delle funzioni di prima stanno ancora, a parole, nella loro riga (`limits`); quelli di istruzioni e memoria sono della sandbox (ADR-0105).
- **Dove vive**: `src/kernel/contract.ts`; `docs/architettura/contratto.md`
- **Da non usare**: «quote», «rate limit» (per i tetti di Lua: il ritmo dei messaggi dei viandanti è `LIMITS` della sessione, regola 8e)
### Sandbox
- **Inglese**: `Sandbox`, `Host`, `Crossing`
- **Definizione**: dove gira il Lua dell'universo; passa solo da `Host`, e `Crossing` fa passare i dati.
- **Dove vive**: `src/kernel/sandbox.ts`, `src/kernel/prelude.lua`
- **Da non usare**: nessuno

### Validatore
- **Inglese**: `Validator`, `LUA_API`, `validatePlan`
- **Definizione**: ciò da cui passa tutto il generato; l'invalido torna, con il motivo, all'agente responsabile.
- **Dove vive**: `src/kernel/validator.ts`
- **Da non usare**: nessuno

### Guasto
- **Inglese**: `Fault`, `faults`, `Faults`
- **Definizione**: un errore di codice del mondo, isolato e mostrato, che si può riparare.
- **Dove vive**: `src/kernel/faults.ts`
- **Da non usare**: `fault` (nei documenti e nella UI), `errore` (per il guasto)

### Versione del kernel
- **Inglese**: `KERNEL_VERSION`, `checkKernelVersion`, `stampKernel`, `parseVersion`
- **Definizione**: `X.Y.Z`, era, contratto con l'universo, incremento (ADR-0136); l'era `X` sale con la fase di pubblicazione: 1 la closed beta, 2 la open beta, 3 il rilascio (ADR-0330); `universe.json → kernel` dice il kernel che ha scritto l'universo, e un universo di un altro contratto (`X.Y`) non si apre come se fosse di questo kernel.
- **Dove vive**: `src/kernel/version.ts`
- **Da non usare**: `release`, `edizione` (per la versione del kernel)
- **Fermo**: `kernel` in `universe.json`

### Intervallo dei kernel
- **Inglese**: `kernels`, `KernelRange`, `universeKernels`, `rangeLabel`, `runsOnThisKernel`, `migrateUniverse`, `readOnly`, `SealedChunks`
- **Definizione**: i contratti (`X.Y`) su cui un universo gira (ADR-0152): `universe.json → kernels`, da quello con cui è nato o è stato portato (`from`) a `to`, o, aperto, al contratto di `kernel`; fuori intervallo l'universo si apre con il guasto `universe:kernel`, si legge soltanto (sola lettura, `readOnly`, ADR-0156: niente arriva al repository, il Concilio usa i modelli locali) e si vede con l'etichetta «kernel 0.1–0.1». Le migrazioni da un contratto al successivo stanno in `MIGRATIONS`.
- **Dove vive**: `src/kernel/version.ts`, `src/kernel/migrations.ts`
- **Da non usare**: `compatibilità` (per l'intervallo), `range` (in italiano)
- **Fermo**: `kernels`, `from`, `to` in `universe.json`

### Migrazione
- **Inglese**: `Migration`, `MIGRATIONS`, `migrate`, `migratePlan`, `migratePlanRecord`, `prepareUniverse`
- **Definizione**: il passo che porta un universo da un contratto al successivo (ADR-0152, ADR-0155): una funzione pura sui suoi file e una, idempotente, sui piani dei luoghi, che il kernel applica a ogni piano che legge. Un caricamento migra e poi prende il seme (`prepareUniverse`). La prima è `0.1 → 0.2` (T307a, la lingua interna della simulazione).
- **Dove vive**: `src/kernel/migrations.ts`, `src/kernel/universes.ts`
- **Da non usare**: `conversione`, `upgrade` (per la migrazione: l'aggiornamento dal seme è un'altra cosa)
- **Fermo**: nessuno.

### Riparazione dei valori italiani
- **Inglese**: `internalManifest`, `internalEffect`, `internalModelId`, `internalModelInfo`, `italianValues`, `italianName`
- **Definizione**: ciò che il Concilio scrive con i valori del contratto prima si riporta ai nomi interni entrando nel kernel (manifest, effetti, piani, pannelli, casi, timbri, rune nuove, indice dei modelli); ciò che il mondo mostra usa la parola italiana. Dal kernel 0.5.2 (T310, ADR-0165) i prompt sono inglesi e gli schemi elencano i valori interni (`internalValues`); dal contratto 0.7 (T310b, ADR-0190) anche i campi delle risposte sono inglesi e `Council.ask` riporta quelli di prima con una tabella sola (`internalAnswer`, `campi-risposte`): la riparazione resta ancora un contratto, per i modelli che scrivono l'italiano di prima, poi si toglie.
- **Dove vive**: `src/kernel/internalNames.ts`, `src/kernel/validator.ts`
- **Da non usare**: `traduzione` (non è il testo del mondo)
- **Fermo**: nessuno.

### Lingua del mondo
- **Inglese**: `WorldLanguage`, `languageOf`, `DEFAULT_LANGUAGE`, `universe.json → language`
- **Definizione**: la lingua in cui è scritto il testo di un universo (nomi, descrizioni, dialoghi, bibbia, ricordi, canone): una per universo, scelta alla Genesi e fissa (la scelta la porta T239); un universo che non la dice parla italiano (`it`). Le quattro sono `it`, `en`, `fr`, `es`. Non è la lingua interna né quella dell'interfaccia.
- **Dove vive**: `src/kernel/language.ts`
- **Da non usare**: `lingua dell'universo` come campo (il campo è `language`), `locale`
- **Fermo**: `universe.json → language` (assente = `it`; non esce ai client finché non lo si nomina in `files.ts`).

### Blocco «Lingua»
- **Inglese**: `languageBlock`
- **Definizione**: le righe che seguono i principi del Concilio in ogni richiesta (ADR-0165): il testo del mondo nella lingua del mondo, gli id dello schema in inglese, gli esempi solo come forme, il codice in inglese e ciò che mostra nella lingua del mondo, le parole vietate dai principi con le loro alternative nella lingua del mondo. Corto di proposito: va con ogni richiesta.
- **Dove vive**: `src/kernel/language.ts`, `src/kernel/agents/council.ts` (`Council.write`)
- **Da non usare**: `traduzione`, `istruzione di lingua`
- **Fermo**: nessuno.

### Lingua interna
- **Inglese**: `INTERNAL_NAMES`, `internalName`, `NameDomain`
- **Definizione**: la lingua di ciò che il codice legge per nome: valori dei domini, campi su disco e sul filo, percorsi, nomi visibili a Lua, commenti di Lua e XML, prompt. È l'inglese (ADR-0153), e il latino per i token delle rune magiche; il testo del mondo è nella lingua del suo universo (la lingua del mondo), l'interfaccia in quella del viandante. La tabella dei nomi italiani di oggi e di quelli d'arrivo è un dato, dominio per dominio, con il task che la applica.
- **Dove vive**: `src/kernel/internalNames.ts`, `docs/lingua-interna.md`
- **Da non usare**: `lingua di sistema`, `i18n` (per la lingua interna: sono le lingue del viandante e del mondo, T239)
- **Fermo**: nessuno.

## Lo sviluppo

### Fase
- **Inglese**: `phase`
- **Definizione**: un tratto dello sviluppo con un traguardo che si vede da fuori: I il kernel 1.0.0 della closed beta, II la closed beta, III il kernel 2.0.0 della open beta, IV la open beta, V il raffinamento, VI la produzione col kernel 3.0.0 (ADR-0330). Possono cambiare in corso d'opera.
- **Dove vive**: `docs/fasi.md`
- **Da non usare**: `milestone`

### Step
- **Inglese**: `step`
- **Definizione**: il raggiungimento di un obiettivo condiviso tra task, con un numero che non cambia («step 25: aggiungere il suono al gioco»); la numerazione continua quella dei nove step di prima, riletti come obiettivi.
- **Dove vive**: `docs/fasi.md`
- **Da non usare**: `tappa` (per lo step)

### Panoramica
- **Inglese**: `overview`, `OVERVIEW_LIMITS`, `overviewProblems`, `DOC_LEVELS`
- **Definizione**: il livello 1 della documentazione (ADR-0266): `docs/panoramica.md`, il quadro del progetto in due pagine, da leggere per primo, sopra il nucleo (`AGENTS.md`, livello 2) e i dettagli (livello 3); stabile, senza versioni né task, con una riga per ogni regola inviolabile e un link per ogni sezione dei dettagli, che `tests/documenti.test.ts` controlla. I documenti che si cercano e non si leggono (ADR, backlog, diario della pipeline) sono i **registri**.
- **Dove vive**: `docs/panoramica.md`, `tools/documenti/livelli.ts`
- **Da non usare**: `sommario`, `riassunto` (per la panoramica)

### Tetto del nucleo
- **Inglese**: `CORE_LIMITS`, `coreProblems`, `coreRules`
- **Definizione**: il limite di `AGENTS.md` (ADR-0303): 60 KB **a cricchetto**, un numero che solo i task della catena dei documenti (ADR-0266) abbassano e nessuno alza, e 600 caratteri per ogni regola inviolabile, che dice la norma con le sue eccezioni; chi ha bisogno di spazio sposta nei dettagli il «come» (funzioni, file, casi), e la regola vi sta anche per intero. `tests/documenti.test.ts` lo controlla.
- **Dove vive**: `tools/documenti/livelli.ts`, `tests/documenti.test.ts`
- **Da non usare**: nessuno

### Scala aurea
- **Inglese**: `scale`
- **Definizione**: i numeri di Fibonacci e di Lucas e le potenze di φ da cui HUD e pannelli prendono spazi, corpi, interlinea e larghezze (nel CSS i token `--space-N`, `--text-N`, `--measure-N`, `--leading-*`).
- **Dove vive**: `src/theme.css`, `src/style.css`, `site/site.css`
- **Da non usare**: nessuno

### Scritta
- **Inglese**: `lettering`, `LETTERING`, `letteringSurface`
- **Definizione**: il nome del gioco disegnato come logo, nella barra e nel piede del sito. Nella veste futuristica è la proposta 05 di Claude estratta così com'è: le lettere grandi QUINE42 fatte di righe del piccolo QUINE42, che si muovono come un tappeto (ADR-0151).
- **Dove vive**: `site/skins/futuristica/scritta.ts`, `site/skins/futuristica/surface.ts`, `tools/vesti/scritta.ts`
- **Da non usare**: `wordmark`

### Labirinto della veste
- **Inglese**: `programLights`, `MazeLights`, `mazeInk`, `MAZE_PROGRAM`
- **Definizione**: nella veste futuristica, il programma MarkovJunior in due dimensioni scritto con le lettere della scritta, in una sezione sua sotto l'hero della landing: cresce dal centro, accende la via più lunga e ricomincia; i colori sono al contrario di quelli della scritta, pareti di lettere tenui e percorsi liberi in bande di luce con le lettere incise (ADR-0164).
- **Dove vive**: `site/skins/futuristica/program.ts`, `site/skins/futuristica/effects.ts`
- **Da non usare**: nessuno

### Veste
- **Inglese**: `skin`, `SkinManifest`, `siteSkins`, `SKIN_KEY`
- **Definizione**: uno degli aspetti del sito (colori, font, logo, sfondi, effetti) sopra una base comune che non cambia: una cartella di `site/skins/`, scelta con `data-skin` sulla radice. Non riguarda il gioco.
- **Dove vive**: `site/skins/`, `site/skin.ts`, `site/skin-core.ts`, `server/skins.ts`
- **Da non usare**: `tema` (per la veste: è il testo di un'ambientazione e `src/theme.css`)

### Launcher
- **Inglese**: `launcher`, `Launch`, `launchOf`
- **Definizione**: la home del sito come il launcher di un gioco multigiocatore: nell'hero il pannello di lancio (l'universo, GIOCA, chi è in gioco ora) accanto al palco 3D; sotto novità, video e showcase solo quando hanno contenuti, le porte del sito e gli universi che arriveranno (T233).
- **Dove vive**: `site/index.html`, `site/landing.ts`, `site/launcher-core.ts`
- **Da non usare**: `pitch`, `homepage` (per il launcher)

## Gli omonimi

Stessa parola, concetti diversi: il problema che confonde di più, più dei sinonimi. Quando il contesto non basta si usa il nome lungo.

| Parola | Significati | Come si distinguono |
|---|---|---|
| libreria / `library` | la libreria del mondo (ciò che il Concilio scrive e il kernel usa; in senso stretto `models/`); la Biblioteca del Mondo, l'edificio della corona, che nei commenti del codice è «the Library of the World» | «Libreria del mondo» e «Biblioteca» |
| modello / `model` | voce della libreria; IA che risponde: si chiamava `kernel.models`, `Models` fino alla rinomina R2, ora è `kernel.ai`, `AiModels` | «Modello» e «Modello di IA» |
| `Building` | edificio dello studio (`corona.ts`); il lotto si chiamava così fino alla rinomina R1, ora è `Lot` (`layout.ts`) | «Edificio» e «Lotto» |
| piano | piano di un luogo (`plan`); piano di un edificio (`Storey`) | «Piano del luogo» e «Piano» |
| `floor` | pavimento (`floorAt`); strato del terreno (`TerrainLayer`); il genere `floor` delle caselle fuori dagli edifici (`corona.ts`); `Math.floor`; il piano di un edificio si chiamava così fino alla rinomina R9, ora è `Storey` | «Pavimento» e «Piano» |
| `levels` | altezza del suolo (`Chunk.levels`); pavimenti di una colonna (`Form.levels`) | «Livello» è il primo; il secondo si dice «i pavimenti» |
| reame / `realm` | 4 × 4 zone (`realmOf`); il sito lo diceva per un universo fino alla rinomina R15 | scelta 1 |
| seme | numero (`seed`); la cartella `universe/` | «Seme» e «Universo seme» |
| sessione | connessione (`session`); riunione del Concilio; pagina del sito `sessioni.html` (è l'elenco degli universi); la sessione di gioco che finisce con la morte; sessione di lavoro di un agente (il «Protocollo delle sessioni») | «Sessione» è la prima; scelta 3 |
| cast | ciò che la Genesi chiede alla Fucina (`maxCast`, `growCast`); pronunciare (`castSpell`) | «Cast» e «Pronunciare» |
| `slot` | tasca dell'inventario; posto del pannello di una meccanica (`posto` nel protocollo); `DEVICE_SLOTS` | «Tasca» è il primo; il secondo è «posto» |
| `cell` | cella di un programma; per una casella si chiamava così fino alle rinomine R10 e T266, ora `gateTiles`, `freeTiles`, `tileOf`, i campi `tile` di `Placements` e di `HoverInfo`, `Building.tiles`, `WaterTile` di `water.ts`, `Overlay.tile` | «Cella» e «Casella» |
| registro | del Concilio (`feed`); dei consumi (`usage`); dei viandanti (`wanderers`); delle vulnerabilità | il nome lungo |
| `Ledger` | saldi (`Ledger`); consumi e utilizzi delle carte si chiamavano così fino alla rinomina R8, ora sono `UsageLog` e `CardUses` | «Saldi» |
| `gate` | varco di un luogo (`layout.ts`); chi può passare (`gate` in `server/access.ts`, `GeminiGate`, `TypeSafeGate`) | il file |
| zona | area di 56 × 56 luoghi (`zoneOf`); `kernel.zone` (`sim`, `corona`, `studio`) | «Zona» è la prima |
| `path` | sentiero (`carvePath`); percorso di un file | «Sentiero» |
| forma | ciò che esce da un programma (`Form`); gli id `forma-…` dei modelli degli oggetti (`ItemShape`) | «Forma» è la prima |
| pannello | scheda di una meccanica (`UiPanel`); pannello dello studio (`ui:showcase`) | il contesto |
| fase / `phase` | dello sviluppo; del giorno (`DayPhase`); di un'onda (`src/audio/sfx.ts`); le F0-F8 del piano dello step 9, nell'archivio | «Fase» è la prima, con il suo numero romano |
| ritmo / `pace` | del mondo, del master (`WorldPace`, il messaggio `pace`); per viandante, quanto spesso si può chiedere (`Pace` di `src/session/server.ts` e di `server/rates.ts`); il passo di chi cammina (`paceOf`, `paceTick` del kernel) | «Ritmo del mondo», «ritmo per viandante», «passo» |
| step / `step` | obiettivo dello sviluppo; il passo di un calcolo nel codice (`archive.ts`); una sessione del metodo di prima, negli ADR e nei commenti («step 8.2B») | «Step» è il primo, con il suo numero |
| nucleo | `AGENTS.md`, il livello 2 della documentazione (ADR-0120, ADR-0266); la parte comune del prompt dello Scultore (ADR-0239) | «Nucleo» è il primo; il secondo «nucleo dello Scultore» |
| letto | mobile dove ci si riposa (`mobile`); fondo sotto l'acqua (`Relief.bed`, `ChunkReliefData`) | il contesto («il letto del mare / del fiume») |
| posto / `seat` | dove un corpo si siede o si sdraia (`BodySeat`); dove una cosa si indossa o si impugna (`slot`); il punto di una sede scelto per un edificio (`SeatSpot`, `PlaceSeat`, dove `seat` è la sede di una rete) | «Posto di un corpo» («il posto» parlando di sedersi), «Posto di una cosa», «Posto di una sede» |
| fascia | la striscia di luoghi di un pianeta (`band`); una parte della sezione di una sede (`Strip`) | «Fascia» è la prima; la seconda «fascia di una sede» |
| profilo | come si presenta un viandante (`Profile`); la quota di una sede lungo una tratta (`makeStretch`) | «Profilo» è il primo; il secondo «profilo di una tratta» |
| rete / `net` | la rete di un luogo, ciò che è unito sui gradini (`Network`, regola 10); le reti del mondo sui confini (`WorldNets`, `net.<nome>`); la rete di casa (`network` dei server) | «Rete» è la prima; la seconda «rete del mondo» |
| appoggio / `support` | ciò su cui sta una cosa posata (`placing.ts`); su che cosa corre una rete (`net.support`: `border`, `field`) | il contesto; per le reti «l'appoggio di una rete» |
| via / `way` | la via di città, un tipo di rete (`net.street`); la via del campo di una maestra o di una ferrovia fuori città (`WayPiece`); la via di una percorrenza lungo il binario (`LineWay`); le vie delle persone, con le porte aperte (`freeAsWay`) | «via di città», «via del campo», «via della percorrenza», «vie delle persone» |
| linea / `line` | le tratte di una rete su una fila di contrade (`lineOf`); le linee della metropolitana di oggi sotto i complessi (`lineAt`, `lineBay`); un terreno allineato (`align: 'line'`) | «linea di una rete», «riga della linea», «terreno allineato» |

## Le scelte fatte

L'autore ha deciso il 03/11/2026 (T187).

1. **Reame**: «universo» anche nel sito; «reame» solo per le 4 × 4 zone del kernel (R15).
2. **«Luogo» nel codice**: `chunk` (R4).
3. **«Sessione del Concilio»**: resta.
4. **«Individuo»**, `Individual`, per uomini e animali; «persona» resta il valore di `specie` e nei campi fermi (R16). `Identity` resta: unirli è un altro lavoro.
5. **«Entità»** ed `entity` come termine tecnico, senza `thing` (R6); `cose` resta nel protocollo e nei prompt del Cartografo.
6. **Nessuna eccezione alla convenzione**: `Taglia`, `Partita` e `referente` nel TypeScript diventano inglesi (R17), come il resto dell'italiano (R7); in italiano restano «taglia», «partita», «Referente» e il valore `referente` di `AgentId`.
7. **Il piano di un edificio**: `Storey` (R9).
8. **«Frase»**: `phrase` nel TypeScript (R5); il componente `hand` resta perché è salvato.

## Le rinomine

Le fanno i task T188-T204, una per task e nell'ordine: vanno in conflitto con tutti, si eseguono con pochi task in corso. Chi ne esegue una segna qui la riga, mette i nomi nuovi nelle voci e quelli vecchi tra i «da non usare», nello stesso commit. I nomi d'arrivo sono controllati: nessuno è già occupato in `src server tests site tools lab`, salvo dove la riga dice che cosa ne è di quello che c'è.

**File** è il conteggio del 03/11/2026 su `src server tests site tools lab`, per identificatori esatti (`.ts .mjs .js .html .css .lua`). **Fermo** non si tocca, qualunque R: ciò che è su disco, sul filo o visibile a Lua. Le variabili locali con lo stesso nome si cambiano solo dove la riga lo dice, e mai se fanno da chiave di ciò che si serializza (`{ hand }`).

| # | Rinomina (da → a) | Restano | File | Migrazione | Stato |
|---|---|---|---|---|---|
| R1 | Di `layout.ts`: `Building` → `Lot`, `LayoutResult.buildings` e `Chunk.buildings` → `lots`, `findBuildings` → `findLots`, `buildingAt` → `lotAt` (con il campo `building` di ciò che rende → `lot`). Di `relief.ts`, per non fare un omonimo: `Lot` → `LotBox` | il `Building` di `corona.ts`, con `buildings`, `building()`, `buildingOf`, `buildingId`. `lotsOf` e il suo `lots` locale di `kernel.ts` non si scontrano; **fermo** `lotti` del protocollo | 13 | no: il layout li ricava dalla bozza a ogni caricamento | fatto |
| R2 | `Models` → `AiModels`, `MockModels` → `MockAiModels`, `GeminiModels` → `GeminiAiModels`, `RoutedModels` → `RoutedAiModels`, `QueueModels` → `QueueAiModels`, `TrackingModels` → `TrackingAiModels`, `TrackingOnlineModels` → `TrackingOnlineAiModels`, `SculptorModels` → `SculptorAiModels`, `pricedModels` → `pricedAiModels`, `localModels` → `localAiModels`, `baseModels` → `baseAiModels`, `updateModelsHud` → `updateAiModelsHud`; il campo `models` di `Kernel` e di `Council` e l'opzione `models` di `Kernel.boot` → `ai`; `window.quine.models` → `window.quine.ai`, anche in `AGENTS.md` | la libreria: `maxModels`, `latheModels`, `upgradeModels`, `MODELS_INDEX`, `models/`, `listModels` del laboratorio; **fermi** `textModel`, `ai` di `universe.json` | 114 (76 sono test) | no | fatto |
| R3 | `playerPos` → `wandererPos`, `playerCarpet` → `wandererCarpet`, `playerId` → `wandererEntity` (è l'id dell'entità: `wandererId` c'è già ed è l'id stabile del viandante), `playerComp` → `wandererComp`, `playerMod` → `wandererModule`, `playerCell` → `wandererTile`, `playerText` → `wandererText`, `playerPrompt` → `wandererPrompt`; anche negli snippet di `docs/architettura-dettagli.md#convalida-browser` | il giocatore: `players`, `PlayerSpot`, `playerFiles`, `playerFile`, `playerFilesIn`, `playerChanges`, `PLAYERS_DIR`, `manyPlayers`; **fermi** `world.player`, `world.player_pos`, `player_id`, `player_get`, `player_set` e il binding, che Lua vede | 53 (39 sono test) | no | fatto |
| R4 | Prima `ChunkView` di `terrain.ts` → `TerrainView`; poi `Place` → `ChunkInfo`, `PlaceView` → `ChunkView`, `PlaceLot` → `ChunkLot`, `PlaceMiniature` → `ChunkMiniature`, `GraphPlace` → `GraphChunk`, `placeHere` → `chunkHere`, `placeByName` → `chunkByName`, `placesOf` → `chunksOf`, `placeList` → `chunkList`, `mergePlaces` → `mergeChunks`, `graphPlaces` → `graphChunks`, `graphPlacesVersion` → `graphChunksVersion`, `seedGraphPlaces` → `seedGraphChunks`, `addPlace` → `addChunk`, `hasPlace` → `hasChunk`, `cardPlace` → `cardChunk`, `placeCard` → `chunkCard`, `placeCardId` → `chunkCardId`, `placeIn` → `chunkIn`, `placeQuota` → `chunkQuota`, `placesMade` → `chunksMade`, `noPlace` → `noChunk`, `lastPlace` → `lastChunk`, `listPlaces` → `listChunks` | «place» verbo: `placeStructure`, `placeCampus`, `placeRegion`, `placeInside`, `placeProp`, `placeFor`, `placed`, `Placement`, `placementsOf`, `Placeable`, `PlacedObject`; i locali `place` e `places` che non sono il luogo (i locali che lo sono, passati a mano: `chunk`, `chunks`); i campi `SessionClient.places`, `Client.places`, `ShowcaseEntry.place`, i contesti degli agenti (`ctx.place`, `npc.place`, i `data` di `npcDialogue` e `weavePlot`), il metodo `ThinClient.places`, `Hud.place` (`#place`), `PLACE_PHASES`, `PLACES_PER_MINUTE`, i commenti; **fermi** `plan.place` in `maps/`, `Chunk.place`, `placesPerMinute`, `luoghi` del protocollo, `senza_luogo` | 20 (di cui 5 test) | no | fatto |
| R5 | Di `Kernel`: `hand()` → `phrase()`, `syncHand` → `syncPhrase`, `inscribeHand` → `inscribePhrase`; `lastHand` di `hud.ts` → `lastPhrase`, `handKey` → `phraseKey` | `ThinClient.phrase` e `ThinClient.syncPhrase`, su un'altra classe; i locali `hand` che tengono il componente, `Hud.hand` (`#hand`), i commenti; **fermi** il componente `hand`, `hand.tokens`, il campo `hand` dello stato sul filo (`hand: k.hand()` diventa `hand: k.phrase()`), i locali `hand` che ne fanno la chiave | 15 | no se resta il componente: con il componente, dallo stato di ogni viandante e dal Lua, ed è **sconsigliato** | fatto |
| R6 | `ThingView` → `EntityView`, `THING_PARTS` → `ENTITY_PARTS`, `Things` → `Entities`, `Thing` del laboratorio → `Entity`, `thingStandIn` → `entityStandIn`, `thingCards` → `entityCards`; i campi `things` di `Renderer`, `SessionClient`, `BenchScene` e della miniatura → `entities`; `src/render/things.ts` → `src/render/entities.ts`; nei commenti `thing` → `entity` dove è il termine tecnico | `something`, `anything` e la parola comune nei commenti (anche «things» accanto a «people» o per ciò che si porta, che non sono termini tecnici); la riga non li nominava (li ha rinominati T266, sotto): il campo `things` di `Client` in `server.ts`, il metodo privato `ThinClient.things`, i locali `things` e `thing` (`kernel`, `bench`, `graph`, `coefficients`, test), `things` e `userData.thing` del laboratorio, `things` di `lab/3d/world.ts`, il valore `'thing'` di `EntityView.kind`, i titoli dei test, `tests/kernel-things.test.ts`; `class Thing` di `tests/sicurezza/uscita.test.ts` non è un'entità; **fermi** `cose` ed `entita` del protocollo, `cose` dei casi del banco e dei prompt | 54 | no | fatto |
| R7 | `AttoreConfig` → `ActorConfig`, `repairAttore` → `repairActor`; `AiMinimi` → `AiMinimums`, `repairMinimi` → `repairMinimums`, `minimiBlock` → `minimumsBlock`; `Eredita` → `HeritageConfig`, `EREDITA` → `DEFAULT_HERITAGE`, `repairEredita` → `repairHeritage`, `Origine` → `CardOrigin`; `Carta` → `CardStamp` (il timbro; `Card` è la carta in una collezione e lo estende), `isCarta` → `isCardStamp`; `titolareOf` → `cardHolderOf` (`holderOf` è occupato in `tools/pipeline/`); `sottoOf` → `cellarOf`; `sessionTetto` → `sessionCap`, `setSessionTetto` → `setSessionCap`, `sessionTettoOf` → `sessionCapOf`, `tettoBudgeted` → `capBudgeted`, `addBudgetFromTetto` → `addBudgetFromCap`, in `lobby.ts` `tettoMin` → `minCap`, `defaultTetto` → `defaultCap`, `tettoInput` → `capInput`, `setTetto` → `setCap`, in `creditdialog.ts` `isTetto` → `isCap`, in `site/sessioni.ts` `tettoMinimo` → `minCap`; `Scheda` di `society.ts` → `IndividualSheet`; `Forma` → `ItemShape`, `FORME` → `ITEM_SHAPES`, `formaModel` → `itemShapeModel`; `PlintoSculpture` → `PlinthSculpture`, `plintoSculpture` → `plinthSculpture`, `plintoSymbols` → `plinthSymbols`; `TornioModelEntry` → `LatheModelEntry`, `TornioShown` → `LatheShown`, `TornioView` → `LatheView`, `tornioCache` → `latheCache`, `tornioExecute` → `latheExecute`, `tornioIndex` → `latheIndex`, `tornioModels` → `latheModels`, `tornioOf` → `latheOf`, `tornioOpen` → `latheOpen`, con i file `src/kernel/tornio.ts`, `src/render/tornio.ts` e `tests/tornio.test.ts` → `lathe` | l'italiano del laboratorio, che non è il TypeScript del gioco (`Scheda` di `lab/banco/seconda.ts`, `Piano`, `daCorreggere`); il locale `tetto`, che è la chiave del messaggio; la riga non li nominava (li ha rinominati T266, sotto): `stepTornio`, `openTornio`, `TORNIO_AT`, il campo `tornio` di `CoronaView`, il metodo `tornio` di `Studio`, i locali `tornio`, `Kernel.plinto()`, `updatePlinto`, il campo `plinto` della struttura; **fermi** i campi omonimi nei file (`attore`, `minimi`, `heritage`, `origini`, `carta`, `titolare`, `sotto`, `tetto`, `scheda`), gli id `forma-…`, i valori `tornio` e `plinto` di `ItemKind` e simili | 32 | no | fatto |
| R8 | `CardLedger` → `CardUses`, `UsageLedger` → `UsageLog` | `Ledger`, `FileLedger`, `MemoryLedger`, `LedgerBook`, `openLedger`: sono dei saldi; la riga non li nominava (li ha rinominati T266, sotto): i locali e parametri `ledger` che tengono un `UsageLog` (`lab/scripts/`, `tests/subscription.test.ts`), `ledger` di `allCards` in `cards.ts`, «ledger» nei commenti e nei titoli dei test; `docs/conversazioni.md`, che è storia; **fermi** `world/usage.json`, `world/cards.json` | 12 | no | fatto |
| R9 | Di `corona.ts`: `Floor` → `Storey`, `Building.floors` → `storeys`, `perFloor` → `perStorey`, `nFloors` → `nStoreys`, `FLOOR_STRIDE` → `STOREY_STRIDE`; il campo `floor` di `roomAt`, il parametro `floor: Floor` e l'indice `floor` di `entrance` → `storey`; nei test `sampleFloor` → `sampleStorey`, `floorOf` → `storeyOf` (è il piano di un oggetto) | i pavimenti: `floors` di `src/mj/mesh.ts`, `floorAt`, `floorBelow`, `Math.floor`; le misure di `lab/banco/misure.ts`; `Lot.floor`, `Form.floor`; il genere `'floor'` di `CoronaTile` e la parola inglese «ground floor» nei commenti; **fermo** lo strato `floor` di `TerrainLayer` | 21 | no | fatto |
| R10 | Le caselle: `gateCells` → `gateTiles`, `freeCell` → `freeTile`, `freeCells` → `freeTiles`, `runeCells` → `runeTiles`, `solidCells` → `solidTiles`, `cellNear` → `tileNear`, `propCells` → `propTiles`, `pickCell` → `pickTile`, `doorCells` → `doorTiles`, `nicheCell` → `nicheTile`, `cellOf` → `tileOf`, `cellIndex` → `tileIndex`, `polarCell` → `polarTile`, `CoronaCell` → `CoronaTile`; i locali `cell` dove indicano una casella (anche il campo del risultato di `tileOf`, che non esce da `kernel.ts`) | le celle: `turnCells`, `cellAt` e `nCell` di `mesh.ts`, `sameCells`, i `cell` di griglie, tabelle e tele; `visibleCells` del sito e `sleepCell` di `ledger.ts`, che non sono né l'una né l'altra. `playerCell` sta in R3; la riga non li nominava (li ha rinominati T266, sotto): i campi `cell` di `Placements` e di `HoverInfo`, `Building.cells`, `Cell`, `cells` e `cell()` di `water.ts`, `Overlay.cell`, i locali `cells` al plurale, i commenti | 9 | no | fatto |
| R11 | `LayoutDef` → `EnvironmentDef`, `layoutsFor` → `environmentsFor` | **fermi** `layouts` nei manifest (25 file la leggono), `layout` nei piani; il campo `layouts` del risultato di `environmentsFor` e i locali `layouts`; la riga non li nominava (li ha rinominati T266, sotto): `designLayouts`, `validateLayout`, `checkLayout`, `LayoutCheck` | 8 | no | fatto |
| R12 | `TileDef` → `TerrainDef`, `TileLayer` → `TerrainLayer` | **fermi** `tiles` nei manifest e in `ChunkInfo` (su disco), `TerrainDef.layer`; la riga non li nominava (li ha rinominati T266, sotto): `tiles` e `tile` del risultato di `cartography.ts`, `VOID_TILE` | 12 | no | fatto |
| R13 | Commenti: «game of many» e «games of many» → «multiplayer»; `pocket` e `pockets` → `slot` e `slots`, anche le poche variabili | le tasche di un individuo («own pockets» in `content.ts`, `kernel.ts`, «a name and pockets» in `tests/kernel-things.test.ts`); il `pocket` di `layout.ts`, che è una zona calpestabile staccata, non un posto dell'inventario; la riga non li nominava (li ha rinominati T266, sotto): «universe of many», «world of many», «server of many», «session of many» | 38 | no: solo commenti e titoli dei test, tranne il metodo privato `SessionServer.pocket` → `slot` | fatto |
| R14 | `AGENTS.md`: `chunk` → «luogo» (righe di `relief.ts`, `terrain.ts`, `universe.json`), `layout` → «ambiente» dove è l'ambiente | gli ADR, che non si toccano | 1 | no | fatto |
| R15 | Sito: «reame», «reami», `Reame`, `REAME` → «universo», «universi» e maiuscole, anche il messaggio di `server/wanderer.ts`; `realm`, `realms` → `universe`, `universes`; `RealmView` → `UniverseView`, `REALM_KEY` → `UNIVERSE_KEY`, `pickRealm` → `pickUniverse`, `parseRealmSnapshot` → `parseUniverseSnapshot`, `fetchRealmDetails` → `fetchUniverseDetails`, `renderRealmCard` → `renderUniverseCard`, `loadRealms` → `loadUniverses`, `allRealms` → `allUniverses`, `realmPromises` → `universePromises`, `realmsGrid` → `universesGrid`; le classi e gli id: `realm-card`, `realm-card-header`, `realm-card-body`, `realm-card-footer`, `realm-spec-table`, `realm-loading`, `realm-empty`, `realm-filter-tabs`, `realm-select`, `realms-grid`, `card-realm`, `btn-play-realm`, `status-realms` → con `universe` e `universes` | il reame del kernel: `REALM`, `realmOf`, i commenti di `src/`, `tests/lots.test.ts`; le prove di `reame-low`, `reame-high`, `reame2`, che sono nomi d'universo qualunque; `universes` dei dati della risposta, già così; **fermi** il valore `quine:sito:reame` della chiave di `localStorage` e l'ancora `#reami` (`id="reami"`, i suoi `href`), che sta negli indirizzi | 22 (13 del sito, 7 test) | no | fatto |
| R16 | `Person` → `Individual`, `DialoguePerson` → `DialogueIndividual`, `addPerson` → `addIndividual`, `updatePerson` → `updateIndividual`, `personOf` → `individualOf`, `personFacts` → `individualFacts`, `personByName` → `individualByName`, `personNode` → `individualNode`, `noPerson` → `noIndividual`; il campo `person` di `BenchScene` e di `figure` → `individual`, il locale `person` → `individual`, gli id `person:<nome>` delle vetrine → `individual:<nome>`; nei commenti `person` → `individual` dove è il concetto. Nei documenti, nella UI e in `AGENTS.md`, «persona» → «individuo» dove è il concetto | `Identity`, il componente; `People` e `readPeople`, che dicono il file; `Species`; `nPersone`, `personaggi` e i testi in italiano comune, nel mondo e nei prompt; **fermi** `world/people.json` e il suo `persone`, `persona` nel manifest e nel prompt, il valore `persona` di `specie` e il tipo `persona` dei nodi del grafo (con `senza_persona`), `npc.*` | 9 per i nomi, ~20 con `person` nel codice, 90 con i commenti | no | fatto |
| R17 | `Taglia` → `SizeTier`, `TAGLIE` → `SIZE_TIERS`; `Partita` → `GameSetup`, `repairPartita` → `repairGameSetup`, `partitaSummary` → `gameSetupSummary`, `DEFAULT_PARTITA` → `DEFAULT_GAME_SETUP`, il metodo `Kernel.partita()` → `gameSetup()`, `src/kernel/gameSetup.ts` → `src/kernel/gameSetup.ts`; `referenteReply` → `liaisonReply`, `askReferente` → `askLiaison` | `SizeDef`, `RARE_SIZES`, `sizeOf`, `sizeRank`; `game`, `chooseGame`, il `Game` di `server/access.ts`; **fermi** `taglia` e i suoi valori, `game`, `modalita`, `altroTraGiocatori` nei file, il valore `referente` di `AgentId` | 27 | no | fatto |
| — | API Lua: `world.player` → `world.wanderer` | 6 moduli del seme, ogni universo generato, prompt, validatore | — | **sì, e un alias per sempre: non lo propongo** | — |
| — | Valori di `AgentId`, nomi degli effetti, componenti in italiano | ovunque, compresi i dati | — | **sì: non lo propongo**, sono dati | — |

**La seconda tornata** (T266, 02/12/2026, decisione D14 dell'autore del 04/11): ciò che le righe non nominavano, senza migrazioni.
- R4: `SessionClient.places`, `Client.places`, `ThinClient.places()` → `chunks`; `ShowcaseEntry.place` → `chunk`; `graphCache.places` → `chunks`; `PLACE_PHASES` → `CHUNK_PHASES`, `PLACES_PER_MINUTE` → `CHUNKS_PER_MINUTE`, `Kernel.miniature()` → `chunkMiniature()`, `plannedPlaces()` → `plannedChunks()` (con `PlannedPlace` → `PlannedChunk`), i locali `places` che sono luoghi → `chunks`; `PlaceMask`, `placeMask`, `KnownPlace` e `RIPPLE.placesPerFrame` del campo d'onde → `ChunkMask`, `chunkMask`, `KnownChunk`, `chunksPerFrame`; `tests/places.test.ts` → `tests/chunks.test.ts`. Restano `ctx.place`, `npc.place` e i `data` degli agenti, il campo `places` della risposta di `campaignSite.ts` (sul filo) e i `places` dei viandanti (`WandererPlace`), che sono posizioni.
- R7: `TORNIO_AT` → `LATHE_AT`, `stepTornio`/`openTornio` → `stepLathe`/`openLathe`, `CoronaView.tornio` e `Studio.tornio()` → `lathe`, gli eventi `ui:tornio` e `studio:tornio` → `ui:lathe` e `studio:lathe`; `Kernel.plinto()` → `plinth()`, `updatePlinto` → `updatePlinth`, `Building.plinto` → `plinth`; `tests/plinto.test.ts` → `tests/plinth.test.ts`. **Fermi** la chiave `tornio` di `internalNames.ts`, la lettera `plinto` della tavolozza dei programmi, «tornio» nei testi italiani.
- R8: il locale `ledger` di `allCards` → `recorded`; «ledger» → «usage log» nei commenti dei consumi (`src/kernel/ai/`, `coefficients.ts`, `screens.ts`, `reuse.ts`, `repo.ts`, `clone.ts`, `deferred.ts`, `council.ts`, `profile.ts`, `kernel.ts`, test); nel laboratorio `LedgerLine` → `UsageLine`, `readLedger` → `readUsageLog`, `LEDGER` → `USAGE_LOG`, `ledgerSink` → `usageSink`, `reuseFromLedger` → `reuseFromUsageLog`, i locali `ledger`/`ledgers` → `usageLog`/`usageLogs`. Restano i saldi e le spese dei varchi e della coda (`credits.ts`, `server/`, `tools/abbonamenti`, il suo `readLedger`, `tests/sicurezza/`).
- R9: «ground floor» → «ground storey» nei commenti di `src/`, `tests/`, `lab/scripts/` e nei prompt (Scultore, Scenografo); non nei dati e nelle risposte del banco.
- R10: `Placements.cell` e `HoverInfo.cell` → `tile`, `Building.cells` → `tiles`, in `water.ts` `Cell` → `WaterTile`, `cells`/`cell()` → `tiles`/`tile()`, `MAX_CELLS` → `MAX_TILES`, `Overlay.cell()` → `tile()`, i locali `cells` che sono caselle. Restano le celle dei voxel, degli automi e del reticolo delle isole (il locale di `islandsNear` è ora `known`).
- R11: il campo `layouts` di `environmentsFor` → `environments` (al Cartografo va ancora come `layouts` del suo contesto), `designLayouts` → `designEnvironments`, `validateLayout` → `validateEnvironment`, `checkLayout` → `checkEnvironment`, `LayoutCheck` → `EnvironmentCheck`.
- R12: `EnvironmentDraft.tiles`/`tile` → `terrains`/`terrain`, `VOID_TILE` → `VOID_TERRAIN`.
- R13: «universe/world/server/session/game of many» → «multiplayer …» nei commenti e nei titoli dei test.
- R14: «qualche chunk» → «qualche luogo» in `CLAUDE.md`.
- R15, per scelta: l'ancora `#reami` → `#universi` (con i suoi `href`), la chiave `quine:sito:reame` → `quine:sito:universo` (`stored` legge la vecchia una volta e la sposta), `realm-*` → `universe-*` nello studio `docs/design/sito/sessioni.html`.
- R16: il locale `person` di `chat.ts` (dice se chi risponde è un viandante) → `wanderer`, `persona` di `entities.ts` → `individual`, i testi e `tab-persone`/`panel-persone` della home → «individui», `tab-individui`/`panel-individui`, il testo di V-012 nel catalogo delle prove.
- R17: `tests/partita.test.ts` → `tests/game-setup.test.ts` (il parametro `partita` → `game`), `taglieDiProva` → `trialSizes`, `ProvaTaglia` → `SizeTrial`.
