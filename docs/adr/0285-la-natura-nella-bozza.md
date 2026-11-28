# ADR-0285 — La natura nella bozza: il generatore legge il rilievo vero e l'arcipelago

- **Stato**: accettato
- **Data**: 2026-11-28
- **Task**: T541 (trovato da T510)
- **Estende**: ADR-0256 (il rilievo vero), ADR-0229 (l'arcipelago), ADR-0261 (i climi della bozza, il segno dei piani)

## Contesto

T510 ha trovato in `universe/modules/world.terrain/logic.lua` il controllo `type(nature) == "table"` sulla natura del mondo. Il confine di
Lua (`Crossing`, ADR-0101) dà a Lua gli oggetti del kernel come viste: `world.nature()` è uno `userdata` (misurato da
`tests/natura-generatore.test.ts`: `type(n)` è `"userdata"`, i campi si leggono), quindi il controllo era sempre falso. Il generatore non ha
mai visto né il rilievo vero né l'arcipelago:

- **la bozza** (`generate_chunk`) di un mondo del rilievo vero era quella dei colli: i massicci che `generate_relief` alza (fino a 64
  livelli) erano prato e bosco nella bozza, la roccia nuda `k` solo dove il rumore piccolo la metteva; Pirati e Far West avevano la stessa
  bozza, casella per casella;
- **in un arcipelago** il generatore disegnava il mare del continente (`o` dove la continentalità è bassa) anche dentro le isole del kernel,
  e `islandDraft` ne faceva lagune;
- **il rilievo** (`generate_relief`) era sempre quello del continente; il kernel vi posa le sue isole (`islandRelief`).

Le run della beta hanno visto rilievo vero e arcipelago perché li fa il kernel in TypeScript (`TrueRelief` dal rilievo di Lua, che non
guardava la natura, `islandDraft`, `islandRelief`); il ramo della bozza no.

## Decisione

1. **Il generatore legge la natura come una vista** (`is_data`: `table` o `userdata`, come i climi di T510). Nei luoghi nuovi di un mondo
   del rilievo vero (o di un pianeta che lo dice) la bozza ha la roccia nuda dei massicci dove il rilievo sale (in una griglia di prova del
   seme, il 90 % e più delle caselle a 24 livelli e oltre è roccia, un masso o la neve di una cima fredda); in un arcipelago la terra dentro
   le isole è terra (nessuna laguna dove il continente ha il suo mare).
2. **Il rilievo resta quello del continente** (`relief_at` senza il ramo `islands`, che non girava): il kernel vi posa le sue isole come
   prima, e il suolo dei luoghi già pianificati non si muove (lotti sulle terrazze, rete, rampe). Rifarlo con le isole intere (i massicci su
   ogni isola) cambierebbe il suolo sotto i luoghi di prima: sarebbe un contratto nuovo, non fatto qui.
3. **Un piano di prima tiene la sua bozza** (`ChunkPlan.nature`, il segno come `climates`): ogni piano che il kernel fa dice `nature: true`;
   uno che non lo dice, in un mondo (o una fascia) del rilievo vero o in un arcipelago, si posa sulla bozza su cui è stato fatto:
   `world.nature()` non vi dice il rilievo vero e dice il continente (`draftBefore.nature`, `draftOfBefore`). Solo i luoghi nuovi cambiano.
4. Il seme (continente, colli) non cambia di un byte: l'impronta delle mesh dei luoghi (`lab/scripts/impronta-terreno.ts`) è
   `0bac54d776e03d3b` prima e dopo; `generate_relief` dà gli stessi livelli in ogni natura.

## Conseguenze

- Il contratto non cambia (i piani di prima si posano come erano, il rilievo è lo stesso): kernel 0.11.6.
- In un mondo del rilievo vero il Cartografo riceve una bozza coi massicci di roccia: gli ambienti che riscrivono `g` non toccano `k`, e i
  luoghi nuovi di montagna sono più rocciosi di prima.
- Un generatore riscritto da un universo che legge la natura con `type(...) == "table"` resta cieco come prima; il kernel tiene comunque le
  sue isole e il suo rilievo.
