# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 16/12/2026, epoca 1115 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `neon`** (epoca 1115, `claude` esaurito sulle 5h): Claude e `fable` 5h al **0 %** (reset **00:00 CET**; settimana 26 %, week Fable 28 %, reset 17/12 17:00 CET); `Gemini Models` 5h al **99 %** (reset **03:16 CET**; settimana 40 %, reset 22/12).
- **Generatore (`claude`, abbonamento `api: false`):** acceso, fermo fino al reset 5h (00:00 CET); coda di riparazione di `T709` attiva (5 tipi + script `taglia-minima` su `thalassa`/`neapolis`/`sidera` e 6 universi rigenera modelli `taglia-minima`).
- **Catena di T659 (ADR-0342, il mondo dalla libreria): chiusa.** L1-L9 e L11 integrati (`T660`-`T669`, `T674`). `T713` integrato (`27097450`, ADR-0384, 0.14.6: fasce degli ambienti). Restano regioni già viste in acqua sul bordo.
- **Step 44 (MJ, complessi e sottosuolo):** integrati A1, M, U (`T635`), `T640`-`T657`, `T697`, `T681`-`T683`, `T689`, `T712` (`e8164ced`, ADR-0372, 0.13.54). Restano `T710` (tasselli chiusi) e `T714` (prova browser sottosuolo).
- **Terreno 3D e acqua (step 45), Assistente editor (A1-A6), Spazio (S6):** chiusi (base verde salvo 2 rossi locali `forte-handmade`; S6 non provato su Gemini reale).
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify fino al 22/12 (`T642`). Kernel attuale: **0.14.6** (`T713`; contratto 0.14 da `T718`, ADR-0377).

## Pronti e priorità

- **Base rosso → `T751` (p0, sospeso su `claude`):** dopo `T713`+`T708` kernel 0.14.6 doppio (va a 0.14.7) e `AGENTS.md` a 61 448 byte (> 60 KB); correzioni già committate, si è fermato al limite 5h di `claude` durante la suite di test finale (riprende dopo **00:01 CET**). Poi `T752` (luogo −5,−5 delle colline diviso dal fiume, regola 10). Modalità **automatica**. **`T713` integrato** (`27097450`, ADR-0384): ambienti per fascia nei mondi coi pianeti; non provati il peso nuovo delle terre comuni e la Genesi del vuoto con modelli veri. **`T747` integrato** (`187472b8`): nomi delle acque in ogni foglio idrografico; non provato l'arricchimento vero del Cartografo.
- **`T705` (I5) integrato** (`5af13e90`, ADR-0382 → **ADR-0383**, 0.14.5): corrente dei fiumi, barche basse solo sul letto profondo; non provate le cascate chiuse nelle colline su un mondo vero.
- **Taglia minima abitabile (`T700` → `T717`-`T722`):** **`T717` (TM1) e `T718` (TM2, `9793849e`, 0.14.0, ADR-0377) integrati**; **`T719` (TM3) integrato** (`0cbb57eb`, 0.14.1, ADR-0378); **`T721` (TM5) integrato** via `T748` (`dd2f8533`, 0.14.2, ADR-0380). **`T722` (TM6) integrato** via `T749` (`f3afcc14`, 0.14.3). **`T720` (TM4) integrato** via `T750` (ADR-0382). Resta `T676d`.
- **Catena delle scale (`T696` + `D/fuori-griglia` A → `T723`-`T744`):** Tappa 1 (`T723`-`T728`, C1 dopo `T721`), Tappa 2 (`T729` C7 pronto su `fable` con raggio ≥ 6 e contratto `field`; C8 `T730` dopo `T729`, `T702`, `T718`), Tappe 3-5 (`T734`-`T742`), tracciati organici `field` fuori città (**`T744`** C22 dopo `T730`, `T734`, `T737`), prova pagata finale (`T743` C21).
- **Idrografia (`T698`, `T701`-`T708`):** `T701` (ADR-0370) e `T706` (ADR-0373) integrati; **`T702` integrato** (`a7e79a74`, via `T746`, ADR-0376, 0.13.57); **`T703` (I3) integrato** (`273bf4f1`, ADR-0379, 0.14.1 come T719); **`T704` (I4) integrato** (`46db26bb`, ADR-0381, 0.14.4); **`T705` (I5) integrato** (`5af13e90`, ADR-0383, 0.14.5); **`T708` integrato** (`53f0d0f6`, ADR-0385: `--rigenera idrografia`); `T707` dopo `T730`.
- **In corso / sospesi:** `T751` (p0, `claude`, sospeso al limite 5h durante la suite finale di test, riprende dopo **00:01 CET**); `T723` (C1, `fable` max, sospeso al limite 5h, riprende dopo **00:01 CET**; stava scrivendo `tests/planimetria.test.ts`).
- **Pronti (`claude`, p28-p34):** `T676d`, `T710`, `T711`, `T714`; `T729` p6 su `fable`.
- **Integrati di recente:** `T708` (`53f0d0f6`, ADR-0385), `T713` (`27097450`, ADR-0384, 0.14.6), `T747` (`187472b8`), `T705` (`5af13e90`, ADR-0383, 0.14.5), `T720` via `T750` (`39ee0821`, ADR-0382), `T704` (`46db26bb`, ADR-0381, 0.14.4), `T722` via `T749` (`f3afcc14`, 0.14.3), `T721` via `T748` (`dd2f8533`, 0.14.2, ADR-0380), `T703` (`273bf4f1`, ADR-0379), `T719` (`0cbb57eb`, 0.14.1), `T718` (`9793849e`, 0.14.0), `T702` (`a7e79a74`) via `T746` (`d88a5fbb`, 0.13.57), `T709` (`8b468cdb`, ADR-0375) via `T745` (`c7a8babf`), `T717` (`59774111`, 0.13.56, ADR-0374), `T706` (`3c87712d`, 0.13.55), `T712`/`T716` (`e8164ced`, 0.13.54), `T676b` (`5454598e`, 0.13.53).

## Attese dall'autore

- Nessuna domanda aperta urgente (`D/fuori-griglia` chiusa 15/12 con A → `T744`).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude, 2 `agy` con `neon` a 2); **un solo Claude alla volta** (`limiti.conto.claude: 1`, salvo `p0`); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto; domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base.
- **Prova graphify (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con il grafo; poi i numeri all'autore.

## Ultime 2 epoche

- **1113–1114 (claude → neon):** partiti `T723` (`fable`) e `T751` (`claude`, p0); passaggio su `neon` per `claude` sotto il 2 %; `T723` sospeso al limite 5h di `fable` (riprende dopo 00:01 CET).
- **1115 (neon):** `T751` sospeso al limite 5h di `claude` (0 %, reset 00:00 CET) durante la suite di test finale; entrambi riprendono dopo 00:01 CET.
