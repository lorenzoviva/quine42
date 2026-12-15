# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 15/12/2026, epoca 1088 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `neon`** (epoca 1088): Claude/Fable 5h allo **0 %** (reset **22:59 CET**; settimana 59 % / Fable 52 %, reset 17/12 16:59 CET); `Gemini Models` 5h al **94 %** (reset **00:33 CET**; settimana 65 %, reset 22/12).
- **Generatore (`claude`, abbonamento `api: false`):** acceso (fermo finché 5h < 2 %); i sei universi finiti sul giro precedente; le 5 riparazioni di `T709` pronte appena entra `T745`.
- **Catena di T659 (ADR-0342, il mondo dalla libreria): chiusa.** L1-L9 e L11 integrati (`T660`-`T669`, `T674`). Restano `T713` (pianeti nelle terre comuni di `astra`) e regioni già viste in acqua sul bordo.
- **Step 44 (MJ, complessi e sottosuolo):** integrati A1, M, U (`T635`), `T640`-`T657`, `T697`, `T681`-`T683`, `T689`, `T712` (`e8164ced`, ADR-0372, 0.13.54). Restano `T710` (tasselli chiusi) e `T714` (prova browser sottosuolo).
- **Terreno 3D e acqua (step 45), Assistente editor (A1-A6), Spazio (S6):** chiusi (base verde salvo 2 rossi locali `forte-handmade`; S6 non provato su Gemini reale).
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify fino al 22/12 (`T642`). Kernel attuale: **0.13.56** (`T717`, ADR-0374).

## Pronti e priorità

- **In corso / da integrare:** **`T702`** (`fable`, I2, sforzo max, fermo per limite 5h fino alle 22:59 CET) **in corso**. **`T709`** (`neon`, `14f85c12`, ADR rinumerato a 0375) **da integrare via `T745`** (`hydrogen`, p1, stima 1 %, pronto ora) per conflitto in `lab/scripts/edifici-piccoli.ts` con `T717`.
- **Taglia minima abitabile (`T700` → `T717`-`T722`):** **`T717` (TM1) integrato** (`0.13.56`, ADR-0374). Pronti su `claude`: **`T718`** (TM2, max 7 %, contratto 0.14; assorbe `T676a`) e **`T721`** (TM5, regola autore D6). Seguono `T719` (TM3, `neon`), `T720` (TM4, `claude`), `T722` (TM6, `neon`, dopo `T709` e `T720`; assorbe `T676e`), `T676d` dopo `T718`.
- **Catena delle scale (`T696` + `D/fuori-griglia` A → `T723`-`T744`):** Tappa 1 (`T723`-`T728`, C1 dopo `T721`), Tappa 2 (`T729` C7 pronto su `fable` con raggio ≥ 6 e contratto `field`; C8 `T730` dopo `T729`, `T702`, `T718`), Tappe 3-5 (`T734`-`T742`), tracciati organici `field` fuori città (**`T744`** C22 dopo `T730`, `T734`, `T737`), prova pagata finale (`T743` C21).
- **Idrografia (`T698`, `T701`-`T708`):** `T701` (ADR-0370) e `T706` (ADR-0373) integrati; `T702` in corso; `T703`-`T705`, `T707` (su `T702, T730`), `T708` bloccati su `T702`.
- **Altri pronti (`claude`, p30-p34):** `T710`, `T711`, `T713`, `T714` (più `T729` p6 su `fable`, `T718`/`T721` su `claude`, `T745` p1 su `hydrogen`). Modalità **automatica** dal 14/12 17:14 CET.
- **Integrati di recente:** `T717` (`59774111`, 0.13.56, ADR-0374), `T706` (`3c87712d`, 0.13.55), `T712`/`T716` (`e8164ced`, 0.13.54), `T676b` (`5454598e`, 0.13.53), `T695` (`2a5b5498`), `T676c` (`5d4cb5d8`, 0.13.52).

## Attese dall'autore

- Nessuna domanda aperta urgente (`D/fuori-griglia` chiusa 15/12 con A → `T744`).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (in ingresso con `T745`, dopo `T717`).
- **Tetti e modelli:** tetti fissi (3 Claude, 2 `agy` con `neon` a 2); **un solo Claude alla volta** (`limiti.conto.claude: 1`, salvo `p0`); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto; domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base.
- **Prova graphify (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con il grafo; poi i numeri all'autore.

## Ultime 2 epoche

- **1085 (neon):** partita `T717` (TM1, `neon`); chiusa `D/fuori-griglia` (autore: A), pianificato e approvato `T744` (C22, tracciati organici `field` fuori città dopo `T730`, `T734`, `T737`, prima di `T743`).
- **1088 (neon):** finito e integrato `T717` (TM1, kernel `0.13.56`, ADR-0374), sbloccati `T718`, `T721` e `T709`; `integra T709` ha rinumerato l'ADR a 0375 e trovato un conflitto in `lab/scripts/edifici-piccoli.ts`, creato e approvato **`T745`** (`hydrogen`, p1, stima 1 %) per integrarlo.
