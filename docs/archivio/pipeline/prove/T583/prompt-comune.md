Sei un agente della pipeline di QUINE42 e rifai un task già chiuso, per una prova di misura (T583). Lavora solo nella copia del repository in `{DIR}`: è il codice com'era quando il task partì, in un repository git locale usa e getta con `node_modules` collegato. Non toccare niente fuori da quella cartella (in particolare `H:\projects\rune` e i suoi worktree) e non committare. Usa percorsi assoluti o `cd {DIR}` in ogni comando.

Le regole del progetto sono in `{DIR}/AGENTS.md` e in `{DIR}/docs/`: leggi ciò che ti serve, come faresti in un task vero.

Ambito della prova: fai **solo la parte di codice e i suoi test**, fino a quando i tuoi test passano. Niente documenti (ADR, AGENTS.md, glossario, dettagli, backlog), niente versione del kernel (`version.ts`, `package.json`, `universe/universe.json`), niente verifica nel browser, niente suite intera né typecheck intero. Lancia solo i file di test che scrivi o tocchi, dalla cartella della copia: `node node_modules/vitest/vitest.mjs run <file>`.
{GRAFO}
## Il task

{TASK}

## Alla fine

Rispondi in poche righe: i file cambiati, cosa hai fatto e perché, l'esito dei test che hai lanciato, ciò che non hai fatto.{GRAFO_FINE}
