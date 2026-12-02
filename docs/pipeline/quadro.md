# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 2/12/2026 04:10 CET, epoca 937 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Autonomia fino al 2/12 alle 13:00 CET** (autore a dormire, comunicato il 2/12 alle 03:02 CET): la pipeline procede in autonomia (modalità automatica) fino alle 13:00 CET.
- **Orchestratore su `claude`** (epoca 937): 5h resettata alle 03:59 CET (prossimo reset 08:59 CET), settimana 41 % usata (reset 3/12 16:59 CET); `neon` 5h reset 08:03 CET, settimana 87 % (reset 9/12).
- **Generatore (`claude`, abbonamento `api: false`):** genera `orichalcum` dalle 04:01 CET; poi `sidera` e `aurora` (`neapolis` finito), tutti con `--porta <nome>-012`.
- **Step 44 (MJ, complessi e sottosuolo):** A1, M, U (`T635`, ADR-0321), `T640` (reloadPlanned), `T644` (taglio complessi), `T646` (arredo complessi, ADR-0326), `T645`/`T647` (props a posteriori, ADR-0327, `COMPLEX_VERSION` 8) integrati. Resta la prova nel browser del sottosuolo; da proporre un task per il generico `structure` per `setting`.
- **Terreno 3D e acqua (step 45):** C1-C10, `T604`, `T481` (immergersi, ADR-0323), `T483` (automa `flow`, ADR-0328, kernel **0.13.14**), `T485` (onde GPU, ADR-0329) integrati.
- **Assistente editor (A1-A6):** catena chiusa con `T631` (2/12 02:02, prova pagata 0,67 $, sicurezza verde). Suite sul base verde salvo 2 rossi locali dell'autore (`forte-handmade`).
- **Fasi, pipeline e piattaforma:** `T648` integrato (ADR-0331, la pipeline sopravvive alla rete che cade; attivo solo dal prossimo riavvio del processo); `T576` integrato (Neon fuori dalla prova, `moltiplicatoreStima` per provider 1,25 e `ratioSessioneSettimana` 3,5); `T649` (ADR-0330: closed beta 1.0.0, open beta 2.0.0, rilascio 3.0.0), `T641` (ADR-0324, modalità manuale), `T642` (ADR-0325, prova graphify fino al 22/12) e via diretta Anthropic (`T585`, `T587`) integrati.

## Pronti e priorità

- **In corso:** `T450` su `neon` (S6 spazio nel Concilio, sblocca `astra`), `T444` su `claude` (affondare e relitti, browser).
- **Urgenti p1 su `claude` (pronti, partono al prossimo controllo, browser):**
  - `T650` (6 % high): SIGKILL del mondo di `neapolis` + ritorno al centro (autore: pochi minuti, entrato in case, ultimo crash su un tetto).
  - `T651` (4 % high): case in miniatura tornate in `neapolis` (autore 03:02 CET: **viste in centro**, chunk `(0,0)`).
- **Coda successiva su `claude` (approvati):** `T369` (p9, modelli a pesi aperti + sicurezza), `T245g` → `T245h` → `T245i` (p90, mestieri/bivi/vite lunghe), `T266` (p90, rinomine).

## Attese dall'autore

- **Autore offline fino al 2/12 13:00 CET:** accumulare eventuali nuove decisioni senza bloccare i task approvati; non prendere iniziative che chiedono il suo sì (niente `api: true`, niente cambio tetti, niente `modalita manuale`).
- **Approvazioni pendenti:** nessuna.
- **Neapolis:** l'autore lo tiene chiuso finché non chiudiamo `T650` e `T651`; i task lavorano solo su copie.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Autonomia:** fino al **2/12 13:00 CET** (detto dall'autore il 2/12 alle 03:02 CET).
- **Generazione:** sull'abbonamento (`api: false`, confermato 2/12 anche coi crediti API ricaricati); ordine `sidera` → `aurora` (e `orichalcum`) → poi `T185`: aggiungere `thalassa` in `config.json → generazione` quando `T444` è integrato e `astra` quando `T450` è integrato (multigiocatore, in fondo).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (p0 la scavalca); nessun ripiego; `fable` sospeso; `neon` fuori dalla prova su `agy` per programmazione e kernel senza browser (fuori sicurezza principale, studi di architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).
- **T641 (modalità manuale), promessa 1/12:** mai `modalita manuale` finché l'autore non riavvia la pipeline (il processo acceso ha il codice vecchio).
- **Prova del grafo del codice (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con graphify; dopo il 22/12 i numeri all'autore.

## Ultime 2 epoche

- **937 (claude):** integrato `T648` (ADR-0331; stato corretto a mano nel backlog: lo script aveva letto «fallito» dentro il testo dell'esito); partiti `T444` e il generatore su `orichalcum`.
- **935 (neon):** integrato `T576` (Neon esce dalla prova, `moltiplicatoreStima: 1.25` e rapporto 3,5); assegnati `T648` (p1) e `T450` (p6) a `neon` mentre `claude` attende il reset 5h delle 03:59 CET (`sidera` messo in pausa dal generatore fino al reset).
