# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 3/12/2026 20:55 CET, epoca 972 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`** (epoca 972): finestra 5h claude avanzo ~19 % (reset 4/12 **01:19 CET**); settimana Claude ~83 % di avanzo (reset 10/12 17:00 CET).
- **Generatore (`claude`, abbonamento `api: false`):** tutti finiti (`neapolis`, `orichalcum`, `sidera`, `aurora`, `astra`, `thalassa`).
- **In corso:** nessuno. `T659` integrato (studio, ADR-0341 → **ADR-0342**, «l'IA scrive la libreria, il kernel compone il mondo»; `docs/design/mondo-dalla-libreria.md`, catena L1-L11 ≈ 44 % + L10 facoltativo 4 %, non ancora nel backlog; L1, L2, L3, L5 non dipendono dalle domande). Modalità tornata automatica alla fine di T659. Kernel **0.13.25**.
- **Step 44 (MJ, complessi e sottosuolo):** A1, M, U (`T635`), `T640`, `T644`, `T645`/`T647`, `T646`, `T650` (ADR-0335), `T651`/`T653` (ADR-0334), `T654` (arredo complessi, ADR-0337), `T656`/`T657` (ADR-0338) integrati. Resta la prova nel browser del sottosuolo; da proporre un task per il generico `structure` per `setting`.
- **Terreno 3D e acqua (step 45):** C1-C10, `T604`, `T481`, `T483`, `T485` integrati.
- **Assistente editor (A1-A6):** catena chiusa con `T631` (sicurezza verde). Suite sul base verde salvo 2 rossi locali dell'autore (`forte-handmade`).
- **Spazio (S6):** `T450` integrato (ADR-0332; non provato contro Gemini reale).
- **Fasi, pipeline e piattaforma:** `T648` (ADR-0331, sopravvivenza a rete che cade; attivo dal prossimo riavvio), `T576`, `T649` (ADR-0330), `T641` (ADR-0324), `T642` (ADR-0325, prova graphify fino al 22/12), `T369` (endpoint modelli aperti, ADR-0336, V-057 chiusa), via diretta Anthropic (`T585`, `T587`) integrati. Kernel attuale: **0.13.25** (`T245h`, ADR-0341).

## Pronti e priorità

- **In corso:** `T245i` su `claude` (lanciato 20:50 CET). **Pronto:** `T660` (L1), poi `T661` (L2), `T662` (L3), `T663` (L5) in fila per `kernel.ts`; partono quando c'è posto su `claude` (slot 1).
- **Integrati di recente:** `T245h` (kernel 0.13.25, ADR-0341; bivi del Narratore in `job.program`, del calendario e del viandante non fatti), `T658` (kernel 0.13.24), `T245g` (kernel 0.13.23, ADR-0339; non fatte prova a secco nel banco e con Gemini), `T656`/`T657` (kernel 0.13.22; non provato un mondo di molti dal vivo), `T654` (kernel 0.13.21, neapolis 0 → 51 mobili), `T369`/`T655` (kernel 0.13.20), `T650` (kernel 0.13.18).
- **Riparazioni da proporre all'autore quando opportuno:** `lab/scripts/edifici-piccoli.ts --ripara` su `neapolis`; `npm run genera -- orichalcum --modelli 30 --tetto 5` su `orichalcum`.

## Attese dall'autore

- **Catena T659:** L1, L2, L3, L5 nel backlog (T660-T663, approvati 3/12 sera); L4, L6-L11 dopo le risposte. **Domande aperte:** `D/T659` (6 domande, `domande/T659.md`, riportate in chat il 3/12 sera).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull'abbonamento (`api: false`, confermato 2/12 anche coi crediti API ricaricati); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (p0 la scavalca); nessun ripiego; `fable` riattivato il 3/12 per `T659`; `neon` fuori dalla prova su `agy` per programmazione e kernel senza browser (fuori sicurezza principale, studi di architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).
- **Prova del grafo del codice (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con graphify; dopo il 22/12 i numeri all'autore.

## Ultime 2 epoche

- **972 (claude):** dato `aspetta` su T245i (finestra); `T659` integrato (ADR-0342), domande D/T659 all'autore.
- **971 (neon):** subentro per limite 5h di `claude`/`fable` (reset 20:20 CET); `T659` riprende dopo le 20:21 CET; dato `aspetta` sulla domanda di lancio pendente per `T245i`.
