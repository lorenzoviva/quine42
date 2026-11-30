# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 30/11/2026 23:24 CET, epoca 893 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `neon`** (epoca 893, `claude` 5h 0 % reset **00:20 CET**, settimana 66 % reset 3/12 17:00 CET; `agy` 5h 92 % reset **23:53 CET**, settimana 50 % reset 3/12 18:11 CET).
- **Rigenerazione dal seme (autore 30/11):** generatore **acceso** ma fermo (`nessun universo da generare`, registro API Anthropic segnato `ferma: i crediti API sono finiti`, **74,13 $ / 86,01 $** a novembre, 777 chiamate). **`neapolis` finito** (3 %); **`orichalcum` in errore** fino alle **05:19 CET** (`universes/orichalcum/.git/index.lock` orfano dalle 19:29); **`sidera` in errore** fino alle **05:22 CET** (Genesi fallita); **`aurora` in errore** fino alle **05:24 CET** (Genesi fallita, 0 % speso). Tutti con `--porta <nome>-012`.
- **Step 44 (MJ, strutture modulari e sottosuolo):** A1, catena M e catena U (incluso `T635` U3b, ADR-0321, `COMPLEX_VERSION` 7) **tutte integrate**. Manca la prova nel browser del sottosuolo dei complessi.
- **Terreno 3D e copertura (step 45):** C1-C10 e `T604` integrati; pronti `T481`, `T483` (acqua/immersione, p4).
- **Assistente editor (A1-A6, D/T521 chiusa):** `T627` (A2) e **`T626`** (A1, `POST /api/assistant`, **ADR-0322**) integrati; `T628` (A3) sbloccato e in attesa di approvazione, con `T629`-`T631` (A4-A6) a cascata.
- **Fasi e piattaforma:** Fase I/II in corso (`T510`-`T514` integrati); via diretta Anthropic (`T585`, `T587`) integrata; Fase IV open beta preparata (`T45f` su VM); acqua/spazio (step 37): restano `T444`, `T450`.

## Pronti e priorità

- **In corso su `claude` (sospeso):** `T583` (max), fermo per limite 5h di `claude`, riprende da solo dopo le **00:21 CET**. Da integrare: nulla.
- **Pronti su `claude`:** `T481`, `T483` (p4, step 45, browser) — in attesa del reset delle 00:20 CET.
- **Crediti al 30/11 23:24 CET:** `claude` 5h 0 % (reset **00:20 CET**), settimana 66 % (reset 3/12 17:00 CET); `agy` 5h 92 % (reset **23:53 CET**), settimana 50 % (reset 3/12 18:11 CET).

## Attese dall'autore

- **Generatore (credito API esaurito):** confermare se spegnere il generatore ora (ora è fermo su tutti e tre gli universi rimasti fino alle 05:19-05:24 CET e il registro API è marcato fermo per crediti finiti); rimuovere anche `universes/orichalcum/.git/index.lock` (19:29, 0 byte).
- **Approvazioni pendenti:** `T369`, `T628`-`T631` (A3-A6 assistente editor; `T628` ora sbloccato dopo `T626`).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** accesa su richiesta dell'autore; ordine neapolis → orichalcum → sidera → aurora, con `--porta`; l'1/12 il registro riparte da 0 (attenzione a mezzanotte).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (priorità 0 la scavalca); nessun ripiego; `fable` sospeso; `neon`/`hydrogen`/`orchestrator` su `agy` senza browser (mai architettura, kernel, sicurezza o MarkovJunior).
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).

## Ultime 2 epoche

- **892 (neon):** **`sidera`** fallito alla Genesi (`1 scritture del passo non scritte`, pausa fino alle 05:22 CET) per **credito API Anthropic esaurito** (`Credit balance is too low`); **`aurora`** avviato e atteso sullo stesso errore; chiesto all'autore se spegnere il generatore.
- **893 (neon):** confermato anche il fallimento di **`aurora`** alla Genesi (`1 scritture del passo non scritte`, 0 % speso, pausa fino alle **05:24 CET**); generatore ora fermo (`nessun universo da generare`, registro API marcato `ferma: i crediti API sono finiti`).
