
## Il grafo del codice

In questa copia c'è il grafo del codice di graphify, costruito ora sul solo codice (`src/`, `server/`, `tools/`, `tests/`, `site/`, i `.lua` del seme; niente `docs/` né `lab/`): `graphify-out/graph.json` (chi chiama chi, chi importa chi, chi usa quale tipo) e il rapporto `graphify-out/GRAPH_REPORT.md` (~50 KB: nodi centrali, comunità, cicli di import; non leggerlo intero). Il comando, da lanciare dalla cartella della copia, è `H:/projects/rune-graphify-t583/venv/Scripts/graphify.exe <comando>`:
- `query "<domanda o parole chiave>"`: il sottografo attorno ai nodi che corrispondono (`--budget N` token, predefinito 2000; `--depth 1-6`);
- `explain "<simbolo>"`: un nodo e i suoi vicini (`--all` tutti);
- `path "<A>" "<B>"`: il cammino più corto fra due simboli;
- `affected "<simbolo>"`: chi dipende da un simbolo (chiamanti, test che lo usano), all'indietro;
- `god-nodes`: i nodi più collegati.

Le regole di graphify per gli agenti: prima della prima ricerca (grep) o lettura di un sorgente per una domanda sul codice, lancia `graphify query`; leggi i file solo per le righe che il grafo o una lettura precedente hanno già individuato; usa `path` per le relazioni ed `explain` per un concetto. Dopo le tue modifiche il grafo non si aggiorna da solo: `graphify update .` lo rifà in 20-50 secondi, se ti serve.
