# ADR-0381 — Le case del seme alla soglia abitabile: la Casetta Media dal metro, la Casa a graticcio e la Fattoria che si entrano

Data: 2026-12-16 · Stato: accettato (task T720 del backlog, passo TM4 della catena di T700; la domanda di T675 sulla Casetta di aurora, risposta
5 A di [`domande/T700.md`](../pipeline/domande/T700.md)) · Completa: ADR-0134 (le case comuni del mondo), ADR-0289 (le case alla misura del lotto:
«il casale del seme resta com'è» non vale più), ADR-0372 (la casa generica della sua ambientazione), ADR-0374 (la soglia abitabile nel kernel),
ADR-0377 (la Media dal metro), ADR-0378 (la soglia nel validatore e nelle vie senza Scultore)

## Contesto

Le tre case del seme erano sotto la soglia abitabile (`HABITABLE`: 9 caselle² di pavimento dalla porta, larghe 3): la **Casetta** (`building`,
il generico dei lotti sotto 5) era piena dentro e senza un'azione `open` (0 caselle², 1,6 × 0,8 caselle di corpo a 20 voxel per casella); la
**Casa a graticcio** (`structure`, il generico dei lotti da 5) 3,8 caselle² larghe 1,3; la **Fattoria** 4,1 larghe 1,6. Sono le case comuni di
aurora (ADR-0134: le sue case sono quelle del seme) e il generico di ciò che non aspetta niente in ogni mondo medievale o di un tema scritto a mano
(ADR-0372); dopo TM1-TM3 il kernel misura la soglia ovunque, tranne su ciò che è già nella libreria. Lo studio di T700 (§ 6, TM4) e l'autore
(D/T700 5 A: «riscritte a mano nel seme») le vogliono rifatte al metro, gratis, per aurora e per ogni mondo dell'epoca del seme.

## Decisione

1. **La Casetta** (`universe/models/building.xml`) è il monolocale della Media dal metro: 64 × 64 × 64 voxel a 16 per casella (`vpt: 16` nella
   voce, la scatola `MEDIUM_TILES`), un corpo di 54-58 × 54 voxel con muri di pietra di 2, un piano di 32 voxel sotto il soffitto, la porta di
   12 × 32 voxel con le azioni `open` e `close`, il tetto di paglia a capanna con le gronde davanti e dietro, finestre, comignolo col fumo: 10-11
   caselle² dalla porta, larghe 3,1. Resta della classe `building` (è il generico della classe, il suo id è la classe): la classe dice ciò che il
   lotto chiede, la voce la densità.
2. **La Casa a graticcio** (`structure.xml`) resta la casa del graticcio col tetto a padiglione, a 16 per casella, più grande: 63 × 57-63 voxel
   di corpo (circa 3,9 caselle, sta sui lotti di 5), un piano di 36 voxel, 11,7-13 caselle² larghe 3,2-3,6. La profondità la sceglie il seme su
   una riga lungo y prima che la casa si allarghi lungo x (un `prl` dopo farebbe gobbe colonna per colonna).
3. **La Fattoria** (`fattoria.xml`) tiene il cortile, la palizzata, l'orto e la tavola: la casa è di 57-69 × 55 voxel (era 45-53 × 29), un piano di
   33-42, 10,9-12,1 caselle² larghe 3,2; il cortile è più profondo (91 voxel) per reggerla, la porta nasce lontana dagli spigoli, e il sentiero e il
   cancello sono larghi 13 e 15 voxel: si entra senza saltare la palizzata (regola 10).
4. **Le misure** sono quelle di una struttura in cui si entra sotto la Grande (`mediumErrors`: un piano dalla porta col tetto, porta e piano alle
   misure di sempre, `HABITABLE`, le stanze raggiunte, il pavimento dove si entra) a ogni seme provato; l'indice del seme porta il `floor` misurato
   dal kernel delle due strutture (ADR-0378). Le case di prima restano come prova in `tests/fixtures/seme-di-prima/`.
5. **Come arrivano**: agli universi che non le hanno toccate con `upgradeFromSeed`, come ogni file del seme migliorato (la voce dell'indice segue
   il programma preso); il contratto non cambia e il kernel nemmeno. Il kernel sceglie come prima (`lotsOf`: la Casetta sotto 5, la Casa a
   graticcio da 5): sui lotti di 3 la Casetta di 4 sporge al più mezza casella, come la Media (`MEDIUM_OVERHANG`).

## Alternative scartate

- **Case comuni proprie di aurora** (D/T700 5 B, ≈ 0,9 $): pagate, e il generico di ogni altro mondo medievale resterebbe sotto la soglia.
- **La Casetta come voce `structure` Media**: il generico di una classe è la voce che ha l'id della classe (`Forms.resolve`); cambiarle classe
  toglierebbe il generico ai lotti `building` dei luoghi di prima.
- **Un generatore come quello dei generici di ambientazione** (`tools/generici/`): scatole senza seme; le case del seme sono programmi di
  MarkovJunior a regole, con la loro storia (Cantiere 2), e restano tali.
- **La Casa a graticcio a due piani col piano di sopra chiuso** (come i generici grandi di ADR-0372): il tetto a padiglione e il graticcio sono
  la sua forma; un piano solo, più largo, basta alla soglia.

## Conseguenze

- aurora e ogni mondo medievale o di un tema suo hanno, dove il lotto non aspetta niente, case in cui si entra: una stanza di più di 3 × 3 caselle.
- La Casetta sui lotti di 3 × 4 di aurora (3 entro 3 luoghi) sporge di mezza casella nell'anello libero, come la Media nuova.
- Il riuso (`model.reuse`) torna a offrire la Casa a graticcio e la Fattoria, ora sopra la soglia (ADR-0378 le aveva tolte).
- Test: `tests/seme-al-metro.test.ts` (le tre case a quattro semi, la scatola della Casetta, il `floor` dell'indice, le case di prima sotto la
  soglia); adattati `tests/structure-sizes.test.ts`, `tests/edifici-piccoli.test.ts`, `tests/taglia-minima-validatore.test.ts`,
  `tests/scenografo.test.ts` (le prove «di prima» leggono le copie in `tests/fixtures/seme-di-prima/`), le griglie d'oro
  (`griglie-visive.json`, `mj-engine-hashes.json`), `lab/tests/banco.test.ts` (la scatola della Casa a graticcio, 78 × 78 × 90); e i test che
  contavano sulle case piccole: `tests/sculptor-examples.test.ts` (la classe `building` impara dal pozzo, la Media dalla Casetta),
  `tests/storeys.test.ts` (la torre di prova toglie le case generiche per trovare il suo tratto piano), `tests/interni-percorsi.test.ts` (in
  una stanza di più di 3 × 3 una cosa chiude il cammino solo sulla soglia: le porte si aprono prima), `tests/fantasma-dura-meno.test.ts` (ciò
  che il piano chiede dentro e sta nella Casetta, il cui pavimento copre l'anello del lotto di 3, non è una cosa fuori dai lotti).
