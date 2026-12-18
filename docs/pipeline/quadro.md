# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 18/12/2026, epoca 1163 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `neon`** (epoca 1163, subentrato per `claude` sotto il 2 % 5h: `claude` 5h 1 %, `fable` 5h 0 %, reset **19/12 02:00 CET**; settimana `claude` 48 %, `week (Fable)` 13 %, reset 24/12 17:00 CET; `neon` settimana 36 %, 5h 99 %, reset 5h **19/12 02:00 CET**; modalità **manuale** dal 17/12 14:08 CET).
- **Generatore (`claude`, abbonamento `api: false`):** acceso, in corso su `sidera` (`rigenera libreria`, giro `voci-sole`, 8 % su 10 %). Chiusi `orichalcum` (9/10 %) e `aurora` (4/10 %) del giro `voci-sole`; restano `neapolis`, `astra`, `thalassa` (`voci-sole`) e i 6 universi di `mobili`.
- **Catena di T659 (ADR-0342, il mondo dalla libreria): chiusa.** L1-L9 e L11 integrati (`T660`-`T669`, `T674`). `T713` integrato (`27097450`, ADR-0384, 0.14.6: fasce degli ambienti). Restano regioni già viste in acqua sul bordo.
- **Step 44 (MJ, complessi e sottosuolo):** integrati A1, M, U (`T635`), `T640`-`T657`, `T697`, `T681`-`T683`, `T689`, `T712` (`e8164ced`, ADR-0372, 0.13.54), `T710` (`1967ddc8`, ADR-0388, varchi a 14 voxel). `T714` integrato (`ad2ca63a`, prova browser del sottosuolo: raggiungibile in 6 complessi su 7, kernel invariato). Step chiuso salvo le proposte di T714.
- **Terreno 3D e acqua (step 45), Assistente editor (A1-A6), Spazio (S6):** chiusi (base verde salvo 2 rossi locali `forte-handmade`; S6 non provato su Gemini reale).
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify fino al 22/12 (`T642`). Kernel attuale: **0.14.13** (0.14.13 a `T724`, 0.14.10 a `T710`, 0.14.11 a `T711` via `T756`, 0.14.12 a `T729` via `T757`; contratto 0.14 da `T718`, ADR-0377).

## Pronti e priorità

- **Base:** **`T676d` integrato** (`e05eedaa`, ADR-0387, 0.14.9: meno ripetizione delle strutture entro 3 luoghi; sei voci `voci-sole` nel generatore; non provato online né in multigiocatore); `T752` integrato (`12fb7deb`, kernel invariato 0.14.8: il luogo −5,−5 delle colline sono Rovine, corretta la misura); `T754` integrato. **`T713` integrato** (`27097450`, ADR-0384): non provati peso terre comuni e Genesi vuoto su modelli veri. **`T747` integrato** (`187472b8`): non provato arricchimento Cartografo. **`T705` (I5) integrato** (`5af13e90`, ADR-0383, 0.14.5): non provate cascate chiuse colline su mondo vero.
- **Taglia minima abitabile (`T700` → `T717`-`T722`):** **`T717` (TM1) e `T718` (TM2, `9793849e`, 0.14.0, ADR-0377) integrati**; **`T719` (TM3) integrato** (`0cbb57eb`, 0.14.1, ADR-0378); **`T721` (TM5) integrato** via `T748` (`dd2f8533`, 0.14.2, ADR-0380). **`T722` (TM6) integrato** via `T749` (`f3afcc14`, 0.14.3). **`T720` (TM4) integrato** via `T750` (ADR-0382). Chiusa (`T676d` integrato).
- **Catena delle scale (`T696` + `D/fuori-griglia` A → `T723`-`T744`):** Tappa 1 (`T723`-`T724` integrati; `T725` C3 e `T727` C5 pronti), Tappa 2 (`T729` C7 integrato via `T757`, ADR-0390; `T730` C8 in corso, sospeso su limite 5h), Tappe 3-5 (`T734`-`T742`), tracciati organici `field` fuori città (**`T744`** C22 dopo `T730`, `T734`, `T737`), prova pagata finale (`T743` C21).
- **Idrografia (`T698`, `T701`-`T708`):** `T701` (ADR-0370) e `T706` (ADR-0373) integrati; **`T702` integrato** (`a7e79a74`, via `T746`, ADR-0376, 0.13.57); **`T703` (I3) integrato** (`273bf4f1`, ADR-0379, 0.14.1 come T719); **`T704` (I4) integrato** (`46db26bb`, ADR-0381, 0.14.4); **`T705` (I5) integrato** (`5af13e90`, ADR-0383, 0.14.5); **`T708` integrato** (`53f0d0f6`, ADR-0385: `--rigenera idrografia`); `T707` dopo `T730`.
- **In corso:** `T730` (C8, `fable`, sforzo `max`, con grafo) — sospeso su limite 5h di `fable`, riprende dopo **19/12 02:01 CET**.
- **Da integrare:** nessuno.
- **Pronti:** `T725` (C3, `claude`, `extra`, 6 %, p8), `T727` (C5, `claude`, `high`, 5 %, p9) — sbloccati da `T724`, in attesa dello slot unico Claude (`T730` in corso) e del reset 5h (**19/12 02:00 CET**).
- **Integrati di recente:** `T724` (C2, ADR-0391, 0.14.13: il set veste la planimetria, collaudo per piano, rientro sicuro; browser verificato su 7 complessi; mancano abitazioni su due piani con scala interna, latenza 2 min dei blocchi, non provati rientro delle cose e multigiocatore), `T758` (`4f0adfb7`, `taglia-minima` parte sotto vite-node: le riparazioni del generatore su thalassa, neapolis, sidera ripartono al prossimo giro), `T729` via `T757` (`f6eb6c38`, ADR-0390, 0.14.12: reti del mondo sui confini, `worldnet.ts`, niente nel gioco), `T714` (`ad2ca63a`, sottosuolo provato a piedi; proposte: viandante coperto nelle gallerie strette, luci del sottosuolo, arredo cripte), `T756` (`73e60c5e`, 0.14.11), `T711` (`d79eec4c`, ADR-0389: mobili per funzione e genere `furniture`; tavolo e sedia nelle cucine 0 → 3 su 11; browser verificato; sei voci del generatore non eseguite; non provati Narratore e Scultore veri), `T710` (`1967ddc8`, ADR-0388; resta: persone 0,35 non salgono rampe di trombe e sottosuolo, bocca larga quanto una strada di un vano), `T676d` (`e05eedaa`, 0.14.9), `T752` (`12fb7deb`), `T754` (premises.storeyShares ai client, test client=server; browser non necessario), `T753` (`7fb22676`, 0.14.8), `T723` (`f60d12f4`, ADR-0386), `T751` (`e02efeba`, 0.14.7), `T708` (`53f0d0f6`, ADR-0385), `T713` (`27097450`, ADR-0384, 0.14.6), `T747` (`187472b8`), `T705` (`5af13e90`, ADR-0383, 0.14.5), `T720` via `T750` (`39ee0821`, ADR-0382), `T704` (`46db26bb`, ADR-0381, 0.14.4), `T722` via `T749` (`f3afcc14`, 0.14.3), `T721` via `T748` (`dd2f8533`, 0.14.2, ADR-0380), `T703` (`273bf4f1`, ADR-0379), `T719` (`0cbb57eb`, 0.14.1), `T718` (`9793849e`, 0.14.0), `T702` (`a7e79a74`) via `T746` (`d88a5fbb`, 0.13.57), `T709` (`8b468cdb`, ADR-0375) via `T745` (`c7a8babf`), `T717` (`59774111`, 0.13.56, ADR-0374), `T706` (`3c87712d`, 0.13.55), `T712`/`T716` (`e8164ced`, 0.13.54), `T676b` (`5454598e`, 0.13.53).

## Attese dall'autore

- Nessuna domanda aperta urgente (`D/fuori-griglia` chiusa 15/12 con A → `T744`).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude, 2 `agy` con `neon` a 2); **un solo Claude alla volta** (`limiti.conto.claude: 1`, salvo `p0`); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto; domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base.
- **Prova graphify (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con il grafo; poi i numeri all'autore.

## Ultime 2 epoche

- **1162 (claude):** lanciato `T730` (C8) su `fable` con `lancia T730 --rischio` dopo correzione dell'autore sulle unità di stima (% settimana, non 5h).
- **1163 (neon):** subentrato per `claude` sotto il 2 % 5h; `aurora` chiuso sul generatore (`voci-sole`, +3 %), avviato `sidera` (8/10 %); `T730` sospeso su limite 5h di `fable`, riprende dopo **19/12 02:01 CET**.
