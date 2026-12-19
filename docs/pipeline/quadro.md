# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 19/12/2026, epoca 1174 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`** (epoca 1168): `claude` settimana **31 %**, 5h **5 %** (reset **19/12 12:00 CET**); `fable` `week (Fable)` **0 %** fino al **24/12 17:00 CET**; `neon`/Gemini 5h **100 %**, settimana 35 %; modalità **manuale** dal 17/12 14:08 CET.
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma senza lavoro: giri `voci-sole` e `mobili` chiusi su tutti gli universi (19/12); `sidera` e `orichalcum` (modelli-mancanti) a tetto fino al 24/12.
- **Catena di T659 (ADR-0342, il mondo dalla libreria): chiusa.** L1-L9, L11 e `T713` integrati. Restano regioni già viste in acqua sul bordo.
- **Step 44 (MJ, complessi e sottosuolo), Terreno 3D e acqua (step 45), Assistente editor (A1-A6), Spazio (S6):** chiusi (base verde salvo 2 rossi locali `forte-handmade`; S6 non provato su Gemini reale).
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify fino al 22/12 (`T642`). Kernel attuale: **0.14.16** (`T727`, ADR-0394).

## Pronti e priorità

- **Taglia minima abitabile (`T700` → `T717`-`T722`):** chiusa (`T717`-`T722` e `T676d` integrati).
- **Catena delle scale (`T696` + `D/fuori-griglia` A → `T723`-`T744`):** Tappa 1 (`T723`-`T727` integrati; `T728` C6 fatto, in integrazione via `T759`), Tappa 2 (`T729` C7 integrato via `T757`, ADR-0390; `T730` C8 sospeso su limite **settimanale** di `fable`), Tappe 3-5 (`T734`-`T742`), tracciati organici `field` fuori città (**`T744`** C22 dopo `T730`, `T734`, `T737`), prova pagata finale (`T743` C21).
- **Idrografia (`T698`, `T701`-`T708`):** `T701`-`T706` e `T708` integrati; resta `T707` dopo `T730`.
- **In corso (sospeso):** **`T730`** (C8, `fable`, sforzo `max`, con grafo) — 4 commit già fatti (`ec534da5`..`73c5181c`; usa ADR-0392 e 0.14.14, già presi da `T725`/`T726` (ora 0393 e 0.14.15): **rinumerare all integrazione**), fermato **dentro la verifica finale nel browser** su `reti-citta` perché `week (Fable)` è **0 %** fino al **24/12 17:00 CET**. Blocca 10 task (`T707`, `T731`-`T735`, `T737`, `T742`-`T744`). Non occupa lo slot attivo mentre è sospeso.
- **Da integrare:** **`T728`** (C6, planimetria dell Architetto, attico, balconi; browser verificato): conflitti con `T727` in `strutture-modulari.md`, `complex.ts`, `tests/aperture.test.ts`; ADR già rinumerato a 0395; **`T759`** (claude, 3 %) li risolve con kernel 0.14.17 e `COMPLEX_VERSION` 17, poi `integra T759` e `integra T728`.
- **Pronti:** `T759` (parte da sé in automatica); `claude` 5h 53 % usato, reset **19/12 22:00 CET**, settimana 22 %.
- **Integrati di recente:** `T727` (`9d7e4943`, C5, arredo per unità e zone, famiglie nelle abitazioni, ADR-0394, 0.14.16; browser su neapolis; restano: persone che non salgono ai piani, saloni grandi vuoti, schema Scenografo senza `unit`/`zone`, multigiocatore), `T726` (`24b4e30a`, porte vere dei complessi, ADR-0393, 0.14.15, V-059 chiusa; browser in due schede su neapolis; fuori: serrature, animazione anta, `world.path` attraverso le porte, blocco di ~200 porte), `T725` (`69f4a1b5`, C3, ante dalla libreria, ADR-0392, 0.14.14; browser su neapolis e aurora; restano nudi portoni del pianerottolo e porte della scala comune), `T724` (C2, ADR-0391, 0.14.13; browser su 7 complessi; restano scale interne 2 piani, latenza 2 min blocchi, rientro cose e multigiocatore), `T758` (`4f0adfb7`, `taglia-minima` sotto vite-node), `T729` via `T757` (`f6eb6c38`, ADR-0390, 0.14.12), `T714` (`ad2ca63a`, browser sottosuolo), `T756` (`73e60c5e`, 0.14.11), `T711` (`d79eec4c`, ADR-0389), `T710` (`1967ddc8`, ADR-0388), `T676d` (`e05eedaa`, 0.14.9), `T752`, `T754`, `T723` (`f60d12f4`, ADR-0386), `T708` (`53f0d0f6`, ADR-0385), `T713` (`27097450`, ADR-0384, 0.14.6), `T705` (`5af13e90`, ADR-0383, 0.14.5).

## Attese dall'autore

- **D/T730 (aperta 19/12, epoca 1165):** `fable` a 0 % settimana fino al 24/12 17:00 CET con `T730` fermo solo sulla verifica browser finale; chiesto se sbloccarlo su `claude` (Opus 5.5, 39 % settimana) via piccolo task di pipeline per spostare un run sospeso sulla stessa CLI (consiglio) o attendere il 24/12 avanzando su `T725`/`T727`.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude, 2 `agy` con `neon` a 2); **un solo Claude alla volta** (`limiti.conto.claude: 1`, salvo `p0`); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto; domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base.
- **Prova graphify (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con il grafo; poi i numeri all'autore.

## Ultime 2 epoche

- **1173 (claude):** integrato `T727` (ADR-0394, 0.14.16); lanciato `T728`.
- **1174 (claude):** `T728` fatto (browser verificato); `integra` in conflitto con `T727`, creato `T759` per risolverlo.
