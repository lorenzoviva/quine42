# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 25/12/2026 alle 18:35 CET, epoca 1265 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`**: Claude `week (all models)` **83 %** (reset 31/12 17:00 CET), 5h **44 %** (reset **19:00 CET**); `Gemini Models` settimana **53 %** (reset detto per il 29/12 06:08 CET) e 5h **50 %** (reset **21:29 CET**); `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: `lancia Txx` senza `--rischio` e un solo task Claude alla volta (`limiti.conto.claude: 1`, salvo `p0`).
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma fermo, la sua lista è finita; `orichalcum (giro modelli-mancanti)` è al tetto del 5 % fino al 31/12 17:00 CET.
- **Chiusi:** catena di T659 (ADR-0342; restano regioni già viste in acqua sul bordo), step 44 e 45, assistente dell'editor (A1-A6), Spazio (S6, non provato su Gemini reale). Rossi solo locali di questo worktree, da file dell'autore: 2 `forte-handmade`, 1 `docs/.tmp` in `documenti.test.ts`. A una domanda di lancio aperta è rosso anche «avvio.md d'esempio» di `pipeline.test.ts` (legge lo stato vivo). **Base `3d`** (0.14.57): suite intera verde su `T810` (540 file, 6 396 test) e su `T811` (541, 6 408) separati; sull'unione solo typecheck e 11 file mirati, il resto lo prova la suite finale di `T743`.
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`), `T794` (ADR-0418: un task su Claude fermo sul limite in attesa di un comando riparte da solo) e `T799` attivi; graphify **tolto** (`T766`, ADR-0409). Kernel nel base: **0.14.57** (`T805` con `T811`); il branch di `T743` dice ancora 0.14.56 e alla consegna sale a 0.14.58. Primi liberi **ADR-0438**, **V-077**. `AGENTS.md` a 46 351 byte su 55 296; due norme cadute le rimette `T784` (scritto nel suo blocco).

## Pronti e priorità

- **In corso:**
  - **`T743`** (`claude`, browser, dalle 06:04 del 25/12): Genesi nuove di `neapolis`, `orichalcum` e `aurora` in copia, una alla volta, dalla coda dell'abbonamento (tetto 10 % della settimana per universo). `neapolis` (69 minuti, 193 chiamate, un punto della settimana) e `orichalcum` sono nati, composti fino a raggio 4 e misurati; `aurora` nasce dalle 17:16 (alle 18:23 era alle promesse della bibbia), e intanto guarda `orichalcum` nel browser. Coi modelli veri il Fisico non ha risposte tornate, e l'Ingegnere sul nuovo schema fa entrare 4 meccaniche su 4 alla prima. Correzioni già nel branch: i concetti della Fucina e i nomi della riserva che tornavano quasi tutti indietro, la coda che pagava due volte una richiesta, i complessi senza gente, chi nasceva in una piazza senza case, i mezzi lasciati sui binari, le reti dentro un impianto, il mondo fermo tre secondi a una linea nuova, un ambiente solo che copriva tutta la terra. A finestra finita si ferma e riprende da solo; alla consegna fonde `3d` e rifà la suite intera.
  - Quando fonde `3d` (con `T805` e `T811`) i conflitti possibili sono in `kernel.ts`, `forge.ts`, `subscriptionQueue.ts` e nella versione: li risolve nel suo branch. Se `integra T743` si ferma, un «Integrare T743» su `hydrogen`.
- **Da approvare, scritti il 25/12:** `T812` (`hydrogen`, 1 %, `Riavvio: sì`: nei worktree manca `node_modules/.bin`, quindi `npm test` non esegue niente e **le build usano Vite 5.4 invece di 7.3**) può partire subito accanto a `T743`; `T813` (`claude`, 4 %: il tempo che fa) vuole `T784`. L'autore approva spesso dalla pagina: `stato` lo mostra, il lancio lo dai tu.
- **Coda su Claude, dopo `T743`:** `T784`, `T788` (`fable`), `T778`, `T780`, `T789`, `T795`; su `neon` `T779` (vuole `T743`). Neon consuma da 2 a 6 volte la stima sulla settimana di Gemini (`T808` 9 %, `T802` 11 %, `T791` e `T781` insieme 22 %; `T805`, `T810` e `T811` insieme 38 %, contro 8 stimato); oggi non ha task pronti.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415, studio `docs/design/confine-kernel-universo.md`. **D/T768 chiusa (autore 23/12: tutto in Fase I) → catena `T771`-`T793`, tutta approvata**, più `T795` (impianti e ipogei nel Concilio, per ultimo), `T803`-`T806`. `T778` e `T779` aspettano `T743`; **`T788` (`fable`) è `in attesa` di D/T787**: con la risposta si scrive la forma nel suo blocco e torna `da fare`. Ruolo e riferimento dell'API dell'Ingegnere costano 32 700 token a richiesta (`forge.code`, conto di `T805`): chi li allunga rifà il conto (`T784`, `T789` ce l'hanno nel blocco).
- **Ordine approvato dall'autore (23/12, D/dopo-T744 chiusa):** `T743` (Genesi nuove di `neapolis`, `orichalcum`, `aurora` in copia; **solo abbonamento, `--via coda`, mai le API, tetto 10 % della settimana per universo**), poi la catena dello step 46 per priorità (19-41). Dopo `T743` si dà la libreria coi treni agli universi veri: da chiedere all'autore, oggi non hanno reti.
- **Catene chiuse:** taglia minima abitabile (`T717`-`T722`, `T676d`); idrografia (`T701`-`T708`; restano riva dei laghi e chiuse); scale (`T723`-`T742`, `T744`, ADR-0390..0413; resta solo la prova `T743`).
- **Integrati di recente:** `T805` con `T811` (`5770bdfe`, 0.14.57, ADR-0437, V-076: l'Ingegnere sa gli oggetti del mondo e le trappole dell'API; ogni compito ha un tetto ai token di risposta, almeno il doppio della risposta vera più lunga: su 1 540 di `T743` ne passano 2, modelli sopra i 64 000), `T810` (`5269a749`, 0.14.56, ADR-0436: davanti a ogni porta si passa; delle 13 case ancora chiuse nei sei universi ne apre 11, le altre 2 sono in mezzo all'acqua e nessuno ci abita; una casa nuova non nasce con la porta sull'acqua; **a schermo lo guarda `T784`**), `T808` con `T809` (`fca5c0f6`, 0.14.55: una casa scolpita può avere più porte, e la soglia si legge a porte aperte), `T804` (`626951fb`, 0.14.54, ADR-0435, V-075: ciò che il kernel dà a Lua è una tabella vera, una lista vuota resta una lista, il banco dei casi ha terreno e cose), `T807` (`273f9c57`, 0.14.53, ADR-0434: nei mondi generati la gente cammina, lavora, entra dalle porte e dorme in casa; vista a schermo da soli e in due pagine, con la corsa di `T806`), `T806` (`692ba078`, la corsa dell'ippodromo), `T803` (`8c1a7c4d`, verifica a schermo), `T793` (`17d23712`, 0.14.52, Tappa B chiusa). I precedenti: `dossier Txx`.

## Attese dall'autore

- **D/T808 (aperta in parte, `domande/T808.md`):** 1) fatta, `T810` è nel base. 2) venti modelli vecchi un po' stretti ma percorribili: consiglio A, restano come sono (senza risposta non cambia niente).
- **D/T787 (aperta in parte, `domande/T787.md`):** 1) fatta. 2) **la forma di `T788`**, la sola cosa che lo tiene fermo, consiglio A: ciclo corretto solo a `max` su Opus e a `standard` su Haiku, con una prova da circa 0,30 $ su Flash-Lite; B: nessun ciclo.
- **D/T786 (aperta il 24/12, `domande/T786.md`):** 1) il testo libero dei moduli parte solo su OpenRouter a ritenzione zero, consiglio A (resta così); 2) **la chiave di OpenRouter dell'autore ha finito il limite (403): ogni chiamata su quella via fallisce**; quando la alza, un task piccolo rilancia `lab/scripts/domande-lua-prova.ts -- --via openrouter` (pochi millesimi).
- **D/tempo (aperta il 24/12, `domande/tempo-atmosferico.md`):** pioggia, neve e nebbia in un modulo del seme; consiglio A, è `T813` da approvare.
- **D/npm-test (aperta il 24/12, `domande/npm-test.md`):** consiglio A rivisto il 25/12 (la pipeline rifà `.bin` da sé), è `T812` da approvare.
- **Accesso della CLI di Claude:** può finire **già dal 30/12** (avviso della CLI, ancora lo stesso il 25/12: «ends between 2026-12-30 and 2027-01-02»): l'autore rifà `claude auth login` **entro il 29/12**, se no si fermano i task su Claude e l'orchestratore. Ricordarlo finché la data non cambia.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `limiti.conto.claude: 1` e `moltiplicatoreStima: 1` restano invariati salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude con `limiti.conto.claude: 1` salvo `p0`, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza.

## Ultime 2 epoche

- **1264 (claude):** `T810` integrato (porte libere), con la prova a schermo scritta in `T784`.
- **1265 (claude):** tetti di `T811` riprovati su 1 540 risposte vere, poi integrati `T811` e `T805`; scritti `T812` e `T813`, da approvare.
