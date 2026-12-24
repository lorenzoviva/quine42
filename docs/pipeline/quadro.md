# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 24/12/2026, epoca 1223 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`** (Opus 5.6 dal riavvio del 23/12 05:01 CET): `claude`/`fable`/`sonnet`/`haiku` 5h **23 %** alle 01:30 del 24/12 (reset **03:00 CET**), settimana `all models` **53 %**, `Fable` **25 %** (reset 24/12 17:00 CET; **promozione Anthropic fino al 03/01/2027: limiti raddoppiati**); `Gemini Models` settimana **89 %** (reset 29/12 06:08 CET), 5h **77 %** (reset 23/12 23:11 CET); `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: l'autore forza i lanci (`lancia Txx --rischio`) senza fermarsi per la finestra 5h fino al reset settimanale di gio 24/12 17:00 CET.
- **Generatore (`claude`, abbonamento `api: false`):** acceso, fermo per nessun universo da generare; giri `voci-sole` e `mobili` chiusi su tutti gli universi; `sidera` e `orichalcum` (modelli-mancanti) a tetto fino al 24/12.
- **Catena di T659 (ADR-0342, il mondo dalla libreria): chiusa.** L1-L9, L11 e `T713` integrati. Restano regioni già viste in acqua sul bordo.
- **Step 44 (MJ, complessi e sottosuolo), Terreno 3D e acqua (step 45), Assistente editor (A1-A6), Spazio (S6):** chiusi (base verde salvo 2 rossi locali `forte-handmade`; S6 non provato su Gemini reale).
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify **tolto** (`T766`, ADR-0409; studio e prove in `docs/archivio/`). Kernel attuale: **0.14.34** (`T767` e `T771` insieme: il prossimo task del kernel sale a 0.14.35). **`AGENTS.md` a 54 009 byte, tetto sceso a 54 KiB (1 287 di margine)**: chi aggiunge deve spostare il «come» nei dettagli.

## Pronti e priorità

- **Taglia minima abitabile (`T700` → `T717`-`T722`):** chiusa (`T717`-`T722` e `T676d` integrati).
- **Catena delle scale (`T696` + `D/fuori-griglia` A → `T723`-`T744`):** Tappa 1 chiusa (`T723`-`T728` integrati), Tappa 2 chiusa (`T729`-`T733` integrati, ADR-0390, 0396, 0398, 0399, 0403), Tappe 3-5 (`T734`, `T735`, `T741`, `T742` integrati, ADR-0400..0402, 0404; `T740` via `T763`, ADR-0405; `T736` integrato, ADR-0406; `T737` integrato, ADR-0410; `T738` integrato, ADR-0411; `T739` integrato, ADR-0412; `T744` integrato, ADR-0413; resta la prova `T743` C21, approvata, dopo `T770`).
- **Idrografia (`T698`, `T701`-`T708`):** chiusa (`T701`-`T708` integrati); restano riva dei laghi e chiuse (C19); darsena fatta da `T741`.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415, studio `docs/design/confine-kernel-universo.md`. **D/T768 chiusa (autore 23/12: tutto in Fase I) → catena `T771`-`T793`, tutta approvata, circa il 93 % di una settimana.** Minimo per la 1.0.0: `T771`-`T777`. `T771` (Contratto) integrato; `T778` e `T779` aspettano `T743`; `T788` prende la forma dal banco di `T787` (dirlo all'autore prima del lancio). Su `neon`, in parallelo a Claude: `T776`, `T779`, `T793`; `fable`: `T771`, `T773`, `T786`, `T788`. Spese API ammesse: `T787` 5 $, `T786` 1 $.
- **Prima di tutto (autore, 24/12: finire i crediti di Fable entro le 17:00 CET, senza interrompere niente né saltare dipendenze):** `T773` (in corso su `fable`, max) → `T785` (`claude`, extra) → `T786` (`fable`, max), in fila per le dipendenze: appena uno finisce, `integra` e `lancia` il successivo con `--rischio`. Nel secondo posto solo task leggeri (`T772`, poi `T777`); **`T743` dopo il reset delle 17:00**, perché le sue Genesi prenderebbero la finestra 5h alla catena.
- **In corso:** `T773` su `fable` (lanciato il 24/12 alle 01:25 con `--rischio`), `T770` su `claude` (dal 23/12 sera, alla suite finale), `T776` su `neon`. `T770` è nato prima di `T771`: al merge guardare Contratto, nucleo e versione.
- **Proposta da approvare:** `T795` (il Concilio scrive impianti e ipogei, scollamento lasciato da `T771`; dopo `T770` e `T781`).
- **Riavvio da dare:** `T794` è integrato ma il suo codice vale solo dopo `riavvia --dopo`, che ferma i lanci nuovi: darlo **quando `T786` è lanciato o tra due task della catena se non gira altro**, comunque prima di `T743`. Fino ad allora, se un task si ferma sul limite con un comando in sottofondo, dopo il reset (03:00 CET) `interrompi Txx` e `riprendi Txx`.
- **Ordine approvato dall'autore (23/12, D/dopo-T744 chiusa):** `T767` (integrato) → `T770` (un treno nella libreria dei mondi coi binari: Genesi e arricchimento lo chiedono) → `T743` (dopo il reset del 24/12 17:00; Genesi nuove di `neapolis`, `orichalcum`, `aurora` in copia; **solo abbonamento, `--via coda`, mai le API, tetto 10 % della settimana per universo**). Poi la catena dello step 46 per priorità (19-41). Dopo `T743` si dà la libreria coi treni agli universi veri: da chiedere all'autore, oggi non hanno reti.
- **Integrati di recente:** `T794` (`789390bf`, un task fermo sul limite riprende da solo 3-4 minuti dopo il reset, ADR-0418; 5 timeout sotto carico nella suite, test non rilanciati dopo il merge, non provato nella pipeline viva), `T771` (`7dbc39d2`, il Contratto vivente: registro `src/kernel/contract.ts`, `CENSUS` con `shape` e `writes`, `tests/contratto.test.ts`, `npm run contratto`, ADR-0417, V-064 chiusa; dopo il merge typecheck e test del Contratto verdi, suite intera non rilanciata; restano dichiarati `free_real`, `precincts`/`delves` (→ `T795`), `persist`, premesse, tag dei tileset, 17 commit senza carte; non provati i modelli veri col riferimento generato, 7 KB più lungo), `T767` (`4363115e`, chi viaggia in piedi in molti resta al suo posto sul pianale, ADR-0416, 0.14.34; browser in due schede; manca: dopo un silenzio lungo il treno balza ancora avanti con chi ci sta; non provati la scheda sospesa a lungo riguardata nel browser, nave o tram guidato col ritardo vero), `T768` (`b15c8372`, studio, ADR-0415, script `confine-*` e `contratto-matrice.ts`; nessun codice del gioco; 14 scollamenti del Contratto aperti; non provati tempi di Lua a macchina scarica, classi del censimento a mano, utilità del ciclo dell'Ingegnere), `T769` (`b94e05aa`, confine kernel/seme in esiti, dossier, consumi e pagina web, ADR-0414; non provato nella pipeline viva), `T744` (`7484d11c`, C22 vie del campo: strade maestre e ferrovie fuori griglia, ADR-0413, 0.14.33, V-063 chiusa; browser in due schede; suite non rilanciata intera dopo l'ultimo test adattato; mancano vie sulla terra già vista, incroci fuori dai nodi, arredo; non provati tipi scritti dalla Genesi, viadotto o galleria, maestra a piedi in molti), `T739` (`3173351a`, C17 stazioni e banchine rialzate, tabellone, pensiline, ADR-0412, 0.14.32; browser da soli; mancano deposito e binari doppi, mezzo su rotaia nella libreria degli universi veri, pensilina del tram in strada, arredo delle stazioni sotto il suolo, gente che aspetta; gli universi di prima non ricevono i moduli del seme; non provati in molti, ambientazioni con complessi attorno, stazione scritta da un modello vero, tocco; il posto della pensilina corretto ma non riguardato). I precedenti: `dossier Txx`.

## Attese dall'autore

- **`T795`:** approvarlo o no (chiesto in chat il 24/12).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `limiti.conto.claude: 1` e `moltiplicatoreStima: 1` restano invariati salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude, 2 `agy` con `neon` a 2); **due Claude insieme fino al 24/12 17:00 CET** (autore, D/due-Claude A: il secondo si lancia con `lancia Txx --rischio`, `config.json` non cambia), **poi di nuovo uno solo** (`limiti.conto.claude: 1`, salvo `p0`); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto; domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base.

## Ultime 2 epoche

- **1222 (claude):** `T771` integrato (ADR-0417), `T773` e `T776` lanciati, `T795` proposto.
- **1223 (claude):** `T794` integrato (ADR-0418), riavvio rimandato per non fermare la catena di Fable.
