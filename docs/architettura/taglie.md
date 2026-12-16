# Le taglie

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **Le taglie** (ADR-0092, T54): le taglie di D&D (`SIZE_TIERS` in `src/mj/classes.ts`: minuscola, piccola, media, grande, enorme,
  gargantuesca, la massima), la stessa scala per creature e strutture: la classe dà la forma e la scatola della sua taglia solita
  (`AssetClass.taglia`), la taglia la scala (`tilesOf`, `boxOf(cls, taglia)`, più rada oltre 120 voxel, `densityOf`); la classe `structure`
  da Grande in su ha i voxel della scala a 20 a 16 voxel per casella (`structureVoxels`, `STRUCTURE_VPT`, ADR-0209: Grande 6,25, Enorme
  9,375, Gargantuesca 31,25 caselle). `appearance.size`,
  `structures[].size` del Cartografo, `struttura.taglia`, `SculptRequest.taglia`, `ModelInfo.size`/`vpt` (`modelSize`). Rare: una
  **Enorme** (il castello «importante» di prima) per zona di 56 × 56 luoghi (`zoneOf`), una **Gargantuesca** per **reame** di 4 × 4 zone
  (`realmOf`), una per luogo, con il modello migliore dello Scultore, la struttura sul lotto di un blocco di più luoghi (ADR-0206, ADR-0208, `#lotti`); `claimSizes` le adatta al lotto e alla rarità (`rareAllowed`): giù fino a ciò che il lotto regge e, sul lotto che regge la Grande, su fino alla Grande una struttura chiesta più piccola, prima fra le taglie che il mondo ha (ADR-0289: una Media di 2,5 caselle su un lotto di 7 × 8 era una casetta giocattolo accanto alle case comuni Grandi),
  `stato.json → rari` (un `importanti` vecchio è `rari.enorme`).
- **Gli edifici né casetta né Grande** (ADR-0334, `oddLot`, `SMALL_LOT` 5, `LARGE_LOT` 7 in `src/kernel/stamps.ts`): nei luoghi di prima un
  edificio di un ambiente era una casetta (al più 4 × 4 muri compresi) o reggeva una Grande a 16 (almeno 7 × 7); fra i due una struttura chiesta
  Media restava di 2,5 caselle accanto alle case comuni Grandi (il centro di neapolis rigenerato dal seme). `lab/scripts/edifici-piccoli.ts`
  misura le strutture sul loro lotto («piccola sul lotto», `--ripara` alla densità del lotto) ed elenca gli ambienti che ne hanno. Dalla Media
  dal metro (ADR-0377) gli edifici di 5 e 6 reggono la Media, e `validateEnvironment` rifiuta invece gli edifici più stretti di 4 (`narrowLot`).
- **Taglie di D&D**: sul lotto che regge la Grande una struttura chiesta più piccola sale alla Grande, `claimSizes`, ADR-0289
- **La scala del mondo** (ADR-0374, T700, T717): **una casella è circa un metro** (1,1–1,2 m se la persona è alta 1,7 m): la persona è alta
  1,5 caselle (`person` in `src/mj/classes.ts`), la luce di un piano è 1,875 caselle (`PARTS.storey`), una porta 0,69 × 1,875 (`PARTS.door`).
  Un monolocale realistico (capanno, tenda, igloo) ha **9 caselle²** di pavimento calpestabile (~9 m², almeno 3 × 3 caselle dentro i muri).
- **La taglia minima abitabile** (ADR-0374, T700, T717, kernel 0.13.56; studio in [`taglia-minima-abitabile.md`](../design/taglia-minima-abitabile.md),
  risposte dell'autore del 15/12 in [`domande/T700.md`](../pipeline/domande/T700.md)): in una scatola di 2,5 caselle (la Media, la classe
  `building`) 9 caselle² di pavimento non entrano (nei sei universi della run 4 ogni lotto che indossa una Media o un `building` è sotto la
  soglia, 67 su 67 entro 3 luoghi, più 21 Grandi nelle librerie, quasi tutte non abitazioni). Nel kernel la soglia è `HABITABLE = { floor: 9,
  side: 3 }` in `src/mj/classes.ts` (accanto a `PARTS` e `DWELLING`), misurata sulla stessa camminata di `walkIn` da `habitableFloor(walk, vpt,
  base)` in `src/kernel/forms.ts` (pavimento coperto al piano terra raggiunto a piedi dalla porta, allargato del mezzo corpo, e lato corto del
  suo riquadro sulle righe e colonne più larghe di una porta) e controllata da `habitableErrors` in `src/mj/check.ts` (un voxel di tolleranza
  per lato, motivo `pavimento:`). I controlli dello Scultore (`agents/sculptor.ts`) la applicano subito a tutte le strutture dalla Grande in su,
  abitazioni e non abitazioni (cappelle, capanni, torri, magazzini); `lab/scripts/edifici-piccoli.ts` mostra in tabella anche le colonne
  «pavimento», «largo», «piani in miniatura» e «porta in miniatura»; la misura dell'intero studio è `lab/scripts/taglia-minima.ts`. I passi
  successivi portano il seme (TM4, sotto), i complessi (TM5, sotto) e le riparazioni dei sei universi (TM6).
- **La Media dal metro** (ADR-0377, T718, contratto 0.14; risposte 2 A e 7 A di [`domande/T700.md`](../pipeline/domande/T700.md)): per gli
  edifici sotto la Grande comanda il metro, non la scala di D&D. Una struttura di taglia Media è il monolocale di 4 × 4 × 4 caselle a 16 voxel
  per casella (`MEDIUM_TILES`, `fromMetre` in `src/mj/classes.ts`: 64 voxel, la porta e il piano della Grande), un piano e il suo tetto; la
  classe `building` resta il paesaggio costruito che non si entra (pozzo, fontana, edicola, chiosco, forno, pompa), nella sua scatola di 2,5.
  Una voce Media nuova non dice `vpt` (16 da `vptOf`, la scatola dal metro da `entryBox`); una di prima dice i 20 a cui fu scolpita (la
  migrazione 0.13 → 0.14) e tiene la scatola di D&D. Nei piani dal metro (`ChunkPlan.metric`) ogni lotto è di una struttura (`lotClass`), la
  Media sotto 7 (`lotSize`), che sporge al più mezza casella sui lotti di 3 (`MEDIUM_OVERHANG`, `lotHolds`); `claimSizes` non scende sotto la
  Media (una Piccola chiesta è Media) e alza alla Grande dove la Grande sta; gli ambienti nuovi non disegnano edifici più stretti di 4 × 4
  (`MEDIUM_LOT`, `narrowLot`). I controlli dello Scultore misurano ogni struttura sotto la Grande come un edificio in cui si entra
  (`mediumErrors`: un piano solo col tetto, porta e piano, soglia abitabile, stanze raggiunte, pavimento pieno dal fondo; T676a). Le case e i
  lotti → [`lotti.md`](lotti.md#la-media-dal-metro).
- **La soglia nel validatore e nelle vie senza Scultore** (ADR-0378, T719, kernel 0.14.1; passo TM3): `Validator.validateFile` (`Kernel.addModel`,
  editor `saveFile`/`publish`, `Validator.modelHabitable`) e le carte (`handmadeProgramErrors`, `server/bring.ts → admitCard`) rifiutano ogni
  nuovo modello `structure` (escluse le parti `part-*` / `isWorldPart`) sotto `HABITABLE` al seme 1, da qualunque via arrivi; le voci già su
  disco al caricamento restano. Il kernel scrive `ModelInfo.floor` al seme 1, puro (`measureStructureFloor`, `readFloor`, `isHabitable`,
  `ensureStructureFloors`, mai fidato dal Concilio). `structuresHeld`, `model.reuse` (`reuseOptions`) e `ModelDirector.free` non offrono né
  copiano voci sotto soglia per luoghi nuovi, mentre i luoghi già salvati tengono ciò che indossavano (niente fantasmi nuovi). La classe
  `building` non chiede porta né arredo (`furnishedClass` solo `structure`, rivisto ADR-0369).
- **Le case del seme alla soglia** (ADR-0382, T720; passo TM4): la Casetta (`building`, il generico dei lotti sotto 5) è il monolocale della
  Media dal metro, 64 × 64 × 64 voxel a 16 (`vpt: 16` nella voce), la Casa a graticcio (`structure`, da 5) e la Fattoria si entrano: a ogni
  seme un piano dalla porta col tetto e più di 9 caselle² larghe 3 (`mediumErrors`, `tests/seme-al-metro.test.ts`); il `floor` dell'indice è
  misurato dal kernel. Arrivano agli universi con `upgradeFromSeed`; le case di prima sono in `tests/fixtures/seme-di-prima/`.
- **Gli annessi dei complessi** (ADR-0380, T721, kernel 0.14.2; passo TM5): nei complessi chi ci vive ha a terra almeno 2 × 2 vani coperti
  (4 × 4 caselle, la Media dal metro), un edificio di un vano è un annesso mai abitato e raro, il resto il kernel lo fonde col vicino o ne fa
  una terrazza (`smallBuildings`, → [`strutture-modulari.md`](strutture-modulari.md)).
- **Riparazioni dei sei universi** (T722, TM6, assorbe `T676e`): `lab/scripts/taglia-minima.ts --ripara` (ammesso dal generatore come
  `"script": "taglia-minima"`, ADR-0375) applica l'ingrandimento gratuito per densità (`vpt`) alle Medie e case comuni piccole che
  raggiungono la soglia abitabile e la porta in piedi stando nei propri lotti (tag `prima-di-taglia-minima`, cancello ADR-0143, idempotente);
  `--rigenera modelli --tipi …` crea anche la casa comune Media `casa-comune-medium-<hash>` ancora assente e promuove le vecchie
  `struttura-*-medium` di classe `building` a `structure` Media 4 × 4 × 4 a 16 (`src/kernel/regenerate.ts`, kernel 0.14.3). Le voci e i
  giri `taglia-minima` per i sei universi sono in `tools/pipeline/config.json → generazione`.
