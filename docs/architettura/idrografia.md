# L'idrografia

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

Lo strato **2a** della catena delle scale, fra la carta del mondo e il terreno dei luoghi: lo studio è
[`design/idrografia.md`](../design/idrografia.md) (T698), le decisioni in [ADR-0370](../adr/0370-il-foglio-idrografico.md) (I1, T701),
[ADR-0376](../adr/0376-il-corso-nel-luogo.md) (I2, T702), [ADR-0373](../adr/0373-la-genesi-dell-idrografia-e-i-nomi.md) (I6, T706),
[ADR-0379](../adr/0379-la-regola-10-coi-fiumi.md) (I3, T703), [ADR-0381](../adr/0381-l-idrografia-oltre-il-visto.md) (I4, T704),
[ADR-0383](../adr/0383-la-corrente-e-le-barche-dei-fiumi.md) (I5, T705) e [ADR-0385](../adr/0385-la-rigenerazione-dell-idrografia.md) (I8, T708).
Qui ci sono sette passi della catena I1-I8 (gli ultimi, **la corrente e le barche** e **la rigenerazione e le misure**, in fondo): **il foglio idrografico, puro**
(T701: `src/kernel/hydro.ts`, le premesse, la cornice, l'inondazione, i laghi, la portata, i fiumi, i fronti, il foglio su disco, i nomi
delle acque `nameSheetWaters`; `src/kernel/hydrosample.ts`, il campione), **il corso nel luogo** (T702: `src/kernel/course.ts`, il corso
sulle caselle di un luogo, puro; `src/kernel/hydroworld.ts`, i fogli a mondo acceso; nel kernel la bozza, il rilievo, i livelli, il segno
`hydro`), **la Genesi e i nomi** (T706) e **la regola 10 coi fiumi** (T703: le cascate che non si risalgono, l'acqua profonda, i guadi e
le passerelle; `src/kernel/crossings.ts`, il dettaglio in [`rete.md`](rete.md)) e **l'idrografia oltre il visto** (T704). **Un universo ha l'idrografia se la
sua natura lo dice** (`universe.json → nature.hydro: true`, scritto dalla Genesi per ogni ambientazione, fisso come il resto della natura,
con le premesse accanto in `universe.json → hydro`): la Genesi fa il primo foglio `world/hydro/0_0_0.json` e nomina fiumi e laghi dalla
riserva in atlante e grafo. **Un universo nato prima** non lo dice e non lo dirà mai: lo riceve oltre ciò che ha visto (I4, sotto).

- **Il foglio** (`SheetFrame`, `sheetFrame`, `sheetOfPlace`): 48 × 48 luoghi (`SHEET_PLACES`), il primo centrato sull'origine della sua
  fascia (i luoghi da −24 a 23); una **cella** è un terzo di luogo (`HYDRO_CELL`, 6 caselle; 3 nelle isole: `cellFor` prende il divisore del
  lato del luogo più vicino a ciò che le premesse chiedono), quindi 144 × 144 celle (288 × 288 nelle isole). Ogni pianeta ha i suoi fogli,
  nei suoi luoghi (`band`); il vuoto non ne ha. Il file è `world/hydro/<fascia>_<i>_<j>.json` (`sheetPath`, un percorso ammesso dalla regola
  8c; non è fra ciò che esce a un client, regola 8f).
- **Il campione** (`hydrosample.ts`: `HydroSource`, `SheetSampling`, `sampleSheet`): di ogni cella il livello della terra (il più basso
  delle sue caselle, mai sotto il mare), se è mare aperto (la via d'uscita dell'acqua), quanto è umido il clima (la pioggia). Il mondo si
  legge da una `HydroSource` che dà il kernel (`Kernel.hydroSource(fascia)`): il rilievo casella per casella (le colline del kernel; il
  rilievo vero come lo dà il generatore, con le isole del kernel sopra, senza le pozze riparate né i varchi allineati: è un campione, non un
  suolo), il mare delle isole in un arcipelago (`seaAt`), la bozza di un luogo, e **le due funzioni del generatore**, una riga di celle a
  chiamata: `sample_relief(x0, y0, passo * 1000 + quante, seme)` (una riga di livelli interi: il più basso di nove punti per cella, gli
  angoli compresi; solo dove la fascia ha il rilievo vero del generatore e non è un arcipelago) e `sample_climate` (due righe: l'umidità in
  percento, e 1 dove è mare aperto). **Il ripiego**: un generatore che non le ha (un universo l'ha riscritto) si legge casella per casella
  dal rilievo del kernel e luogo per luogo dalla bozza (mare dove la casella di mezzo è `o`, pioggia dai codici: sabbia 0,25, giungla 0,8,
  il resto 0,5); una riga che non è una riga (`parseReliefRow`, `parseClimateRow`: intera, di numeri interi nel loro intervallo, regola 7)
  alza il guasto `module:<id>:sample_relief|sample_climate` e si legge allo stesso modo lento (`SheetSampling.refused` le conta). Come i
  campioni del globo di un pianeta, una riga non conta e non estrae (i sorteggi del mondo restano gli stessi). Si campiona a righe
  (`step(more)`), perché un mondo acceso lo faccia nelle sue pause. Misurato: 0,2-0,3 s un foglio delle colline, 2-3 s del rilievo vero,
  3-4 s di un arcipelago (lo studio, con ogni casella in Lua: 2 s e 16 s); le nove caselle contro tutte e trentasei, su 2 674 celle: lo
  stesso livello nel 98,5 %, entro uno nel 99,5 %, mai più in basso.
- **L'inondazione** (`routeSheet`, Priority-Flood): dal mare, dai lati aperti del foglio e dai laghi che non versano, la cella più bassa
  prima; ogni cella raggiunta prende il livello più alto fra il suo e quello di chi la raggiunge, e lì manda la sua acqua, a otto vicini ma
  **mai per l'angolo di quattro luoghi** (`linked`): così ogni legame fra due luoghi passa un lato solo, e lì ha il suo fronte. I livelli
  sono interi; il piccolo rilievo del seme (`jitter`, un rumore di quattro celle, uguale attraverso due fogli) ordina solo le celle allo
  stesso livello (sta sotto mezzo livello: non mette mai una terra più alta sotto una più bassa), così sulle piane l'acqua serpeggia.
- **Mai un livello che sale a valle** (criterio 14): il pelo di ogni cella è il suolo più alto sulla sua via d'uscita. Ciò che deve stare
  più in basso di quanto l'inondazione dà **si scava nel suolo che l'inondazione legge, e si inonda di nuovo** (`settle`, `carve`, al più
  `HYDRO_PASSES`): un lago oltre la sua profondità (`lakeMax`) o la sua larghezza (`lakeArea`), un fiume che entra da un foglio già scritto
  più in basso della terra che trova, una conca contro un muro. I livelli sono sempre quelli di un'inondazione, mai una toppa sopra; quanto
  un letto è scavato sotto il suolo della cella è `cut` (oltre un gradino, una **gola**).
- **I laghi**: una conca (le celle il cui pelo sta sopra il suolo, unite di lato: stanno tutte a un livello) è un lago da `lakeDepth`
  livelli e `lakeCells` celle di riferimento; versa da **una cella sola** (`outlet` → `spill`: l'albero dentro il lago si rifà verso quella)
  e la sua acqua si conta insieme (ciò che entra in ogni sua cella, ciò che ognuna guadagna o perde). Una conca più bassa o più stretta è
  una pozza del fiume che la attraversa. **I laghi di pianura** (D2 A di T698, `plainLakes`: quanti ogni cento celle di fiume in pianura): le
  colline non hanno conche, quindi dove un fiume con una volta e mezza la portata di un ruscello attraversa una piana (`PLAIN_REACH`,
  `PLAIN_RISE`) e viene da oltre la riva, il seme scava ogni tanto una conca dalla riva che ondeggia (`digPlainLakes`, mai due entro
  `PLAIN_APART`): l'inondazione la riempie fino all'orlo, il fiume entra da un lato ed esce dall'altro (`dug`: il letto lo scava chi posa il
  luogo). **I laghi salati** (`terminal`, `dryOut`): un lago da cui esce meno di una cella di pioggia non versa; sta alto solo quanto ciò
  che arriva lo tiene, dalla sua cella più bassa in su, e diventa la fine del suo bacino come il mare (l'interno della conca scende a lui);
  dove non arriva niente la conca resta asciutta e ciò che vi corre si secca lì.
- **La portata e i fiumi**: la pioggia di una cella (`rain` × l'umidità), meno ciò che la terra secca si riprende (`evaporation` × la
  secchezza al quadrato), in **celle di riferimento** di pioggia piena (36 caselle, qualunque sia la cella del foglio), si somma lungo
  l'albero. Un fiume nasce dove arriva a `stream` e resta fiume finché porta `DRY_SHARE` (la metà) di un ruscello: sotto, **si secca**
  (`end: 'dry'`), e dove le premesse lo dicono resta il **letto asciutto** (`dry`, al più `DRY_BED_MAX` celle). Un fiume (`HydroRiver`) è una
  catena di celle lungo l'albero col ramo di portata maggiore, dalla **sorgente** (`from: 'spring'`), dal lago che lascia (`'lake'`, se
  versa più di ogni fiume che arriva lì) o da dove entra (`'inflow'`), fino al mare, a un lago, a un fiume, al lato del foglio (`'edge'`) o
  a dove si secca: mai un anello, mai uno spezzone (criterio 15). Di ogni cella il pelo, la portata, il letto scavato; la larghezza è
  `riverWidth` (da 1 a `maxWidth` caselle, col logaritmo della portata). Le **cascate** (`fallsOf`: il pelo che cade oltre un gradino fra
  due celle, in ciò in cui un fiume finisce o uscendo da un lago; `high` oltre il salto, che a nuoto non si risale, D3 A) e i **delta**
  (`delta`: un fiume da `deltaQ` che arriva al mare con le ultime celle entro `deltaRise` livelli si apre in due rami, catene di celle fino
  al mare) si leggono dal foglio.
- **I muri**: le celle del visto (`blocked`, D1 B: l'acqua nuova non le attraversa e non vi entra), i lati verso un foglio già scritto, e
  **la partenza della fascia** (`startCells`: le celle attorno all'origine che il kernel tiene sgombre, il quadrato di partenza della bozza
  e la piazzola di un pianeta; `sheetFrom` le mura sempre). Sulle celle di un lato chiuso e accanto a un muro l'acqua non sta sopra il
  suolo: nessun lago si ferma contro il visto, contro un foglio scritto né sulla partenza (in ogni arcipelago di prova la cupola dell'isola
  di partenza teneva un lago proprio lì). Ciò che l'inondazione non raggiunge (chiuso dal visto e dai lati) scende alla sua cella più
  bassa, e lì si secca.
- **I fogli dopo il primo** (`inflowsFrom`, `exitsOf`, `sheetFrom`): un foglio nuovo prende come fissi i fronti di quelli già scritti
  accanto. I fiumi che ne escono verso di lui entrano dove sono usciti (`Inflow`: la cella, la portata, il pelo; la cella è di fiume
  comunque, e il suo pelo non sta mai più in alto: se la terra lì è più alta, il letto si scava); il lato verso un foglio scritto è
  **chiuso**: niente di nuovo entra in ciò che è scritto, la sua acqua trova un'altra via (spesso lungo il lato). La scelta dipende
  dall'ordine in cui il mondo si esplora ed è ammessa perché è presa una volta e scritta. Un vicino di un'altra fascia, di un altro luogo
  o di un'altra cella è un muro che non dà niente.
- **I fronti di un luogo** (`placeWater(foglio, cx, cy, varchi?)`, criterio 17): dove un fiume, un ramo di delta o un letto asciutto passa
  ciascuno dei quattro lati (`WaterFront`: il lato, la prima casella lungo il lato, la larghezza, il pelo a monte, se esce); i tratti
  dentro il luogo (`WaterReach`: le celle in ordine col pelo, la larghezza, il letto scavato), le parti dei laghi, le sorgenti. Un fronte
  è funzione **del legame fra due celle**, mai del luogo che chiede: i due luoghi di un lato lo hanno uguale in ogni ordine, anche da due
  fogli (il foglio che riceve tiene l'ingresso come il vicino lo ha scritto). `frontAt` lo centra dove il legame passa il lato, lo tiene
  dentro il lato a una casella dagli angoli e, se si dicono i varchi del luogo, fuori dal varco del lato (il varco resta terra su una riva).
  La regola dei fronti ha la versione del foglio (`HYDRO_VERSION`): non cambia per un foglio scritto.
- **Il foglio scritto e letto** (`encodeSheet`, `parseSheet`, `sheetErrors`): una riga per lago e per fiume. Si legge **senza fidarsi**
  (regola 7): ciò che non è un foglio intero di questa versione, della fascia, del posto, del lato del luogo e del seme chiesti, o rompe
  una garanzia, non è un foglio (`undefined`): un livello che sale a valle, un fiume che non arriva o non nasce da niente, un anello, due
  celle non accanto o legate per l'angolo di quattro luoghi, una cella di due acque, un lago in due pezzi. Le premesse si rileggono dentro i
  loro tetti. Un foglio delle colline pesa 13-26 KB, del rilievo vero 12-26 KB, di un arcipelago 6-8 KB.
- **Le premesse per ambientazione e i loro tetti** (`HydroPremises`, `HYDRO_LIMITS`, `repairHydroPremises`, `hydroPremisesOf`, `sameHydro`,
  `Kernel.hydroPremises`; § 4.6 dello studio, ADR-0370, ADR-0373): dati del mondo, mai un programma. `cell` (3-9), `rain` (0,1-2), `evaporation` (0-1,5),
  `stream` (2-200), `lakeDepth` (1-8), `lakeCells` (1-64), `lakeMax` (2-24), `lakeArea` (4-4096), `plainLakes` (0-20), `deltaQ` (20-5000),
  `deltaRise` (0-8), `maxWidth` (1-9), `meander` (0-4, lo legge il corso nel luogo), `jitter` (0-0,98), `dryBeds`, `frozen`. Il continente
  temperato (`HYDRO_TEMPERATE`: pioggia della bozza, evaporazione 0,35, ruscello 24, laghi da 2 livelli e 3 celle, al più 8 livelli e 200
  celle, 3 laghi di pianura ogni cento celle); dalla natura: il rilievo vero non ha laghi di pianura, l'arcipelago ha le premesse delle
  isole (`HYDRO_ISLANDS`: cella 3, ruscello 4, larghezza 3), una terra col deserto e senza giungla è secca (`HYDRO_DRY`, tarata in I6:
  pioggia 0,55, evaporazione 1,3, ruscello 8, letti asciutti — letti asciutti e laghi salati sui semi del Far West), una di solo gelo ha i
  fiumi gelati; dal tema della Genesi (`WorldTheme.hydro`, `themeHydro`): la frontiera è secca.
- **La Genesi e i nomi** (I6, T706, ADR-0373, kernel 0.13.55): `Kernel.chooseNature` scrive `universe.json → hydro` accanto a `nature`
  (aggiornato anche da `naturePatch` dei temi scritti a mano); `readConfig` lo ripara dentro `HYDRO_LIMITS`; `Kernel.keepHydro` lo fissa dopo
  la Genesi come `game` e `nature` (e nei mondi di prima tiene `hydro` assente); esce ai client in `UNIVERSE_FIELDS` (`src/session/files.ts`),
  e `natureSummary` porta al Concilio i tratti non predefiniti (bacini aridi, letti asciutti, laghi salati, fiumi gelati; zero token nei mondi
  temperati). La riserva dei nomi (`world/names.json`, `NAME_KINDS`) aggiunge `river` e `lake` (`drawHydroName`, `givenHydro`, `NAME_SALTS.river/lake`,
  protetti in `releaseNames`): alla Genesi `drawNames` chiede `COMMONS_RIVERS` (12) fiumi e `COMMONS_LAKES` (6) laghi, e l'arricchimento li
  ricarica quando scendono sotto `NAMES_LOW` (`WATERS_TARGET = 'waters'`, distanza `Infinity`, `library.names`). Alla Genesi, nei mondi con
  acqua (`hydroSource(0)`), `Kernel.ensureHydroSheet(0, 0, 0)` fa con `HydroSheets` e scrive `world/hydro/0_0_0.json` e `nameSheetWaters` / `Kernel.nameHydroSheet`
  nomina i fiumi e i laghi più rilevanti dalla riserva in `world/atlas.json → waters` (`AtlasWater`, `watersAt`, `waterSummary`; esposti in
  `atlasShown` con `WATER_FIELDS`, in `AtlasPanel` e `hoverAt`; preservati da `masterRegion`/`withoutMasterRegion`). Nel grafo del mondo
  (`GRAPH_BUILD = 7`) sono nodi `river` e `lake` (`waterNodeId`) con archi `bagna` verso i luoghi pianificati, `in_regione`, `cita` dai fatti
  e riconosciuti da `worldNames`/`NAMED_NODES`. `directionsFrom`, `worldFacts(at)` (`acque`, `dintorni`), `focusOn` (nodi `river:`/`lake:`
  locali), `prompts/agents/narrator.md` («il fiume», «la sorgente») e `MockAiModels.reply` li danno al Narratore e a chi vive lungo il fiume.
- **I nomi in ogni foglio** (T747, kernel 0.14.5): ogni foglio che il kernel fa, alla Genesi, nelle pause o subito sotto i piedi del viandante,
  nomina le sue acque appena scritto (`HydroHost.made` → `Kernel.nameHydroSheet`), dalla riserva e dal seme come il primo, senza chiamate;
  un fiume che entra dal foglio accanto (`Inflow.river`) tiene il nome e la sorgente che aveva a monte e non prende niente dalla riserva,
  anche quando è vuota. I fogli fatti a riserva vuota si nominano quando l'arricchimento `names:waters` la riempie
  (`Kernel.nameHydroSheets`, i fogli di monte prima), nello stesso commit.
- **I tratti di un luogo** (`placeStrands`, `WaterStrand`, `StrandNode`; T702): l'indice di un foglio fa di ogni acqua una **catena** di
  celle (un fiume con la cella del lago da cui esce o quella oltre il lato da cui entra, e quella in cui finisce: il mare, un lago, un
  fiume, oltre il lato; un ramo di delta; un letto asciutto; lo sbocco di un lago in un'altra acqua) e dalle stesse catene escono i
  fronti (`placeWater`) e i tratti: per ogni luogo, ogni serie di legami con un capo nel luogo, le celle in celle del luogo (una fuori,
  dove il legame attraversa un lato). `lakesAround` dà i laghi delle celle del luogo e dell'anello di celle attorno.
- **Il corso nel luogo** (`course.ts`: `placeCourse`, `PlaceCourse`; ADR-0376): di ogni casella che cosa è (`LAND`, `RIVER`, `LAKE`,
  `DELTA`, `SPRING`, `DRY`), il pelo, quanto sta sotto il letto, se scorre in una gola, e nelle celle di un lago il livello del lago
  (`shore`). Puro: il foglio, il luogo, i suoi varchi e il livello della sua terra (`ground`); **un luogo disegna da solo**, e ciò che lo
  fa combaciare col vicino sta nel foglio (i fronti) e in tre regole del bordo: l'acqua di un fiume sta sull'orlo solo in un fronte;
  l'acqua di un lago sta accanto a un'altra cella solo se è del lago; quindi la terra accanto a ogni acqua è del luogo. **La linea** passa
  per i centri delle celle (Catmull-Rom; dentro un fronte entra diritta di una casella), coi **meandri** (`premises.meander`, al più
  0,4 + 0,3 × la larghezza; un'onda di `MEANDER_CELLS` celle; spenti entro `MEANDER_FADE` caselle da un fronte, da una confluenza, da
  un salto, da un lago); le caselle sotto la linea si toccano sempre **per un lato**, e attorno si prendono quelle entro mezza
  **larghezza**. **Il pelo** lungo un legame è quello della prima cella e poi della seconda da dove la terra sotto la linea cade (i due
  livelli che la approssimano meglio): **il salto sta sulle caselle del dirupo**; chi esce da un luogo tiene il suo livello fino al lato,
  chi entra lo tiene finché la sua terra non cade, dall'orlo stesso. **I laghi**: le caselle delle celle sotto il livello (di un lago di
  pianura tutte, meno una riva che ondeggia: `SHORE_WANDER`, `SHORE_WAVE`), unite dalla **spina** (il centro di ogni cella e i bracci
  verso le celle del lago accanto), mai nella riga accanto a una cella che non è del lago. La **sorgente** è una pozza al centro della
  prima cella, un **letto asciutto** è terra (sabbia) e non sta mai sull'acqua, la partenza della fascia resta sgombra (`clear`).
- **Gli argini e la valle**: nel **rilievo vero** `courseRelief` posa il corso sul rilievo del generatore: il pelo e il letto
  (`riverDepth`, la profondità del lago) sulle caselle d'acqua, tranne dove la terra è già del mare; la terra accanto all'acqua non le
  sta mai sotto (l'argine) e dove stava oltre un gradino scende a un gradino sopra (la valle: una riva su cui uscire), tranne lungo una
  gola; un fiume gelato è ghiaccio al suo pelo, terra. Nelle **colline** `leveeOf` dà di quanto la terra si alza: accanto all'acqua il
  suo pelo, una casella più in là due livelli in meno, per `LEVEE_REACH` caselle, anche dall'acqua dei luoghi attorno; la valle la fa
  `worldLevels`, come per ogni acqua. **Il letto non è mai un velo d'acqua** (nel rilievo vero si vede attraverso: a un livello solo
  un lago era pietra bagnata): `riverDepth` dà tre livelli sotto un ruscello e uno in più per casella di larghezza, al più
  `RIVER_DEEP`; un lago ha la profondità della sua conca, mai meno di `LAKE_SHORE` alla riva e un livello in più a casella verso il
  largo (la distanza è delle celle: uguale dai due lati di un bordo), al più `LAKE_DEEP`; un lago di pianura scava al più un livello
  oltre la profondità del foglio.
- **I fogli a mondo acceso** (`hydroworld.ts`: `HydroSheets`; `Kernel.hydroReady`, `pumpHydro`, `sheetWritten`): un foglio si legge da
  `world/hydro/` senza fidarsi (un file cambiato da un ritorno indietro si rilegge) o si fa e si scrive, e il kernel lo committa alla
  prima pausa. `ensureChunk` non fa la bozza di un luogo finché non sono pronti il suo foglio e quelli dei luoghi attorno: **subito** se
  nessun luogo è caricato, per il luogo sotto i piedi di un viandante e per la generazione differita (`planAhead`); altrimenti il foglio
  si **campiona nelle pause**, una riga ogni `HYDRO_EVERY` tick, chiesto `HYDRO_AHEAD` luoghi prima del lato. Fatto un foglio il rilievo
  dimentica i luoghi fatti senza (`Relief.forget`) e i luoghi caricati si livellano di nuovo. Uno specchio non ha fogli.
- **Nel kernel** (`Kernel.hasHydro`, `courseOf`, `courseDraft`, `courseTiles`, `hillsWater`, `genLand`):
  - **la bozza** (`genDraft`): il corso si disegna prima di chiedere la bozza al generatore (`drawDraft`, che tiene le ultime) e si posa
    dopo, come le isole: acqua (`w`), ghiaccio dove i fiumi sono gelati (`n`), sabbia sul letto asciutto (`s`); il mare e l'acqua che
    il generatore ha già disegnato tengono le loro caselle. Il generatore del seme legge `world.nature().hydro` e non disegna fiumi,
    stagni né oasi, e chiede a `world.hydro_at` l'acqua di ogni casella;
  - **il rilievo vero**: `genRelief` è `genLand` (il generatore, con le isole) più `courseRelief`; le caselle dell'idrografia
    (`ChunkReliefData.flow`) hanno il loro pelo in `TrueRelief.still` e non entrano nelle masse d'acqua ferma, e né `mendPits` né
    l'allineamento dei varchi le sposta. Il campione dei fogli legge `genLand`, mai l'acqua posata;
  - **le colline**: `HydroHills` (`relief.ts`) avvolge le colline (anche quelle di un pianeta): dove `hillsWater` ha qualcosa da dire, il
    pelo sulle caselle d'acqua (tranne il mare aperto della bozza), il letto sotto e la terra alzata dall'argine; `Relief.land` è la terra
    sotto le acque, che l'idrografia stessa legge;
  - **i livelli**: `stillAt` e `stillHeld` appuntano il pelo in `levelsOf`, `drawnLevels`, `networkOf` e nella miniatura in tutte e due
    le nature (`Relief.still`); `Relief.course` dice se l'acqua di una casella è dell'idrografia;
  - **il layout**: `LayoutOptions.water` (le caselle del corso, `courseTiles`) è fermo per il programma dell'ambiente; il bordo di un
    lotto non lastrica l'acqua; `blockFree` non dà un blocco dove il foglio ha acqua;
  - **il segno** `ChunkPlan.hydro`: lo scrivono `finishPlan` e i piani del kernel; un piano senza resta sulla sua bozza
    (`draftOfBefore`, `draftBefore.hydro`), senza corso né caselle ferme. **La firma del mondo** (`worldSignature`, la chiave dei piani
    registrati) prende una `h` dove la natura dice `hydro`: i luoghi che il mondo d'esempio ha pianificato sotto la schermata della
    Genesi (coi modelli locali il titolo è lo stesso) non sono di questo mondo e si pianificano di nuovo, col segno;
  - **il filo**: `chunkReliefOf` e `chunkBedOf` mandano i livelli dei luoghi che l'idrografia ha toccato anche nelle colline
    (`ChunkView.relief`, `bed`); lo specchio li legge con `HydroHills` (`hillsSource`);
  - **Lua**: `world.hydro_at(x, y)` → `{kind, level, frozen}` o `nil` (`Kernel.hydroInfoAt`): `river`, `lake`, `delta`, `spring`,
    `dry`; una copia; niente in un mondo senza idrografia, fuori dai luoghi posati e per un piano di prima.
- **La regola 10 coi fiumi** (I3, T703, ADR-0379; per intero in [`rete.md`](rete.md)): nei piani col segno `hydro` una cascata oltre il
  salto non si risale a nuoto e ci si butta solo nell'acqua profonda (`fallStops`; il letto a `DEEP_WATER` livelli, quello di un fiume largo
  quattro caselle, dove chi porta troppo non entra); la rete non unisce una cascata, e ciò che solo lei univa resta dietro di lei, tenuto,
  senza rampe (`Enclave.fall`); il kernel posa i **guadi** dove un sentiero incontra un ruscello e le **passerelle** dove un'acqua divide un
  luogo abitato (`placeCrossings`), terreni suoi nella tavolozza dei mondi con l'idrografia (e sempre in quella di un client sottile);
  accanto a una cascata niente. Un client sottile applica la regola dove la natura dice `hydro`, o dove il server gli dice che il piano ha
  il segno (`ChunkView.hydro`, I4).
- **L'idrografia oltre il visto** (I4, T704, ADR-0381; D1 B di T698): un universo nato prima (la sua natura non dice `hydro`, la sua Genesi
  è nel registro: `needsGenesis` falso) riceve l'idrografia oltre ciò che ha visto, **senza scriverla né ricavarla nella natura** né nelle
  premesse (`universe.json` resta quello che era: le premesse vengono dalla natura e dal tema, `hydroPremises`). `Kernel.hydroWorld()` è
  «nato con l'idrografia o `lateHydro()`», e prende il posto di `nature.hydro` dovunque il kernel chiedeva se il mondo ha l'idrografia
  (`hasHydro`, `pumpHydro`, `hydroInfoAt`, la tavolozza coi guadi, le colline con `HydroHills`, i piani del kernel); `nature.hydro`
  resta «nato con lei» dove decide la firma del mondo e le regole dei luoghi senza piano.
  - **il visto** (`prepareLateHydro`, all'avvio, prima di posare un luogo): i luoghi con un piano, dall'elenco delle mappe
    (`listMaps`) o dalle chiavi del magazzino dei piani (`ChunkStore.keys`, ora di `MemoryChunks`, `SealedChunks` e `IdbChunks`);
    **niente** se nessuno dei due sa elencarli, se l'elenco è vuoto (un universo che non ha visto niente; ci riprova alla prossima
    apertura), nel mondo d'esempio che aspetta la Genesi, in un universo che si legge soltanto, in uno specchio;
  - **le acque vecchie** (`oldExits`, `OldExit`): per i fogli non ancora scritti, di ogni luogo visto sul bordo del visto, letto col suo
    piano e sulla bozza e sul rilievo di prima, ogni tratto d'acqua (non il mare aperto) sul lato verso un luogo senza piano: la casella
    in mezzo, quella oltre, il livello dell'acqua vecchia (il più basso dell'acqua ferma o del rilievo sotto il suo corpo nel luogo, quello
    del mare se lo tocca), e dove il fronte nuovo resta sul tratto (`frontAt` fino all'angolo);
  - **il foglio** (`HydroHost.seen` → `seenOn`): i luoghi visti nella sua cornice sono **muri** (`blocked`: l'acqua nuova non li attraversa
    e non vi entra) e si scrivono col foglio (`HydroSheet.seen`, `lx + ly × 48` in ordine); ogni acqua vecchia è un ingresso
    (`Inflow.from`, la cella del visto accanto per un lato di due luoghi, e `at`, la casella del lato dove passava) con
    `OLD_STREAMS` = 2 ruscelli di portata al livello dell'acqua vecchia: il fiume nuovo comincia lì e scende fino al mare, a un lago, a
    un fiume, al lato del foglio o dove si secca. Il fronte di un ingresso vecchio sta dove stava l'acqua vecchia, sul varco e fino
    all'angolo (`Crossing.old`, `StrandNode.at`): il lato visto è acqua lì. Due acque vecchie nella stessa cella: va avanti la più larga;
  - **i luoghi visti** (`Kernel.ofBefore`: il foglio del luogo li dice visti) sono posati come il loro piano li ha: la bozza di prima
    (il generatore vede la natura senza `hydro`), nessun corso (`courseOf`), nessun argine (`hillsWater`), il rilievo vero di prima
    (`genLand` con `before`); e nel rilievo vero, perché i varchi allineati e l'acqua ferma leggono i vicini, **il mondo di prima**:
    `TrueRelief.seen` (`Kernel.seenRelief`) è un secondo rilievo dal generatore senza idrografia dovunque, da cui un luogo visto legge
    sé, i suoi varchi e la sua acqua ferma, e da cui un luogo nuovo legge un vicino visto; un piano rifatto di un luogo visto non prende
    il segno;
  - **i luoghi nuovi** hanno il segno, la bozza del foglio (il generatore vede `hydro`: `nature()` lo dà a chi disegna un luogo nuovo di
    un universo nato prima), le regole dei fiumi (`hydroRules`: il segno del piano; nello specchio, quello del server); il server dice
    il segno di ogni luogo (`ChunkView.hydro`), lo specchio lo tiene nel luogo (`Chunk.hydro`), ha sempre i guadi nella tavolozza e le
    colline con `HydroHills` (senza i livelli del server sono le colline);
  - **misurato** sulle copie dei sei universi della run 4 (`lab/scripts/idrografia-visto.ts`): nei sei, ogni luogo visto (243 di `neapolis`, 111 di `orichalcum`, 107 di `sidera`, 119 di `aurora`, 135 di `thalassa`, 280 di `astra` con le
  fasce dei pianeti) caricato da solo ha la stessa bozza, le stesse caselle e gli stessi livelli (criterio 16); coi luoghi nuovi accanto
  alle acque vecchie caricati cambiano 8 livelli di un luogo solo di `neapolis` (−2,−4), la terra che scende verso l'acqua del vicino
  come verso ogni acqua di un luogo caricato accanto. Le acque vecchie che escono dal visto: 20 in `neapolis` (12 al mare, 5 in un lago,
  3 al lato del foglio, dove il foglio accanto le riceve), 24 in `orichalcum` (13 · 9 · 2), 28 in `sidera` (17 · 9 · 2), 16 in `aurora`
  (15 al mare, 1 al lato), 10 sul pianeta Ocra Bassa di `astra` (tutte al mare), nessuna in `thalassa` (i ruscelli vecchi delle isole non
  toccano il bordo del visto); nessuna si secca né resta senza fine; tutte e 98 incontrano il fiume nuovo sul bordo, allo stesso pelo o
  un livello sopra (16 volte), tranne una di `astra` che cade di 32 livelli (una cascata nel luogo nuovo: il rilievo vero lì scende). Il
  kernel apre un universo di prima in 1,2-2,8 s in tutto (il visto e le acque vecchie compresi); il foglio, scritto, non si rifà. Nel browser: `lab/banco/idrografia-visto/` (le copie di `neapolis` e `aurora`, l'acqua vecchia che continua nel fiume nuovo al bordo del visto).
- **La corrente e le barche** (I5, T705, ADR-0383; § 6.2 dello studio): **senza automa la corrente è un dato del corso**
  (`PlaceCourse.current`, due numeri a casella): su ogni casella di fiume e di delta la direzione della linea del fiume a valle (diritta nei
  fronti) e una velocità dalla portata e dalla pendenza (`riverCurrent`, `RIVER_CURRENT`: 0,25 + 0,06 × la larghezza + 0,3 × i livelli
  che scende fino alla cella dopo, una cascata contata come un `STEP`, al più `CURRENT.hull`); laghi, sorgenti e letti asciutti fermi.
  `Kernel.currentAt` la dà dove l'acqua del mondo non è un automa (`hydroCurrentAt`, `courseAt`: una casella che si nuota, non un
  guado, di un fiume dove le regole dell'idrografia valgono, non gelato; mai in uno specchio, che non ha i fogli): porta chi nuota
  (`currentTick`, al più `CURRENT.swimmer`, mai su per una cascata) e lo scafo non all'ancora (`driveVehicle`). **Con un `flow`** la
  corrente è solo dell'automa: le sorgenti del disegno tengono il pelo dell'idrografia (`drawnLevels` legge `Relief.still`), le cascate
  fra due caselle d'acqua a più di un gradino restano chiuse anche nelle colline (`cascadeSides`, `SHUT`), le rapide restano aperte.
  **Le barche** (`shallowRiverAt`, in `hullFits` e in `vehicleSpotIn`): su un'acqua bassa del corso uno scafo galleggia solo dove il letto
  sta `DEEP_WATER` livelli sotto il pelo (un fiume largo 4 o più, un lago lontano dalla riva); gli scafi profondi restano del mare. **A
  schermo** (`riverCurrentsInto`): senza automa le correnti dei fiumi muovono il campo d'onde, lette quando la finestra o i suoi luoghi
  cambiano. Misurato su un mondo nuovo delle colline (seme 7): 0,31-0,61 caselle al secondo; nel rilievo vero fino a 1,1 sulle rapide. Nel browser: `lab/banco/idrografia-corrente/` (il nuoto a favore e controcorrente, la barca che scende un fiume).
- **La rigenerazione e le misure** (I8, T708, ADR-0385; D1 D di T698): `npm run genera -- <universo> --rigenera idrografia`
  (`regenerateHydrography`: niente modelli né coda, la serratura della generazione, il tag `prima-della-rigenerazione-idrografia`, i piani
  letti e mai scritti, un commit del kernel o nessuno) chiama `Kernel.regenerateHydro`: **un foglio scritto si rifà** col kernel di oggi
  se nessun luogo col segno sta su di lui o su un luogo accanto, e nessun foglio tenuto ne prende i fiumi (`Inflow.side`; la chiusura si
  ripete); **si fanno** i fogli tolti e quelli sotto la terra pianificata dove mancano, dalla partenza in fuori, coi fronti dei fogli già
  scritti accanto. Un universo di prima ha di nuovo il visto come muro (`prepareLateHydro` coi fogli tolti mancanti); i nomi dati restano
  (`givenHydro` per indice), l'atlante tiene le acque dei fogli rifatti uguali. Il metodo restituisce i file cambiati e cosa ha fatto
  (`HydroRegeneration`). Una copia di `aurora` della run 4 riceve così il suo primo foglio in 2 s (119 luoghi visti, 16 acque vecchie),
  prima che qualcuno la apra; un universo nato con l'idrografia, coi luoghi della Genesi sul primo foglio, non cambia.
  **Le misure** su un universo nuovo per natura (`lab/scripts/idrografia-nuovi.ts`: la generazione differita coi modelli locali,
  seme 1337, 121 luoghi; `idrografia.ts --oggi`, che nei luoghi col segno legge l'acqua dall'idrografia e dice dove va ogni pezzo di
  fiume): i numeri sono nel § 8.4 dello [studio](../design/idrografia.md#84-le-misure-degli-universi-nuovi-i8) e in
  `lab/idrografia/misure/nuovi.txt`. Da T752 la misura conta come case solo lotti, porte e pavimenti (un muro a secco delle Rovine non è
  una casa) e rifà il collaudo di `Kernel.crossed` su ogni luogo abitato: nessuno ha i varchi e le porte che i piedi non uniscono; un luogo
  vuoto diviso resta unito a nuoto, come la regola 10 dice (`tests/idrografia-luogo-diviso.test.ts`, il luogo −5,−5 delle colline).
- **Le reti del mondo leggono i fiumi come una rete del campo** (ADR-0390, [`reti-del-mondo.md`](reti-del-mondo.md)): `waterPart` dà i fronti
  d'acqua e i tratti di un luogo nel contratto di ogni rete (`NetFront`), `waterCrossings` i fronti che attraversano un confine, dove una
  sede passa su un ponte. Nei luoghi le sedi passano i fiumi sui ponti bassi (C8, ADR-0396), e i fiumi hanno le loro reti (I7, ADR-0397):
  la **riva** come sede di una rete del campo (`route: 'bank'`, il lungofiume e l'alzaia), i **posti della riva** (il mulino, il
  lavatoio, il pontile) e la **presa dei canali** al pelo della prima acqua che incontrano: [`reti-del-mondo.md`](reti-del-mondo.md#i-fiumi-e-le-reti).
- **Che cosa non c'è ancora**: un foglio su cui un luogo è posato non si rifà più. La
  valle è un gradino solo, la riva di un lago di pianura è a scalini. Un lago largo quanto `lakeArea` su un fondo del tutto piatto si
  prosciuga invece di restringersi. Il globo di un pianeta non mostra i fiumi. Il primo foglio ferma il mondo una volta (0,3 s nelle
  colline, 3-4 s nel rilievo vero).
- **Come si prova**: `tests/idrografia.test.ts` (mondi fatti apposta: premesse, conche, terre secche, muri, due fogli, fronti, il foglio
  letto senza fidarsi, il campione senza fidarsi di Lua), `tests/idrografia-colline.test.ts`, `-rilievo-vero`, `-arcipelago` (i criteri 14,
  15 e 17 su otto semi per natura, col generatore del seme; i controlli sono in `tests/idrografia-criteri.ts`, scritti fuori dal codice
  che fa il foglio); `tests/idrografia-corso.test.ts` (il corso sulle caselle, su mondi fatti apposta: nessuno spezzone e nessun livello
  che sale, i fronti, tre ordini, i salti sul dirupo, i laghi, le isole, i delta, i letti asciutti, due fogli, gli argini; i controlli in
  `tests/idrografia-corso-criteri.ts`), `tests/idrografia-mondo-colline.test.ts` e `-rilievo.test.ts` (nel kernel: un universo nuovo
  delle colline, un Far West, un arcipelago, tre ordini di caricamento, il foglio scritto e riletto, i programmi che non mangiano il
  fiume, il criterio 16, una Genesi dopo il mondo d'esempio, `world.hydro_at`), `tests/idrografia-mondo-fogli.test.ts` (i fogli dopo
  il primo nelle pause, chiesti prima del lato; lo specchio di un client sottile; un pianeta delle colline e uno gelato; gli aiuti in
  `tests/idrografia-mondo.ts`); `tests/idrografia-nomi-fogli.test.ts` (i nomi del secondo foglio e di uno lontano, gli stessi con lo stesso
  seme, il fiume che tiene il nome di monte, i fogli nominati quando la riserva cresce; nel browser `lab/banco/idrografia-nomi/`); `tests/idrografia-genesi.test.ts` (Genesi offline del Far West con letti asciutti e laghi salati,
  `keepHydro`, riserva e arricchimento `names:waters`, atlante, grafo, e NPC lungo il fiume che dice nome e sorgente);
  `tests/idrografia-regola10.test.ts` e `tests/rete-cascate.test.ts` (la regola 10 coi fiumi, I3); `tests/idrografia-visto.test.ts` (I4:
  un universo nato prima nelle colline e nel Far West, il visto com'era anche coi luoghi nuovi accanto, le acque vecchie che si incontrano
  coi fiumi nuovi sul bordo, il foglio salvato e riletto, niente senza l'elenco dei piani, il segno allo specchio);
  `tests/idrografia-corrente.test.ts` (I5: la corrente a valle e nei suoi tetti, controcorrente più piano, la barca che scende un fiume
  largo e nessuno scafo su un ruscello, con un `flow` le sorgenti al pelo, le cascate chiuse, le rapide aperte e la corrente dell'automa);
  `tests/idrografia-rigenera.test.ts` (I8: il foglio senza luoghi rifatto uguale, quello scritto male rifatto, quello con un luogo col
  segno tenuto con quello da cui prende i fiumi, un universo di prima che riceve il foglio col visto come muro e il visto com'era, il comando
  su un universo generato offline: un commit, il tag, nessun modello). Nel browser: `lab/banco/idrografia-corso/` (le schermate e come rifarle). La carta di un foglio:
  `npx vite-node lab/scripts/idrografia-foglio.ts -- --mondo collinare|vero|arcipelago [--tema western] [--seme N] [--foglio i,j]
  [--foto lab/idrografia/foto]`.
