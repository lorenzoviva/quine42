# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 2/12/2026 20:12 CET, epoca 958 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Autore presente** (2/12 sera): ha giocato neapolis, orichalcum e sidera offline; edifici e arredi piacciono, lag forte (fermi 1-6 s sulle forme, viandante che si muove da solo) → **T658**.
- **Orchestratore su `claude`**: 5h 83 % (reset 3/12 00:00 CET), settimana 18 % (reset 3/12 17:00 CET); `agy` settimana 86 % (reset 9/12), 5h 100 % (reset 20:52 CET).
- **Generatore (`claude`, abbonamento `api: false`):** `orichalcum` finito alle 11:07, `sidera` alle 14:47 CET; ora `aurora` (`--porta aurora-012`, ripreso 2/12 19:01); in fondo `astra` (spazio) e `thalassa` (pirati), multigiocatore.
- **Step 44 (MJ, complessi e sottosuolo):** A1, M, U (`T635`, ADR-0321), `T640` (reloadPlanned), `T644` (taglio complessi), `T646` (arredo complessi, ADR-0326), `T645`/`T647` (props a posteriori, ADR-0327, `COMPLEX_VERSION` 8) integrati; `T650` (complesso a passi nel processo del mondo, posizioni nel battito, ADR-0335, kernel **0.13.18**) integrato. Resta la prova nel browser del sottosuolo; da proporre un task per il generico `structure` per `setting`.
- **Terreno 3D e acqua (step 45):** C1-C10, `T604`, `T481` (immergersi, ADR-0323), `T483` (automa `flow`, ADR-0328, kernel **0.13.14**), `T485` (onde GPU, ADR-0329) integrati.
- **Assistente editor (A1-A6):** catena chiusa con `T631` (2/12 02:02, prova pagata 0,67 $, sicurezza verde). Suite sul base verde salvo 2 rossi locali dell'autore (`forte-handmade`).
- **Spazio (S6):** `T450` integrato (tema Spazio nel Concilio, primitive fisiche T437 esposte in ogni mondo, ADR-0332, kernel 0.13.15; non provato contro Gemini reale).
- **Fasi, pipeline e piattaforma:** `T648` integrato (ADR-0331, la pipeline sopravvive alla rete che cade; attivo solo dal prossimo riavvio del processo); `T576` integrato (Neon fuori dalla prova, `moltiplicatoreStima` per provider 1,25 e `ratioSessioneSettimana` 3,5); `T649` (ADR-0330: closed beta 1.0.0, open beta 2.0.0, rilascio 3.0.0), `T641` (ADR-0324, modalità manuale), `T642` (ADR-0325, prova graphify fino al 22/12) e via diretta Anthropic (`T585`, `T587`) integrati.

## Pronti e priorità

- **Integrato in epoca 944:** `T650` (SIGKILL di neapolis: buco peggiore da 40,7 a 9,8 s, il viandante rientra all'ultima posizione; browser verificato su copia). In epoca 941: `T653` e `T651` (ADR-0334). Riparazione di neapolis senza chiamate (`lab/scripts/edifici-piccoli.ts --ripara`) da proporre all'autore al ritorno.
- **Integrati in epoca 947:** `T655` (merge di T369 sopra T650) e `T369` (endpoint compatibile dei modelli aperti, ADR-0336, V-057 chiusa); kernel portato dall’orchestratore a **0.13.20** (T266 e T369 avevano entrambi 0.13.19).
- **Integrato in epoca 958:** `T245g` (Narratore scrive mestieri `job.program` e imprese `venture.plan`, ADR-0339, kernel **0.13.23**; 0,013 $ misurati su valmora; non fatte la prova a secco nel banco e con Gemini). **Pronti:** `T658` (lag, p1, browser) e `T245h` (→ `T245i`, p90).
- **Integrati in epoca 952:** `T657` (merge di T656 sopra T654) e `T656` (case medievali: `maxModels` speso prima delle strutture, `missing()` riordinato; scatti: fermi MJ fino a 14 s, `SessionServer.stalled`, ADR-0338, kernel **0.13.22**). Non provato un mondo di molti dal vivo. Riparazione di orichalcum (`npm run genera -- orichalcum --modelli 30 --tetto 5`, coda) da proporre all'autore.
- **Integrato in epoca 950:** `T654` (arredo dei complessi oltre le 255 lettere e a passi, ADR-0337, kernel **0.13.21**; blocco del centro di neapolis da 0 a 51 mobili, browser verificato su copia).
- **Verifica offline nel browser** delegata a un sottoagente (worktree `verifica-offline-1202`), su richiesta dell’autore: dal rapporto nascono i task.

## Attese dall'autore

- **Approvazioni pendenti:** nessuna. **Domanda aperta:** D/pregenera (secondo giro del generatore su neapolis, orichalcum, sidera con `--luoghi 49`; consiglio 1).
- **Neapolis:** `T650` e `T651` chiusi: l'autore può riaprirlo (manca solo l'arredo, `T654`); i task lavorano solo su copie.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Generazione:** sull'abbonamento (`api: false`, confermato 2/12 anche coi crediti API ricaricati); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185, tutti in `config.json → generazione`).
- **Tetti e modelli:** tetti fissi dell'autore (3 Claude, 2 `agy` con `neon` a 2); finestra 5h protetta dallo script (p0 la scavalca); nessun ripiego; `fable` sospeso; `neon` fuori dalla prova su `agy` per programmazione e kernel senza browser (fuori sicurezza principale, studi di architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (qualità prima del tempo); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base (mai committare file dell'autore).
- **T641 (modalità manuale), promessa 1/12:** mai `modalita manuale` finché l'autore non riavvia la pipeline (il processo acceso ha il codice vecchio).
- **Prova del grafo del codice (T642, ADR-0325):** fino al **22/12/2026** metà dei task di codice parte con graphify; dopo il 22/12 i numeri all'autore.

## Ultime 2 epoche

- **958 (claude):** integrato `T245g` (kernel 0.13.23); pronti `T658`, `T245h`.
- **957 (claude):** D/offline (il mondo dalla libreria, l'IA che la arricchisce).
