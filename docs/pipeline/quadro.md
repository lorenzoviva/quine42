# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 29/11/2026 14:05 CET, epoca 838 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`** (epoca 838): settimana `week all models` 3 %, 5h 59 % (reset 16:00 CET).
- **Obiettivo imminente (scadenza 1/12):** chiudere la catena **M** (`T591`-`T595` a p1) prima di rigenerare dal seme coi **~36,53 $ residui** di crediti API Anthropic (63,47 $ / 100 $ già spesi sul giro `a1` di 5 universi, finito il 28/11). Termine di sicurezza: se `T595` non è integrato entro il **30/11 22:00 CET**, si rigenera comunque.
- **Catena A1 (allineamento MJ, step 44):** chiusa (T525-T539 + T571 integrati).
- **Strutture modulari (step 44, catena M):** **T591 (M1, ADR-0295)** e **T592 (M2, ADR-0297)** integrati (kernel 0.12.8). **T593 (M3, ADR-0299, kernel 0.12.11)** integrato (`34eb9cc2`; il Concilio che scrive le tipologie passa a M5). **T594 (M4)** finito, `integra` fermo sui conflitti con T593: **T607** (p0, `claude`) li risolve, kernel 0.12.13; pronto `T598` (sottosuolo, p3); bloccati `T595`-`T597`.
- **Terreno 3D e copertura (step 45):** rilievo vero, fondale, cascate, strati, regola 10 e copertura C1-C10 (`T545`-`T553`, `T600`) integrati (kernel 0.12.9). Proposto `T604` (rune per terra in molti, p3, da approvare).
- **Fasi e piattaforma:** Fase I/II in corso (run #2: `T510`-`T514` integrati; `T512` motorino, ADR-0300, kernel 0.12.12, `f6f5f436`); via diretta Anthropic (`T585`, `T587`) integrata; Fase IV open beta preparata (da provare su VM con `T45f`). Acqua/spazio (step 37): restano `T444`, `T450`.

## Pronti e priorità

- **In corso:** `T607` (p0) lanciato 13:11Z con stima forzata a 1 % (settimana Claude al 3 % residuo, l'autore fa il reset); poi `integra T607`, `integra T594`, parte `T595` (M5) e `T608` (p1: integra T580, conflitto in `AGENTS.md` con T512; poi `integra T580`).
- **Pronti in coda (tutti su `claude`):** p3 `T520`, `T598`; p4 `T481`, `T483`. `T580` finito (nucleo di `AGENTS.md` a 55 KiB, ADR-0301), da integrare via `T608`.
- **Da approvare:** `T369`, `T604`.
- **Crediti al 29/11 11:00 CET:** `claude` 5h 0 % (reset 11:00 CET), settimana Opus 1 % (`week all models` 7 %, reset 3/12 17:00 CET); API Anthropic 63,47 $ / 100 $ (generatore acceso, fermo: nessun universo in coda); `agy` Gemini/Neon/Hydrogen 78 % settimana, 100 % 5h (reset 15:56 CET); `agy-opus` 100 %.

## Attese dall'autore

- **Approvazioni pendenti:** `T369`, `T604` (rune per terra in molti, p3).
- **Rigenerazione dal seme (decisa 29/11 03:15):** prima `T591`-`T595` a p1, poi l'autore decide quali universi e con che tetto sui ~36,53 $ API residui (niente task, niente `--rigenera` della casa comune; termine 30/11 22:00 CET).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Regime incrementato:** sfruttare la settimana di Claude (slot pieni, sforzi alti) per chiudere la catena **M** (`T591`-`T595`) entro il 30/11 22:00 CET prima di spendere i ~36,53 $ API residui (scadono l'1/12).
- **Presenza dell'autore:** presente (registrare qui eventuali future finestre di assenza).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (priorità 0 la scavalca); nessun ripiego; `fable` sospeso; `neon`/`hydrogen`/`orchestrator` su `agy` senza browser (mai architettura, kernel, sicurezza o MarkovJunior).
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).

## Ultime 2 epoche

- **838 (claude):** `T580` finito, `integra` fermo su `AGENTS.md` → `T608` (p1, dopo T607).
- **837 (claude):** `T512` integrato (kernel 0.12.12, ADR-0300); `T607` spostato a 0.12.13 / ADR-0301.
