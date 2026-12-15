# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 15/12/2026, epoca 1084 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `neon`** (epoca 1084, subentrato a `claude` sotto il 2 %): Claude/Fable 5h al **1 %** (reset **22:59 CET**; settimana 59 %, reset 17/12 16:59 CET); `Gemini Models` 5h al **34 %** (reset **19:33 CET**; settimana 76 %, reset 22/12).
- **Generatore (`claude`, abbonamento `api: false`):** acceso (fermo finché 5h < 2 %); i sei universi finiti sul giro precedente.
- **Catena di T659 (ADR-0342, il mondo dalla libreria): chiusa.** L1-L9 e L11 integrati (`T660`-`T669`, `T674`). Restano `T713` (pianeti nelle terre comuni di `astra`) e regioni già viste in acqua sul bordo.
- **Step 44 (MJ, complessi e sottosuolo):** integrati A1, M, U (`T635`), `T640`-`T657`, `T697`, `T681`-`T683`, `T689`, `T712` (`e8164ced`, ADR-0372, 0.13.54). Restano `T710` (tasselli chiusi) e `T714` (prova browser sottosuolo).
- **Terreno 3D e acqua (step 45), Assistente editor (A1-A6), Spazio (S6):** chiusi (base verde salvo 2 rossi locali `forte-handmade`; S6 non provato su Gemini reale).
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify fino al 22/12 (`T642`). Kernel attuale: **0.13.55** (`T706`).

## Pronti e priorità

- **In corso / da integrare:** **`T702`** (`fable`, I2, sforzo max) **in corso** (ripreso alle 18:01 CET, tiene il turno browser; 5h Claude all'1 %). **`T709`** (`neon`, `4b1e6b3c`, ADR-0370 → prenderà 0374, 431/431 verdi) **trattenuto fino all'integrazione di `T717` (TM1)** (approvato da `D/T700` #7 A: le 11 Grandi di `thalassa` partono dopo TM1 per pagarle una volta sola).
- **Taglia minima abitabile (`T700`, D/T700 chiusa 15/12: 1-5 A, 6 rivista, 7 A → `T717`-`T722`):** `T676a` assorbito in `T718` (TM2), `T676e` in `T722` (TM6); `T676d` dipende da `T718` (stesso `structuresHeld`). **`T717` (TM1, `neon`, extra, 2.5 %, p2)** è **pronto subito** (sblocca `T709`, `T718`, `T721`); seguono `T718` (TM2, `claude` max 7 %, contratto 0.14), `T719` (TM3, `neon` extra 3.5 %), `T720` (TM4, `claude`), `T721` (TM5, `claude` extra 3.5 %, regola autore D6: pochi annessi di 1 vano non abitativi, aprire muro interno o terrazza), `T722` (TM6, `neon` 1.5 %).
- **Catena delle scale (`T696`, D/T696 chiusa 15/12: tutte A → `T723`-`T743`, ~135 %):** integrata con `T697`, `T681`-`T690`, `T712`, `T700` (`T717`-`T722`), `T711` e idrografia (`T701`-`T708`). Due fronti in parallelo: Tappa 1 (`T723`-`T728`, C1 dopo `T721`, punto controllo browser a fine `T724` C2) e Tappa 2 (`T729`-`T733`, C7 pronto su `fable` con raggio curva ≥ 6 e contratto `field` aperto; C8 `T730` dopo `T729`, `T702`, `T718`, punto controllo browser a fine `T730`), poi Tappe 3-5 (`T734`-`T743`).
- **Idrografia (`T698`, `T701`-`T708`):** `T701` (ADR-0370) e `T706` (ADR-0373, 0.13.55) integrati; `T702` in corso; `T703`-`T705`, `T707` (agganciato a `T702, T730`), `T708` bloccati su `T702`.
- **Altri pronti (`claude`, p30-p34):** `T710`, `T711`, `T713`, `T714` (più `T676d` p28 bloccato su `T718`). Modalità **automatica** dal 14/12 17:14 CET.
- **Integrati di recente:** `T706` (`3c87712d`, 0.13.55), `T712`/`T716` (`e8164ced`, 0.13.54), `T676b` (`5454598e`, 0.13.53), `T695` (`2a5b5498`), `T676c` (`5d4cb5d8`, 0.13.52), `T701` (`1b5d3d19`), `T685`/`T715` (`a0af606a`, 0.13.51), `T683`, `T688`, `T690`, `T689`, `T678`, `T697`, `T682`.

## Attese dall'autore

- **Domanda aperta `D/fuori-griglia` (`domande/fuori-griglia.md`):** eccezioni alla griglia (`field`) per strade maestre e ferrovie fuori città — A (consiglio: curve raggio ≥ 6 e contratto `field` pronto in C7/C15 + task dedicato dopo C8/C15), B (studio subito prima di C7), C (solo `border` con curve morbide nei nodi).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` dopo `T717` (TM1).
- **Tetti e modelli:** tetti fissi (3 Claude, 2 `agy` con `neon` a 2); **un solo Claude alla volta** (`limiti.conto.claude: 1`, salvo `p0`); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto; domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base.
- **Prova graphify (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con il grafo; poi i numeri all'autore.

## Ultime 2 epoche

- **1081 (neon):** `T706` integrato (`3c87712d`, ADR-0373, 0.13.55); `T702` ripreso alle 18:01 CET (`fable`, epoca 1083 breve su `claude`, poi 5h all'1 %).
- **1084 (neon):** chiuse `D/T696` (tutte A) e `D/T700` (1-5/7 A, 6 rivista); pianificate `T717`-`T722` (TM1-TM6; `T676a`/`e` assorbiti; `T717` pronto subito su `neon`, `T709` attende `T717`) e `T723`-`T743` (C1-C21 integrate coi task post-6/12); aperta `D/fuori-griglia`.
