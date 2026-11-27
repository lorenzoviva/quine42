# ADR-0276 — La `wfc` e l'inferenza di MarkovJunior di mxgmn: un'osservazione per passo, ciò che resta fuori dalla lista dei cambi, `search` dell'originale

- **Stato**: accettato
- **Data**: 2026-11-27
- **Task**: T530 (A1-5 della catena di T500)
- **Estende**: ADR-0274 (`map`, `path`, `convolution`, `convchain`), ADR-0273 (i rami dell'originale), ADR-0268 (le regole e le corrispondenze),
  ADR-0263 (l'interruttore della semantica, le due correzioni della `wfc` che restano nostre), ADR-0173 (l'inferenza), ADR-0174 (la `wfc`),
  ADR-0142 (il motore non cambia un voxel)
- **Studio**: [`docs/design/markov-allineamento.md`](../design/markov-allineamento.md) (§ 3.4, § 3.6, § 8); le risposte 1 e 2 di
  [`docs/pipeline/domande/T500.md`](../pipeline/domande/T500.md) (le stranezze dell'originale riprodotte, la `wfc` come proposto)

## Contesto

Dopo A1-4 (T529, ADR-0274) i 14 modelli del repository di mxgmn con la `wfc` avevano già, con l'interruttore acceso (`semantics: 'mj'`), la
griglia dell'originale voxel per voxel, ma non i suoi passi: la nostra `wfc` osservava tutta l'onda in un passo, quella dell'originale
(`WFCNode.Go`) ne fa uno per il seme buono, uno per ogni osservazione e uno per scrivere i motivi; SubmergedKnots, che i 50 000 passi della
corsa fermano a metà dei nodi della sua `wfc`, coi passi di meno arrivava a un'altra griglia. Dell'inferenza (`Field`, `Observation`,
`Search`) restavano due cose che l'originale fa fuori dalla lista dei cambi (`ComputeFutureSetPresent` riscrive il presente con
`state[i] = obs.from`, `OneNode`/`AllNode` rifanno la traiettoria con `Array.Copy`: niente `ip.changes`), e `search`, che il riferimento del
banco non traduceva: l'ordine della coda con priorità (`PriorityQueue` di .NET) non era né tradotto né provato. La `all` coi campi (il passo
contato anche se non applica niente, la marca che resta a una corrispondenza senza euristica) era già dell'originale da A1-2 (T527).

L'ADR-0263 ha tenuto nostre due correzioni della `wfc` (la contraddizione su ogni cella e non sulla sola cella 0; le finestre di un campione
contate sul campione e non sulla misura della griglia) e ha chiesto ad A1-5 di misurare quali modelli del repository ne dipendono, e di dirlo
all'autore se uno dei 30 modelli 3D che il riferimento dava come il C# cambiasse griglia.

## Decisione

1. **La `wfc` a un'osservazione per passo** (`WfcRunner`, sotto `mj`): il primo passo cerca il seme buono come sempre (fino a `tries`, ognuno
   un `Next()` della corsa, `WfcSolver.solve`) e la griglia diventa quella nuova, vuota (`newgrid.Clear(); ip.grid = newgrid`); poi un passo
   per ogni osservazione del tentativo buono, che non scrive niente sulla griglia (l'originale la rifà col generatore del seme buono, e il
   risultato è quello del tentativo); poi il passo in cui non resta una cella da osservare e i motivi diventano la griglia nuova
   (`UpdateState`); poi i nodi della `wfc`, e la corsa finita. Fermata a metà dell'onda, la griglia è quella nuova e vuota, come
   nell'originale. Il passo persistente (`Stepper`) fa questi passi uno alla volta. Con `ours` la `wfc` resta quella di sempre.
2. **Le due correzioni restano nostre** (ADR-0263), e il riferimento le ha come interruttori della misura (`VARIANTS.wfcEveryCell`,
   `VARIANTS.overlapSampleSize`, spenti come l'originale). **La misura** (`lab/scripts/conformita-mj.ts -- --correzioni`,
   [`misure.md`](../../lab/banco/conformita/misure.md)): nessuno dei 15 modelli 3D con la `wfc` del repository cambia con la contraddizione su
   ogni cella, su 20 semi ciascuno; la condizione dell'ADR-0263 per chiedere all'autore non c'è. I pesi della sovrapposizione cambiano invece
   ogni modello a sovrapposizione su ogni seme in cui la griglia non è grande quanto il campione (WaveDungeon, 2D, 50 × 50 su un campione di
   17 × 15; il riferimento vi dà la griglia del C# su tre semi, e il nostro motore quella del riferimento con le due correzioni accese, voxel
   per voxel): la sovrapposizione è solo piana, nell'originale e da noi, e nessun modello 3D la usa. Se l'autore vuole anche queste due come
   l'originale, è l'interruttore del riferimento girato nel motore: il resto della catena non cambia.
3. **Fuori dalla lista dei cambi**: sotto `mj` ciò che un'osservazione riscrive del presente (il `from` di `observe`) e gli stati della
   traiettoria di una ricerca vanno nel registro della griglia (la traccia li vede) ma nei suoi tratti segnati (`unseenFrom`, come la
   `convolution` di T529): un nodo di regole che ha già guardato non li vede, finché non cerca di nuovo da capo.
4. **`search` dell'originale su una griglia piana** (`search(…, original)` in `src/mj/infer.ts`, sotto `mj` e con `Z = 1`): la frontiera è la
   coda con priorità di .NET 6 (un heap a quattro figli, `DotnetQueue`: fra priorità pari esce ciò che esce da .NET, provato contro .NET su
   5 semi × 2000 operazioni); la stima in avanti è quella di `ForwardPointwise` (un potenziale di 1000 o più non è mai il minimo, e la cella è
   -1); `limit="0"` è suo (venti tentativi che non tengono uno stato: il compilatore lo tiene sotto `mj`); una `prl` con `search` cerca lo
   stesso, coi suoi tentativi dal generatore della corsa, e non rifà la traiettoria (`ParallelNode`); una `all` con `search` e un `*`
   nell'uscita si ferma come l'originale (`Search.Apply` scrive 0xff e `BackwardPointwise` cade: da noi un `Mj3Error` col motivo). Su una
   griglia di più strati la ricerca resta la nostra (l'originale confronta solo il primo strato): un'estensione.
5. **I tetti restano nostri, e dicono di sé**: sotto `mj` una ricerca che si ferma a un nostro tetto (100 000 stati, i byte, i figli di uno
   stato, i 10 s) e non al `limit` del programma ferma la corsa, non finita, come il tempo: l'originale sarebbe andato avanti, e una
   traiettoria che manca non si finge «nessuna».
6. **Il riferimento traduce `Search`** (`searchRun`, `Board`, `StateMap`, i figli di `one` e di `all`, `Enumerate`; la coda di .NET in
   `lab/banco/conformita/dotnet-priority-queue.ts`, sua e non del motore), e i potenziali solo senza `search`, come `RuleNode.Load`.

## Conseguenze

- Con l'interruttore acceso **i 36 modelli 3D del repository sono l'originale voxel per voxel**, coi passi e la fine, sui tre semi di
  `uscite.json` (i 15 con la `wfc`, SubmergedKnots compreso; `tests/mj-conformita.test.ts` li tiene tutti, ognuno nella riga del suo task).
- **I modelli 2D con `search`** (copiati in `lab/banco/conformita/mxgmn/`): il riferimento dà la griglia del C# su CompleteSAW,
  CompleteSAWSmart, SequentialSokoban e SokobanLevel2 (tre semi), e così il nostro motore, CompleteSAWSmart col seme 3 a parte, che supera il
  nostro tetto di tempo (10 s; l'originale vi tiene 4 375 stati in 15 tentativi): col tetto alzato è anche lui la griglia del C#.
  SokobanLevel1 (390 000 stati), MultiSokoban9 (190 000) e
  MultiSokoban8 (2,1 milioni) superano i nostri 100 000 stati: da noi la corsa si ferma, non finita.
- Il banco: l'originale senza grafica legge le PNG (`lab/banco/markov/originale/Program.cs`, `LoadBitmap` senza ImageSharp), il programma
  `caso/` stampa ciò che toglie `PriorityQueue` (`coda`), `--ricerca`, `--piani` (WaveDungeon) e `--correzioni` nello script, `Sokoban1` e
  `Sokoban2` in testo (`lab/scripts/mjx-risorse.ts`).
- `tests/mj-wfc-originale.test.ts` prova contro il riferimento i passi della `wfc` e la griglia a metà dell'onda, i suoi nodi, lo `Stepper`,
  l'osservazione e la traiettoria fuori dalla lista, `limit="0"`, la `prl` con `search`, la stima in avanti oltre 1000, la `all` con `*`, la
  ricerca in 3D.
- Con `ours` niente cambia: le impronte di ADR-0142, la `wfc` in un passo, la nostra ricerca (`Frontier`).
- Con l'interruttore acceso una `wfc` spende un passo della corsa per ogni sua osservazione: i passi che il mondo e il validatore danno a un
  programma (e i tetti della `wfc` nel mondo, `WORLD_NODE_LIMITS`) li rivede A1-9, prima che la migrazione (A1-8) accenda l'interruttore.
- Non provato: la ricerca dell'originale su una griglia di più strati (l'originale non la fa davvero); `limit="0"`, la `prl` con `search`, la
  stima oltre 1000 e la `all` con `*` contro il C# (contro il riferimento sì); le prestazioni della `wfc` a passi e della ricerca sui
  programmi del gioco (A1-7); degli altri modelli 2D del repository solo WaveDungeon (`--piani`) e quelli con `search`.
- La versione del kernel non cambia: `src/kernel/` non è toccato.
- Sicurezza: nessuna superficie nuova (lo stesso motore, negli stessi posti, con gli stessi tetti).
