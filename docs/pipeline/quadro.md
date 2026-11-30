# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 30/11/2026 15:57 CET, epoca 878 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`** (epoca 843, dopo il reset).
- **Rigenerazione dal seme (autore 30/11 11:10):** crediti API reali 77,46 $ spesi di 100 $ (il registro ne conta 63,47 dopo il blackout): restano **22,54 $**, quindi `tettoApi` 86,01 sul registro. Ordine: neapolis (moderno, molti) con tutto il tetto, poi se avanza orichalcum (steampunk), sidera (futuristico), aurora (medievale, singola). I vecchi sono in `universes/<nome>-012/` (repository intatti, progressi rinominati). **T638 e T634 integrati** (T634: ADR-0320, kernel 0.13.7); Il generatore della pipeline partiva **senza `--porta`** (`esegui` ha ancora il codice di prima di T638: va riavviato `orchestra`): fermato (1,06 $ di Genesi persa) e **spento**; neapolis gira **a mano** dalle 16:10 CET (processo 32776, `--porta neapolis-012`, 10 carte portate, log `.pipeline/log/generatore-neapolis-porta-2026-11-30T1610.log`). La via diretta ha un **tetto di 10 $ al giorno**: oggi non si spendono i 22 $. Orichalcum, sidera, aurora dopo il riavvio di `orchestra`, col generatore. Il 1/12 il registro cambia mese e riparte da 0: fermare il generatore a mezzanotte se gira ancora.
- **Catena A1 (allineamento MJ, step 44):** chiusa (T525-T539 + T571 integrati).
- **Strutture modulari (step 44, catena M):** **T591 (M1, ADR-0295)**, **T592 (M2, ADR-0297)**, **T593 (M3, ADR-0299, kernel 0.12.11)** **T594 (M4, ADR-0301, via T607, kernel 0.12.13)** e **T595 (M5, quartieri, ADR-0302, kernel 0.12.14)** integrati. **T598** (studio del sottosuolo, catena U1-U4 ~22 %) integrato; D1-D6 chiuse dall'autore (A a tutte, D3 con la **scala a pioli** del kernel, `T610`) → catena U1-U4 `T611`-`T614` a p1, da finire prima della rigenerazione; **T596** (M6) integrato, D1-D5 chiuse → `T615`-`T620` a p1 (prima della rigenerazione); **T597** (M7, ADR-0307) integrato.
- **Terreno 3D e copertura (step 45):** rilievo vero, fondale, cascate, strati, regola 10 e copertura C1-C10 (`T545`-`T553`, `T600`) integrati (kernel 0.12.9). Proposto `T604` (rune per terra in molti, p3, da approvare).
- **Fasi e piattaforma:** Fase I/II in corso (run #2: `T510`-`T514` integrati; `T512` motorino, ADR-0300, kernel 0.12.12); via diretta Anthropic (`T585`, `T587`) integrata; Fase IV open beta preparata (da provare su VM con `T45f`). Acqua/spazio (step 37): restano `T444`, `T450`.

## Pronti e priorità

- **Integrazioni:** catena U chiusa (`T612`-`T614`); `T637` ha integrato `T636`/`T616` (set steampunk vittoriano, ADR-0318) sopra `T614`: kernel 0.13.6, tutti integrati il 30/11 11:09. Manca la prova nel browser del sottosuolo dei complessi.
- **Fermi fino alla fine della generazione:** `T635`, `T627`, `T583` (interrotti), poi `T604`, `T626`, `T481`, `T483`: a generazione finita `riprendi` di tutti.
- **Da approvare:** `T634` (regole dei tasselli nel prompt dell'Architetto, D3 B, prova pagata < 1 $, dopo `T633`), `T369`, `T604`, `T481`, `T483`, `T583`, la catena A1-A6 dell'assistente dell'editor (D/T521 chiusa: A a tutte).
- **Crediti al 30/11 11:10 CET:** `claude` settimana 78 % (reset 3/12 17:00), 5h 34 % (reset 11:20); `agy` 5h 100 % (reset 16:04).

## Attese dall'autore

- **Approvazioni pendenti:** `T369`, `T604` (rune per terra in molti, p3).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Accelerare lo step 44 (autore 30/11):** prima la catena U (`T612`-`T614`) e gli ausiliari della M (`T617`, `T618`, `T616`); gli altri task restano da approvare finché non è chiusa.
- **Regime incrementato:** sfruttare la settimana di Claude (slot pieni, sforzi alti) per chiudere la catena **M** (`T591`-`T595` e `T596`-`T598`) entro il 30/11 22:00 CET prima di spendere i ~36,53 $ API residui (scadono l'1/12).
- **Presenza dell'autore:** assente fino alle 18:00 CET del 30/11; orchestratore in autonomia, priorità a `T638` e `T634`.
- **Solo T638 e T634, poi la generazione (autore 30/11 15:00):** se parte un altro task, `interrompi` subito e lascia lo slot a T634/T638. **Dopo la generazione riprendere tutti i fermati** (`riprendi T635`, `riprendi T627` e ogni altro interrotto): non restano a lungo in «in corso».
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (priorità 0 la scavalca); nessun ripiego; `fable` sospeso; `neon`/`hydrogen`/`orchestrator` su `agy` senza browser (mai architettura, kernel, sicurezza o MarkovJunior).
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).

## Ultime 2 epoche

- **870-872 (claude):** integrati `T613` e `T614` (kernel 0.13.5, ADR-0317); `T616` in conflitto → `T636`.
- **873-874 (claude):** `T637` risolve il conflitto; integrati `T637`, `T636`, `T616` (kernel 0.13.6).
