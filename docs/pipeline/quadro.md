# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 24/12/2026 alle 05:00 CET, epoca 1230 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`** (dalle 03:03 CET del 24/12, dopo il reset): `claude`/`fable`/`sonnet`/`haiku` 5h **58 %** alle 04:57 (reset **08:00 CET**), settimana `all models` **47 %**, `Fable` **14 %** (reset 24/12 17:00 CET; un task `max` ne prende 10-18 punti: `T786` può esaurirla prima di finire, allora riprende da solo dopo le 17:00; **promozione Anthropic fino al 03/01/2027: limiti raddoppiati**); `Gemini Models` settimana **79 %** (reset 29/12 06:08 CET), 5h **100 %** (reset 09:53 CET); `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: l'autore forza i lanci (`lancia Txx --rischio`) senza fermarsi per la finestra 5h fino al reset settimanale di gio 24/12 17:00 CET.
- **Generatore (`claude`, abbonamento `api: false`):** acceso, fermo per nessun universo da generare; giri `voci-sole` e `mobili` chiusi su tutti gli universi; `sidera` e `orichalcum` (modelli-mancanti) a tetto fino al 24/12.
- **Catena di T659 (ADR-0342, il mondo dalla libreria): chiusa.** L1-L9, L11 e `T713` integrati. Restano regioni già viste in acqua sul bordo.
- **Step 44 (MJ, complessi e sottosuolo), Terreno 3D e acqua (step 45), Assistente editor (A1-A6), Spazio (S6):** chiusi (base verde salvo rossi solo locali di questo worktree, da file dell'autore: 2 `forte-handmade`, 1 `docs/.tmp` in `documenti.test.ts`; S6 non provato su Gemini reale).
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify **tolto** (`T766`, ADR-0409; studio e prove in `docs/archivio/`). Kernel attuale: **0.14.36** (`T770` via `T796`, ADR-0420). **Versioni già date**, perché due rami con lo stesso numero non fanno conflitto e git non lo dice: `0.14.37` `T773`, `0.14.38` `T785`, `0.14.39` `T772`, `0.14.40` `T786` (scritte nei blocchi di `T797`, `T785`, `T786`; quella di `T772` va nel suo task di merge). **`AGENTS.md` a 53 997 byte, tetto sceso a 54 KiB (1 299 di margine)**: chi aggiunge deve spostare il «come» nei dettagli.

## Pronti e priorità

- **Taglia minima abitabile (`T700` → `T717`-`T722`):** chiusa (`T717`-`T722` e `T676d` integrati).
- **Catena delle scale (`T696` + `D/fuori-griglia` A → `T723`-`T744`):** Tappa 1 chiusa (`T723`-`T728` integrati), Tappa 2 chiusa (`T729`-`T733` integrati, ADR-0390, 0396, 0398, 0399, 0403), Tappe 3-5 (`T734`, `T735`, `T741`, `T742` integrati, ADR-0400..0402, 0404; `T740` via `T763`, ADR-0405; `T736` integrato, ADR-0406; `T737` integrato, ADR-0410; `T738` integrato, ADR-0411; `T739` integrato, ADR-0412; `T744` integrato, ADR-0413; resta la prova `T743` C21, approvata, dopo `T770`).
- **Idrografia (`T698`, `T701`-`T708`):** chiusa (`T701`-`T708` integrati); restano riva dei laghi e chiuse (C19); darsena fatta da `T741`.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415, studio `docs/design/confine-kernel-universo.md`. **D/T768 chiusa (autore 23/12: tutto in Fase I) → catena `T771`-`T793`, tutta approvata, circa il 93 % di una settimana.** In coda `T795` (il Concilio scrive impianti e ipogei; approvato dall'autore il 24/12, priorità 42, dopo `T770` e `T781`). Minimo per la 1.0.0: `T771`-`T777`. `T771` (Contratto) e `T776` (mancanze di primitive) integrati; `T778` e `T779` aspettano `T743`; `T788` prende la forma dal banco di `T787` (dirlo all'autore prima del lancio). Su `neon`, in parallelo a Claude: `T779`, `T793` (`T776` integrato); `fable`: `T773`, `T786`, `T788` (`T771` integrato). Spese API ammesse: `T787` 5 $, `T786` 1 $.
- **Prima di tutto (autore, 24/12: finire i crediti di Fable entro le 17:00 CET, senza interrompere niente né saltare dipendenze):** `T773` (finito alle 04:56 CET) → il suo merge `T797` (`neon`) → `T785` (`claude`, extra) → `T786` (`fable`, max), in fila per le dipendenze: appena uno finisce, `integra` e `lancia` il successivo con `--rischio`. Nel secondo posto solo task leggeri (`T772`, poi `T777`); **`T743` dopo il reset delle 17:00**, perché le sue Genesi prenderebbero la finestra 5h alla catena.
- **In corso (due):** `T797` su `neon` (high, dalle 04:57 CET: il merge di `T773`, solo test mirati e typecheck), `T772` su `claude` (high; `b1f1ca2a`, lavoro finito, suite intera nel turno dalle 04:47 CET, circa 40 minuti).
- **Prossime mosse:** `T797` finito → `integra T797`, `integra T773`, `lancia T785 --rischio` (suite intera sua, la prima dopo il merge); `T785` finito → `integra T785`, `lancia T786 --rischio`.
- **`T772` finito → non integrarlo subito:** aspetta che `T785` sia nel base, così i conflitti in `kernel.ts` restano fuori dalla catena; poi un task di merge su `neon` che lo porta a `0.14.39`. **`T777` non prima del reset delle 08:00 CET**: con due task la finestra scende di circa 27 punti l'ora.
- **Riavvio da dare:** `T794` è integrato ma il suo codice vale solo dopo `riavvia --dopo`, che ferma i lanci nuovi: darlo **quando `T786` è lanciato o tra due task della catena se non gira altro**, comunque prima di `T743`. Fino ad allora, se un task si ferma sul limite con un comando in sottofondo, dopo il reset (08:00 CET) `interrompi Txx` e `riprendi Txx`.
- **Ordine approvato dall'autore (23/12, D/dopo-T744 chiusa):** `T767` (integrato) → `T770` (integrato) → `T743` (dopo il reset del 24/12 17:00; Genesi nuove di `neapolis`, `orichalcum`, `aurora` in copia; **solo abbonamento, `--via coda`, mai le API, tetto 10 % della settimana per universo**). Poi la catena dello step 46 per priorità (19-41). Dopo `T743` si dà la libreria coi treni agli universi veri: da chiedere all'autore, oggi non hanno reti.
- **Integrati di recente:** `T770` via `T796` (`dba23e1d`, il Concilio scrive il mezzo che manca a una linea: `net.service.ride`, classe `railcar`, genere `rides`, ADR-0420, 0.14.36; browser da soli su una copia di `orichalcum`; suite con 4 timeout sotto carico, verdi da soli; mancano treni sotto il suolo, tetto intero che si apra per chi è a bordo, binario in piano lungo le fermate; non provati in molti, tocco, Genesi vera (→ `T743`)), `T776` (`a829dae8`, le mancanze di primitive in `world/shortfalls.json`: esito `gap` e `needs`, ADR-0419, 0.14.35; non provati modelli veri con `missing`), `T794` (`789390bf`, un task fermo sul limite riprende da solo 3-4 minuti dopo il reset, ADR-0418; non provato nella pipeline viva), `T771` (`7dbc39d2`, il Contratto vivente, ADR-0417, V-064 chiusa; restano dichiarati `free_real`, `precincts`/`delves` (→ `T795`), `persist`, premesse, tag dei tileset, 17 commit senza carte; non provati i modelli veri col riferimento generato). I precedenti e ciò che manca: `dossier Txx`.

## Attese dall'autore

- **Accesso della CLI di Claude:** scade fra il 30/12 e il 02/01 (`claude auth status --text`, ancora così il 24/12 alle 03:16): l'autore rifà `claude auth login` prima del 30/12, se no si fermano i task su Claude e l'orchestratore. Ricordarlo finché la data non cambia.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `limiti.conto.claude: 1` e `moltiplicatoreStima: 1` restano invariati salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude, 2 `agy` con `neon` a 2); **due Claude insieme fino al 24/12 17:00 CET** (autore, D/due-Claude A: il secondo si lancia con `lancia Txx --rischio`, `config.json` non cambia), **poi di nuovo uno solo** (`limiti.conto.claude: 1`, salvo `p0`); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base.

## Ultime 2 epoche

- **1229 (claude):** integrati `T796` e `T770` (kernel `0.14.36`, ADR-0420); scritto `T797` per il merge di `T773`; `T772` finito di scrivere, da integrare dopo `T785`.
- **1230 (claude):** `T773` finito (`0e8cd800`, ADR rinumerato a 0421, V-065 nata chiusa), conflitti attesi, `T797` lanciato; versioni e ciò che `T773` lascia nei blocchi di `T785`, `T786` e `T782` (`world.open` dentro un evento, in molti).
