# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 26/12/2026 alle 03:16 CET, epoca 1275 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`**: Claude `week (all models)` **78 %** (reset 31/12 17:00 CET), 5h **84 %** alle 03:14 (reset **05:00 CET**); `Gemini Models` settimana **34 %** (reset 29/12 06:08 CET) e 5h **41 %** (reset **03:27 CET**); `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: **due task su Claude insieme, con parsimonia** («Regole attive»).
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma fermo, la sua lista è finita; `orichalcum (giro modelli-mancanti)` è al tetto del 5 % fino al 31/12 17:00 CET.
- **Base `3d`:** kernel **0.14.60** (`T779`, `91021171`, ADR-0441). La suite intera di `T779` ha dato 541 file verdi su 546; i 5 rossi (la versione rimasta indietro nel seme, corretta, e un test di `rilievo-vero` scaduto sotto carico) sono verdi rilanciati da soli, ma la suite non è stata rifatta intera. Primi liberi **ADR-0442**, **V-078**. Rossi solo locali di questo worktree, da file dell'autore: 2 `forte-handmade`, 1 `docs/.tmp` in `documenti.test.ts`; a una domanda di lancio aperta anche «avvio.md d'esempio» di `pipeline.test.ts` (legge lo stato vivo).
- **I mondi di `T743`** sono salvi in `.claude/worktrees/mondi-t743/` (fuori da git, confrontati con gli originali prima di integrare): `universes/neapolis` 463 commit, `orichalcum` 421, `aurora` 403; `coda-*` (le risposte vere), `copie/neapolis-genesi` (subito dopo la Genesi), `genesi-*.json`. Si leggono e si copiano, **mai si scrivono né si tolgono**: li usano `T789` e `T818`-`T821`, e sono i mondi della domanda D/T743.
- **Il difetto dei trecento commit è corretto nel base** (`server/universeStore.ts`): gli universi dell'autore in `universes/` si riaprono, **tranne `aurora-012`**: è di ottobre e nella sua storia un commit «genesi:» non c'è, quindi la chiederebbe ancora (punto 5 di `T818`; detto all'autore). Resta anche nelle cartelle `beta-run-*`, che hanno il codice di prima: lì il `neapolis` della run 4 ha 306 commit e non va aperto col suo server.
- **Piattaforma:** riavviata alle 01:57 del 26/12 col codice di `T812`, `T814` e `T816`; **`T815` è nel base ma vale dal prossimo riavvio** («Pronti e priorità»). Tutto a posto: `.bin` rifatto (nel base e nei worktree `npx vitest` è 4.1.12, `tsc` 5.6.3; nota di memoria corretta), pagina su 4242 viva. `T648` (ADR-0331), `T692` (ADR-0356), `T693` (`.pipeline/PIANO.md`), `T794` (ADR-0418), `T799` attivi; graphify tolto (`T766`). `AGENTS.md` a circa 47 KB su 54. **Accesso della CLI di Claude** valido fino al 22/01/2027 alle 18:14 CET, da ricordare all'autore dal 18/01.
- **Chiusi:** catena di T659 (ADR-0342), step 44 e 45, catena delle scale (con la prova `T743`), assistente dell'editor, Spazio (S6, non provato su Gemini reale), taglia minima abitabile, idrografia (restano riva dei laghi e chiuse).

## Pronti e priorità

- **In corso, tutti e due su Claude:** `T819` dalle 02:17 (la gente dei quartieri) e `T820` dalle 03:13 (le cantine che la porta non raggiunge; misura anche se `T779` ha rallentato la Genesi, punto 5). Su `neon` non c'è niente di assegnato. Da integrare: niente.
- **Il riavvio che `T815` chiede** (`riavvia --dopo`) si dà quando `T819` finisce, se non gira altro: riguarda solo la pagina (la scheda «Generatore»), e finché aspetta i task in corso non parte niente. Se in quel momento gira ancora un task, prima si lancia il prossimo su Claude e il riavvio va alla pausa dopo.
- **Il prossimo su Claude**, quando si libera un posto: se finisce prima `T819`, `T818`; se finisce prima `T820`, `T778` (`T818` e `T821` non vanno insieme a `T819`).
- **Coda su Claude, tutta approvata, per priorità:** `T818` (con `T819` e `T820` va prima di ogni Genesi nuova), `T778`, `T780` (vuole `T778`), `T821`, `T817` (a schermo `T784`, `T774`, `T810`, le luci che V-077 lascia fuori), `T813` (vuole `T817`), `T788` (`fable`: da solo), `T789`, `T795`: circa 31 % della settimana, che ne ha 78 e scade il 31/12 alle 17:00. `neon` consuma da 2 a 6 volte la stima sulla settimana di Gemini (`T779`: 8 punti, stima 3,5).
- **Coppie da evitare** (stessi file): `T818` con `T819` (`kernel.ts`, la libreria e la riserva), `T819` con `T821` (`societa.md`, le vie della gente), `T778` con `T818` (la Genesi e il generatore). Vanno bene `T819` con `T820`, `T778` con `T820` o `T821`.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415, studio `docs/design/confine-kernel-universo.md`; D/T768 chiusa, catena `T771`-`T793` approvata, più `T795` per ultimo. `T788` ha la forma scelta (D/T787, A: turni solo a `max` su Opus e a `standard` su Haiku, più una prova da 0,30 $ su Flash-Lite). Il prompt dell'Ingegnere costa 33 300 token a richiesta (`forge.code`, conto di `T784`): chi lo allunga rifà il conto (`T789` ce l'ha nel blocco).
- **Integrati di recente:** `T779` (`91021171`, 0.14.60, ADR-0441: le dieci forme di timbro nel modulo dati `world.stamps`, il Cartografo ne può scrivere di nuove; coi modelli veri non provato), `T815` (`ec8a3076`: la scheda «Generatore» corretta a schermo, foto in `docs/catture/T815/`), `T743` (`73e60cd0`, 0.14.59, ADR-0440: tre universi nuovi coi modelli veri, rapporto in `docs/catture/T743/README.md`), `T784` (`8cbc465f`, 0.14.58, ADR-0439: suoni ed effetti da Lua; nessun modulo del seme li usa ancora, lo farà `T813`), `T816` (`cc462a86`, ADR-0438). I precedenti: `dossier Txx`.

## Attese dall'autore

- **D/T743 (fatta in chat il 26/12 verso le 02:00, `domande/T743.md`):** 1) i tre mondi nuovi al posto dei suoi, i vecchi in archivio: consiglio A; 2) `sidera`, `astra` e `thalassa` rifatti dal seme dopo `T818`-`T820`, con le carte migliori: consiglio A (circa 4 punti della settimana e 6 ore ciascuno). Il punto 3 è chiuso: `T818`-`T821` approvati. Con B serve un task piccolo: il generatore non accetta `--rigenera reti` (`REGEN_MODES` in `generatore.mjs`).
- **D/T808 (aperta in parte, `domande/T808.md`):** venti modelli vecchi un po' stretti ma percorribili: consiglio A, restano come sono (senza risposta non cambia niente).
- **D/T786 (aperta il 24/12, `domande/T786.md`):** 1) il testo libero dei moduli parte solo su OpenRouter a ritenzione zero, consiglio A (resta così); 2) **la chiave di OpenRouter dell'autore ha finito il limite (403): ogni chiamata su quella via fallisce**; quando la alza, un task piccolo rilancia `lab/scripts/domande-lua-prova.ts -- --via openrouter` (pochi millesimi).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `moltiplicatoreStima: 1` resta così salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`), mai le API; riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Due task su Claude insieme, con parsimonia (autore, 25/12 22:15; «evita di far bloccare tutto»):** li regge lo script (ADR-0438, `orchestra.md`): il secondo parte solo se al reset delle 5 ore resta almeno il 20 %, sotto il 15 % si ferma da solo l'ultimo lanciato, due col browser. **Il secondo vuole `--rischio` anche quando la finestra lo regge:** gli slot dinamici di Claude sono a 1 (la previsione della settimana), quindi la domanda di lancio lo dà sempre come «slot pieni». Guarda il conto al reset: se resta almeno il 20 % lancialo con `--rischio`, se no `aspetta`. La domanda torna quando un task finisce e a ogni reset, finché c'è un posto libero anche altrove (oggi `fable`, per `T788`). Un turno lungo dell'orchestratore costa 4-5 punti.
- **Tetti e modelli:** tetti fissi (3 sulla CLI di Claude, 2 sul suo conto, 2 `agy` con `neon` a 2); nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza; un riavvio chiude il turno dell'orchestratore dopo 15 minuti.

## Ultime 2 epoche

- **1274 (claude):** `T815` integrato, `T819` lanciato; il riavvio per `T815` aspetta la fine di `T819`.
- **1275 (claude):** `T779` integrato; `T820` affiancato a `T819` alle 03:13 con `--rischio` (il conto dava il 41 % al reset).
