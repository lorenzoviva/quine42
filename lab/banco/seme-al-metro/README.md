# Le case del seme alla soglia abitabile (T720, TM4, ADR-0381)

La Casetta, la Casa a graticcio e la Fattoria del seme riscritte a mano: ognuna si entra dalla porta e ha al piano terra più di 9 caselle² di
pavimento larghe 3 (`HABITABLE`), a ogni seme provato (`tests/seme-al-metro.test.ts`). I programmi di prima sono in
`tests/fixtures/seme-di-prima/`.

| casa | prima | dopo (semi 1-6) |
|---|---|---|
| Casetta (`building`) | piena, senza `open`: 0 caselle² (1,6 × 0,8 caselle a 20) | 10,0-10,8 caselle², larga 3,13; 64 × 64 × 64 voxel a 16 |
| Casa a graticcio (`structure`) | 3,8 caselle², larga 1,3 | 11,7-13,0 caselle², larga 3,19-3,56; 63 × 57-63 voxel di corpo |
| Fattoria | 4,1 caselle², larga 1,6 | 10,9-12,1 caselle², larga 3,19; casa di 57-69 × 55 voxel, cancello di 15 |

## Nel browser (`browser/`)

Preview offline, una copia di `aurora` della run 4 (Piazza di Valmora) e un universo nuovo dal seme.

- `prima-aurora-piazza.jpg`: la dist della run 4 (kernel 0.13.39) sulla copia `aurora-prima`: le Casette dei lotti, alte e strette.
- `prima-dentro-casa-a-graticcio.jpg`: la Casa a graticcio di prima posata accanto al viandante, il viandante dentro: un corridoio.
- `dopo-aurora-piazza.jpg`: la build di T720 sulla copia `aurora` (presi i programmi nuovi con `upgradeFromSeed`): le stesse Casette, case di 4 × 4.
- `dopo-porta-della-casetta.jpg`: il viandante davanti alla Casetta, il menu «Apri la porta»; aperta, ci entra a piedi (`dopo-dentro-casetta.jpg`).
- `dopo-dentro-casa-a-graticcio.jpg`, `dopo-dentro-fattoria.jpg`: posate accanto al viandante, porta aperta dal menu, entrato a piedi (nella
  Fattoria dal cancello della palizzata).
- `dopo-seme-casetta-e-casa-a-graticcio.jpg`, `dopo-seme-dentro-casetta.jpg`: lo stesso in un universo nuovo dal seme.

Le case posate a mano stanno su terreno non spianato (in un lotto il kernel lo spiana): dove il suolo è più alto del pavimento il taglio della
camera mostra il terreno dentro la casa.
