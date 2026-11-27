# Le prestazioni del motore allineato (T532, A1-7)

Fatte il 2026-11-27 con `lab/scripts/prestazioni-mj.ts` ([ADR-0277](../../../docs/adr/0277-le-prestazioni-del-motore-allineato.md),
[lo studio](../../../docs/design/markov-allineamento.md) § 7.4 e § 8). Ogni programma come il gioco fa le sue forme (`Forms.request`: la
scatola, la cantina, i file che legge, il suo tempo; i limiti di `runForm`), con la nostra semantica e con l'interruttore dell'originale
acceso (`compileMjx(…, { semantics: 'mj' })`), alternate, coi semi 1 e 2; i modelli 3D di mxgmn dal loro testo (`original`) alla scatola
e ai passi di `models.xml`; le luci del sito su uno `Stepper`. La memoria è quella che la corsa lascia (heap e array buffer, dopo una
raccolta prima di lei, `--expose-gc`). I programmi sono quelli di oggi, non migrati: ciò che con l'interruttore non finisce è della
semantica (§ 6.2 dello studio), e la migrazione A1-8 lo riscrive. Quattro processi in parallelo su una macchina a 12 core.

```bash
node --expose-gc node_modules/vite-node/dist/cli.mjs lab/scripts/prestazioni-mj.ts -- --seme --mxgmn --sito --json seme.json
node --expose-gc node_modules/vite-node/dist/cli.mjs lab/scripts/prestazioni-mj.ts -- --universi <cartella degli universi> --json universi.json
node node_modules/vite-node/dist/cli.mjs lab/scripts/prestazioni-mj.ts -- --leggi seme.json,universi.json --confronta prima-seme.json,prima-universi.json --md prestazioni.md
```

Gli universi sono le copie di `aurora`, `mesa`, `neapolis`, `orichalcum` e `sidera` (solo i programmi che non sono quelli del seme). «Prima»
è il motore di T530 (`8d9b8830`), «dopo» quello di T532.

## Che cosa costava, e che cosa è cambiato

| | prima (T530) | dopo (T532) |
|---|---|---|
| la scansione di tutta la griglia (un nodo che non ha ancora combaciato o è ripartito, una `prl` a ogni passo) | ogni cella delle righe che il censimento lascia, al passo del pattern | dalla cella più rara quando è rara (`fromAnchor`), o dalla scansione di prima e dalle celle scritte da allora (`rescanPattern`); la stessa lista nello stesso ordine |
| le marche della lista | un byte per cella per variante toccata da un cambio | un bit per cella per variante che ha combaciato |
| il registro oltre 2 milioni di scritture | ricomincia, le liste si ritrovano con una scansione (lascia l'originale) | si compatta fra un turno e l'altro (`compactLog`), ricomincia solo oltre 8 milioni |
| `path` dell'originale | una funzione per ogni cella che le distanze raggiungono | `put3` |

Le corse che finivano nelle due misure sono le stesse voxel per voxel, coi passi e la fine (tabella in fondo, «Prima e dopo»), e i 36
modelli 3D restano l'originale (`tests/mj-conformita.test.ts`).

## Il tempo delle forme

`MODEL_TIME` resta 8 s: ogni forma del seme che finisce con l'interruttore acceso sta sotto 0,4 s (la più lenta è la fontana antica,
come con la nostra semantica). Nelle strutture del Concilio la più lenta che finisce è l'officina meccanica di `orichalcum` (150 × 150 ×
140) a 7,5 s, coi passi di una `sequence` dentro una `map` che l'originale ripete (4 707 contro 594): a passo il motore allineato costa
1,6 ms contro 0,95 della nostra semantica, e la riscrittura del § 6.2 ne toglie la causa. `tests/forms-tempo.test.ts` tiene i tetti: ogni
forma del seme a metà del tempo del gioco con le due semantiche, le luci del sito sotto un millisecondo a tick e il labirinto sotto due;
quelle che con l'interruttore non finiscono sono nominate col motivo, e si fermano al loro tempo.

Il forte dell'autore (500 × 500 × 150, coi `<pieces>`): con la nostra semantica 6,8 s e 267 MB di array buffer; con l'interruttore acceso
in 120 s non va oltre il piano grossolano (125 × 125 × 37, 1,27 milioni di passi): i suoi cicli vanno riscritti a mano con l'idioma
dell'originale (§ 6.3, domanda 5), e la misura va rifatta dopo.

## Dopo (T532)

| dove | corse | finiscono: noi, mj | con mj: il tempo, i passi, un errore | finite con le due: noi, mj | la più lenta con mj, finita | memoria più alta: noi, mj |
|---|---|---|---|---|---|---|
| seme | 196 | 196, 173 | 23, 0, 0 | 12.01 s, 10.69 s | seme/fantasy-fontana-antica#2 381 ms | 64 MB, 103 MB |
| mxgmn | 72 | 66, 64 | 0, 8, 0 | 30.96 s, 15.95 s | mxgmn/PeriodicEscher#1 1.64 s | 73 MB, 45 MB |
| universi | 526 | 526, 468 | 58, 0, 0 | 31.79 s, 122.42 s | orichalcum/struttura-officina-meccanica#2 7.50 s | 72 MB, 310 MB |

**Le corse finite con le due semantiche che cambiano con l’interruttore** (il tempo più che raddoppia e supera 100 ms, o 50 MB in più):

| dove | programma | scatola | noi: tempo, passi, MB | mj: tempo, passi, MB |
|---|---|---|---|---|
| mxgmn | Escher#1 | 40×40×40 | 99 ms, 3, 8 | 409 ms, 79, 8 |
| mxgmn | StrangeDungeon#1 | 29×29×29 | 132 ms, 146, 16 | 281 ms, 148, 10 |
| mxgmn | StrangeDungeon#2 | 29×29×29 | 121 ms, 141, 22 | 269 ms, 161, 9 |
| mesa | obj-cisterna-della-stazione#1 | 100×100×80 | 464 ms, 1533, 52 | 2.51 s, 2695, 112 |
| mesa | obj-cisterna-della-stazione#2 | 100×100×80 | 451 ms, 1530, 47 | 2.36 s, 2631, 113 |
| neapolis | casa-comune-structure-f2e1f8de#1 | 100×100×80 | 416 ms, 491, 64 | 2.29 s, 16008, 94 |
| neapolis | casa-comune-structure-f2e1f8de#2 | 100×100×80 | 415 ms, 491, 60 | 2.04 s, 16068, 89 |
| neapolis | struttura-torre-di-vetro#1 | 100×100×80 | 273 ms, 496, 37 | 1.97 s, 38529, 46 |
| neapolis | struttura-torre-di-vetro#2 | 100×100×80 | 282 ms, 497, 38 | 2.00 s, 38205, 53 |
| neapolis | struttura-bistrot#1 | 150×150×120 | 498 ms, 597, 70 | 4.97 s, 9413, 110 |
| neapolis | struttura-bistrot#2 | 150×150×120 | 539 ms, 597, -22 | 4.84 s, 9355, 63 |
| neapolis | struttura-cappella#1 | 100×100×80 | 347 ms, 865, 27 | 2.11 s, 1462, 53 |
| neapolis | struttura-cappella#2 | 100×100×80 | 323 ms, 862, 24 | 2.03 s, 1488, 57 |
| neapolis | struttura-laboratorio-artigiano#1 | 100×100×80 | 326 ms, 454, 37 | 1.46 s, 15793, 43 |
| neapolis | struttura-laboratorio-artigiano#2 | 100×100×80 | 287 ms, 454, 33 | 1.35 s, 17866, 54 |
| neapolis | struttura-laboratorio#1 | 100×100×80 | 369 ms, 438, 24 | 1.07 s, 10981, 54 |
| neapolis | struttura-laboratorio#2 | 100×100×80 | 311 ms, 438, 36 | 1.54 s, 12323, 50 |
| neapolis | struttura-mercato-a-padiglione#1 | 100×100×80 | 409 ms, 435, 21 | 1.58 s, 1270, 87 |
| neapolis | struttura-mercato-a-padiglione#2 | 100×100×80 | 334 ms, 435, 48 | 1.63 s, 1275, 79 |
| neapolis | struttura-la-torre-della-banca-del-golfo#1 | 100×100×80 | 354 ms, 514, 56 | 1.20 s, 931, 48 |
| neapolis | struttura-la-torre-della-banca-del-golfo#2 | 100×100×80 | 348 ms, 514, 49 | 1.19 s, 785, 66 |
| orichalcum | casa-comune-structure-ee18c0d6#1 | 100×100×80 | 376 ms, 635, 52 | 1.85 s, 1330, 114 |
| orichalcum | casa-comune-structure-ee18c0d6#2 | 100×100×80 | 378 ms, 635, 60 | 1.87 s, 1330, 110 |
| orichalcum | struttura-cattedrale-degli-ingranaggi#1 | 100×100×80 | 382 ms, 654, 56 | 3.54 s, 5200, 131 |
| orichalcum | struttura-cattedrale-degli-ingranaggi#2 | 100×100×80 | 365 ms, 652, 50 | 3.40 s, 5139, 126 |
| orichalcum | struttura-officina-meccanica#1 | 150×150×140 | 566 ms, 594, 61 | 7.34 s, 4707, 115 |
| orichalcum | struttura-officina-meccanica#2 | 150×150×140 | 626 ms, 587, 45 | 7.50 s, 4687, 61 |
| orichalcum | struttura-officina#1 | 100×100×80 | 310 ms, 536, -12 | 1.77 s, 2613, 110 |
| orichalcum | struttura-officina#2 | 100×100×80 | 303 ms, 536, 34 | 1.76 s, 2619, 115 |
| orichalcum | struttura-osservatorio#1 | 100×100×80 | 379 ms, 624, 36 | 1.02 s, 9755, 59 |
| orichalcum | struttura-osservatorio#2 | 100×100×80 | 356 ms, 624, 52 | 964 ms, 9172, 68 |
| orichalcum | struttura-palazzo-dei-meccanici#1 | 100×100×80 | 390 ms, 473, 54 | 1.35 s, 1372, 67 |
| orichalcum | struttura-palazzo-dei-meccanici#2 | 100×100×80 | 396 ms, 471, 62 | 1.42 s, 1438, 65 |
| orichalcum | struttura-stazione-dirigibili#1 | 100×100×80 | 316 ms, 611, 42 | 2.73 s, 2985, 111 |
| orichalcum | struttura-stazione-dirigibili#2 | 100×100×80 | 338 ms, 615, 0 | 2.86 s, 3195, 120 |
| orichalcum | struttura-il-capannone-dei-telai-a-vapor#1 | 100×100×80 | 385 ms, 626, -0 | 3.28 s, 2860, 98 |
| orichalcum | struttura-il-capannone-dei-telai-a-vapor#2 | 100×100×80 | 360 ms, 626, 46 | 3.36 s, 2863, 124 |
| sidera | casa-comune-structure-052c7ac8#1 | 100×100×80 | 673 ms, 466, 53 | 1.98 s, 1795, 54 |
| sidera | casa-comune-structure-052c7ac8#2 | 100×100×80 | 564 ms, 468, 48 | 1.79 s, 1728, 84 |
| sidera | struttura-faro-al-plasma#1 | 100×100×80 | 385 ms, 576, 31 | 947 ms, 27597, 29 |
| sidera | struttura-faro-al-plasma#2 | 100×100×80 | 344 ms, 576, 31 | 910 ms, 27597, 27 |
| sidera | struttura-faro#2 | 100×100×80 | 284 ms, 514, 37 | 691 ms, 877, 14 |
| sidera | struttura-laboratorio-del-plasma#1 | 100×100×80 | 426 ms, 434, 35 | 929 ms, 13876, 38 |
| sidera | struttura-laboratorio-del-plasma#2 | 100×100×80 | 406 ms, 420, 38 | 952 ms, 15352, 47 |
| sidera | struttura-lounge-criogenica#1 | 100×100×80 | 306 ms, 546, 40 | 1.23 s, 8549, 70 |
| sidera | struttura-lounge-criogenica#2 | 100×100×80 | 322 ms, 547, 34 | 1.82 s, 9423, 77 |
| sidera | struttura-residenza-ad-anelli#1 | 100×100×80 | 360 ms, 586, 53 | 1.66 s, 21151, 50 |
| sidera | struttura-residenza-ad-anelli#2 | 100×100×80 | 360 ms, 586, 52 | 1.66 s, 21190, 40 |
| sidera | struttura-residenza-modulare#1 | 100×100×80 | 509 ms, 609, 43 | 1.40 s, 1378, 138 |
| sidera | struttura-residenza-modulare#2 | 100×100×80 | 491 ms, 611, 72 | 1.37 s, 1377, 131 |
| sidera | struttura-stazione-di-transito#1 | 100×100×80 | 430 ms, 614, 35 | 2.39 s, 1817, 86 |
| sidera | struttura-stazione-di-transito#2 | 100×100×80 | 429 ms, 615, 35 | 2.07 s, 1755, 94 |
| sidera | struttura-l-hangar-dei-rifornimenti-dell#1 | 100×100×80 | 317 ms, 703, 47 | 2.54 s, 3719, 96 |
| sidera | struttura-l-hangar-dei-rifornimenti-dell#2 | 100×100×80 | 323 ms, 703, 42 | 2.57 s, 3719, 97 |

**Le corse che con l’interruttore non finiscono**, per il nodo che fa i loro passi (ciò che la migrazione riscrive):

| il nodo che si ripete | corse | quali |
|---|---|---|
| all all "k*" → "kk" | 16 | seme/barile#1, seme/barile#2, seme/furniture#1, seme/furniture#2, seme/banco#1, seme/banco#2, … |
| all all "m/h" → "*/m" | 10 | neapolis/struttura-mercato-coperto#1, neapolis/struttura-mercato-coperto#2, neapolis/struttura-chiesa-moderna#1, neapolis/struttura-chiesa-moderna#2, orichalcum/struttura-cattedrale#1, orichalcum/struttura-cattedrale#2, … |
| all all "I ." → "* I" | 8 | mesa/obj-abbeveratoio-di-pietra#1, mesa/obj-abbeveratoio-di-pietra#2, neapolis/struttura-palazzina#1, neapolis/struttura-palazzina#2, neapolis/struttura-trattoria-con-cantina#1, neapolis/struttura-trattoria-con-cantina#2, … |
| all all "k [.EOQk]" → "k k" | 4 | orichalcum/steampunk-pompa-idraulica#1, orichalcum/steampunk-pompa-idraulica#2, orichalcum/steampunk-telegrafo-a-vapore#1, orichalcum/steampunk-telegrafo-a-vapore#2 |
| all all "k*" → "kk" (e altre 3 regole) | 2 | seme/letto#1, seme/letto#2 |
| all all "k/*" → "k/k" (e altre 4 regole) | 2 | seme/building#1, seme/building#2 |
| all all "k*" → "kk" (e altre 2 regole) | 2 | seme/structure#1, seme/structure#2 |
| path path da "v" a "P" su "Y" | 2 | seme/fattoria#1, seme/fattoria#2 |
| prl prl "g" → "g" | 2 | seme/struttura-fortino#1, seme/struttura-fortino#2 |
| one one "W." → "WW" | 2 | mxgmn/Growth#1, mxgmn/Growth#2 |
| one one "R.." → "WWR" (e altre 1 regole) | 2 | mxgmn/MazeTrail#1, mxgmn/MazeTrail#2 |
| all all "W." → "*W" | 2 | mxgmn/ParallelGrowth#1, mxgmn/ParallelGrowth#2 |
| one one "U." → "UU" | 2 | mxgmn/SubmergedKnots#1, mxgmn/SubmergedKnots#2 |
| all all "X." → "*." | 2 | neapolis/macchina-espresso#1, neapolis/macchina-espresso#2 |
| all all "K" → "K" | 2 | neapolis/cassonetto#1, neapolis/cassonetto#2 |
| all all "N." → "*." | 2 | neapolis/struttura-condominio#1, neapolis/struttura-condominio#2 |
| all all "PPPPPPPPPPPPP" → "PPgggggggggPP" | 2 | neapolis/struttura-mercato-coperto-rionale#1, neapolis/struttura-mercato-coperto-rionale#2 |
| all all "P ." → "* P" | 2 | neapolis/struttura-torre-panoramica#1, neapolis/struttura-torre-panoramica#2 |
| all all "I R" → "I R" | 2 | orichalcum/carrello-minerario#1, orichalcum/carrello-minerario#2 |
| all all "k [.COk]" → "k k" | 2 | orichalcum/steampunk-caldaia-a-pressione#1, orichalcum/steampunk-caldaia-a-pressione#2 |
| all all "k [.Pk]" → "k k" | 2 | orichalcum/steampunk-lampione-a-gas#1, orichalcum/steampunk-lampione-a-gas#2 |
| all all "k [.COQwmk]" → "k k" | 2 | orichalcum/steampunk-automa-a-molla#1, orichalcum/steampunk-automa-a-molla#2 |
| all all "k [.DNOEk]" → "k k" | 2 | orichalcum/steampunk-archivio-pneumatico#1, orichalcum/steampunk-archivio-pneumatico#2 |
| all all "O+" → "*N" | 2 | orichalcum/struttura-palazzina-degli-inventori#1, orichalcum/struttura-palazzina-degli-inventori#2 |
| all all "J ." → ". J" | 2 | orichalcum/struttura-il-faro-a-gas-del-molo-di-tram#1, orichalcum/struttura-il-faro-a-gas-del-molo-di-tram#2 |
| all all "U" → "U" | 2 | sidera/sidera-estrattore-plasma#1, sidera/sidera-estrattore-plasma#2 |
| all all "g/h" → "*/g" | 2 | sidera/struttura-bar-orbitale#1, sidera/struttura-bar-orbitale#2 |
| all all "u/h" → "*/u" | 2 | sidera/struttura-santuario-della-luce#1, sidera/struttura-santuario-della-luce#2 |
| all all "z/m" → "*/z" | 2 | sidera/struttura-l-hangar-delle-navette-leggere#1, sidera/struttura-l-hangar-delle-navette-leggere#2 |
| all all "ad" → "aa" (e altre 2 regole) | 1 | seme/contadina#1 |

| il sito | griglia | tick | noi: ms a tick | mj: ms a tick |
|---|---|---|---|---|
| le luci della scritta | 140×18 | 2000 | 0.091 | 0.131 |
| le luci di una striscia | 242×4 | 2000 | 0.043 | 0.051 |
| le luci di una striscia larga | 482×8 | 2000 | 0.288 | 0.395 |
| il labirinto | 151×33 | 41 | 0.088 | 0.101 |
| il labirinto | 301×67 | 41 | 0.311 | 0.511 |

**Prima e dopo**: 1494 corse finite nelle due misure con la stessa griglia, gli stessi passi e la stessa fine, 0 diverse.

| dove | corse che finiscono con le due semantiche | noi | mj prima | mj dopo | memoria più alta con mj: prima, dopo |
|---|---|---|---|---|---|
| seme | 173 | 12.01 s | 50.99 s | 10.69 s | 387 MB, 56 MB |
| mxgmn | 64 | 30.96 s | 17.47 s | 15.95 s | 172 MB, 37 MB |
| universi | 455 | 26.40 s | 179.92 s | 82.47 s | 237 MB, 138 MB |
