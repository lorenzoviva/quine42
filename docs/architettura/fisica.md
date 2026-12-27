# La fisica rimodellabile e la natura del mondo

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **Le primitive della fisica sono dati** (ADR-0224, T437, kernel 0.10.0, contratto 0.10): ciò che un corpo fa su una casella e ciò di cui il
  mondo è fatto si leggono da `src/kernel/nature.ts`, sempre entro i tetti del kernel (regola 7). **Il modo di attraversare** (`TerrainDef.cross`,
  `crossingOf`): `walk` a piedi, `swim` a nuoto (solo un liquido), `none` per niente; `solid` resta ciò che non si cammina e tutto il codice
  che lo legge (layout di oggi, cose posate, NPC, vie, `world.free`) resta com'è, `cross` dice come si attraversa ciò che non si cammina. **Il
  passo** (`speed`) a piedi 0,3-1,5, a nuoto 0,2-0,6 (0,4 se non detto, `SWIM_PACE`); **la fatica** a nuoto (`fatigue`, 1-6, 3 se non detta);
  **la profondità** (`depth`, `shallow` o `deep`, solo dove si nuota); **l'aria** (`air`, vero se non detto). `terrainPhysics` le legge
  riparate, `terrainPhysicsErrors` è ciò che il validatore rifiuta di un manifest (un `cross` che contraddice `solid`, il nuoto fuori da un
  liquido, profondità e fatica dove non si nuota, il passo dell'acqua fuori dal suo intervallo).
- **L'acqua si nuota in ogni universo**: `w` (fiumi, laghi, stagni, fossati, `shallow`) e `o` (il mare, `deep`) sono `cross: swim` nei
  codici di base (`BASE_CODES`, `WATER_CODES`), nel seme e, con la migrazione `0.9 → 0.10` (`migrate0_10`), nei manifest di ogni universo; la
  lava del seme e ogni liquido che nessuno dice resta `none`. Il kernel 0.10.0 scavava ancora l'acqua e il corpo non nuotava; da T438
  (ADR-0225, kernel 0.10.1) il layout la conta come via solo per i piani col suo segno (`swim`, come `vpt`, ADR-0211), così i luoghi
  pianificati restano come sono. `tests/luoghi-campione.test.ts`
  fissa la bozza e il layout di tre luoghi del seme (la partenza con lo stagno, la costa a (5, -5), il mare aperto a (-7, 6): 0, 16 e 37
  caselle d'acqua scavate) e dice che cosa fare se cambiano.
- **Il layout che non scava l'acqua** (T438, ADR-0225): ogni piano che il kernel fa dice `swim: true` (`ChunkPlan.swim`: il piano del
  Cartografo, del blocco, del riempitivo); il suo layout (`LayoutOptions.swim`) attraversa le caselle che si nuotano nel flood della connessione e
  nel percorso più economico (a costo 1) e non le scava mai, un varco sull'acqua resta acqua, una sacca si misura da ciò che si cammina, e
  `reachable` resta ciò che si cammina (niente si posa sull'acqua). Da un'isola chiusa dagli scogli si scava la roccia fino all'acqua. Un piano
  senza segno tiene i sentieri che ha scavato. Il validatore e la stanza dei campioni provano i programmi col layout dei piani nuovi.
- **Il corpo che nuota** (T438, ADR-0225, `src/kernel/swim.ts`): la collisione del viandante è `bodyFree` (`world.free_real`, il salto,
  `stepWanderer` del server): le caselle che si nuotano lasciano entrare, l'acqua profonda no a chi porta più di metà della portata o una cosa
  sopra la testa (`SWIM_LOAD`, «Sei troppo carico per nuotare…» ogni 4 secondi, anche nello specchio); `free` resta l'acqua solida per NPC,
  cose e vie: gli NPC non nuotano. Il passo è la casella (`world.speed_at` → `terrainPhysics`), il server dà il passo del nuoto a chi ha
  intorno solo acqua (`paceOf`). La fatica e l'annegare sono del kernel (`swimmingTick`, ogni viandante, anche dei client): `fatigue − 1`
  volte l'energia di un secondo di cammino del seme (`WALK_ENERGY`), poi la salute (`DROWN_HEALTH`), e a zero `die('annegato')` col livello
  della morte; non gli dei, non chi è trasceso da solo. Il salto atterra sulla terra entro la sua portata o, se non c'è, nella prima acqua
  (`swimsAt`), ed esce dall'acqua sulla riva. A schermo il corpo è immerso fino al petto (`swimFloor`, `SWIM_SINK`) con le bracciate
  (`swimLimbs`), la camera ferma (`Wanderer.sunk`); gli altri viandanti nuotano a schermo dalle caselle dello specchio (`swimsAt`), senza campi
  sul filo. `tests/nuoto.test.ts`.
- **Il Fisico alla Genesi** (`genesis.physics`): lo schema dice `cross`, `speed`, `fatigue`, `depth` e `air` (sempre, anche fuori dai temi che contano il respiro, ADR-0332); su un tema scritto a mano (`PHYS_SCHEMA_CUSTOM`) il Fisico può proporre anche `gravity`, `oxygen`, `sky` e `day` entro `NATURE_ACCEPTS`; `toPalette` scrive ogni terreno con
  `physicsOf` dentro lo strato (muri, vegetazione e roccia mai, pavimenti e porte sempre, la terra a piedi o no, un altro liquido a nuoto o no) e i
  limiti; dei codici di base il Fisico dice solo il passo e la fatica dell'acqua; un passo fuori dall'intervallo del nuoto (l'1 del Cartografo) è
  quello dell'acqua. Ogni terreno di una tavolozza nuova dice `cross`. Dopo la Genesi un terreno cambia solo per mano del kernel: con le
  azioni imparate, e col Fisico a mondo acceso (sotto).
- **Il Fisico a mondo acceso** (T452, ADR-0235, kernel 0.10.11): il Referente porta al Fisico (l'incarico `physics`) una richiesta che cambia
  come i corpi vanno sul mondo, anche una regola che lo dice (una regola che cambia la fisica diventa un dato, ADR-0224); il Fisico risponde
  (`physics.reshape`, `src/kernel/agents/physicist.ts`, la manopola `studio`) coi terreni che cambiano e i soli campi che cambiano (`cross`,
  `speed`, `fatigue`, `depth`, `air`) e, se la richiesta lo dice, la gravità del mondo. Il kernel legge la risposta senza fidarsi e senza
  tagliarla (`src/kernel/reshape.ts`: `reshapedTerrain`, `reshapedGravity`): un valore fuori dai tetti o ciò che è fermo (lo strato di un
  terreno, come si attraversa e la profondità di un codice di base, il vuoto, l'aria dei codici di base, e della natura tutto tranne la
  gravità) si rifiuta col motivo. **La regola 10**: se un codice cambia come si attraversa (`crossingChanged`), `Kernel.crossingBreaks`
  guarda ogni luogo del mondo: un luogo caricato le cui caselle di adesso si dividerebbero (`walkGroups`, `splitBetween`) e un luogo
  pianificato, caricato o sul disco (`plannedChunks`), che il layout disporrebbe altrimenti (scaverebbe un sentiero dove il luogo era intero,
  o non ne scaverebbe uno che c'è: `laidWith`, la tavolozza di prova solo per quella chiamata); in un kernel del ramo del master lo chiede al
  mondo che rappresenta (`branchOf`). Ciò che il kernel rifiuta torna al Fisico una volta coi motivi; ciò che resta rifiutato non entra, i
  motivi vanno nella risposta del Referente e nelle mancanze. Accettato, un commit del Concilio: il manifest dei terreni (`councilMayWrite`) e
  la gravità in `universe.json` per mano del kernel (`writeCommanded`), che `keepNature` ora lascia passare (`keptNature`: la gravità da
  ciò che universe.json dice, il resto della natura dalla Genesi). In una partita di molti il master lo chiede sul suo ramo (il suo specchio
  prende i file del ramo come il server li ha scritti, `writeCommanded`), e pubblicato lo hanno il mondo e ogni client (`TILE_FIELDS`,
  `UNIVERSE_FIELDS`). Mai da Lua. `tests/fisico-acceso.test.ts`.
- **La natura del mondo** (`universe.json → nature`, `WorldNature`: `geography`, `sky`, `day`, `gravity`, `oxygen`, `relief`, `automata`, `planets`): la porta l'ambientazione
  (`WorldTheme.nature`: Far West, Pirati e Spazio portano `relief: 'true'`, i Pirati anche `geography: 'archipelago'`, lo Spazio porta `geography: 'void'`, `sky: 'stars'`, `day: 0`, `oxygen: true` e tre pianeti, ADR-0332; Medievale, Steampunk, Moderno e Futuristico restano collinari; un tema scritto a mano parte dalla natura di oggi e lascia al Fisico `gravity`, `oxygen`, `sky` e `day`), la scrive il kernel a ogni Genesi (`chooseNature`), il primo universe.json la fissa e uno dopo che dice altro torna
  com'era (`keepNature`, accanto a `keepGame`; la gravità e gli automi no: li rimodella il Fisico, T452, T482); `repairNature` accetta solo ciò che il kernel sa rendere vero (`NATURE_ACCEPTS`: il mondo
  di oggi, `continent`, `earth`, 600 secondi, gravità 1, niente respiro, rilievo `hills` omesso; in più la gravità 0,2-2, l'arcipelago, il vuoto, le stelle, il giorno di 120-3600 secondi o 0, il respiro, il rilievo vero `true` e gli automi), e il resto è `DEFAULT_NATURE`, che non cambia mai perché è la natura
  degli universi che non la dicono. Il task che rende vero un valore lo apre lì (l'arcipelago T441, il vuoto, le stelle e il giorno T445, il respiro
  T446, la gravità T447, il rilievo vero T475, gli automi T482) e lo dà alla sua ambientazione. Alla Genesi di un mondo col rilievo vero `baseCodesFor(true)` rende `k` roccia nuda camminabile (`layer: 'ground'`, `solid: false`, `cross: 'walk'`, senza modello di masso), mentre `r` resta masso solido. Pubblica: `nature` in `UNIVERSE_FIELDS`, i campi nuovi dei terreni in `TILE_FIELDS`
  (`src/session/files.ts`). Lua la legge con `world.nature()` (`Host.nature`, una copia a ogni chiamata), il kernel con `Kernel.nature()`.
- **La gravità** (ADR-0226, T447, kernel 0.10.2): `nature.gravity` da 0,2 a 2 (`NATURE_ACCEPTS`), letta da `gravityOf` (1 fuori). Il salto ha
  la stessa spinta (`leapOf`): altezza e portata scalano con 1/g ma **mai sotto quelle della terra**, perché `reachableStoreys` e i controlli
  dello Scultore verificano con `JUMP_UP` e `JUMP_FAR` (regola 10); la durata dell'arco con 1/g (0,32 s per 1/g più 0,08 s a casella); il
  kernel salta con `jumpUp()` e `jumpFar()`. Il passo appena (`gaitOf`: 1 sulla terra, 0,9 a 0,2), moltiplicato in `player.step`
  (`paceTick`), che `core.movement` e il ritmo del server (`paceOf`) leggono. Una **regione del master** ne dice una sua (`Region.gravity`,
  la riga «gravità» del modulo «Dichiara regione», controllata da `masterRegion`, mai su una trattenuta; `regionGravity`); `gravityAt(x, y)` è
  quella di un punto (la regione del master del luogo, o il mondo; il primo luogo è del mondo), `gravity()` quella del viandante che agisce
  (nella corona e nello studio la terra). In multigiocatore il salto è solo da soli; il client prevede il passo con la gravità del mondo, non
  con quella delle regioni del master che non vede, uno scarto entro la tolleranza del server. Nessuna ambientazione porta oggi una gravità
  diversa (l'asteroide e i pianeti: T445, T449); la pagina della campagna nel sito non ha ancora la riga (la rotta la accetta).
- **L'arcipelago** (ADR-0229, T441, kernel 0.10.5): `nature.geography: 'archipelago'`, portato dai Pirati. **Le isole sono del kernel**, dal solo
  seme (`src/kernel/islands.ts`): una per cella di `ISLAND_PITCH` (180 caselle, 10 luoghi), il centro scosso di al più 18 caselle, la riva una
  curva chiusa attorno al centro (`shoreAt`: raggio 16-40, mosso di al più un quinto; la partenza la più grande, centrata sulla prima casella).
  **Lo stretto più lungo** è `MAX_STRAIT` = 144 caselle (8 luoghi) d'acqua fra due rive, misurato sul corpo che nuota (`straitCost`): nel mare
  del seme 60 secondi e 17 di energia, nel più faticoso che il Fisico può scrivere con il passo più pesante di una gravità 77, sotto i 90 con cui
  si nasce. Fra due isole di celle vicine sugli assi, se l'acqua fra le rive lungo la retta dei centri è più lunga, **un isolotto** (raggio 5)
  a metà (`isletBetween`): così ogni isola è unita alle quattro vicine e dalla partenza si arriva a ogni isola (regola 10). Un isolotto non
  ridà energia (la ridanno cibo e letto), è un riposo dall'acqua. **La bozza**: il generatore del seme in un arcipelago non fa il suo mare
  (`world.nature()`), il kernel ci disegna sopra le isole (`islandDraft`, in `genDraft`): mare aperto `o`, due caselle d'acqua bassa `w`, due
  di spiaggia `s` (ogni riva un approdo), dentro la terra del generatore (il suo mare una laguna `w`); un generatore riscritto ha le isole lo
  stesso. **Le isole sono ferme**: solo il seme e la natura le decidono, mai l'atlante, il master o il Cartografo. **Il mare aperto senza
  chiamate**, in ogni mondo: un luogo la cui bozza è tutta acqua profonda che si nuota lo pianifica il kernel (`openSea`, `seaPlan`: «Mare
  aperto» nella lingua del mondo, `OPEN_SEA`; nessun ambiente, cosa, runa o carta), fuori dalla quota e dalla pausa come il riempitivo (non i modelli locali sopra un mondo che non è il loro, T433).
  **Il battesimo**: il primo luogo pianificato su un'isola (`islandOfPlace`, l'isola con più terra e spiaggia nel luogo) porta nella richiesta
  del Cartografo `island` e lo schema chiede nome e riga; il kernel li controlla (`cleanText`, `metaBreak`) e scrive nell'atlante una regione
  con `island` (l'id), il centro e la portata in luoghi (`islandPlaces`), l'ambiente del primo luogo, in un commit (`nameIsland`); i luoghi
  dopo ricevono il nome. Una regione d'isola non è una regione dei luoghi (`regionAt` la salta, `islandRegion` la trova) né toglie il suo
  ambiente al resto del mondo; `island` esce ai client nell'atlante (`REGION_FIELDS`). **Lua**: `world.region_at(x, y)` (la regione del luogo,
  mai una trattenuta, e l'id dell'isola sotto la casella; `Kernel.regionInfoAt`) e `world.islands(x, y, r)` (entro r ≤ 720 caselle, al più 32,
  i più vicini prima, col nome; `Kernel.islandsSeen`), copie. `tests/arcipelago.test.ts` (la misura, le coppie di 60 semi, la traversata
  sulle caselle di 5 × 5 celle, il kernel, Lua). Gli NPC restano sulla loro isola.
- **Porti, moli e secche** (ADR-0230, T443, kernel 0.10.6). **La secca** è una profondità dell'acqua (`depth: 'reef'`, `DEPTHS`): si nuota come
  ogni acqua (anche troppo carichi: non è profonda), **nessuno scafo vi galleggia** (`carries`): la nave che la tocca si ferma, il timoniere
  legge «Lo scafo tocca la secca e si ferma.» (`onReef`, `VEHICLE_WORDS.aground`, `vehicle:bumped` con `reef: true`). Il Fisico la dice di un
  liquido alla Genesi (`genesis.physics`); il seme ha il terreno `y` «secca» (id `reef`) e il molo `i` (id `pier`, un `floor` senza tetto).
  **Il timbro `harbour`** (`stamps.ts`) non è un disegno: da una riva che si cammina per due caselle (`StampCut.ground`, `stampGround`: come
  si attraversa ogni codice, dal layout) un molo dritto di caselle `pier` sopra l'acqua che si nuota, finché `PIER_INTO_DEEP` (2) sue caselle
  stanno nell'acqua profonda, al più `MAX_PIER` (8); dove l'acqua è bassa fino in fondo, un molo corto di `SHALLOW_PIER` (3) che non la
  attraversa; prima le rive da cui l'acqua profonda si raggiunge, il molo più corto, poi il seme. **La garanzia** (`pierTouches`): la testa
  tocca l'acqua profonda dove l'ha raggiunta, l'acqua comunque; se no il kernel allunga il molo di una casella, e una riva dove nemmeno così
  la tocca non si prende. Mai sul bordo né su ciò che un altro timbro ha preso (molo, radice e la casella dietro restano presi); al largo della
  testa, a tre o più caselle dalla sua linea e mai accanto al molo, due o tre secche dove il mondo ha un terreno di secca (ruolo `reef`; `pier`:
  un terreno che si cammina chiamato molo, altrimenti il ponte). Senza riva non disegna niente. Il rilievo mette il molo due livelli sopra il
  mare (la terra scende verso l'acqua di due livelli a casella): nel browser 0,75 contro 1,06 del ponte della barca a vela del seme, più di un
  gradino, e dalla testa del molo si sale a bordo con un salto. **Il ponte di una nave si raggiunge dall'imbarco** (`cellarGround`): i piani
  delle colonne dell'area `boarding` sono raggiunti come quelli a gradini dall'acqua (prima il ponte del generico, 9 voxel sopra la linea, era
  tutto «dove non si sta»).
  **L'ambiente «Porto»** del seme (`harbour`: il molo, due case, le strade dalle porte al molo) è senza epoca (`TIMELESS_LAYOUTS`), mai una
  regione dell'atlante. **Il Cartografo**: alla Genesi di un arcipelago gli ambienti delle rive (`ARCHIPELAGO_ENVIRONMENTS`), nel prompt delle
  terre le tavole dei moli e una secca, nel piano di un luogo d'isola che un porto va solo dove c'è il mare (`SHORE_LINE`, fino a T668; da ADR-0352 lo decide il compositore: un ambiente col timbro `harbour` solo dove il luogo ha una costa, `ComposeInput.coast`, sei volte su dieci fuori dalle regioni, e il veicolo all'ormeggio una volta su due); i modelli locali
  scelgono il porto solo sulla riva di un'isola, a parte (`HARBOUR` in `mock.ts`). `tests/porti.test.ts`.
  **La Genesi offline dei Pirati** (T540, kernel 0.10.36): con i modelli locali un arcipelago ha nella palette il molo `i` e la secca `y` del
  seme (`ISLAND_TERRAINS`, il Fisico locale dà alla secca `depth: reef`) e tra le prime cose un forziere da nave e una barca a remi
  (`ISLAND_CAST`, la barca con `vehicle` sull'acqua); il piano di un luogo col fondale vi affonda la cassa del catalogo (quella del seme o una
  che si chiama cassa, forziere, baule: `CHEST_RE`; offline un forziere, `obj.forziere`, perché `obj.cassa` era la cassa del seme prima di
  T307b e la migrazione dei piani la riscriverebbe in `obj.chest`) con `where: 'underwater'`, e la barca le passa sopra (`underKeel`); la geografia arriva ai modelli locali nei dati della Genesi
  (`data.geography`, mai nel prompt). Gli altri temi e il seme restano come erano. `tests/pirati-offline.test.ts`.
- **Il vuoto, il cielo, il giorno** (ADR-0233, T445, kernel 0.10.9). **Il vuoto** è un terreno del kernel: il codice `~` (`VOID_CODE`), lo
  strato `void` (`voidTerrain` nella lingua del mondo, `isVoid`), che il kernel aggiunge alla palette solo in un mondo con
  `nature.geography: 'void'` (`paletteOf`, anche in `chooseNature`), sopra un terreno del generatore con lo stesso codice; la Genesi rifiuta `~`
  (`terrainErrors`), un manifest non può dire lo strato. `crossingOf` lo dà `none` qualunque cosa dica, `terrainPhysics` senz'aria; è solido e
  non è un liquido, quindi il corpo si ferma al bordo e il salto non lo passa (`airFree`); non è tra le caselle raggiungibili, quindi niente vi
  si posa; `setTile` non vi scrive e non lo scrive (effetti, incantesimi, `world.set_tile`); l'automa dell'acqua non lo carica
  (`WaterWorld.loaded`); un lotto di un blocco non lo copre (`blockFree`). **Le terre** sono il reticolo delle isole (`islandOf(…, 'void')`, gli
  stessi centri): la partenza una stazione grande quanto l'isola della partenza, una terra su tre un asteroide (`ASTEROID_ONE_IN`, raggio
  10-24), le altre stazioni (bordo a superellisse, `shoreAt`); niente isolotti. **La bozza** (`voidDraft`): fuori il vuoto (anche l'acqua bassa
  di un'isola), nella stazione il sentiero `p`, nell'asteroide ciò che il generatore ha disegnato senza prato, alberi né acqua (`s`, `r`, `n`).
  **Il layout** (`layout.ts`): `carvePath` salta il vuoto, un varco sul vuoto resta vuoto e non è da raggiungere, dopo il programma ogni
  casella torna alla bozza se il programma ha scritto sul vuoto o l'ha scritto; senza varchi sulla terra si parte dalla terra più vicina al
  mezzo (`landNearMiddle`); i varchi del kernel per un mondo del vuoto sono `voidGates` (dal varco dell'hash la prima casella lungo il lato
  che è terra dalle due parti, uguale per i due luoghi), passati come `opts.gates` da `layoutOf`, che salta anche i ritocchi (`edits`) sul
  vuoto. **Il vuoto costa zero**: un luogo tutto vuoto (`allVoid`) lo pianifica il kernel come il mare aperto (`seaPlan(true)`, `OPEN_VOID`).
  Il Cartografo battezzava la stazione o l'asteroide col suo primo luogo (fino a T668; da ADR-0352 il nome viene dalla riserva dei nomi, genere `island`, e senza la terra resta senza nome; `islandUnder` con `body`, `VOID_LINE` al posto di `SHORE_LINE`, i nomi offline in
  `mock.ts`); `world.region_at` e `world.islands` (con `body`) leggono le terre del vuoto. **Il cielo di stelle** (`nature.sky: 'stars'`,
  `src/render/stars.ts`, `Stars`): sfondo e nebbia `STAR_SKY`, una sfera di 1800 stelle alla camera e un campo periodico sotto il piano
  (120 caselle, 4 × 4) che scorre con il tappeto e la camera al 40 % (`FIELD_PARALLAX`), `fog: false`, mai con la corona; `terrain.ts` non
  disegna le caselle del vuoto e dà alla terra accanto un fianco di `VOID_SLAB` (0,9) più scuro. **Il giorno** (`nature.day`, 120-3600 o 0):
  `Kernel.daySeconds()` (`clockDay`) per `day()`, la fase delle routine (`dayPhase`) e il suono; `daylight()` con la luce ferma (`STILL_DAY`,
  `stillLight`) è 1 e l'orologio tiene i 600 secondi della terra. **Lo Spazio porta il vuoto** (ADR-0332, T450): l'ambientazione `'space'` porta
  `void`, `stars`, `day: 0`, `oxygen: true`, `relief: 'true'` e tre pianeti; `VOID_BIBLE`, `VOID_TERRAINS` e `VOID_ENVIRONMENTS` guidano Genesi
  e Cartografo, `sampleDrafts` campiona stazioni, asteroidi e pianeti, `drawAtlas` battezza i pianeti e, fino a T668 (ADR-0352: i luoghi di un pianeta li compone il kernel), `PlanContext.planet` diceva al Cartografo
  su quale pianeta sta il luogo.
  **Il mondo del vuoto è piano** (T448, ADR-0234: `flatRelief`, il rilievo dove ogni casella è al livello 0): una capsula agganciata a ogni bordo
  ha il ponte un gradino sopra la terra. `tests/vuoto.test.ts`, `tests/spazio-concilio.test.ts`.
- **L'aria e l'ossigeno** (ADR-0238, T446, kernel 0.10.14). **L'aria** è una proprietà di caselle, luoghi e veicoli, mai un gas
  (`src/kernel/air.ts`): `Kernel.airAt(x, y, z)` la dice in un punto del tappeto, dalla prima fonte che parla (`airOf`): il ponte di un
  veicolo che la tiene (`vehicle.air`, vero se non detto per `medium: void`: la capsula; un ponte aperto ha l'aria della casella sotto), poi il
  terreno senz'aria (`air: false`, il vuoto sempre), una regione del master che la dice (`Region.air`, vero o falso, mai una trattenuta,
  `regionAir`; la riga «aria» del modulo «Dichiara regione», solo dove il mondo conta il respiro), l'ambiente del luogo che dice
  `air: false` (il validatore rifiuta altro), il corpo del vuoto (un asteroide no, una stazione sì); altrove c'è. Lua la legge con
  `world.air_at(x, y)` (vero o falso, anche dove il respiro non conta: una fiamma che non si accende, un mantice che non serve). **Il respiro** (`nature.oxygen`, aperto
  in `NATURE_ACCEPTS` e portato dall'ambientazione Spazio, ADR-0332, o scelto dal Fisico su un tema su misura): solo allora il kernel dà ai bisogni `oxygen` (0-100, pieno se manca) e
  lo fa lui, non `sys.needs` (`breathingTick` dopo il nuoto, ogni viandante, anche dei client): fuori dall'aria cala di `OXYGEN_DRAIN`
  (100 in due minuti), dieci volte più piano con una tuta indossata (`bonus.breath`, il più grande di ciò che si indossa, 1-10,
  `breathOf`), nell'aria risale di `OXYGEN_REFILL` (in cinque secondi); a zero la salute (`ASPHYXIA_HEALTH`) e `die('asfissia')` col
  livello della morte; non gli dei, non chi è trasceso, non chi sta già morendo; nella corona e nello studio si respira. Il mondo lo dice
  una volta a ogni cambio (`NO_AIR`, `AIR_AGAIN`). La rinascita, gli dei e chi è trasceso hanno l'ossigeno pieno. **La bombola** è un
  oggetto con `effects.oxygen` (il Narratore fino a 100, `toItemDef`; la bombola dei reami di T278): `core.items` lo fa respirare qualunque
  sia la categoria («Respiri: …»); l'effetto `needs` accetta `oxygen` (±40, «ossigeno +N», anche in `EFFECTS_GUIDE` e `ACTION_FIELDS`), che `core.effects` cambia solo dove c'è.
  **Il Concilio**: `air: false` è sempre negli schemi di `genesis.physics`, `genesis.layouts` e `cartographer.environment` (ADR-0332, utilizzabile in ogni mondo per pozzi allagati, caverne tossiche o grate esterne); dove il mondo conta il respiro, `itemPack` e `genesis.cast` chiedono anche bombole e tute. L'HUD mostra la barra «ossigeno» solo se i bisogni la hanno; i bisogni vanno al client come prima. Il fiato
  sott'acqua è l'immersione (T481, ADR-0323, in ogni mondo: → [`rilievo.md`](rilievo.md)); le falle e l'aria che si svuota da una stanza sono dopo. `tests/aria.test.ts`.
- **La fisica rimodellabile e la natura del mondo** (ADR-0224, contratto 0.10): le primitive del corpo e del terreno come dati entro i tetti del kernel, lette da `src/kernel/nature.ts` (il modo di attraversare `cross`: `walk`, `swim`, `none`, con `solid` che resta ciò che non si cammina; il passo a piedi 0,3-1,5 e a nuoto 0,2-0,6; la fatica a nuoto 1-6; la profondità `shallow|deep`; l'aria), scritte dal Fisico alla Genesi (`physicsOf` nello strato: muri, alberi e rocce mai, pavimenti e porte sempre, `w` e `o` a nuoto in ogni universo, la lava no) e mai da Lua; `universe.json → nature` (geografia, cielo, giorno, gravità, respiro) dall'ambientazione, fissata alla Genesi come la partita (`keepNature`, `chooseNature`) tranne la gravità; a mondo acceso il Fisico rimodella i terreni e la gravità su richiesta del Referente, entro i tetti, con la regola 10 misurata sui luoghi del mondo (`reshapePhysics`, `crossingBreaks`, `keptNature`, ADR-0235, `tests/fisico-acceso.test.ts`), riparata a ciò che il kernel sa fare (`NATURE_ACCEPTS`: il mondo di oggi, la gravità 0,2-2, l'arcipelago dei Pirati, il vuoto, le stelle e il giorno, 120-3600 s o 0, il respiro), pubblica, `world.nature()`; la gravità (ADR-0226, `gravityOf`): il salto con la stessa spinta, alto, lontano e lento con 1/g ma mai sotto quello della terra con cui il kernel verifica ciò che si raggiunge (`leapOf`, `jumpUp()`, `jumpFar()`), anche dentro e fuori dall'acqua, il passo appena (`gaitOf`, in `player.step`, anche a nuoto), quella del mondo o di una regione del master che la dice (`Region.gravity`, `regionGravity`, `gravityAt`; mai una trattenuta; nella corona la terra)
- **Corpo che nuota e layout non scavato sull'acqua**: il corpo che nuota e il layout che non scava l'acqua (ADR-0225, T438): ogni piano nuovo dice `swim: true` e il suo layout attraversa l'acqua che si nuota senza scavarla mai (`reachable` resta ciò che si cammina), un piano senza segno resta scavato; il corpo del viandante ha la sua collisione (`bodyFree`: `world.free_real`, il salto, il passo del server), gli NPC e le cose restano a `free` e non nuotano; l'acqua profonda no a chi porta più di metà della portata o una cosa sopra la testa; il passo della casella, la fatica e l'annegare del kernel (`src/kernel/swim.ts`, `swimmingTick`, la causa `annegato` col livello della morte), il server dà il passo del nuoto in mare aperto (`paceOf`); il salto dentro e fuori; immerso fino al petto a schermo, senza campi sul filo (`swimsAt`); `tests/luoghi-campione.test.ts` fissa bozza e layout di tre luoghi del seme, `tests/nuoto.test.ts` il nuoto, `tests/gravity.test.ts` la gravità
- **Arcipelago, porti, moli e secche**: l'arcipelago (ADR-0229, T441): le isole del kernel dal solo seme, una per cella di 10 luoghi, ferme (`src/kernel/islands.ts`: `islandOf`, `islandDraft` sopra la bozza del generatore, mare, acqua bassa e spiaggia), lo stretto più lungo e l'isolotto a metà (`MAX_STRAIT`, `isletBetween`, `straitCost`), il mare aperto pianificato dal kernel senza chiamate in ogni mondo (`seaPlan`), il Cartografo che battezza l'isola col primo luogo (`Region.island`, che `regionAt` salta), `world.region_at`, `world.islands`; `tests/arcipelago.test.ts`; porti, moli e secche (ADR-0230, T443): la secca è una profondità dell'acqua (`depth: reef`: si nuota, nessuno scafo vi galleggia, `carries`, «tocca la secca»), il seme ha il molo `i` e la secca `y`, il timbro `harbour` posa un molo dritto da una riva che si cammina fin dentro l'acqua profonda (`PIER_INTO_DEEP`, `MAX_PIER`; in un lago corto, `SHALLOW_PIER`) con la testa che tocca l'acqua (`pierTouches`: allungato di una casella, o la riva non si prende) e due o tre secche al largo; il ponte di una nave raggiunto dall'imbarco (`cellarGround`), dalla testa del molo vi si salta; l'ambiente «Porto» del seme, senza epoca; `tests/porti.test.ts`
- **Vuoto, cielo di stelle e giorno della natura**: il vuoto, il cielo, il giorno (ADR-0233, T445): il vuoto è un terreno del kernel (`VOID_CODE` `~`, lo strato `void`, `voidTerrain`, `isVoid`), aggiunto solo alla palette di un mondo del vuoto (`paletteOf`), mai di un manifest né della Genesi; non si cammina, non si nuota, il salto non lo passa, senz'aria, niente vi si posa, `setTile` non vi scrive né lo apre, l'acqua non vi scorre, nessun lotto lo copre; stazioni (superellisse) e asteroidi (una terra su tre) sul reticolo delle isole, senza isolotti (`voidDraft`: il pavimento `p` della stazione, polvere, roccia e ghiaccio dell'asteroide), i varchi dove la terra continua dalle due parti (`voidGates`), il layout che non scava il vuoto, non vi fa varchi e non lascia che un programma lo tocchi, il luogo tutto vuoto pianificato dal kernel senza chiamate (`OPEN_VOID`), la stazione o l'asteroide battezzati dalla riserva dei nomi (`body`; fino a T668 dal Cartografo, ADR-0352); il cielo di stelle (`nature.sky: stars`, `src/render/stars.ts`: la sfera che segue la camera e il campo sotto il pavimento con la parallasse, mai con la corona), sul vuoto niente suolo e il bordo una lastra (`VOID_SLAB`); il giorno della natura (`Kernel.daySeconds`, `clockDay`; a 0 la luce ferma, sempre giorno, con l'orologio della terra per le routine); il mondo del vuoto è piano (`flatRelief`, ADR-0234); l'ambientazione Spazio porta vuoto, stelle, luce ferma, respiro e tre pianeti (ADR-0332); `tests/vuoto.test.ts`, `tests/spazio-concilio.test.ts`
- **Aria e ossigeno**: l'aria e l'ossigeno (ADR-0238, T446; esteso da ADR-0332, T450): l'aria è di caselle, luoghi e veicoli, mai un gas (`src/kernel/air.ts`, `Kernel.airAt`, `airOf`: il ponte di un veicolo che la tiene, `vehicle.air`, la capsula sì; il terreno senz'aria, il vuoto mai; la regione del master, `Region.air`; l'ambiente che dice `air: false`; un asteroide no), `world.air_at`; dove il mondo conta il respiro (`nature.oxygen`, portato dallo Spazio o scelto dal Fisico su temi su misura) il kernel dà ai bisogni `oxygen` e lo fa lui, non `sys.needs` (`breathingTick`: 100 in due minuti fuori dall'aria, dieci volte più piano con una tuta, `bonus.breath`; risale nell'aria; a zero `asfissia`, una morte della partita), la bombola è un oggetto con `effects.oxygen`, l'HUD ha la barra solo allora; `air: false` è sempre aperto negli schemi del Fisico e del Cartografo (anche fuori dallo Spazio); `tests/aria.test.ts`

## Il tempo che fa

Pioggia, neve, nebbia, polvere e cenere sono di un sistema del seme, `universe/modules/sys.weather/` (T813, [ADR-0455](../adr/0455-il-tempo-che-fa-e-un-modulo-del-seme.md)); il kernel le mostra e le fa sentire
([atmosfera](contratto.md#latmosfera-chiesta-da-un-modulo), [suoni](contratto.md#i-suoni-e-gli-effetti)) e non sa chi le chiede. Solo aspetto: nessuno rallenta e nessuna casella cambia.

- **I numeri** sono nel componente `weather` del manifest, e chi guida il mondo li riscrive (valgono subito): `hours` quanto dura uno spazio di tempo e `turn` quanto ci mette a venire e ad andarsene, in ore
  di 24 al giorno; `fair` quanti spazi di sereno alla nascita del mondo; `apart` quanto una regione va per conto suo; `climates` (i terreni che dicono un clima, `codes` e `share`, e le probabilità di ogni
  tempo, `odds`); `kinds` (il cielo, ciò che cade, da `least` a `most`, la nebbia, la tinta, il colore al suolo, il suono); `heavy` da dove il cielo è di tempesta, `shelter` da dove la gente si ripara;
  `few` sotto quale parte dei luoghi in vista un clima non conta (conta sempre dove sta un viandante); `lands` quante terre insieme, `every` ogni quanti secondi si guarda, `beat` ogni quanti si risente.
- **Che tempo fa** (`M.look`): una funzione del giorno, dell'ora e del seme, senza stato e senza orologio. Lo spazio di tempo in corso ha un tipo e una forza estratti con `world.draw`; il fronte è comune a tutte
  le terre, quindi due regioni vicine hanno quasi sempre lo stesso cielo. Prima le nuvole, poi ciò che cade, in passi di un ventesimo. La neve e la cenere si posano mentre cadono e se ne vanno negli
  spazi dopo.
- **Che clima ha un luogo** (`M.climate_at`): i codici del terreno in 25 punti, quando il luogo si carica (`place:loaded`), entro i climi della natura. Una terra (una regione, o tutto ciò che sta fra le
  regioni) ha il tempo che ogni clima in vista ammette: temperato e neve insieme non danno né pioggia né neve finché la neve non è un quarto dei luoghi, poi nevica. Un clima di pochi luoghi lontani non conta;
  dove sta un viandante conta sempre, e ciò che cade se ne va in qualche secondo invece di sparire (`ease`).
- **Mai** fra le stelle né dove manca l'aria; sotto terra niente cade, si sente o si sa.
- **Entro i tetti**: una terra a tick, al più sei terre e quattro chiavi l'una (24 richieste per modulo); si chiede solo ciò che cambia, e una terra non più in vista restituisce ciò che aveva chiesto.
- **Per gli altri moduli**: `weather_here` sul viandante (`kind`, `amount`: che tempo ha addosso) e `weather_now` sul sistema (`places`, `lands`, con `hard` dove viene giù forte), che `sys.work` legge per
  mandare a casa chi starebbe solo in piazza (→ [`societa.md`](societa.md)).
- **Chi abita lo sa**: `Kernel.weatherAt` e `weatherWords` (`src/kernel/ambient.ts`) dicono ciò che sta in piedi su un punto, qualunque modulo l'abbia chiesto; una riga in `npc.reply` e in `npc.dialogue`.
- **Che cosa non fa**: chi non ha un mestiere a programma resta fuori (la sua giornata è del kernel); un mondo che ha dato a `s` o a `n` un altro terreno si corregge nei `codes`; se un altro modulo chiede
  un tempo per la stessa regione vince l'ultimo che ha chiesto, e `sys.weather` chiede quando il suo cambia. Test: `tests/tempo-che-fa.test.ts`; a schermo, [`docs/catture/T813`](../catture/T813/README.md).
