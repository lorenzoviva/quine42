# Costi e prestazioni

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **Registro dei consumi** (ADR-0039): ogni chiamata passa da `kernel.usage` (per giorno, modello e compito, in token e
  dollari, cache e ragionamento compresi) e va in `world/usage.json` con ogni commit; il costo è nel pannello del
  Concilio (`G`).
- **Il consumo dichiarato** (T496, ADR-0248): in gioco il costo dei modelli della sessione e il suo ritmo orario, sempre in vista nel pannello
  `P` (il profilo) e nel pannello del Concilio, con la stima della lobby accanto da soli (`src/ui/spend.ts`, `Kernel.spendView`,
  `hourlyPace` sui secondi giocati, `UsageLog.played`, dopo `PACE_SECONDS`); al master e da soli quello del mondo, agli altri viandanti
  ciò che hanno chiesto e, dove ognuno paga, le spese comuni; in molti lo manda il server nello stato del viandante (`MyState.spend`,
  `shownSpend`; lo specchio lo legge con `readSpend`). Solo nell'interfaccia, mai nel mondo (regola 0). La stima della lobby conta la cache
  implicita misurata per modello (`IMPLICIT_CACHE`: Flash-Lite 0,8 del prefisso, 3.8 Flash 0,25, Argon 0,05, Neon 0,05 dal giro di T577, 3.5 Flash 0, un modello non
  misurato 0,6; si rimisura con `lab/scripts/cache-registro.ts` sul registro di un universo), i token di risposta del registro della run e il
  tetto delle strutture nuove (`newStructuresCeiling`); il confronto con il cammino e con la run è in `lab/banco/run-1/consumi.md` § 7. `GeminiAiModels` non ripete mai una richiesta scaduta (può essere stata pagata); ripete solo 429/5xx.

- Testo per mondo: Genesi ~60 chiamate; poi 1 per luogo, 1-2 per individuo, ~4 per pacchetto di oggetti.
- Niente immagini (step 9): il costo dell'aspetto è testo, un programma per tipo (vedi il report 8.2B, sezione 4).
- Tick ≈ 5 ms in Node con ~100 entità (`sys.wander` il più costoso); budget di istruzioni Lua ~1.5×.
- **Il terreno in 3D e gli automi** (T459, [`docs/design/terreno-3d.md`](../design/terreno-3d.md), misurato con `lab/terreno-3d/` e `misura-frame.mjs --terreno`): a colonne col rilievo vero 2,5 ms in più a luogo e 3,5 KB, in voxel a 4 per casella 433 ms e 405 KB a luogo, il frame uguale (la GPU non vede il terreno); l'acqua a tubi virtuali a una cella per casella 0,34 ms a tick, il vento D2Q9 a una cella ogni tre caselle 0,1 ms a passo; lo stesso automa discreto in Lua 34-155 volte la tabella del kernel; `buildChunk` 7,5 ms a luogo sul thread principale (30 al p95), dal T486 in un worker (ADR-0242): il frame peggiore della mesh dei luoghi da 65 a 20 ms al caricamento a freddo, da 61 a 5,4 all'arrivo; la copia per il worker costa 0,7 ms a luogo, quasi tutto `groundAt` (1,15 µs a chiamata: `levelsOf` scorre ogni luogo caricato per sapere se il campo dei livelli è fresco).
- **Il terreno ricco** (T509, [`docs/design/terreno-ricco.md`](../design/terreno-ricco.md), misurato con `lab/terreno-ricco/` e `misura-frame.mjs --sottobosco`): la terra che si cammina è nuda al 99-100 % in ogni universo; un albero del Paesaggista 6 800-17 900 triangoli e 35-127 ms a seme, un ciuffo della copertura 150-500 triangoli e 1-2 ms; il sottobosco a istanze fino a quattro per casella (18 000 istanze, 2,9 milioni di triangoli) con una InstancedMesh per forma sulla finestra e senza ombre lascia la GPU a 2,6-3,4 ms (oggi 3,2), per luogo raddoppia le draw call, fuso in una mesh per luogo tiene 70 MB in più; un sistema Lua che porta le cose col vento costa 0,25 ms a cosa a tick, lo stesso lavoro nel kernel 6-8 µs.
- **Dove va il tempo** (T331, [`docs/design/gpu.md`](../design/gpu.md)): nel browser il frame sta in 5-8 ms su 16,7 (tick 2,6-3,5 ms, di cui Lua il 60 %; disegno 2,3-3,9 ms; GPU 2-4 ms su una RTX 2070), l'acqua non costa; nei worker l'83 % del tempo di un modello è la mesh (`meshVoxels`), non il programma, e gli edifici della corona sono i lavori più lunghi del caricamento. MarkovJunior su WebGPU non conviene ora. Si rimisura con `lab/scripts/misura-frame.mjs` e `lab/scripts/misura-mj.ts`.
- Lezione ricorrente: i modelli non contano caratteri né caselle. Il kernel ripara le forme (griglie,
  regole dei programmi, nomi nelle ricette) e posiziona le cose; si scarta solo ciò che non si capisce.
- **Una richiesta all'Ingegnere** (T777, ADR-0424; ricontata in T805, ADR-0436): il codice e una correzione, coi pesi di `forge.code` e `forge.fix` in `CALL_TOKENS` (un prompt di
  32 700 token per `forge.code`, 32 900 per `forge.fix`, con `prefix` stabile a 26 000: i 18 800 misurati nello studio del confine, § 7.3, più ciò di cui il ruolo e il riferimento dell'API sono cresciuti da allora, da
  15 976 a 60 415 caratteri con `council.ask`, l'atmosfera, le cose che restano, la politica del giorno, i pannelli, gli abiti coi bivi, la mira con la vista e le tre trappole del riferimento di T805, a 3,5 caratteri per token = +12 697 token stabili, più 560 dello schema dei pannelli e ~660 token del contesto del mondo sul seme — 2 308 caratteri, tetto 4 800 — che entra nel prompt variabile e mai in `prefix`; contati, non misurati di nuovo). Chi allunga il
  riferimento (`npm run contratto -- --riferimento`) rifà quel conto. Al 25/12/2026, da `engineerTiers`:

  | Livello | Google | a richiesta | un'ora | OpenRouter | a richiesta | un'ora |
  |---|---|---:|---:|---|---:|---:|
  | `standard` | Flash-Lite | 0,012 $ | 1,44 $ | Flash-Lite | 0,012 $ | 1,66 $ |
  | `strong` | Gemini 3.8 Flash | 0,053 $ | 1,52 $ | Sonnet 5.5 | 0,11 $ | 1,85 $ |
  | `max` | Argon | 0,32 $ | 2,06 $ | Opus 5.6 | 0,21 $ | 2,06 $ |

  Il tetto è 0,25 $ a `strong` e 0,60 $ a `max`, contato sulle chiamate vere (`EngineerRequest`). Gemini 3.8 Flash raddoppia dall'1/1/2027. Nella stima
  oraria le righe della Fucina (tipi d'abitante, cose nuove, sessioni) contano due chiamate su cinque col modello del livello.
- **Riepilogo stima oraria e consumo dichiarato**: la stima oraria della lobby e della Genesi conta il tetto; l'arricchimento della libreria ha la sua riga (ADR-0350: `ENRICHMENT_LINE`, ciò che un'ora di cammino chiede alla libreria, `HOUR.libreria` 10, entro «Contenuti nuovi all'ora» per la manopola dei luoghi, per le chiamate di un contenuto secondo `LIBRARY_MIX` e una su cinque rimandata, `LIBRARY_RESEND`; i tipi d'abitante, le cose nuove dei luoghi (`HOUR.cose`, entro `ai.maxForges`), i pacchetti e le sessioni prendono ciò che il tetto lascia, `KINDS_HOUR`, `PACKS_HOUR`, `sessionsAnHour`; da ADR-0352 i luoghi non hanno più una riga, li compone il kernel senza chiamate, e niente si conta più per luogo: gli individui di un'ora sono quelli dei personaggi dei luoghi di prima, `HOUR.individui`), provata contro un'ora del mondo rigiocata col direttore (`tests/arricchimento.test.ts`); la cache implicita misurata per modello (`IMPLICIT_CACHE`, `implicitCacheShare`; un modello non misurato 0,6) e i token di risposta del registro della run; **il consumo è sempre dichiarato** (ADR-0248): in gioco il costo dei modelli della sessione e il suo ritmo orario nel pannello `P` e nel pannello del Concilio (`Kernel.spendView`, `hourlyPace` dopo due minuti, `src/ui/spend.ts`), al master e da soli quello del mondo, agli altri il loro e le spese comuni, sul filo `MyState.spend`; solo nell'interfaccia, mai nel mondo
