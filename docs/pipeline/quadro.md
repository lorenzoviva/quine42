# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 26/12/2026 alle 01:08 CET, epoca 1271 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`**: Claude `week (all models)` **79 %** (reset 31/12 17:00 CET), 5h **98 %** alle 00:54 (reset **05:00 CET**); `Gemini Models` settimana **42 %** (reset 29/12 06:08 CET) e 5h **72 %** (reset **03:27 CET**); `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: **due task su Claude insieme, con parsimonia** («Regole attive»).
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma fermo, la sua lista è finita; `orichalcum (giro modelli-mancanti)` è al tetto del 5 % fino al 31/12 17:00 CET.
- **Base `3d`:** kernel **0.14.58** (`T784`, ADR-0439, V-077); suite intera verde nel suo ramo dopo la fusione con `T816` (6 452 test). Il ramo di `T743` ha già dentro `T784` ed è a 0.14.59 con ADR-0440: la sua suite prova l'unione. Dopo di lui primi liberi **ADR-0441**, **V-078**. Rossi solo locali di questo worktree, da file dell'autore: 2 `forte-handmade`, 1 `docs/.tmp` in `documenti.test.ts`; a una domanda di lancio aperta anche «avvio.md d'esempio» di `pipeline.test.ts` (legge lo stato vivo).
- **Il difetto dei trecento commit** (lo corregge `T743`, `server/universeStore.ts`): col kernel del base di oggi un universo con più di 300 commit, alla riapertura, **rifà la Genesi sopra il proprio mondo**. Quelli dell'autore: `neapolis` 292, `orichalcum` 285, `thalassa` 281, `sidera` 252, `astra` 240, `aurora` 237, `aurora-012` 1 291; i tre nuovi 463, 421 e 403. All'autore è stato detto il 26/12 all'01:08 di non aprire i primi tre finché `T743` non è nel base: **digli quando lo è**.
- **Piattaforma:** `T648` (ADR-0331), `T692` (ADR-0356), `T693` (`.pipeline/PIANO.md`), `T794` (ADR-0418), `T799` attivi; graphify tolto (`T766`). `AGENTS.md` a circa 47 KB su 54. **Accesso della CLI di Claude** valido fino al 22/01/2027 alle 18:14 CET, da ricordare all'autore dal 18/01.
- **Chiusi:** catena di T659 (ADR-0342), step 44 e 45, assistente dell'editor, Spazio (S6, non provato su Gemini reale), taglia minima abitabile, idrografia (restano riva dei laghi e chiuse), scale (resta solo la prova `T743`).

## Pronti e priorità

- **In corso: `T743`** (`claude`, dalle 06:04 del 25/12), la prova pagata: i tre mondi nuovi sono nati, misurati e visti nel browser. Dalle 00:58 fa l'ultima suite intera (`lab/out/t743/suite3.log` nel suo worktree), circa un'ora. A finestra finita si ferma e riprende da solo.
- **Riavvio prenotato** (`--dopo T816`, per `T812`, `T814`, `T816`): parte da solo quando `T743` finisce. Fino ad allora nessun lancio: ciò che è in coda vuole il browser, che col codice di prima è di `T743`.
- **Quando `T743` finisce, in quest'ordine:**
  1. **Salvare i mondi prima di integrare** (`integra` toglie il worktree, e git li ignora): da `.claude/worktrees/`, a processi fermi, copiare `t743/universes/` e `t743/lab/out/t743/coda-*` in `mondi-t743/` (`mondi-t743/universes/<nome>`, `mondi-t743/coda-*`), coi nomi di adesso, e controllare i commit (463, 421, 403). Mai `du` né copie mentre gira una suite. `T789` e `T818`-`T821` li cercano lì.
  2. `integra T743`. I conflitti attesi sono finiti (il ramo ha fuso `3d` con `T784`); se si ferma, un «Integrare T743» su `hydrogen`.
  3. **Lanci:** `T815` e `T778` su Claude, `T779` su `neon`; quando un posto si libera `T817`. Non insieme due che toccano gli stessi file.
  4. **All'autore:** l'esito di `T743`, che i suoi universi si possono riaprire, e **la domanda D/T743 per intero** (testo pronto in `domande/T743.md`).
  5. Il diario deve dire «ensureBins: node_modules/.bin ricostruito» e `npx --no-install vitest --version` 4.1: se è così va corretta la nota di memoria `test-nei-worktree.md`, se no serve un task.
- **Da approvare (proposte del 26/12, da `T743`):** `T819` (più gente dove ci sono più case, 3 %), `T820` (dalla porta si scende in cantina: il 39 % delle strutture rimandate allo Scultore, 3 %), `T818` (una generazione differita finisce in un giro solo, 2 %), `T821` (il ponte come tappa della via, 2 %). Le prime tre vanno prima di ogni Genesi nuova. L'autore approva spesso dalla pagina: `stato` lo mostra, il lancio lo dai tu.
- **Coda su Claude, tutta approvata, per priorità:** `T815`, `T778`, `T780` (vuole anche `T779`), `T817` (a schermo `T784`, `T774`, `T810`, e dal 26/12 le luci che V-077 lascia fuori), `T813` (vuole `T817`), `T788` (`fable`: da solo), `T789`, `T795`: circa 27 % della settimana, che ne ha 79 e scade il 31/12 alle 17:00. Su `neon` `T779`: consuma da 2 a 6 volte la stima sulla settimana di Gemini.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415, studio `docs/design/confine-kernel-universo.md`; D/T768 chiusa, catena `T771`-`T793` approvata, più `T795` per ultimo. `T788` ha la forma scelta (D/T787, A: turni solo a `max` su Opus e a `standard` su Haiku, più una prova da 0,30 $ su Flash-Lite). Il prompt dell'Ingegnere costa 33 300 token a richiesta (`forge.code`, conto di `T784`): chi lo allunga rifà il conto (`T789` ce l'ha nel blocco).
- **Integrati di recente:** `T784` (`8cbc465f`, 0.14.58, ADR-0439: suoni ed effetti da Lua; nessun modulo del seme li usa ancora, lo farà `T813`), `T816` (`cc462a86`, ADR-0438), `T814` (`cdf8749c`), `T812` (`3472700e`), `T805` con `T811` (`5770bdfe`), `T810` (`5269a749`). I precedenti: `dossier Txx`.

## Attese dall'autore

- **D/T743 (scritta, da fare in chat quando `T743` è nel base, `domande/T743.md`):** 1) i tre mondi nuovi al posto dei suoi, i vecchi in archivio: consiglio A; 2) `sidera`, `astra` e `thalassa` rifatti dal seme dopo `T818`-`T820`, con le carte migliori: consiglio A (circa 4 punti della settimana e 6 ore ciascuno); 3) i quattro task da approvare: consiglio sì. Con B serve un task piccolo: il generatore non accetta `--rigenera reti` (`REGEN_MODES` in `generatore.mjs`).
- **D/T808 (aperta in parte, `domande/T808.md`):** venti modelli vecchi un po' stretti ma percorribili: consiglio A, restano come sono (senza risposta non cambia niente).
- **D/T786 (aperta il 24/12, `domande/T786.md`):** 1) il testo libero dei moduli parte solo su OpenRouter a ritenzione zero, consiglio A (resta così); 2) **la chiave di OpenRouter dell'autore ha finito il limite (403): ogni chiamata su quella via fallisce**; quando la alza, un task piccolo rilancia `lab/scripts/domande-lua-prova.ts -- --via openrouter` (pochi millesimi).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `moltiplicatoreStima: 1` resta così salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`), mai le API; riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Due task su Claude insieme, con parsimonia (autore, 25/12 22:15; «evita di far bloccare tutto»):** dal riavvio li regge lo script (ADR-0438, `orchestra.md`): il secondo parte solo se al reset delle 5 ore resta almeno il 20 %, sotto il 15 % si ferma da solo l'ultimo lanciato, due col browser. Un turno lungo dell'orchestratore costa 4-5 punti.
- **Tetti e modelli:** tetti fissi (3 sulla CLI di Claude, 2 sul suo conto, 2 `agy` con `neon` a 2); nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza.

## Ultime 2 epoche

- **1270 (claude):** `T816` letto e integrato; niente lanci: `T784` alla suite, `T743` alle ultime misure.
- **1271 (claude):** `T784` integrato; letto il rapporto di `T743` prima della fine: quattro proposte (`T818`-`T821`), la domanda D/T743 scritta, le luci in `T817`, le mancanze vere in `T789`.
