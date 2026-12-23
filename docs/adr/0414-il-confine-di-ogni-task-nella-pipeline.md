# ADR-0414 — Il confine di ogni task nella pipeline (kernel vs seme)

Data: 2026-12-23 · Stato: accettato · Riferimenti: ADR-0072 (pipeline agentica), ADR-0079 (ambiente dell'orchestratore), ADR-0098 (riga `sicurezza:` nell'esito), ADR-0119 (`.pipeline-task.md` e `integra`)

## Contesto

Per tenere visibile il principio «prima nel seme/universo, poi nel kernel» (richiesta dell'autore del 23/12, punto 5), di ogni task finito serve vedere subito quanto ha toccato il kernel e quanto il seme, sia dai numeri del diff sia dalla dichiarazione dell'agente, sul modello della riga `sicurezza:` di ADR-0098.

## Decisione

1. **Calcolo dal diff del branch**: una funzione pura (`boundaryFromNumstat` in `tools/pipeline/pipeline.mjs`), chiamata da un solo punto (`taskBoundary`), legge `git diff --numstat` tra il punto di partenza del branch del task (`merge-base`) e la sua testa (mai contro il base corrente, che contiene i task degli altri) e ripartisce righe aggiunte, tolte e file in quattro categorie:
   - `kernel`: `src/`, `server/`
   - `seme`: `universe/`
   - `testDocsLab` (`test/docs/lab`): `tests/`, `docs/`, `lab/`
   - `altro`: tutto il resto (`tools/`, `site/`, file alla radice…)
   Le rinomine (`{vecchio => nuovo}` e `vecchio => nuovo`) si risolvono sul percorso di destinazione; i file binari (`-	-`) contano come file (`file` e `binari`), non come righe. Per i task già integrati il punto di partenza e la testa si ricavano dal commit di merge (`Pipeline: integra Txx` o `Tyy: integra Txx …`) o dalla catena di commit del task; se non si trovano, il confine risulta «non misurato».
2. **Dove si vede**:
   - campo `confine` nelle righe nuove di `docs/pipeline/consumi.jsonl` e in `.pipeline/esecuzioni.json` (le righe precedenti senza `confine` restano valide);
   - sezione `## Confine` in `dossier Txx` (anche per i task già integrati);
   - barretta proporzionale con i numeri e la dichiarazione negli «Ultimi finiti» (e colonna nella tabella dei consumi) della pagina web (`tools/pipeline/web.mjs`).
3. **Riga `CONFINE:` e segnalazione non bloccante**: chi esegue un task chiude, accanto a `ESITO:` e `BROWSER:`, con:
   - `CONFINE: solo seme/universo`
   - oppure `CONFINE: kernel (<perché non bastavano le primitive>) → esposto: <primitiva/schema/compito del Concilio>`
   - oppure `CONFINE: bugfix|prestazioni|infrastruttura|documenti`
   La regola e il principio in una riga stanno nelle regole condivise di `docs/pipeline/README.md` (iniettate in `.pipeline-task.md`) e nel `prompt` di `config.json`. La riga si salva in `confine.dichiarato`. Se manca, o se dichiara «solo seme» mentre il diff tocca il kernel, il task **non** fallisce: `integra` accoda `Segnalazione confine: …` nel messaggio e nel diario, che sveglia l'orchestratore (`wakes`).

## Alternative scartate

- Diff contro il base corrente (`git diff 3d..task/Txx` o `3d task/Txx`): mescolerebbe i commit integrati dagli altri task paralleli.
- Bloccare `integra` quando manca `CONFINE:` o c'è contrasto: rallenterebbe l'integrazione di task vecchi o di confine borderline; una segnalazione all'orchestratore mantiene visibilità senza attrito.

## Conseguenze

- La tracciabilità è retroattiva in `dossier` e nella pagina web anche per i task già integrati.
- Richiede `riavvia --dopo` per attivare il codice nuovo nel processo acceso della pipeline (ADR-0408).
