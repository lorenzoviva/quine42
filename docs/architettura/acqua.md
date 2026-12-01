# L'acqua che scorre

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **L'acqua che scorre** (ADR-0094, T51b): un automa cellulare del kernel (`src/kernel/water.ts`, `kernel.water`): letto e quantità
  d'acqua per casella, scorre verso i vicini più bassi solo dove qualcosa è cambiato (100 passi al secondo, `waterTick`), si ferma in
  equilibrio, conserva la quantità, il mare è una sorgente. `kernel.dig(col, row, delta)` scava o alza il suolo (lo strumento di T57c e
  di «Altro…» che scava); il piano tiene `scavi` e `acqua` (il campo di `worldLevels` li prende: la superficie dell'acqua che ha scorso
  è fissata), le caselle che si riempiono o si asciugano cambiano tipo con `setTile`; il client sottile li riceve nel `ChunkView`. Col rilievo vero
  l'acqua non passa una cascata fra due luoghi (`WaterWorld.joined`, `Kernel.fallBetween`, T504, ADR-0258): uno scavo non svuota un lago di
  montagna nella valle oltre il bordo. Lo scavo del layout (ADR-0284, → `#rete`): il suolo dell'acqua di una casella scavata è quello del suo
  luogo (`cutGround`), e quando un luogo si posa il kernel sveglia l'acqua dove una casella scavata sta sotto la superficie dell'acqua che si
  nuota accanto (`fillCut`): il fosso si riempie come uno scavo (un canale), il lago scende di ciò che ha dato, il mare no.
  MarkovJunior resta per generare.
- **L'acqua del mondo come automa** (ADR-0328, T483, riga 10 di T459, D67 D3, kernel 0.13.14; `src/kernel/currents.ts`): dove un mondo
  dichiara un `flow` (`nature.automata`, ADR-0254), il primo è la sua acqua (`waterSpecOf`, `Kernel.waterId`, `flowing`) e `water.ts` tace.
  **Il legame dai piani** (`AutomataWorld.flowCell`, `Kernel.waterCellOf`, `FlowCell`, in caselle): muro dove l'acqua non va (luogo non
  pianificato, vuoto, lava, muri e rocce del terreno); il mare (l'acqua profonda al livello del mare) una sorgente al suo livello; l'acqua che un
  luogo disegna sul suo letto (`bedLevelAt`) al suo livello; l'acqua che ha scorso come `plan.water` la tiene; la terra a `placeLevels` (lo
  scavo del layout si riempie da sé, al posto di `fillCut`). Una finestra che scorre porta tutto delle celle che restano e lega solo le nuove
  (`copyFrom` con `copied`, i livelli di un luogo letti una volta, `flowBinding`); un luogo pianificato si lega di nuovo (`refreshArea`), una
  casella che il mondo cambia di nuovo intera, una che l'acqua cambia da sé no (`refreshTile(…, skip)`, `flowWriting`). **Le sorgenti del
  disegno** (`FlowField.rest`, `seep` 0-4, `DEFAULT_SEEP` 1 al secondo): ogni cella dell'acqua disegnata tiene il livello del disegno
  (`Kernel.drawnLevels`: i luoghi col terreno di prima che l'acqua scorresse e senza scavi, perché i colli stendono uno specchio al livello della
  sua casella più bassa e `chunkLevels` lo spiana in ogni luogo; `levelsOf` lo fissa lì, `refreshRest` lo rilegge quando i luoghi caricati
  cambiano; anche nello specchio, che non fa girare l'automa ma stende i livelli come il server); quell'acqua non si scrive mai nei piani, uno scavo sotto di lei la fissa al livello del disegno sul letto nuovo. **Le cascate**
  fra luoghi del rilievo vero restano chiuse (`cascadeSides`, `SHUT`, `FlowField.shut`): aperte, il ciglio si svuota di 3,5 livelli e il piede
  trabocca. **Il sonno** a blocchi di 16 celle (`FLOW_BLOCK`, `FLOW_SLEEP`), **il passo stabile** (`flowSubsteps`, `FLOW_LIMITS.stableDepth`
  12 caselle, contato nel carico) → `automi.md`. **Nei piani** (`flowTick` ogni `WATER_EVERY` tick, `flowChange`, `applyFlow` su
  `applyWater`): delle caselle dei blocchi mossi ciò che si vede (`waterSays`), a blocco fermo le quantità esatte, un luogo che esce prima di
  andare (`flushFlow`). **Lo scavo**: `kernel.dig` muove il letto (`AutomataEngine.moveBed`), l'acqua resta. **Le correnti**
  (`Kernel.currentAt`, `CURRENT`, `currentHere`): portano chi nuota dove il kernel lo muove (`currentTick`, al più 0,8 caselle al secondo, sotto
  il nuoto più lento) e lo scafo non all'ancora (`driveVehicle`, al più 1,5, provato per primo e lasciato dove non entra); in molti gli scafi sì,
  chi nuota no (il client non ha l'acqua). Misure (`lab/scripts/misura-acqua.ts` → `lab/terreno-3d/misure/acqua.md`; `misura-frame.mjs <porta>
  --acqua` → `acqua-frame.json`, RTX 2070): il caso pieno nel browser 1,17 ms a tick su 36 288 celle, una pioggia di mezza casella su 8 × 8
  caselle di riva 0,64 (il p95 del tick 8,1: i solidi rifatti quando le caselle cambiano tipo), l'acqua ferma 0,24 con tre blocchi svegli; le foto in `docs/catture/T483/`. `tests/acqua-che-scorre.test.ts`.
- **Il mare a schermo** (T451, § 1.7 di `docs/design/acqua-spazio.md`): solo disegno, niente sul filo né nei dati, `src/render/sea.ts`.
  Le cime delle caselle d'acqua stanno in una mesh loro per luogo (`SEA_MAT.water`), che l'**onda lunga** muove nel vertex shader: tre
  sinusoidi delle coordinate del tappeto (così le onde restano sul mare quando il tappeto scorre) e del tempo (`SWELL`, `SEA_GLSL`, la stessa
  somma in `swellAt`), la pendenza come normale e le creste più chiare (le bande del cartone non mostrerebbero una pendenza così lieve). Il
  peso di ogni vertice (`wave`, `seaWeight`) è 1 dove le quattro caselle attorno all'angolo sono acqua dello stesso livello e 0 dove tocca
  altro: lì l'acqua resta al suo livello, così l'argine scende fino a lei e un'onda non apre mai una fessura; gli ids dell'inchiostro
  muovono i vertici allo stesso modo (`userData.pars`, `userData.begin` letti da `idsOf`). La **schiuma** è una striscia sull'acqua lungo
  ciò che la ferma alla sua altezza, che va e viene (`FoamBuilder`, `SEA_MAT.foam`, senza inchiostro). Un veicolo su una casella d'acqua
  **rolla** e beccheggia sul suo corpo (non sulla radice: il verso resta quello del kernel) con l'onda e si inclina in fuori in virata
  (`rollOf`), e lascia la **scia** (`Sea`, in `Entities`): un punto ogni `WAKE.every` caselle oltre `WAKE.slow`, dal moto che si vede
  fotogramma per fotogramma (vale anche nello specchio), con due bracci che si allargano e il ribollire nel mezzo, in una mesh con i buffer
  fatti una volta. Chi nuota galleggia sull'onda; la camera no (`Wanderer.sunk` la toglie). Nessun numero è del kernel: non sale `Z`.
- **Acqua che scorre**: automa del kernel, `kernel.dig`; dove il mondo dichiara un `flow`, l'acqua del mondo come automa (ADR-0328, `currents.ts`): legata dai piani, le sorgenti del disegno, il mare, le cascate chiuse, il sonno, le correnti su chi nuota e sugli scafi
- **Il mare a schermo**: onde lunghe, schiuma sulle rive, scia e rollio dei veicoli: solo disegno, l'acqua ferma dove tocca altro, `src/render/sea.ts`, T451
