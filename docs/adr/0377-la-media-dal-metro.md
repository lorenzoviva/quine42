# ADR-0377 — La Media dal metro: il monolocale di 4 × 4 × 4 a 16, i lotti fino a 6, contratto 0.14

Data: 2026-12-16 · Stato: accettato (task T718 del backlog, passo TM2 della catena di T700; assorbe T676a) · Completa: ADR-0092 (le taglie di
D&D), ADR-0179 (ciò che entra nella taglia), ADR-0209 (le strutture a 16 voxel per casella), ADR-0289 (le case alla misura del lotto), ADR-0334
(gli edifici né casetta né Grande), ADR-0366 (il fantasma), ADR-0369 (la casa comune di un lotto piccolo si entra), ADR-0371 (il fantasma dura
meno), ADR-0374 (la soglia abitabile nel kernel)

## Contesto

Lo studio di T700 ([`docs/design/taglia-minima-abitabile.md`](../design/taglia-minima-abitabile.md) §§ 5.2, 6, 7) ha trovato una radice sola per
le case in miniatura: la scatola della Media. Per la scala di D&D una struttura Media è la metà della Grande, 2,5 × 2,5 × 2 caselle a 20 voxel
per casella, e la classe `building` (pozzo, fontana, capanna) è la stessa scatola: dentro 2,5 caselle 9 caselle² di pavimento non entrano, per
geometria. Nei sei universi della run 4 ogni lotto che veste una Media o un `building` è sotto la soglia abitabile (67 su 67 entro 3 luoghi).
La Media era la casa dei lotti piccoli, la casa comune dei lotti sotto 5, le strutture chieste Medie; sui lotti di 5 e 6 la casa comune era la
Grande, che ne sbordava di 0,6 caselle (ADR-0371). I controlli della porta e dei piani giravano solo dalla Grande in su (T676a). L'autore il
15/12 ([`domande/T700.md`](../pipeline/domande/T700.md), 2 A e 7 A): per gli edifici sotto la Grande comanda il metro, la Media è il monolocale di
4 × 4 × 4 caselle alla grana delle Grandi, anche sui lotti di 5 e 6; la classe `building` resta a ciò che non si entra; T676a entra qui.

## Decisione

1. **La scala**: una struttura di taglia Media è il monolocale dal metro (`MEDIUM_TILES` = 4 × 4 × 4 caselle, `fromMetre` in `src/mj/classes.ts`)
   a `STRUCTURE_VPT` (16: 64 voxel per lato, la porta e il piano della Grande negli stessi voxel), un piano e il suo tetto; `tilesOf`,
   `densityFor` e `boxOf` la danno, `scaledTiles` resta la scala di D&D (le voci di prima). La Grande e le più grandi restano come sono. La classe
   `building` è il paesaggio costruito che non si entra (pozzo, fontana, edicola, chiosco, forno, pompa), il suo suggerimento lo dice; la sua
   scatola non cambia. Sotto la Media non c'è edificio in cui si entra: una struttura chiesta Piccola o Minuscola in un piano nuovo è Media.
2. **La voce**: una Media nuova non dice la densità (`modelSize`, come una Grande): senza `vpt` è a 16 (`vptOf`) nella scatola dal metro
   (`entryBox`); una che dice una densità è di prima, nella scatola di D&D a quella densità (`entryBox` come per la Grande di ADR-0209). Lo stesso
   per le carte portate (`bring.ts`: una Media fatta a mano dice la densità a cui fu provata).
3. **I lotti dal metro**: ogni piano che il kernel fa ha il segno `metric: true` (`ChunkPlan.metric`, come `swim`, `streets`, `cuts`): ogni suo
   lotto è di una struttura (`lotClass`), quelli sotto 7 reggono la Media (`lotSize`), che sui lotti di 3 sporge al più mezza casella per lato
   nell'anello libero (`MEDIUM_OVERHANG`, `lotHolds`); un lotto più stretto di 3 (un ambiente di prima ne ha: un coperto di 2 × 2 in un
   cantiere) non regge la Media (`holdsMedium`) e resta come nei piani di prima. `claimSizes` non scende sotto la Media, adatta come la Grande
   che sarebbe anche una struttura che non dice la taglia e alza alla Grande dove la Grande sta (ADR-0289); il compositore (`structuresHeld`)
   offre le voci dalla Media in su, l'impronta visibile (`structureBoxes`, ADR-0371) è quella della Media (in un luogo di prima la più grande fra
   la casa di prima e la Media che può arrivare), la cantina resta a chi cresce a regole. I timbri di un piano dal metro disegnano le capanne e la
   stalla di un recinto 4 × 4 (`StampCut.metric`).
4. **La casa comune dei lotti sotto 7 è la Media**, con un id suo (`commonHouseModel(casa, MEDIUM_HOUSE)`, `casa-comune-medium-<hash>`): il
   `ModelDirector` la chiede Media e abitazione, i modelli locali rispondono con la casa di 4 × 4 (`MOCK_SMALL_HOUSE_PROGRAM`, 58 × 54 voxel di
   corpo, un piano di 30, più di 10 caselle² di pavimento), si arreda dal suo ruolo (`furnishedClass`, `roleOf`: `dwelling`). Dai 7 resta la
   Grande di prima. Anche la casa comune che le famiglie costruiscono su terra libera (l'impresa `regola:casa`, 4 × 4) è la Media. Il fantasma di
   una Media (ADR-0366) è la sua scatola, 4 × 4 × 4, su un lotto di 3 come su uno di 6; di ciò che non aspetta niente resta il generico di prima
   del lotto (il seme lo rifà al metro TM4).
5. **I luoghi di prima** (un piano senza `metric`): i lotti tengono le classi con cui furono posati (`building` sotto 5) e le case che vestivano
   finché la libreria non ha la casa comune Media (`Kernel.commonHouseOf`): niente di già scolpito cambia da sé, nessun fantasma dove c'è una
   casa; una casa che non c'è si chiede Media, mai una miniatura nuova. Quando la Media c'è (lo Scultore, una riparazione di TM6), la vestono anche
   i lotti sotto 7 dei luoghi di prima, tranne quelli più stretti di 3, che tengono la casa di prima (o il generico).
6. **I controlli a ogni taglia** (T676a): ogni struttura sotto la Grande si misura come un edificio in cui si entra (`mediumErrors` in
   `agents/sculptor.ts`): un piano solo raggiunto dalla porta col suo tetto (due, come un soppalco in miniatura, tornano col motivo `piani:`), la
   porta di `open` e la luce del piano alle misure di sempre (`partErrors`), la soglia abitabile (`habitableErrors`), le stanze raggiunte, il
   pavimento del modello pieno dal fondo (`enteredErrors`). La richiesta lo dice (`mediumLine`), il Capomastro lo legge nella sua sezione
   (`sculptor/mason.md`), il Cartografo sa le taglie dal metro e i lotti da 4 (`cartographer.md`).
7. **Gli ambienti nuovi** non disegnano edifici più stretti di 4 × 4 (`narrowLot`, `MEDIUM_LOT`): `validateEnvironment` li rifiuta, letti dalle
   regole (`oddBuildings`) e dalle bozze di prova posate dal metro. Gli edifici di 5 e 6 non sono più strani: reggono la Media all'80-67 % del
   lato. `oddLot` resta per i luoghi di prima (`edifici-piccoli.ts`).
8. **Contratto 0.14** e migrazione 0.13 → 0.14 (`migrate0_14`): una voce `structure` Media che non dice la densità (né la dice la radice del suo
   programma) dice i 20 a cui fu scolpita e tiene la sua scatola di 2,5 caselle; quelle che dicono una densità, le Grandi, la classe `building`
   restano come sono; i piani non cambiano. Kernel 0.14.0.

## Alternative scartate

- **La Media di 3,5 × 3,5** (D/T700 2 B): giusta per la soglia coi muri sottili, ma senza posto per un focolare o una scala, e non sta esatta su
  un lotto di 4.
- **La casa comune Grande sui lotti di 5 e 6** (D/T700 2 C): continua a sbordare; l'impronta di ADR-0371 lo nasconde soltanto.
- **Lo stesso id della casa comune `building` per la Media**: la voce di prima direbbe classe e scatola sbagliate, e i lotti dei luoghi di prima
  cambierebbero da sé; con un id suo la Media arriva accanto, e i luoghi di prima la prendono quando c'è.
- **I lotti di prima portati al metro dalla migrazione**: le cose del piano e le modifiche stanno per casella, una casa di 4 su un lotto di 3
  posato per 2,5 cambierebbe dove posano; il segno del piano, come per `swim` e `streets`, li lascia com'erano.
- **Riscrivere i timbri `huts` e `pen` per tutti**: cambierebbe i luoghi già posati a 16; solo i piani dal metro.

## Conseguenze

- Una Genesi o un luogo nuovo ha le case dei lotti piccoli di 4 × 4 × 4, abitabili (9 caselle² e più), e nessuna casa comune che sborda.
- Gli universi di prima, migrati, non cambiano: le loro Medie restano di 2,5 caselle e le loro case comuni piccole restano finché TM6 non le
  riscolpisce; un luogo nuovo vi chiede la casa comune Media (≈ 0,3 $ online, il fantasma intanto).
- La classe `building` ha ancora le sue abitazioni (una cosa della Fucina che si chiama casetta, `MOCK_COTTAGE_PROGRAM`): TM3 le toglie porta e
  arredo; il riuso e il compositore offrono ancora le Medie di prima per i luoghi nuovi finché TM3 non legge la soglia nella voce.
- I generici del seme (la Casetta, la Casa a graticcio) restano sotto la soglia fino a TM4.
- `tests/media-dal-metro.test.ts` afferma la scala, la voce, i lotti, i timbri, i controlli (la casa dei modelli locali passa, una Media a due
  piani e una porta bassa no), la richiesta, la migrazione, i lotti di 5 × 5 che vestono la Media senza sbordare, il fantasma della Media, i
  luoghi di prima che tengono le loro case finché la Media non c'è.
