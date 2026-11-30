# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 30/11/2026 18:55 CET, epoca 881 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `neon`** (epoca 881, passaggio automatico da `claude` per limite 5h; reset `claude` 5h alle **19:20 CET**).
- **Rigenerazione dal seme (autore 30/11):** crediti API reali 77,46 $ di 100 $ (registro 63,47 / `tettoApi` 86,01, residui **22,54 $**). Ordine: neapolis (moderno, molti) con tutto il tetto, poi orichalcum, sidera, aurora. Vecchi in `universes/<nome>-012/`. `T638` e `T634` integrati (ADR-0320, kernel 0.13.7). Generatore **spento** (serve riavvio di `orchestra` per avere `--porta` in `esegui`); neapolis a mano delle 16:10 si è fermato (`luogo -2,-1 non si è pianificato` dopo 20 passi). **La generazione riparte solo a `T635` integrato**; la via diretta ha tetto 10 $/giorno; l'1/12 il registro riparte da 0 (fermare a mezzanotte se gira ancora).
- **Step 44 (MJ, strutture modulari e sottosuolo):** A1 chiusa; catena M (`T591`-`T598`, `T615`-`T620`, `T634`, `T637`/`T616`) e catena U (`T611`-`T614`) integrate; resta **`T635`** (U3b passante sotto l'anello, in corso su `claude`, già committato, in coda su `turno test`). Manca la prova nel browser del sottosuolo dei complessi.
- **Terreno 3D e copertura (step 45):** C1-C10 integrati; **`T604`** (rune per terra in molti) in corso su `claude` (tiene `turno test`); pronti `T481`, `T483` (acqua/immersione, p4).
- **Assistente editor (A1-A6, D/T521 chiusa):** `T627` (A2) integrato; `T626` (A1) rimesso in coda su `claude`; `T628`-`T631` (A3-A6) bloccati su `T626` e ancora da approvare.
- **Fasi e piattaforma:** Fase I/II in corso (run #2: `T510`-`T514` integrati); via diretta Anthropic (`T585`, `T587`) integrata; Fase IV open beta preparata (`T45f` su VM); acqua/spazio (step 37): restano `T444`, `T450`.

## Pronti e priorità

- **In corso / ripresa su `claude`:** `T635` (p1, in coda su `turno test`), `T604` (p3, tiene `turno test`), `T583` (sospeso per limite 5h, riprende dopo le **19:21 CET**), `T626` (rimesso in coda).
- **Pronti su `claude`:** `T481`, `T483` (p4, browser).
- **Crediti al 30/11 18:55 CET:** `claude` 5h 0 % (reset **19:20 CET**), settimana 73 % (reset 3/12 17:00 CET); `agy` (`neon`/`hydrogen`/`gemini`/`argon`) 5h 100 % (reset 23:51 CET), settimana 52 % (reset 3/12 18:11 CET).

## Attese dall'autore

- **Approvazioni pendenti:** `T369`, `T628`-`T631` (A3-A6 assistente editor, dopo `T626`).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** riparte solo a **`T635` integrato** (generatore spento; riavviare `orchestra` prima di accenderlo così `esegui` usa `--porta`).
- **Task interrotti:** tutti ripresi (`T627` integrato; `T635`, `T604` in corso; `T583` in pausa limite 5h; `T626` rimesso in coda).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (priorità 0 la scavalca); nessun ripiego; `fable` sospeso; `neon`/`hydrogen`/`orchestrator` su `agy` senza browser (mai architettura, kernel, sicurezza o MarkovJunior).
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).

## Ultime 2 epoche

- **879-880 (claude):** chiarito «al termine»; ripresi `T635`, `T627`, `T583`, `T604`; integrato `T627` (Sonnet/Haiku 5.5 in OpenRouter, kernel 0.13.7).
- **881 (neon):** passaggio da `claude` per limite 5h (reset 19:20 CET); `T583` sospeso fino alle 19:21 CET; `T626` rimesso in coda.
