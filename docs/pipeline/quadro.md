# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 24/12/2026 alle 17:41 CET, epoca 1251 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `neon`** (subentrato alle 16:45 con `claude` sotto il 2 %): Claude `week (all models)` **100 %** e `Fable` **100 %** (reset avvenuto alle 17:00, prossimo 31/12 17:00 CET), 5h **0 %** (reset **18:00 CET**); `Gemini Models` settimana **27 %** (`neon`, reset 29/12 06:08 CET), 5h **77 %** (reset **21:13 CET**); `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: dopo il reset delle 17:00 `lancia Txx` senza `--rischio` e un solo task Claude alla volta (`limiti.conto.claude: 1`, salvo `p0`).
- **Generatore (`claude`, abbonamento `api: false`):** acceso, fermo finché Claude è sul limite 5h (18:00 CET); dopo il reset settimanale `orichalcum (giro modelli-mancanti)` ha 0 di 5 % e può ripartire da solo alle 18:00.
- **Chiusi:** catena di T659 (ADR-0342; restano regioni già viste in acqua sul bordo), step 44 e 45, assistente dell'editor (A1-A6), Spazio (S6, non provato su Gemini reale). Rossi solo locali di questo worktree, da file dell'autore: 2 `forte-handmade`, 1 `docs/.tmp` in `documenti.test.ts`. **Base `3d` temporaneamente rosso su `T787`/`T782`:** `cleanPanel` spostato in `panels.ts` e `Manifest.ui` allargato da `T782` rompono `typecheck` in `lab/banco/ingegnere/prove.ts` e `lab/scripts/ingegnere-ciclo.ts` e 8 test in `tests/banco-ingegnere.test.ts`; `T783` ha già il riallineamento in `0c1d4758`, da verificare verde alla sua chiusura.
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`), `T794` (ADR-0418: un task su Claude fermo sul limite in attesa di un comando riparte da solo) e `T799` attivi; graphify **tolto** (`T766`, ADR-0409). Kernel nel base: **0.14.49** (`T791`: ADR-0431, V-073). **Numeri già dati**: `T781` 0.14.50, 0432, V-074 (nel commit WIP `9ecac563` allarga V-060: se non prende V-074, `T783` scala); `T783` 0.14.51, 0433, V-075 (o V-074 se libera). Primi liberi: 0.14.52, ADR-0434, V-076 (o V-075). **`AGENTS.md` a 55 123 byte su 55 296 (173 liberi):** chi aggiunge sposta il «come» nei dettagli; controllare la taglia dopo ogni `integra`.

## Pronti e priorità

- **In corso:**
  - **`T783`** (`claude`, sforzo extra): fermo sul limite 5h dalle 16:58 durante le verifiche nel browser (`turno browser` occupato); riprende da solo dopo le **18:03 CET** (ADR-0418). Porta anche il riallineamento di `lab/banco/ingegnere/` a `T782`.
  - **`T781`** (`neon`, sforzo extra): ripreso alle 16:13, sta eseguendo la suite finale nel `turno test`. Aveva fuso `3d` prima di `T791` (`2a485e06`): possibili conflitti con `T791` all'integrazione.
- **Adesso:**
  - su `claude` nessun lancio fino al reset delle 18:00 (poi un solo task alla volta: finisce `T783`);
  - `T793` (`neon`, p41, 1 %) è **pronto** dopo `T791` e `neon` ha 1 posto libero (2 slot), ma ho risposto **`aspetta`**: il base `3d` è ancora rosso su `T787`/`T782` (lo sistema `T783` al rientro dopo le 18:03), `T781` tiene già `turno test`, e `T793` chiede anche `confine-censimento.mjs` «prima e dopo la catena» (Tappa A ancora in corso); si rivaluta appena chiudono `T781`/`T783`;
  - finito `T781`: `integra` (o task d'integrazione su conflitti, verificando `AGENTS.md` ≤ 55 296 e se V-074 resta libera), poi **`T803`** (`claude`, browser, p17: controlli a schermo di `T791`, `T781` e `T775`) e `T793` su `neon`;
  - se l'autore dice sì a D/T787, `approva T804 T805` e nel blocco di `T804` i numeri (0.14.52, 0434, prima V libera) e il `git merge 3d` finale; parte dopo `T783`.
- **Coda su Claude (uno alla volta dopo `T783`):** `T803`, `T743` (lungo), `T804` (se approvato, anche prima di `T743`), `T784`, `T788` (`fable`), `T778`, `T780`, `T789`, `T795`; su `neon` `T793`, `T805` (vuole `T804`) e, dopo `T743`, `T779`.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415, studio `docs/design/confine-kernel-universo.md`. **D/T768 chiusa (autore 23/12: tutto in Fase I) → catena `T771`-`T793`, tutta approvata**, più `T795` (impianti e ipogei nel Concilio, per ultimo) e `T803`. `T778` e `T779` aspettano `T743`; **`T804`, `T805` e la forma di `T788` (`fable`) aspettano D/T787**. Ruolo e riferimento dell'API dell'Ingegnere sono a 48 300 caratteri, 28 000 token a richiesta: chi li allunga rifà il conto (`T783`, `T784`, `T789` ce l'hanno nel blocco).
- **Ordine approvato dall'autore (23/12, D/dopo-T744 chiusa):** `T743` dopo il reset del 24/12 17:00 (Genesi nuove di `neapolis`, `orichalcum`, `aurora` in copia; **solo abbonamento, `--via coda`, mai le API, tetto 10 % della settimana per universo**), poi la catena dello step 46 per priorità (19-41). Dopo `T743` si dà la libreria coi treni agli universi veri: da chiedere all'autore, oggi non hanno reti.
- **Catene chiuse:** taglia minima abitabile (`T717`-`T722`, `T676d`); idrografia (`T701`-`T708`; restano riva dei laghi e chiuse); scale (`T723`-`T742`, `T744`, ADR-0390..0413; resta solo la prova `T743`).
- **Integrati di recente:** `T791` (`ceb2e64c`, 0.14.49, ADR-0431, V-073: abiti per mestiere in `world.outfits` e via del seme dei bivi in `world.forks`, `world.choose`, parità 0 differenze sulle 6 copie, ~147 µs/bivio; browser → `T803`), `T787` (`68ec6622`, banco Ingegnere: 404 prove, 3,6 $ di Google → D/T787), `T782` (`d99692f2`, 0.14.48, ADR-0430, V-072: pannelli ricchi da Lua; modelli veri → `T788`; pioggia dal chiuso → `T784`), `T792` (ADR-0429, `world.calendar`), `T775` via `T802` (ADR-0428: cose che restano e azioni di forma; due schede → `T803`), `T786` e `T774` via `T801` (ADR-0426 `council.ask`, OpenRouter non provato; ADR-0427 ora e atmosfera), `T790` (ADR-0425, `world.society`), `T777` (ADR-0424, livello Ingegnere), `T772` (ADR-0423, riprendere dal seme), `T785` (ADR-0422, registri), `T773` (ADR-0421), `T770` (ADR-0420, treno), `T771` (ADR-0417, Contratto). I precedenti: `dossier Txx`.

## Attese dall'autore

- **D/T787 (aperta il 24/12, `domande/T787.md`):** 1) correggere subito i difetti del kernel trovati dal banco e avvertire l'Ingegnere (`T804` su `claude`, `T805` su `neon`), consiglio A, sì: basta `approva T804 T805`; 2) la forma di `T788`, consiglio A: ciclo corretto solo a `max` su Opus e a `standard` su Haiku, con una prova da circa 0,30 $ su Flash-Lite; B: nessun ciclo.
- **D/T786 (aperta il 24/12, `domande/T786.md`):** 1) il testo libero dei moduli parte solo su OpenRouter a ritenzione zero, consiglio A (resta così); 2) **la chiave di OpenRouter dell'autore ha finito il limite (403): ogni chiamata su quella via fallisce**; quando la alza, un task piccolo rilancia `lab/scripts/domande-lua-prova.ts -- --via openrouter` (pochi millesimi).
- **D/tempo (aperta il 24/12, `domande/tempo-atmosferico.md`):** pioggia, neve e nebbia in un modulo del seme dopo `T784`; consiglio A (circa 4 %).
- **D/npm-test (aperta il 24/12, `domande/npm-test.md`):** `npm test` nei worktree dei task parte col vitest sbagliato e non esegue niente; consiglio A, tre righe di `package.json`; nello stesso task piccolo, l'ora giusta dei limiti di `agy`.
- **Accesso della CLI di Claude:** scade fra il 30/12 e il 02/01 (lo dice la CLI, `claude -p`, ancora così il 24/12 alle 13:30): l'autore rifà `claude auth login` prima del 30/12, se no si fermano i task su Claude e l'orchestratore. Ricordarlo finché la data non cambia.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `limiti.conto.claude: 1` e `moltiplicatoreStima: 1` restano invariati salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude con `limiti.conto.claude: 1` salvo `p0`, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza.

## Ultime 2 epoche

- **1250 (neon):** cambio epoca alle 16:45 (Claude 5h 0 %, settimana resettata alle 17:00); `T791` integrato nel base (`ceb2e64c`, 0.14.49, ADR-0431, V-073, `AGENTS.md` 55 123 B); `T793` pronto in attesa di `T781`; `T783` fermo sul limite fino alle 18:03.
- **1251 (neon):** cambio epoca per contesto alle 17:12; su 1 posto libero di `neon` risposto **`aspetta`** per `T793` (base `3d` rosso finché `T783` non chiude dopo le 18:03, `T781` ancora su `turno test`, Tappa A aperta prima del censimento finale).
