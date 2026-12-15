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
- **Gli edifici né casetta né Grande** (ADR-0334, `oddLot`, `SMALL_LOT` 5, `LARGE_LOT` 7 in `src/kernel/stamps.ts`): un edificio di un ambiente è
  una casetta (al più 4 × 4 muri compresi) o regge una Grande a 16 (almeno 7 × 7); fra i due una struttura chiesta Media resta di 2,5
  caselle accanto alle case comuni Grandi (il centro di neapolis rigenerato dal seme). `validateEnvironment` rifiuta i programmi nuovi che ne
  disegnano, letti dalle regole (`oddBuildings`) e dagli abbozzi di prova; `lab/scripts/edifici-piccoli.ts` misura le strutture sul loro
  lotto («piccola sul lotto», `--ripara` alla densità del lotto) ed elenca gli ambienti che ne hanno.
- **Taglie di D&D**: sul lotto che regge la Grande una struttura chiesta più piccola sale alla Grande, `claimSizes`, ADR-0289
- **La taglia minima abitabile** (T700, studio in [`taglia-minima-abitabile.md`](../design/taglia-minima-abitabile.md), domande in
  `docs/pipeline/domande/T700.md`): una casella è circa un metro; in una scatola di 2,5 caselle (la Media, la classe `building`) 9 caselle² di
  pavimento non entrano, e nei sei universi della run 4 ogni lotto che indossa una Media o un `building` è sotto quella soglia (67 su 67 entro 3
  luoghi). La proposta, finché l'autore non decide: la soglia in un punto del kernel e la Media degli edifici rifatta dal metro, il monolocale di
  4 × 4 × 4 caselle a 16; la misura è `lab/scripts/taglia-minima.ts`.
