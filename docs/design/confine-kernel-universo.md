# Prima nel seme e nell'universo, poi nel kernel: il confine, il Contratto vivente, le primitive e il pregresso (T768)

> Studio di architettura sulla richiesta dell'autore del 23/12/2026 ([`docs/userchats/to-do-2026-12-23.md`](../userchats/to-do-2026-12-23.md)).
> Il principio è deciso ed è scritto in [ADR-0415](../adr/0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md); la norma per chi lavora è in
> [`docs/architettura/confine.md`](../architettura/confine.md). Qui ci sono le misure, le specifiche e la catena **proposta**: i task si scrivono
> dopo le risposte dell'autore a [`domande/T768.md`](../pipeline/domande/T768.md). Si affianca ad ADR-0342 (l'IA scrive la libreria, il kernel
> compone il mondo) e alla catena delle scale ([`catena-delle-scale.md`](catena-delle-scale.md)): non li sostituisce.
> **Nessun codice del gioco è cambiato.** Gli script di misura sono in `lab/scripts/` (`confine-*`, `contratto-matrice.ts`) e si rilanciano.
> *Dopo lo studio*: le risposte dell'autore sono in [ADR-0417](../adr/0417-il-contratto-vivente.md); il prototipo `contratto-matrice.ts` è stato
> sostituito dal registro, dal suo test e da `npm run contratto` ([`contratto.md`](../architettura/contratto.md)). La tabella piana è stata
> misurata e la primitiva `E` fatta da T773 ([ADR-0421](../adr/0421-gli-eventi-in-ascolto-e-la-tabella-piana.md)): i numeri sono in coda al
> § 1.5, ciò che è cambiato rispetto alla specifica in coda al § 5.1. La primitiva `R` l'ha fatta T786
> ([ADR-0426](../adr/0426-chiedere-al-concilio-da-lua.md)): gli scostamenti e il costo misurato in coda al § 5.10. La `U` l'ha fatta T782
> ([ADR-0430](../adr/0430-i-pannelli-ricchi.md)), in coda al § 5.4.

## In breve

1. **Il dominio nel kernel è poco in righe e molto in parole.** `src/kernel/` ha 216 file e 117 251 righe: il 28,5 % è pavimento, il 44,6 %
   motori, il 17,0 % Concilio, il 2,0 % lo studio, il **7,9 % dominio** (9 227 righe: la gente del mondo 4,7 %, cataloghi e vocabolari 1,6 %, i
   modelli locali 1,5 %). Ma il kernel riconosce le cose di un mondo **dal nome**: 111 espressioni regolari con 884 parole italiane e inglesi in
   26 file, 51 delle quali dentro i motori. Il Lua del seme è 1 320 righe, l'1,1 % del kernel.
2. **Il Concilio scrive già più Lua del seme, ma poco profondo.** Ognuno dei sei universi della run 4 ha 24-25 `logic.lua` suoi (12 280 righe in
   tutto, contro le 1 320 del seme). Usano 46 delle 65 funzioni dell'API; le più chiamate sono `ecs.get` (386 volte), `ecs.set` (209),
   `world.speak` (163), `items.find` (121); `world.set_tile` 4 volte, `world.path` una. Dodici funzioni non le ha mai chiamate nessuno, né il
   seme né il Concilio.
3. **Il Contratto oggi è scritto a mano in otto posti e si scolla.** Il prototipo (`lab/scripts/contratto-matrice.ts`) legge dal codice le
   quattro facce e trova **14 scollamenti aperti e 8 spiegabili**: fra questi i due esempi dell'autore (`world.free_real` fuori dal prompt
   dell'Ingegnere; `precincts`, e anche `delves`, senza un compito del Concilio che li scriva). La proposta: un registro solo nel kernel, da
   cui si generano il validatore, il riferimento dell'Ingegnere e il documento di livello 3, e un test che fa fallire `npm test`.
4. **Un attraversamento fra Lua e il kernel costa da 4 a 14 microsecondi**: mille volte una chiamata TypeScript. Il battito delle routine di 200
   individui, 46 µs in TypeScript, in Lua sarebbe 82 ms, cinque tick. È la misura che decide il confine: **dati prima di Lua**, Lua per le
   decisioni rare e a eventi, il kernel per ciò che gira per entità a ogni tick.
5. **La Fascia 1 regge, con due correzioni.** I «12 timbri statici» sono 9 griglie fisse, una famiglia (`house`, 4 misure scelte da 2
   estrazioni) e 2 procedure (`dungeon`, `lair`: 16 e 80 estrazioni dal caso): le prime dieci sono dati, rilette identiche bit per bit su 4 000
   semi; le due procedure restano nel kernel. I cataloghi (`themes`, `rides`, `furniture`) diventano dati, ma le loro espressioni regolari
   diventano liste di parole, o sarebbero una superficie nuova.
6. **La Fascia 2 conviene come «dati e politica», non come porting.** Dei 23 file di `npc/`, i validatori, la parte che parla col Concilio, il
   registro e il pathfinding restano nel kernel (regole 2, 8i, il costo misurato). Si spostano le tabelle (circa 450 righe di costanti, parole e
   id del seme cablati) e, a eventi, le decisioni. Lo dico apertamente: portare in Lua il calendario delle vite o i cantieri riga per riga non
   conviene.
7. **Le dieci primitive di T183 sono tutte aggiuntive**: nessuna cambia il contratto, tutte salgono di `Z`. Le specifiche sono al § 5. Le due
   delicate: `R` (chiedere al Concilio) nasce con la manopola a 0, tre soli generi di richiesta, chi paga deciso dal kernel al momento della
   domanda, un solo salto evento → Concilio → evento; `O` dà elenchi di campi, mai i file.
8. **L'Ingegnere a turni costa poco se il modello è piccolo e la cache funziona**: una richiesta di 8 turni va da 0,012 $ (Haiku 5.5) a 0,45 $
   (Opus 5.6); oggi una chiamata sola costa da 0,002 a 0,086 $. In sei universi l'Ingegnere non ha mai fallito in modo visibile, ed è questo il
   problema: ciò che non sa fare non lo dice. Il registro delle mancanze prende una voce `gap`, scritta anzitutto dal validatore.
9. **La catena proposta**: 8,5 % subito, 65 % la Tappa A, 16 % la Tappa B, in tutto circa il 90 % di una settimana di crediti. Il minimo che
   basta alla 1.0.0 è il 26 %: niente di ciò che resta chiede un wipe se arriva dopo.

## 0. Come si è misurato

| Script | Che cosa misura | Su che cosa |
|---|---|---|
| `node lab/scripts/confine-censimento.mjs [--file]` | classe e righe di ogni file di `src/kernel/`, `kernel.ts` per membro, parole e moduli citati | il codice di oggi |
| `npx vite-node lab/scripts/confine-seme.ts -- <universi>` | i file del seme che un universo ha ancora, ha riscritto, ha cancellato; che cosa porta il seme di oggi | sei copie |
| `npx vite-node lab/scripts/contratto-matrice.ts [-- --matrice --universi <d>]` | la matrice del Contratto e gli scollamenti | il codice di oggi, sei copie |
| `npx vite-node lab/scripts/confine-costo-lua.ts` | lo stesso lavoro in Lua nella sandbox e in TypeScript | la sandbox vera |
| `npx vite-node lab/scripts/confine-tabella-piana.ts` (T773) | la vista contro la copia all'andata, il ritorno, una consegna di evento in un kernel intero | la sandbox vera, il mondo del seme |
| `npx vite-node lab/scripts/confine-timbri.ts` | quali timbri sono dati, riletti bit per bit | `stamps.ts`, 4 000 semi |
| `npx vite-node lab/scripts/confine-ingegnere.ts -- <universi>` | i token veri della Fucina e il costo di un ciclo a turni | `world/usage.json`, `prices.ts` |

Le **copie**: i sei universi della run 4 della beta (`astra`, `aurora`, `neapolis`, `orichalcum`, `sidera`, `thalassa`, kernel 0.13.39),
copiati senza `.git` in `lab/out/confine/universi/` (fuori da git) dalle copie di `beta-run-4`; gli originali non sono stati aperti. Il
censimento di `src/kernel/npc/` file per file e i fatti sul codice attorno alle primitive vengono da due letture intere del codice, con la
riga per ogni affermazione; ne ho ricontrollato a campione i punti su cui poggia una decisione.

**Le fotografie del 23/12/2026**, per chi non vuole rilanciare gli script: [ogni file di `src/kernel/` con la sua classe](confine/censimento.md)
e [la matrice intera del Contratto](confine/matrice.md).

**Limiti.** Le classi del censimento le ho date a mano: 29 file sono stati letti per intero (8 da me, i 23 di `npc/` nella lettura dedicata),
186 sono classificati dall'intestazione e dal nome, e `kernel.ts` dai nomi dei suoi 1 591 membri: è una stima, da correggere riga per riga
nella tabella dello script. I tempi sono di una macchina che intanto
faceva girare altri task della pipeline: contano i rapporti. Le copie sono di un kernel di tre settimane fa: le primitive nate dopo (le reti
per Lua) non potevano esserci nel loro codice. Niente è stato provato nel browser, niente con modelli a pagamento.

## 1. Il confine

### 1.1 Il criterio

Una cosa sta nel kernel se e solo se vale **almeno una** di queste cinque ragioni, e chi la mette lì dice quale:

| | Ragione | Che cosa vuol dire | Regole |
|---|---|---|---|
| K1 | **autorità** | decide chi può fare che cosa, chi paga, che cosa esce a un client, che cosa arriva al disco | 6, 8b-8j, 9 |
| K2 | **invariante** | una proprietà che vale in ogni universo, qualunque cosa quell'universo scriva: il validatore e le prove, la quarta parete, il pavimento, ciò che sembra percorribile lo è | 0, 2, 7, 10 |
| K3 | **budget** | lavoro per casella, per voxel o per entità a ogni tick, o che gira in un worker: mesh, automi, pathfinding, rilievo, reti, complessi | — |
| K4 | **derivazione** | ciò da cui si ridisegna il mondo già visto: il caso, gli hash, la posa dei layout, le generazioni di prima di una forma | 6 |
| K5 | **primitiva** | un meccanismo generale, senza nomi di dominio, che almeno due contenuti diversi usano, uno dei quali nel seme; ha la sua riga nel Contratto | 1 |

Tutto il resto è **dominio** e sta nel seme, in un compito del Concilio, o in tutti e due (il seme dà l'esempio, il Concilio lo riscrive per
il suo mondo). Nel seme ha tre forme, in quest'ordine di preferenza:

1. **dati**: un modulo `data` col suo schema nel validatore. Non costa niente a tick: il motore che li legge resta TypeScript.
2. **programma**: MarkovJunior, per ciò che ha una forma (modelli, layout, piani, fogli).
3. **Lua**: per ciò che decide. A eventi o a ritmo lento; mai per casella, e per entità a ogni tick solo sotto la soglia del § 1.5.

K3 ha una soglia misurata, non un'opinione: un attraversamento dell'Host costa 4-14 µs (§ 1.5), quindi un sistema Lua che ne fa più di
**duecento a tick** si mangia oltre il 10 % di un tick da 16,7 ms. Sopra, è del kernel; sotto, del seme.

K5 ha una prova: una primitiva che il seme non usa non è collaudata da nessuno. Delle 65 funzioni di oggi il seme ne usa 35.

### 1.2 I casi dubbi, uno per uno

| Caso | Dove sta | Perché |
|---|---|---|
| I validatori dei contenuti generati che parlano di dominio (`validateJobProgram`, `repairSociety`, `reviewPlot`, `validateVenturePlan`) | kernel | K2: la regola 2 per mestieri, società e trame vive in `npc/`, non in `validator.ts`; in un modulo che il Concilio può riscrivere (`councilMayWrite` comprende `modules/`) l'universo la indebolirebbe |
| Le espressioni regolari sulle parole di un mondo (`BED_WORDS`, le parentele, i mezzi, i binari) | fuori dal kernel | sono dominio: il kernel legge un **campo dichiarato** (`role`, `tags`, `spot`), il Concilio lo scrive, il validatore lo esige. Le parole restano solo dove riparano un universo di prima, e come dati del seme per lingua |
| I sette temi della Genesi (`themes.ts`) | seme, dati | sono testo e natura di un mondo; ma la schermata della Genesi li legge **prima** che un universo esista: li legge dal seme impacchettato (`bundledFiles`) |
| I modelli locali (`ai/mock.ts`, 1 807 righe con struttura e barca) | restano | sono lo strumento dei test e il Concilio di Valmora offline; il loro contenuto è dominio, ma spostarlo non dà niente a nessun universo: fuori da questa catena |
| La corona e lo studio | kernel | lo spazio del kernel: mai generato (regola 8) |
| `core.*` (i moduli che il kernel chiama per nome) | seme, riservati | sono le costanti mai generate; il kernel può citarli; un universo che li rompe è nel suo diritto (regola 3) e il kernel regge la loro assenza |
| Fame, sete, energia (`sys.needs`) | seme, Lua | già lì; del kernel resta ciò che è regola 10 (annegare, il respiro: `swim.ts`, `air.ts`) |
| Inventario, contenitori, ricette, usi degli oggetti | kernel, primitive | K5: meccanismi generali esposti a Lua, i contenuti sono dati |
| Il servizio degli impianti (`serviceTick`, i cavalli) | seme su una primitiva | il kernel dà «un corpo corre lungo un tracciato» (c'è: `world.net_ride`); quando, quanti e di che colore lo dice un modulo |
| Il calendario delle vite, i bivi, le imprese | motore nel kernel, tabelle e decisioni nel seme | K1 (chi paga le chiamate), K2 (i validatori), K3 (§ 1.5); le costanti e le scelte sono dominio (§ 6.4) |
| Facciate e tetti per ambientazione (`complexpasses.ts`) | kernel | K3, e decisione dell'autore (D2 A di T568); i parametri nei dati |
| Il pathfinding (`npc/route.ts`) | kernel | K3: 4 000 nodi a tick |
| I timbri | forme nel seme, posa nel kernel | § 6.2: K4 per le generazioni di prima |
| I prompt degli agenti | universo | già lì (`prompts/agents/`), e il Concilio non li scrive (regola 8f) |
| Gli agenti in TypeScript (`src/kernel/agents/`) | kernel, parte Concilio | sono le capacità del Concilio: la quarta faccia del Contratto |

### 1.3 Il censimento

`node lab/scripts/confine-censimento.mjs`: 216 file, 117 251 righe.

| Classe | Che cosa | Righe | Quota |
|---|---|---:|---:|
| pavimento | tick, ECS, sandbox e Host, validatore e prove, salvataggi, versioni e migrazioni, autorità, crediti e carte, limiti, corpi e regola 10, rune e tappeto, l'impianto dei modelli | 33 387 | 28,5 % |
| motore | ciò che fa il mondo dai dati entro un budget: MarkovJunior, layout, rilievo, acque, automi, reti, complessi, forme, il compositore e la sua libreria | 52 312 | 44,6 % |
| Concilio | gli agenti in TypeScript, i loro direttori, la rigenerazione | 19 949 | 17,0 % |
| studio | la corona e lo studio | 2 376 | 2,0 % |
| **dominio** | ciò che il principio dice del seme | **9 227** | **7,9 %** |

Il dominio, in tre famiglie:

| Famiglia | Righe | Quota | File |
|---|---:|---:|---|
| la gente del mondo | 5 559 | 4,7 % | 16 file di `npc/` (`society` 940, `life` 587, `worksites` 521, `people` 508, `ventures` 506, `index` 414, `forks` 305, `lifetimes` 304, `plots` 300, `places` 240, `talk` 214, `stories` 195, `away` 125, `trades` 119, `outfits` 65, `speech` 22) e 194 righe di colla in `kernel.ts` |
| cataloghi e vocabolari | 1 861 | 1,6 % | `worldlexicon.ts` 559, `vehicleclaim.ts` 461, le forme di `stamps.ts` 262, `themes.ts` 209, `furniture.ts` 136, `rides.ts` 122, il servizio in `precinct.ts` 48 e in `kernel.ts` 64 |
| i modelli locali | 1 807 | 1,5 % | `ai/mock.ts`, `mockStructure.ts`, `mockVessel.ts` |

`kernel.ts` da solo è il 23 % del kernel: 26 901 righe, 1 591 membri. Dai nomi dei membri: 13 376 righe di pavimento, 8 669 di motori (e di
ciò che nessuna regola ha riconosciuto), 4 118 di Concilio, 480 di studio, 258 di dominio.

**Che cosa dice.** «Dominio» qui vuol dire «parla di un dominio», non «si può spostare»: della gente del mondo la lettura file per file
(§ 6.4) dice che escono circa 450 righe di tabelle e le decisioni, mentre validatori, formati e ciò che parla col Concilio restano nel kernel
per K1, K2 e K3. Il baricentro non è il dominio in senso stretto: è il 45 % di motori, che il criterio lascia dov'è (K3), e il 17 % di
Concilio. Spostare la Fascia 1 e la parte spostabile della Fascia 2 toglie dal kernel qualche migliaio di righe, non decine. Il guadagno vero
del principio è un altro: da qui in poi ogni funzionalità nuova **nasce** come dati, programma o Lua, e il kernel cresce solo di primitive.

### 1.4 Le parole di un mondo nel kernel

Il conto in righe non vede la dipendenza più larga. Lo script conta le espressioni regolari con tre o più parole di almeno quattro lettere:

| File | Espressioni | Parole | Classe | Che cosa riconosce |
|---|---:|---:|---|---|
| `rides.ts` | 21 | 98 | dominio | i mezzi di ogni ambientazione |
| `furniture.ts` | 13 | 71 | dominio | i mobili per funzione |
| `npc/society.ts` | 12 | 57 | dominio | attività, parentele, generi |
| `cellar.ts` | 11 | 66 | motore | botti, casse, scaffali |
| `align.ts` | 6 | 45 | motore | binari, staccionate, siepi |
| `stations.ts` | 6 | 127 | motore | stazioni, fermate, pensiline |
| `cover.ts` | 5 | 59 | motore | grano, erba, sassi |
| `stamps.ts` | 5 | 28 | misto | ponti, moli, recinti |
| `complex.ts` | 4 | 78 | motore | case, borghi, quartieri |
| altri 17 file | 28 | 255 | — | — |
| **in tutto** | **111** | **884** | | 51 espressioni stanno in file di classe motore |

Sono in italiano e in inglese: un mondo in un'altra lingua (lo step 36) le manca tutte. E `life.ts` va oltre: ricava il genere di un nato dal
testo `'è nata'` di un evento salvato (`npc/life.ts:433`). ADR-0345 ha già la strada buona, il `role` su un asse chiuso e il `weight`: la
norma la generalizza (§ 8, ADR-0415 punto 4).

Per confronto, i moduli del seme che il codice del kernel nomina in una stringa sono pochi: 25 citazioni in 7 file, 18 delle quali nella
tabella della lingua interna (che è una migrazione). Le altre: `object.timetable` e `object.shelter` (`stations.ts`), `vehicle.capsule`
(`kernel.ts`), `world.nets` (`netgenesis.ts`), `sys.work` (`npc/jobs.ts`), `npc.villager` (`validator.ts`), `object.wreck` (`wreck.ts`).
In più gli id cablati dentro `npc/`: `item.ciocco`, `item.chiodi`, i ruoli `smith` e `farmer` (`npc/ventures.ts:353-373`), il codice `'p'`
dei sentieri (`npc/places.ts:109`).

### 1.5 Quanto costa Lua

`npx vite-node lab/scripts/confine-costo-lua.ts`: la sandbox vera (`Sandbox`, il preludio, `Crossing`), un Host su un piccolo ECS come quello
del kernel (un componente arriva a Lua come vista dell'oggetto vivo: ogni campo letto riattraversa).

| Che cosa | Lua nella sandbox | TypeScript | Lua / TS |
|---|---:|---:|---:|
| una chiamata che torna un numero (`world.player()`) | 4,0 µs | < 0,01 µs | > 1000× |
| `ecs.get` da solo | 12,7 µs | 0,02 µs | 620× |
| un campo di un componente già avuto (`p.x`) | 14,4 µs | < 0,01 µs | > 1000× |
| `ecs.set` con una tabella nuova | 32-38 µs | 0,02 µs | > 1000× |
| `world.tile` | 7,2-7,6 µs | < 0,01 µs | > 1000× |
| calcolo puro, per iterazione | 0,16 µs | 0,003 µs | 50-60× |
| il battito delle routine, 50 individui | 18-20 ms | 0,014 ms | > 1000× |
| il battito delle routine, 200 individui | 82-86 ms | 0,046 ms | > 1000× |
| le coppie del calendario, 200 adulti (19 900 coppie) | 39 ms | 0,5-0,9 ms | 46-81× |

Tre fatti:

- **Il costo è l'attraversamento, non il linguaggio.** Il calcolo puro è 50-60 volte più lento di V8, e va bene. Una chiamata all'Host è
  mille volte una chiamata TypeScript, e leggere un campo di un componente costa quanto una chiamata. La misura torna con quella di T245:
  `sys.wander` «~5 ms con 100 entità» (`comportamento-npc.md`), cioè 50 µs a entità a tick.
- **Il battito delle routine in Lua non entra in un tick.** Per 200 individui sono 82 ms, cinque tick, anche una volta al secondo.
- **Il budget di una chiamata è un tetto vero.** Le coppie del calendario delle vite stanno nei 2 milioni di istruzioni fino a 200 adulti; a
  250 la chiamata è un guasto. Il registro tiene gli ultimi 200 individui (`society.ts:895`): il calendario in Lua nascerebbe già al tetto.

Ne vengono tre regole per ogni primitiva nuova (§ 4): una chiamata fa molto lavoro; un modulo è chiamato quando succede qualcosa, non
interroga a ogni tick; ciò che il kernel dà a Lua per essere letto più volte arriva come **tabella piana**, una copia, non come vista.

**La tabella piana, misurata (T773, 24/12/2026).** `node node_modules/vite-node/dist/cli.mjs lab/scripts/confine-tabella-piana.ts`, sulla
stessa macchina, con le due misure di riferimento della tabella qui sopra rifatte nella stessa corsa (3,7 µs una chiamata che torna un
numero, 14,3 µs un campo di una vista: le condizioni sono quelle). La copia è `flat` di `src/kernel/sandbox.ts`.

| Che cosa | Vista | Tabella piana | Vista / piana |
|---|---:|---:|---:|
| una funzione dell'`Host` che torna i 7 campi di un evento, non letti | 9,7 µs | 11,5 µs | 0,8× |
| la stessa, e i 7 campi letti una volta | 116 µs | 13,0 µs | 8,9× |
| una funzione dell'`Host` che torna una via di 16 punti, letta tutta | 806 µs | 37,9 µs | 21× |
| `Sandbox.run` con i 7 campi di un evento, non letti | 33,4 µs | 31,0 µs | 1,1× |
| la stessa, e i 7 campi letti una volta | 132 µs | 35,2 µs | 3,8× |
| la stessa, e i 7 campi letti tre volte | 365 µs | 35,8 µs | 10× |
| `Sandbox.run` con una via di 16 punti, letta tutta | 839 µs | 78,6 µs | 11× |
| `Sandbox.run` con 1 239 byte su 4 livelli, letti tutti | 2 794 µs | 111 µs | 25× |

Quattro fatti, due dei quali lo studio non li aveva:

- **La copia conviene dal primo campo letto.** Non letta costa 2 µs più della vista; da lì in poi ogni campo di una vista costa 14 µs e
  quello di una copia niente. Sette campi 9×, sedici punti 21×, 1,2 KB 25×.
- **Come si fa la copia conta sette volte.** Chiamando le funzioni C della VM per nome, come wasmoon fa per le sue tabelle (`ccall`), i
  sette campi costano 17 µs; dalle esportazioni del modulo wasm 2,4 µs. Dentro la sandbox vera sono circa 7 µs, perché ogni allocazione
  passa dal contatore della memoria (`Meter`), che è una funzione JavaScript.
- **Una chiamata dal kernel a Lua costa 29 µs qualunque cosa faccia.** È il costo fisso di ogni hook e di ogni `update`: wasmoon apre un
  thread a ogni chiamata e spinge gli argomenti uno a uno. E `runModule` ne faceva **due** per hook, una per seminare `math.random`
  (ADR-0055) e una per l'hook: T773 porta il seme nello stesso attraversamento (`K.run_seeded`), 30 µs in meno a ogni hook. Il resto di quei
  29 µs resta, ed è il prossimo posto dove guardare.
- **Il ritorno è la parte cara.** `bus.emit(nome)` costa 7 µs, con una tabella di 7 campi 81 µs: una tabella di Lua letta dal kernel
  (`Crossing.readTable`) passa ancora per `ccall`, 11 µs a campo. Vale per `ecs.set`, `ecs.spawn`, `world.store_set`. Non è toccato: è il
  confine da cui entra ciò che scrive un universo (ADR-0101), e va rifatto con le sue prove.

Le stime del § 5 si correggono così: una consegna di `on_event` è 52 µs in un kernel intero (lo studio diceva 20-40), di cui 29 il costo
fisso; una lettura di registro di `O` con una tabella piana di una decina di campi sta sui 15 µs dentro una chiamata, non 20-60.

### 1.6 Il seme negli universi già nati (attrito a)

`upgradeFromSeed` è una fusione a tre vie in cui l'universo vince sempre: un file del seme segue il kernel finché l'universo non lo tocca; un
file nuovo arriva; un file riscritto o cancellato resta com'è. Misurato sulle sei copie (`confine-seme.ts`):

| Universo | File del seme alla nascita | Ancora uguali | Riscritti | Cancellati | Il seme di oggi porta: nuovi | seguono | non seguono più |
|---|---:|---:|---:|---:|---:|---:|---:|
| astra, sidera | 494 | 464 | 9 | 21 | 96 | 65 | 2 |
| aurora | 494 | 464 | 9 | 21 | 96 | 64 | 3 |
| neapolis, orichalcum | 494 | 463 | 10 | 21 | 96 | 64 | 3 |
| thalassa | 494 | 463 | 9 | 22 | 96 | 65 | 2 |

- **Nessun `logic.lua` del seme è stato riscritto** in nessun universo. I riscritti sono manifest (3-4: i terreni, gli ambienti, il set dei
  complessi), tre file di `world/`, `models/index.json`, `universe.json`, il tema. Il rischio «la logica spostata nel seme smette di ricevere
  le correzioni» oggi è teorico: nessuno riscrive il Lua del seme, né il Concilio (che ripara solo ciò che ha un `origin` e non è `esempio`,
  `kernel.ts:25500`) né i giocatori. Diventa vero il giorno in cui il master lo fa dalla corona, o un Ingegnere a turni lo propone.
- **Ogni universo cancella 15-16 moduli del seme** alla sua Genesi: tutti quelli con `origin: 'esempio'` (`kernel.ts:25732`): `npc.villager`,
  `obj.bed`, `items.base`, `object.ladder`… Un file cancellato non torna mai (`upgradeFromSeed`: «deleted on purpose»). **Una logica di base
  messa in un modulo d'esempio sparisce dal primo universo che nasce.**
- **Ciò che non segue più** sono 2-3 file per universo: `models/index.json`, `universe.json` e il manifest del set dei complessi. Per i primi
  due il kernel ha già una fusione sua (`mergeEntries`, `upgradeModels`), per il terzo `mergePlans`. Ogni file che la migrazione porterà nel
  seme e che un universo può riscrivere ne vorrà una.
- **Il seme cambia in fretta**: negli ultimi 60 giorni 26 commit sui `logic.lua` di `universe/modules/`, 91 sui moduli, 111 sui prompt; nello
  stesso tempo `src/kernel/npc/` ne ha avuti 31. Una logica che passa dal kernel al seme continua a cambiare a quel ritmo, e ogni cambio
  arriva agli universi solo per questa strada.

Le regole che ne vengono, tutte piccole (il task K2 del § 9):

1. **Un modulo di base non è un esempio.** Ciò che porta logica o dati di cui il kernel ha bisogno non ha `origin`, e un test lo tiene.
2. **Il kernel dice che cosa non segue più.** `seed.json` ha già gli hash: una funzione pura (`seedDrift`) dà l'elenco dei file del seme
   riscritti che il seme ha cambiato, il rapporto lo mostra, e il master ha nello studio «riprendi dal seme» per un file. Oggi nessuno lo sa.
3. **Un modulo di base che manca o è guasto è un guasto con un nome** (`seed:<modulo>`), non un mondo che si comporta in modo strano: senza
   `sys.work` nessuno lavora, e si vede perché.
4. **Niente di K1 o K2 va nel seme**: una correzione di sicurezza non raggiungerebbe l'universo che ha riscritto quel file.
5. **I dati che entrano nella derivazione di un luogo seguono la regola degli ambienti** (ADR-0211): ciò che l'universo ha resta com'è, dal
   seme arrivano solo le voci nuove.

## 2. Il Contratto vivente

### 2.1 Le quattro facce, e dove sono scritte oggi

| Faccia | Che cos'è | Dove è scritta oggi, a mano |
|---|---|---|
| 1 | API Lua, hook, componenti, effetti | `prelude.lua` (le tabelle), `sandbox.ts` (`Host`, `emptyHost`), `kernel.ts` (`makeHost`), `validator.ts` (`LUA_API`), `engineer.md`, `AGENTS.md` § API Lua, `tests/helpers.ts` (`fakeHost`), `types.ts` (`Effect`), `core.effects/logic.lua` |
| 2 | i campi dei manifest e dei dati | `types.ts` (`Manifest`), `validator.ts` e le prove sparse (`bricks.ts`, `precinct.ts`, `delve.ts`, `npc/jobs.ts`…), `AGENTS.md` § Manifest, i prompt |
| 3 | i linguaggi MarkovJunior | `src/mj/model.ts` (i tag), `src/kernel/mj.ts`, i prompt dello Scultore e le sue sezioni, `musician.md`, `cartographer.md` |
| 4 | le capacità del Concilio | `coefficients.ts` (`CENSUS`), `src/kernel/agents/*`, `ai/mock.ts`, `universe/prompts/agents/*`, `paths.ts` (`councilMayWrite`) |

La convenzione del nucleo dice già «Nuova API per Lua: `Host` + `prelude.lua` + `LUA_API` + prompt dell'Ingegnere + questo file»: cinque posti
da ricordare, più tre che non nomina. Nessun test li tiene insieme.

### 2.2 Che cosa trova il prototipo

`npx vite-node lab/scripts/contratto-matrice.ts -- --universi lab/out/confine/universi --matrice`. L'API non la legge dal testo: la chiede a
una VM vera col preludio vero (`pairs` sulle tabelle), quindi è ciò che un modulo vede davvero.

| Faccia | Che cosa c'è | Scollamenti aperti | Dichiarati |
|---|---|---:|---:|
| API Lua | 65 funzioni in 7 tabelle; 64 nel prompt dell'Ingegnere; 35 usate dal seme; 46 dal codice del Concilio in sei universi | 1 | 0 |
| Host | 72 funzioni dichiarate, 72 date dal kernel, 72 nell'Host vuoto | 0 | 0 |
| Hook | 16 chiamati dal kernel, 9 nel prompt dell'Ingegnere (7 sono riservati al generatore e ai moduli `core.*`) | 4 | 0 |
| Effetti | 21 tipi: 15 li applica `core.effects` in Lua, 6 solo il kernel | 0 | 0 |
| Manifest | 60 campi; 54 nominati da un agente o da un prompt | 8 | 2 |
| MarkovJunior | 29 tag letti dal parser, 24 insegnati da un prompt | 0 | 5 |
| Concilio | 82 compiti nel censimento, 5 decisioni chiuse; 46 chiesti in una chiamata che si legge, 36 passati per una variabile | 1 | 1 |
| | | **14** | **8** |

**I 14 aperti.**

- `world.free_real` esiste, il validatore la ammette, il seme la usa tre volte: **non è nel prompt dell'Ingegnere**, e infatti il Concilio non
  l'ha mai chiamata in 148 moduli (l'esempio dell'autore).
- I campi `precincts` e `delves` li usa il seme e **nessun agente né prompt li nomina**: il Concilio non scrive né un impianto né un ipogeo
  (l'esempio dell'autore; lo dicono anche `impianti.md` e `ipogei.md` alla voce «Che cosa non fa»). Lo stesso per `persist`: il Concilio non
  può dire che un dato di una cosa dura.
- Il compito `review.fourthwall` è del Narratore nel censimento e **lo chiede l'Arbitro** (`kernel.ts:25578`): la manopola e i consumi lo
  contano sull'agente sbagliato.
- Quattro hook (`generate_relief`, `sample_relief`, `sample_climate`, `handles`) e cinque campi (`version`, `description`, `prompts`,
  `netPremises`, `cases`) **mancano nel nucleo**, che pure dice di elencarli tutti.

**Gli 8 dichiarati**, cioè scollamenti che qualcuno ha deciso e che il test accetta col motivo scritto: i cinque tag dei tileset (`<tile>`,
`<tiles>`, `<tileset>`, `<neighbor>`, `<neighbors>`: il Concilio usa i tileset di `models/`, non ne scrive: da confermare), le premesse
(`underPremises`, `netPremises`: sono dell'autore), `review.fourthwall` senza risposta dei modelli locali (offline il kernel ritira da sé).

**Che cosa il prototipo non vede**, e le letture del codice hanno trovato:

- in multigiocatore `on_action` con bersaglio `nil` non si raggiunge: il client si ferma prima («Non c'è niente davanti a te»,
  `src/session/thin.ts:1020`);
- `world.say` e `world.open` arrivano a un client solo se chiamati dentro l'azione di quel viandante: da `update()` non li riceve nessuno
  (`src/session/server.ts:1142`, `:1145`);
- `uiAction` non controlla che l'azione sia l'id di un bottone del pannello (`kernel.ts:23736`); il tetto di 16 elementi vale solo per i
  pannelli della Fucina (`cleanPanel`), non per quelli scritti a mano;
- `world.net_ask` tiene le richieste e oggi **nessuno le serve** (`kernel.ts:19659`);
- `world.spawn` crea entità senza luogo né origine: restano nell'ECS quando il luogo si scarica e spariscono alla riapertura;
- un test dei limiti di T183 controlla la chiave italiana `forme` di `state.json`, che oggi si chiama `forms`: passa per la ragione sbagliata
  (`tests/espressivita/durata.test.ts:134`).

**L'uso vero, che è il collaudo.** Trenta funzioni su 65 il seme non le usa: tutte quelle dei veicoli, di «portato da», delle reti, degli
automi, della copertura, `world.wanderers`, `inventory.count`, `ui.slot`. Dodici non le ha mai chiamate nessuno: le sette delle reti,
`world.field`, `world.field_add`, `world.cover_at`, `world.uncover`, `ecs.first`. Il codice del Concilio è fatto di oggetti che parlano e
di inventari: su 148 moduli, 100 definiscono funzioni d'aiuto loro (511 funzioni, 348 nomi diversi), e le più ripetute dicono che cosa manca:
`now` (32 file), `day_len` e `day_length` (10) ricostruiscono l'ora del giorno da `time` e da `world.nature().day` (34 moduli in tutto),
perché **una primitiva per il giorno non c'è**; poi `state` (30), `find_item` (15), `pick` (9), `clamp` (7).

### 2.3 La forma proposta

**Un registro per faccia, nel kernel, scritto a mano una volta sola; tutto il resto generato o controllato.**

```
src/kernel/contract.ts            il registro (pavimento): ciò che si scrive a mano
  LUA_PRIMITIVES                  ogni funzione: nome, da quale contratto, argomenti, che cosa torna, per chi è
                                  (Ingegnere, moduli core, generatore), una riga in inglese, i suoi tetti
  LUA_HOOKS, LUA_EVENTS           ogni hook e ogni evento: chi lo può avere, quando è chiamato, con che cosa
  MANIFEST_FIELDS                 ogni campo di Manifest: chi lo controlla, chi lo scrive (compiti, «autore», «kernel»)
  MJ_TAGS                         ogni tag: quale motore lo legge, quale sezione di prompt lo insegna
  CENSUS (c'è già, cresce)        ogni compito: agente, manopola, forma, modello, che cosa scrive
```

| | Si scrive a mano | Si genera | Si controlla |
|---|---|---|---|
| API Lua | la riga del registro, la funzione nel preludio e nell'Host | `LUA_API` del validatore; il **riferimento dell'API che il kernel aggiunge al ruolo dell'Ingegnere a ogni chiamata**; la tabella del documento | la sandbox dà esattamente le funzioni del registro; l'Host, l'Host vuoto e `fakeHost` le hanno tutte |
| Hook, eventi | la riga | l'elenco nel riferimento dell'Ingegnere | ogni `runModule(…, 'x')` del kernel è nel registro, e viceversa |
| Effetti | il tipo `Effect` (c'è) | l'elenco per il Narratore (c'è: `internalValues('effetti')`) | ogni tipo ha chi lo valida e chi lo applica |
| Manifest | la riga, il controllo nel validatore | la tabella del documento | `satisfies Record<keyof Manifest, …>`: un campo senza riga **non compila**; un campo che nessuno scrive ha il suo motivo |
| MarkovJunior | la riga, la sezione del prompt | — | ogni tag del parser è insegnato o dichiarato riservato |
| Concilio | la riga del censimento con `forma` e `writes` | la tabella | ogni compito chiesto dal codice è nel censimento con l'agente giusto; ha la risposta locale o il motivo; **un commit del compito tocca solo i suoi `writes`** |

Tre scelte che contano:

- **Il riferimento dell'API lo aggiunge il kernel alla chiamata, non sta nel file del prompt.** `prompts/agents/engineer.md` è un file
  dell'universo: segue il seme finché nessuno lo riscrive, e dei suoi 19 247 byte, 14 499 sono l'elenco dell'API. Generato dal registro e
  messo in coda al ruolo (una parte stabile, quindi servita dalla cache), è giusto anche nell'universo che ha riscritto il suo prompt e
  nell'universo di un anno fa. Nel file resta la prosa: come si scrive un modulo, gli esempi.
- **`writes` per compito rende la regola 8f più stretta di oggi.** Oggi un commit del Concilio può toccare tutto ciò che `councilMayWrite`
  ammette; con `writes` nel censimento, `commitContent(…, task, …)` rifiuta ciò che è fuori dai percorsi del suo compito (`job.program` solo
  `modules/job.*`). È il dato «file scritti» che l'autore chiede nella quarta faccia, ed è verificato a ogni commit, non solo documentato.
- **Le sezioni «Manifest» e «API Lua» escono dal nucleo.** Sono 8,5 KB di `AGENTS.md`, scritte a mano, e oggi mancano di 5 campi e 4 hook. Al
  loro posto tre righe e il rimando al documento generato: il nucleo torna sotto i 53 KB (la domanda 6).

**Il documento** è `docs/architettura/contratto.md`, livello 3: la prosa a mano, le tabelle fra due segni generate da `npm run contratto`.
Un test controlla che il file sia quello che il comando scriverebbe. La matrice del prototipo è la sua prima stesura; la stessa struttura in
JSON (`--json`) la può leggere la pagina web della pipeline.

### 2.4 Il test che fa fallire `npm test`

`tests/contratto.test.ts`, una asserzione per regola del prototipo:

1. la sandbox dà le funzioni di `LUA_PRIMITIVES` e nessun'altra; il validatore ammette le stesse;
2. ogni primitiva per l'Ingegnere è nel riferimento generato, e il riferimento non nomina niente che non esiste;
3. ogni hook che il kernel chiama è in `LUA_HOOKS`; ogni hook del registro è chiamato;
4. ogni tipo di effetto è validato e applicato da qualcuno;
5. ogni campo di `Manifest` ha la sua riga (lo tiene già il typecheck), e chi lo scrive è un compito del censimento, l'autore o il kernel;
6. ogni tag MarkovJunior è insegnato da una sezione di prompt o è riservato;
7. ogni compito chiesto dal codice è nel censimento con il suo agente; ha la risposta dei modelli locali o il motivo;
8. `docs/architettura/contratto.md` è aggiornato;
9. **il collaudo**: ogni primitiva per l'Ingegnere è usata da almeno un modulo del seme o da un modulo di prova di `tests/contratto/`;
10. **le parole**: le espressioni regolari su parole di un mondo in `src/kernel/` non crescono (oggi 111): un cricchetto, come il tetto del
    nucleo.

Le eccezioni stanno in un elenco nel test, ognuna col suo motivo (gli 8 «dichiarati» di oggi): si può togliere una riga, aggiungerne una
vuol dire scrivere perché. Chi espone una primitiva senza registro, prompt e documento ha la suite rossa.

### 2.5 Dove si incastra

- **Livelli della documentazione** (ADR-0266): la norma in una riga della panoramica e una del nucleo; il criterio e la regola di processo in
  `docs/architettura/confine.md`; il Contratto generato in `docs/architettura/contratto.md` (col task K1).
- **Pipeline**: `pianifica.md` e `orchestra.md` chiedono per ogni task di gioco la riga `- Confine:`; `.pipeline-task.md` e la riga `CONFINE:`
  dell'esito sono di `T769`.
- **Versione del kernel**: il Contratto è ciò che la `Y` di `X.Y.Z` conta. Ogni riga del registro dice da quale contratto esiste; togliere o
  cambiare di senso una riga è un contratto nuovo, aggiungerne una è `Z`.

## 3. T183 aggiornato: lo stato vero

| | Primitiva | Stato | Prova nel codice |
|---|---|---|---|
| D | magazzino durevole | **fatta** | `store.ts`, `world.store_get/set` (ADR-0138): 64 KB e 256 chiavi per modulo, 1 MB per universo |
| W | campi dei pannelli al client | **fatta** | `Kernel.panelFields` → `MyState.fields` (`server.ts:1244`), `takePanelFields` sul client; solo i campi nominati da un `ui` |
| K | comandi di ogni viandante | **fatta** | `world.wanderers()`, `input.held(azione, id)`, `setHeldOf` (ADR-0139) |
| N | percorsi e vista | **fatta** (T783, ADR-0433) | `world.path` (A* a passi, 4 000 nodi a tick, ADR-0140), `find_tile`; `world.los` e `world.cast` |
| Q | quota, sedile, stazza | a metà | il ponte del veicolo (ADR-0227), «portato da» con `lz` 0-4 (ADR-0298), la sella, le rotaie; `settleHeights` cancella ancora `pos.z` fuori dai modelli (`kernel.ts:26798`); il raggio resta 0,1-0,6 (`validator.ts:500`) |
| O | fuori vista | a metà | `on_return(luogo, trascorso)` (ADR-0149), la contabilità serale in TypeScript (`npc/away.ts`); nessun giorno né fase in Lua, nessun registro, nessun luogo non caricato |
| E | eventi in ascolto | aperta (**fatta da T773**, ADR-0421: § 5.1 in fondo) | `bus.emit` → `lua:<nome>` sul bus del kernel (`kernel.ts:1451`); l'unico che ascolta è il kernel, per `lua:death` (`:1273`) |
| L | cose posate che durano | aperta (**fatta da T775**, ADR-0428: § 5.2 in fondo) | `world.spawn` senza `chunk` né `origin` (`kernel.ts:1457`); durano solo `uncover` (nel piano, 24 a luogo), ciò che il viandante posa (`placed`, `moved`) |
| U | pannelli ricchi | aperta (**fatta da T782**, ADR-0430: § 5.4 in fondo) | 4 tipi di elemento, nella scheda dell'inventario, valori solo dai componenti del viandante; `ui.open` rifiutata |
| F | azioni di forma | aperta (**fatta da T775**, ADR-0428: § 5.3 in fondo) | `doModelAction` (`kernel.ts:2298`) solo dal menu; un `form.done` scritto da Lua arriva ai client e non si salva |
| X | effetti e suoni | **fatta** (T784, ADR-0439) | `world.sound`, `world.flash`, il campo `cues` degli aggiornamenti |
| Y | Fucina più larga | aperta | `forgeMechanic`: un sistema col suo pannello, due tentativi, casi al banco su un luogo mai pianificato |
| I | input e mira | **fatta** (T783, ADR-0433) | `INPUT_ACTIONS` (sei azioni), `input.pressed`, `input.aim`, il campo `aim` |
| A | ambiente | aperta | `Kernel.daylight` c'è e non è esposta; nessuna tinta né meteo da dati; `plan.edits` cresce senza tetto |
| R | chiedere al Concilio | aperta | i precedenti: `world.net_ask` (tenuta, mai servita), l'effetto `venture` (chiede al Narratore, paga chi agisce) |
| C | camera | aperta | la camera è tutta del client; il kernel non le chiede niente |

T183 concludeva che «la premessa "non si può introdurre a posteriori" è quasi sempre falsa». Vale ancora: **ognuna delle primitive qui sotto è
aggiuntiva**. Nessuna tocca un formato che un universo ha già su disco, nessuna cambia il senso di una funzione: salgono tutte di `Z`.

## 4. I principi delle primitive nuove

1. **Chiedi, non scrivere.** Lua chiede, il kernel controlla e fa (come `vehicle_set`, `carry`, `net_ask`). Ciò che il kernel possiede Lua lo
   legge come copia.
2. **Una chiamata, molto lavoro.** Niente che obblighi Lua a un ciclo sulle caselle o sulle entità: a 4-14 µs per attraversamento, mille
   chiamate sono un tick.
3. **Eventi, non sondaggi.** Un modulo è chiamato quando succede qualcosa. Ciò che arriva con un evento è una tabella piana, già copiata.
4. **I tetti in una tabella sola** (`LUA_LIMITS`, nel registro): per chiamata, per modulo a tick e all'ora, per universo. Ognuno ha il suo test
   in `tests/sicurezza/`.
5. **Sul server decide il kernel, al client arrivano elenchi** (8f): ogni cosa nuova che esce è un campo o un messaggio con un nome.
6. **Chi paga lo dice il kernel** (8i): ciò che può costare prende `chi` al momento della domanda, dal viandante che sta agendo o `comune`,
   e lo porta con sé oltre ogni `await`. Lua non può nominare un pagante.
7. **Crescono e basta**: nessuna primitiva si toglie né cambia di senso. Un modulo che non le conosce non le chiama.

## 5. Le specifiche

Per ognuna: la firma, che cosa si salva, in molti, i tetti, la sicurezza, il costo nel tick, la versione.

### 5.1 `E`: eventi in ascolto

- **Firma.** Nel manifest `"events": ["death", "item:taken", "lua:alarm"]` (al più 16); nel modulo `M.on_event(name, data)`. La sottoscrizione
  sta nel manifest e non in una chiamata (`bus.on`): la logica resta senza stato, il kernel sa chi chiamare senza eseguire niente, il
  validatore la controlla e il Contratto la mostra.
- **Gli eventi del kernel**, un elenco chiuso nel registro: `death`, `entity:broken`, `item:taken`, `item:dropped`, `item:used`, `item:given`,
  `container:opened`, `action:done`, `spell:cast`, `place:loaded`, `place:left`, `day:phase`, `wanderer:joined`, `wanderer:left`,
  `vehicle:boarded`, `vehicle:left`, `net:arrived`, `council:answer`. `data` ha sempre ciò che l'evento sa fra `who` (l'entità), `chi` (il
  viandante), `target`, `x`, `y`, `place`, `time`.
- **Gli eventi dei moduli**: `bus.emit("alarm", data)` arriva a chi ascolta `lua:alarm` **al tick dopo**, in ordine di emissione. Mai nella
  stessa chiamata: niente rientro, `MAX_NESTING` non c'entra.
- **Si salva**: niente. Chi deve ricordare usa il magazzino.
- **In molti**: gli eventi sono del server; uno specchio non ne riceve. Un evento causato da un viandante gira `as` quel viandante, e
  `world.say` dentro `on_event` gli arriva come avviso (`tell`, il precedente dei veicoli): oggi fuori da un'azione non arriva a nessuno.
- **Tetti**: 256 eventi a tick in tutto l'universo, 32 emissioni a tick per modulo, 2 KB e 4 livelli per `data`; oltre, l'evento cade e c'è un
  guasto `events:flood`, una volta. Un ciclo A → B → A è al più 32 eventi a tick, non un blocco.
- **Sicurezza**: regola 7 (`data` controllata come ogni tabella che attraversa), 8e (i tetti), 8f (un evento non porta niente a un client).
  Un modulo sa ciò che fanno i viandanti vicini: è quanto dà già `world.wanderers()`.
- **Costo**: niente finché non succede niente; una consegna è un attraversamento, 20-40 µs.
- **Versione**: `Z`. Un campo nuovo del manifest, una riga del registro per evento.
- **Insieme**: la tabella piana all'andata (un modo di `Sandbox.run` che dà a Lua una copia e non una vista), che serve a tutte le altre.

**Com'è stata fatta (T773, [ADR-0421](../adr/0421-gli-eventi-in-ascolto-e-la-tabella-piana.md)), e dove si è scostata da qui sopra.**

- **I tetti tarati**: le iscrizioni sono 24 e non 16 (il kernel dice già 18 eventi, e chi tiene la cronaca di un mondo li ascolta tutti);
  alle 256 in attesa si aggiungono due tetti che la misura ha chiesto: **64 consegne a tick** (a 52 µs l'una, 256 sarebbero l'80 % di un
  tick) e **192 posti per i moduli** su 256, perché un'inondazione non tolga il posto a ciò che dice il kernel. La quota di 32 a tick vale
  per ciò che un modulo dice **e per ciò che causa**: cento `world.break_entity` in una chiamata sono trentadue `entity:broken`.
- **I guasti sono due, non uno**: `module:<id>:emit` per il modulo che parla troppo o con dati non validi (così nei moduli generati lo
  ripara l'Ingegnere, come ogni guasto di un modulo), `events:flood` per la fila piena. `bus.emit` risponde `true` o `false`.
- **Il budget del tick**: una consegna parte solo se resta il budget di una chiamata intera, altrimenti aspetta. Senza, un ascoltatore
  veniva troncato a metà da ciò che avevano speso gli altri, e perdeva l'evento: lo ha trovato il test.
- **Chi ha causato un evento** lo ricava il kernel dal `user` degli hook (`causerOf`), non da «c'è un `as` aperto»: da soli non c'è mai
  un `as`, e un sistema che rompe qualcosa da sé avrebbe dato la colpa al viandante.
- **`day:phase`** è nato qui, col suo «un modulo a tick» (`spread`), e si dice anche all'apertura del mondo; `council:answer` nasce con `R`.
- **`wanderer:joined`** non ha `x`, `y`: si sente come quel viandante, e `world.player_pos()` lo dice al tick dopo, quando è al suo posto.
- **L'Ingegnere** dice gli eventi accanto al codice (`events` in `forge.code` e `mechanic.design`), e la Fucina tiene il manifest al
  codice nei due versi.
- **Non fatto**: un modulo del seme che la usi (il pilota degli impianti, § 6.3, è il primo); `world.open` dentro un evento in molti.

### 5.2 `L`: cose posate che durano

- **Firma.** `world.place(module, x, y, { yaw =, state = })` → l'id, o `nil, perché`. `world.unplace(id)` per ciò che il modulo ha posato.
  `world.origin(id)` → la chiave stabile di una cosa del piano.
- **Che cosa fa il kernel**: controlla che il modulo sia una cosa dell'universo, che lì un corpo ci stia (regola 10), che il luogo sia
  caricato e pianificato; scrive `plan.placed` (un campo nuovo del piano: modulo, punto, verso, il modulo che l'ha posata, il viandante che
  agiva) e dà alla cosa `chunk` e `origin`. Da lì vale tutto ciò che il kernel già fa per origine: si scarica e torna col suo luogo, il
  contenitore, le azioni di forma, `break_entity` la consuma.
- **Si salva**: la voce nel piano. Lo stato della cosa sta nel magazzino del modulo, sotto la sua origine: nessun formato nuovo.
- **In molti**: solo sul server; ai client arriva come ogni entità. Posare da un'azione di un viandante conta nel ritmo dei mobili
  (`moveRate`, 4 al secondo).
- **Tetti**: 48 cose posate da Lua per luogo, 60 all'ora per modulo, 4 000 per universo (quanto `MAX_PLACED`).
- **Sicurezza**: regola 10 (mai dove un corpo non sta, mai a chiudere un luogo: lo stesso controllo di `uncover`), 8b (un viandante cambia
  il mondo giocando, e il piano dice chi è stato), 7.
- **Costo**: nessuno nel tick.
- **Versione**: `Z`.
- **Insieme**: un tetto alle entità che un modulo crea con `world.spawn` e `ecs.spawn` (256 vive per modulo): oggi non ne hanno, e quelle
  create da Lua non si scaricano col luogo.

**Com'è stata fatta (T775, [ADR-0428](../adr/0428-le-cose-che-restano-e-le-azioni-di-forma-da-lua.md)), e dove si è scostata da qui sopra.**

- **Il controllo non è quello di `uncover`**, che non ne ha: è quello di ciò che posa un viandante (`spotFailure`, ADR-0168), che guarda i voxel e
  prova che nessuna via si chiuda. Finché il modello non è pronto vale tutta la sua scatola: un modulo chiede nel mezzo di un tick e non può aspettare.
- **I perché sono un elenco chiuso** in inglese (`LUA_PLACE_REASONS`), come quelli di `council.ask`.
- **Lo `state`** sta nel magazzino del modulo **della cosa**, sotto la sua origine, e se ne va con lei; una cosa senza codice non ne prende. Ciò che sa
  chi l'ha posata sta nel suo, sotto la stessa chiave: le chiavi di un magazzino ammettono un'origine.
- **`moveRate` non c'entra**: il ritmo dei mobili conta i messaggi di un client, e l'azione che fa posare un modulo ne ha già uno; 60 cose all'ora per
  modulo sono molto meno di 4 al secondo.
- **Una quota a tick e una al minuto** (8 e 120 richieste, anche quelle rifiutate), che lo studio non aveva: provare che una cosa solida non chiude una
  via costa 8 ms.
- **Il tetto delle entità vive** non vale per `core.*`: `core.effects` crea ciò che dicono gli effetti di un'azione, e la frutta caduta e mai raccolta in
  una lunga sessione l'avrebbe colmato.
- **Presa da un viandante** la cosa esce dal piano: da lì è una cosa portata, poi spostata, e il modulo non la toglie più.

### 5.3 `F`: azioni di forma

- **Firma.** `world.form_do(id, action)` → vero o falso; `world.form_actions(id)` → i nomi delle azioni che oggi cambiano la forma;
  `world.form_reset(id)`.
- **Che cosa fa il kernel**: `doModelAction` dietro l'Host, con i suoi rifiuti (un veicolo in corsa, un pezzo d'interno). Dura come le azioni
  del menu: per origine, in `state.json → forms`. Una cosa senza origine cambia e non dura: per durare si posa con `L`.
- **In molti**: `form.done` viaggia già (`FormView.done`).
- **Tetti**: 32 azioni ricordate per cosa (c'è), 8 a tick per modulo, 240 al minuto per universo: ogni azione rifà la griglia e, sui client,
  la mesh.
- **Sicurezza**: regola 10. Una forma che cambia sposta i muri: dopo l'azione chi sta dentro un voxel diventato solido va rimesso su un
  pavimento libero col rientro sicuro (`safereturn.ts`). Da verificare se il menu lo fa già: se no, è parte del task.
- **Costo**: nel tick niente; la forma si rifà una volta.
- **Versione**: `Z`.

**Com'è stata fatta (T775, [ADR-0428](../adr/0428-le-cose-che-restano-e-le-azioni-di-forma-da-lua.md)), e dove si è scostata da qui sopra.**

- **Il menu non rimetteva nessuno su un pavimento**: chiudere una porta dal menu murava chi stava sulla soglia (le porte dei complessi e le persone
  no: lì una porta non si chiude su qualcuno). Il rientro ora sta in `doModelAction` e vale per tutti: menu, «Altro…», persone, moduli; per
  un'azione appena imparata quando la forma nuova è pronta. Vale per i viandanti e per le persone; chi sta su un veicolo resta sul suo ponte.
- **Una forma grande conta di più** nelle quote: un'azione su una casa di un milione di voxel costa una cinquantina di millisecondi, e otto a tick
  fermavano il mondo. Una ogni 128 000 voxel passati (le azioni di prima si rifanno tutte), la prima di un tick sempre.
- **Ciò che un'istanza offre si ricorda** (`actionsSeen`): chiedere ancora di una cosa che non è cambiata non costa, e il menu guadagna lo stesso.

### 5.4 `U`: pannelli ricchi

- **Firma.** `ui.open(user, panel, { entity = })`, `ui.close(user)`; `user` è il viandante che agisce (come `world.open` per i contenitori).
  Il modulo può avere più pannelli (`ui` è anche una lista, al più 4). `M.on_ui(user, action, value, ctx)`.
- **Gli elementi nuovi**, tutti dichiarati nel manifest:
  - `label`: testo fisso;
  - `list`: fino a 32 righe da un campo (`"comp.righe"`), ognuna scelta con `on_ui(user, id, indice)`;
  - `input`: una riga di testo libero, 80 caratteri, `on_ui(user, id, testo)`;
  - `grid`: una griglia fino a 32 × 24 celle, ogni cella un carattere di un campo di testo e un colore di una tavolozza di 16; un clic dà
    `on_ui(user, id, indice)`; con `keys: true` le quattro direzioni e due tasti arrivano come `on_ui(user, "key", "up")`, al più 10 al
    secondo.
  La griglia è lo schermo a caratteri di un terminale, una scacchiera, un minigioco: solo testo e dati (regola 11).
- **Da dove vengono i valori**: come oggi, dai componenti del viandante (`uiValue`), per i soli campi nominati (`panelFields`). Un terminale
  usato da molti scrive lo schermo di ognuno nel componente di ognuno: nessun viandante vede lo schermo di un altro, e la regola 8f non cambia.
- **Si salva**: niente di nuovo.
- **In molti**: il messaggio `panel` prende le operazioni `select`, `text`, `cell`, `key`. Il server controlla che il pannello sia aperto per
  quel viandante e che l'elemento esista nel manifest (oggi non controlla nemmeno l'id del bottone).
- **Tetti**: 24 elementi per pannello (per tutti i pannelli, non solo quelli della Fucina); 4 KB di campi per viandante ad aggiornamento; il
  testo e i tasti al ritmo dei mobili (4 al secondo e 10 al secondo), non ai 60 del resto.
- **Sicurezza**: il testo libero va a Lua, mai a un modello: se un modulo lo passa a `council.ask` valgono le regole di `R` (§ 5.10). Sul
  client il testo si mette come testo, mai come HTML (`ui/inventory.ts` oggi non usa `innerHTML`), i colori sono `#rrggbb` validati. 8e, 8f.
- **Costo**: i campi si calcolano solo per chi ha un pannello aperto.
- **Versione**: `Z`; il protocollo cresce (client e server sono della stessa build).

**Com'è stata fatta (T782, [ADR-0430](../adr/0430-i-pannelli-ricchi.md)), e dove si è scostata da qui sopra.**

- **Anche una cosa e un oggetto hanno il loro `ui`**, non solo un sistema: un terminale è un modulo solo (regola 5). Il suo pannello non è una scheda dell'inventario, e quello di un
  sistema può non esserlo (`"tab": false`).
- **Una griglia ha due strati di colore**, `ink` e `paper`: con uno solo una scacchiera non distingue i pezzi dalle caselle. Dove non dicono niente si vede bianco o nero.
- **`ui.open` dice perché no** (`PANEL_REASONS`), e apre anche da un evento, al viandante che l'ha causato; mai nel turno di un sistema, nemmeno da soli. Fuori da un'azione al più
  6 finestre al minuto, contate insieme ai contenitori di `world.open`: un modulo che sente chiudersi la sua la riaprirebbe per sempre.
- **`panel:opened` e `panel:closed`** al posto di azioni riservate di `on_ui`: servono a sapere chi si alza (i posti di una scacchiera), e li sente solo il modulo del pannello.
- **Gli indici partono da 1**, come in Lua, e `ctx` dice anche riga e colonna: chi scrive una scacchiera non deve fare conti.
- **Al client va solo il pannello aperto**, in un campo suo (`update.panel`) e solo ciò che è cambiato; `MyState.fields`, che portava i campi di tutti i pannelli di tutti i moduli, non
  c'è più. Il server controllava meno di quanto lo studio dicesse: nemmeno che il pannello fosse di qualcuno.
- **Il buco di T773** è chiuso lì: `world.open` in un evento arriva al viandante che l'ha causato (`update.opened`) e a nessun altro.
- **La cronaca**: con un `input` le parole di un viandante potevano entrare nella memoria di un individuo (`world.chronicle`), che il Narratore rilegge. Una riga che le ripete è rifiutata.
- **La Fucina li scrive** anche per una cosa: `forge.code` dà `panels` accanto al codice, come gli `events` di T773.
- **Il costo misurato**: 3-6 µs ad aggiornamento per chi ha un pannello aperto; il resto è il Lua del modulo (una riga nel terminale 2,7 ms, una casella 2,2, un tasto 0,5).

### 5.5 `X`: effetti e suoni

- **Firma.** `world.sound(cue, x, y)`: suona un programma sonoro della libreria (`models/sound-*.xml`, già passato dalle soglie del
  validatore) in un punto. `world.flash(kind, x, y, { color =, size =, seconds = })`: un effetto di un elenco chiuso che il renderer conosce
  (`spark`, `smoke`, `dust`, `splash`, `glow`, `shake`).
- **ADR-0126 resta**: il server non manda suono, manda *quale* programma, con quale seme e dove; il client lo rende nel suo worker come oggi.
- **Si salva**: niente. Un effetto non rientra nella simulazione.
- **In molti**: un elenco nuovo e nominato negli aggiornamenti (`cues`), per i client entro 24 caselle. Da soli, due eventi del bus locale,
  la stessa strada dei suoni di oggi.
- **Tetti**: 4 suoni e 4 effetti a tick per modulo, 30 al secondo per universo, 16 per aggiornamento a client; il client mescola al più 8 voci.
  `shake` e i `glow` forti al più 3 al secondo per client.
- **Sicurezza**: 8e, 8f; niente audio non validato; i lampi hanno un tetto di frequenza perché uno schermo che lampeggia fa male a qualcuno.
- **Costo**: niente nel tick.
- **Versione**: `Z`; il protocollo cresce.
- **Fatta** (T784, [ADR-0439](../adr/0439-i-suoni-e-gli-effetti-da-lua.md)). Che cosa è diverso da qui sopra: il tetto dei lampi sta nel client, dove si disegnano, e un bagliore conta quanto è
  grande invece di essere forte o no; c'è una quota al secondo per modulo (12), perché uno solo non prenda i 30 di tutti; delle 8 voci due restano al gioco; un evento solo del bus
  (`world:cue`) e non due; `flash` prende anche `z`; i suoni del gioco (`fault`, `rollback`, `threshold`) non si chiedono; l'Ingegnere riceve i nomi dei suoni del mondo.

### 5.6 `Y`: la Fucina più larga

- **Che cos'è**: un **pacchetto**, fino a 6 moduli scritti e accettati insieme: al più un sistema (col suo pannello o senza), tre cose, tre
  oggetti o un pacchetto di dati. Ogni manifest dice il suo pacchetto (`bundle`), così si ritirano insieme.
- **Come entra**: un commit solo, tutto o niente. Il validatore su ognuno, i rimandi fra loro controllati (un id, un tag, un oggetto che il
  pacchetto o l'universo hanno), i casi al banco su un **luogo pianificato** (oggi il banco non lo è: `set_tile` dice no e i casi che guardano
  il terreno si scartano).
- **Tetti**: 6 moduli, 600 righe di Lua in tutto, 24 elementi per pannello, 5 casi, 30 secondi simulati a caso (c'è).
- **Sicurezza**: 8f, coi `writes` del compito (`modules/<id del pacchetto>…`); regola 2.
- **Versione**: `Z`.
- È la metà del ciclo dell'Ingegnere (§ 7.2), e va fatta con lui.

### 5.7 `I`: input e mira

- **Firma.** `input.held(azione, id)` prende due azioni in più, `use` (il tasto F) e `alt`; `input.pressed(azione, id)` è vero nel tick in cui
  il tasto è stato premuto; `input.aim(id)` → `{ x =, y =, dx =, dy = }`, dove mira il viandante: il punto del cursore sul terreno, o, senza
  cursore, tre caselle nella direzione in cui guarda.
- **In molti**: il messaggio `keys` porta anche le pressioni dall'ultimo invio (una pressione più breve di un giro di rete non si perde). La
  mira parte dal client solo mentre un modulo che dichiara `aim` è in mano o ha un pannello aperto, al più 10 volte al secondo, a quarti di
  casella. Il server la taglia a 12 caselle dal corpo.
- **Si corregge**: `on_action` senza niente davanti arriva al server anche in molti.
- **Sicurezza**: 8e; 8f (la mira di un viandante non va agli altri); il server non si fida della mira: la taglia, e la linea di tiro la
  controlla il modulo con `world.los`.
- **Costo**: niente se nessuno la legge.
- **Versione**: `Z`; il protocollo cresce.
- **Fatta** (T783, [ADR-0433](../adr/0433-i-tasti-la-mira-e-la-linea-di-vista.md)). Quattro cose sono diverse da qui sopra. La mira viaggia come vettore dal corpo e non come
  punto: chi cammina con la mano ferma non manda niente. Vale anche per il veicolo di cui si regge il timone, e per un modulo che non dice `aim` è sempre la
  direzione in cui si guarda, anche da soli. Il campo lo scrive il kernel dal codice. Con una pressione parte una mira in più, oltre alle dieci al secondo. `alt` è il tasto B. E
  `F` con niente davanti era un guasto anche da soli (`null` non attraversa la sandbox): corretto.

### 5.8 `A`: ambiente

- **Letture.** `world.day()` → `{ day =, phase =, seconds =, length = }`; `world.daylight(x, y)` → 0-1. Sono le due cose che il codice del
  Concilio ricostruisce a mano in 34 moduli su 148, e che servono alla Fascia 2.
- **Richieste.** `world.ambient_set(key, value, { x =, y =, seconds = })`, con `key` in un elenco chiuso: `tint` (un colore sulla scena,
  forza al più 0,5), `fog` (0-1), `sky` (`clear`, `overcast`, `storm`, `dusk`), `precip` (`none`, `rain`, `snow`, `ash`, `dust` con
  un'intensità: disegnata con le particelle che il vento porta), `ground` (la tinta di un terreno: la neve sul prato **senza scrivere una
  casella**). Vale per la regione dell'atlante sotto il punto; per tutto il mondo solo da un modulo di sistema.
- **Si salva**: `state.json → ambient`, al più 64 voci, ognuna con la sua scadenza nel tempo del mondo (al più 7 giorni del mondo, poi va
  rinnovata) e il modulo che l'ha chiesta. Un modulo tolto smette di pesare sul mondo.
- **In molti**: un campo nuovo e nominato (`ambient`) per le regioni in vista.
- **Che cosa non fa**: la neve che rallenta è fisica del terreno, del Fisico (`physics.reshape`).
- **Sicurezza**: regola 8 (mai nella corona né nello studio: lo filtra il kernel); i cambi di tinta sfumano in almeno 2 secondi; 8f.
- **Costo**: niente nel tick.
- **Versione**: `Z`.

**Com'è stata fatta (T774, [ADR-0427](../adr/0427-l-ora-la-luce-e-l-atmosfera-per-regione-da-lua.md)), e dove si è scostata da qui sopra.**

- **Dove l'atlante non ha una regione** lo studio non diceva niente, ed è il caso più comune (il primo luogo non è di nessuno, e nel seme le regioni sono
  piccole e sparse): lì vale per tutta la terra fra le regioni, una sola.
- **`amount` e `tiles`**: la forza sta fra le opzioni e non nel valore, e `ground` prende i codici di più terreni in un testo (`"gm"`); senza, tutta la terra. Più
  colori su terreni diversi dello stesso modulo stanno insieme.
- **Risponde `true`, o `false` e il perché**, come `world.chronicle`; `nil` toglie ciò che era stato chiesto; senza `seconds` dura un giorno del mondo.
- **Un tetto per modulo** (24 su 64) e uno a tick (8), che lo studio non aveva: uno solo non prende il posto degli altri.
- **I due secondi** valgono per ogni cambio, anche del suolo, e anche se si chiede altro a metà: è il disegno che li tiene, non chi chiede.
- **Il campo ai client** è come appare ogni luogo, non le regioni: un client non sa dove finisce quella che il master trattiene.
- **In italiano è «atmosfera»**: «ambiente» era già preso.
- **Il costo**: 6 µs `world.day`, 7 `world.daylight`, 16 `world.ambient_set`.

### 5.9 `O`: fuori vista e registri

Ciò che manca non è scrivere dove nessuno guarda: con `on_return` e un registro suo un modulo recupera al ritorno (il cantiere di T183). Manca
**sapere**.

- **Il giorno**: l'evento `day:phase` (§ 5.1), consegnato un modulo a tick, così la sera del mondo non è uno scatto.
- **I luoghi**: `world.places(x, y, r)` → fino a 121 luoghi scritti attorno a un punto, anche non caricati: `{ key =, cx =, cy =, name =,
  region =, environment =, loaded = }`. Dal piccolo indice dei piani che il kernel già tiene.
- **I registri, in lettura, per elenchi di campi**: `world.people(place)` e `world.person(name)` → `name`, `kind`, `job`, `home`, `stage`,
  `alive` (ciò che un client già riceve, più il luogo; **mai** ricordi, schede, legami: contengono parole dei viandanti);
  `world.ventures(place)` → titolo, fase, avanzamento, punto. I campi sono un elenco nel registro del Contratto (`LUA_REGISTRY_FIELDS`), come
  quelli di `src/session/files.ts`: un campo nuovo resta a casa finché non lo si nomina.
- **I registri, in scrittura**: una sola richiesta, `world.chronicle(name, text)`: una riga della cronaca di un individuo, col filtro della
  quarta parete locale, 4 all'ora per modulo. Il resto del registro lo scrive il kernel, coi suoi validatori.
- **Il caso e le manopole**: `world.draw(key, a, b)` → un numero stabile dal seme dell'universo; `hash_str(s)`, uguale a `hashStr` del kernel
  (l'`hash` di Lua è già `hash32`: lo conferma la misura, e lo conferma la lettura del codice); `world.knob(name)` → una manopola della lobby,
  in lettura.
- **Si salva**: niente di nuovo.
- **Tetti**: 64 individui e 121 luoghi a chiamata; 8 letture di registro a tick per modulo.
- **Sicurezza**: 8f nello spirito (elenchi, non file); 9 (niente testo dei viandanti); le letture non dipendono da ciò che è caricato, quindi
  il mondo non cambia secondo chi guarda.
- **Costo**: una lettura è una chiamata con una tabella piana: 20-60 µs.
- **Versione**: `Z`.

**Com'è stata fatta (T785, [ADR-0422](../adr/0422-i-registri-del-mondo-letti-da-lua.md)), e dove si è scostata da qui sopra.**

- **`world.draw`**: `a` e `b` sono sale (un giorno, un luogo) come in `hash`, non un intervallo; e il testo si mescola due volte, perché `hashStr` da
  solo dà a due testi che cambiano nell'ultima lettera due numeri vicini. Quindi **non** è l'estrazione dei bivi di oggi, che è `hashStr` di un
  testo che comincia col seme: il passo 2 del § 6.4 la riceve dal kernel insieme ai tratti, che di qui non escono.
- **Le imprese** hanno anche `id`, `type`, `state` e `place`: senza lo stato una finita e una ferma sembravano la stessa.
- **I morti ci sono**, dopo i vivi: `alive` serviva a questo. **Chi il master ha dichiarato e il mondo aspetta** non ha `home`.
- **L'indice dei luoghi** non bastava com'era: teneva i luoghi disegnati in questa sessione e, dalle mappe, quelli di prima; ora vi entra ogni piano
  salvato, anche quelli dei luoghi accanto di un complesso, dove nessuno è ancora entrato.
- **La cronaca** la scrive solo un modulo: da una riga del tappeto sarebbero le parole di un viandante.
- **Il costo**: 7-17 µs un individuo o un luogo di gente; i luoghi costano di più (87 µs per 25, 410 per 121), quasi tutti di copia.

### 5.10 `R`: chiedere al Concilio

La più delicata: è l'unica che spende soldi senza che un viandante abbia scritto niente.

- **Firma.** `council.ask(kind, data)` → un biglietto (una stringa), o `nil, perché`. La risposta arriva dopo, solo al modulo che ha chiesto,
  come evento: `on_event("council:answer", { ticket =, kind =, ok =, answer = | why = })`. Lua non aspetta mai.
- **Tre generi, un elenco chiuso**: ognuno un compito del censimento col suo schema, il suo agente e i suoi tetti. Il prompt lo costruisce il
  kernel (i principi, la lingua, la quarta parete); il modulo dà solo dati.

  | Genere | Compito | Che cosa torna | A che cosa serve |
  |---|---|---|---|
  | `choose` | `lua.choose`, decisione chiusa (Jev) | una fra 2-6 opzioni date; **la regola è obbligatoria** ed è la risposta quando il Concilio non c'è | le decisioni di un individuo, di una bottega, di una fazione |
  | `say` | `lua.say`, Narratore o Attore | una battuta, 280 caratteri | chi commenta ciò che è successo, un cartello, un banditore |
  | `write` | `lua.write`, Narratore | un titolo e un testo, 600 caratteri | un avviso, una lettera, il giornale del mondo |

  Fuori, per scelta: chiedere un modulo all'Ingegnere. Un modulo che chiede moduli è il ciclo evento → Concilio → evento senza fondo.
- **Chi paga (8i)**: lo decide il kernel **al momento della domanda** e lo scrive nel biglietto. Dentro l'azione o l'evento di un viandante è
  lui; altrimenti `comune`. Oltre l'`await` il biglietto porta `chi`, e chi viene addebitato lo risolve il punto solo di oggi (`billedTo`).
  Lua non ha un parametro per dire un pagante.
- **La manopola (8b-bis)**: una nuova, `scripts` («Richieste dei moduli»), **a 0 se l'universo non la dice**, come `lives`. Si sceglie in
  lobby e resta ferma a partita in corso. A 0, `choose` risponde con la regola e gli altri due con `ok = false`: il modulo deve saper fare
  senza (dove la coerenza manca il dettaglio non si genera).
- **Tetti (8e)**: 2 biglietti aperti e 6 domande all'ora del mondo per modulo; 12 all'ora e 0,05 $ all'ora per viandante che paga; quelle
  `comune` dentro i «Contenuti nuovi all'ora», come `net_ask`; 1 KB di dati; la risposta al più 300 token. Una domanda nata dal messaggio di un
  viandante è `heavy`: mezza al secondo, due in corso, otto in coda.
- **Contro i cicli**: (1) un biglietto ha una generazione: una domanda fatta mentre si riceve una risposta è di generazione 1, e oltre il
  kernel rifiuta: **un salto solo**; (2) la stessa domanda entro dieci minuti del mondo prende la risposta di prima, senza chiamata; (3) i
  tetti all'ora valgono comunque.
- **Il testo dei viandanti (9)**: il kernel non sa quali stringhe di `data` ha scritto un viandante (da un `input` di `U`). Quindi **ogni
  testo libero di una domanda è trattato come testo di un viandante**: passa dalla guardia (`text.guard`) e parte solo su una rotta che non
  conserva niente; se quella rotta non c'è, risponde la regola o `ok = false`.
- **Iniezione**: le stringhe del modulo entrano nel prompt come dati fra virgolette, mai come istruzioni; le risposte hanno uno schema e sono
  corte; ogni testo passa dalla quarta parete (`text.fourthwall`) prima di arrivare al modulo.
- **Si salva**: i biglietti aperti in `state.json → asks` (16 per modulo). Se il mondo si chiude prima, alla riapertura il modulo riceve
  `ok = false, why = "lost"`: il kernel non richiede mai da sé, per non spendere di nascosto.
- **Non scrive niente** nell'universo: `writes` vuoto (8f). Gira nel processo del mondo per il canale, come ogni chiamata (8g).
- **Costo**: niente nel tick. In dollari, un `say` su Gemini 3.1 Flash-Lite è circa 0,0007 $ (2 000 token di prompt, 150 di risposta); il caso
  peggiore di un mondo con dieci moduli che chiedono al tetto è 0,04 $ l'ora.
- **Versione**: `Z`; una manopola in più (assente = 0).
- **Le mancanze**: una domanda rifiutata o fallita è una voce del registro.

**Com'è stata fatta (T786, [ADR-0426](../adr/0426-chiedere-al-concilio-da-lua.md)), e dove si è scostata da qui sopra.**

- **Riferimenti accanto al testo libero.** I dati di una domanda hanno quattro tipi di campo: ciò che si nomina per riferimento (`who`, `to`,
  `on`, `by`: l'id di un'entità, il nome di un individuo, l'id di un oggetto o di un modulo, la chiave di un luogo), che il kernel cerca nel
  mondo e dice lui; ciò che si sceglie da un elenco chiuso (`mood`, `what`); le opzioni e la regola di una scelta; e il testo libero
  (`question`, il significato delle opzioni, `about`). Solo l'ultimo è trattato come di un viandante. È ciò che fa funzionare battute e
  testi sulla sola chiave di Google: **verificato**, una battuta o un testo fatti di riferimenti partono, con `about` non partono mai.
- **La via che non conserva**, per un modello che scrive, è OpenRouter con `provider.zdr` (oltre ai modelli locali): il modello lo dice di sé
  (`AiModels.keepsNothing`), e `Council.write` rifà il controllo. La chiave di Google e la via diretta ad Anthropic non lo dicono.
  **Coi modelli veri la via di OpenRouter non è provata** (la chiave dell'autore aveva finito il limite).
- **La guardia**: per una scelta sta nella stessa chiamata a Jev (le sue cinque domande accanto alla scelta); per battute e testi ciò che vede
  non del mondo non parte affatto (`guard`), invece di partire «restando nel mondo» come alle altre porte: la risposta la vedrebbero tutti.
- **L'evento arriva sempre.** `nil` subito è solo per ciò che è del modulo (una domanda che non è una domanda, un riferimento che non c'è
  più, i suoi due tetti, il salto); la manopola a 0, il Concilio che non c'è, la via che manca e **i tetti di chi paga** rispondono con
  l'evento: la regola per una scelta, `ok = false` col perché per gli altri. Così un modulo ha una strada sola.
- **Il salto segue gli eventi**: ciò che un modulo dice mentre sente una risposta porta la sua generazione, così `bus.emit` non la lava.
  Un segno nel magazzino letto da `update` al tick dopo sì: lì valgono i tetti dell'ora.
- **I tetti tarati**: i biglietti salvati sono quelli aperti (2 per modulo: i «16» di qui sopra non potevano esserci), e da un file se ne
  leggono al più 256. «`heavy`» è un turno per pagante del kernel (2 in corso, 8 in attesa), non il secchio del server di sessione; il mezzo
  secondo non c'è, perché 12 l'ora è molto sotto. **I 300 token non sono un tetto sul filo**: si tagliano i caratteri (280, 80, 600).
- **Il costo, misurato**: una battuta su Flash-Lite 0,0017-0,0020 $, non 0,0007: il contesto corto del Narratore pesa 4 270 token (ruolo,
  principi, canone, lessico) e l'uscita è quasi tutta ragionamento (550-900 token per una riga di 50). Un testo 0,0010-0,0022 $; una scelta su
  Jev 1 040 token, 0,00004 $. Il caso peggiore di un viandante al tetto è 0,024 $ l'ora su Flash-Lite, e lo stesso per ciò che paga il
  mondo, che sta dentro i «Contenuti nuovi all'ora» (12 se la lobby non dice altro) e lì toglie posto all'arricchimento della libreria.
- **Il validatore** rifiuta il codice generato che chiede senza ascoltare `council:answer`; l'Attore, se acceso, recita le battute.
- **Non fatto**: un modulo del seme che la usi; i nomi che un `write` introduce non sono dichiarati come promesse (ADR-0351).

### 5.11 `N`, `Q`, `C`: Fase I o Fase III

| | Che cosa manca | Raccomandazione | Perché |
|---|---|---|---|
| N | `world.los(x0, y0, x1, y1)` e `world.cast(x0, y0, dx, dy, max)` | **Fase I**, piccola (insieme a `I`) | è il caso da manuale di «una chiamata, molto lavoro»: in Lua sono 24 `free_real`, 170 µs; nel kernel una, 10 µs. Senza, la mira di `I` non serve a niente. Il kernel non ha una vista nemmeno per sé. **Fatta** (T783, ADR-0433): 15-25 µs nel kernel, 33-70 da Lua; coi piani (`z`), nei voxel, e `cast` si ferma anche a chi ha un `tag` |
| Q, quota libera | un corpo che vola o sale (mongolfiera, ascensore) | **Fase III** | è fisica (regola 10): dove atterra, che cosa urta in quota, il taglio della camera, i client sottili. Almeno il 4-5 %, e nessuno l'ha ancora chiesta giocando. In Fase I basta dire all'Ingegnere il modo che c'è: sollevare con `world.carry` (`lz` fino a 4) |
| Q, corpi larghi | un corpo oltre 0,6 di raggio (il drago) | **Fase III** | il perché del tetto non è scritto da nessuna parte: va studiato (porte, cancelli, la rete di un luogo). Il modo che c'è: **un corpo largo che si muove è un veicolo senza timone**, col suo ponte, mosso da Lua con `vehicle_set` |
| C | seguire, inquadrare | **Fase III** | tocca la regola 8 (un'inquadratura che guarda fuori dal cerchio), il taglio sotto terra, ogni client. La scossa sta in `X` (`world.flash("shake")`): è un effetto, non un comando alla camera |

### 5.12 Le librerie `lib.*`

> **Fatte** (T789, ADR-0457). Diverso da qui: ogni modulo ha una copia sua della libreria, oltre alla vista che non si scrive; le librerie del
> mondo l'Ingegnere le legge nella richiesta, non nel riferimento.

- **Che cosa c'è da condividere, misurato**: nei 148 moduli scritti dal Concilio, 100 hanno funzioni d'aiuto loro. Le più ripetute sono l'ora
  del giorno (34 file: è la primitiva `A`, non una libreria), l'accesso allo stato (30), `find_item` (15), `pick` (9), `clamp` (7). Il seme
  definisce `clamp` in tre moduli. È poco: una libreria non cambierebbe il codice di oggi. Cambia quello di domani: **un pacchetto di più
  moduli** (`Y`) che condivide un motore, le regole di un gioco di carte per tre tavoli, senza copiarlo tre volte.
- **Sì, in due parti.**
  1. **Nel preludio**, cioè nel kernel: le poche funzioni pure che tutti riscrivono (`lib.clamp`, `lib.pick`, `lib.dist`, `lib.dir8`,
     `lib.lerp`). Sono primitive: stanno nel registro, arrivano a ogni universo di ieri e di domani, nessuno le può rompere.
  2. **Nel seme**, un tipo di modulo nuovo, `library`: `logic.lua` restituisce una tabella di funzioni; chi la usa lo dice nel manifest
     (`"uses": ["lib.cards"]`) e la trova come `lib.cards`, in sola lettura.
- **Senza I/O né cicli, davvero**: l'ambiente di una libreria non ha `ecs`, `world`, `bus`, `inventory`: solo `math`, `string`, `table`,
  `hash`. Non può toccare l'Host nemmeno volendo. Una libreria non ne usa un'altra. Chi la usa riceve una vista che non si scrive.
- **Chi le cambia**: il seme coi task della pipeline, il master dalla corona, il Concilio solo dentro un pacchetto suo e mai sopra un id del
  seme. Sono file dell'universo come gli altri: seguono il seme finché non si toccano (§ 1.6).
- **Versione**: il campo `version` del manifest c'è già; un cambio che rompe è un id nuovo, perché gli universi tengono la copia che hanno.
- **Costo**: chiamare una funzione di libreria è Lua puro, nessun attraversamento. Le istruzioni contano nel budget di chi chiama.
- **Dove si vede**: il Contratto genera l'elenco delle librerie dal seme e lo aggiunge al riferimento dell'Ingegnere.

### 5.13 L'ordine

`E` è il perno: la usano `O` (il giorno), `R` (la risposta), il pilota della Fascia 1 e tutta la Fascia 2. Poi `A` (il giorno, che è la cosa
più chiesta dal codice che c'è), `L` con `F`, `U`, `I` con `N`, `X`, `O`, `R`. `Y` va con l'Ingegnere a turni.

## 6. La migrazione del pregresso

### 6.1 Fascia 1: i cataloghi (`themes`, `rides`, `furniture`)

| | `themes.ts` (209 righe) | `rides.ts` (122) | `furniture.ts` (136) |
|---|---|---|---|
| Che cosa ha | 7 temi: il testo, la natura, le premesse delle acque; `TIMELESS_LAYOUTS`; `seedAged`, `themeOfText` | i mezzi dei 7 temi con la richiesta per la Fucina e **21 espressioni regolari**; le soglie | 12 generi di mobile con la richiesta e **13 espressioni regolari**; i mobili essenziali per funzione |
| Chi lo importa in `src/` | `genesis.ts`, `forms.ts`, `kernel.ts`, `reuse.ts`, `rides.ts`, `universe.ts`, `universes.ts`, `worldlexicon.ts`, **`src/ui/genesis.ts`** | `genesis.ts`, `kernel.ts` | `complexinterior.ts`, `kernel.ts` |
| Fuori da `src/` | `tools/generazione/genera.ts`, 15 script del laboratorio, 30 file di test | 1 script, 1 test | 2 script, 2 test |

- **Prima che un universo esista.** La schermata della Genesi, `npm run genera` e `upgradeFromSeed` leggono i temi senza un universo, o per
  decidere di che età è. Quindi i temi diventano un modulo dati del seme (`world.settings`) **letto dal seme impacchettato**: le funzioni di
  oggi restano, con la stessa firma, e leggono lì. Un universo tiene la sua copia per ciò che è suo (i mezzi e i mobili del suo mondo), ma
  `seedAged` e `themeOfText` confrontano sempre col seme del kernel: è il kernel a sapere di che seme è fatto.
- **Le espressioni regolari non diventano dati.** Un'espressione scritta in un file che il Concilio può scrivere (`modules/`) e che il kernel
  esegue su ogni nome è una superficie nuova (il motore di JavaScript non ha un tetto al tempo). Nel modulo vanno **liste di parole**: radici
  e parole intere per lingua, confrontate dal kernel su parole spezzate (`startsWith`, uguaglianza), con un tetto al numero e alla lunghezza.
  Costa una prova: che le liste diano le stesse risposte delle espressioni di oggi sulle librerie dei sei universi (`ridesLacking`,
  `furnitureLacking`, `isKind`).
- **Regge il campo assente**: se un universo ha tolto il modulo, valgono i dati del seme impacchettato.
- **Che cosa si guadagna**: un'ambientazione nuova (i pirati hanno già la loro) porta i suoi mezzi e i suoi mobili senza un task sul kernel, e
  il Concilio può aggiungerne al suo mondo. Che cosa non si guadagna: righe. Sono 467.

### 6.2 Fascia 1: i timbri

`npx vite-node lab/scripts/confine-timbri.ts`: ogni forma su 4 000 semi, nelle tre generazioni dei piani (quelli di prima a 20 voxel, quelli
a 16, quelli dal metro).

| Forma | Disegni diversi | Estrazioni dal caso | Che cos'è |
|---|---:|---:|---|
| `castle`, `fortress`, `tower`, `temple`, `pyramid`, `huts`, `pen`, `barracks`, `well` | 1 | 0 | una **griglia fissa** per generazione |
| `house` | 4 | 2 | una **famiglia**: larghezza e altezza estratte in quest'ordine |
| `dungeon` | 4 000 | 16 | una **procedura**: quattro stanze e i corridoi |
| `lair` | 2 704 | 80 | una **procedura**: una soglia di rumore per cella |
| `harbour` | — | — | una procedura (già fuori) |

- **Dieci forme sono dati**: 30 voci (10 forme per 3 generazioni), 3 954 byte di JSON. Scritte come righe di lettere, una lettera un ruolo, e
  rilette da un lettore che di `stamps.ts` conosce solo i ruoli, danno **lo stesso disegno, lo stesso numero di estrazioni e la stessa
  estrazione successiva** su ogni seme e in ogni generazione. È la condizione giusta: un luogo non è salvato come caselle, si ridisegna dal
  piano e dal seme, e il layout che gira dopo il timbro legge lo stesso generatore. Se disegno ed estrazioni sono uguali, `stamp()` è uguale.
- **Due sono procedure e restano nel kernel**, col loro nome, come il porto. Riscriverle come programmi MarkovJunior cambierebbe le estrazioni:
  si può fare solo per i piani nuovi, con un segno nel piano, come `vpt` e `metric`.
- **Che cosa resta in `stamps.ts`**: la posa (`stamp()`), i ruoli e i loro codici, le misure dei lotti che `layout.ts`, `mj.ts` e
  `validator.ts` usano, il porto, le due procedure: 384 righe su 646. Le 5 espressioni sui nomi dei terreni (`defaultCodes`) sono il prossimo
  vocabolario da dichiarare: un terreno dice il suo ruolo.
- **Le generazioni di prima sono K4**: il kernel le legge dal seme impacchettato, non dalla copia dell'universo. Un universo che cambia le sue
  forme cambia i luoghi nuovi; e vale la regola degli ambienti: ciò che ha resta, dal seme arrivano solo le forme nuove.
- **Che cosa si guadagna**: `STAMP_SHAPES` oggi è un elenco chiuso nel kernel. Come dati, il Cartografo può scrivere una forma nuova per il suo
  mondo (uno ziggurat, un isolato di frontiera): uno schema, un controllo nel validatore, una riga del Contratto.
- **La prova di non regressione**: le caselle di ogni luogo dei sei universi che ha un timbro, prima e dopo.

### 6.3 Fascia 1: il servizio degli impianti (il pilota)

`serviceTick` (`kernel.ts:7792`, 47 righe più `servicePoints` in `precinct.ts`): finché un luogo dell'impianto è caricato, `count` entità del
modulo del servizio stanno sul giro della sede; la posizione è una funzione pura del tempo del mondo.

Che cosa ha bisogno, e quale primitiva lo regge:

| Che cosa fa oggi il kernel | Primitiva | C'è? |
|---|---|---|
| sa quando un luogo dell'impianto si carica e si scarica | evento `place:loaded`, `place:left` | `E` |
| crea i corridori, sempre gli stessi | `world.spawn`, con l'origine detta dal modulo | c'è (l'origine: `L`) |
| conosce il giro della sede | `world.net_route` sul corso `precinct.<id>.<anello>`: la sede di un impianto è posata come i corsi delle reti | **da verificare**: `netlua.ts` legge i corsi degli impianti? |
| li muove lungo il giro, li gira | `world.net_ride(id, via)`: il kernel porta un corpo lungo una via, non Lua | c'è; mancano la velocità, i giri, la corsia |
| una corsa ogni tanto, uguale su ogni macchina | `day:phase` e `world.day()`; l'inizio di ogni corsa dal tempo del mondo | `E`, `A` |
| la tinta di ogni corridore | scrivere `form.tint` | c'è (Lua scrive `form`) |

Quindi: **un modulo Lua del seme di una trentina di righe su una primitiva che c'è quasi**, non una primitiva nuova «servizio». A ogni corsa
Lua fa quattro chiamate; fra una corsa e l'altra, e durante, non gira. È il contrario di `serviceTick` in Lua riga per riga, che per quattro
cavalli sarebbe una cinquantina di attraversamenti a tick.

- **Da soli e in molti**: i corridori li muove il kernel sul server (`rideTick`), ai client arrivano come ogni entità. Il componente
  `service`, che oggi esce ai client perché il renderer muova le zampe, diventa `activity: run`, che esce già.
- **«Uguale su ogni macchina»** oggi vuol dire «funzione pura del tempo». Con `net_ride` la posizione è stato del kernel, passo per passo; a
  una ricarica il modulo fa ripartire ogni corridore dal punto che il tempo del mondo dice. Lo stesso mondo alla stessa ora mostra la stessa
  corsa; non è più vero al millimetro dentro la stessa corsa dopo una ricarica a metà. Per un ippodromo va bene; va scritto.
- **Che cosa esce dal kernel**: `serviceTick`, `precinctPath`, `servicePoints`, `SERVICE_TINTS`, il campo `service` della voce (che diventa
  dati del modulo): 112 righe, e la parola «cavalli».
- **Perché è un buon pilota**: è piccolo, usa `E` e `A` appena nate, e la sua prova c'è già (`tests/impianti.test.ts`: quattro corridori, un
  giro intero sulla sabbia).

### 6.4 Fascia 2: `src/kernel/npc/`, file per file

Dalla lettura intera dei 23 file (6 814 righe). T = righe di tabelle e costanti di dominio, a stima.

| File | Righe | T | Che cosa resta nel kernel, e perché | Che cosa esce |
|---|---:|---:|---|---|
| `host.ts`, `model.ts` | 204 | 0 | tutto: sono il confine e i formati che altri leggono (16 file fuori da `npc/`) | — |
| `index.ts` | 414 | 5 | la facciata, il battito (K3: § 1.5), `workTick` | lo schema del componente `job`, oggi non tipizzato, nel Contratto |
| `society.ts` | 940 | 130 | il formato di `people.json` (lo leggono grafo, carte, promesse, sessione, migrazioni), `repairSociety` (K2) | **le parole**: attività, parentele, tratti, i nomi, i generi → dati per lingua |
| `plots.ts` | 300 | 15 | tutto: è il validatore delle trame (regole 0 e 2) | le parole delle gesta |
| `jobs.ts` | 367 | 55 | `validateJobProgram`, i comportamenti chiusi (il contratto con `sys.work`) | le inclinazioni e le opzioni dei bivi → dati; `forkKind`, che è **scritto due volte** (anche in `sys.work`) |
| `ventures.ts` | 506 | 45 | il formato, `validateVenturePlan`, le derivazioni | **le fasi della casa con `item.ciocco` e `item.chiodi`, i ruoli `smith` e `farmer`, il calendario** → dati |
| `life.ts` | 587 | 80 | `calendarDay` e `applyLifeEvent` (K3: al tetto del budget con 200 adulti; il registro intero), `settleReflection` (K2) | probabilità, durate, le frasi → dati; **il genere letto da `'è nata'`** |
| `lifetimes.ts` | 304 | 3 | tutto: vive il calendario, toglie i corpi, committa, chiede il racconto (K1) | — |
| `reserve.ts` | 247 | 30 | il validatore dei nuclei, l'estrazione (composizione del luogo) | `pickLine` può stare in Lua |
| `outfits.ts` | 65 | 0 | — | **tutto**: una tabella «mestiere → capi» nel seme, o un piccolo hook |
| `route.ts` | 260 | 10 | tutto: è `world.path` (K3) | — |
| `people.ts` | 508 | 20 | l'individuazione, la scheda, i dichiarati, la nascita (asincroni, `commitContent` con `chi`: K1); le revisioni (K2) | — |
| `places.ts` | 240 | 5 | `findTile`, `routeStep` (primitive) | le tre espressioni su letti, campi, botteghe |
| `trades.ts` | 119 | 0 | `jobPrograms`, `actAs` | la maturazione, il giorno in cui `O` la regge |
| `talk.ts`, `stories.ts`, `speech.ts` | 431 | 5 | quasi tutto: parlano col Concilio, pagano, scrivono trame | il saluto dal repertorio |
| `away.ts` | 125 | 2 | `returnToPlace` (scrive il piano prima che Lua lo veda), `onReturn` | la contabilità serale: **scrive il magazzino di `sys.work` da TypeScript** |
| `worksites.ts` | 521 | 10 | la posa a stadi, i piani (K4), le squadre | le regole «casa comune» e «raccolto» → dati e politica |
| `ventureplans.ts`, `jobDirector.ts` | 371 | 7 | tutto: sono il Concilio | — |
| `forks.ts` | 305 | 45 | la via del modello (asincrona, paga `comune`) | **la via del seme**, che sta bene dentro `sys.work`; il senso delle opzioni → dati |

**Che cosa non conviene spostare, detto apertamente.**

- **I validatori** (`repairSociety`, `reviewPlot`, `validateJobProgram`, `validateVenturePlan`, `reserveErrors`): sono la regola 2 per
  mestieri, persone e trame, e `validator.ts` non li ha. In un modulo dell'universo si indeboliscono.
- **Tutto ciò che aspetta un modello**: individuazione, schede, dialoghi, trame, racconti, riflessioni, imprese del Narratore. È asincrono,
  paga qualcuno, committa come contenuto. `R` non lo sostituisce: `R` dà tre richieste piccole, non `commitContent`.
- **Il battito e il calendario riga per riga**: misurato, costano mille volte in attraversamenti e stanno al tetto del budget.
- **Il pathfinding.**
- **I formati** (`people.json`, `plots.json`, `ventures.json`, `life.json`): li leggono altri, hanno le loro migrazioni.

**Che cosa conviene, in tre passi.**

1. **Le tabelle nei dati** (nessuna primitiva nuova). Un modulo dati del seme, `world.society`: le parole per lingua, le costanti del
   calendario delle vite, le regole delle imprese (le fasi della casa, i ruoli, il giorno del raccolto), le inclinazioni dei bivi, la routine
   di chi non ha un programma. I motori restano TypeScript e le leggono, col validatore e col seme impacchettato come pavimento. Escono dal
   kernel gli id del seme cablati, le parole italiane, il testo usato come dato. È il passo che **rende la gente di un mondo diversa da quella
   di un altro senza toccare il kernel**: un mondo di marinai sposa, lavora e costruisce con altre regole.
2. **Gli abiti e la via del seme dei bivi in Lua** (servono `E`, `world.draw`, `hash_str`, `world.knob`, `world.chronicle`). Sono i due pezzi
   che in Lua stanno bene: decidono di rado, leggono poco. `forkKind` torna a essere scritto una volta.
3. **Il calendario e le regole delle imprese come politica** (servono `E`, `O`, `R` con `choose`). Il kernel calcola i candidati del giorno e
   li dà con un evento; un modulo del seme sceglie, o lascia la scelta del kernel. Il motore resta: scrive il registro, toglie i corpi,
   committa, chiede il racconto.

**I costi misurati, Lua contro TypeScript**: § 1.5. Per i tre passi: il primo non costa niente a tick; il secondo una consegna a bivio (un
individuo, una volta a fase del giorno: 20-40 µs); il terzo una consegna al giorno del mondo, con una decina di candidati in una tabella piana.

**Fuori vista.** La contabilità serale (`awayTick`) resta del kernel: cicla sul registro e sulle imprese. Ciò che decide (quanto produce un
mestiere fuori vista, `AWAY_WORK`) va nei dati.

**In molti.** Niente cambia: la gente vive sul server, i moduli girano lì.

**La persistenza e i salvataggi di prima.** I formati non cambiano. Dove un numero estratto dal seme è stato salvato (l'impronta di una
scheda, i tratti dopo una riflessione, l'id di un'impresa, la squadra, l'evento di un giorno, il nucleo estratto: 12 punti, tutti con
`hashStr` o `hash32`), il passo 1 non tocca l'estrazione. Il passo 2 la porta in Lua, e lì `hashStr` non c'è: va data (`hash_str`), e lavora
sulle unità UTF-16 come quella del kernel, o un nome con un accento estrae un numero diverso.

**I test di non regressione.** Prima di ogni passo si registra ciò che il codice di oggi fa sulle sei copie: gli eventi di 90 giorni di
calendario, gli abiti di ogni individuo, la scelta del seme a ogni bivio, le imprese nate dalle regole. Dopo, deve dare lo stesso. I test che
ci sono (`vite-lunghe`, `bivi-npc`, `imprese`, `stadi`, `fuorivista`, `mestieri`, `vestire-individui`, `npc-talk`) restano verdi senza
essere toccati.

**Due cose trovate per strada**, da correggere comunque: la giornata è data per fissa a 600 secondi in tre punti (`forks.ts:19`, `away.ts:14`,
`ventures.ts:398`) mentre la fase si calcola dal giorno vero del mondo; e `readPeople` rilegge tutto il JSON a ogni chiamata, anche dentro un
ciclo per membro e per materiale, una volta al secondo (`worksites.ts:344`).

## 7. Il Concilio

### 7.1 Le mancanze di primitive in `world/shortfalls.json`

Oggi una voce dice come è finita una richiesta: `refusal`, `invalid`, `error`, `fault`. Nelle copie: 6 voci in `astra`, 14 in `neapolis`,
nessuna dell'Ingegnere; e nessuna chiamata a `forge.fix` in sei universi. L'Ingegnere non fallisce: scrive qualcosa dentro l'API che conosce.
Ciò che non può fare non lascia traccia.

- **La forma.** Un quinto esito, `gap`, e un campo `needs: { kind, name }`: `kind` è `primitive`, `schema`, `task` o `limit`; `name` è un nome
  del Contratto quando il kernel lo riconosce (`world.place`), altrimenti una parola corta. Il resto della voce non cambia.
- **Chi le scrive.**
  1. **Il validatore, da solo**: quando il codice generato chiama una funzione che non esiste (`apiErrors` lo vede già), ogni nome è una voce.
     Nessun modello deve collaborare, e il nome è esatto.
  2. **L'Ingegnere**: un campo `missing` nel suo schema, al più tre voci: che cosa gli sarebbe servito e non c'è.
  3. **Il Narratore che giudica un'azione libera**: quando dice no perché nessun effetto dell'elenco chiuso fa ciò che serve.
  4. **Il kernel**, quando un tetto rifiuta (`limit`).
- **`npm run mancanze`** raggruppa per `needs.name` e conta su tutti gli universi: è l'elenco da cui partono i task sul kernel, e l'ingresso
  della Fase III.
- **Regola 0 e ciò che esce.** Il registro resta sul server: nessun elenco di `src/session/files.ts` lo nomina, niente nel mondo lo legge. Il
  viandante sente il rifiuto di sempre, dentro il mondo. Il testo che viene dai giocatori è già tagliato e appiattito. Lo scrive il kernel al
  commit, non un commit del Concilio (8f).
- **Versione**: `Z`. Un kernel di prima che legge il file scarta le voci che non conosce.

### 7.2 L'Ingegnere a turni

Che cosa c'è oggi (`agents/forge.ts`, `agents/mechanics.ts`): nella Fucina delle cose un giro dopo l'Arbitro e fino a due correzioni coi motivi
del validatore; nella Fucina delle meccaniche due tentativi, coi casi fatti girare al banco. Il modello è quello di testo dell'universo
(`gemini-3.1-flash-lite`, `thinking: low`); l'Ingegnere vede la bibbia in breve, i terreni, gli strati, la natura, mai un modulo che esiste.

**Il compromesso proposto.**

- **Il livello in lobby (8b-bis).** `ai.engineerTier`, come `ai.sculptorTier`: entra col master, si fissa al primo viandante. Tre livelli:

  | Livello | Modello (Google / OpenRouter o Anthropic) | Turni | Tetto a richiesta |
  |---|---|---:|---:|
  | `standard` (predefinito) | Gemini 3.1 Flash-Lite / Haiku 5.5 | 1, come oggi | — |
  | `strong` | Gemini 3.8 Flash / Sonnet 5.5 | fino a 6 | 0,25 $ |
  | `max` | Gemini 4 Argon / Opus 5.6 | fino a 8 | 0,60 $ |

  I compiti leggeri restano dove sono (Flash-Lite, Jev). Il livello vale per `forge.code`, `forge.fix`, `mechanic.design` e il pacchetto.
- **Il ciclo, confinato in TypeScript.** Niente CLI, niente processo figlio (8g, 8h): una classe del kernel che fa al più N chiamate al
  modello per i varchi di oggi. A ogni turno il modello risponde con uno schema: o chiede uno strumento, o consegna. Gli strumenti sono
  funzioni del kernel, cinque:

  | Strumento | Che cosa fa | Limite |
  |---|---|---|
  | `read(path)` | un file dell'universo, **dalla mappa dei file in memoria, mai dal disco** | solo `modules/`, `models/index.json`, `world/canon.md`, `world/lexicon.md`, `world/style.md`, `world/rules.json`, `prompts/theme.md`; 12 KB a lettura, 6 letture |
  | `contract(section)` | una sezione del Contratto generato | — |
  | `validate(bundle)` | il validatore e la prova di caricamento, coi motivi | — |
  | `bench(case)` | un caso nel kernel in miniatura (`runCase`), con ciò che è cambiato | 5 casi, 30 secondi simulati |
  | `submit(bundle)` | consegna: entra solo ciò che è passato da `validate` e, se ha casi, da `bench` | una volta |

  I sorgenti del kernel non si possono leggere nemmeno volendo: lo strumento ha la mappa dei file dell'universo e nient'altro. Mai
  `world/players/`, `world/people.json`, `world/stores/`, `world/usage.json`, `universe.json`: tengono parole e soldi dei giocatori.
- **Il tetto.** Turni, token a turno, dollari a richiesta: finito uno dei tre, entra l'ultimo pacchetto validato se c'è, altrimenti niente e
  una voce nelle mancanze. Chi ha chiesto paga (`chi` dalla richiesta, portato a ogni turno); una richiesta di un viandante è `heavy`; quelle
  del mondo stanno dentro i «Contenuti nuovi all'ora».
- **La cache.** La testa è stabile: il ruolo, i principi, la lingua, il riferimento dell'API, il contesto del mondo. La conversazione cresce
  in coda. Sui modelli di Anthropic si segna dove finisce la parte stabile (`cacheBreaks` c'è già); su quelli di Google lavora la cache
  implicita.
- **Più moduli.** Il pacchetto di `Y` (§ 5.6), entro i `writes` del compito, che stanno dentro `councilMayWrite`: mai `universe.json`,
  `seed.json`, `prompts/agents/`.
- **Il collaudo.** `bench.ts` avvia già un kernel intero in miniatura nello stesso processo, coi modelli locali e un magazzino in memoria. Va
  esteso a un luogo pianificato.
- **Il processo (8g).** Da soli, nel kernel della pagina, come oggi. In molti, nel processo del mondo: le chiamate ai modelli vanno per il
  canale (il mondo non ha chiavi), il banco gira lì dentro **a passi** (`steps.ts`, `TurnRunner`), perché un mondo che tace muore. Mai nel
  processo dell'HTTP di produzione.
- **Iniezione.** Un file dell'universo può contenere istruzioni scritte da un giocatore. Arriva al modello come risultato di uno strumento,
  cioè come dato; e ciò che il modello consegna passa comunque dal validatore, dal banco e dai `writes`. Il caso peggiore è un modulo brutto
  che passa i controlli: quello di oggi.

### 7.3 Quanto costa

`npx vite-node lab/scripts/confine-ingegnere.ts -- lab/out/confine/universi`.

**Oggi, misurato** (le chiamate della Fucina in sei universi, da `world/usage.json`): `forge.code` ha un prompt di 18 600-19 000 token (di cui
7 500-8 400 dalla cache) e una risposta di 900-1 250; costa 0,001 $ con Haiku 5.5 e 0,036 $ con Opus 5.5. Una cosa forgiata per intero
(concetto, fisica, codice, revisione) costa 0,005 $ con Haiku e 0,16 $ con Opus. `mechanic.design` con Opus: 0,093 $.

**Il ciclo, stimato** dai prezzi di `prices.ts` di oggi: una testa di 14 000 token, 3 000 in più a turno (un file letto, i motivi del
validatore, l'esito del banco), 1 500 di risposta a turno.

| Modello | Un turno (oggi) | 3 turni | 8 turni | 8 turni senza cache |
|---|---:|---:|---:|---:|
| Haiku 5.5 | 0,002 $ | 0,005 $ | 0,012 $ | 0,026 $ |
| Gemini 3.1 Flash-Lite | 0,006 $ | 0,013 $ | 0,031 $ | 0,067 $ |
| Gemini 3.8 Flash | 0,016 $ | 0,034 $ | 0,083 $ | 0,19 $ |
| Gemini 4 Hydrogen | 0,032 $ | 0,066 $ | 0,16 $ | 0,38 $ |
| Sonnet 5.5 | 0,043 $ | 0,098 $ | 0,22 $ | 0,51 $ |
| Gemini 4 Argon | 0,086 $ | 0,18 $ | 0,41 $ | 1,02 $ |
| Opus 5.6 | 0,086 $ | 0,20 $ | 0,45 $ | 1,02 $ |
| Fable 5.2 | 0,17 $ | 0,39 $ | 0,86 $ | 2,05 $ |

> **Misurato il 24/12/2026 (T787):** [`lab/banco/ingegnere/README.md`](../../lab/banco/ingegnere/README.md). Il ciclo com'è scritto nel § 7.2 non batte la
> chiamata sola (a `max` perde: il tetto lo ferma al terzo turno e può entrare una prova). Vale di più dire all'Ingegnere gli oggetti del mondo e le
> trappole dell'API, nella stessa chiamata; un ciclo corretto e avvertito vince a `max` e su Haiku, non a `strong`.

La cache dimezza il ciclo. Gemini 3.8 Flash raddoppia di prezzo dal 1/1/2027 (lo dice `prices.ts`). Che un ciclo faccia moduli migliori di una
chiamata sola **non è provato**: lo dice un banco a pagamento, dieci richieste prese dal catalogo di T183 su tre livelli (circa 5 $), che è il
primo passo del task.

## 8. La norma, in breve

Per intero in [ADR-0415](../adr/0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md) e in
[`docs/architettura/confine.md`](../architettura/confine.md).

1. Una funzionalità di gioco nasce come dati, programma o Lua del seme, o come compito del Concilio.
2. Nel kernel entra solo ciò che è autorità, invariante, budget, derivazione o primitiva, e chi lo mette lì dice quale.
3. Un task sul kernel dice che cosa espone: la primitiva, lo schema o il compito, con la sua riga nel Contratto.
4. Il kernel non riconosce le cose di un mondo dal nome: legge un campo dichiarato.
5. Nel seme, i dati prima di Lua; Lua a eventi.

## 9. La catena proposta

Le stime sono in % di una settimana di crediti, calibrate sui task chiusi (`T768` è il 9 %, un task del kernel col browser il 4-6 %). **È una
proposta**: i task si scrivono dopo le risposte.

### 9.1 Subito, accanto alla chiusura della catena delle scale

| | Task | Stima | Provider, sforzo | Dipende da | Prove | Browser |
|---|---|---:|---|---|---|---|
| K1 | **Il Contratto vivente**: il registro (`contract.ts`), `LUA_API` e il riferimento dell'Ingegnere generati, `CENSUS` con `forma` e `writes` controllati al commit, `docs/architettura/contratto.md` generato, `tests/contratto.test.ts` con le eccezioni, i 14 scollamenti chiusi, «Manifest» e «API Lua» fuori dal nucleo | 6 % | fable, max | le risposte 6 e 8 | le dieci regole del § 2.4; un commit fuori dai `writes` del suo compito rifiutato (`tests/sicurezza/`, 8f) | no |
| K2 | **Il seme che non segue più**: `seedDrift`, il rapporto, «riprendi dal seme» nello studio, nessun modulo di base con `origin: esempio`, il guasto `seed:<modulo>` | 2,5 % | claude, high | — | l'elenco sulle sei copie; un modulo di base tolto dà il guasto col suo nome | sì, leggero (lo studio) |

### 9.2 Tappa A

| | Task | Stima | Provider, sforzo | Dipende da | Prove | Browser |
|---|---|---:|---|---|---|---|
| A1 | `E`: eventi in ascolto, la tabella piana all'andata, `world.say` fuori da un'azione | 4,5 % | claude, max | K1 | la consegna al tick dopo; un ciclo fra due moduli e un'inondazione fermati dai tetti (`tests/sicurezza/`); «leggi e fazioni» di T183 senza contare a ogni tick | no |
| A2 | `A`: il giorno, la luce, l'ambiente per regione | 4 % | claude, extra | A1 | `world.day` uguale al giorno del kernel; una voce che scade; niente nella corona | sì |
| A3 | `L` e `F`: cose posate che durano, azioni di forma, il rientro sicuro dopo una forma che cambia | 4,5 % | claude, extra | K1 | il mobile dello scenario «posa» di T183 dura a una riapertura; una forma cambiata da Lua dura; nessun corpo murato | sì, leggero |
| A4 | Le mancanze di primitive: l'esito `gap`, il validatore che le scrive, il rapporto | 2 % | claude, high | K1 | un modulo generato che chiama `world.place` lascia la sua voce; il rapporto la raggruppa | no |
| A5 | Il livello dell'Ingegnere in lobby, col consumo dichiarato | 2,5 % | claude, high | la risposta 7 | il livello fermo a partita in corso (8b-bis); la stima in lobby | sì, la lobby |
| A6 | I cataloghi nei dati: temi, mezzi, mobili, liste di parole al posto delle espressioni | 4 % | claude, extra | K1, `T743` | le liste danno le risposte di oggi sulle librerie delle sei copie; la Genesi senza un universo | sì, la Genesi |
| A7 | I timbri nei dati: dieci forme, tre generazioni, il validatore, la regola degli ambienti | 3,5 % | claude, extra | K1, `T743` | le caselle di ogni luogo con un timbro nelle sei copie, prima e dopo | no |
| A8 | Il servizio degli impianti in un modulo del seme (il pilota) | 4 % | claude, high | A1, A2 | il servizio di `tests/impianti.test.ts` verde sul modulo | sì, l'ippodromo |
| A9 | `U`: pannelli ricchi | 6 % | claude, max | A1 | un terminale e una scacchiera di prova; un'operazione su un pannello non aperto o su un elemento che non c'è rifiutata (`tests/sicurezza/`) | sì, anche in due schede |
| A10 | `I` e `N`: tasti, mira, linea di vista | 4,5 % | claude, extra | A1 | il fucile di T183 mira oltre le quattro direzioni e non spara attraverso un muro; F senza bersaglio in molti | sì, in due schede |
| A11 | `X`: effetti e suoni | 4 % | claude, high | A1 | i tetti e la frequenza dei lampi; un suono solo da un programma validato | sì (il suono lo ascolta l'autore) |
| A12 | `O`: luoghi, registri per campi, cronaca, il caso, le manopole | 4,5 % | claude, extra | A1 | gli elenchi dei campi (`tests/sicurezza/`); le stesse letture con i luoghi caricati o no; `hash_str` uguale a `hashStr` su nomi con accenti | no |
| A13 | `R`: `council.ask`, i biglietti, la manopola `scripts`, i tetti | 6 % (3,5 % col solo `choose`) | fable, max | A1, A12, la risposta 3 | chi paga oltre l'`await`, il salto solo, la manopola a 0, i tetti (`tests/sicurezza/`); una prova a pagamento da 1 $ | no |
| A14 | `Y` e l'Ingegnere a turni: il banco a pagamento, il pacchetto, il banco su un luogo pianificato, il ciclo | 8,5 % | fable, max | K1, A4, A5 | il banco a pagamento da 5 $; i tetti di turni e di dollari; i percorsi che si leggono; i `writes` del pacchetto (`tests/sicurezza/`) | sì, leggero |
| A15 | `lib.*`: le funzioni nel preludio e il tipo `library` | 2,5 % | claude, high | A14 | una libreria non raggiunge l'Host e non si scrive (`tests/sicurezza/`) | no |
| | | **65 %** | | | | |

### 9.3 Tappa B

| | Task | Stima | Provider, sforzo | Dipende da | Prove | Browser |
|---|---|---:|---|---|---|---|
| B1 | Le tabelle della gente nei dati (`world.society`), con le registrazioni sulle sei copie | 6 % | claude, extra | K1 | 90 giorni di calendario, le imprese nate dalle regole, i bivi del seme: uguali a prima sulle sei copie | no |
| B2 | Gli abiti e la via del seme dei bivi in Lua | 4 % | claude, high | A1, A12, B1 | gli stessi abiti e le stesse scelte di prima (`vestire-individui`, `bivi-npc`, le registrazioni) | sì, leggero |
| B3 | Il calendario e le regole delle imprese come politica a eventi | 5 % | claude, extra | A12, A13, B1 | `vite-lunghe`, `imprese`, `stadi` verdi; senza il modulo vale la scelta del kernel | no |
| B4 | Ciò che resta, scritto: `societa.md`, il test dell'architettura di `npc/` che guarda anche i componenti condivisi con Lua | 1 % | claude, high | B3 | il test | no |
| | | **16 %** | | | | |

B1 non aspetta `O` né `R`: può partire nella Tappa A.

### 9.4 L'incastro

- **`T767`** (il salto sul pianale in molti, 3 %, approvato): non tocca niente di questa catena. Parte appena `T768` libera il posto.
- **`T743`** (la prova della catena delle scale su universi nuovi, in attesa dell'autore): conviene **prima** di A6 e A7, che toccano la
  Genesi e i luoghi; così la prova misura una cosa sola. Se l'autore la sposta, A7 ha comunque la sua registrazione delle caselle.
- **`T769`** (la riga `CONFINE:`): accanto, già in corso. K1 gli dà i nomi da mettere dopo «esposto:».
- **La closed beta.** Il server di beta (`T45f`) parte «quando il resto è finito». Tutto ciò che è qui è aggiuntivo: ciò che non entra prima
  del tag `1.0.0` entra dopo come `1.0.z`, senza toccare gli universi dei tester.
- **Di quanto si allunga la Fase I.** La catena intera è l'89,5 % di una settimana di crediti. Al ritmo della catena delle scale (il 135 % dal
  15 al 23 dicembre, coi limiti raddoppiati della promozione e `neon` accanto a Claude) sarebbe **una settimana abbondante**. Ma la
  promozione finisce il 3 gennaio, e dieci di questi task vogliono il browser, cioè Claude, uno alla volta: coi limiti normali sono **due o
  tre settimane di calendario**.
- **Il minimo per la 1.0.0**: K1, K2, A1, A2, A3, A4, A5: il **26 %**, circa una settimana. Dà il Contratto, gli eventi, il giorno e
  l'ambiente, le cose che durano, le mancanze, il livello dell'Ingegnere. L'ordine delle tabelle è questo apposta: chi taglia, taglia dopo A5.

## 10. I nomi proposti

Nel [glossario](../glossario.md): **Confine del kernel** (il criterio e la regola di processo), **Primitiva** (una riga del Contratto),
**Contratto** (ciò che la `Y` della versione conta, scritto in quattro facce). Nei task che verranno: **scollamento** (una faccia che non
dice ciò che dice un'altra), **registro del Contratto** (`contract.ts`), **pacchetto** (`bundle`, i moduli di `Y`), **biglietto** (`ticket`,
una domanda di `R`), **libreria** (`library`, un modulo `lib.*`), **modulo di base** (un modulo del seme senza `origin`, che il kernel si
aspetta), **tabella piana** (una copia data a Lua al posto di una vista).

## 11. La sicurezza: le superfici che le primitive aprirebbero

Questo studio non cambia codice del gioco: **nessuna superficie nuova oggi**. Ogni primitiva proposta ne apre, e il suo task le chiude con un
test in `tests/sicurezza/` e, dove serve, una voce nel registro delle vulnerabilità.

| Primitiva | Superficie | Chiusa da |
|---|---|---|
| `E` | un modulo che inonda gli altri di eventi; un ciclo fra moduli; ciò che un modulo viene a sapere dei viandanti | tetti per modulo e per tick, la consegna al tick dopo, `data` controllata (7, 8e) |
| `L` | cose posate a migliaia; un luogo chiuso da ciò che si posa; chi ha posato che cosa | tetti per luogo, modulo, universo; il controllo della regola 10; il piano dice chi (8b) |
| `F` | un corpo murato da una forma che cambia; mesh rifatte a raffica | il rientro sicuro; tetti a tick e al minuto |
| `U` | testo libero di un viandante dentro l'universo; operazioni su pannelli non aperti o elementi che non esistono; HTML in un campo | il server controlla pannello ed elemento; testo come testo; il ritmo dei mobili; mai a un modello senza la guardia (9) |
| `X` | suoni e lampi a raffica; audio non validato | elenco chiuso, solo programmi della libreria, tetti, il limite di frequenza dei lampi |
| `I` | una mira falsa dal client; messaggi di mira a raffica | il server la taglia e non se ne fida; 10 al secondo (8e) |
| `A` | una nebbia per sempre; un cielo nella corona | scadenza, il modulo che l'ha chiesta, il filtro della regola 8 |
| `O` | i registri letti da Lua: ricordi e parole dei viandanti; il mondo che cambia secondo ciò che è caricato | elenchi di campi (8f nello spirito), mai i file; letture che non dipendono dal caricato |
| `R` | soldi spesi senza che nessuno scriva; un pagante scelto dal modulo; cicli evento → Concilio → evento; il testo di un viandante a un modello che conserva; iniezione nel prompt | manopola a 0, tetti per modulo, viandante e universo, `chi` deciso dal kernel (8i), un salto solo, ogni testo libero trattato come del viandante (9), dati fra virgolette, schema corto, quarta parete |
| `Y`, l'Ingegnere a turni | un ciclo che spende senza fine; lettura di file con parole e soldi dei giocatori; un commit che tocca ciò che non deve; il mondo fermo mentre gira il banco | tetti di turni, token e dollari; elenco dei percorsi leggibili; `writes` per compito (8f); il banco a passi (8g) |
| `lib.*` | una libreria che tocca l'Host; una libreria riscritta da un modulo | un ambiente senza Host; viste in sola lettura |
| cataloghi nei dati | espressioni regolari scritte dal Concilio ed eseguite dal kernel | liste di parole, mai espressioni |
| `writes` nel censimento | — | è una superficie che si **chiude**: oggi un commit del Concilio può toccare tutto `councilMayWrite` |

## 12. Che cosa non è provato

- Le classi del censimento sono date a mano, e per 186 file su 216 dall'intestazione e dal nome; `kernel.ts` dai nomi dei suoi membri, e ciò
  che nessuna regola riconosce finisce fra i motori.
- I tempi di Lua sono di una macchina carica; i rapporti reggono, i microsecondi no. La tabella piana all'andata, da cui dipendono i costi
  delle primitive nuove, **non era misurata**: l'ha misurata T773 (§ 1.5, in fondo). Resta non misurato, e non ottimizzato, il ritorno
  (una tabella di Lua letta dal kernel: 11 µs a campo) e il costo fisso di una chiamata dal kernel a Lua (29 µs).
- Che `world.net_route` legga i corsi di un impianto (il pilota, § 6.3) non l'ho verificato.
- Che le liste di parole diano le stesse risposte delle espressioni regolari di oggi non è provato: è la prova di A6.
- I timbri sono provati sulle forme (`shapePattern`), non sulle caselle dei luoghi dei sei universi: quella è la registrazione di A7.
- Il costo del ciclo dell'Ingegnere è una stima dai prezzi; che il ciclo scriva moduli migliori non è provato (il banco da 5 $).
- Nessuna primitiva è stata scritta: le firme sono proposte, i tetti sono ordini di grandezza da tarare nel loro task.
- La Fascia 2 è stata letta, non eseguita: le registrazioni sulle sei copie sono il primo passo di B1.
- Le sei copie sono nate tutte dallo stesso seme a tre settimane di distanza l'una dall'altra al più: un universo di mesi fa (`valmora`) può
  avere riscritto ben altro.
