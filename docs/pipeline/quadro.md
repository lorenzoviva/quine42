# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 2/12/2026 23:49 CET, epoca 961 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `neon`** (epoca 961, subentrato perché `claude` è sotto il 2 %): `claude` 5h 0 % (reset 3/12 00:00 CET), settimana 1 % (`all models` 12 %, reset 3/12 17:00 CET); `agy` settimana 85 % (reset 9/12 03:03 CET), 5h 99 % (reset 2/12 23:49 CET).
- **Generatore (`claude`, abbonamento `api: false`):** `neapolis`, `orichalcum`, `sidera`, `aurora` e `astra` finiti; ora su `thalassa` (pirati, tetto 10 % settimana, fermo finché `claude` riparte alle 00:00 CET).
- **In corso:** `T658` (lag nei tre universi: fermi 1-6 s sulle forme, viandante che si muove da solo; `claude`, sforzo extra, p1, browser) lanciato alle 23:40 CET, in pausa per limite 5h di `claude`, riprende dopo le 00:01 CET.
- **Step 44 (MJ, complessi e sottosuolo):** A1, M, U (`T635`), `T640`, `T644`, `T645`/`T647`, `T646`, `T650` (ADR-0335), `T651`/`T653` (ADR-0334), `T654` (arredo complessi, ADR-0337), `T656`/`T657` (ADR-0338) integrati. Resta la prova nel browser del sottosuolo; da proporre un task per il generico `structure` per `setting`.
- **Terreno 3D e acqua (step 45):** C1-C10, `T604`, `T481`, `T483`, `T485` integrati.
- **Assistente editor (A1-A6):** catena chiusa con `T631` (sicurezza verde). Suite sul base verde salvo 2 rossi locali dell'autore (`forte-handmade`).
- **Spazio (S6):** `T450` integrato (ADR-0332; non provato contro Gemini reale).
- **Fasi, pipeline e piattaforma:** `T648` (ADR-0331, sopravvivenza a rete che cade; attivo dal prossimo riavvio), `T576`, `T649` (ADR-0330), `T641` (ADR-0324), `T642` (ADR-0325, prova graphify fino al 22/12), `T369` (endpoint modelli aperti, ADR-0336, V-057 chiusa), via diretta Anthropic (`T585`, `T587`) integrati. Kernel attuale: **0.13.23** (`T245g`, ADR-0339).

## Pronti e priorità

- **Pronti (tutti su `claude`, aspettano il reset 5h alle 00:00 CET):**
  - `T659` (studio «l'IA scrive la libreria, il kernel compone il mondo», sforzo extra, 6 %, p2, no browser; con la possibilità di proporre alternative alla sostituzione per i luoghi promessi).
  - `T245h` (i bivi degli NPC, step 39, sforzo high, 5 %, p90, browser → sblocca `T245i`).
- **Integrati di recente:** `T245g` (kernel 0.13.23, ADR-0339; non fatte prova a secco nel banco e con Gemini), `T656`/`T657` (kernel 0.13.22; non provato un mondo di molti dal vivo), `T654` (kernel 0.13.21, neapolis 0 → 51 mobili), `T369`/`T655` (kernel 0.13.20), `T650` (kernel 0.13.18).
- **Riparazioni da proporre all'autore quando opportuno:** `lab/scripts/edifici-piccoli.ts --ripara` su `neapolis`; `npm run genera -- orichalcum --modelli 30 --tetto 5` su `orichalcum`.

## Attese dall'autore

- **Approvazioni pendenti:** nessuna. **Domande aperte:** nessuna (`D/offline` e `D/pregenera` chiuse il 2/12 sera → `T659`).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull'abbonamento (`api: false`, confermato 2/12 anche coi crediti API ricaricati); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (p0 la scavalca); nessun ripiego; `fable` sospeso; `neon` fuori dalla prova su `agy` per programmazione e kernel senza browser (fuori sicurezza principale, studi di architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).
- **T641 (modalità manuale), promessa 1/12:** mai `modalita manuale` finché l'autore non riavvia la pipeline (il processo acceso ha il codice vecchio).
- **Prova del grafo del codice (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con graphify; dopo il 22/12 i numeri all'autore.

## Ultime 2 epoche

- **961 (neon):** `astra` finito, `thalassa` avviato; `T658` lanciato e in pausa per limite 5h di `claude` (riprende dopo le 00:01 CET). Nessuno spostamento su `neon` (tutti i pronti chiedono `claude`).
- **960 (claude):** `aurora` finito, `astra` avviato; aggiornato `T659` con la possibilità di proporre alternative alla sostituzione per i luoghi promessi.
