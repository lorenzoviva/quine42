# ADR-0289 — Le case alla misura del loro lotto

- **Stato**: accettato
- **Data**: 2026-11-28
- **Task**: T572 (l'autore dopo la run 3 della beta, in neapolis: «sono tornate le mini-case»)
- **Estende**: ADR-0219 (gli edifici alla misura della classe), ADR-0213 (la casa che usa la Grande), ADR-0092 (le taglie), ADR-0247 (il riuso delle strutture)

## Contesto

Nella run 3 (neapolis dopo la rigenerazione dei modelli `a1`, kernel 0.12) l'autore ha visto di nuovo case in miniatura. Le cause sono due, misurate
su una copia dell'universo della run (`lab/scripts/edifici-piccoli.ts`, i lotti con lo script di T572):

1. **La casa comune dei lotti piccoli**. T428 aveva portato il programma fatto a mano di T273 a `vpt: 8` (2,38 × 2,25 caselle). La rigenerazione
   `a1` l'ha riscolpita su Opus 5.5 (commit `b2780e4` dell'universo) e, giustamente, ha tolto il `vpt`: ma il programma nuovo mette nella scatola di
   50 × 50 × 50 voxel un corpo di 28 × 22 × 37 (una palazzina di tre piani di 12 voxel l'uno), 1,45 × 1,2 caselle su ognuno degli 11 lotti di 4 × 4
   dei luoghi pianificati. I controlli dello Scultore per la classe `building` misurano solo l'altezza minima della classe (37 su 30: passa); il
   pavimento di un'abitazione (`DWELLING`, ADR-0213) si misura solo dalla Grande in su. La richiesta diceva `dwelling: true`, ma nessuno ne
   misurava l'impronta. Anche `classFit` (ADR-0219) non la vedeva: «piccolo» vuole sotto il 60 % sia il lato sia l'altezza, e l'altezza era al 76 %.
   La casa comune piccola di orichalcum, 1,35 × 1,45 caselle, ha lo stesso difetto da prima di `a1`.
2. **Le strutture Medie sui lotti grandi**. Il Cartografo chiede «medium a house» (il suo prompt) e la riusa (ADR-0247); `claimSizes` adatta la taglia
   al lotto solo verso il basso. Sui lotti di 7 × 8 della città, dove la casa comune è una Grande di 5,7 caselle, una Media di 2,5 caselle stava come
   una casetta giocattolo: nei luoghi della run 3 il bistrot (tre volte), la trattoria Da Nannina (tre), il laboratorio di riparazione reti e la
   palazzina dei ferrovieri.

Non lo sono: la densità o la `map` perse nella migrazione 0.10 → 0.11 (le voci rigenerate non ne avevano bisogno), le strutture Grandi (fra il 76 e
il 100 % del lato), il riuso che veste un lotto con un'altra voce (sceglie la taglia più vicina, poi `claimSizes`).

## Decisione

1. **L'impronta della casa di un lotto piccolo** (`SMALL_DWELLING` in `src/mj/classes.ts`: 0,8 del lato lungo e 0,6 del corto della scatola):
   i controlli dello Scultore vogliono che un'abitazione della classe `building` (la richiesta lo dice, come per la casa comune, o il concetto,
   `dwellingOf`) copra coi suoi voxel visibili almeno 40 × 30 dei 50 × 50 voxel della sua scatola (`smallDwellingErrors`, il motivo `impronta:`
   con il suo significato); la richiesta lo dice con i numeri (`smallDwellingLine`). Prima i controlli di un modello che non cresce a regole non
   ricevevano le opzioni della richiesta: ora sì. Ciò che non è una casa (un pozzo, un'edicola) non si misura; il casale del seme, il generico
   della classe e un casale in un giardino, nemmeno (non si scolpisce né si controlla). Offline lo Scultore risponde a una casa di un lotto piccolo
   con una casa che la rispetta (`MOCK_SMALL_HOUSE_PROGRAM`).
2. **Il censimento la vede**: `edifici-piccoli.ts` dice **stretto** una casa di un lotto piccolo sotto quell'impronta anche se è alta, con la
   densità che gliela dà (`smallDwellingFit`, mai sotto 4, l'altezza cresce con lei); `--ripara` la scrive come per le piccole (`vpt`), un ponte
   finché la rigenerazione non la riscolpisce.
3. **Sul lotto che regge la Grande una struttura più piccola sale alla Grande** (`claimSizes`): la taglia del lotto e della casa comune che vi
   starebbe; prima fra le taglie che il mondo ha già da lì in su (un programma che cresce a regole serve la Grande senza chiamate), altrimenti la
   voce della Grande, che il `ModelDirector` chiede allo Scultore (nel frattempo il generico). Un lotto che non regge la Grande (6 × 6, o sotto 5)
   non cambia. `claimSizes` gira a ogni applicazione di un piano, così anche i luoghi di prima: la taglia nuova si salva col piano. Il prompt del
   Cartografo lo dice.

Kernel 0.12.2: gli universi del contratto 0.12 restano buoni (cambia l'aspetto dei lotti grandi con una struttura Media, nessun formato).

## Conseguenze

- In neapolis la casa comune dei lotti piccoli va riscolpita (`npm run genera -- neapolis --rigenera modelli --tipi casa-comune-building-f2e1f8de`)
  o, gratis e subito, portata alla sua impronta con `--ripara` (`vpt` 14); lo stesso per orichalcum (`casa-comune-building-ee18c0d6`).
- I luoghi con una struttura Media su un lotto grande la mostrano Grande: dove il concetto ha solo la Media (la trattoria Da Nannina, il laboratorio
  di riparazione reti, la palazzina dei ferrovieri in neapolis) lo Scultore ne scrive la Grande quando il luogo entra nel raggio, al costo di una
  struttura nuova; fino ad allora il lotto mostra il generico della classe.
- Il casale del seme resta com'è: un mondo dell'epoca del seme ha casali nei giardini.
