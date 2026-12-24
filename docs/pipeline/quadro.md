# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 24/12/2026 alle 20:24 CET, epoca 1256 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`**: Claude `week (all models)` **97 %** (reset 31/12 17:00 CET), 5h **62 %** (reset **23:00 CET**); `Gemini Models` settimana **20 %** (`neon`, reset 29/12 06:08 CET), 5h **50 %** (reset **21:13 CET**); `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: `lancia Txx` senza `--rischio` e un solo task Claude alla volta (`limiti.conto.claude: 1`, salvo `p0`).
- **Generatore (`claude`, abbonamento `api: false`):** acceso, dalle 18:02 fa `orichalcum (giro modelli-mancanti)`, speso 2 di 5 % della settimana.
- **Chiusi:** catena di T659 (ADR-0342; restano regioni già viste in acqua sul bordo), step 44 e 45, assistente dell'editor (A1-A6), Spazio (S6, non provato su Gemini reale). Rossi solo locali di questo worktree, da file dell'autore: 2 `forte-handmade`, 1 `docs/.tmp` in `documenti.test.ts`. A una domanda di lancio aperta è rosso anche «avvio.md d'esempio» di `pipeline.test.ts` (legge lo stato vivo). **Base `3d` verde** con `T793` (suite intera 6 334 test e typecheck).
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`), `T794` (ADR-0418: un task su Claude fermo sul limite in attesa di un comando riparte da solo) e `T799` attivi; graphify **tolto** (`T766`, ADR-0409). Kernel nel base: **0.14.52** (`T793`). Primi liberi: **0.14.53** (lo prende `T807`), **ADR-0434**, **V-075**. **`AGENTS.md` a 45 935 byte su 55 296** (`T793` ne ha tolti 9 354, nessun ADR né rimando perso): lo spazio non trattiene più nessuno; due norme cadute le rimette `T784` (scritto nel suo blocco).

## Pronti e priorità

- **In corso (dalle 20:19), correzioni dei difetti di `T803`:** **`T807`** (`claude`, browser, 36 % della finestra): **nei mondi generati la gente non fa un passo** (61 mestieri su 63 col corpo solido, che ferma se stesso) e chi ha le tasche piene non indossa il capo scelto; **`T806`** (`neon`): la corsa dell'ippodromo che sparisce, torna indietro e sovrappone due cavalli.
- **Quando chiudono:** `integra T806` appena finito (`T807` fonde `3d` prima della sua verifica e guarda anche la corsa; se `T806` arriva dopo, un task piccolo su `claude` la guarda in due schede); poi `integra T807` e **`lancia T743`**, che lo aspetta: circa 36 % della finestra più le generazioni (fino al 10 % della settimana per universo), quindi a finestra nuova, dalle 22:40 CET in poi. Se `T807` chiude prima e l'autore ha approvato `T804` (30 %), nell'attesa parte quello.
- **D/T787, se l'autore dice sì:** basta `approva T804 T805`: numeri e `git merge 3d` finale sono già nel blocco di `T804`.
- **Coda su Claude (uno alla volta):** `T743` (lungo), `T804` (se approvato, anche prima di `T743`), `T784`, `T788` (`fable`), `T778`, `T780`, `T789`, `T795`; su `neon` `T805` (vuole `T804`) e, dopo `T743`, `T779` (il suo 20 % scade col reset del 29/12).
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415, studio `docs/design/confine-kernel-universo.md`. **D/T768 chiusa (autore 23/12: tutto in Fase I) → catena `T771`-`T793`, tutta approvata**, più `T795` (impianti e ipogei nel Concilio, per ultimo), `T803` e `T806`. `T778` e `T779` aspettano `T743`; **`T804`, `T805` e la forma di `T788` (`fable`) aspettano D/T787**. Ruolo e riferimento dell'API dell'Ingegnere costano 31 600 token a richiesta (`forge.code`, conto di `T783`): chi li allunga rifà il conto (`T784`, `T789` ce l'hanno nel blocco).
- **Ordine approvato dall'autore (23/12, D/dopo-T744 chiusa):** `T743` dopo il reset del 24/12 17:00 (Genesi nuove di `neapolis`, `orichalcum`, `aurora` in copia; **solo abbonamento, `--via coda`, mai le API, tetto 10 % della settimana per universo**), poi la catena dello step 46 per priorità (19-41). Dopo `T743` si dà la libreria coi treni agli universi veri: da chiedere all'autore, oggi non hanno reti.
- **Catene chiuse:** taglia minima abitabile (`T717`-`T722`, `T676d`); idrografia (`T701`-`T708`; restano riva dei laghi e chiuse); scale (`T723`-`T742`, `T744`, ADR-0390..0413; resta solo la prova `T743`).
- **Integrati di recente:** `T803` (`8c1a7c4d`, verifica: abiti e bivi come prima, cose posate e forme dei moduli viste in due schede e dopo la ricarica; cinque difetti → `T806`, `T807`), `T793` (`17d23712`, 0.14.52, su `neon`: Tappa B chiusa, `mind` e `worksite` nel Contratto, il test dei componenti condivisi fra `npc/` e Lua, censimento intermedio), `T783` (`a16c1745`, 0.14.51, ADR-0433, V-074: `input.pressed`, `input.aim`, `world.los`, `world.cast`, il campo `aim`; provato in due schede; nessun modulo del seme spara ancora, un recinto ferma la linea come un muro), `T781` (`4a3238f7`, 0.14.50, ADR-0432: il servizio degli impianti in `world.precinct-service`), `T791` (`ceb2e64c`, 0.14.49, ADR-0431, V-073: `world.outfits`, `world.forks`, `world.choose`), `T787` (`68ec6622`, banco Ingegnere: 404 prove → D/T787), `T782` (`d99692f2`, 0.14.48, ADR-0430, V-072: pannelli ricchi da Lua), `T792` (ADR-0429, `world.calendar`), `T775` via `T802` (ADR-0428), `T786`/`T774` via `T801` (ADR-0426 `council.ask`, ADR-0427 atmosfera), `T790` (ADR-0425, `world.society`), `T777` (ADR-0424), `T772` (ADR-0423), `T785` (ADR-0422), `T773` (ADR-0421). I precedenti: `dossier Txx`.

## Attese dall'autore

- **D/T787 (aperta il 24/12, `domande/T787.md`):** 1) correggere subito i difetti del kernel trovati dal banco e avvertire l'Ingegnere (`T804` su `claude`, `T805` su `neon`), consiglio A, sì: basta `approva T804 T805`; 2) la forma di `T788`, consiglio A: ciclo corretto solo a `max` su Opus e a `standard` su Haiku, con una prova da circa 0,30 $ su Flash-Lite; B: nessun ciclo.
- **D/T786 (aperta il 24/12, `domande/T786.md`):** 1) il testo libero dei moduli parte solo su OpenRouter a ritenzione zero, consiglio A (resta così); 2) **la chiave di OpenRouter dell'autore ha finito il limite (403): ogni chiamata su quella via fallisce**; quando la alza, un task piccolo rilancia `lab/scripts/domande-lua-prova.ts -- --via openrouter` (pochi millesimi).
- **D/tempo (aperta il 24/12, `domande/tempo-atmosferico.md`):** pioggia, neve e nebbia in un modulo del seme dopo `T784`; consiglio A (circa 4 %).
- **D/npm-test (aperta il 24/12, `domande/npm-test.md`):** `npm test` nei worktree dei task parte col vitest sbagliato e non esegue niente; consiglio A, tre righe di `package.json`; nello stesso task piccolo, l'ora giusta dei limiti di `agy`.
- **Accesso della CLI di Claude:** può finire **già dal 30/12** (avviso della CLI, letto il 24/12 alle 19:56: «ends between 2026-12-30 and 2027-01-02»; `loginExpiresAt` dice 02/01/2027 11:09 CET, il termine ultimo): l'autore rifà `claude auth login` **entro il 29/12**, se no si fermano i task su Claude e l'orchestratore. Ricordarlo finché la data non cambia.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `limiti.conto.claude: 1` e `moltiplicatoreStima: 1` restano invariati salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude con `limiti.conto.claude: 1` salvo `p0`, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza.

## Ultime 2 epoche

- **1255 (claude):** controllato il taglio di `AGENTS.md` e integrato `T793`; `T784` e `T804` pronti al lancio (numeri senza scadenza, merge finale); l'accesso di Claude può finire già dal 30/12.
- **1256 (claude):** integrato `T803`; dai suoi difetti `T806` e `T807`, approvati come correzioni e lanciati; `T743` aspetta `T807`.
