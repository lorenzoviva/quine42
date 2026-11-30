# Documentazione e archivio storico — QUINE42

> **Livello 3** ([ADR-0266](adr/0266-la-documentazione-a-livelli.md)): qui stanno la mappa breve verso i livelli della documentazione e l'indice dell'archivio storico (`docs/archivio/`).

## 1. La mappa dei documenti

La documentazione è organizzata su **tre livelli e i registri** ([ADR-0266](adr/0266-la-documentazione-a-livelli.md), studio [`design/documentazione.md`](design/documentazione.md)); l'elenco completo e aggiornato dal codice si stampa con `npx vite-node tools/documenti/mappa.ts` (`DOC_LEVELS` in `tools/documenti/livelli.ts`).

| Livello | Dove | A cosa serve |
|---|---|---|
| **1 · Panoramica** | [`panoramica.md`](panoramica.md) | il quadro del progetto in due pagine, da leggere per primo |
| **2 · Nucleo** | [`AGENTS.md`](../AGENTS.md) | regole inviolabili, stack, comandi, struttura, Concilio, manifest, API Lua, protocollo |
| **3 · Dettagli** | [`architettura-dettagli.md`](architettura-dettagli.md) → [`architettura/`](architettura/) | un file per sottosistema; accanto: [`glossario.md`](glossario.md), [`lingua-interna.md`](lingua-interna.md), [`fasi.md`](fasi.md), [`design/`](design/), [`guide/`](guide/), [`self-hosting.md`](self-hosting.md), [`sicurezza/`](sicurezza/README.md), [`pipeline/`](pipeline/README.md) |
| **Registri** | [`adr/`](adr/README.md), [`plans/backlog.md`](plans/backlog.md), [`pipeline/quadro.md`](pipeline/quadro.md), [`userchats/to-do.md`](userchats/to-do.md), [`archivio/`](archivio/) | si cercano, non si leggono interi (decisioni, task, fotografia di oggi, richieste, archivio storico) |

---

## 2. Le metodologie archiviate

L'archivio [`docs/archivio/`](archivio/) conserva i documenti delle tre metodologie di sviluppo precedenti alla pipeline agentica ([ADR-0072](adr/0072-la-pipeline-agentica.md), [`pipeline/README.md`](pipeline/README.md)):

1. **Thread unico** ([`archivio/1-thread-unico/`](archivio/1-thread-unico/)): prima prototipazione in una sola conversazione continua (`step0.md`–`step7.md`, fino ai Due Tavoli di [ADR-0025](adr/0025-due-tavoli.md)).
2. **Approccio a Step** ([`archivio/2-step/`](archivio/2-step/)): blocchi sequenziali dallo Step 8 allo Step 9 (passaggio al 3D), con piani (`step9-3d.md`), consuntivi (`step9.md`, `costi-step8.2B.md`) e richieste (`step8*.md`, `step9*.md`).
3. **To-Do e Backlog per sessione** ([`archivio/3-to-do-backlog/`](archivio/3-to-do-backlog/)): sessioni brevi atomiche (T01–T60, 22–28 ottobre 2026) con piani di dettaglio (`corona-proposte.md`, `multiplayer.md`), prompt batch e snapshot datati dei to-do.

---

## 3. Tabella «Link citato → Dove è ora»

Per mantenere rintracciabili tutti i riferimenti storici presenti negli ADR, nei commit o nel codice senza riscritture distruttive, la tabella mappa ogni percorso originario alla sua collocazione in `docs/archivio/`:

| Percorso citato originariamente | Metodologia | Nuova collocazione nell'archivio | Note e contenuto |
|---|---|---|---|
| `docs/userchats/step0.md` | 1. Thread unico | [`docs/archivio/1-thread-unico/userchats/step0.md`](archivio/1-thread-unico/userchats/step0.md) | Prompt fondativo: creazione progetto e design iniziale |
| `docs/userchats/step1.md` | 1. Thread unico | [`docs/archivio/1-thread-unico/userchats/step1.md`](archivio/1-thread-unico/userchats/step1.md) | Revisione: "non tutto è rune", generazione procedurale |
| `docs/userchats/step2.md` | 1. Thread unico | [`docs/archivio/1-thread-unico/userchats/step2.md`](archivio/1-thread-unico/userchats/step2.md) | Introduzione Google Gemini e inventario articolato |
| `docs/userchats/step3.md` | 1. Thread unico | [`docs/archivio/1-thread-unico/userchats/step3.md`](archivio/1-thread-unico/userchats/step3.md) | Generazione chunk con logica a sfumare |
| `docs/userchats/step4.md` | 1. Thread unico | [`docs/archivio/1-thread-unico/userchats/step4.md`](archivio/1-thread-unico/userchats/step4.md) | Primo collaudo del gioco e correzioni |
| `docs/userchats/step5.md` | 1. Thread unico | [`docs/archivio/1-thread-unico/userchats/step5.md`](archivio/1-thread-unico/userchats/step5.md) | Meccaniche di gameplay ed esplorazione |
| `docs/userchats/step6.md` | 1. Thread unico | [`docs/archivio/1-thread-unico/userchats/step6.md`](archivio/1-thread-unico/userchats/step6.md) | Estensione feature e interazioni |
| `docs/userchats/step7.md` | 1. Thread unico | [`docs/archivio/1-thread-unico/userchats/step7.md`](archivio/1-thread-unico/userchats/step7.md) | Definizione dei Due Tavoli e divieto di meta-gioco |
| `docs/plans/step9-3d.md` | 2. Steps | [`docs/archivio/2-step/plans/step9-3d.md`](archivio/2-step/plans/step9-3d.md) | Piano generale e diario di avanzamento dello Step 9 (3D) |
| `docs/plans/universo-continuo.md` | 2. Steps | [`docs/archivio/2-step/plans/universo-continuo.md`](archivio/2-step/plans/universo-continuo.md) | Proposta spazio continuo e caselle (Step 8.2B) |
| `docs/reports/costi-step8.2B.md` | 2. Steps | [`docs/archivio/2-step/reports/costi-step8.2B.md`](archivio/2-step/reports/costi-step8.2B.md) | Rendicontazione dettagliata consumi e prezzi Gemini |
| `docs/reports/step9.md` | 2. Steps | [`docs/archivio/2-step/reports/step9.md`](archivio/2-step/reports/step9.md) | Relazione finale di chiusura e bilancio dello Step 9 |
| `docs/reports/img/step8.2B-mulini.png` | 2. Steps | [`docs/archivio/2-step/reports/img/step8.2B-mulini.png`](archivio/2-step/reports/img/step8.2B-mulini.png) | Montaggio visivo delle prove modelli mulini |
| `docs/userchats/step8.md` | 2. Steps | [`docs/archivio/2-step/userchats/step8.md`](archivio/2-step/userchats/step8.md) | Specifiche per lo Step 8 |
| `docs/userchats/step8A.md` | 2. Steps | [`docs/archivio/2-step/userchats/step8A.md`](archivio/2-step/userchats/step8A.md) | Specifiche e prompt per Step 8A |
| `docs/userchats/step8B.md` | 2. Steps | [`docs/archivio/2-step/userchats/step8B.md`](archivio/2-step/userchats/step8B.md) | Specifiche e prompt per Step 8B |
| `docs/userchats/step8C.md` | 2. Steps | [`docs/archivio/2-step/userchats/step8C.md`](archivio/2-step/userchats/step8C.md) | Specifiche e prompt per Step 8C |
| `docs/userchats/step8.1A.md` | 2. Steps | [`docs/archivio/2-step/userchats/step8.1A.md`](archivio/2-step/userchats/step8.1A.md) | Specifiche e prompt per Step 8.1A |
| `docs/userchats/step8.1B.md` | 2. Steps | [`docs/archivio/2-step/userchats/step8.1B.md`](archivio/2-step/userchats/step8.1B.md) | Specifiche e prompt per Step 8.1B |
| `docs/userchats/step8.1C.md` | 2. Steps | [`docs/archivio/2-step/userchats/step8.1C.md`](archivio/2-step/userchats/step8.1C.md) | Specifiche e prompt per Step 8.1C |
| `docs/userchats/step8.2A.md` | 2. Steps | [`docs/archivio/2-step/userchats/step8.2A.md`](archivio/2-step/userchats/step8.2A.md) | MarkovJunior alla lettera in 3D (nascita worktree 3d) |
| `docs/userchats/step8.2B.md` | 2. Steps | [`docs/archivio/2-step/userchats/step8.2B.md`](archivio/2-step/userchats/step8.2B.md) | Valutazione modelli 3D e analisi consumi |
| `docs/userchats/step8.2C.md` | 2. Steps | [`docs/archivio/2-step/userchats/step8.2C.md`](archivio/2-step/userchats/step8.2C.md) | Consolidamento laboratorio 3D e chiusura step 8 |
| `docs/userchats/step9-3d.md` | 2. Steps | [`docs/archivio/2-step/userchats/step9-3d.md`](archivio/2-step/userchats/step9-3d.md) | Richiesta dell'autore per il passaggio al 3D |
| `docs/userchats/step9-3dA.md` | 2. Steps | [`docs/archivio/2-step/userchats/step9-3dA.md`](archivio/2-step/userchats/step9-3dA.md) | Specifiche integrative per lo Step 9 |
| `docs/plans/corona-proposte.md` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/plans/corona-proposte.md`](archivio/3-to-do-backlog/plans/corona-proposte.md) | Proposte per interni edifici corona (T26, T27, T32) |
| `docs/plans/multiplayer.md` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/plans/multiplayer.md`](archivio/3-to-do-backlog/plans/multiplayer.md) | Piano di architettura multiplayer (T29, T33-T45) |
| `docs/prompts/gemini-strutture-corona.md` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/prompts/gemini-strutture-corona.md`](archivio/3-to-do-backlog/prompts/gemini-strutture-corona.md) | Schede e prompt per modellare gli 11 edifici (T19) |
| `docs/prompts/gemini-esterni-corona.md` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/prompts/gemini-esterni-corona.md`](archivio/3-to-do-backlog/prompts/gemini-esterni-corona.md) | Schede per arredi urbani e avatar gerboa (T50a) |
| `docs/userchats/to-do-2026-10-22.md` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/to-do-2026-10-22.md`](archivio/3-to-do-backlog/userchats/to-do-2026-10-22.md) | Incoerenze personaggi/trame, multiplayer, corona |
| `docs/userchats/to-do-2026-10-24.md` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/to-do-2026-10-24.md`](archivio/3-to-do-backlog/userchats/to-do-2026-10-24.md) | Specifiche interni corona, arredi, telecamera, salto |
| `docs/userchats/to-do-2026-10-25.md` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/to-do-2026-10-25.md`](archivio/3-to-do-backlog/userchats/to-do-2026-10-25.md) | Laboratorio editor MarkovJunior (T59) |
| `docs/userchats/to-do-2026-10-28.md` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/to-do-2026-10-28.md`](archivio/3-to-do-backlog/userchats/to-do-2026-10-28.md) | Richiesta nascita pipeline e ordine worktree (T61) |
| `docs/userchats/to-do-2026-10-29.md` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/to-do-2026-10-29.md`](archivio/3-to-do-backlog/userchats/to-do-2026-10-29.md) | Modelli fatti a mano, lessico, riorganizzazione docs |
| `docs/userchats/risposte-T50.md` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/risposte-T50.md`](archivio/3-to-do-backlog/userchats/risposte-T50.md) | Decisioni autore su gerboa e arredi corona |
| `docs/userchats/idee-costumi-parole-etc.md` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/idee-costumi-parole-etc.md`](archivio/3-to-do-backlog/userchats/idee-costumi-parole-etc.md) | Appunti per lessico e costumi sociali (T65) |
| `docs/userchats/cambio_metodologia_istruzioni.md` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/cambio_metodologia_istruzioni.md`](archivio/3-to-do-backlog/userchats/cambio_metodologia_istruzioni.md) | Istruzioni riepilogative su pipeline e contatori |
| `docs/userchats/cambio_metodologia_testo.md` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/cambio_metodologia_testo.md`](archivio/3-to-do-backlog/userchats/cambio_metodologia_testo.md) | Trascrizione completa sessione Claude Code su T61 |
| `docs/userchats/Blocchi.png` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/Blocchi.png`](archivio/3-to-do-backlog/userchats/Blocchi.png) | Screenshot ostacoli e sentieri bloccati (T56) |
| `docs/userchats/bug.png` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/bug.png`](archivio/3-to-do-backlog/userchats/bug.png) | Screenshot anomalie visive |
| `docs/userchats/direzione.png` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/direzione.png`](archivio/3-to-do-backlog/userchats/direzione.png) | Screenshot inquadratura sala Direzione (T49) |
| `docs/userchats/grafica_cartone.png` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/grafica_cartone.png`](archivio/3-to-do-backlog/userchats/grafica_cartone.png) | Immagine di riferimento stile grafico |
| `docs/userchats/purpleNPC.png` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/purpleNPC.png`](archivio/3-to-do-backlog/userchats/purpleNPC.png) | Screenshot colorazione avatar NPC |
| `docs/userchats/viandante_down_2.png` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/viandante_down_2.png`](archivio/3-to-do-backlog/userchats/viandante_down_2.png) | Texture orientamento viandante |
| `docs/userchats/viandante/Screenshot *.png` | 3. To-Do/Backlog | [`docs/archivio/3-to-do-backlog/userchats/viandante/`](archivio/3-to-do-backlog/userchats/viandante/) | Serie di 4 screenshot proporzioni viandante |
