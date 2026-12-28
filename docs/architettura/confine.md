# Il confine del kernel

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

La norma «prima nel seme e nell'universo, poi nel kernel» ([ADR-0415](../adr/0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md),
richiesta dell'autore del 23/12/2026). Lo studio, con le misure, le specifiche delle primitive e la catena proposta, è
[`design/confine-kernel-universo.md`](../design/confine-kernel-universo.md). Da leggere prima di pianificare o di eseguire un task che
aggiunge qualcosa al gioco.

## La norma

- **Una funzionalità di gioco nasce nel seme o nel Concilio**: come dati, come programma o come Lua di un modulo di `universe/`, o come compito
  di un agente. Così ogni universo nuovo la eredita (`seed.json`, `upgradeFromSeed`), il Concilio la può riscrivere per il suo mondo, e chi la
  scrive collauda le primitive del kernel usandole.
- **Nel kernel** (`src/kernel/`, `src/mj/`, `src/render/`, `server/`) **entra solo ciò che ha una di cinque ragioni**, e chi lo mette lì dice
  quale:

  | | Ragione | Che cosa vuol dire |
  |---|---|---|
  | K1 | autorità | decide chi può fare che cosa, chi paga, che cosa esce a un client, che cosa arriva al disco (regole 6, 8b-8j, 9) |
  | K2 | invariante | vale in ogni universo qualunque cosa scriva: il validatore e le prove, la quarta parete, il pavimento, la regola 10 (regole 0, 2, 7, 10) |
  | K3 | budget | lavoro per casella, per voxel o per entità a ogni tick, o in un worker: mesh, automi, pathfinding, rilievo, reti, complessi |
  | K4 | derivazione | ciò da cui si ridisegna il mondo già visto: il caso, gli hash, la posa dei layout, le generazioni di prima di una forma |
  | K5 | primitiva | un meccanismo generale, senza nomi di dominio, che almeno due contenuti usano, uno nel seme, con la sua riga nel Contratto |

- **Mai logica o nomi di un dominio nel kernel.** Gli esempi buoni: i tubi pneumatici, un modulo fuori dal kernel che il kernel non cita, e il
  servizio degli impianti (`world.precinct-service`, [ADR-0432](../adr/0432-il-servizio-degli-impianti-nel-seme.md)), spostato fuori da `kernel.ts`
  nel pilota di questa norma (prima era `serviceTick`, i cavalli dell'ippodromo nel kernel).
- **Il kernel non riconosce le cose di un mondo dal nome.** Legge un campo dichiarato (`role`, `tags`, `spot`, `vehicle`…), che il Concilio
  scrive e il validatore esige. Le espressioni regolari su parole italiane e inglesi che ci sono (111 in 26 file il 23/12/2026; 96 in 22 file dopo
  `world.society`, ADR-0425; 62 in 20 dopo `world.settings` col vecchio scanner, **177 in 33 file** — di cui 67 nei modelli locali —
  contate dall'albero del codice, ADR-0443) non crescono: le conta il test del Contratto, file per file, e chi ne porta nei dati abbassa la riga del suo file. Restano dove riparano un universo di prima.
- **Nel seme, i dati prima di Lua.** Tre forme, in quest'ordine: **dati** (un modulo `data` col suo schema: nessun costo a tick, il motore che
  li legge resta TypeScript), **programma** (MarkovJunior, per ciò che ha una forma), **Lua** (per ciò che decide: a eventi o a ritmo lento).
  La soglia è misurata: un attraversamento fra Lua e il kernel costa 3-10 µs (leggere un campo di un componente 1, ADR-0435), centinaia di volte una chiamata TypeScript; un sistema Lua che ne fa
  più di duecento a tick è del kernel (K3).

## La regola di processo

1. **Chi pianifica** un task che aggiunge o cambia una funzionalità di gioco progetta prima come starebbe nel seme o in un compito del
   Concilio, e scrive nel blocco del task la riga
   `- Confine: seme | Concilio | kernel (<K1 autorità | K2 invariante | K3 budget | K4 derivazione | K5 primitiva>: <perché non bastava ciò che c'è>) → espone: <primitiva, schema o compito>`.
   Un task di correzione, di prestazioni o di infrastruttura scrive `- Confine: bugfix | prestazioni | infrastruttura`.
2. **Un task sul kernel si apre solo se manca una primitiva generale**, o per una delle altre quattro ragioni. La primitiva si disegna
   generale (senza il nome di ciò che la chiede), con i suoi tetti, e il primo che la usa è un modulo del seme nello stesso task o nel
   successivo.
3. **Chi esegue** dice nell'esito che cosa ha toccato (la riga `CONFINE:`, [`docs/pipeline/README.md`](../pipeline/README.md)): dopo
   «esposto:» va il nome della riga che ha scritto nel registro del Contratto (la funzione, il campo, il tag, il compito).
4. **Chi espone** una primitiva, un campo di manifest, un tag MarkovJunior o un compito del Concilio scrive nello stesso task la sua riga
   nel registro del Contratto ([`contratto.md`](contratto.md)): il test tiene insieme le facce.

## Le eccezioni

- **I validatori dei contenuti generati restano nel kernel anche quando parlano di dominio** (mestieri, società, trame, imprese, nuclei): sono
  la regola 2, e un modulo che il Concilio può scrivere li indebolirebbe.
- **I moduli `core.*`** sono del seme e il kernel li cita per nome: sono le costanti mai generate.
- **La corona e lo studio** sono del kernel: mai generati (regola 8).
- **I modelli locali** (`src/kernel/ai/mock*.ts`) scrivono il mondo del seme in TypeScript: sono lo strumento dei test e il gioco offline.
- **Le meccaniche fisiche, la regola 10 e il multigiocatore** non si spostano: `vehicle.ts`, `carrier.ts`, `climb.ts`, `dive.ts`, `doors.ts`,
  `placing.ts`, `moving.ts`, `swim.ts`.
- **Il pregresso** si sposta coi suoi task (la Fascia 1 e la Fascia 2 dello studio), non in ordine sparso: fino ad allora resta dov'è.

## Il seme negli universi già nati

`upgradeFromSeed` (`src/kernel/universes.ts`) è una fusione a tre vie in cui l'universo vince: un file del seme segue il kernel finché
l'universo non lo tocca, un file nuovo arriva, un file riscritto o cancellato resta com'è. Quindi:

- **Ciò che un modulo di base cerca torna da sé** ([ADR-0448](../adr/0448-un-mondo-nasce-intero-gli-esempi-che-i-moduli-di-base-nominano.md), `src/kernel/seedthings.ts`): gli esempi del seme che i moduli di base nominano, o fatti per un posto vuoto, restano alla Genesi e tornano all'apertura.
- **Ciò che non segue più si vede** ([ADR-0423](../adr/0423-il-seme-che-non-segue-piu.md), `src/kernel/seeddrift.ts`): `seed.json` tiene, di un
  file riscritto, l'impronta del seme da cui è partito; `seedDrift` ne ricava i file `rewritten`, quelli `behind` (il seme li ha cambiati da
  allora) e i `deleted`. Il master li legge nella Direzione, sotto il tavolo della situazione, e nella console (Universo) (`Kernel.seedView`,
  `src/ui/seed.ts`), e ne riprende uno per volta con «Riprendi dal seme» (`Kernel.takeFromSeed`: solo il master, un commit del kernel; in molti
  il messaggio `seed`). Un modulo che manca torna intero, un programma con la sua voce, un manifest tiene l'aspetto e le voci del mondo.
  **Non si riprende** ciò che dice quale mondo è (`heldFromSeed`): `universe.json`, l'indice dei modelli, `world/`, il tema, i manifest da cui
  si derivano i luoghi, gli esempi tolti dalla Genesi. Un tipo di dato nuovo da cui si derivano i luoghi va in `PLACE_FIELDS`.
- **Un modulo di base che manca o non si carica è il guasto `seed:<modulo>`** (`Kernel.seedFaults`), col motivo e il rimedio; non trattiene commit.

- **Un modulo di base non è un esempio.** La Genesi cancella ogni modulo con `origin: 'esempio'`, e un file cancellato non torna: ciò che
  porta logica o dati di cui il kernel ha bisogno non ha `origin` (`tests/seme-che-non-segue.test.ts`); nel seme l'unico `origin` è `esempio`.
- **Niente di K1 o K2 va nel seme**: una correzione di sicurezza non raggiunge l'universo che ha riscritto quel file.
- **I dati che entrano nella derivazione di un luogo** (un ambiente, un timbro) seguono la regola degli ambienti (ADR-0211): ciò che
  l'universo ha resta com'è, dal seme arrivano solo le voci nuove; le generazioni di prima le legge il kernel dal seme impacchettato.
- **Un catalogo che il kernel legge prima che un universo esista** (i temi della Genesi) lo legge dal seme impacchettato (`themes.ts` importa il solo
  JSON di `world.settings`).
- **Mai un'espressione regolare in un dato** che il Concilio può scrivere: liste di parole, confrontate dal kernel (`src/kernel/wordlists.ts`:
  `words` parole intere e `stems` radici, per lingua; `wordsErrors`, `WORD_LIMITS`).

## Il Contratto fra il kernel e gli universi

Ciò che la `Y` della versione `X.Y.Z` conta (`Contract`, `contractOf` in `src/kernel/version.ts`), in quattro facce: l'API Lua con gli hook,
i componenti e gli effetti; i campi dei manifest; i tag di MarkovJunior; i compiti del Concilio. Dal 23/12/2026 è **un registro solo**
(`src/kernel/contract.ts`, e `CENSUS` con `shape` e `writes`), da cui si generano il validatore, il riferimento dell'API per l'Ingegnere e
le tabelle del suo documento: [`contratto.md`](contratto.md) ([ADR-0417](../adr/0417-il-contratto-vivente.md)). Lì ci sono le righe, come se
ne aggiunge una, i `writes` di ogni compito e gli scollamenti dichiarati.

`tests/contratto.test.ts` fa fallire `npm test` se una faccia non torna: chi espone una primitiva, un campo, un tag o un compito scrive la
sua riga nel registro nello stesso task, e chi aggiunge una funzione per Lua la fa usare a un modulo del seme (o le scrive una prova in
`tests/contratto/`). `npm run contratto` rifà le tabelle; `-- --usi <cartella>` dice chi chiama che cosa, nel seme e negli universi.

## Gli strumenti di misura

| Script | Che cosa dice |
|---|---|
| `node lab/scripts/confine-censimento.mjs [--file]` | classe e righe di ogni file di `src/kernel/`, le parole di un mondo e i moduli del seme che il kernel nomina; fallisce se un file non ha la sua classe |
| `npx vite-node lab/scripts/confine-seme.ts -- <universi>` | i file del seme che un universo ha riscritto, cancellato, e quelli che non seguono più, col motivo di quelli che non si riprendono; se `seedDrift` dà le stesse liste |
| `npx vite-node lab/scripts/confine-costo-lua.ts` | lo stesso lavoro in Lua nella sandbox e in TypeScript |
| `npx vite-node lab/scripts/confine-timbri.ts` | quali timbri sono dati, riletti bit per bit |
| `npx vite-node lab/scripts/timbri-registra.ts -- --universi <cartella> --ogni --salva f.json \| --confronta f.json` | le caselle di ogni luogo già scritto, prima e dopo un cambiamento che non deve muoverle (K4) |
| `npx vite-node lab/scripts/confine-ingegnere.ts -- <universi>` | i token della Fucina e il costo di un ciclo a turni dai prezzi di `prices.ts` |

## Che cosa ha insegnato il pilota (T781, ADR-0432)

Spostare il servizio dell'ippodromo da `kernel.ts` (`serviceTick`) al modulo di base `universe/modules/world.precinct-service/` ha messo alla prova
le primitive vere in un universo reale (`aurora` e il multigiocatore) e ha mostrato cinque lezioni pratiche per i passi successivi:

1. **Usare le primitive generali ne scopre subito i buchi.** `world.net_route` e `world.net_at` non vedevano ancora le sedi interne degli impianti
   (`plan.precinct`), e `placeSeatOf` rifaceva `markField` prima di guardare la cache (854 µs/tick prima di fissare la cache su `ChunkPlan`, 88 µs
   dopo). Collaudare una primitiva col suo primo modulo del seme ripaga subito anche tutti i moduli futuri.
2. **Estendere in modo generale, mai con parole del dominio.** Al servizio mancavano velocità, giri su un anello e corsia laterale: sono entrati in
   `world.net_ride(who, via, { speed, laps, lane })` con tetti espliciti (`NET_LUA.maxSpeed`, `maxLaps`, `maxLane`), controllo che ogni punto spostato
   resti sulla sede entro `STEP` e `laps > 1` solo su vie chiuse (`isClosedWay`). Nessuna parola di corse o cavalli è rimasta nel kernel.
3. **A eventi batte il tick anche rispetto a TypeScript.** Senza `update(dt)`, il modulo gira solo su `place:loaded`, `place:left`, `day:phase`,
   `net:arrived` e `net:left` e lascia il moto a `rideTick`: fra due corse si è scesi da **82,1 µs/tick** (`serviceTick` nel kernel) a **0,12 µs/tick**
   (e in corsa da **137,9** a **87,9 µs/tick**, con **0 µs/tick** in Lua).
4. **Sulla griglia discreta serve margine e verifica di sede.** Una via di `world.net_route` passa per centri di caselle intere (quantizzazione ±0,5
   rispetto al centro continuo della fascia): centrare i gomiti in `routeOn` (`centerRoute`) e verificare nel modulo che ogni segmento della corsia
   stia sulla sede voluta ha azzerato gli sconfinamenti sul ciglio anche su `aurora` migrata (`offSand = 0`).
5. **Ricariche e universi già nati vanno progettati dal principio.** Allineare la fase iniziale della corsa a `world.day()` / `day:phase` permette di
   riprendere a metà corsa dopo una ricarica senza salvare posizioni a parte; mettere il servizio in un modulo di base senza `origin` fa sì che arrivi
   con `upgradeFromSeed` anche agli universi che hanno riscritto `world.precincts/manifest.json`, mentre il validatore continua a tollerare la vecchia
   voce `service` sul disco.

## La gente del mondo (Tappa B): ciò che è uscito e ciò che resta

La Tappa B ha portato nel seme i dati per lingua, le costanti delle vite, le regole/fasi delle imprese e le routine (`world.society`, ADR-0425),
la politica del calendario giornaliero (`world.calendar` su `life:day` e `ventures:day`, ADR-0429) e gli abiti e la via del seme dei bivi
(`world.outfits`, `world.forks` su `people:dress` e `people:fork`, ADR-0431), tutte sul modello unico offerta-scelta (`world.choose`).
In `src/kernel/npc/` resta ciò che ha una ragione del confine (il dettaglio file per file in [`societa.md`](societa.md)):

- **K1 (autorità)**: tutto ciò che chiama il Concilio (`npc.individuate`, `npc.sheet`, `npc.dialogue`, `npc.reply`, `npc.decide`, `npc.life`,
  `npc.reflect`, `job.program`, `venture.plan`), decide chi paga (`comune` o `chi`), rimuove corpi e scrive/committa i registri.
- **K2 (invarianti)**: i validatori e le riparazioni (`repairSociety`, `reviewPlot`, `validateJobProgram`, `validateVenturePlan`, `reserveErrors`,
  `settleReflection`), i formati letti dal resto del kernel (`people.json`, `plots.json`, `ventures.json`, `life.json`) e i ripieghi
  deterministici se un modulo di base manca o fallisce (`SEED_SOCIETY`, `outfitOf`, `seedFork`, `calendarDay`, regole default delle imprese).
- **K3 (budget)**: il battito delle routine (`Npc.tick`, `workTick`), il pathfinding con cache (`world.path`, `route.ts`), il calcolo dei
  candidati validi e non visti del giorno, la contabilità serale fuori vista (`awayTick`) e la maturazione (`matureTick`).
- **K4 (derivazione)**: la posa a stadi degli edifici e l'aggiornamento dei piani prima che Lua li veda (`returnToPlace`, `worksites.ts`).

Il confine verso Lua è tenuto anche sui dati ECS da `tests/npc-architecture.test.ts`: oltre agli import e all'assenza di cicli, il test verifica
che ogni componente ECS toccato da `src/kernel/npc/` e letto o scritto da un modulo del seme (in Lua o nei campi di un pannello `ui`) sia
dichiarato in `LUA_COMPONENTS` (`src/kernel/contract.ts`) con i propri campi (`activity`, `goal`, `job`, `load`, `mind`, `player`, `pos`,
`work`, `worksite`; i componenti interni come `identity`, `origin` e `glyph` restano fuori dal Contratto).

### Stato intermedio del censimento (chiusura Tappa B, Tappa A ancora aperta)

Rispetto alla fotografia del 23/12/2026 ([`design/confine/censimento.md`](../design/confine/censimento.md), invariata come «prima»), il
censimento rilanciato con `node lab/scripts/confine-censimento.mjs` a fine Tappa B misura:

- **`src/kernel/`**: da 216 file e 117 251 righe a **231 file e 126 251 righe** (pavimento 33 387 → 39 105, 31,0 % per le primitive K5 del
  Contratto; motore 52 312 → 53 466, 42,3 %; Concilio 19 949 → 21 119, 16,7 %; studio 2 376 → 2 377, 1,9 %; dominio 9 227 → 10 184, 8,1 %:
  il servizio degli impianti è uscito — 112 righe in meno fra `precinct.ts` e `kernel.ts` — mentre `npc/` è passato da 5 559 a 6 554 righe
  perché tiene i ripieghi deterministici accanto ai ponti offerta-scelta).
- **Espressioni su parole di un mondo**: da 111 in 26 file (884 rami) a **96 in 22 file (802 rami)** (-15 espressioni e -4 file da `npc/`).
- **Il seme (`universe/`)**: da 56 moduli e 20 file Lua (1 320 righe, 1,1 % di `src/kernel/`) a **61 moduli e 24 file Lua (2 043 righe, 1,6 %)**,
  con cinque nuovi moduli di base (`world.society`, `world.calendar`, `world.outfits`, `world.forks`, `world.precinct-service`).

### Il censimento a fine step (27/12/2026, kernel 0.14.74)

Lo stesso script, dopo T795. Il kernel è cresciuto anche per ciò che lo step non chiedeva (idrografia, castelli, pose, treni): i numeri assoluti misurano tutto, le quote e le parole il confine.

| | 23/12 (prima) | fine Tappa B (T793) | 27/12 (T795) |
|---|---:|---:|---:|
| file di `src/kernel/` | 216 | 231 | 257 |
| righe | 117 251 | 126 251 | 139 636 |
| pavimento | 33 387 (28,5 %) | 39 105 (31,0 %) | 43 229 (31,0 %) |
| motore | 52 312 (44,6 %) | 53 466 (42,3 %) | 59 037 (42,3 %) |
| Concilio | 19 949 (17,0 %) | 21 119 (16,7 %) | 24 485 (17,5 %) |
| studio | 2 376 (2,0 %) | 2 377 (1,9 %) | 2 377 (1,7 %) |
| dominio | 9 227 (7,9 %) | 10 184 (8,1 %) | 10 508 (7,5 %) |
| espressioni su parole di un mondo | 111 in 26 file | 96 in 22 file | 177 in 33 file (un altro contatore) |
| citazioni di moduli del seme | 25 in 7 file | — | 28 in 10 file |
| moduli del seme | 56 | 61 | 65 |
| Lua del seme | 20 file, 1 320 righe (1,1 %) | 24 file, 2 043 righe (1,6 %) | 24 file, 2 683 righe (1,9 %) |

Le espressioni non si confrontano con le due colonne prima: da T824 si contano dall'albero del codice, che vede quelle che il vecchio contatore perdeva. Con lo stesso contatore erano 224 prima dei cataloghi nei
dati (ADR-0443): 177 è quanto resta, 67 nei modelli locali, e T795 non ne ha aggiunte (il cricchetto di `tests/contratto.test.ts`).

## Che cosa ha deciso l'autore, e che cosa non c'è ancora

Le otto risposte del 23/12/2026 a [`domande/T768.md`](../pipeline/domande/T768.md), per intero in
[ADR-0417](../adr/0417-il-contratto-vivente.md):

| | Punto | Che cosa si fa |
|---|---|---|
| 1 | quanto in Fase I | tutta la catena, nell'ordine dello studio: i primi sette task sono il minimo |
| 2 | la gente del mondo | dati e politica: le tabelle nel seme, le decisioni a eventi; registro, validatori, chiamate e pathfinding restano nel kernel |
| 3 | chiedere al Concilio da Lua | `choose`, `say` e `write` in Fase I, con la manopola a 0 se l'universo non la accende |
| 4 | le librerie `lib.*` | poche funzioni pure nel preludio, e un tipo di modulo `library` nel seme senza accesso al mondo: fatto (T789) |
| 5 | i timbri | le dieci forme nei dati, e `dungeon` e `lair` come programmi del seme; le due procedure restano nel kernel solo per ridisegnare i luoghi già scritti: fatto (T779, T780) |
| 6 | il Contratto | un registro e il suo test; «Manifest» e «API Lua» fuori dal nucleo, il cui tetto scende a 54 KB |
| 7 | l'Ingegnere a turni | tre livelli in lobby, e prima un banco a pagamento da 5 $: fatto (T787), [`lab/banco/ingegnere/README.md`](../../lab/banco/ingegnere/README.md) |
| 8 | le parole di un mondo | un cricchetto: il conto non cresce, file per file, e le espressioni passano ai dati quando il loro file viene toccato |

Il registro del Contratto, il suo test, le mancanze di primitive nel registro del Concilio ([ADR-0419](../adr/0419-le-mancanze-di-primitive-nel-registro-del-concilio.md)) e gli **eventi in ascolto** (`events`, `M.on_event`, [ADR-0421](../adr/0421-gli-eventi-in-ascolto-e-la-tabella-piana.md)), la prima delle primitive nuove e il perno delle altre, con la tabella piana e i tetti in `LUA_LIMITS` (→ [`contratto.md`](contratto.md#gli-eventi)), ci sono. C'è anche il **fuori vista** ([ADR-0422](../adr/0422-i-registri-del-mondo-letti-da-lua.md)): i luoghi, gli individui e le
imprese letti per elenchi di campi, una riga di cronaca, il caso dell'universo, le manopole (→ [`contratto.md`](contratto.md#i-registri-letti-da-lua)), il **seme che non segue più** ([ADR-0423](../adr/0423-il-seme-che-non-segue-piu.md)), e le **tabelle della società nei dati** (`world.society`, [ADR-0425](../adr/0425-la-gente-del-mondo-nei-dati.md), passo 1 del § 6.4).
Ci sono **le domande al Concilio** (`council.ask`, [ADR-0426](../adr/0426-chiedere-al-concilio-da-lua.md), → [`contratto.md`](contratto.md#le-domande-al-concilio)), **l'ora e
l'atmosfera** ([ADR-0427](../adr/0427-l-ora-la-luce-e-l-atmosfera-per-regione-da-lua.md)): il giorno e la luce letti, il tempo che fa e il colore del suolo chiesti per
una regione e per un tempo (→ [`contratto.md`](contratto.md#latmosfera-chiesta-da-un-modulo)).
E ci sono **le cose che restano e le azioni di forma** ([ADR-0428](../adr/0428-le-cose-che-restano-e-le-azioni-di-forma-da-lua.md)): `world.place` nel piano di un luogo, le azioni del menu da Lua, nessun
corpo murato (→ [`contratto.md`](contratto.md#le-cose-che-restano-e-le-loro-forme)), **la politica del giorno nel seme** (`world.calendar`, `life:day`, `ventures:day`, `world.day_choose`, [ADR-0429](../adr/0429-il-calendario-e-le-regole-del-giorno-come-politica.md), passo 3 del § 6.4), **i pannelli ricchi** ([ADR-0430](../adr/0430-i-pannelli-ricchi.md)): un elenco, una riga da scrivere, una griglia di caratteri, aperti da una cosa o da un evento a chi ne è la causa (→ [`contratto.md`](contratto.md#i-pannelli)), **gli abiti e la via del seme dei bivi in Lua** (`world.outfits`, `world.forks`, `people:dress`, `people:fork`, `world.choose`, [ADR-0431](../adr/0431-abiti-e-via-del-seme-dei-bivi-in-lua.md), passo 2 del § 6.4, → [`societa.md`](societa.md)), e **il pilota del servizio degli impianti** (`world.precinct-service`, `world.net_ride` con `{speed, laps, lane}`, `world.net_route` sulle sedi degli impianti, [ADR-0432](../adr/0432-il-servizio-degli-impianti-nel-seme.md), → [`impianti.md`](impianti.md)).
E ci sono **i tasti, la mira e la linea di vista** (`input.pressed`, `input.aim`, `world.los`, `world.cast`, il campo `aim`, [ADR-0433](../adr/0433-i-tasti-la-mira-e-la-linea-di-vista.md), → [`contratto.md`](contratto.md#i-tasti-la-mira-e-la-linea-di-vista)).
E ci sono **i suoni e gli effetti** (`world.sound`, `world.flash`, [ADR-0439](../adr/0439-i-suoni-e-gli-effetti-da-lua.md), → [`contratto.md`](contratto.md#i-suoni-e-gli-effetti)): con loro ogni primitiva della fase I c'è.
E ci sono **i timbri nei dati del seme** (`world.stamps`, 10 forme × 3 generazioni, generazioni di prima dal seme impacchettato K4, regola degli ambienti, schema nel validatore e forme nuove `new_stamps` dal Cartografo, [ADR-0441](../adr/0441-i-timbri-nei-dati-del-seme.md), → [`geografia.md`](geografia.md)).
C'è **il traffico** (ADR-0461): il kernel ha la primitiva che guida un mezzo lungo una strada (K5) con ciò che non può essere di un modulo, non finire addosso a nessuno e il tetto dei mezzi (K2, K3); quanti
passano, quali, a che ora, dove girano, la linea, l'orario e la palina sono Lua e numeri del seme (`sys.traffic`, `lib.line`, `object.road-stop`), e ciò che porta la gente è una voce dei mezzi di quel mondo.

E ci sono **i cataloghi delle ambientazioni** (`world.settings`: i temi della Genesi, letti sempre dal seme impacchettato; i mezzi, i mobili e ciò che ogni stanza prende, che ogni universo ha suoi, scritti dal Concilio, [ADR-0460](../adr/0460-i-mezzi-i-mobili-e-le-stanze-sono-di-ogni-universo.md); gli arredi all'aperto da cui ogni mondo parte, che poi ha i suoi in `world/props.json`, [ADR-0450](../adr/0450-gli-arredi-all-aperto-sono-di-ogni-universo.md), anche quelli della strada coi loro lavori ([ADR-0456](../adr/0456-l-arredo-di-strada-di-ogni-mondo-e-i-cartelli.md): il ritmo dei segnali è Lua del seme, `sys.signals`, su `world.form_show`), e gli ornamenti delle case, che poi sono in `world/ornaments.json` ([ADR-0459](../adr/0459-gli-ornamenti-delle-case-sono-di-ogni-universo.md)); liste di parole per lingua al posto di 34 espressioni, [ADR-0443](../adr/0443-i-cataloghi-nei-dati-del-seme.md), → [`concilio.md`](concilio.md)).
E ci sono **il sotterraneo e la tana come programmi del seme** (`program` in `world.stamps`, disegnati sulla terra del luogo; `setting` negli ambienti, che dice di quali ambientazioni sono; `dungeon` non è più senza epoca, [ADR-0446](../adr/0446-il-sotterraneo-e-la-tana-sono-programmi-del-seme.md), → [`geografia.md`](geografia.md#timbri-a-programma)).
E ci sono **gli impianti e gli ipogei scritti dal Concilio** (`precinctPremises`, `delvePremises` nel seme, quattro compiti del Cartografo, `world.precincts` per Lua, [ADR-0454](../adr/0454-il-concilio-scrive-impianti-e-ipogei.md), → [`impianti.md`](impianti.md#il-concilio-li-scrive)): le ultime due voci dichiarate del Contratto che un mondo generato non sapeva scrivere.
E ci sono **le librerie** (`lib`, il tipo `library`, `uses`, [ADR-0457](../adr/0457-le-librerie-lib.md), → [`contratto.md`](contratto.md#le-librerie)): due moduli condividono codice senza copiarlo, e `lib.text` è la prima del seme.
E ci sono **i richiami a tempo** (`world.after`, l'evento `timer`, [ADR-0465](../adr/0465-un-modulo-si-fa-richiamare-piu-tardi.md), → [`contratto.md`](contratto.md#i-richiami-a-tempo)): una cosa, uno strumento, un abitante si fa richiamare senza un `update`; nel kernel l'attesa che dura, chi paga e i tetti (K5, K2).
E ci sono **i dati di una cosa portata e i contenitori chiusi** (`inventory.set_data`, `item:moved`, `world.lock`, [ADR-0467](../adr/0467-una-cosa-portata-ha-i-suoi-dati.md), → [`contratto.md`](contratto.md#i-dati-di-una-cosa-portata)): l'olio, gli scatti, il lucchetto sono dei moduli; nel kernel il posto dove stanno, ciò che passa di mano e chi può aprire (K5, K1).
Non c'è ancora una forma a programma scritta dal Cartografo (i timbri nuovi sono griglie).
