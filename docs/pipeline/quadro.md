# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 26/12/2026 alle 14:25 CET, epoca 1287 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`**: Claude `week (all models)` **67 %** (reset 31/12 17:00 CET), 5h **10 %** alle 14:21 (reset **15:00 CET**); `Gemini Models` settimana **12 %** (reset 29/12 06:08 CET); `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: **due task su Claude insieme, con parsimonia** («Regole attive»).
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma fermo, la sua lista è finita; `orichalcum (giro modelli-mancanti)` è al tetto del 5 % fino al 31/12 17:00 CET.
- **Base `3d`:** kernel **0.14.65** (`T818`, `88ab99d6`, ADR-0445); l'ultima suite intera è quella di `T818` su questo codice: 6 534 verdi e un rosso, corretto e riprovato coi file toccati. **ADR-0446** e **V-079** sono di `T780`, che entra per primo; la **0.14.66** è sia sua sia di `T821` (nessun conflitto), `T788` prende la 0.14.67; anche `T788` si è dato 0446: `integra` rinumera l'ADR, la versione no. Rossi solo locali di questo worktree, da file dell'autore: 2 `forte-handmade`, 1 `docs/.tmp` in `documenti.test.ts`; a una domanda di lancio aperta anche «avvio.md d'esempio» di `pipeline.test.ts` (legge lo stato vivo).
- **I mondi di `T743`** sono salvi in `.claude/worktrees/mondi-t743/` (fuori da git): `universes/neapolis`, `orichalcum`, `aurora`; `coda-*` (le risposte vere), `copie/neapolis-genesi`, `genesi-*.json`. Si leggono e si copiano, **mai si scrivono né si tolgono**: li usano `T780`, `T789` e `T821`, e sono i mondi della domanda D/T743.
- **Gli universi dell'autore in `universes/` si riaprono tutti**, anche `aurora-012`: un mondo vissuto non chiede più la Genesi (`T818`). Le cartelle `beta-run-*` hanno il codice di prima: lì il `neapolis` della run 4 ha 306 commit e non va aperto col suo server.
- **Piattaforma:** riavviata alle 01:57 del 26/12 col codice di `T812`, `T814` e `T816`; **`T815` è nel base ma vale dal prossimo riavvio** («Pronti e priorità»). `.bin` rifatto (`npx vitest` va ovunque), pagina su 4242 viva. `T648` (ADR-0331), `T692` (ADR-0356), `T693` (`.pipeline/PIANO.md`), `T794` (ADR-0418), `T799` attivi; graphify tolto (`T766`). `AGENTS.md` a circa 47 KB su 54. **Accesso della CLI di Claude** valido fino al 22/01/2027 alle 18:14 CET, da ricordare all'autore dal 18/01.
- **Chiusi:** catena di T659 (ADR-0342), step 44 e 45, catena delle scale (con la prova `T743`), assistente dell'editor, Spazio (S6, non provato su Gemini reale), taglia minima abitabile, idrografia (restano riva dei laghi e chiuse).

## Pronti e priorità

- **In corso:** su Claude `T780` dalle 09:07 (ha già fuso `3d` da sé, `a0150f0a`: merge a secco pulito; **suite finale dalle 13:58**) e `T788` dalle 12:17 (`fable`, il pacchetto di più moduli e l'Ingegnere a turni), **sospeso dalla guardia alle 13:49, riprende da sé alle 15:00**; `neon` e `hydrogen` liberi.
- **Appena `T780` finisce:** `integra T780`, `integra T821`, poi `lancia T824` su `hydrogen` (approvato dall'autore; aspetta perché tocca `confine.md` e `confine-censimento.mjs` come `T780`). Il posto libero su Claude va a `T813`. **`T821` (il ponte) è finito alle 14:19** e si unisce pulito al base, a `T780` e a `T788`; aspetta solo perché `T780`, se il base cambia adesso, può rifare merge e suite (alle 13:40 lo ha fatto con `T818`). L'unione dei due la prova la suite di `T788`.
- **I prossimi lanci su Claude**, tutti approvati: `T813` accanto a `T788`, se al ritmo misurato alle 15:00 resta almeno il 20 %; poi `T789` (vuole `T788`), `T795` e per ultimo `T823` (vuole `T795`). In fondo `T828` (1,5 punti: i binari in pendenza, e a schermo la gente di `T821`), se l'autore lo approva. La coda chiede circa 12 punti della settimana e può finire nella giornata del 27.
- **Il riavvio che `T815` chiede** (`riavvia --dopo`) riguarda solo la pagina (la scheda «Generatore») e finché aspetta i task in corso non parte niente: si dà in una pausa, comunque prima di riaccendere il generatore per D/T743 (entro il 28 sera).
- **Coppie da evitare** (stessi file): `T795` con `T788` (`contract.ts`, il censimento dei compiti) e con `T780` (gli ipogei); `T824` con `T780`. `T813` va bene con tutti.
- **Il turno dei test è la strozzatura:** una suite intera sotto carico dura 50 minuti, e `T780`, `T788` e `T813` ne vogliono una ciascuno. Un merge piccolo fa i test mirati e lascia la suite al primo che finisce più avanti.
- **`neon`** consuma da 2 a 6 volte la stima sulla settimana di Gemini. In fondo ai blocchi c'è il permesso di fare `git merge 3d` prima della suite finale: chi parte adesso non vuole più un task «Integrare».
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415, studio `docs/design/confine-kernel-universo.md`; catena `T771`-`T793` approvata, più `T795`, `T823` e `T824`. `T788` ha la forma scelta (D/T787, A: turni solo a `max` su Opus e a `standard` su Haiku, più una prova da 0,30 $ su Flash-Lite). Il prompt dell'Ingegnere costa 33 300 token a richiesta (`forge.code`, conto di `T784`): chi lo allunga rifà il conto (`T789` ce l'ha nel blocco). Finito lo step, della Fase I restano il server di beta (`T45f`), la guida (`T237`) e la 1.0.0 (`T401`).
- **Integrati di recente:** `T827` (`bfa72a34`: le nove domande dei moduli rispondono tutte su OpenRouter, 0,017 $; il numero che ne viene lo corregge `T789`), `T818` (`88ab99d6`, ADR-0445: un giro di `genera` scrive tutto ciò che manca e lo ferma solo `--tetto`; non provati: un giro pagato intero, e nel browser l'attesa della Genesi coi modelli locali, che guarda `T813`), `T817` (`59dba58b`: pioggia e luci da una stanza; restano i suoni, da far ascoltare all'autore con `lab/banco/effetti/`), `T819` (ADR-0444: una famiglia ogni quattro case), `T778` (ADR-0443), `T820` (ADR-0442), `T779` (ADR-0441), `T743` (ADR-0440, `docs/catture/T743/README.md`), `T784` (ADR-0439). I precedenti: `dossier Txx`.

## Attese dall'autore

- **La run 5 (chiesta dall'autore il 26/12 alle 13:07, pronta):** i tre mondi nuovi da provare prima di decidere. `.claude/worktrees/beta-run-5` (branch `beta/run-5`, kernel 0.14.65, guida `docs/beta/run-5.md`), `npx vite preview --port 4850 --strictPort`, via diretta ad Anthropic (credito provato: risponde), tetto 30 $ al giorno; copie usa e getta col tag `prima-della-run-5`. Aperti in un Chrome headless coi modelli locali: nessuna Genesi, nessun guasto. Non provata una partita coi modelli veri.
- **Le quattro domande che restano, dopo la run 5** (per intero in chat il 26/12 alle 13:40, coi numeri della chat; consiglio A a tutte): **1** = D/T743.1 (i tre mondi nuovi al posto dei suoi) · **2** = D/T743.2 (`sidera`, `astra`, `thalassa` rifatti dal seme) · **3** = D/T743.4 (i circa 50 punti che avanzano il 31/12: le 10 strutture sotto 5 a sforzo pieno, poi le Genesi; il generatore parte entro il 28 sera) · **4** = D/T743.5 (ciò che resta dei 90 $ di crediti API al generatore, fino al 31/12: un'eccezione alla regola «mai le API»). Con B alla 2 serve un task piccolo: il generatore non accetta `--rigenera reti` (`REGEN_MODES` in `generatore.mjs`). Le domande 5-9 sono chiuse (26/12, A a tutte).
- **Domanda 10** (in chat il 26/12 alle 14:25, consiglio A) = D/T828: approvare `T828`. Non aspetta la run 5.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `moltiplicatoreStima: 1` resta così salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`), mai le API; riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Due task su Claude insieme, con parsimonia (autore, 25/12 22:15; «evita di far bloccare tutto»):** li regge lo script (ADR-0438): il secondo parte solo se al reset delle 5 ore resta almeno il 20 %, sotto il 15 % si ferma da solo l'ultimo lanciato. **Il secondo vuole sempre `--rischio`** (gli slot dinamici sono a 1). **Nella prima mezz'ora dopo un reset il conto dello script è troppo nero** (15 punti l'ora a task): misurati 6 l'ora in due la notte del 26/12 e circa 11 la mattina, orchestratore compreso. Fai il conto con quel ritmo: se resta almeno il 20 % lancia, se no `aspetta`.
- **Tetti e modelli:** tetti fissi (3 sulla CLI di Claude, 2 sul suo conto, 2 `agy` con `neon` a 2); nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza; un riavvio chiude il turno dell'orchestratore dopo 15 minuti.

## Ultime 2 epoche

- **1286 (claude):** `T827` integrato; `aspetta` alla domanda di lancio (`T824` vuole prima `T780`, su Claude niente fino alle 15:00).
- **1287 (claude):** `T821` finito, da integrare subito dietro `T780`; scritto `T828` da ciò che lascia aperto (domanda 10); `aspetta` alla domanda di lancio.
