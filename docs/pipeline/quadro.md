# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 1/12/2026 19:45 CET, epoca 919 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`** (epoca 913, dopo lo spegnimento delle 18:05; settimana 56 %, 5h 56 %, settimana reset 3/12 16:59 CET). Gemini/agy a 100 % fino all’8/12.
- **Rigenerazione dal seme (autore 30/11):** generatore **spento dall’autore** (1/12, crediti API Anthropic esauriti: 74,13 $ / 86,01 $ a novembre); **`orichalcum` in errore** (lock già rimosso); **`sidera` in errore** fino alle **05:22 CET** (Genesi fallita); **`aurora` in errore** fino alle **05:24 CET** (Genesi fallita, 0 % speso). Tutti con `--porta <nome>-012`.
- **Step 44 (MJ, strutture modulari e sottosuolo):** A1, catena M e catena U (incluso `T635` U3b, ADR-0321, `COMPLEX_VERSION` 7) **tutte integrate**. Manca la prova nel browser del sottosuolo dei complessi.
- **Terreno 3D e copertura (step 45):** C1-C10 e `T604` integrati; **`T481` (immergersi, ADR-0323, kernel 0.13.8, V-055) integrato** e verificato nel browser; **`T483` integrato** (1/12 19:38, l’acqua che scorre come automa `flow`, ADR-0328, kernel portato a **0.13.14** perché 0.13.13 era già di T647; verificato nel browser nel task; mancano fiumi che scendono da soli e la corrente in molti).
- **Assistente editor (A1-A6, D/T521 chiusa):** `T627` (A2) e **`T626`** (A1, `POST /api/assistant`, **ADR-0322**) integrati; `T628` (A3, allegati) integrato; `T629` (A4) da approvare, `T630`-`T631` a cascata.
- **Fasi e piattaforma:** Fase I/II in corso (`T510`-`T514` integrati); via diretta Anthropic (`T585`, `T587`) integrata; Fase IV open beta preparata (`T45f` su VM); acqua/spazio (step 37): restano `T444`, `T450`.

## Pronti e priorità

- **`T648` (nuovo, approvato, p1, claude high 5 %):** ripresa da sola dopo una caduta della rete (1/12 mattina il wifi ha fermato tutto fino alle 18): ritenta fino a ogni 30 min, task, orchestratore e generatore.
- **`T646` integrato** (1/12 08:07, `be60a7fa`, ADR-0326, kernel 0.13.12: i complessi senza interno dello Scenografo si arredano con le regole del kernel per funzione; verificato nel browser offline da soli; non provati multigiocatore e un complesso arredato davvero dallo Scenografo, che costa una `interior.design` per complesso). **`T644` integrato** (1/12 06:39, `5a4bbfa7`, kernel 0.13.11: taglio sopra la testa negli edifici dei complessi, verificato nel browser da soli; multigiocatore solo col test). **`T641` integrato** (1/12 06:05, `dcfaca24`, ADR-0324: `modalita manuale|automatica`, `lancia Txx [--rischio]`, `aspetta`; suite sul base in verifica). **`T640` integrato** (1/12 05:49, kernel 0.13.10: la generazione ripresa ricarica i luoghi fatti prima, `Kernel.reloadPlanned`; prova offline su copia di neapolis ok; `tests/coefficients.test.ts` rosso solo sotto carico, da solo verde). Restano da fare: il generico `structure` per `setting` (serve ADR, task a sé da proporre) e la rigenerazione di neapolis (crediti API, decide l’autore). `T646` e `T645` ora sbloccati da T640.
- **`T642` integrato** (1/12 07:13, ADR-0325: prova del grafo del codice fino al 22/12, sorteggio a metà dei task di codice). `pipeline.mjs grafo installa` **fatto** (1/12 18:20, sì dell’autore): graphify 0.9.110 in `H:/projects/rune-graphify/venv`.
- **`T647` e `T645` integrati** (1/12 18:39, `5d94b8de`, `3cbcafe8`): props dei complessi a posteriori, ADR-0327, kernel 0.13.13, `COMPLEX_VERSION` 8; suite 4897 verde e typecheck verde nel task; il browser di T645 non ripetuto dopo il merge (varianti vestite mai viste: neapolis non ha modelli di prop).

## Attese dall'autore

- **Generatore:** sull’abbonamento da 1/12 18:45; se l’autore ricarica i crediti API si può tornare a `api: true`.
- **Approvazioni pendenti:** `T369`, `T629` (A4 assistente editor, ora sbloccato), poi `T630`-`T631`.
- **Neapolis al centro:** segno `finito` tolto da `.pipeline/generatore.json` (1/12 19:20, sì dell’autore): dopo orichalcum il generatore riprende neapolis dal suo avanzamento e, con T640, chiede i modelli e gli interni del centro. L’autore tiene chiuso neapolis finché non finisce. Crash e «ritorni indietro» riferiti: probabilmente due processi sullo stesso universo, chiesti dettagli.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull’abbonamento (`api: false`, 1/12); ordine orichalcum (in corso) → neapolis (ripresa del centro) → sidera → aurora.
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (priorità 0 la scavalca); nessun ripiego; `fable` sospeso; `neon`/`hydrogen`/`orchestrator` su `agy` senza browser (mai architettura, kernel, sicurezza o MarkovJunior).
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).
- **T641 (modalità manuale), promessa all'autore 1/12:** si integra e si verifica la suite, ma **mai `modalita manuale` finché l'autore non riavvia la pipeline**: il processo acceso tiene il codice vecchio e non leggerebbe lo stato su disco (crederei di essere in manuale e lancerebbe da solo). Il predefinito resta automatico; gli altri comandi non cambiano.

- **Prova del grafo del codice (T642, ADR-0325): fino al 22/12/2026** metà dei task di codice, sorteggiati dal numero, parte col grafo di graphify nel worktree; `consumi.jsonl` dice chi l'aveva, `pipeline.mjs grafo` confronta. Graphify va installato fuori dal progetto (`pipeline.mjs grafo installa`): finché manca, i sorteggiati col grafo partono senza e restano fuori. Dopo il 22/12 i numeri all'autore per la decisione.

## Ultime 2 epoche

- **912-913 (claude):** T483 caduto per SSL, pipeline spenta 18:05 e riaccesa; T483 ripreso, T647 sbloccato.
- **918-919 (claude):** T648 creato (ripresa dopo la rete); T483 integrato, ADR-0327 → 0328, kernel 0.13.14.
