# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 26/12/2026 alle 10:25 CET, epoca 1280 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`**: Claude `week (all models)` **74 %** (reset 31/12 17:00 CET), 5h **97 %** alle 10:18 (reset **15:00 CET**); `Gemini Models` settimana **33 %** (reset 29/12 06:08 CET), 5h 97 %; `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: **due task su Claude insieme, con parsimonia** («Regole attive»).
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma fermo, la sua lista è finita; `orichalcum (giro modelli-mancanti)` è al tetto del 5 % fino al 31/12 17:00 CET.
- **Base `3d`:** kernel **0.14.63** (`T819` con `T822`, `b52821d0`, ADR-0444), con la suite intera sul codice di adesso (6 518 test; tre rossi per il carico, `compositore`, `deferred` e `themes`, verdi da soli). Con `T825` diventa **0.14.64**; i primi liberi sono **ADR-0445** e **V-079**. Rossi solo locali di questo worktree, da file dell'autore: 2 `forte-handmade`, 1 `docs/.tmp` in `documenti.test.ts`; a una domanda di lancio aperta anche «avvio.md d'esempio» di `pipeline.test.ts` (legge lo stato vivo).
- **I mondi di `T743`** sono salvi in `.claude/worktrees/mondi-t743/` (fuori da git, confrontati con gli originali prima di integrare): `universes/neapolis` 463 commit, `orichalcum` 421, `aurora` 403; `coda-*` (le risposte vere), `copie/neapolis-genesi` (subito dopo la Genesi), `genesi-*.json`. Si leggono e si copiano, **mai si scrivono né si tolgono**: li usano `T780`, `T789`, `T818` e `T821`, e sono i mondi della domanda D/T743.
- **Il difetto dei trecento commit è corretto nel base** (`server/universeStore.ts`): gli universi dell'autore in `universes/` si riaprono, **tranne `aurora-012`**, che non ha un commit «genesi:» e la chiederebbe ancora (punto 5 di `T818`; detto all'autore). Resta anche nelle cartelle `beta-run-*`, che hanno il codice di prima: lì il `neapolis` della run 4 ha 306 commit e non va aperto col suo server.
- **Piattaforma:** riavviata alle 01:57 del 26/12 col codice di `T812`, `T814` e `T816`; **`T815` è nel base ma vale dal prossimo riavvio** («Pronti e priorità»). `.bin` rifatto (`npx vitest` va ovunque), pagina su 4242 viva. `T648` (ADR-0331), `T692` (ADR-0356), `T693` (`.pipeline/PIANO.md`), `T794` (ADR-0418), `T799` attivi; graphify tolto (`T766`). `AGENTS.md` a circa 47 KB su 54. **Accesso della CLI di Claude** valido fino al 22/01/2027 alle 18:14 CET, da ricordare all'autore dal 18/01.
- **Chiusi:** catena di T659 (ADR-0342), step 44 e 45, catena delle scale (con la prova `T743`), assistente dell'editor, Spazio (S6, non provato su Gemini reale), taglia minima abitabile, idrografia (restano riva dei laghi e chiuse).

## Pronti e priorità

- **In corso:** su Claude `T780` dalle 09:07 (sotterraneo e tana come programmi del seme, sforzo `max`) e `T818` dalle 10:22 (la generazione in un giro solo); su `hydrogen` `T825` dalle 10:19 (il merge di `T817`: test mirati, un quarto d'ora); su `neon` `T821` dalle 10:19 (il ponte, col banco di Node corretto per primo).
- **Da integrare:** `T817` (fatto alle 09:59), ma solo dopo `T825`: `integra T825`, poi `integra T817`, che toglie worktree e branch. `T817` non ha fatto girare la suite intera: la fa sul base unito il primo task che finisce dopo.
- **I prossimi lanci su Claude**, tutti approvati: il primo posto libero va a `T813` (vuole `T817` nel base); `T788` (`fable`, circa 60 $, 40-50 punti di una finestra) dopo le 15:00, da solo o accanto a un task che finisce; poi `T789` (vuole `T788`) e `T795`. La coda chiede 10-15 punti della settimana e può finire la notte fra il 26 e il 27.
- **Il riavvio che `T815` chiede** (`riavvia --dopo`) riguarda solo la pagina (la scheda «Generatore») e finché aspetta i task in corso non parte niente: si dà in una pausa, comunque prima di riaccendere il generatore per D/T743 (entro il 28 sera).
- **Coppie da evitare** (stessi file): `T795` con `T818` (la libreria e la Genesi) e con `T780` (gli ipogei). `T780` con `T813`, `T818` o `T821` va bene.
- **Il turno dei test è la strozzatura:** una suite intera sotto carico dura 50 minuti, e `T780`, `T818` e `T821` ne vogliono una ciascuno. Un merge piccolo fa i test mirati e lascia la suite al task dopo.
- **`neon`** consuma da 2 a 6 volte la stima sulla settimana di Gemini. In fondo ai blocchi c'è il permesso di fare `git merge 3d` prima della suite finale: chi parte adesso non vuole più un task «Integrare».
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415, studio `docs/design/confine-kernel-universo.md`; catena `T771`-`T793` approvata, più `T795` per ultimo. `T788` ha la forma scelta (D/T787, A: turni solo a `max` su Opus e a `standard` su Haiku, più una prova da 0,30 $ su Flash-Lite). Il prompt dell'Ingegnere costa 33 300 token a richiesta (`forge.code`, conto di `T784`): chi lo allunga rifà il conto (`T789` ce l'ha nel blocco).
- **`T817` in breve** (`docs/catture/T817/README.md`): pioggia, neve, cenere e polvere non cadono più dentro la stanza; una lampada che un modulo accende e spegne sfuma invece di lampeggiare; il bagliore degli incantesimi conta nei tre lampi al secondo; in molti lanciare un incantesimo mandava in errore il disegno. Restano: i suoni, da far ascoltare all'autore (`lab/banco/effetti/`), e un corpo grande e chiaro mostrato e tolto a ogni tick (V-077).
- **Integrati di recente:** `T819` (`b52821d0`, 0.14.63, ADR-0444: una famiglia ogni quattro case; nel centro di `neapolis` 28 persone invece di 5, i fotogrammi 48,8 → 44,7; non provato: la Genesi coi modelli veri, un telefono vero), `T778` (`e3109f86`, ADR-0443: i cataloghi in `world.settings`), `T820` (`9e2de6ee`, ADR-0442: la via alla cantina la apre il kernel; dei 51 programmi rimandati di `T743` 20 entrano da soli), `T779` (ADR-0441: i timbri in `world.stamps`), `T743` (ADR-0440: tre universi nuovi, `docs/catture/T743/README.md`), `T784` (ADR-0439: suoni ed effetti da Lua; li userà `T813`). I precedenti: `dossier Txx`.

## Attese dall'autore

- **D/T743 (fatta in chat il 26/12 verso le 02:00, il punto 4 alle 05:32, ricordata alle 10:25, `domande/T743.md`):** 1) i tre mondi nuovi al posto dei suoi, i vecchi in archivio: consiglio A (prima il generatore scrive le 40 famiglie che mancano, meno di un punto); 2) `sidera`, `astra` e `thalassa` rifatti dal seme dopo `T818`, con le carte migliori: consiglio A; 4) **i circa 50 punti che avanzano il 31/12**: le 10 strutture col voto sotto 5 rifatte a sforzo pieno; se il voto medio sale di un punto, le tre Genesi usano quello sforzo; consiglio A (circa 25 punti col punto 2; il generatore parte entro il 28 sera). Con B al punto 2 serve un task piccolo: il generatore non accetta `--rigenera reti` (`REGEN_MODES` in `generatore.mjs`).
- **D/T778 (fatta in chat il 26/12 alle 08:30, ricordata alle 10:25, `domande/T778.md`):** 1) `T823`, il Concilio scrive mezzi, mobili e stanze di un mondo col tema scritto a mano (circa 2 punti, dopo `T795`): consiglio A; 2) `T824`, il contatore delle parole del mondo vede tutti i file (`hydrogen`, 1 punto, prima del 29/12): consiglio A. Con un sì: `approva`, e `T824` si lancia subito.
- **D/T808 (aperta in parte):** venti modelli vecchi un po' stretti ma percorribili: consiglio A, restano come sono (senza risposta non cambia niente).
- **D/T786 (aperta il 24/12):** 1) il testo libero dei moduli parte solo su OpenRouter a ritenzione zero, consiglio A (resta così); 2) **la chiave di OpenRouter dell'autore ha finito il limite (403)**; quando la alza, un task piccolo rilancia `lab/scripts/domande-lua-prova.ts -- --via openrouter` (pochi millesimi).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `moltiplicatoreStima: 1` resta così salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`), mai le API; riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Due task su Claude insieme, con parsimonia (autore, 25/12 22:15; «evita di far bloccare tutto»):** li regge lo script (ADR-0438): il secondo parte solo se al reset delle 5 ore resta almeno il 20 %, sotto il 15 % si ferma da solo l'ultimo lanciato. **Il secondo vuole sempre `--rischio`** (gli slot dinamici sono a 1). **Nella prima mezz'ora dopo un reset il conto dello script è troppo nero** (15 punti l'ora a task): misurati 6 l'ora in due la notte del 26/12 e circa 11 la mattina, orchestratore compreso. Fai il conto con quel ritmo: se resta almeno il 20 % lancia, se no `aspetta`.
- **Tetti e modelli:** tetti fissi (3 sulla CLI di Claude, 2 sul suo conto, 2 `agy` con `neon` a 2); nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza; un riavvio chiude il turno dell'orchestratore dopo 15 minuti.

## Ultime 2 epoche

- **1279 (claude):** `T819` fatto; lanciati `T822` (`hydrogen`) e `T780` (Claude) alle 09:06.
- **1280 (claude):** `T822` e `T819` integrati (0.14.63); `T817` fatto, `T825` lo integra; lanciati `T821` (`neon`) e `T818` (Claude).
