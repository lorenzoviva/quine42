# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 2/12/2026 03:05 CET, epoca 934 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Autonomia fino al 2/12 alle 13:00 CET** (autore a dormire, comunicato il 2/12 alle 03:02 CET): la pipeline procede in autonomia (modalità automatica) fino alle 13:00 CET.
- **Orchestratore su `neon`** (epoca 934): `claude` 5h a 1 % (reset **04:00 CET**, settimana 42 %, reset 3/12 17:00 CET); Gemini/`agy` a 100 % (5h reset 08:00 CET, settimana reset 9/12). Quando Claude resetta la 5h l'orchestratore può tornare su `claude`.
- **Generatore (`claude`, abbonamento `api: false`):** acceso, genera `sidera` (dal 1/12 23:01 CET, 0 % speso); `neapolis` finito (6/10 %); in coda `orichalcum` e `aurora`, tutti con `--porta <nome>-012`.
- **Step 44 (MJ, complessi e sottosuolo):** A1, M, U (`T635`, ADR-0321), `T640` (reloadPlanned), `T644` (taglio complessi), `T646` (arredo complessi, ADR-0326), `T645`/`T647` (props a posteriori, ADR-0327, `COMPLEX_VERSION` 8) integrati. Resta la prova nel browser del sottosuolo; da proporre un task per il generico `structure` per `setting`.
- **Terreno 3D e acqua (step 45):** C1-C10, `T604`, `T481` (immergersi, ADR-0323), `T483` (automa `flow`, ADR-0328, kernel **0.13.14**), `T485` (onde GPU, ADR-0329) integrati.
- **Assistente editor (A1-A6):** catena chiusa con `T631` (2/12 02:02, prova pagata 0,67 $, sicurezza verde). Suite sul base verde salvo 2 rossi locali dell'autore (`forte-handmade`).
- **Fasi, pipeline e piattaforma:** `T649` (ADR-0330: closed beta 1.0.0, open beta 2.0.0, rilascio 3.0.0) integrato; `T641` (ADR-0324, modalità manuale) e `T642` (ADR-0325, prova graphify fino al 22/12, installato in `H:/projects/rune-graphify/venv`) integrati; via diretta Anthropic (`T585`, `T587`) integrata.

## Pronti e priorità

- **Urgenti p1 (Claude, partono al reset 5h delle 04:00 CET):**
  - `T648` (5 % high): ripresa automatica della pipeline dopo caduta rete (fino a ogni 30 min, task/orchestratore/generatore).
  - `T650` (6 % high): SIGKILL del mondo di `neapolis` + ritorno al centro (autore: pochi minuti, entrato in case, ultimo crash su un tetto).
  - `T651` (4 % high): case in miniatura tornate in `neapolis` (autore 03:02 CET: **viste in centro**, chunk `(0,0)`).
- **Pronto su `neon` (p2):** `T576` (3 % high, Neon esce dalla prova — sbloccato togliendo falso positivo «browser» dal testo).
- **Coda successiva (Claude, approvati):** `T444` (p5, affondare e relitti), `T450` (p6, spazio nel Concilio), `T369` (p9, modelli a pesi aperti), `T245g` → `T245h` → `T245i` (p90, mestieri/bivi/vite lunghe), `T266` (p90, rinomine).

## Attese dall'autore

- **Autore offline fino al 2/12 13:00 CET:** accumulare eventuali nuove decisioni senza bloccare i task approvati; non prendere iniziative che chiedono il suo sì (niente `api: true`, niente cambio tetti, niente `modalita manuale`).
- **Approvazioni pendenti:** nessuna.
- **Neapolis:** l'autore lo tiene chiuso finché non chiudiamo `T650` e `T651`; i task lavorano solo su copie.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Autonomia:** fino al **2/12 13:00 CET** (detto dall'autore il 2/12 alle 03:02 CET).
- **Generazione:** sull'abbonamento (`api: false`, confermato 2/12 anche coi crediti API ricaricati); ordine `sidera` → `aurora` (e `orichalcum`) → poi `T185`: aggiungere `thalassa` in `config.json → generazione` quando `T444` è integrato e `astra` quando `T450` è integrato (multigiocatore, in fondo).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (p0 la scavalca); nessun ripiego; `fable` sospeso; `neon`/`hydrogen`/`orchestrator` su `agy` senza browser (mai architettura, kernel, sicurezza o MJ).
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).
- **T641 (modalità manuale), promessa 1/12:** mai `modalita manuale` finché l'autore non riavvia la pipeline (il processo acceso ha il codice vecchio).
- **Prova del grafo del codice (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con graphify; dopo il 22/12 i numeri all'autore.

## Ultime 2 epoche

- **933-934 (claude → neon):** aperti `T650` (SIGKILL neapolis) e `T651` (case in miniatura in centro), integrato `T649` (ADR-0330); registrata autonomia fino al 2/12 13:00 CET; sbloccato `T576` su `neon`.
- **925-932 (claude):** integrati `T485` (onde GPU, ADR-0329) e `T631` (A6 assistente, catena chiusa); messi in coda `T444`, `T450`, `T369`, `T245g-i`, `T266`.
