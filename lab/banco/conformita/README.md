# La conformità a MarkovJunior di mxgmn (T500)

Il banco dello studio [`docs/design/markov-allineamento.md`](../../../docs/design/markov-allineamento.md): il piano dell'allineamento del
nostro motore all'originale (la scelta A1 dell'autore del 22/11). Qui tre motori si misurano sugli stessi programmi:

- **l'originale**: il C# di [github.com/mxgmn/MarkovJunior](https://github.com/mxgmn/MarkovJunior) al commit `42aaf24`, costruito con
  .NET 6 e il `Program.cs` senza grafica di T498 ([`lab/banco/markov/README.md`](../markov/README.md)); è la verità;
- **il riferimento** (`riferimento.ts`): l'originale tradotto riga per riga in TypeScript, le stesse classi, gli stessi cicli, lo stesso
  ordine di ogni numero casuale, col generatore di .NET (`dotnet-random.ts`); si tiene all'originale, e dove .NET non c'è (i test) ne fa le
  veci. Non è il motore del gioco: `src/` non lo importa;
- **il nostro motore** (`src/mj/engine.ts`), che qui non cambia.

| cosa | dove |
|---|---|
| `System.Random` di .NET in TypeScript (l'algoritmo sottrattivo di Knuth che .NET usa con un seme) | `dotnet-random.ts` |
| la coda con priorità di .NET 6 (`PriorityQueue`, la frontiera di `Search`: un heap a quattro figli), del riferimento (T530) | `dotnet-priority-queue.ts` |
| il programma C# che stampa ciò che `System.Random` tira e ciò che `PriorityQueue` toglie (`coda`), per verificarli | `caso/` |
| l'originale tradotto: `Interpreter`, i rami, `one all prl`, `map path convolution convchain`, `wfc` a tessere e a sovrapposizione, `field`, `observe`, `search` (dal T530); gli interruttori della misura (`VARIANTS`: la `convolution` nella lista dei cambi, le due correzioni della `wfc`) | `riferimento.ts` |
| i programmi delle differenze nuove (`c1`-`c11`), su poche celle, con la griglia di partenza accanto (`.txt`); quelle dei rami e dei nodi di regola sono di T498 (`lab/banco/markov/programmi/`) | `programmi/` |
| un esempio scritto per i due motori: il borgo coi sentieri (`path`) | `esempi/` |
| i 36 modelli 3D del repository di mxgmn, il loro testo così com'è (MIT, `mxgmn/LICENSE`); le scatole e i passi in `casi.ts` (`REPO_3D`); dal T530 anche i sette 2D con `search` (`REPO_SEARCH`) e WaveDungeon | `mxgmn/` |
| ciò che l'originale ha stampato: i numeri di `System.Random` e la coda di .NET (`coda`), i programmi `c*`, l'esempio, i modelli 3D, i 2D con `search` (`ricerca`) e WaveDungeon (`piani`): passi, fine, l'impronta della griglia | `uscite.json` |
| i casi in comune fra lo script e i test | `casi.ts` |
| le misure di questo task | [`misure.md`](misure.md) |
| le prestazioni del motore allineato (T532): il tempo e la memoria del seme, degli universi e dei modelli di mxgmn con le due semantiche, prima e dopo | [`prestazioni.md`](prestazioni.md), `lab/scripts/prestazioni-mj.ts`, `tests/forms-tempo.test.ts` |
| lo script | `lab/scripts/conformita-mj.ts` |
| l'esportazione verso l'originale (T538, ADR-0283): l'esportato nel riferimento contro il nostro motore e contro il testo dell'originale (`esporta.ts`), lo script `lab/scripts/esporta-mj.ts`, i test `tests/mj-export.test.ts` | [`esportazione.md`](esportazione.md) |
| i test | `tests/mj-conformita.test.ts` (e, contro il riferimento, `tests/mj-regole-originale.test.ts`, `mj-rami-originale`, `mj-nodi-originale`, `mj-wfc-originale`) |

## Lo script

```bash
npx vite-node lab/scripts/conformita-mj.ts -- --caso [--registra]           # System.Random e PriorityQueue: le copie contro .NET (serve caso/ costruito)
npx vite-node lab/scripts/conformita-mj.ts -- --programmi [--registra]      # c1-c11 e l'esempio: l'originale, il riferimento, il nostro motore
npx vite-node lab/scripts/conformita-mj.ts -- --modelli [--semi 1,2,3] [--solo Growth,Keys] [--originale] [--registra] [--mj]
                                                                            # i 36 modelli 3D: con --originale il C# contro il riferimento,
                                                                            # voxel per voxel; poi il nostro motore, per le lettere che scrive;
                                                                            # con --mj il nostro motore con l'interruttore della semantica acceso,
                                                                            # contro il riferimento voxel per voxel (anche con --programmi)
npx vite-node lab/scripts/conformita-mj.ts -- --ricerca [--semi 1,2,3] [--solo CompleteSAW] [--originale] [--registra] [--mj] [--tutti]
                                                                            # i modelli 2D con search: il C# contro il riferimento (con
                                                                            # --tutti anche quelli oltre i nostri tetti), poi il nostro motore
npx vite-node lab/scripts/conformita-mj.ts -- --piani [--originale] [--registra] [--mj]
                                                                            # gli altri 2D (WaveDungeon): il C# contro il riferimento, noi
                                                                            # contro il riferimento con le nostre due correzioni della wfc
npx vite-node lab/scripts/conformita-mj.ts -- --correzioni [--semi 20]      # le due correzioni della wfc che teniamo: il riferimento con
                                                                            # ognuna accesa contro l'originale, seme per seme (T530)
npx vite-node lab/scripts/conformita-mj.ts -- --varianza [--semi 6] [--universi <cartella>] [--solo-concilio] [--solo-mxgmn] [--prima [--seme-prima <ref>]]
                                                                            # quanto variano fra i semi i programmi del seme, del forte, degli
                                                                            # universi e di mxgmn (nel riferimento e nel nostro motore); i nostri
                                                                            # come li fa girare il contratto 0.11 (portati, la semantica
                                                                            # dell'originale; il forte la sua copia `-mj`), con --prima anche come
                                                                            # erano (il testo sul disco col flusso di prima, il seme dello 0.10 da
                                                                            # git a --seme-prima) e il confronto programma per programma (T539,
                                                                            # varianza-dopo.md)
npx vite-node lab/scripts/conformita-mj.ts -- --censimento [--universi <cartella>]
                                                                            # che cosa dei nostri programmi l'originale non ha o legge altrimenti
```

Con `--md f` e `--json f` scrive i rapporti. Nessuna chiamata ai modelli; scrive solo `lab/out/conformita/`, i file detti e, con
`--registra`, `uscite.json`. Per l'originale e i modelli servono, in `lab/out/` (fuori da git):

1. il repository di mxgmn al commit `42aaf24` in `lab/out/markov/repo/` (`git clone https://github.com/mxgmn/MarkovJunior lab/out/markov/repo`);
2. l'originale senza grafica costruito come dice [`lab/banco/markov/README.md`](../markov/README.md) (`lab/out/markov/mj/mj.dll`); dal T530 legge
   anche le `.png` di `resources/` senza ImageSharp (le regole da file 2D, i campioni), quindi il repository va con le sue `resources/`;
3. il programma del caso: copiare `caso/Program.cs` e `caso/caso.csproj` in `lab/out/conformita/caso-src/` e
   `dotnet build lab/out/conformita/caso-src/caso.csproj -c Release -o lab/out/conformita/caso` (mai dentro `lab/banco/`: lascerebbe `obj/`).

Le risorse dei modelli (tileset, regole da file, campioni) il riferimento le legge in testo da `lab/mjx/official/resources/`
(`lab/scripts/mjx-risorse.ts`, T335): sei modelli ne leggono che non sono ancora state portate (`Knots3D` per cartella, le regole di
`CarmaTower` e di `DualRetraction`), e il riferimento non li legge.

La migrazione al contratto 0.11 (T533, A1-8, ADR-0278) è misurata a parte: `lab/scripts/migrazione-0-11.ts`, [`migrazione.md`](migrazione.md)
(ogni programma del seme e dei cinque universi prima e dopo il porto, col validatore); `lab/scripts/mj-0-11.ts` porta i programmi di una
cartella con la stessa funzione.

## Che cosa dice

- `System.Random`: la copia tira gli stessi numeri di .NET, bit per bit (10 semi, anche negativi, 3000 numeri ciascuno).
- Il riferimento dà la stessa griglia voxel per voxel e gli stessi passi del C# su **30 modelli 3D su 36** (3 semi ciascuno; gli altri 6
  per le risorse), sugli 11 programmi `c*` (anche gli errori), sui 16 di T498 e sull'esempio del borgo. Il caso dell'originale si riproduce:
  il criterio di conformità è voxel per voxel.
- Il nostro motore oggi diverge in tutti gli 11 `c*` (e negli 8 di T498), su nessuno dei 36 modelli dà la griglia dell'originale, ne fa
  girare 27 (ModernHouse e SeaVilla solo nella copia portata ai simboli del contratto 0.6), simili per le lettere che scrivono salvo
  StrangeDungeon.
- Dal T531 (A1-6, ADR-0265) il compilatore legge il testo dell'originale così com'è (`compileMjx(…, { original: true })`): i 36
  modelli si compilano da `mxgmn/` con `strict` e girano tutti nel nostro motore, e lo script fa girare quello e non la copia; `c8` è
  allineato (con `strict` l'errore dell'originale; da noi l'unione dentro un nodo resta un'estensione).
- Dal T527 (A1-2, ADR-0268), con l'interruttore della semantica acceso (`--mj`), i nodi di regola sono quelli dell'originale (le varianti
  di `SymmetryHelper`, la lista pigra, `one` senza `p`, `all` e `prl`, ogni turno un passo): **16 modelli su 36** danno la griglia
  dell'originale voxel per voxel coi passi e la fine (Growth, MazeGrowth, RegularSAW, ParallelGrowth della riga, e Counting,
  DualRetraction3D, Hills, MazeTrail, NoDeadEnds, Noise, OpenCave3D, River, SoftPath, StairsPath, StochasticVoronoi, Voronoi), e così
  `c10` e i `d6`-`d10` di T498 tranne `d6b` (i rami, A1-3).
- Dal T528 (A1-3, ADR-0273), con l'interruttore acceso, i rami sono quelli dell'originale (il ramo al lavoro ha il turno, il passo vuoto di
  un ramo che finisce, il `markov` dal primo figlio coi passi dei figli per tutto il ciclo, la `map` e la `wfc` che chiudono la corsa):
  **19 modelli su 36** (in più RegularSAWRestart, Keys, OddScale3D), `c2`, tutti i `d*` di T498 e i quattro cicli del forte dell'autore
  (`l1`-`l4`) sui 400 semi che l'originale ha fatto girare. StrangeDungeon, tolti i `d` (A1-4), è già l'originale.
- Dal T529 (A1-4, ADR-0274), con l'interruttore acceso, `path`, `convolution` e `convchain` sono quelli dell'originale e `d` si ignora:
  tutti gli 11 `c*` (con `strict` anche gli errori di `c6` e `c8`), **21 modelli su 36** (in più StrangeDungeon e CarmaTower) e la griglia
  dell'originale, i passi a parte, di altri 14, quelli con la `wfc` (A1-5: la `wfc` a un'osservazione per passo); solo SubmergedKnots, che
  si ferma ai 50 000 passi, no. ChainDungeon e ChainDungeonMaze del repository (2D, `path` e `convchain`) sono quelli del riferimento.
- Dal T530 (A1-5, ADR-0276), con l'interruttore acceso, la `wfc` fa i passi dell'originale (un'osservazione per passo), ciò che
  un'osservazione riscrive del presente e la traiettoria di una ricerca restano fuori dalla lista dei cambi, e su una griglia piana `search` è
  quella dell'originale (il riferimento la traduce, con la coda di .NET): **36 modelli 3D su 36** voxel per voxel coi passi e la fine, e i
  modelli 2D con `search` entro i nostri tetti (CompleteSAW, CompleteSAWSmart, SequentialSokoban, SokobanLevel2; SokobanLevel1, MultiSokoban8 e
  MultiSokoban9 vi tengono più di 100 000 stati). Le due correzioni della `wfc` che teniamo (ADR-0263): nessuno dei 15 modelli 3D con la
  `wfc` dipende dalla contraddizione sulla sola cella 0 (20 semi); i pesi della sovrapposizione cambiano ogni seme di WaveDungeon (2D: il
  riferimento vi dà la griglia del C#, il nostro motore quella del riferimento con le due correzioni accese, `--piani`).
- Le tabelle intere in [`misure.md`](misure.md).
