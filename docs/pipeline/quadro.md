# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 6/12/2026 10:20 CET, epoca 1031 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`** (epoca 1031): finestra 5h Claude/Fable **78 %** (reset 6/12 **13:09 CET**); settimana Claude **23 %**, Fable **33 %** (reset 10/12 17:00 CET). `Gemini Models` 5h **100 %** (reset 6/12 14:13 CET), settimana **94 %** (reset 12/12 22:55 CET).
- **Generatore (`claude`, abbonamento `api: false`):** tutti finiti (`neapolis`, `orichalcum`, `sidera`, `aurora`, `astra`, `thalassa`).
- **Catena di T659 (ADR-0342, il mondo dalla libreria): chiusa.** L1-L9 e L11 integrati (`T660`-`T669`, ADR-0344-0352, 0354); L10 (sostituzione) non si fa (D/T659 1 B). `T669` (L11): giro della libreria sui sei universi (tag `prima-del-giro-della-libreria`, misure in `lab/banco/libreria-mondo/giro.md`). I difetti del giro corretti da `T674` (kernel 0.13.39, ADR-0355). Restano, da proporre: ambienti dei pianeti nelle zone comuni di astra, carte vecchie con «di Valmora», regioni già viste in acqua sul bordo; promesse di persone e osteria di orichalcum alla prossima corsa del direttore (non provato).
- **Step 44 (MJ, complessi e sottosuolo):** A1, M, U (`T635`), `T640`, `T644`, `T645`/`T647`, `T646`, `T650` (ADR-0335), `T651`/`T653` (ADR-0334), `T654` (arredo complessi, ADR-0337), `T656`/`T657` (ADR-0338) integrati. Resta la prova nel browser del sottosuolo; da proporre un task per il generico `structure` per `setting`.
- **Terreno 3D e acqua (step 45):** C1-C10, `T604`, `T481`, `T483`, `T485` integrati.
- **Assistente editor (A1-A6):** catena chiusa con `T631` (sicurezza verde). Suite sul base verde salvo 2 rossi locali dell'autore (`forte-handmade`).
- **Spazio (S6):** `T450` integrato (ADR-0332; non provato contro Gemini reale).
- **Fasi, pipeline e piattaforma:** `T648` (ADR-0331, sopravvivenza a rete che cade), `T692` (ADR-0356, `limiti.conto.claude: 1`) e `T693` (`.pipeline/PIANO.md`) **attivi**; `T576`, `T649` (ADR-0330), `T641` (ADR-0324), `T642` (ADR-0325, prova graphify fino al 22/12), `T369` (endpoint modelli aperti, ADR-0336, V-057 chiusa), via diretta Anthropic (`T585`, `T587`) integrati. Kernel attuale: **0.13.41** (`T687` e `T681` hanno la stessa versione).

## Pronti e priorità

- **Automatica dal 6/12 04:08 CET (fine di `T680`):** in corso `T679`; pronti `T684 T682 T678 T689 T690 T685 T688 T683 T686 T676` (`T676` a p90 finché l'autore non decide la divisione); al più un Claude alla volta (`limiti.conto.claude: 1`).
- **Proposta in attesa dell'autore (da `T675`):** dividere `T676` in a (porta e piani controllati a ogni taglia, una Media ha un piano), b (al posto di un modello mancante la casa comune del mondo, non il generico del seme; domanda: aurora tiene la Casetta?), c (set dei complessi non più scelto dal nome «aurora»), d (tetto alla ripetizione nel compositore, decisione dell'autore su quanta), e (riparazioni a pagamento, ~0,3 $ a Media, ~0,6 $ a Grande). Resoconto in `lab/banco/miniature/`.
- **D/T680 in attesa dell'autore:** 8 domande sulla planimetria dei complessi (`domande/T680.md`, studio `docs/design/planimetria-complessi.md`); catena P1-P6 (~27 % + 4 verifiche nel browser) da approvare, non pianificata.
- **Integrati di recente:** `T681` (`19524dea`, ADR-0359, `FURNISHING` 4: nessun mobile in una porta né sulla casella davanti, ogni piano; suite, typecheck, build verdi; browser verificato su copia di neapolis; non provati con la versione finale torre e blocchi di aurora/steampunk), `T687` (kernel 0.13.41, ADR-0358: un pelo solo per l'acqua ferma del rilievo vero, cascate solo ai dirupi; thalassa da 58 gradini sui bordi a 0; suite e typecheck verdi; browser verificato su copia di thalassa; non provato in molti nel browser), `T677` (kernel 0.13.40, ADR-0357: il timone va dove dicono i tasti in direzione del mondo, chi lo tiene ha almeno `HELM_POWER` 0,4; browser verificato su copie di thalassa e neapolis; suite intera non rilanciata dopo l'ultima correzione; aperti: l'ancora nello stagno di thalassa incastra lo scafo, «Sali a bordo» due volte nel menu della barca), `T680` (studio della planimetria: celle di corridoio 49 % dei vani di neapolis, prova su 43 complessi in `lab/strutture-modulari/planimetria/`, niente codice del gioco; suite e typecheck verdi), `T675` (indagine sulle strutture in miniatura: quattro cause con prova, script `lab/scripts/strutture-in-miniatura.ts`, nessun cambio al kernel), `T693`+`T694` (`c4959c0b`, `60657b5a`: `PIANO.md` spostato in `.pipeline/PIANO.md`, `docs/pipeline/PIANO.md` rimosso; 420 file, 5233 test e typecheck verdi), `T692` (ADR-0356, `limiti.conto.claude: 1` per claude/fable/sonnet/haiku; 420 file, 5231 test e typecheck verdi), `T691` (pipeline: rinomina del grafo del base che riprova, copie temporanee ignorate), `T674` (kernel 0.13.39, ADR-0355, 7 difetti del giro corretti nel kernel e nei sei universi dopo il tag `prima-di-T674`; suite e typecheck verdi; browser verificato su copie), `T669` (kernel 0.13.38, ADR-0354, L11 sui sei universi; 100-163 chiamate e 1,1-2,3 M token a universo, sopra la previsione; browser verificato offline in tutti e sei; suite intera non rilanciata dopo l'ultima correzione), `T673` (ADR-0353, ripiego sul bioma e a contrade: senza terre comuni ambienti alla pari sul loro bioma, `madeBiome`; niente più «Deserto» accanto al parco di neapolis, verificato nel browser su copia; suite intera non rilanciata dopo l'ultima riga di `sys.work`; trovato e non corretto: il bioma fatto legge le lettere come la bozza, brecciolino sulla `n` della neve), `T671` (kernel 0.13.37, `Network.ramps` come i livelli sono alla fine nei luoghi aspri; verificato nel browser offline sul Far West; non provato in molti né su neapolis), `T672` (kernel 0.13.36, terre comuni solo nel mondo di casa, mai sui pianeti; solo test offline), `T668` (kernel 0.13.35, ADR-0352, una via sola: ogni luogo lo compone il kernel, `chunk.plan` tolto, quartiere e cose nuove dall'arricchimento, manopola dei luoghi solo ritmo; verificato online su copia di neapolis, 0,07 $ l'ora di arricchimento; non nascono più dai luoghi nuovi cose in enclave, fondale/cantina, nomi a terra, nome dell'isola, Gargantuesca chiesta; trovati e non corretti: rampe sovrascritte in `Network.ramps` nei luoghi aspri, nomi delle terre comuni sui pianeti, «Deserto» accanto al parco di Neapolis), e prima (`T658`-`T667`) nel diario.
- **Riparazioni da proporre all'autore quando opportuno:** `lab/scripts/edifici-piccoli.ts --ripara` su `neapolis`; `npm run genera -- orichalcum --modelli 30 --tetto 5` su `orichalcum`.

## Attese dall'autore

- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull'abbonamento (`api: false`, confermato 2/12 anche coi crediti API ricaricati); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (p0 la scavalca); nessun ripiego; `fable` riattivato il 3/12 per `T659`; `neon` fuori dalla prova su `agy` per programmazione e kernel senza browser (fuori sicurezza principale, studi di architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Un solo Claude (autore, 5/12 22:44 CET):** Claude e Fable condividono la sessione 5h; al più 1 task alla volta sulla famiglia Claude (claude, fable, sonnet, haiku), salvo `p0`, retto da `limiti.conto.claude: 1`. `agy`/Gemini non toccati.
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).
- **Prova del grafo del codice (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con graphify; dopo il 22/12 i numeri all'autore.

## Ultime 2 epoche

- **1031 (claude):** `T681` finito e integrato (`19524dea`); parte `T679`.
- **1030 (claude):** `T687` finito e integrato (`6e8f1599`); parte `T681`.
