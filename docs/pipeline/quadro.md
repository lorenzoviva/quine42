# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 27/11/2026 21:40 CET, epoca 739 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Obiettivo imminente (scadenza 1/12):** arrivare al **28-29/11** col nuovo motore MarkovJunior allineato (catena **A1**, T525-T535) e le prove sulle strutture modulari chiuse, per lanciare la generazione degli universi coi **100 $ di crediti API Anthropic** (scadono l'1/12; generatore già predisposto con **T542** integrato). **Soglia concordata:** aspettare al massimo il **27 o 28 sera**; se catena/ecosistema non sono pronti, partire comunque con la generazione per non sprecare i 100 $.
- **Catena A1 (allineamento MJ, step 44, p0):** integrati T525-T531 (ultimo **T530**, `84e23405`, via T560: `wfc`/`search`, ADR-0276, 36/36 modelli 3D voxel per voxel). **T532** (A1-7 prestazioni, `claude` `xhigh`, p0) lanciato alle 20:23 CET e fermato alle 21:38 CET per limite 5h a un passo dalla fine (ADR-0277 e `studio-a17.md` già scritti, mancavano `AGENTS.md` e `architettura-dettagli.md`): riprende da solo dopo le **00:01 CET**. Seguono a p0: T533 (migrazione 0.10→0.11) → T534, T535; poi a p2 T536-T539.
- **Strutture modulari (step 44):** **i quartieri di T543 restano validi** (l'autore li preferisce alle foto degli estratti di T557). **T557** (terza prova) **integrato** (`7f3ebf7a`): due set estratti (`neapolis` 49 tasselli, `mesa` 65), 7 domande D1-D7 in `domande/T557.md` (consiglio A a tutte, catena M1-M6 ~33 %). **T559** (quarta prova, `claude` `high`, 4 %, p1) pronto, parte al prossimo slot Claude.
- **Terreno 3D e copertura (step 45):** rilievo vero, fondale, cascate, strati e regola 10 integrati (T474-T480, T482, T509); copertura C1 (`T545`), C2 (`T546`, `943ae18c`, ADR-0275, kernel `0.10.47`), C3 (`T547`), C4 (`T548`), C8 (`T552`) integrati; pronti C5 (`T549`), C6 (`T550`), C7 (`T551`), poi C9 (`T553`).
- **Fasi e piattaforma:** Fase I/II in corso (run #2: T510, T513, T514 integrati; pronto T511→T512); Fase IV open beta preparata (T361-T368 integrati: OpenRouter PKCE + ZDR, `QUINE_PAGAMENTI=spenti`, inviti, Dockerfile/compose, `site/ia.html`; da provare su VM con T45f). Acqua/spazio (step 37): integrati T437-T449; restano T444, T450.

## Pronti e priorità

- **In corso (1):** **T532** (p0, `claude` `xhigh`, sospeso per limite 5h: riprende dopo le 00:01 CET).
- **Crediti al 27/11 21:39 CET (residuo):** `claude` 5h 0 % (reset 23:59 CET), `week (all models)` 58 % (reset 03/12 16:59 CET; riepilogo `stato` segna `settimana 1 %`), fermo fino alle 23:59 CET; `agy` (`Gemini Models`) settimana 86 %, 5h 95 % (reset 23:14 CET); `fable` sospeso; generatore acceso, fermo su Claude.
- **Pronti in coda (11, tutti su `claude`, nessuno spostabile su `agy` per browser/kernel/MJ):** p1 `T559`; p2 `T549`, `T550`, `T551`; p3 `T511`, `T519`, `T520`, `T523`, `T541`; p4 `T481`, `T483`. `daApprovare`: `T369`.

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

- **739 (neon):** rotazione su `neon` (Claude a limite 5h); T532 sospeso a fine lavoro (riprende dopo le 00:01 CET); nessun pronto spostabile su `agy`.
- **738 (claude):** lanciato T532 (A1-7 prestazioni, `xhigh`, p0).
