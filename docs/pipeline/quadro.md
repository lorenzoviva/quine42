# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 27/11/2026 20:25 CET, epoca 737 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Obiettivo imminente (scadenza 1/12):** arrivare al **28-29/11** col nuovo motore MarkovJunior allineato (catena **A1**, T525-T535) e le prove sulle strutture modulari chiuse, per lanciare la generazione degli universi coi **100 $ di crediti API Anthropic** (scadono l'1/12; generatore già predisposto con **T542** integrato). **Soglia concordata:** aspettare al massimo il **27 o 28 sera**; se catena/ecosistema non sono pronti, partire comunque con la generazione per non sprecare i 100 $.
- **Catena A1 (allineamento MJ, step 44, p0):** integrati T525, T526, T527, T528 (via T558, `c2ae1a05`, ADR-0273, kernel `0.10.46`), T529 (`93fb97da`, ADR-0274: `path`/`convolution`/`convchain`/`d`, 21/36 modelli voxel per voxel), T531. **T530** (A1-5 `wfc` e `search`, ADR-0276: 36/36 modelli 3D voxel per voxel) **fatto**, in integrazione via **T560** (conflitto in `AGENTS.md`, p0). Seguono a p0: T532 → T533 (migrazione 0.10→0.11) → T534, T535; poi a p2 T536-T539.
- **Strutture modulari (step 44):** **i quartieri di T543 restano validi** (l'autore li preferisce alle foto degli estratti di T557). **T557** (terza prova) **integrato** (`7f3ebf7a`): due set estratti (palazzina `neapolis` 49 tasselli, locanda `mesa` 65), programmi MJ completi, 7 domande D1-D7 in `domande/T557.md` (consiglio A a tutte, catena M1-M6 ~33 %). **T559** (quarta prova, claude high, 4 %, p1) sbloccato, parte al prossimo slot Claude.
- **Terreno 3D e copertura (step 45):** rilievo vero, fondale, cascate, strati e regola 10 integrati (T474-T480, T482, T509); copertura C1 (`T545`), grana C3 (`T547`), rientro C4 (`T548`), semi C8 (`T552`), Paesaggista della copertura C2 (`T546`, `943ae18c`, ADR-0275, kernel `0.10.47`) integrati; pronti C5 (`T549`), C6 (`T550`), C7 (`T551`), poi C9 (`T553`).
- **Fasi e piattaforma:** Fase I/II in corso (run #2: T510, T513, T514 integrati; pronto T511→T512); Fase IV open beta preparata (T361-T368 integrati: OpenRouter PKCE + ZDR, `QUINE_PAGAMENTI=spenti`, inviti, Dockerfile/compose, `site/ia.html`; da provare su VM con T45f). Acqua/spazio (step 37): integrati T437-T449 (nuoto, veicoli, arcipelago, porti, vuoto, capsule, pianeti, aria); restano T444, T450.

## Pronti e priorità

- **In corso:** nessuno; pronti in testa **T532** (p0, sbloccato da T530) e **T559** (p1).
- **Crediti al 27/11 19:03 CET (residuo):** `claude` settimana 64 %, 5h 83 % (reset 23:00Z+1 = 00:00 CET); `agy` settimana 86 %, 5h 95 % (reset 23:14 CET); `fable` sospeso; generatore acceso, nessun universo da generare.
- **Pronti in coda (tutti su `claude`):** p1 `T511` (più `T559` bloccato su `T557`); p2 `T549`, `T550`, `T551`, `T519`, `T520`, `T523`, `T481`, `T483`; p3 `T541`. `daApprovare`: `T369`.

## Attese dall'autore

- **T530 (da dire):** i pesi della sovrapposizione della `wfc` cambiano ogni seme di WaveDungeon (2D) rispetto all'originale: tenerli nostri o portare nel motore l'interruttore del riferimento?
- **D/T524** (7 domande col consiglio, catena P1-P7 ~17 %; graphify solo col permesso): aperta dal 27/11 13:10 CET.
- **D/T516** (Neon esce dalla prova? 3 opzioni, consiglio 1: tetto 2, moltiplicatore 1,25): aperta dal 27/11 13:10 CET.
- **D/T557 → D/T559:** domande sulle strutture modulari da presentare in blocco dopo T557 + T559 (con gli estratti da `conferma`).
- Restano D3.4 (Fase VI), T45f (`domande/T45f.md`) e V1-V12 di D35 prima del lancio.

## Regole attive

- **Regime incrementato fino al 28-29/11 (autore 26-27/11):** sfruttare aggressivamente la settimana di Claude (slot pieni, sforzi alti) per chiudere **A1** (p0: T530→T535) e le prove modulari prima della generazione con i **100 $ API Anthropic** (scadono l'1/12). Se il 27 o 28 sera A1/ecosistema non è pronto, partire comunque con la generazione per non sprecare i 100 $.
- **Presenza dell'autore:** tornato presente dalle **18:00 CET del 27/11** (era assente fino alle 13:00 e 14:00-18:00 CET). Registrare qui ogni futura finestra di assenza per non fargli domande mentre è via.
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 1 agy); finestra 5h protetta dallo script (priorità 0 la scavalca); nessun ripiego; `fable` sospeso (regime normale solo per task difficilissimi); `neon`/`hydrogen`/`orchestrator` in prova su `agy` senza browser (mai architettura, kernel, sicurezza o MarkovJunior).
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).

## Ultime 2 epoche

- **737 (claude):** integrati T560 e T530; T532 pronto.
- **736 (claude):** T530 fatto; `integra` in conflitto su AGENTS.md → T560 (p0).
