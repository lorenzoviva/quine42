# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 30/11/2026 00:50 CET, epoca 861 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`** (epoca 843, dopo il reset).
- **Obiettivo imminente (scadenza 1/12):** chiudere la catena **M** (`T591`-`T595` a p1, più `T596`-`T598` a p1) prima di rigenerare dal seme coi **~36,53 $ residui** di crediti API Anthropic (63,47 $ / 100 $ già spesi sul giro `a1` di 5 universi, finito il 28/11). `T595` integrato il 29/11 15:53; `T598` integrato il 29/11 16:46; `T596` integrato il 29/11 17:15 (kernel 0.12.15, ADR-0304, ~1,75 $ API: residui ~34,8 $); restano `T597` e la catena del sottosuolo `T610`-`T614` (termine 30/11 22:00 CET).
- **Catena A1 (allineamento MJ, step 44):** chiusa (T525-T539 + T571 integrati).
- **Strutture modulari (step 44, catena M):** **T591 (M1, ADR-0295)**, **T592 (M2, ADR-0297)**, **T593 (M3, ADR-0299, kernel 0.12.11)** **T594 (M4, ADR-0301, via T607, kernel 0.12.13)** e **T595 (M5, quartieri, ADR-0302, kernel 0.12.14)** integrati. **T598** (studio del sottosuolo, catena U1-U4 ~22 %) integrato; D1-D6 chiuse dall'autore (A a tutte, D3 con la **scala a pioli** del kernel, `T610`) → catena U1-U4 `T611`-`T614` a p1, da finire prima della rigenerazione; **T596** (M6) integrato, D1-D5 chiuse → `T615`-`T620` a p1 (prima della rigenerazione); **T597** (M7, ADR-0307) integrato.
- **Terreno 3D e copertura (step 45):** rilievo vero, fondale, cascate, strati, regola 10 e copertura C1-C10 (`T545`-`T553`, `T600`) integrati (kernel 0.12.9). Proposto `T604` (rune per terra in molti, p3, da approvare).
- **Fasi e piattaforma:** Fase I/II in corso (run #2: `T510`-`T514` integrati; `T512` motorino, ADR-0300, kernel 0.12.12); via diretta Anthropic (`T585`, `T587`) integrata; Fase IV open beta preparata (da provare su VM con `T45f`). Acqua/spazio (step 37): restano `T444`, `T450`.

## Pronti e priorità

- **Integrazioni in fila:** `T617` (collaudo su tre semi, kernel 0.12.20, ADR-0309) integrato il 30/11 00:49. Ordine delle versioni da qui: `T623`/`T620` 0.13.0 (ADR al primo libero, 0310) → `T625`/`T615` 0.13.1 (0311); `integra` rinumera. `T623` (`claude`, p1) è pronto; dopo, `integra T623` e `integra T620`; poi `T625`, `integra T625` e `integra T615`. `T621` (`neon`) in corso fa il merge di `T581`, poi `integra T621` e `integra T581`.
- **Pronti in coda:** p1 `T612` (U2, max 8 %, browser), `T618`; poi `T613` (U3), `T614` (U4). In corso `T621`. **Tolti dall'approvazione (autore 30/11):** `T481`, `T483`, `T583`.
- **Da approvare:** `T369`, `T604`, `T481`, `T483`, `T583`, la catena A1-A6 dell'assistente dell'editor (D/T521 chiusa: A a tutte).
- **Crediti al 29/11 15:55 CET:** `claude` settimana 99 % (reset 3/12 16:59 CET), 5h 90 % (reset 20:19 CET), slot 3; API Anthropic 63,47 $ / 100 $; `agy` 75 % settimana, 89 % 5h (reset 15:58 CET).

## Attese dall'autore

- **Approvazioni pendenti:** `T369`, `T604` (rune per terra in molti, p3).
- **Rigenerazione dal seme (decisa 29/11 03:15):** `T591`-`T595` integrati: ora l'autore può decidere quali universi e con che tetto sui ~36,53 $ API residui (niente task, niente `--rigenera` della casa comune; termine 30/11 22:00 CET).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Accelerare lo step 44 (autore 30/11):** prima la catena U (`T612`-`T614`) e gli ausiliari della M (`T617`, `T618`, `T616`); gli altri task restano da approvare finché non è chiusa.
- **Regime incrementato:** sfruttare la settimana di Claude (slot pieni, sforzi alti) per chiudere la catena **M** (`T591`-`T595` e `T596`-`T598`) entro il 30/11 22:00 CET prima di spendere i ~36,53 $ API residui (scadono l'1/12).
- **Presenza dell'autore:** presente (registrare qui eventuali future finestre di assenza).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (priorità 0 la scavalca); nessun ripiego; `fable` sospeso; `neon`/`hydrogen`/`orchestrator` su `agy` senza browser (mai architettura, kernel, sicurezza o MarkovJunior).
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).

## Ultime 2 epoche

- **861 (claude):** integrato `T617` (0.12.20, ADR-0309).
- **865 (claude):** integrati `T623`, `T620` (0.13.0), `T621`, `T581` (ADR-0311) e `T582` (ADR-0312, controlli della documentazione).
