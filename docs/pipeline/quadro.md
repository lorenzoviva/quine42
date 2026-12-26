# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 26/12/2026 alle 01:58 CET, epoca 1272 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`**: Claude `week (all models)` **78 %** (reset 31/12 17:00 CET), 5h **95 %** alle 01:54 (reset **05:00 CET**); `Gemini Models` settimana **42 %** (reset 29/12 06:08 CET) e 5h **72 %** (reset **03:27 CET**); `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: **due task su Claude insieme, con parsimonia** («Regole attive»).
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma fermo, la sua lista è finita; `orichalcum (giro modelli-mancanti)` è al tetto del 5 % fino al 31/12 17:00 CET.
- **Base `3d`:** kernel **0.14.59** (`T743`, `73e60cd0`, ADR-0440); suite intera verde nel suo ramo con `T784` e `T816` dentro (6 462 test). Primi liberi **ADR-0441**, **V-078**. Rossi solo locali di questo worktree, da file dell'autore: 2 `forte-handmade`, 1 `docs/.tmp` in `documenti.test.ts`; a una domanda di lancio aperta anche «avvio.md d'esempio» di `pipeline.test.ts` (legge lo stato vivo).
- **I mondi di `T743`** sono salvi in `.claude/worktrees/mondi-t743/` (fuori da git, confrontati con gli originali prima di integrare): `universes/neapolis` 463 commit, `orichalcum` 421, `aurora` 403; `coda-*` (le risposte vere), `copie/neapolis-genesi` (subito dopo la Genesi), `genesi-*.json`. Si leggono e si copiano, **mai si scrivono né si tolgono**: li usano `T789` e `T818`-`T821`, e sono i mondi della domanda D/T743.
- **Il difetto dei trecento commit è corretto nel base** (`server/universeStore.ts`): gli universi dell'autore in `universes/` si riaprono, **tranne `aurora-012`**: è di ottobre e nella sua storia un commit «genesi:» non c'è, quindi la chiederebbe ancora (punto 5 di `T818`; detto all'autore). Resta anche nelle cartelle `beta-run-*`, che hanno il codice di prima: lì il `neapolis` della run 4 ha 306 commit e non va aperto col suo server.
- **Piattaforma:** `T648` (ADR-0331), `T692` (ADR-0356), `T693` (`.pipeline/PIANO.md`), `T794` (ADR-0418), `T799` attivi; graphify tolto (`T766`). `AGENTS.md` a circa 47 KB su 54. **Accesso della CLI di Claude** valido fino al 22/01/2027 alle 18:14 CET, da ricordare all'autore dal 18/01.
- **Chiusi:** catena di T659 (ADR-0342), step 44 e 45, catena delle scale (con la prova `T743`), assistente dell'editor, Spazio (S6, non provato su Gemini reale), taglia minima abitabile, idrografia (restano riva dei laghi e chiuse).

## Pronti e priorità

- **Il riavvio** (`--dopo T816`, per `T812`, `T814`, `T816`) è partito alle 01:48 e aspettava la fine del turno dell'epoca 1272. Da controllare dopo: il diario dice «pipeline riavviata» e «ensureBins: node_modules/.bin ricostruito», e `npx --no-install vitest --version` risponde 4.1 (prima del riavvio 2.1.4, `.bin` mancava). Se è così va corretta la nota di memoria `test-nei-worktree.md`, se no serve un task.
- **Lanci già chiesti** (su disco, partono col processo nuovo): `T815` su Claude, `T779` su `neon`.
- **Il prossimo su Claude è `T819`**, appena `T815` finisce o dopo il reset delle 05:00. Chiesto alle 01:54, lo script l'ha rifiutato: con due task al reset sarebbe rimasto il 9 %, il minimo è 20. Niente `--rischio`: vale la parsimonia chiesta dall'autore.
- **Coda su Claude, tutta approvata, per priorità:** `T815`, `T819`, `T820`, `T818` (approvati dall'autore dalla pagina il 26/12; i tre vanno prima di ogni Genesi nuova), `T778`, `T780` (vuole `T778` e `T779`), `T821`, `T817` (a schermo `T784`, `T774`, `T810`, le luci che V-077 lascia fuori), `T813` (vuole `T817`), `T788` (`fable`: da solo), `T789`, `T795`: circa 37 % della settimana, che ne ha 78 e scade il 31/12 alle 17:00. Su `neon` `T779`: consuma da 2 a 6 volte la stima sulla settimana di Gemini.
- **Coppie da evitare** (stessi file): `T818` con `T819` (`kernel.ts`, la libreria e la riserva), `T819` con `T821` (`societa.md`, le vie della gente), `T778` con `T818` (la Genesi e il generatore). Vanno bene `T815` con chiunque, `T819` con `T820`, `T778` con `T820` o `T821`.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415, studio `docs/design/confine-kernel-universo.md`; D/T768 chiusa, catena `T771`-`T793` approvata, più `T795` per ultimo. `T788` ha la forma scelta (D/T787, A: turni solo a `max` su Opus e a `standard` su Haiku, più una prova da 0,30 $ su Flash-Lite). Il prompt dell'Ingegnere costa 33 300 token a richiesta (`forge.code`, conto di `T784`): chi lo allunga rifà il conto (`T789` ce l'ha nel blocco).
- **Integrati di recente:** `T743` (`73e60cd0`, 0.14.59, ADR-0440: tre universi nuovi coi modelli veri, rapporto in `docs/catture/T743/README.md`), `T784` (`8cbc465f`, 0.14.58, ADR-0439: suoni ed effetti da Lua; nessun modulo del seme li usa ancora, lo farà `T813`), `T816` (`cc462a86`, ADR-0438), `T814` (`cdf8749c`), `T812` (`3472700e`). I precedenti: `dossier Txx`.

## Attese dall'autore

- **D/T743 (fatta in chat il 26/12 verso le 02:00, `domande/T743.md`):** 1) i tre mondi nuovi al posto dei suoi, i vecchi in archivio: consiglio A; 2) `sidera`, `astra` e `thalassa` rifatti dal seme dopo `T818`-`T820`, con le carte migliori: consiglio A (circa 4 punti della settimana e 6 ore ciascuno). Il punto 3 è chiuso: `T818`-`T821` approvati. Con B serve un task piccolo: il generatore non accetta `--rigenera reti` (`REGEN_MODES` in `generatore.mjs`).
- **D/T808 (aperta in parte, `domande/T808.md`):** venti modelli vecchi un po' stretti ma percorribili: consiglio A, restano come sono (senza risposta non cambia niente).
- **D/T786 (aperta il 24/12, `domande/T786.md`):** 1) il testo libero dei moduli parte solo su OpenRouter a ritenzione zero, consiglio A (resta così); 2) **la chiave di OpenRouter dell'autore ha finito il limite (403): ogni chiamata su quella via fallisce**; quando la alza, un task piccolo rilancia `lab/scripts/domande-lua-prova.ts -- --via openrouter` (pochi millesimi).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `moltiplicatoreStima: 1` resta così salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`), mai le API; riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Due task su Claude insieme, con parsimonia (autore, 25/12 22:15; «evita di far bloccare tutto»):** li regge lo script (ADR-0438, `orchestra.md`): il secondo parte solo se al reset delle 5 ore resta almeno il 20 %, sotto il 15 % si ferma da solo l'ultimo lanciato, due col browser. Un turno lungo dell'orchestratore costa 4-5 punti.
- **Tetti e modelli:** tetti fissi (3 sulla CLI di Claude, 2 sul suo conto, 2 `agy` con `neon` a 2); nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza; un riavvio chiude il turno dell'orchestratore dopo 15 minuti.

## Ultime 2 epoche

- **1271 (claude):** `T784` integrato; letto il rapporto di `T743` prima della fine: quattro proposte (`T818`-`T821`), la domanda D/T743 scritta, le luci in `T817`, le mancanze vere in `T789`.
- **1272 (claude):** mondi di `T743` salvati e confrontati, `T743` integrato; chiesti `T815` e `T779`; D/T743 fatta all'autore; il riavvio parte alla fine del turno.
