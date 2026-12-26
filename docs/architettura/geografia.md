# Geografia

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **Geografia** (ADR-0023): biomi nel generatore (`s j o k n`), 21 ambienti nel seme (il porto da T443), nodo `stamp` di
  MarkovJunior, atlante di regioni e acque nominate (`world/atlas.json`: `regions` e `waters`, `AtlasWater`, `watersAt`, `waterSummary`, ADR-0373; ai client con `WATER_FIELDS`), direzioni note a NPC e Cartografo (`directionsFrom` con fiumi, sorgenti e laghi). Una regione nuova ha il centro su terra che si
  cammina (ADR-0355, `placeRegionOn` con `Kernel.onLand`): in un arcipelago sulle isole, nel vuoto sulle stazioni e sugli asteroidi.
- **I climi della bozza** (ADR-0261, T510, kernel 0.10.38): il generatore disegna quattro climi su grande scala (`CLIMATES`: `temperate`,
  `desert`, `jungle`, `frozen`, la neve `n` e la neve sulle cime); `universe.json → nature.climates` dice quelli che il mondo ammette
  (assente, tutti: il seme e un tema scritto a mano non cambiano), dalla sua ambientazione alla Genesi (il Far West, i Pirati e il
  Futuristico senza la neve; la giungla, il folto di ogni mondo, sempre), un pianeta i suoi (`Planet.climates`, `natureOfBand`: un pianeta
  ghiacciato `['frozen']`, il quadrato del suo centro di neve). Il generatore legge `world.nature().climates` (una copia, ADR-0435) e
  fa di un clima non ammesso il temperato o il primo ammesso; il kernel ha il pavimento (`offClimate`, `CLIMATE_CODES`: `n → g`,
  `j → t`) in `genDraft` e in `planetTile`. Un ambiente che scrive un codice di un clima non ammesso non si offre ai luoghi nuovi, la sua
  regione compresa (`offClimateWrites`, `environmentsFor`), e uno nuovo così torna al Cartografo col motivo (`climateErrors`: la Genesi,
  `createEnvironment`); alla Genesi `n` e `j` di un clima che non c'è sono «un altro terreno di questo mondo» (`baseCodesFor`). Gli
  universi di prima prendono i climi del loro tema senza chiamate né commit (`natureOfUniverse` in `readConfig`, `themeClimates`); ogni
  piano nuovo dice `climates: true` e uno che non lo dice si posa sulla bozza su cui è stato fatto, con tutti i climi (`genDraft(cx, cy,
  plan)`, `draftBefore`), così solo i luoghi nuovi cambiano. `lab/scripts/climi-bozze.ts` lo misura su un universo del disco.
  `tests/climi.test.ts`.
- **La natura nella bozza** (ADR-0288, T541, kernel 0.12.1): fino al kernel 0.14.53 `world.nature()` non era una `table` per `type`, e il generatore
  la controllava con `type(nature) == "table"`: non vedeva né il rilievo vero né l'arcipelago, e la bozza era quella dei colli in ogni
  mondo. Ora la legge con `is_data`: col rilievo vero (anche di un pianeta) la bozza dei luoghi nuovi ha la roccia nuda `k` dei massicci
  dove il rilievo sale (le cime fredde di neve dove il clima la ammette), in un arcipelago la terra dentro le isole del kernel è terra e non
  una laguna del mare del continente. `generate_relief` resta quello del continente (`relief_at` senza il ramo `islands`, che non girava;
  il kernel vi posa le isole con `islandRelief`), così il suolo dei luoghi pianificati non si muove. Ogni piano nuovo dice `nature: true`;
  uno che non lo dice, in un mondo del rilievo vero o in un arcipelago, si posa sulla bozza su cui è stato fatto (`draftOfBefore`,
  `draftBefore.nature`: `world.nature()` non vi dice il rilievo vero e dice il continente). L'impronta del seme non cambia.
  `tests/natura-generatore.test.ts`.
- **I timbri e gli ambienti per le strutture a 16** (ADR-0211, T407, kernel 0.9.1): ogni edificio che un timbro o un ambiente del seme
  disegna tiene la struttura per cui è tagliato, nei due versi, senza scendere né sporgere (`STAMP_SIZES` in `stamps.ts`: il tempio
  di 10 × 10 un'Enorme; casa (7-8), mastio del castello, caserma della fortezza (14 di lato), torre, piramide (7 × 9), sotterraneo (le
  stanze verso gli angoli), le due sale della caserma (14 × 7) una Grande; capanne e stalla del recinto una casetta; il borgo 7 × 7,
  la locanda 10 × 10 per un'Enorme, un lotto solo). A 16 i timbri **non si coprono** (`StampCut.claimed`: tutta la scatola di ognuno)
  né coprono o toccano gli edifici delle regole (`built`: i codici di muri, porte e pavimenti interni), un loro muro o recinto **non
  tocca il bordo** né le caselle ferme (un varco del luogo resta raggiunto attorno), e ogni ingresso sul loro bordo (porta, ponte, strada)
  dà su una casella raggiungibile, che poi resta loro; le case delle regole del borgo, della locanda e dei campi hanno **un anello di
  terreno libero** attorno (l'ingresso della regola più largo di una casella, `*` nell'uscita), così né un varco né la porta di un'altra
  casa restano chiusi (regola 10; il prompt del Cartografo lo insegna); il borgo le mette con `all` (al più quattro, mai addossate).
  Un mobile solido che non entra in nessuna casa del luogo sta accanto alla sua, fuori dai lotti, dove il controllo del posare lo ammette
  (`placeInside` con `spotFailure`), mai sulla casella del piano dentro i muri; un lotto rifatto al caricamento lascia com'erano le
  caselle che il piano ha cambiato (`edits`). **I piani di prima**: il kernel scrive
  `vpt: 16` su ogni piano che fa (`ChunkPlan.vpt`, Cartografo, blocco, riempitivo); un piano che non lo dice è di prima e i suoi timbri
  sono quelli di allora (`layout(…, { vpt: TILE })`, `patternAt20`), perché le sue modifiche, le cose e le forme dei lotti sono per
  casella. **Gli ambienti che un universo ha** restano suoi (`keepEnvironments` in `upgradeFromSeed`): un programma del seme cambiato
  non arriva dove l'universo ha già quell'ambiente, arrivano solo gli ambienti nuovi. `tests/stamp-lots.test.ts` lo afferma per ogni
  timbro e ambiente del seme.
- **Le regioni del master** (ADR-0201, T375, kernel 0.7.11; ADR-0188 § 5, D54.6): una regione dell'atlante con `master: true` l'ha dichiarata
  il master, e vince su quella del Cartografo dove copre un luogo (`regionAt`; fra le sue la più vicina, così un'isola è una regione piccola dentro
  la grande); non toglie il suo ambiente al resto del mondo (`environmentsFor`). `kind` dice che cosa fa ai luoghi nuovi: assente, li pianifica il
  Cartografo con l'ambiente della regione; `filler` (il **riempitivo**), il kernel li stende col programma dell'ambiente e il seme del luogo
  (`fillerPlan` in `develop`: nome e descrizione della regione, nessuna cosa, persona, runa o struttura chiesta, nessuna carta, il piano salvato),
  senza chiamate né battiti del mondo (`applyPlan`), fuori dalla quota e dalla pausa; `held` (la **trattenuta**), restano bozze (la pompa e
  `planAhead` li saltano) finché il master non la libera o la cambia. `roughness` (T474, ADR-0250) dice l'asprezza dei suoi luoghi nuovi
  per la regola 10 dei gradini (`regionRoughness`, mai una trattenuta), scritta nel loro piano (`#rete`). I luoghi già pianificati restano come sono. Le dichiara e le libera solo il
  master: `Kernel.declareRegion`, `releaseRegion`, controllate da `masterRegion` (`cleanText`, `metaBreak`, `MASTER_REGION_LIMITS`: raggio 0-8,
  centro entro 200, 32 regioni, nome 40 e descrizione 200 caratteri; un ambiente del mondo, facoltativo per `held`; mai sul primo luogo; un `id`
  cambia solo una regione del master), scritte dal kernel in `world/atlas.json` con un commit suo; sul filo il messaggio `region` (`declare` con
  `region`, `release` con `id`), col ritmo di `pace`, e il client sottile del master le manda da lì. Ai giocatori l'atlante coi campi di
  `REGION_FIELDS` e senza le trattenute (`playerFiles`). Nello studio: l'atlante dell'Ufficio dei luoghi (un clic sceglie un luogo, «Dichiara
  regione qui», le regioni del master con «Cambia» e «Libera», il riempitivo tinto e la trattenuta tratteggiata) e la Direzione («Dichiara regione»,
  «Regione qui» sui luoghi in coda, i luoghi trattenuti detti sul tavolo), con lo stesso modulo (`src/ui/regions.ts`). Nel sito la pagina della
  sessione fa le stesse cose senza entrare (ADR-0202, `#sito`).
- **Riepilogo geografia, strade, climi, timbri a 16 e regioni del master**: biomi, ambienti, timbri, atlante; le strade larghe (ADR-0271): dove la via del layout è una strada per il suo nome, nei piani col segno `streets` le strade sono larghe 2-4 caselle col marciapiede ai lati (`widenStreets` in `src/kernel/streets.ts`, `EnvironmentDef.street`), cambiano solo i codici del suolo che si cammina e la rete prende solo le strade di prima (`LayoutResult.widened`); i climi della bozza (`nature.climates` dall'ambientazione o dal pianeta, `Planet.climates`: il Far West, i Pirati e il Futuristico senza neve; il pavimento `offClimate` in `genDraft`, gli ambienti che li scrivono fuori dai luoghi nuovi, `offClimateWrites`; gli universi di prima dal tema, `natureOfUniverse`; i piani di prima con la loro bozza, `ChunkPlan.climates`; ADR-0261); i timbri e gli ambienti del seme tagliati per le strutture a 16 (ogni lotto tiene la sua struttura, `STAMP_SIZES`; un piano nuovo dice `vpt: 16`, uno di prima ha i timbri di prima; gli ambienti che un universo ha restano suoi, `keepEnvironments`; ADR-0211); le regioni del master (`master: true` vince su quella del Cartografo; `kind: filler`, il riempitivo, ripete un ambiente del mondo sui luoghi nuovi senza chiamate né carte, fuori dalla quota e dalla pausa; `kind: held`, la trattenuta, li lascia bozze finché non si libera; la gravità dei suoi luoghi, `gravity` 0,2-2, ADR-0226; l'asprezza dei suoi luoghi nuovi, `roughness`, scritta nel piano, ADR-0250; solo il master, `declareRegion`/`releaseRegion` e il messaggio `region`; ai giocatori l'atlante coi campi nominati e senza le trattenute; l'Ufficio dei luoghi e la Direzione, ADR-0201)
- **I timbri nei dati del seme** (ADR-0441, T779, kernel 0.14.60): le dieci forme non procedurali (`house`, `castle`, `fortress`, `tower`,
  `temple`, `pyramid`, `huts`, `pen`, `barracks`, `well`) vivono nel modulo di base `universe/modules/world.stamps/manifest.json` (`kind: "data"`,
  senza `origin`, campo `Manifest.stamps`), ciascuna nelle sue tre generazioni (30 voci: generazione dal metro come `rows` o `house` in cima alla
  voce, `at16` e `at20`); `dungeon`, `lair` e `harbour` restano procedure nel kernel. Le generazioni di prima (`vpt === TILE` e `vpt === 16`
  senza `metric`) si leggono sempre dal seme impacchettato (`SEED_STAMPS`, K4); i luoghi nuovi (`metric: true`) e le forme proprie dell'universo
  da `Content.stamps` (`Kernel.stampCatalog()`, con ripiego su `SEED_STAMPS` e guasto `seed:world.stamps` se il modulo manca o è guasto).
  Vale la regola degli ambienti (`keepEnvironments`, `mergeKeyed`, `PLACE_FIELDS` in `seeddrift.ts`): ciò che l'universo ha resta, dal seme
  arrivano solo le forme nuove. Il validatore (`stampsErrors`, `stampShapeErrors`, `STAMP_LIMITS`: al più 64 forme, griglie 1..16 × 1..16 di
  lettere-ruolo `W F D ~ B G R K X P E .`, `house` in 4..16, pavimenti interni `F` chiusi da muri/porte, edifici almeno 4 × 4 con porta,
  ogni porta raggiungibile dall'esterno per regola 10) controlla `Manifest.stamps` e le forme nuove `new_stamps` che il Cartografo può scrivere
  in `genesis.layouts` e `cartographer.environment` (insegnate in `cartographer.md`, riga `MANIFEST_FIELDS.stamps` nel Contratto).
  Parità verificata sulle sei copie (`lab/scripts/timbri-registra.ts`, 277 luoghi con timbro su 995 mappe: 0 differenze) e su 4 000 semi per
  generazione (`tests/world-stamps.test.ts`, `lab/scripts/confine-timbri.ts`).
- **I fiumi e i laghi della bozza** (T702, ADR-0376): dove la natura del mondo dice l'idrografia (`nature.hydro`, scritta dalla Genesi) il generatore non disegna più fiumi, stagni né oasi (`world.nature().hydro`), solo il mare e l'acqua della sua costa; il corso di ogni luogo lo posa il kernel dal foglio idrografico, come le isole (`courseDraft`), e il generatore lo legge casella per casella (`world.hydro_at`). Un universo nato prima, e un piano senza il segno `hydro`, hanno la bozza di prima → [`idrografia.md`](idrografia.md).
