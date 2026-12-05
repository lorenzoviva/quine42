# I pianeti e il viaggio

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **Fasce lontane dello stesso piano** (ADR-0236, T449, la via C1 di D64; `src/kernel/planets.ts`): il pianeta k è la striscia di luoghi attorno a
  (k · `planetPitch`, 0), 2^20 caselle in luoghi interi (`PLANET_SPAN`, 58 254 luoghi a 18 caselle); la fascia 0 è l'orbita (il vuoto, le stazioni,
  gli asteroidi) e ogni mondo senza pianeti (`bandOfPlace`, `bandOfTile`, `Kernel.bandOf`, `bandAt`). Nessun campo nuovo su disco né sul filo per
  la fascia: si ricava dalla coordinata; un universo di oggi non ha pianeti.
- **I pianeti della natura** (`universe.json → nature.planets`, `Planet`, `repairPlanets` in `nature.ts`): solo con `geography: void`, al più
  `MAX_PLANETS` (8); `name` (una riga), `seed` (`planetSeed`: del mondo e della fascia se manca), `geography` (`continent`), `sky`, `day`, `gravity`,
  `sea` (0-24 livelli); fissati alla Genesi con la natura. `natureOfBand` e `Kernel.natureAt`: il cielo, il giorno e la gravità del pianeta; la
  gravità di un punto (`gravityAt`), la luce (`daylight(x)`), `world.nature()` (la fascia del luogo che il generatore disegna, `draftBand`, o del
  viandante che agisce; mai l'elenco). Le destinazioni con i nomi (`destinations`; un pianeta senza nome col suo nome comune nella lingua del mondo, `planetCalled`: «il secondo pianeta»; l'orbita «l'orbita»). Il kernel non conia più nomi a sillabe (ADR-0346, T662: il filtro dei nomi coniati di T462, `coined.ts`, se n'è andato con loro); il nome proprio di un pianeta lo dà la Genesi, o più avanti l'arricchimento della libreria.
- **La terra, il rilievo, il mare**: `genDraft` chiama `generate_chunk` con il luogo nelle coordinate del pianeta (`planetLocal`) e il suo seme;
  niente reticolo del kernel su un pianeta (`lattice(cx)`), i varchi del vuoto solo nell'orbita. `BandedRelief` (`relief.ts`): l'orbita col suo
  rilievo (piatto nel vuoto), ogni pianeta le sue colline dal suo seme lette nelle sue coordinate e alzate perché il suo mare (`sea` o quello del suo
  rilievo) stia al livello del mare del mondo; fatto la prima volta che serve (~350 ms), il renderer lo fa nelle pause.
- **Lo spazioporto** (`PAD`, `planetDock`, `padTiles`): la piazzola nel primo luogo del pianeta (la capsula di 2,5 × 4, la prua a nord, il portello
  sulla casella (1, 4)); `docksOf` la dà come un approdo del vuoto, `dockApron` tiene camminate le sue caselle, `placementsOf` non vi posa niente,
  `dockCapsules` vi mette la capsula (regola 10).
- **Il viaggio** (`travelTo`, `transitTick`, `jumpVehicle`, `landingOf`): «Rotta per …» (`travel:<fascia>`) nel menu di chi tiene i comandi di un
  veicolo del vuoto, per ogni corpo che non è quello dov'è; rifiutata se l'approdo ha un altro veicolo che non è una capsula ferma e vuota. Lo stato
  `transit` del componente `vehicle` (`from`, `to`, `t`, `total`, `jumped`; `saneTransit`, anche sul filo in `vehicleSeen` e `readVehicleView`,
  copiato dallo specchio). 16 s (`TRAVEL_SECONDS`): il veicolo non guida, «Esci» risponde «Siete in viaggio», nessuno sale. A metà (`TRAVEL_JUMP`) il
  veicolo va all'approdo della destinazione col suo verso, chi è a bordo allo stesso posto del ponte spostando lo scorrimento del tappeto (mai la
  posizione nel cerchio: la corona non se ne accorge), i piedi alzati quanto il suolo, ciò che vi giace con lui; la capsula ferma all'approdo gli
  lascia il posto; `wanderer:pushed` ai client. Alla fine l'ancora e «Siete arrivati: …». Il bus dice `vehicle:travel`, `vehicle:jumped`,
  `vehicle:arrived`. Lua non ha un'API del viaggio.
- **A schermo** (`Renderer.voyageNow`, `transitView`): fino al salto il corpo lasciato, dopo quello raggiunto; il veicolo e chi è a bordo
  (`carriedOn`) in un gruppo alzato della quota (`Entities.aloft`, `Wanderer.aloft`), da 0 a `GLOBE_TOP` raggi del globo (360 caselle,
  `ORBIT_TOP`, per l'orbita) e giù, esponenziale (`altitudeAt`); la camera li tiene senza inseguirli, il piano lontano e la nebbia seguono la quota;
  sopra un pianeta oltre `PLACES_BELOW` (160) il resto del mondo si nasconde.
- **I livelli di dettaglio** (`PlanetLod` in `planets.ts`, `Planets` in `src/render/planet.ts`): sedici livelli di 32 × 32 celle centrate sul
  centro del pianeta, da 32 768 caselle alla casella (`lodCell`, `lodPoint`); il codice di ogni cella dal generatore (`Kernel.planetTile`: una casella
  col seme del pianeta, senza toccare `seedLua` né i guasti; ~0,18 ms nel browser). Si riempiono dal più grosso nelle pause (5 ms ogni 40, 14 in
  viaggio, il pianeta del viaggio per primo) e si tengono nel `localStorage` (`quine:pianeta:v<LOD_VERSION>:<planetSignature>`). Ogni livello è una
  mesh di voxel sul globo (`levelGeometry`, `globePoint`: mappa azimutale equidistante, raggio `GLOBE_RADIUS`, l'equatore lungo la fascia; le
  altezze da `cellHeight` e dal rilievo dove la cella è di poche caselle), al più `KEPT` (10) mesh sulla GPU.
- **Il passaggio fra i livelli**: il voluto ha celle di circa nove pixel (`lodWanted`); il più fine entra a retino complementare (`ditherAt` dello
  schermo: `uShow`, il quadrato `uInner` che il più grosso gli lascia con `uInnerShow`), i più grossi fino a cinque sotto; sotto `PLACES_BELOW` il
  rettangolo dei luoghi caricati della fascia è un buco dei livelli (`uHole`). Da lontano il globo gira attorno al veicolo verso dove guarda la
  camera e torna sotto di lui da R/30 in giù. Il globo e le sue stelle (`Stars.around`) nel passaggio prima del mondo (`Bloom.background`), la
  camera del mondo coi piani dalla quota; il mondo sopra senza sfondo, con la profondità pulita; i programmi fatti prima del viaggio
  (`Planets.warm`). `window.view.planetStats()`: livelli pronti, mesh, triangoli, byte, celle campionate.
- **L'origine mobile**: `Builder.geometry(origin)` e `FoamBuilder.geometry(origin)` (i vertici relativi all'angolo del luogo, il gruppo lì), le
  istanze relative; `buildCut` relativo alla sua casella; `U.cutOff` la frazione dello scorrimento e `U.cutTile` relativa alla parte intera; le
  onde dall'attributo `seaPhase` (`swellPhases`, in doppia precisione) e la schiuma da `foamPhase`; la scia relativa al primo sbuffo.
- **Le misure** (`lab/scripts/misura-frame.mjs --viaggio <universo>`): sono nell'ADR-0236; i long task del viaggio cadono dopo il salto, quando
  arrivano i luoghi nuovi del pianeta, come in un caricamento a freddo.
- **I complessi nel globo** (ADR-0307, T597): `Kernel.planetComplexAt(k, x, y)` dice, per il punto che una cella campiona, la massa che il luogo
  ha (il piano di un luogo pianificato e caricato) o avrebbe (il primo tiro di `askComplex`, `complexDrawn`, puro, su una parte `GLOBE_SETTLED`
  dei luoghi, coi pesi del primo quartiere del pianeta): i piani, l'altezza di un piano, il colore del muro della tipologia più pesata.
  `levelGeometry` alza la cella sopra il suo suolo (`complexRise`: fino a `COMPLEX_NEAR` caselle quanto il complesso è alto, oltre un gradino
  sopra la roccia) col colore del muro. Solo disegno: fuori dalla cache dei livelli e dal filo.
- **I pianeti nella Genesi e nel Concilio** (ADR-0332, T450): l'ambientazione Spazio porta tre pianeti (senza nome fisso); `drawAtlas` (`genesis.atlas`) li battezza (controllati con `cleanText` e `metaBreak`, scritti dal kernel in `universe.json → nature.planets`); `Council.context` (`natureSummary`) li elenca agli agenti e, fino a T668, `makePlan` passava `PlanContext.planet` (`planetLine`) al Cartografo per ogni luogo su una fascia planetaria; da ADR-0352 i luoghi di un pianeta li compone il kernel, e il quartiere delle sue città lo chiede l'arricchimento (`quarter:band:<n>`). Le terre comuni (`commons`: pesi, nomi e nuclei della riserva senza regione) valgono solo sul mondo di casa (fascia 0): un luogo su un pianeta prende pesi, nomi e nuclei solo da una regione dichiarata sul pianeta, altrimenti tiene il nome del suo ambiente (`unnamed`, T672).
- **Test**: `tests/pianeti.test.ts` (la natura, le fasce, la terra e il rilievo, lo spazioporto, il viaggio, il filo, i livelli, l'origine mobile), `tests/spazio-concilio.test.ts` (Genesi dello Spazio, nomi dei pianeti, luoghi sui pianeti).
- **Riepilogo pianeti, spazioporto, viaggio, LOD e origine mobile** (ADR-0236, T449, la via C1 di D64): fasce lontane dello stesso piano (`nature.planets`, solo nel vuoto, al più 8; la fascia 0 è l'orbita; `bandOf`, `natureAt`), la terra del generatore attorno al loro centro col loro seme (`planetLocal`, `planetTile`), il loro rilievo col loro mare al livello del mondo (`BandedRelief`), la loro gravità, il loro cielo e il loro giorno; lo spazioporto con la capsula (`planetDock`); il viaggio ai comandi di un veicolo del vuoto («Rotta per …», `travelTo`, `transit` del veicolo, 16 s, a metà il kernel sposta lo scorrimento del tappeto di chi è a bordo e mai la sua posizione nel cerchio); a schermo il veicolo sale sopra il corpo lasciato e scende sull'altro, il globo a livelli di dettaglio precalcolati nelle pause e tenuti nel browser (`PlanetLod`, `src/render/planet.ts`), il più fine che entra a retino complementare sul più grosso, i luoghi veri sotto le 160 caselle; l'origine mobile del renderer (i vertici di un luogo relativi al suo angolo, le fasi delle onde in doppia precisione, il taglio relativo); `tests/pianeti.test.ts`
