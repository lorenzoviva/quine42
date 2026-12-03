# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 3/12/2026 18:55 CET, epoca 971 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `neon`** (epoca 971): `claude` e `fable` al limite della finestra 5h (3 % residuo, reset 3/12 **20:20 CET**, riprendono dopo **20:21 CET**); settimana Claude 94 % (Fable 91 %, reset 10/12 17:00 CET); `Gemini Models` 5h 96 % (reset 3/12 22:37 CET), settimana 84 %.
- **Generatore (`claude`, abbonamento `api: false`):** tutti finiti (`neapolis`, `orichalcum`, `sidera`, `aurora`, `astra`, `thalassa`).
- **In corso:** `T659` su `fable` (sforzo max), in modalità manuale (automatica alla fine di `T659`), fermo per limite 5h fino alle **20:21 CET** (riprende da solo). `T245h` integrato (kernel **0.13.25**, ADR-0341, bivi degli NPC; sblocca `T245i`). Prima: `T658` integrato (kernel **0.13.24**, ADR-0340, V-058): processo delle forme accanto al mondo, fermi da 28/120 s a 0 in neapolis e da uno ogni 2–3 s a 0 in orichalcum; restano un fermo di 1,1 s all'apertura, il blocco a 50–60 s alla prima apertura, il tick di sidera a 19 ms (`sys.physics`). Suite intera non rilanciata dopo la correzione del catalogo V-058.
- **Step 44 (MJ, complessi e sottosuolo):** A1, M, U (`T635`), `T640`, `T644`, `T645`/`T647`, `T646`, `T650` (ADR-0335), `T651`/`T653` (ADR-0334), `T654` (arredo complessi, ADR-0337), `T656`/`T657` (ADR-0338) integrati. Resta la prova nel browser del sottosuolo; da proporre un task per il generico `structure` per `setting`.
- **Terreno 3D e acqua (step 45):** C1-C10, `T604`, `T481`, `T483`, `T485` integrati.
- **Assistente editor (A1-A6):** catena chiusa con `T631` (sicurezza verde). Suite sul base verde salvo 2 rossi locali dell'autore (`forte-handmade`).
- **Spazio (S6):** `T450` integrato (ADR-0332; non provato contro Gemini reale).
- **Fasi, pipeline e piattaforma:** `T648` (ADR-0331, sopravvivenza a rete che cade; attivo dal prossimo riavvio), `T576`, `T649` (ADR-0330), `T641` (ADR-0324), `T642` (ADR-0325, prova graphify fino al 22/12), `T369` (endpoint modelli aperti, ADR-0336, V-057 chiusa), via diretta Anthropic (`T585`, `T587`) integrati. Kernel attuale: **0.13.25** (`T245h`, ADR-0341).

## Pronti e priorità

- **Pronti:** `T245i` su `claude` (sbloccato da `T245h`; dato `aspetta` in manuale in attesa di `T659` e del reset 5h delle 20:20 CET).
- **Integrati di recente:** `T245h` (kernel 0.13.25, ADR-0341; bivi del Narratore in `job.program`, del calendario e del viandante non fatti), `T658` (kernel 0.13.24), `T245g` (kernel 0.13.23, ADR-0339; non fatte prova a secco nel banco e con Gemini), `T656`/`T657` (kernel 0.13.22; non provato un mondo di molti dal vivo), `T654` (kernel 0.13.21, neapolis 0 → 51 mobili), `T369`/`T655` (kernel 0.13.20), `T650` (kernel 0.13.18).
- **Riparazioni da proporre all'autore quando opportuno:** `lab/scripts/edifici-piccoli.ts --ripara` su `neapolis`; `npm run genera -- orichalcum --modelli 30 --tetto 5` su `orichalcum`.

## Attese dall'autore

- **Approvazioni pendenti:** nessuna. **Domande aperte:** nessuna (`D/offline` e `D/pregenera` chiuse il 2/12 sera → `T659`).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull'abbonamento (`api: false`, confermato 2/12 anche coi crediti API ricaricati); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (p0 la scavalca); nessun ripiego; `fable` riattivato il 3/12 per `T659`; `neon` fuori dalla prova su `agy` per programmazione e kernel senza browser (fuori sicurezza principale, studi di architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).
- **Prova del grafo del codice (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con graphify; dopo il 22/12 i numeri all'autore.

## Ultime 2 epoche

- **971 (neon):** subentro per limite 5h di `claude`/`fable` (reset 20:20 CET); `T659` riprende dopo le 20:21 CET; dato `aspetta` sulla domanda di lancio pendente per `T245i`.
- **968-970 (claude):** `T245h` integrato (kernel 0.13.25); manuale per `T659` su `fable` (riattivato), `T245i` in attesa.
