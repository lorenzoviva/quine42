# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 30/11/2026 23:23 CET, epoca 892 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `neon`** (epoca 892, `claude` 5h 0 % reset **00:20 CET**, settimana 66 % reset 3/12 17:00 CET; `agy` 5h 94 % reset **23:53 CET**, settimana 51 % reset 3/12 18:11 CET).
- **Rigenerazione dal seme (autore 30/11):** generatore **acceso** sui crediti API Anthropic, ma **credito API esaurito** (`Credit balance is too low` dalla CLI; registro locale novembre **74,13 $ / 86,01 $**, reset 01:00 CET). **`neapolis` finito** (3 %); **`orichalcum` in errore** fino alle **05:19 CET** (`universes/orichalcum/.git/index.lock` orfano dalle 19:29); **`sidera` in errore** fino alle **05:22 CET** (10 carte portate da `sidera-012`, poi Genesi fallita per credito API esaurito); **`aurora` avviato** (processo 4972, coda 34004, atteso stesso errore). Tutti con `--porta <nome>-012`.
- **Step 44 (MJ, strutture modulari e sottosuolo):** A1, catena M e catena U (incluso `T635` U3b, ADR-0321, `COMPLEX_VERSION` 7) **tutte integrate**. Manca la prova nel browser del sottosuolo dei complessi.
- **Terreno 3D e copertura (step 45):** C1-C10 e `T604` integrati; pronti `T481`, `T483` (acqua/immersione, p4).
- **Assistente editor (A1-A6, D/T521 chiusa):** `T627` (A2) e **`T626`** (A1, `POST /api/assistant`, **ADR-0322**) integrati; `T628` (A3) sbloccato e in attesa di approvazione, con `T629`-`T631` (A4-A6) a cascata.
- **Fasi e piattaforma:** Fase I/II in corso (`T510`-`T514` integrati); via diretta Anthropic (`T585`, `T587`) integrata; Fase IV open beta preparata (`T45f` su VM); acqua/spazio (step 37): restano `T444`, `T450`.

## Pronti e priorità

- **In corso su `claude` (sospeso):** `T583` (max), fermo per limite 5h di `claude`, riprende da solo dopo le **00:21 CET**. Da integrare: nulla.
- **Pronti su `claude`:** `T481`, `T483` (p4, step 45, browser) — in attesa del reset delle 00:20 CET.
- **Crediti al 30/11 23:23 CET:** `claude` 5h 0 % (reset **00:20 CET**), settimana 66 % (reset 3/12 17:00 CET); `agy` 5h 94 % (reset **23:53 CET**), settimana 51 % (reset 3/12 18:11 CET).

## Attese dall'autore

- **Generatore (credito API esaurito):** confermare se spegnere il generatore ora (tutti i rimanenti falliranno fino a ricarica/reset, e dopo le 05:19 CET del 1/12 ripartirebbe sul registro di dicembre); rimuovere anche `universes/orichalcum/.git/index.lock` (19:29, 0 byte).
- **Approvazioni pendenti:** `T369`, `T628`-`T631` (A3-A6 assistente editor; `T628` ora sbloccato dopo `T626`).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** accesa su richiesta dell'autore; ordine neapolis → orichalcum → sidera → aurora, con `--porta`; l'1/12 il registro riparte da 0 (attenzione a mezzanotte).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (priorità 0 la scavalca); nessun ripiego; `fable` sospeso; `neon`/`hydrogen`/`orchestrator` su `agy` senza browser (mai architettura, kernel, sicurezza o MarkovJunior).
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).

## Ultime 2 epoche

- **891 (neon):** generatore ha finito **`neapolis`** (3 %, 74,13 $ / 86,01 $), fallito **`orichalcum`** per `.git/index.lock` orfano dalle 19:29 (in pausa fino alle 05:19 CET), avviato **`sidera`**.
- **892 (neon):** **`sidera`** fallito alla Genesi (`1 scritture del passo non scritte`, pausa fino alle 05:22 CET) per **credito API Anthropic esaurito** (`Credit balance is too low`); **`aurora`** avviato e atteso sullo stesso errore; chiesto all'autore se spegnere il generatore.
