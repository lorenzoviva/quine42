# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 24/12/2026 alle 14:32 CET, epoca 1248 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`:** 5h **37 %** alle 14:28 (reset **18:00 CET**; può finire già dalle 15:15), `week (all models)` **30 %** e `Fable` **0 %** (reset 24/12 17:00 CET); `Gemini Models` settimana **33 %** (reset 29/12 06:08 CET), 5h **0 %** (reset **16:13 CET**); `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: l'autore forza i lanci (`lancia Txx --rischio`) senza fermarsi per la finestra 5h fino al reset settimanale di gio 24/12 17:00 CET.
- **Generatore (`claude`, abbonamento `api: false`):** acceso, fermo: niente da generare (giri `voci-sole` e `mobili` chiusi, `sidera` e `orichalcum` a tetto fino al 24/12 17:00).
- **Chiusi:** catena di T659 (ADR-0342, il mondo dalla libreria; restano regioni già viste in acqua sul bordo), step 44 e 45, assistente dell'editor (A1-A6), Spazio (S6, non provato su Gemini reale). Rossi solo locali di questo worktree, da file dell'autore: 2 `forte-handmade`, 1 `docs/.tmp` in `documenti.test.ts`.
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify **tolto** (`T766`, ADR-0409). Kernel nel base: **0.14.48** (`T782`: ADR-0430, V-072). **Numeri già dati**, perché due rami con lo stesso numero non fanno conflitto e git non lo dice: `T791` 0.14.49, 0431, V-073; `T781` 0.14.50, 0432, V-074. Primi liberi: 0.14.51, ADR-0433, V-075. Le V non hanno buchi (`registro.test.ts`): se uno non usa la sua, chi viene dopo scala. **`AGENTS.md` a 55 099 byte su 55 296:** chi aggiunge sposta il «come» nei dettagli; `T791` e `T781` stanno sotto ognuno per conto suo ma insieme possono sforare: `wc -c AGENTS.md` dopo ogni `integra`.

## Pronti e priorità

- **In corso** (due Claude insieme fino alle 17:00, **mai tre**; poi uno solo):
  - **`T787`** (`claude`, dalle 11:13, senza browser: il banco dell'Ingegnere): alle 14:30 rifaceva le prove col ciclo corretto;
  - **`T791`** e **`T781`** (`neon`): **sospesi dalle 13:58 sul limite 5h di Gemini, riprendono da soli alle 16:13**, forse uno alla volta (il «14:57» del diario è un'ora di ripiego: vale il reset di `stato`). A `T791` mancano l'unione del base, il typecheck e la suite; `T781` è alle prove del suo codice.
- **Alla fine di ognuno** (`T791` e `T781` uniscono da soli il base prima della loro suite):
  - `T787`: `integra T787`, la sua raccomandazione all'autore, poi il riavvio (qui sotto). **Fino ad allora nessun lancio su Claude** (a «decidi il lancio» si risponde `aspetta`): il collo è la finestra 5h, un secondo task la toglierebbe a `T787`;
  - dopo il riavvio `T783`, a cui prima si danno i numeri e il `git merge 3d` finale (come nel blocco di `T781`), o `T803` se `T791` e `T781` sono già nel base;
  - `T791` e `T781`: `integra` (un `registro.test.ts` rosso solo per la V dell'altro è atteso), poi **`T803`** (`claude`, col browser, priorità 17: i controlli a schermo di tutti e due) e `T793` su `neon` (dopo `T791`).
- **Dopo le 17:00, uno alla volta:** `T803`, il riavvio della pipeline, `T743`, poi `T783`, `T784`, `T788` (`fable`), `T778`, `T780`, `T789`, `T795`; su `neon` `T793` e, dopo `T743`, `T779`.
- **Riavvio della pipeline da riprovare** (`riavvia --dopo`; gira ancora il codice di prima, `T799` è integrato). Parte appena nessun task è attivo; i sospesi su un limite non contano. **Il momento migliore è oggi prima delle 16:13, con `neon` fermo, appena `T787` è integrato:** costa un minuto. Non chiederlo mentre `T787` lavora: da allora non riprende e non parte più niente, e `neon` resterebbe fermo dopo le 16:13. Se no, dopo le 17:00 e prima di `T743`, che è lungo e ha bisogno di `T794`. Mai con lanci già chiesti in `modalita.json`.
- **Finché non si riavvia manca `T794`:** un task di Claude fermo sul limite mentre aspetta un comando in sottofondo non riparte da solo. A ogni turno guardare `traccia` dei task su Claude, soprattutto dopo le 18:00 (alle 17:00 torna la settimana, non la finestra 5h): se uno è fermo sul limite e il reset è passato, `interrompi Txx` e `riprendi Txx`.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415, studio `docs/design/confine-kernel-universo.md`. **D/T768 chiusa (autore 23/12: tutto in Fase I) → catena `T771`-`T793`, tutta approvata**, più `T795` (il Concilio scrive impianti e ipogei; autore 24/12, per ultimo) e `T803`. `T778` e `T779` aspettano `T743`; `T788` (`fable`) prende la forma dal banco di `T787` (dirlo all'autore prima del lancio). Ruolo e riferimento dell'API dell'Ingegnere sono a 48 300 caratteri, 28 000 token a richiesta: chi li allunga rifà il conto (`T783`, `T784`, `T789` ce l'hanno nel blocco). Spesa API ammessa: `T787` 5 $.
- **Ordine approvato dall'autore (23/12, D/dopo-T744 chiusa):** `T743` dopo il reset del 24/12 17:00 (Genesi nuove di `neapolis`, `orichalcum`, `aurora` in copia; **solo abbonamento, `--via coda`, mai le API, tetto 10 % della settimana per universo**), poi la catena dello step 46 per priorità (19-41). Dopo `T743` si dà la libreria coi treni agli universi veri: da chiedere all'autore, oggi non hanno reti.
- **Catene chiuse:** taglia minima abitabile (`T717`-`T722`, `T676d`); idrografia (`T701`-`T708`; restano riva dei laghi e chiuse); scale (`T723`-`T742`, `T744`, ADR-0390..0413; resta solo la prova `T743`).
- **Integrati di recente:** `T782` (`d99692f2`, ADR-0430: un modulo apre un terminale, una scacchiera o un gioco coi tasti davanti a chi lo usa, da soli e in molti; nessun modulo del seme lo fa ancora; coi modelli veri → `T788`; la pioggia vista dal chiuso → `T784`), `T792` (ADR-0429: gli eventi della vita del giorno li sceglie il modulo `world.calendar` fra i candidati del kernel; coi modelli veri non provato), `T775` via `T802` (ADR-0428: cose che restano e azioni di forma da Lua; in due schede → `T803`), `T786` e `T774` via `T801` (ADR-0426: un modulo chiede al Concilio scelte, battute e testi; ADR-0427: l'ora, la luce, pioggia, neve e nebbia per regione; nessun modulo del seme le usa ancora, OpenRouter non provato), `T790` (ADR-0425, `world.society`), `T777` (ADR-0424, il livello dell'Ingegnere; non provato a pagamento; con la via diretta ad Anthropic la lobby in molti mostra i nomi di Google), `T772` (ADR-0423, riprendere un file dal seme; in molti solo dai test → `T743`), `T785` (ADR-0422, i registri letti da Lua), `T773` (ADR-0421, gli eventi), `T770` (ADR-0420, il treno del Concilio; mancano treni sotto il suolo, tetto che si apra per chi è a bordo, binario in piano lungo le fermate; il resto → `T743`), `T794` (ADR-0418, vale dopo il riavvio), `T771` (ADR-0417, il Contratto; restano dichiarati `free_real`, `precincts`/`delves` → `T795`, `persist`, premesse, tag dei tileset). I precedenti: `dossier Txx`.

## Attese dall'autore

- **D/T786 (aperta il 24/12, `domande/T786.md`):** 1) il testo libero dei moduli parte solo su OpenRouter a ritenzione zero, consiglio A (resta così); 2) **la chiave di OpenRouter dell'autore ha finito il limite (403): ogni chiamata su quella via fallisce**; quando la alza, un task piccolo rilancia `lab/scripts/domande-lua-prova.ts -- --via openrouter` (pochi millesimi).
- **D/tempo (aperta il 24/12, `domande/tempo-atmosferico.md`):** pioggia, neve e nebbia in un modulo del seme dopo `T784`; consiglio A (circa 4 %).
- **D/npm-test (aperta il 24/12, `domande/npm-test.md`):** `npm test` nei worktree dei task parte col vitest sbagliato e non esegue niente; consiglio A, tre righe di `package.json`; nello stesso task piccolo, l'ora giusta dei limiti di `agy`.
- **Accesso della CLI di Claude:** scade fra il 30/12 e il 02/01 (lo dice la CLI, `claude -p`, ancora così il 24/12 alle 13:30): l'autore rifà `claude auth login` prima del 30/12, se no si fermano i task su Claude e l'orchestratore. Ricordarlo finché la data non cambia.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `limiti.conto.claude: 1` e `moltiplicatoreStima: 1` restano invariati salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude, 2 `agy` con `neon` a 2); **due Claude insieme fino al 24/12 17:00 CET** (autore, D/due-Claude A: il secondo si lancia con `lancia Txx --rischio`, `config.json` non cambia), **poi di nuovo uno solo** (`limiti.conto.claude: 1`, salvo `p0`); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza.

## Ultime 2 epoche

- **1247 (claude):** finestra 5h di Gemini finita alle 13:58: `T791` e `T781` sospesi fino alle 16:13.
- **1248 (claude):** `T782` nel base (0.14.48); i suoi due punti aperti nei blocchi di `T784` e `T788`; si aspetta `T787` per il riavvio.
