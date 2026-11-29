# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 29/11/2026 07:45 CET, epoca 827 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Reset settimanale di Claude fatto dall’autore il 29/11** (settimana all’11 % alle 07:20 CET): consumare la settimana con slot pieni e sforzi alti.

- **Obiettivo imminente (scadenza 1/12):** arrivare al **28-29/11** col nuovo motore MarkovJunior allineato (catena **A1**, T525-T535) e le prove sulle strutture modulari chiuse, per lanciare la generazione degli universi coi **100 $ di crediti API Anthropic** (scadono l'1/12; generatore già predisposto con **T542** integrato). **Soglia concordata:** aspettare al massimo il **27 o 28 sera**; se catena/ecosistema non sono pronti, partire comunque con la generazione per non sprecare i 100 $.
- **Catena A1 (allineamento MJ, step 44, p0):** integrati T525-T531 (ultimo **T530**, `84e23405`, via T560: `wfc`/`search`, ADR-0276, 36/36 modelli 3D voxel per voxel). **T532** (A1-7 prestazioni, ADR-0277) **integrato** (`70a8128b`): seme con mj 51 s → 10,7 s, universi 180 → 82 s, memoria 387 → 56 MB. **T533** (A1-8, migrazione 0.10→0.11, ADR-0278, kernel 0.11.0) **integrato** con T561 (`0a11458e`); **T534** (A1-9, perché un programma non finisce, ADR-0279, kernel 0.11.1) **integrato** (`6c63690b`; suite intera non rifatta dopo l’ultima correzione); **T535** (A1-10, prompt dello Scultore) **integrato** via T563 (`6c84120d`): **catena A1 chiusa**; a p2 **T536** (A1-11, esempi di mxgmn per mestiere, ADR-0281, kernel 0.11.3) **integrato**; **T537** (A1-12, varianza fra i semi, ADR-0282) **integrato** via T566 (`b1931b7d`, kernel 0.11.4); **T538** (A1-13, esportazione verso mxgmn, ADR-0283) **integrato** via T567 (`4dfdf05f`); **T539** (A1-14, misura della varianza) **integrato** (`959e49ea`), T571 (prova pagata) integrato: i prompt A1 non alzano varianza né qualità su Opus.
- **Strutture modulari (step 44):** quinta prova **T568** approvata dall'autore («abbiamo trovato la quadra»); D/T568 chiusa A a tutte → catena **T591-T597** (M1-M7, ~40 %, tutte approvate, p2/p3) con le sue note (tag dei tasselli e funzioni delle stanze, tromba delle scale e soppalchi, palazzine di T543 + brutalismo a neapolis, scale interne nel medievale/steampunk, scala d'emergenza di metallo, props sostituiti dalla libreria, pacchetto come modulo); **T598** studio del sottosuolo a blocchi, proposta da approvare. Testo in `docs/userchats/to-do-2026-11-29.md`.
- **Terreno 3D e copertura (step 45):** rilievo vero, fondale, cascate, strati e regola 10 integrati (T474-T480, T482, T509); copertura C1 (`T545`), C2 (`T546`, ADR-0275), C3 (`T547`), C4 (`T548`), C8 (`T552`) integrati; C5 (`T549`, ADR-0280) integrato via T565; C6 (`T550`, scavo, ADR-0284, kernel 0.11.5) integrato; C7 (`T551`, vento che trasporta, ADR-0294, kernel 0.12.5) integrato via T599; C9 (`T553`, ADR-0296, kernel 0.12.7) integrato via T602 (`5fdfc930`); pronto T600 (copertura in multigiocatore).
- **Fasi e piattaforma:** Fase I/II in corso (run #2: T510, T513, T514 integrati; pronto T511→T512); Fase IV open beta preparata (T361-T368 integrati: OpenRouter PKCE + ZDR, `QUINE_PAGAMENTI=spenti`, inviti, Dockerfile/compose, `site/ia.html`; da provare su VM con T45f). Acqua/spazio (step 37): integrati T437-T449; restano T444, T450.

## Pronti e priorità

- **In corso:** T603. **T600 (copertura in molti) finito e verificato nel browser**, da integrare **dopo T603** (anche lui sale a kernel 0.12.8: probabile fusione); proposto **T604** (rune per terra in molti, p3, da approvare). **T592 (M2, il complesso nel gioco, ADR-0297) finito e verificato nel browser**, `integra` fermato su `docs/glossario-censimento.md` → **T603** (claude, medium, p0: fusione, kernel 0.12.7 → 0.12.8); dopo T603 si integra T592 e si sblocca T593 (M3). **T553 (C9) integrato** via T602 (`5fdfc930`, ADR-0296, kernel 0.12.7). **T591 (M1) integrato** via T601 (`146def71`, set strutturale, ADR-0295, kernel 0.12.6): T592 (M2) pronto. **T551 integrato** via T599 (`e6bd8b08`). **T590 integrato** (Neon Scultore delle strutture sulla via di Google dall’1/12, ADR-0293, kernel 0.12.4; latenza e costo reali non provati, il punto del seme nel prompt dell’Architetto resta da pianificare). **T568 integrato** (`a1628bbd`, quinta prova modulare, D/T568 D1-D11 all’autore, consiglio A). **T577 integrato**, D/T577 chiusa (opzione 1) → T590 integrato. **T587 integrato** via T589 (`e3bc13fa`, registri della spesa con `.bak` e `fsync`, `server/spendFile.ts`, ADR-0292, V-051). **T585 integrato** via T588 (`fc14c028`, via diretta ad Anthropic, `AnthropicGate`, ADR-0291, V-050, kernel 0.12.3). **T579 integrato** (catena P: AGENTS.md 133 → 70 KiB, comandi e struttura in `architettura-dettagli.md#comandi` e `#struttura`). **T586 integrato** (`debcae31`, test e documenti al tetto agy/neon 2). **T573 integrato** (veicoli della classe giusta, ADR-0290, kernel 0.12.2; gozzo di neapolis e chiatta di orichalcum: comandi `--rigenera modelli --tipi` nel suo esito). **T572 integrato** (`c0543121`, case alla misura del lotto, ADR-0289, kernel 0.12.2); neapolis riparata con `--ripara` (casa comune a vpt 14, commit 4e1dcf6 nell'universo). **Riparazione T572 fatta (28/11 23:15):** orichalcum riparato (casa comune a vpt 13, d1e3d63 nell'universo); neapolis, aurora, sidera, mesa senza edifici stretti. **Resta, a generatore libero:** `npm run genera -- <universo> --rigenera modelli --tipi <casa comune>` per neapolis (`casa-comune-building-f2e1f8de`, più le 3 Grandi nuove) e orichalcum (`casa-comune-building-ee18c0d6`). Generatore: orichalcum finito (libero per `--ripara`), sidera ripresa dopo il crash delle 20:26Z (registro API ricostruito a 48,17 $ di 100 $). Cartelle `worktrees/t533`, `t534`, `t570` (`.tmp/`) da togliere a mano.
- **Crediti al 29/11 02:50 CET:** `claude` 5h 70 % (reset 05:59 CET), settimana 20 % (l'autore la resetta a mano il 29/11 al 100 %, vedi in cima); API Anthropic 63,47 $ di 100 $; `agy` Gemini 78 %.
- **Pronti in coda (su `claude`):** p2 `T600`; p3 `T511`, `T520`; p4 `T481`, `T483`. `daApprovare`: `T369`.

## Attese dall'autore

- **D/run-4 chiusa (28/11):** sì alla via diretta ad Anthropic (anche per il self-hosting) → **T585** (claude, high, p1, ~7 %, ADR e regola 9).
- **Chiuse il 28/11:** D/T516 (opzione 1, T576; giro Neon via API col tetto di 10 $ → **T577**, claude p1), D/T524 (tutte le proposte → catena **T578-T584**, p3, quasi tutta su hydrogen), D/T530 (non era aperta: decisa in D/T500, spiegata in `domande/T530.md`).
- Restano D3.4 (Fase VI), T45f (`domande/T45f.md`) e V1-V12 di D35 prima del lancio.

- **Decisa dall'autore (29/11 03:15):** prima la catena M (T591-T595 a p1), poi la rigenerazione dal seme coi ~36 $ API già con le strutture modulari; termine di sicurezza: T595 non integrato entro il 30/11 22:00 CET → si rigenera comunque; niente `--rigenera` della casa comune. **Quali universi e con che tetto li decide l'autore dopo: niente task.** T598 approvato a p3. L'autore: le stime di tempo dell'orchestratore sono pessimistiche; se domani mattina M è indietro forza lui la mano, non preoccuparsene.
- **D/T559 chiusa (28/11):** set di T559 bocciati, T543 resta il riferimento; quinta prova **T568** (claude, max, p0), domande solo alla fine in `domande/T568.md`; nel blocco la premessa dell'autore sulla **massa per universo** (neapolis come T543 + villette e grattacieli brutalisti; aurora ≤ 3 piani, edifici staccati con vialetto e giardinetto; steampunk via di mezzo).
- **T569** (claude, high, p1, approvato): il generatore fuori dai posti della CLI, non cede ai task, tolta la condizione dell'avanzo (richiesta dell'autore 28/11); vale al riavvio dell'orchestra.
- **Generazione sui crediti API (sì dell’autore 28/11):** `api: true`, `tettoApi` 100 $, rigenera modelli giro `a1` di neapolis, aurora, orichalcum, sidera, mesa (tag `prima-della-rigenerazione-a1`); riacceso al riavvio (28/11 15:35 CET), riprende neapolis (8,82 $ spesi).

## Regole attive

- **Regime incrementato fino al reset settimanale che l'autore userà il 29/11 al 100 % di consumo (autore 28/11, ripetuto 29/11):** sfruttare aggressivamente la settimana di Claude (slot pieni, sforzi alti) per chiudere **A1** (p0: T530→T535) e le prove modulari prima della generazione con i **100 $ API Anthropic** (scadono l'1/12). Se il 27 o 28 sera A1/ecosistema non è pronto, partire comunque con la generazione per non sprecare i 100 $.
- **Presenza dell'autore:** tornato presente dalle **18:00 CET del 27/11** (era assente fino alle 13:00 e 14:00-18:00 CET). Registrare qui ogni futura finestra di assenza per non fargli domande mentre è via.
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 1 agy); finestra 5h protetta dallo script (priorità 0 la scavalca); nessun ripiego; `fable` sospeso (regime normale solo per task difficilissimi); `neon`/`hydrogen`/`orchestrator` in prova su `agy` senza browser (mai architettura, kernel, sicurezza o MarkovJunior).
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).

## Ultime 2 epoche

- **827 (claude):** T600 finito, T604 proposto.
- **826 (claude):** T592 finito, T603 per la fusione.
- **825 (claude):** T602 e T553 integrati.
- **824 (claude):** T601 e T591 integrati, T592 lanciato; T553 finito, fusione T602.
- **815 (claude):** D/T568 chiusa, catena M T591-T598 scritta.
- **814 (claude):** T590 integrato, parte T551.
- **813 (claude):** T568 integrato, D/T568 all’autore.
- **810 (claude):** T568 a p0 su richiesta dell'autore.
- **809 (claude):** T589 e T587 integrati.
