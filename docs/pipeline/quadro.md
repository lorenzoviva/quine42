# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 20/12/2026, epoca 1177 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`** (epoca 1175): `claude` settimana **22 %** restante (reset **24/12 17:00 CET**), 5h 22 %; `fable` `week (Fable)` **0 %** fino al **24/12 17:00 CET**; Gemini 5h **100 %**, settimana 35 %; modalità **automatica** dal 19/12 12:41 CET.
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma senza lavoro: giri `voci-sole` e `mobili` chiusi su tutti gli universi (19/12); `sidera` e `orichalcum` (modelli-mancanti) a tetto fino al 24/12.
- **Catena di T659 (ADR-0342, il mondo dalla libreria): chiusa.** L1-L9, L11 e `T713` integrati. Restano regioni già viste in acqua sul bordo.
- **Step 44 (MJ, complessi e sottosuolo), Terreno 3D e acqua (step 45), Assistente editor (A1-A6), Spazio (S6):** chiusi (base verde salvo 2 rossi locali `forte-handmade`; S6 non provato su Gemini reale).
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify fino al 22/12 (`T642`). Kernel attuale: **0.14.17** (`T728` via `T759`, ADR-0395).

## Pronti e priorità

- **Taglia minima abitabile (`T700` → `T717`-`T722`):** chiusa (`T717`-`T722` e `T676d` integrati).
- **Catena delle scale (`T696` + `D/fuori-griglia` A → `T723`-`T744`):** Tappa 1 chiusa (`T723`-`T728` integrati), Tappa 2 (`T729` integrato, ADR-0390; `T730` C8 in corso su `claude`), Tappe 3-5 (`T734`-`T742`), `T744` C22 dopo `T730`, `T734`, `T737`, prova pagata finale (`T743` C21).
- **Idrografia (`T698`, `T701`-`T708`):** `T701`-`T706` e `T708` integrati; resta `T707` dopo `T730`.
- **In corso:** **`T760`** (integrare `T730`, sforzo `high`, 4 %): `T730` (C8) è `fatto` (commit `03a07a71`, browser verificato in due schede su neapolis) ma `integra` si è fermato su conflitti in `AGENTS.md`, `package.json`, `forms.ts`, `version.ts`, `universe.json`. ADR già rinumerato a **0396**; kernel da portare a **0.14.18**. Dopo `T760`: `integra T760`, poi `integra T730`; sblocca 10 task (`T707`, `T731`-`T735`, `T737`, `T742`-`T744`). Restano di T730: `grid` dal Cartografo (C10), porte verso i fronti e posti sul marciapiede (C9); griglia rada, blocchi e Far West solo nei test.
- **Da integrare:** nessuno.
- **Pronti:** `T760`; poi i 10 sbloccati da `T730`.
- **Integrati di recente:** `T728` via `T759` (`e62157f6`, C6, planimetria dell Architetto, attico, balconi praticabili, ADR-0395, 0.14.17, `COMPLEX_VERSION` 17; browser verificato prima del merge), `T727` (`9d7e4943`, C5, arredo per unità e zone, famiglie nelle abitazioni, ADR-0394, 0.14.16; browser su neapolis; restano: persone che non salgono ai piani, saloni grandi vuoti, schema Scenografo senza `unit`/`zone`, multigiocatore), `T726` (`24b4e30a`, porte vere dei complessi, ADR-0393, 0.14.15, V-059 chiusa; browser in due schede su neapolis; fuori: serrature, animazione anta, `world.path` attraverso le porte, blocco di ~200 porte), `T725` (`69f4a1b5`, C3, ante dalla libreria, ADR-0392, 0.14.14; browser su neapolis e aurora; restano nudi portoni del pianerottolo e porte della scala comune), `T724` (C2, ADR-0391, 0.14.13; browser su 7 complessi; restano scale interne 2 piani, latenza 2 min blocchi, rientro cose e multigiocatore), `T758` (`4f0adfb7`, `taglia-minima` sotto vite-node), `T729` via `T757` (`f6eb6c38`, ADR-0390, 0.14.12), `T714` (`ad2ca63a`, browser sottosuolo), `T756` (`73e60c5e`, 0.14.11), `T711` (`d79eec4c`, ADR-0389), `T710` (`1967ddc8`, ADR-0388), `T676d` (`e05eedaa`, 0.14.9), `T752`, `T754`, `T723` (`f60d12f4`, ADR-0386), `T708` (`53f0d0f6`, ADR-0385), `T713` (`27097450`, ADR-0384, 0.14.6), `T705` (`5af13e90`, ADR-0383, 0.14.5).

## Attese dall'autore

- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude, 2 `agy` con `neon` a 2); **un solo Claude alla volta** (`limiti.conto.claude: 1`, salvo `p0`); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto; domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base.
- **Prova graphify (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con il grafo; poi i numeri all'autore.

## Ultime 2 epoche

- **1176 (claude):** su richiesta dell autore `T730` spostato da `fable` a `claude` e ripreso (D/T730 chiusa).
- **1177 (claude):** `T730` fatto; `integra T730` in conflitto → `T760` (integrare, approvato).
