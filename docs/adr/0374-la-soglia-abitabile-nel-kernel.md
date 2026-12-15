# ADR-0374 — La soglia abitabile nel kernel (`HABITABLE`, `habitableFloor`, `habitableErrors`)

Data: 2026-12-15 · Stato: accettato (task T717 del backlog, passo TM1 della catena di T700) · Completa: ADR-0092 (le taglie di D&D),
ADR-0179 (ciò che entra nella taglia), ADR-0209 (le strutture a 16 voxel per casella), ADR-0213 (la casa che usa la Grande),
ADR-0334 (gli edifici né casetta né Grande), ADR-0369 (la casa comune di un lotto piccolo si entra)

## Contesto

Lo studio di T700 ([`docs/design/taglia-minima-abitabile.md`](../design/taglia-minima-abitabile.md)) ha misurato tutti gli edifici dei sei
universi della run 4: entro 3 luoghi dal centro, 71 lotti su 147 con un edificio in cui si entra sono sotto i 9 m² calpestabili (3 × 3 caselle
al piano terra). Oltre a tutte le Medie e agli edifici di classe `building` (67 su 67, la cui scatola di 2,5 caselle non regge 9 caselle²),
anche 21 Grandi delle librerie sono sotto la soglia — quasi tutte edifici che non sono abitazioni (cappelle, capanni, colombaie, torri,
casematte, magazzini: 7-12 caselle², larghe 2,2-2,8), a cui `DWELLING` (ADR-0213) non si applica.

L'autore ha confermato il 15/12 ([`docs/pipeline/domande/T700.md`](../pipeline/domande/T700.md): 1 A, 4 A, 7 A) la soglia sul pavimento
calpestabile dentro i muri, la sua applicazione subito alle Grandi nuove — abitazioni e non — e l'ordine della catena: questo primo passo
(TM1) mette la soglia nel kernel prima di riscolpire le undici Grandi di `thalassa` per lo stile (`T709`, voce a), così che le quattro sotto
soglia vengano riscolpite una volta sola.

## Decisione

1. **La scala del mondo e la soglia unica**: una casella è circa un metro (persona alta 1,5 caselle, luce di un piano e porta 1,875; un
   monolocale è 3 × 3 caselle ≈ 9 m²), scritta in [`docs/architettura/taglie.md`](../architettura/taglie.md). In `src/mj/classes.ts`, accanto
   a `PARTS` e `DWELLING`, vive `HABITABLE = { floor: 9, side: 3 }`: ogni edificio in cui si entra ha, al piano terra e raggiunte a piedi
   dalla porta, almeno 9 caselle² di pavimento calpestabile larghe almeno 3 caselle dentro i muri.
2. **La misura nel kernel**: `habitableFloor(walk, vpt, base)` in `src/kernel/forms.ts`, accanto a `habitablePartsOf` e sulla stessa
   camminata di `walkIn` (attraverso la porta che l'azione `open` apre, senza rifare la camminata): prende le celle coperte raggiunte sul
   piano terra (il piano più basso sopra il suolo, o l'altezza con più celle raggiunte fino a una casella dal suolo), le allarga del mezzo
   corpo (`BODY_R`, il quadrato letto da `rampBlocks`) per contare le caselle² di pavimento (`floor`), e misura la larghezza dentro i muri
   (`side`) come lato corto del riquadro sulle righe e colonne più larghe di una porta, così la via della porta non la allarga mentre tramezzi,
   scale o camini interni non la stringono.
3. **Il controllo e il motivo per lo Scultore**: `habitableErrors(m, vpt)` in `src/mj/check.ts` applica un voxel di tolleranza per lato
   (`HABITABLE.side - 1 / vpt` e `(√HABITABLE.floor - 1 / vpt)²`, tarato su scatole note: monolocale 3 × 3 dentro a 16 e 20 passa, Media 2,5
   a 20 sotto, corridoio 2 × 6 a 16 sotto perché stretto) e restituisce il motivo `pavimento:` col valore misurato, la soglia e il rimedio
   (spiegato da `MEANINGS` in `src/kernel/agents/sculptor.ts`). Nei controlli delle strutture che crescono a regole (`checkOnce` in
   `src/kernel/agents/sculptor.ts`) si applica subito a ogni Grande e oltre, abitazione o no; `bodyLine` la dichiara nella richiesta.
4. **Il censimento**: `lab/scripts/edifici-piccoli.ts` misura anche pavimento, larghezza interna, piani in miniatura (almeno 2 file di
   finestre con altezza media sotto 1,5 caselle) e porta in miniatura (sotto 1,5 caselle), esponendoli in tabella nelle colonne «pavimento»,
   «largo», «piani in miniatura» e «porta in miniatura» (lasciando invariato ciò che `--ripara` modifica).
5. **Versione del kernel**: `KERNEL_VERSION` sale di `Z` (`0.13.56`). Nessun modello, nessuna taglia e nessun formato su disco cambia ancora:
   la scala della Media dal metro (4 × 4 × 4 a 16, contratto 0.14) è del passo TM2, il validatore e il compositore del passo TM3.

## Conseguenze

- Ogni struttura Grande o più grande scolpita da ora — incluse cappelle, capanni, torri e magazzini — rispetta almeno 9 caselle² e 3 caselle
  di larghezza interna; `T709` può riscolpire le undici Grandi di `thalassa` con la soglia già attiva.
- I programmi storici del banco con corpo di 9 × 9 celle a 1/5 (45 × 45 voxel = 2,81 caselle: `villetta` e `fattoria` di T406,
  `scultore-rocca.xml` di T354) ora vengono rifiutati da `checkProgram` sul solo motivo `pavimento:` (o accanto a `casa:` per le abitazioni);
  i file del banco restano invariati.
- Gli edifici esistenti negli universi e i modelli del seme non cambiano finché non arrivano TM2-TM6.
