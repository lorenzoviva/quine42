# L’acqua che scorre (T483): le misure in Node

`npx vite-node lab/scripts/misura-acqua.ts` (Node v22.19.0, 300 passi a riga). Il carico statico del `flow` ai predefiniti di D3: 1.361 ms/tick su 2 (1 sottopasso a passo).

## Il campo da solo, 216 × 180 celle (la finestra di riferimento a due celle per lato di casella)

| caso | mediana ms | p95 | max | ns/cella |
|---|---:|---:|---:|---:|
| tutto sveglio, senza muri (il caso pieno di D3) | 1.602 | 1.647 | 2.121 | 41.211 |
| tutto sveglio, con muri e una cascata chiusa | 2.056 | 2.119 | 2.569 | 52.888 |
| a riposo (i blocchi dormono) | 0.001 | 0.001 | 0.003 | 0.026 |
| un'onda nel lago (i blocchi svegli che servono) | 0.611 | 0.616 | 0.741 | 15.707 |

T482 (ADR-0254) misurava il passo intero a 1,244 ms (32 ns a cella) senza sonno né sorgenti.

## Il kernel del seme con l’acqua dichiarata

La finestra: 20736 celle (16 luoghi caricati); legarla tutta dai piani (`syncWindow` da capo, coi livelli dei luoghi già fatti): 7.839 ms; i livelli dei luoghi, fatti prima: 8.765 ms. Quando la finestra scorre si legano solo le celle dei luoghi nuovi.

| fase | automi, mediana ms/tick | p95 | max | acqua nei piani (`flowTick`), mediana | p95 | max |
|---|---:|---:|---:|---:|---:|---:|
| a riposo | 0.012 | 0.02 | 0.083 | 0.002 | 0.008 | 0.017 |
| una buca di 12 caselle si riempie (4 s) | 0.286 | 0.342 | 0.583 | 0.002 | 0.173 | 0.711 |

Tutti i blocchi dormono di nuovo dopo 29.65 s di mondo; lo stagno era al livello 3 ed è al livello 3 (le sorgenti del disegno).
