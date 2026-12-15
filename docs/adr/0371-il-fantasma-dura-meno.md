# ADR-0371 — Il fantasma dura meno, e una cosa non entra nella casa accanto

Data: 2026-12-15 · Stato: accettato (task T676b del backlog: le cause 2 e 3 di T675, `lab/banco/miniature/README.md` §§ 2-3, ridotto dallo
studio T700, [`taglia-minima-abitabile.md`](../design/taglia-minima-abitabile.md) § 7) · Completa: ADR-0160 (la stessa struttura a un'altra
taglia), ADR-0170 (le carte portate), ADR-0366 (il fantasma), ADR-0353 (una via sola), ADR-0043 (lotti e strutture)

## Contesto

Nella run 4 della beta l'autore ha visto in orichalcum due difetti di ciò che aspetta il suo modello:

1. **«una casa di ringhiera a tre piani» Enorme**, composta dal kernel a (0,3), restava il generico del seme (oggi il fantasma di ADR-0366)
   anche se la sua Grande c'era: il programma di una Grande che cresce a regole serve le taglie più grandi, e il `ModelDirector` lo copia
   gratis (`free`, ADR-0160). Ma la copia stava dentro `pump` dopo `if (!this.active || this.busy …) return`: non avveniva mentre lo Scultore
   scolpiva (minuti a modello) e mai coi modelli locali (`active` è falso offline). Lo stesso per i modelli venuti con le carte.
2. **La pompa di ghisa dentro una casa**: la casa comune Grande di orichalcum (6,25 caselle a 16 voxel per casella) sta in mezzo a un lotto di
   5 × 5 e ne sborda di 0,6 caselle su ogni lato; il kernel posava le cose del piano fuori dai lotti guardando solo le caselle del lotto, e la
   pompa a (-1,5; 0,5) stava dentro la mesh della casa. Entro 3 luoghi dal centro 4 lotti così in orichalcum, 19 in sidera, 6 in neapolis.

Il rimedio proposto da T675 per la prima causa («la casa comune del mondo al posto del generico») l'ha superato ADR-0366, che lo scarta: resta
la copia gratuita come il modo in cui un fantasma dura meno. Lo studio T700 rifà la Media (TM2) e con essa le case comuni dei lotti di 5-6, che
non sborderanno più; resta la regola generale.

## Decisione

1. **Ciò che non costa non aspetta niente.** `ModelDirector.pump` copia prima di ogni altra cosa ciò che non costa (il programma di un'altra
   taglia, `shareWith`; il modello venuto con le carte), anche mentre lo Scultore scolpisce e coi modelli locali. Non lo fa in un mondo che il
   master ha fermato (`pace` `hold`, ADR-0196: è ciò che il mondo fa da sé), su uno specchio o un banco (`generationHeld`), in un universo che
   si legge soltanto (ADR-0156), né per la richiesta che lo Scultore sta scolpendo (`sculpting`), a cui risponde il suo modello. La copia resta
   una carta del mondo col suo commit, come online prima.
2. **L'impronta visibile delle strutture.** Le caselle che la scatola del modello di un lotto copre (`overhangCells` in `src/kernel/overhang.ts`,
   dai `StructureBox` di `Kernel.structureBoxes`): la scatola della classe del lotto alla taglia del piano (la casa comune, quella della sua
   classe), quadrata attorno al mezzo del lotto, tolto il pavimento del lotto; una casella è coperta se la scatola ne prende più di
   `OVERHANG_MIN` (0,05) per lato; un complesso e il lotto di un blocco non ne hanno. Le cose del piano fuori dai lotti la evitano: `pick` di
   `placementsOf` se il luogo ha altro posto (altrimenti come prima: una cosa del piano non sparisce per questo), le rune e la scala a pioli
   sempre; il ripiego «accanto» di `placeInside` sempre.
3. **Dal piano e dalle classi, mai dalla libreria.** L'impronta non guarda la voce del modello (la sua `vpt`, la sua scatola): una voce di prima
   a 20 voxel per casella è più piccola della scatola a 16 e l'impronta la copre comunque. Così un luogo è lo stesso col fantasma e col modello,
   e tornandoci (una via sola, ADR-0353): la miniatura dell'Ufficio dei luoghi e il mondo posano uguale.

## Conseguenze

- I luoghi già composti cambiano dove posano alcune cose fuori dai lotti (quelle che cadevano sotto la scatola di una casa): un incremento,
  kernel 0.13.53, perché nessun formato cambia e il luogo resta valido; il contratto è lo stesso.
- Offline, nei test e nei mondi dei modelli locali, le copie di un'altra taglia ora avvengono: un mondo senza chiave vede la sua Enorme vestita
  dalla Grande. Le carte portate entrano anche offline.
- Non coperto: le scatole che passano il bordo del luogo (le caselle del vicino non si guardano, per non legare i luoghi fra loro); le case che
  le imprese costruiscono su terra libera (`plan.houses`). Con la Media di TM2 i lotti di 5-6 non avranno più case che sbordano.
