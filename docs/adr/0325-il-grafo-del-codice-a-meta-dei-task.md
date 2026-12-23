# ADR-0325 — Il grafo del codice a metà dei task: una prova di tre settimane nella pipeline

Data: 2026-12-01 · Stato: superato da [ADR-0409](0409-fine-della-prova-del-grafo-del-codice.md) (prova finita il **22/12/2026**) · Aggiorna: ADR-0045 (graphify facoltativo,
fuori dal progetto) · Riferimenti: ADR-0072 (la pipeline), ADR-0119 (il contesto dei task in `.pipeline-task.md`), ADR-0266 (i livelli
della documentazione), lo studio [`docs/design/graphify.md`](../design/graphify.md) (T583)

## Contesto

ADR-0045 lasciava graphify fuori dal flusso: uno strumento facoltativo, fuori dal progetto, senza skill, MCP né hook. La prova di T583 (lo
studio `docs/design/graphify.md`) l'ha misurato sul solo codice: tre task chiusi rifatti con e senza il grafo, −18 % di token e +17 % di
tempo in tutto, non in modo costante, e in tutti e tre il rifacimento con il grafo più vicino all'originale. Tre coppie, una esecuzione
ciascuna: un indizio, non una misura. L'autore (risposta a D/T583, 1/12: 1B e 2A) ha scelto una prova nel flusso: per due o tre settimane la
pipeline dà il grafo a metà dei task di codice, scelti a caso, e i consumi dicono chi l'aveva; un grafo per worktree.

## Decisione

1. **Graphify sta fuori dal progetto**, in un ambiente virtuale di Python a un percorso stabile, detto in `tools/pipeline/config.json`
   (`grafo.graphify`, con la `versione` e il `python` con cui `pipeline.mjs grafo installa` lo crea). Non è una dipendenza del progetto.
2. **La prova** (`grafo.dal` → `grafo.fino`, dal 1/12 al **22/12/2026**, tre settimane dall'integrazione; `grafo.spento` la ferma prima):
   al lancio di una corsa nuova di un **task di codice** (il blocco ha una riga `- Test:` che chiede test, non «nessuno», e non è
   l'integrazione di un altro task), su ogni provider, la pipeline sorteggia `con` o `senza`, metà e metà, in modo riproducibile: il primo
   bit dello SHA-256 di `<seme>:<id>` (`grafo.seme`, `T642`). Una ripresa tiene il sorteggio; una corsa da capo lo rifà (è lo stesso).
3. **Un grafo per worktree**: per un `con` la pipeline scrive nel worktree il `.graphifyignore` del solo codice di T583
   (`tools/pipeline/graphifyignore`), vi copia il `graphify-out/` del base (con la sua cache) e lancia `graphify update .` con
   `GRAPHIFY_BACKEND=none` e senza chiavi dei modelli nell'ambiente, prima della CLI e senza fermare il ciclo di `esegui` (10-90 s); se il
   worktree è appena nato dal base, il grafo aggiornato torna nel base per il prossimo. `graphify-out/` e `.graphifyignore` sono ignorati
   da git.
4. **Come lo legge l'agente**: un paragrafo «Il grafo del codice» in fondo a `.pipeline-task.md`, solo per chi l'ha: il comando col percorso
   assoluto, i sottocomandi (`query`, `explain`, `path`, `affected`, `god-nodes`), le regole d'uso di T583, come rifarlo dopo le proprie
   modifiche, che cosa non committare e che cosa non lanciare. Niente hook, skill, MCP né modifiche a `.claude/settings.json`, `CLAUDE.md`,
   `AGENTS.md` o `GEMINI.md`: vale allo stesso modo per Claude e per `agy`. Chi è `senza` non sa nulla della prova.
5. **Senza graphify** (non installato, aggiornamento fallito o oltre `minutiMassimi`) la pipeline lancia senza grafo e lo scrive nel diario:
   quel task è `fuori` e non entra nel confronto.
6. **La misura**: `consumi.jsonl` ha `grafo` (`con`, `senza`, `fuori` con `grafoNota`) per ogni corsa di un task della prova, e `daCapo`
   per una corsa che riparte da capo. **`pipeline.mjs grafo`** confronta i due gruppi: quanti task ed esecuzioni, i punti di stima, il costo
   per punto di stima (i dollari che la CLI dice e la settimana che i contatori dicono), i minuti per task e per punto, i falliti, quelli in
   attesa e i rifatti, per gruppo e per provider; un task conta una volta, con tutte le sue corse, nel gruppo dell'ultima.
7. **Dopo il 22/12** nessun task nuovo ha il grafo; con i numeri di `pipeline.mjs grafo` l'autore decide se graphify entra nel flusso per
   tutti, per alcuni o per nessuno, in un ADR che aggiorna questo.

## Alternative scartate

- **Un grafo solo, del base** (2B di D/T583): invecchia con le integrazioni (il 7 % dei nodi in un giorno e mezzo) e non vede ciò che il
  task scrive.
- **Il grafo a ogni task di codice, o a quelli che il pianificatore segna** (1C, 1D): senza un gruppo di controllo non si misura.
- **L'hook di graphify** (`graphify claude install`): tocca file e impostazioni condivisi da tutti i task e da tutti i provider.
- **Il sorteggio sulla parità del numero**: i task nati insieme (T583a, T583b, i numeri vicini dello stesso step) finirebbero alternati
  per costruzione; l'hash mescola, e resta riproducibile.

## Conseguenze

- Un task `con` aspetta 10-90 s prima di partire e occupa 17 MB in più nel suo worktree; il base tiene un `graphify-out/` ignorato da git.
- Il confronto ha senso con qualche decina di task: con meno di 20 `pipeline.mjs grafo` lo dice. Il costo in dollari c'è solo dove la CLI
  lo riporta (Claude); la settimana mescola i task che corrono insieme.
- Finché graphify non è installato al percorso detto (`pipeline.mjs grafo installa`), i task sorteggiati `con` restano `fuori`.
