# L'esportazione verso l'originale, misurata (T538, A1-13 di T500, ADR-0283)

Un nostro programma esportato (`src/mj/export.ts`) gira nel riferimento (`riferimento.ts`, l'originale riga per riga) e dà la griglia del nostro
motore, voxel per voxel; un programma dell'originale letto dal nostro compilatore (`original: true`) ed esportato dà nel riferimento la griglia
del suo testo, a meno dei nomi dei valori, coi passi e la fine. Rifatto da:

```bash
npx vite-node lab/scripts/esporta-mj.ts -- --seme --semi 1,2 --md f      # il seme, alla scatola che il gioco gli dà al seme 1
npx vite-node lab/scripts/esporta-mj.ts -- --programmi --semi 1,2,3      # le differenze c1-c11, d1-d10 di T498 e i cicli del forte
npx vite-node lab/scripts/esporta-mj.ts -- --mxgmn --semi 1,2,3          # i 36 modelli 3D del repository di mxgmn
```

I passi del nostro motore contano anche le forme che l'esportazione porta nella griglia di partenza: per questo, sul seme, sono più di quelli
del riferimento. Sui programmi dell'originale sono gli stessi.

## Il seme

Programmi: 149; si esportano 39, non si esportano 110; errori 0.
Fatti girare (fino a 400000 celle): 39; uguali voxel per voxel nel riferimento e nel nostro motore su ogni seme (1, 2): 39.

### Perché non si esportano

| motivo | programmi |
|---|---|
| &lt;forma>: una forma dopo la prima regola (l’originale non ha coordinate assolute; solo quelle in testa diventano la griglia di partenza) | 98 |
| N valori (l’esportazione li dà tutti a ogni griglia): l’originale ne tiene al più 31 | 28 |
| &lt;all>: la simmetria «…» non c’è nell’originale su una griglia di più strati | 19 |
| solo forme: il programma è la griglia di partenza, non c’è niente da far girare | 16 |
| &lt;convolution>: il vicinato Moore non c’è nell’originale su una griglia di più strati | 11 |
| &lt;prl>: la simmetria «…» non c’è nell’originale su una griglia di più strati | 6 |
| &lt;all>: optional è nostro | 4 |
| &lt;path>: steps è nostro | 3 |
| &lt;prl>: optional è nostro | 3 |
| &lt;one>: la simmetria «…» non c’è nell’originale su una griglia di più strati | 1 |

### Quelli che si esportano

| programma | scatola | semi: uguale (passi nostri / del riferimento) | non esatto | tolto |
|---|---|---|---|---|
| person | 20×15×30 | sì 26/2; sì 26/2 |  | &lt;color>: part |
| falo | 20×20×18 | sì 61/61; sì 52/52 |  | &lt;color>: hidden, glow; 1 &lt;animation> |
| corona-albero-luce | 16×16×28 | sì 128/109; sì 128/109 |  | &lt;color>: hidden, glow; 1 &lt;animation> |
| corona-gerboa | 32×44×42 | sì 63/6; sì 63/6 |  | &lt;color>: part, glow |
| sound-cellular-fugue | 16×3×8 | sì 13/13; sì 14/14 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-fractal-architecture | 4×3×4 | sì 7/7; sì 7/7 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-final-battle | 16×3×8 | sì 12/8; sì 11/7 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-music-pastoral | 128×3×12 | sì 79/76; sì 86/83 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-music-woods | 128×3×12 | sì 60/57; sì 62/59 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-music-stone | 128×3×12 | sì 82/79; sì 84/81 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-music-deep | 96×3×10 | sì 45/42; sì 47/44 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-music-sunset | 128×3×12 | sì 65/63; sì 64/62 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-music-night | 128×3×12 | sì 38/36; sì 39/37 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-music-beyond | 128×3×12 | sì 92/89; sì 91/88 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-effect-rune | 6×1×10 | sì 5/4; sì 5/4 |  | &lt;color>: glow, hidden; &lt;sound> |
| sound-effect-item | 4×1×6 | sì 5/4; sì 5/4 |  | &lt;color>: glow, hidden; &lt;sound> |
| sound-effect-arpeggio | 12×1×12 | sì 9/8; sì 9/8 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-effect-fault | 12×1×6 | sì 11/10; sì 11/10 |  | &lt;color>: alpha, glow; &lt;sound> |
| sound-effect-rollback | 12×1×12 | sì 8/7; sì 8/7 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-effect-jump | 3×1×5 | sì 5/4; sì 5/4 |  | &lt;color>: glow, hidden; &lt;sound> |
| sound-effect-death | 16×2×8 | sì 8/3; sì 8/3 |  | &lt;color>: glow, alpha; &lt;sound> |
| sound-fantasy-exploration-day | 128×5×16 | sì 118/98; sì 123/103 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-fantasy-exploration-night | 128×4×14 | sì 78/66; sì 80/68 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-fantasy-danger-tension | 128×4×16 | sì 150/128; sì 147/125 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-fantasy-sacred-place | 128×4×16 | sì 77/65; sì 83/71 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-fantasy-town-inn | 128×4×16 | sì 175/155; sì 172/152 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| sound-fantasy-abyss-dungeon | 128×5×16 | sì 91/68; sì 93/70 |  | &lt;color>: glow, alpha, hidden; &lt;sound> |
| part-door | 45×8×44 | sì 95/95; sì 95/95 |  | &lt;color>: hidden |
| cellar-shelf | 40×40×40 | sì 62/3; sì 62/3 |  |  |
| cellar-rack | 40×40×40 | sì 111/5; sì 111/5 |  |  |
| cover-tuft | 10×10×8 | sì 38/37; sì 38/37 |  | &lt;color>: hidden |
| cover-shrub | 10×10×8 | sì 131/129; sì 131/129 |  | &lt;color>: hidden |
| cover-wheat | 10×10×14 | sì 96/95; sì 96/95 |  | &lt;color>: hidden |
| cover-stones | 10×10×4 | sì 26/25; sì 26/25 |  | &lt;color>: hidden |
| arm-rails | 20×10×3 | sì 10/3; sì 10/3 |  |  |
| arm-fence | 20×10×14 | sì 9/5; sì 9/5 |  | &lt;color>: hidden |
| arm-railing | 20×10×17 | sì 13/4; sì 13/4 |  | &lt;color>: hidden |
| arm-hedge | 20×10×14 | sì 8/5; sì 8/5 |  | &lt;color>: hidden |
| arm-pipe | 20×10×8 | sì 14/2; sì 14/2 |  |  |

## I programmi dell’originale, letti dal nostro compilatore ed esportati (T538)

| programma | scatola | esito, seme per seme (passi dell’originale / dell’esportato) |
|---|---|---|
| c1-d-ignorato | 2×1×2 | uguale 3/3; uguale 3/3; uguale 3/3 |
| c2-la-map-chiude | 4×1×1 | uguale 3/3; uguale 3/3; uguale 3/3 |
| c3-path-dal-vicino | 10×1×1 | uguale 1/1; uguale 1/1; uguale 1/1 |
| c4-path-senza-colore | 4×1×1 | uguale 1000/1000; uguale 1000/1000; uguale 1000/1000 |
| c5-conv-passi | 60×1×1 | uguale 51/51; uguale 51/51; uguale 51/51 |
| c6-conv-moore-3d | 2×2×2 | non si esporta: &lt;convolution>: il vicinato Moore non c’è nell’originale su una griglia di più strati |
| c7-conv-non-registra | 2×1×1 | uguale 3/3; uguale 3/3; uguale 3/3 |
| c8-unione-nel-nodo | 3×1×1 | l’originale rifiuta il suo testo (input code ? at line 1 is not found in codes); l’esportato gira, 2, 2, 2 passi |
| c9-conv-2d-periodica | 5×5×1 | uguale 1/1; uguale 1/1; uguale 1/1 |
| c10-prl-sovrapposte | 3×1×1 | uguale 1/1; uguale 1/1; uguale 1/1 |
| c11-path-per-spigoli | 3×3×1 | uguale 1/1; uguale 1/1; uguale 1/1 |
| d1-contatori-radice | 12×1×1 | uguale 4/4; uguale 4/4; uguale 4/4 |
| d10-prl-p-zero | 4×1×1 | uguale 1/1; uguale 1/1; uguale 1/1 |
| d1b-contatori-annidati | 12×1×1 | uguale 15/15; uguale 15/15; uguale 15/15 |
| d2-sequenza-nel-ciclo | 12×1×1 | uguale 17/17; uguale 17/17; uguale 17/17 |
| d3-sequenza-nella-sequenza | 12×1×1 | uguale 21/21; uguale 21/21; uguale 21/21 |
| d4-il-ramo-tiene-il-turno | 10×1×1 | uguale 15/15; uguale 15/15; uguale 15/15 |
| d5-sequenza-rientrata | 12×1×1 | uguale 22/22; uguale 22/22; uguale 22/22 |
| d6-prl-conta-i-giri-vuoti | 5×1×1 | uguale 4/4; uguale 4/4; uguale 4/4 |
| d6b-prl-annidata | 5×1×1 | uguale 13/13; uguale 13/13; uguale 13/13 |
| d7-one-che-non-cambia | 4×1×1 | uguale 3/3; uguale 3/3; uguale 3/3 |
| d8-prl-che-non-cambia | 4×1×1 | uguale 2000/2000; uguale 2000/2000; uguale 2000/2000 |
| d9-one-e-p | 12×1×1 | uguale 7/7; uguale 7/7; uguale 7/7 |
| l1-braccia | 125×125×1 | uguale 122/122; uguale 142/142; uguale 131/131 |
| l2-braccia-dagli-estremi | 125×125×1 | uguale 270/270; uguale 293/293; uguale 263/263 |
| l3-mastio | 30×30×1 | uguale 53/53; uguale 53/53; uguale 42/42 |
| l3b-mastio-probabile | 30×30×1 | uguale 21/21; uguale 32/32; uguale 33/33 |
| l4-piani | 2×2×64 | uguale 20000/20000; uguale 20000/20000; uguale 20000/20000 |

## I 36 modelli 3D di mxgmn (semi 1, 2, 3)

| programma | scatola | esito, seme per seme (passi dell’originale / dell’esportato) |
|---|---|---|
| Apartemazements | 8×8×8 | non si esporta: &lt;wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato) |
| CarmaTower | 12×12×18 | uguale 3786/3786; uguale 3243/3243; uguale 2724/2724 |
| ClosedSurface | 12×12×12 | non si esporta: &lt;wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato) |
| ColoredKnots | 12×12×12 | non si esporta: &lt;wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato) |
| Counting | 8×8×8 | uguale 2/2; uguale 2/2; uguale 2/2 |
| DualRetraction3D | 27×27×27 | uguale 107/107; uguale 136/136; uguale 115/115 |
| Escher | 8×8×8 | non si esporta: &lt;wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato) |
| EscherSurface | 8×8×8 | non si esporta: &lt;wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato) |
| Growth | 29×29×29 | uguale 3000/3000; uguale 3000/3000; uguale 3000/3000 |
| Hills | 40×40×12 | uguale 8018/8018; uguale 8019/8019; uguale 8014/8014 |
| Keys | 23×23×23 | uguale 356/356; uguale 356/356; uguale 356/356 |
| Knots3D | 8×8×8 | non si esporta: &lt;wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato) |
| MazeGrowth | 27×27×27 | uguale 2197/2197; uguale 2197/2197; uguale 2197/2197 |
| MazeTrail | 27×27×27 | uguale 1000/1000; uguale 1000/1000; uguale 1000/1000 |
| ModernHouse | 9×9×4 | non si esporta: 45 valori: l’originale ne tiene al più 31 per griglia; &lt;wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato) |
| NoDeadEnds | 19×19×19 | uguale 730/730; uguale 730/730; uguale 730/730 |
| Noise | 24×24×24 | uguale 12675/12675; uguale 12675/12675; uguale 12675/12675 |
| OddScale3D | 8×8×8 | uguale 3166/3166; uguale 3447/3447; uguale 3252/3252 |
| OpenCave3D | 40×40×40 | uguale 116/116; uguale 120/120; uguale 55/55 |
| OrientedEscher | 6×6×6 | non si esporta: &lt;wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato) |
| ParallelGrowth | 29×29×29 | uguale 24/24; uguale 24/24; uguale 24/24 |
| Partitioning | 11×11×3 | non si esporta: &lt;wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato) |
| PeriodicEscher | 8×8×8 | non si esporta: &lt;wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato) |
| PillarsOfEternity | 9×9×9 | non si esporta: &lt;wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato) |
| RegularSAW | 19×19×19 | uguale 144/144; uguale 316/316; uguale 212/212 |
| RegularSAWRestart | 19×19×19 | uguale 729/729; uguale 729/729; uguale 729/729 |
| River | 20×20×20 | uguale 13690/13690; uguale 13210/13210; uguale 14320/14320 |
| SeaVilla | 10×10×4 | non si esporta: 36 valori: l’originale ne tiene al più 31 per griglia; &lt;wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato) |
| SelectLongKnots | 10×10×10 | non si esporta: &lt;wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato) |
| SoftPath | 80×80×80 | uguale 178/178; uguale 203/203; uguale 186/186 |
| StairsPath | 33×33×33 | uguale 29/29; uguale 28/28; uguale 23/23 |
| StochasticVoronoi | 50×50×50 | uguale 125001/125001; uguale 125001/125001; uguale 125001/125001 |
| StrangeDungeon | 29×29×29 | uguale 148/148; uguale 161/161; uguale 152/152 |
| SubmergedKnots | 12×12×12 | non si esporta: &lt;wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato) |
| Surface | 10×10×10 | non si esporta: &lt;wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato) |
| Voronoi | 60×60×60 | uguale 66/66; uguale 70/70; uguale 77/77 |
