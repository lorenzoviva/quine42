# ADR-0409 — Fine della prova del grafo del codice (graphify)

Data: 2026-12-23 · Stato: accettato · Supera: [ADR-0325](0325-il-grafo-del-codice-a-meta-dei-task.md) (prova del grafo del codice) · Riferimenti: [ADR-0045](0045-grafo-del-mondo.md) (il grafo del mondo resta), studio archiviato [`docs/archivio/design/graphify.md`](../archivio/design/graphify.md) (T583), [D/T583](../pipeline/domande/T583.md)

## Contesto

La prova di tre settimane nella pipeline (T642, ADR-0325, 1–22 dicembre 2026) è finita: **44 task con il grafo e 46 senza**, **−6 % $/punto**, **+32 % min/punto**, **0 falliti**. L'autore (23/12/2026) ha chiesto di spegnere il grafo e togliere tutto dalla pipeline e dai documenti vivi per non inquinare il contesto degli agenti.

## Decisione

1. **Via graphify dalla pipeline**: rimossi `tools/pipeline/grafo.mjs`, `tools/pipeline/graphifyignore`, `grafo` da `tools/pipeline/config.json`, il comando `grafo` e la preparazione/paragrafo `.pipeline-task.md` da `tools/pipeline/pipeline.mjs`, insieme ai campi nuovi `grafo`/`grafoNota` di `consumi.jsonl` (le righe storiche già scritte restano intatte e `daCapo` resta). L'ambiente Python esterno e il `graphify-out/` del base sono stati rimossi.
2. **Via le menzioni dai documenti vivi** (`AGENTS.md`, `docs/architettura/comandi.md`, `docs/architettura/grafo.md`, `docs/pipeline/README.md`, `docs/pipeline/orchestra.md`, `docs/glossario.md`, `docs/design/documentazione.md`, commenti di `src/kernel/graph.ts`, `tests/graph.test.ts` e lista in `lab/scripts/lingua-interna.ts`) e tolte le regole per `graphify-out/` e `.graphifyignore` da `.gitignore` e `.dockerignore`.
3. **Storia archiviata**: lo studio T583 e le sue misure sono spostati in [`docs/archivio/design/graphify.md`](../archivio/design/graphify.md) e [`docs/archivio/pipeline/prove/T583/`](../archivio/pipeline/prove/T583/).
4. **Il grafo del mondo non si tocca**: `src/kernel/graph.ts`, `world/graph.json`, `docs/architettura/grafo.md` e la parte 1 di ADR-0045 restano invariati.
