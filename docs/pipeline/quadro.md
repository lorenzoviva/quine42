# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 29/11/2026 15:32 CET, epoca 842 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `neon`** (epoca 842, dopo limite di `claude` prima del reset); ora reset Claude effettuato e `fermoFino` rimosso su `claude`/`sonnet`/`haiku` (torna su `claude` al prossimo cambio epoca o `/agente claude`).
- **Obiettivo imminente (scadenza 1/12):** chiudere la catena **M** (`T591`-`T595` a p1, più `T596`-`T598` a p1) prima di rigenerare dal seme coi **~36,53 $ residui** di crediti API Anthropic (63,47 $ / 100 $ già spesi sul giro `a1` di 5 universi, finito il 28/11). Termine di sicurezza: se `T595` non è integrato entro il **30/11 22:00 CET**, si rigenera comunque.
- **Catena A1 (allineamento MJ, step 44):** chiusa (T525-T539 + T571 integrati).
- **Strutture modulari (step 44, catena M):** **T591 (M1, ADR-0295)**, **T592 (M2, ADR-0297)**, **T593 (M3, ADR-0299, kernel 0.12.11)** e **T594 (M4, ADR-0301, via T607, kernel 0.12.13)** integrati. **T595 (M5)** in corso su `claude` (`xhigh`); pronto **T598** (sottosuolo, p1); bloccati **T596** (M6, p1) e **T597** (M7, p1) su `T595`.
- **Terreno 3D e copertura (step 45):** rilievo vero, fondale, cascate, strati, regola 10 e copertura C1-C10 (`T545`-`T553`, `T600`) integrati (kernel 0.12.9). Proposto `T604` (rune per terra in molti, p3, da approvare).
- **Fasi e piattaforma:** Fase I/II in corso (run #2: `T510`-`T514` integrati; `T512` motorino, ADR-0300, kernel 0.12.12); via diretta Anthropic (`T585`, `T587`) integrata; Fase IV open beta preparata (da provare su VM con `T45f`). Acqua/spazio (step 37): restano `T444`, `T450`.

## Pronti e priorità

- **In corso:** `T595` (M5, `claude`, p1, xhigh, 157 chiamate in corso sui tasselli varianti).
- **Pronti in coda:** p1 `T598` (`claude`, 4 %, high — #1 su Claude appena si apre uno slot), `T608` (`hydrogen`, 2 %, extra — integra `T580` senza occupare slot di Claude; poi `integra T608`, `integra T580`); p3 `T520` (`claude`); p4 `T481`, `T483` (`claude`).
- **Bloccati catena M:** `T596` (M6, p1, `claude`, 3 %) e `T597` (M7, p1, `claude`, 5 %), entrambi dopo `T595`.
- **Da approvare:** `T369`, `T604`.
- **Crediti al 29/11 15:32 CET:** `claude` settimana 100 % (reset 3/12 16:59 CET), 5h 100 % (reset 20:19 CET), `slot 1` (sale verso 3 da solo); API Anthropic 63,47 $ / 100 $ (generatore acceso, fermo); `agy` Gemini/Neon/Hydrogen 78 % settimana, 98 % 5h (reset 15:58 CET); `agy-opus` 100 %.

## Attese dall'autore

- **Approvazioni pendenti:** `T369`, `T604` (rune per terra in molti, p3).
- **Rigenerazione dal seme (decisa 29/11 03:15):** prima `T591`-`T595` a p1, poi l'autore decide quali universi e con che tetto sui ~36,53 $ API residui (niente task, niente `--rigenera` della casa comune; termine 30/11 22:00 CET).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Regime incrementato:** sfruttare la settimana di Claude (slot pieni, sforzi alti) per chiudere la catena **M** (`T591`-`T595` e `T596`-`T598`) entro il 30/11 22:00 CET prima di spendere i ~36,53 $ API residui (scadono l'1/12).
- **Presenza dell'autore:** presente (registrare qui eventuali future finestre di assenza).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (priorità 0 la scavalca); nessun ripiego; `fable` sospeso; `neon`/`hydrogen`/`orchestrator` su `agy` senza browser (mai architettura, kernel, sicurezza o MarkovJunior).
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).

## Ultime 2 epoche

- **842 (neon):** sbloccato `fermoFino` su `claude`/`sonnet`/`haiku` dopo il reset (100 % / 100 %); `T597` e `T598` portati a p1; `T608` spostato su `hydrogen` (extra, 2 %, p1) per lasciare Claude alla catena M.
- **840 (claude):** `T607` e `T594` integrati (kernel 0.12.13); `T595`, `T608` forzati a 1 %.
