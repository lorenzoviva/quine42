# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 5/12/2026 19:10 CET, epoca 1001 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`** (epoca 1000): finestra 5h Claude/Fable **95 %** (reset 5/12 **21:20 CET**); settimana Claude **44 %**, Fable **54 %** (reset 10/12 17:00 CET). `Gemini Models` 5h **100 %**, settimana **78 %**.
- **Generatore (`claude`, abbonamento `api: false`):** tutti finiti (`neapolis`, `orichalcum`, `sidera`, `aurora`, `astra`, `thalassa`).
- **Catena di T659 (ADR-0342, il mondo dalla libreria): chiusa.** L1-L9 e L11 integrati (`T660`-`T669`, ADR-0344-0352, 0354); L10 (sostituzione) non si fa (D/T659 1 B). `T669` (L11): giro della libreria sui sei universi (tag `prima-del-giro-della-libreria`, misure in `lab/banco/libreria-mondo/giro.md`). I difetti del giro corretti da `T674` (kernel 0.13.39, ADR-0355). Restano, da proporre: ambienti dei pianeti nelle zone comuni di astra, carte vecchie con «di Valmora», regioni già viste in acqua sul bordo; promesse di persone e osteria di orichalcum alla prossima corsa del direttore (non provato).
- **Step 44 (MJ, complessi e sottosuolo):** A1, M, U (`T635`), `T640`, `T644`, `T645`/`T647`, `T646`, `T650` (ADR-0335), `T651`/`T653` (ADR-0334), `T654` (arredo complessi, ADR-0337), `T656`/`T657` (ADR-0338) integrati. Resta la prova nel browser del sottosuolo; da proporre un task per il generico `structure` per `setting`.
- **Terreno 3D e acqua (step 45):** C1-C10, `T604`, `T481`, `T483`, `T485` integrati.
- **Assistente editor (A1-A6):** catena chiusa con `T631` (sicurezza verde). Suite sul base verde salvo 2 rossi locali dell'autore (`forte-handmade`).
- **Spazio (S6):** `T450` integrato (ADR-0332; non provato contro Gemini reale).
- **Fasi, pipeline e piattaforma:** `T648` (ADR-0331, sopravvivenza a rete che cade; attivo dal prossimo riavvio), `T576`, `T649` (ADR-0330), `T641` (ADR-0324), `T642` (ADR-0325, prova graphify fino al 22/12), `T369` (endpoint modelli aperti, ADR-0336, V-057 chiusa), via diretta Anthropic (`T585`, `T587`) integrati. Kernel attuale: **0.13.39** (`T674`).

## Pronti e priorità

- **In corso e pronti (automatica):** nessuno. L'autore può fare la prova pagata (chiesto se c'è altro: risposto il 5/12 19:10).
- **Integrati di recente:** `T674` (kernel 0.13.39, ADR-0355, 7 difetti del giro corretti nel kernel e nei sei universi dopo il tag `prima-di-T674`; suite e typecheck verdi; browser verificato su copie), `T669` (kernel 0.13.38, ADR-0354, L11 sui sei universi; 100-163 chiamate e 1,1-2,3 M token a universo, sopra la previsione; browser verificato offline in tutti e sei; suite intera non rilanciata dopo l'ultima correzione), `T673` (ADR-0353, ripiego sul bioma e a contrade: senza terre comuni ambienti alla pari sul loro bioma, `madeBiome`; niente più «Deserto» accanto al parco di neapolis, verificato nel browser su copia; suite intera non rilanciata dopo l'ultima riga di `sys.work`; trovato e non corretto: il bioma fatto legge le lettere come la bozza, brecciolino sulla `n` della neve), `T671` (kernel 0.13.37, `Network.ramps` come i livelli sono alla fine nei luoghi aspri; verificato nel browser offline sul Far West; non provato in molti né su neapolis), `T672` (kernel 0.13.36, terre comuni solo nel mondo di casa, mai sui pianeti; solo test offline), `T668` (kernel 0.13.35, ADR-0352, una via sola: ogni luogo lo compone il kernel, `chunk.plan` tolto, quartiere e cose nuove dall'arricchimento, manopola dei luoghi solo ritmo; verificato online su copia di neapolis, 0,07 $ l'ora di arricchimento; non nascono più dai luoghi nuovi cose in enclave, fondale/cantina, nomi a terra, nome dell'isola, Gargantuesca chiesta; trovati e non corretti: rampe sovrascritte in `Network.ramps` nei luoghi aspri, nomi delle terre comuni sui pianeti, «Deserto» accanto al parco di Neapolis), `T667` (kernel 0.13.34, ADR-0351, promesse: chi nomina dichiara, terra libera, scheletro sbarrato nel non visto, `world/promises.json`; verificato nel browser su copia del seme; mancano dichiarazione nelle storie e nei cartelli, gente promessa a luogo già caricato, oggetto in contenitore mai aperto; non provato un modello vero), `T666`+`T670` (kernel 0.13.33, ADR-0350, direttore della libreria; prova Flash-Lite 0,041 $ per 12 contenuti; nessuna prova nel browser), `T665` (kernel 0.13.32, ADR-0349, `Council.absent`: senza Concilio niente «Altro…», fabbricazione libera e combinazioni nuove; testi di «Esamina»/«Leggi» tenuti in `world/looks.json`; verificato nel browser su copia di neapolis; universi di prima senza testi tenuti; non provato online coi modelli veri), `T664` (kernel 0.13.31, ADR-0348, riserva degli individui a nuclei e repertorio, «Parla» senza Concilio; verificato nel browser su copia di neapolis; universi esistenti senza riserva fino a L7/L11; «Altro…»/«Esamina» senza Concilio sono di L6; non provata la Genesi col Narratore vero), `T663` (kernel 0.13.30, ADR-0347, ruoli delle strutture e interni per ruolo dallo Scenografo alla Genesi; verificato nel browser su copia di neapolis; le tre strutture Medie vuote di neapolis restano senza mobili; ruoli negli universi esistenti col giro L11; non provata la Genesi con un modello vero), `T662` (kernel 0.13.29, ADR-0346, riserva dei nomi; verificato nel browser su copia di neapolis; mancano insegne senza cartello (L11/Fucina), nelle stanze dei complessi (L5), `sign` al client in molti; non provata la Genesi con un modello vero), `T661` (kernel 0.13.28, ADR-0345; non provata la Genesi con un modello vero), `T660` (kernel 0.13.27, ADR-0344, il compositore dei luoghi; difetti emersi da valutare: livelli server/client sottile in molti, via delle persone nel laboratorio di sidera), `T245i` (kernel 0.13.26, ADR-0343, vite lunghe; non fatti festa, casa comune, tomba, figli che crescono), `T245h` (kernel 0.13.25, ADR-0341; bivi del Narratore in `job.program`, del calendario e del viandante non fatti), `T658` (kernel 0.13.24).
- **Riparazioni da proporre all'autore quando opportuno:** `lab/scripts/edifici-piccoli.ts --ripara` su `neapolis`; `npm run genera -- orichalcum --modelli 30 --tetto 5` su `orichalcum`.

## Attese dall'autore

- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull'abbonamento (`api: false`, confermato 2/12 anche coi crediti API ricaricati); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (p0 la scavalca); nessun ripiego; `fable` riattivato il 3/12 per `T659`; `neon` fuori dalla prova su `agy` per programmazione e kernel senza browser (fuori sicurezza principale, studi di architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).
- **Prova del grafo del codice (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con graphify; dopo il 22/12 i numeri all'autore.

## Ultime 2 epoche

- **1001 (claude):** `T674` integrato (kernel 0.13.39).
- **1000 (claude):** l'autore chiede di sistemare i difetti di T669 prima di una prova pagata: `T674`.
