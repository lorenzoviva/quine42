# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 19/12/2026, epoca 1165 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `neon`** (epoca 1165, subentrato dopo breve epoca 1164 su `claude` per `claude` sotto il 2 % 5h): `claude` settimana **39 %**, 5h **0 %** (reset **19/12 07:00 CET**); `fable` `week (Fable)` **0 %** fino al **24/12 17:00 CET**, 5h **0 %**; `neon` settimana **36 %** (reset 22/12 06:08 CET), 5h **100 %** (reset **19/12 09:37 CET**); modalità **manuale** dal 17/12 14:08 CET.
- **Generatore (`claude`, abbonamento `api: false`):** acceso, fermo per finestra 5h di `claude` (riprende alle 07:00 CET). `taglia-minima` riparazioni finite (`thalassa`, `neapolis`, `sidera`). Giro `voci-sole`: chiusi `orichalcum` (9/10 %), `aurora` (4/10 %) e `sidera` (tetto **10/10 %** fino al 24/12 17:00 CET); in corso `neapolis` (**9/10 %**, fermato su 5h); restano `astra`, `thalassa` (`voci-sole`) e i 6 universi di `mobili`.
- **Catena di T659 (ADR-0342, il mondo dalla libreria): chiusa.** L1-L9, L11 e `T713` integrati. Restano regioni già viste in acqua sul bordo.
- **Step 44 (MJ, complessi e sottosuolo), Terreno 3D e acqua (step 45), Assistente editor (A1-A6), Spazio (S6):** chiusi (base verde salvo 2 rossi locali `forte-handmade`; S6 non provato su Gemini reale).
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify fino al 22/12 (`T642`). Kernel attuale: **0.14.13** (`T724`, ADR-0391; contratto 0.14 da `T718`, ADR-0377).

## Pronti e priorità

- **Taglia minima abitabile (`T700` → `T717`-`T722`):** chiusa (`T717`-`T722` e `T676d` integrati).
- **Catena delle scale (`T696` + `D/fuori-griglia` A → `T723`-`T744`):** Tappa 1 (`T723`-`T724` integrati; `T725` C3 e `T727` C5 pronti), Tappa 2 (`T729` C7 integrato via `T757`, ADR-0390; `T730` C8 sospeso su limite **settimanale** di `fable`), Tappe 3-5 (`T734`-`T742`), tracciati organici `field` fuori città (**`T744`** C22 dopo `T730`, `T734`, `T737`), prova pagata finale (`T743` C21).
- **Idrografia (`T698`, `T701`-`T708`):** `T701`-`T706` e `T708` integrati; resta `T707` dopo `T730`.
- **In corso (sospeso):** **`T730`** (C8, `fable`, sforzo `max`, con grafo) — 4 commit già fatti (`ec534da5`..`73c5181c`, ADR-0392, kernel 0.14.14), fermato **dentro la verifica finale nel browser** su `reti-citta` perché `week (Fable)` è **0 %** fino al **24/12 17:00 CET**. Blocca 10 task (`T707`, `T731`-`T735`, `T737`, `T742`-`T744`). Non occupa lo slot attivo mentre è sospeso.
- **Da integrare:** nessuno.
- **Pronti:** `T725` (C3, `claude`, `extra`, 6 %, p8), `T727` (C5, `claude`, `high`, 5 %, p9) — sbloccati da `T724`, in attesa del reset 5h di `claude` (**19/12 07:00 CET**).
- **Integrati di recente:** `T724` (C2, ADR-0391, 0.14.13; browser su 7 complessi; restano scale interne 2 piani, latenza 2 min blocchi, rientro cose e multigiocatore), `T758` (`4f0adfb7`, `taglia-minima` sotto vite-node), `T729` via `T757` (`f6eb6c38`, ADR-0390, 0.14.12), `T714` (`ad2ca63a`, browser sottosuolo), `T756` (`73e60c5e`, 0.14.11), `T711` (`d79eec4c`, ADR-0389), `T710` (`1967ddc8`, ADR-0388), `T676d` (`e05eedaa`, 0.14.9), `T752`, `T754`, `T723` (`f60d12f4`, ADR-0386), `T708` (`53f0d0f6`, ADR-0385), `T713` (`27097450`, ADR-0384, 0.14.6), `T705` (`5af13e90`, ADR-0383, 0.14.5).

## Attese dall'autore

- **D/T730 (aperta 19/12, epoca 1165):** `fable` a 0 % settimana fino al 24/12 17:00 CET con `T730` fermo solo sulla verifica browser finale; chiesto se sbloccarlo su `claude` (Opus 5.5, 39 % settimana) via piccolo task di pipeline per spostare un run sospeso sulla stessa CLI (consiglio) o attendere il 24/12 avanzando su `T725`/`T727`.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude, 2 `agy` con `neon` a 2); **un solo Claude alla volta** (`limiti.conto.claude: 1`, salvo `p0`); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto; domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base.
- **Prova graphify (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con il grafo; poi i numeri all'autore.

## Ultime 2 epoche

- **1164 (claude):** breve passaggio al ritorno della finestra 5h; `T730` ripreso su `fable`, generatore ha portato `sidera` al tetto (10/10 %) e avviato `neapolis` (`voci-sole`).
- **1165 (neon):** subentrato per `claude` < 2 % 5h (`neapolis` fermato a 9/10 %, reset 5h **19/12 07:00 CET**); `T730` fermato dentro la verifica browser per esaurimento **settimanale** di `fable` (0 % fino al **24/12 17:00 CET**); chiesta decisione all'autore su come chiudere `T730` su `claude`.
