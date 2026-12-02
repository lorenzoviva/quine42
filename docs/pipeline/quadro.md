# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 2/12/2026 08:56 CET, epoca 943 (neon). Crediti: vedi `stato`.

## Stato attuale

- **Autonomia fino al 2/12 alle 13:00 CET** (autore a dormire, comunicato il 2/12 alle 03:02 CET): la pipeline procede in autonomia (modalità automatica) fino alle 13:00 CET.
- **Orchestratore su `neon`** (rotazione da `claude`, 5h a 0 %): reset 5h `claude` alle **08:59 CET**, settimana `claude` 33 % (reset 3/12 16:59 CET); `agy` settimana 86 % (reset 9/12), 5h 100 % (reset 12:50 CET).
- **Generatore (`claude`, abbonamento `api: false`):** `orichalcum` in pausa finché `claude` riparte alle 08:59 CET (2 % spesi su 10 %); poi `sidera` e `aurora` (`neapolis` finito), tutti con `--porta <nome>-012`; in fondo `astra` (spazio) e `thalassa` (pirati, aggiunto il 2/12 dopo `T444`), multigiocatore.
- **Step 44 (MJ, complessi e sottosuolo):** A1, M, U (`T635`, ADR-0321), `T640` (reloadPlanned), `T644` (taglio complessi), `T646` (arredo complessi, ADR-0326), `T645`/`T647` (props a posteriori, ADR-0327, `COMPLEX_VERSION` 8) integrati. Resta la prova nel browser del sottosuolo; da proporre un task per il generico `structure` per `setting`.
- **Terreno 3D e acqua (step 45):** C1-C10, `T604`, `T481` (immergersi, ADR-0323), `T483` (automa `flow`, ADR-0328, kernel **0.13.14**), `T485` (onde GPU, ADR-0329) integrati.
- **Assistente editor (A1-A6):** catena chiusa con `T631` (2/12 02:02, prova pagata 0,67 $, sicurezza verde). Suite sul base verde salvo 2 rossi locali dell'autore (`forte-handmade`).
- **Spazio (S6):** `T450` integrato (tema Spazio nel Concilio, primitive fisiche T437 esposte in ogni mondo, ADR-0332, kernel 0.13.15; non provato contro Gemini reale).
- **Fasi, pipeline e piattaforma:** `T648` integrato (ADR-0331, la pipeline sopravvive alla rete che cade; attivo solo dal prossimo riavvio del processo); `T576` integrato (Neon fuori dalla prova, `moltiplicatoreStima` per provider 1,25 e `ratioSessioneSettimana` 3,5); `T649` (ADR-0330: closed beta 1.0.0, open beta 2.0.0, rilascio 3.0.0), `T641` (ADR-0324, modalità manuale), `T642` (ADR-0325, prova graphify fino al 22/12) e via diretta Anthropic (`T585`, `T587`) integrati.

## Pronti e priorità

- **Integrati in epoca 941:** `T653` e `T651` (case in miniatura di neapolis, ADR-0334, kernel **0.13.17**; case provate nel browser solo in T651, prima del merge). In epoca 940: `T444` + `T652` (scafo, relitti, ADR-0333). Riparazione di neapolis senza chiamate provata solo su copia (`lab/scripts/edifici-piccoli.ts --ripara`): da proporre all’autore al ritorno.
- **In corso su `claude`:**
  - `T650` (p1, 6 % high, browser): SIGKILL del mondo di `neapolis` + ritorno al centro (lanciato 08:41 CET; in pausa per limite 5h di `claude`, riprende da solo dopo le **09:01 CET**).
  - `T369` (p9, high, senza grafo): modelli a pesi aperti + sicurezza (lanciato 08:51 CET; in pausa per limite 5h di `claude`, riprende da solo dopo le **09:01 CET**).
- **Pronti su `claude` (approvati):** `T245g` → `T245h` → `T245i` (p90, mestieri/bivi/vite lunghe), `T266` (p90, rinomine; tenuto su `claude` per evitare conflitti su `kernel.ts` con `T650`/`T369`).

## Attese dall'autore

- **Autore offline fino al 2/12 13:00 CET:** accumulare eventuali nuove decisioni senza bloccare i task approvati; non prendere iniziative che chiedono il suo sì (niente `api: true`, niente cambio tetti, niente `modalita manuale`).
- **Approvazioni pendenti:** nessuna.
- **Neapolis:** l'autore lo tiene chiuso finché non chiudiamo `T650` e `T651`; i task lavorano solo su copie.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Autonomia:** fino al **2/12 13:00 CET** (detto dall'autore il 2/12 alle 03:02 CET).
- **Generazione:** sull'abbonamento (`api: false`, confermato 2/12 anche coi crediti API ricaricati); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185, tutti in `config.json → generazione`).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (p0 la scavalca); nessun ripiego; `fable` sospeso; `neon` fuori dalla prova su `agy` per programmazione e kernel senza browser (fuori sicurezza principale, studi di architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).
- **T641 (modalità manuale), promessa 1/12:** mai `modalita manuale` finché l'autore non riavvia la pipeline (il processo acceso ha il codice vecchio).
- **Prova del grafo del codice (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con graphify; dopo il 22/12 i numeri all'autore.

## Ultime 2 epoche

- **943 (neon):** rotazione da `claude` per esaurimento finestra 5h (reset 08:59 CET); `T650` e `T369` in pausa fino alle 09:01 CET, generatore in pausa su `orichalcum`; nessuna azione richiesta.
- **941 (claude):** integrati `T653` e `T651`; nessun task in corso, `T650` pronto (epoca 942 solo di passaggio prima del lancio di `T650` e `T369`).
