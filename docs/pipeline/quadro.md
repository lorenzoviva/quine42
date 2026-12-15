# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 15/12/2026, epoca 1081 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `neon`** (epoca 1081, subentrato a `claude` senza crediti 5h): Claude/Fable 5h a 0 %, reset **17:59 CET** (settimana 65 %, reset 17/12 16:59 CET); `Gemini Models` 5h a 35 % (reset **19:33 CET**), settimana 76 % (reset 22/12).
- **Generatore (`claude`, abbonamento `api: false`):** acceso, tutti finiti (`neapolis`, `orichalcum`, `sidera`, `aurora`, `astra`, `thalassa`).
- **Catena di T659 (ADR-0342, il mondo dalla libreria): chiusa.** L1-L9 e L11 integrati (`T660`-`T669`, ADR-0344-0352, 0354); L10 non si fa; difetti corretti da `T674` (0.13.39, ADR-0355). Restano: `T713` (pianeti nelle terre comuni di astra), regioni già viste in acqua sul bordo; promesse di persone e osteria di orichalcum alla prossima corsa del direttore.
- **Step 44 (MJ, complessi e sottosuolo):** A1, M, U (`T635`), `T640`, `T644`, `T645`/`T647`, `T646`, `T650`-`T657` integrati. Restano `T714` (prova browser sottosuolo). **`T712` integrato** via `T716` (`e8164ced`, ADR-0372, kernel **0.13.54**: generico per ambientazione).
- **Terreno 3D e acqua (step 45):** C1-C10, `T604`, `T481`, `T483`, `T485` integrati. **Assistente editor (A1-A6):** chiusa (`T631`, sicurezza verde; base verde salvo 2 rossi locali `forte-handmade`). **Spazio (S6):** `T450` integrato (non provato su Gemini reale).
- **Fasi, pipeline e piattaforma:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`) e `T693` (`.pipeline/PIANO.md`) **attivi**; `T576`, `T649`, `T641`, `T642` (graphify fino al 22/12), `T369` (ADR-0336), Anthropic diretta (`T585`, `T587`) integrati. Kernel attuale: **0.13.55** (`T706`).

## Pronti e priorità

- **Finiti da integrare / in corso:** **`T702`** (`fable`, I2, sforzo max) **sospeso** per limite 5h (133 chiamate, era sull'aggiornamento di `AGENTS.md`), riprende automaticamente dopo le **18:01 CET**. **`T709`** (`neon`, commit `4b1e6b3c`, ADR-0370, 431/431 test verdi) **trattenuto prima dell'integrazione**: `generatore` è acceso e alle 08:00 CET lancerebbe subito la voce (a) `thalassa` (11 Grandi), che `D/T700` §7 propone dopo TM1; attesa decisione autore (`T709` all'integrazione prenderà ADR-0374).
- **Idrografia (catena `T698`):** **`T701` integrato** (`1b5d3d19`, ADR-0370, I1: foglio idrografico puro `hydro.ts`); **`T706` integrato** (`3c87712d`, ADR-0373, kernel **0.13.55**, I6: `universe.json → hydro` fissato alla Genesi, `HYDRO_DRY` Far West, generi `river`/`lake` e `names:waters`, foglio `0_0_0.json`, acque in atlante e grafo `GRAPH_BUILD = 7`, Narratore e NPC). Restano `T702` (sospeso), `T703`-`T705`, `T707` (aspetta anche C8), `T708` (tutti bloccati su `T702`).
- **`T676b` integrato** (`5454598e`, ADR-0371, 0.13.53: copia gratuita di un'altra taglia anche mentre lo Scultore scolpisce e offline; le cose fuori dai lotti evitano l'impronta visibile delle strutture; browser verde su orichalcum; non coperti: case delle imprese su terra libera, caselle del luogo vicino).
- **`T676c` integrato** (`5d4cb5d8`, kernel 0.13.52: `complexModuleOf` senza ripiego sul nome «aurora», quartieri dei complessi offerti al Cartografo solo a complessi accesi). **`T715`, `T699`, `T685` integrati** (`a0af606a`, 0.13.51, ADR-0369: casa comune lotti piccoli entrabile e arredata, capsule di astra da 3,6 caselle con 4 mobili; manca strato `block-quarter` stazione, case comuni vecchie da rigenerare). `T688` integrato (0.13.49, ADR-0367; rifare thalassa ~7-10,5 $, non fatto). **Modalità automatica** dal 14/12 17:14 CET.
- **Studi integrati e catene:** **`T696`** (`docs/design/catena-delle-scale.md`, C1-C21 ~135 %): 5 domande in `domande/T696.md` (risposte attese). **`T700`** (`docs/design/taglia-minima-abitabile.md`, TM1-TM6 ~20 %, assorbe `T676a`/`e`, riduce `T676b`): 7 domande in `domande/T700.md` (consigli tutti A).
- **`T695` integrato** (`2a5b5498`, 0.13.53: piazzola degli spazioporti piana, la capsula sale col suolo; browser verde su astra, Ocra Bassa → Brina 17,8 s a bordo).
- **Pronti:** tutti su `claude` (hanno verifica browser): `T676a/d` (p25/28, `a` toccato da D/T700; D/T676d chiusa: B + voci di C), `T710` (p30), `T711` (p31), `T713` (p33), `T714` (p34); al più un Claude alla volta. Nessun pronto senza browser per `agy` finché `T702` non sblocca la catena idrografia.
- **Decisioni dell'autore del 15/12 (epoca 1063):** resta un Claude alla volta (`limiti.conto.claude: 1`); riparazioni col generatore (`T709`); `T695` approvato, `T676` diviso in a-e; scartata Valmora (2D); risposte a `T696` domani sera.
- **Integrati di recente:** `T683` (`13d5cf6c`, ADR-0368, cantine 55-84 % arredate), `T690` (`53cffd9a`, 0.13.48, ADR-0366, fantasma ciano per modelli mancanti), `T689` (`03a2bb29`, 0.13.47, ADR-0365, quote piani `premises.storeyShares`), `T678` (`16a3be30`, 0.13.46, ADR-0364, mezzi per tema), `T697` (`28230401`, 0.13.45, ADR-0363, vicoli complessi liberi 0/43 chiusi), `T682` (`ca7f40cc`, 0.13.44, ADR-0362, complessi arredati tutti); `T684`, `T679`, `T686`, `T681` e prima nel diario.
- **Riparazioni approvate (via `T709`):** thalassa (stile + 11 Grandi, da coordinare con TM1), mezzi sui sei universi (`--generi rides --giro mezzi`), `orichalcum --modelli 30 --tetto 5`, `astra --rigenera oggetti --modello claude-sonnet-5-5`, `edifici-piccoli.ts --ripara` su `neapolis`.

## Attese dall'autore

- **Integrazione `T709`:** decidere se trattenerlo fino a `D/T700` §7 (consigliato), spegnere il generatore e integrarlo, o integrarlo subito (alle 07:59 CET partirebbe `(a) thalassa` prima di TM1).
- **Domande aperte:** `domande/T696.md` (5 domande, catena delle scale C1-C21) e `domande/T700.md` (7 domande, taglia minima abitabile TM1-TM6).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull'abbonamento (`api: false`, confermato 2/12 anche coi crediti API ricaricati); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (p0 la scavalca); nessun ripiego; `fable` riattivato il 3/12 per `T659`; `neon` fuori dalla prova su `agy` per programmazione e kernel senza browser (fuori sicurezza principale, studi di architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Un solo Claude (autore, 5/12 22:44 CET):** Claude e Fable condividono la sessione 5h; al più 1 task alla volta sulla famiglia Claude (claude, fable, sonnet, haiku), salvo `p0`, retto da `limiti.conto.claude: 1`. `agy`/Gemini non toccati.
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).
- **Prova del grafo del codice (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con graphify; dopo il 22/12 i numeri all'autore.

## Ultime 2 epoche

- **1080 (neon):** subentro per esaurimento 5h Claude; `T702` (`fable`) sospeso fino alle 18:01 CET; `T706` (I6, senza browser) spostato su `neon` (`extra`); `T709` trattenuto.
- **1081 (neon):** `T706` finito e integrato (`3c87712d`, ADR-0373, kernel **0.13.55**); restano tutti pronti con browser su `claude` (reset 5h **17:59 CET**, poi riprende `T702`); `T709` ancora trattenuto.
