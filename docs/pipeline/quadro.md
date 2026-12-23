# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 23/12/2026, epoca 1211 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`** (Opus 5.6 dal riavvio del 23/12 05:01 CET): `claude`/`fable`/`sonnet`/`haiku` 5h **100 %** alle 18:10 (reset **23/12 22:00 CET**), settimana `all models` **65 %**, `Fable` **43 %** (reset 24/12 17:00 CET; **promozione Anthropic fino al 03/01/2027: limiti raddoppiati**); `Gemini Models` settimana **95 %** (reset 29/12 06:08 CET), 5h **100 %** (reset 23/12 12:33 CET); `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: l'autore forza i lanci (`lancia Txx --rischio`) senza fermarsi per la finestra 5h fino al reset settimanale di gio 24/12 17:00 CET.
- **Generatore (`claude`, abbonamento `api: false`):** acceso, fermo per nessun universo da generare; giri `voci-sole` e `mobili` chiusi su tutti gli universi; `sidera` e `orichalcum` (modelli-mancanti) a tetto fino al 24/12.
- **Catena di T659 (ADR-0342, il mondo dalla libreria): chiusa.** L1-L9, L11 e `T713` integrati. Restano regioni già viste in acqua sul bordo.
- **Step 44 (MJ, complessi e sottosuolo), Terreno 3D e acqua (step 45), Assistente editor (A1-A6), Spazio (S6):** chiusi (base verde salvo 2 rossi locali `forte-handmade`; S6 non provato su Gemini reale).
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify **tolto** (`T766`, ADR-0409; studio e prove in `docs/archivio/`). Kernel attuale: **0.14.33** (`T744`, ADR-0413). **`AGENTS.md` a 61 135 byte, vicino al tetto di 60 KiB**: chi aggiunge deve spostare il «come» nei dettagli.

## Pronti e priorità

- **Taglia minima abitabile (`T700` → `T717`-`T722`):** chiusa (`T717`-`T722` e `T676d` integrati).
- **Catena delle scale (`T696` + `D/fuori-griglia` A → `T723`-`T744`):** Tappa 1 chiusa (`T723`-`T728` integrati), Tappa 2 chiusa (`T729`-`T733` integrati, ADR-0390, 0396, 0398, 0399, 0403), Tappe 3-5 (`T734`, `T735`, `T741`, `T742` integrati, ADR-0400..0402, 0404; `T740` via `T763`, ADR-0405; `T736` integrato, ADR-0406; `T737` integrato, ADR-0410; `T738` integrato, ADR-0411; `T739` integrato, ADR-0412; `T744` integrato, ADR-0413; resta solo la prova `T743` C21, che decide l'autore).
- **Idrografia (`T698`, `T701`-`T708`):** chiusa (`T701`-`T708` integrati); restano riva dei laghi e chiuse (C19); darsena fatta da `T741`.
- **Prima nel seme, poi nel kernel (step 46, richiesta dell'autore del 23/12, `docs/userchats/to-do-2026-12-23.md`):** `T768` lo studio (`fable`, max: confine, Contratto vivente col prototipo, T183 in Fase I, migrazione, Concilio, ADR della norma, domande), `T769` la riga `CONFINE:` e il calcolo dal diff (`neon`, insieme). **Il Contratto vero, la Tappa A e la Tappa B si pianificano solo dopo le risposte dell'autore a `domande/T768.md`**.
- **In corso:** `T768` su `fable`, `T769` su `neon`. Poi `T767` (approvato), appena si libera il posto di Claude.
- **Riavvio da fare con l'autore:** il codice di `T765` e `T766` (integrati) vale solo dopo `ferma --dopo` e un avvio a mano, un'ultima volta; da lì in poi basta `riavvia --dopo [Txx]`.
- **In attesa dell'autore (`domande/dopo-T744.md`):** un treno nella libreria, `T743` (pronto, ma lo decide l'autore: non lanciarlo da solo).
- **Integrati di recente:** `T744` (`7484d11c`, C22 vie del campo: strade maestre e ferrovie fuori griglia, ADR-0413, 0.14.33, V-063 chiusa; browser in due schede; suite non rilanciata intera dopo l'ultimo test adattato; mancano vie sulla terra già vista, incroci fuori dai nodi, arredo; non provati tipi scritti dalla Genesi, viadotto o galleria, maestra a piedi in molti; difetto aperto → `T767`), `T739` (`3173351a`, C17 stazioni e banchine rialzate, tabellone, pensiline, ADR-0412, 0.14.32; browser da soli; mancano deposito e binari doppi, mezzo su rotaia nella libreria degli universi veri, pensilina del tram in strada, arredo delle stazioni sotto il suolo, gente che aspetta; gli universi di prima non ricevono i moduli del seme; non provati in molti, ambientazioni con complessi attorno, stazione scritta da un modello vero, tocco; il posto della pensilina corretto ma non riguardato), `T738` (`f2f74c96`, C16 treni di più carrozze, aggancio e sgancio, corse a orario con cancelletti, ADR-0411, 0.14.31, V-062 chiusa; browser da soli; mancano un mezzo su rotaia nella libreria degli universi veri, treni sotto terra, doppi binari, tabellone e deposito (a `T739`), persone a bordo; non provati galleria e viadotto, servizio dal Concilio vero, tocco, in molti nel browser), `T737` (`40ce4d95`, C15 binario a curve ampie, scambi, mezzo `rail` da soli e in molti, ADR-0410, 0.14.30, V-061 chiusa; browser in due schede; mancano treni sotto terra, doppi binari, mezzi che nascono sui binari; non provati viadotto, due mezzi sullo stesso binario, mezzo su rotaia dal Concilio, tocco), `T766` (`51512106`, via graphify da pipeline e documenti, ADR-0409), `T765` (`dd689f56`, config riletta a ogni giro, `orchestra.sforzo` con selettore e `/sforzo`, `riavvia --dopo [Txx]`, ADR-0408; non provati la pipeline viva, `--effort` con la CLI vera nel turno dell'orchestratore, i clic sulla pagina), `T764` (`1f209bae`, Opus 5.6 nel provider `claude` e fra i modelli del gioco, predefiniti del gioco ancora 5.5, ADR-0407, 0.14.29; mancano banco pagato dello Scultore, prova di qualità e misura dei punti sulla 5.6), `T736` (`62d5bbd7`, C14 ipogei: miniere e dungeon a più piani, `delve.ts`, `world/delves.json`, ADR-0406, 0.14.28; browser su cripte di `aurora` e miniera di `orichalcum`; mancano vestito, bestie/trappole, carrelli su binari, ipogei dal Concilio; non provati multigiocatore e bocca nel colle). I precedenti: `dossier Txx`.

## Attese dall'autore

- **D/dopo-T744:** restano due domande (treno nella libreria, `T743`); più il riavvio da dare (`ferma --dopo`, poi avvio a mano): conviene dopo `T769`, che cambia anche lui la pipeline.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `limiti.conto.claude: 1` e `moltiplicatoreStima: 1` restano invariati salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude, 2 `agy` con `neon` a 2); **un solo Claude alla volta** (`limiti.conto.claude: 1`, salvo `p0`); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto; domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base.

## Ultime 2 epoche

- **1209 (claude):** integrato `T744`, scritto `T767`, tre domande all'autore.
- **1211 (claude):** richiesta «prima nel seme, poi nel kernel» pianificata in `T768` e `T769`, step 46.
