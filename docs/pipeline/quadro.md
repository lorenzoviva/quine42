# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 20/12/2026, epoca 1184 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`** (epoca 1178): `claude` settimana **9 %** restante (esaurimento previsto 20/12 ~17:44 CET, reset **24/12 17:00 CET**), 5h 46 % (reset 20/12 13:00 CET); `fable` `week (Fable)` **0 %** fino al **24/12 17:00 CET**; Gemini 5h **100 %**, settimana 35 %; modalità **automatica** dal 19/12 12:41 CET.
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma senza lavoro: giri `voci-sole` e `mobili` chiusi su tutti gli universi (19/12); `sidera` e `orichalcum` (modelli-mancanti) a tetto fino al 24/12.
- **Catena di T659 (ADR-0342, il mondo dalla libreria): chiusa.** L1-L9, L11 e `T713` integrati. Restano regioni già viste in acqua sul bordo.
- **Step 44 (MJ, complessi e sottosuolo), Terreno 3D e acqua (step 45), Assistente editor (A1-A6), Spazio (S6):** chiusi (base verde salvo 2 rossi locali `forte-handmade`; S6 non provato su Gemini reale).
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify fino al 22/12 (`T642`). Kernel attuale: **0.14.23** (`T741`, ADR-0401). **`AGENTS.md` a 87 byte dal tetto di 60 KB**: chi aggiunge deve spostare il «come» nei dettagli.

## Pronti e priorità

- **Taglia minima abitabile (`T700` → `T717`-`T722`):** chiusa (`T717`-`T722` e `T676d` integrati).
- **Catena delle scale (`T696` + `D/fuori-griglia` A → `T723`-`T744`):** Tappa 1 chiusa (`T723`-`T728` integrati), Tappa 2 (`T729`, `T730` integrati, ADR-0390, 0396; `T731`-`T733` C9-C11), Tappe 3-5 (`T734`, `T741` integrati, ADR-0400, 0401; `T735`-`T742`), `T744` C22 dopo `T730`, `T734`, `T737`, prova pagata finale (`T743` C21).
- **Idrografia (`T698`, `T701`-`T708`):** chiusa (`T701`-`T708` integrati); restano riva dei laghi e chiuse (C19); darsena fatta da `T741`.
- **In corso:** nessuno. **Prossimo:** il primo dei pronti su `claude` (automatico). Restano di T730: `grid` dal Cartografo (C10), porte verso i fronti (C9).
- **Da integrare:** nessuno.
- **Pronti:** `T733`, `T735`, `T742` su `claude`; `T737` su `fable` (fermo fino al 24/12).
- **Integrati di recente:** `T741` (`4f0fd03a`, C19 canali: darsena dove il terreno sale, ponte alto nei nodi, banchine sopra l'acqua, bitte `canal.bollard`, ADR-0401, 0.14.23; browser su `canali-colline`; mancano chiuse, canale minore sotto le vie senza opera, bitte usate da qualcuno; non provati multigiocatore e darsena dall'alto), `T734` (`22db97bd`, C12, opere delle reti: viadotti, gallerie coperte, ponte alto, fisica a due piani, ADR-0400, 0.14.22; browser sul Far West; mancano set delle opere, persone sulle opere, quarta via posata (C11); non provati barca vera sotto il ponte alto e multigiocatore), `T762` + `T761` + `T731` (`487d93c8`, C9: posti della riva = posti delle sedi, `world.net_spots` anche sul marciapiede, ADR-0399, 0.14.21; non provati `net_spots` in un modulo Lua vero e nel browser), `T732` (`299182d2`, C10 parziale: Genesi delle reti per ambientazione, `library.net`, incarico `net` del Referente, `--rigenera reti`, primitive Lua `world.net_*`, ADR-0398, 0.14.20, V-060 chiusa; `net_ask` registra e non posa (C11); non provati viaggio in molti e nel ciclo completo), `T707` (`c9638ba4`, I7, ponti sui fronti, riva come sede, posti della riva, presa dei canali, ADR-0397, 0.14.19; browser sulle colline di prova; non provati multigiocatore e Far West), `T730` via `T760` (`04df3c58`, C8, sede delle reti nei luoghi, distretto, fronti, ADR-0396, 0.14.18; browser in due schede su neapolis), `T728` via `T759` (`e62157f6`, C6, planimetria dell Architetto, attico, balconi praticabili, ADR-0395, 0.14.17, `COMPLEX_VERSION` 17; browser verificato prima del merge), `T727` (`9d7e4943`, C5, arredo per unità e zone, famiglie nelle abitazioni, ADR-0394, 0.14.16; browser su neapolis; restano: persone che non salgono ai piani, saloni grandi vuoti, schema Scenografo senza `unit`/`zone`, multigiocatore), `T726` (`24b4e30a`, porte vere dei complessi, ADR-0393, 0.14.15, V-059 chiusa; browser in due schede su neapolis; fuori: serrature, animazione anta, `world.path` attraverso le porte, blocco di ~200 porte), `T725` (`69f4a1b5`, C3, ante dalla libreria, ADR-0392, 0.14.14; browser su neapolis e aurora; restano nudi portoni del pianerottolo e porte della scala comune), `T724` (C2, ADR-0391, 0.14.13; browser su 7 complessi; restano scale interne 2 piani, latenza 2 min blocchi, rientro cose e multigiocatore), `T758` (`4f0adfb7`, `taglia-minima` sotto vite-node), `T729` via `T757` (`f6eb6c38`, ADR-0390, 0.14.12), `T714` (`ad2ca63a`, browser sottosuolo), `T756` (`73e60c5e`, 0.14.11), `T711` (`d79eec4c`, ADR-0389), `T710` (`1967ddc8`, ADR-0388), `T676d` (`e05eedaa`, 0.14.9), `T752`, `T754`, `T723` (`f60d12f4`, ADR-0386), `T708` (`53f0d0f6`, ADR-0385), `T713` (`27097450`, ADR-0384, 0.14.6), `T705` (`5af13e90`, ADR-0383, 0.14.5).

## Attese dall'autore

- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude, 2 `agy` con `neon` a 2); **un solo Claude alla volta** (`limiti.conto.claude: 1`, salvo `p0`); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto; domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base.
- **Prova graphify (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con il grafo; poi i numeri all'autore.

## Ultime 2 epoche

- **1183 (claude):** `T734` fatto (sforzo max, browser verificato) e integrato (0.14.22, ADR-0400).
- **1184 (claude):** `T741` fatto (browser verificato) e integrato (0.14.23, ADR-0401).
