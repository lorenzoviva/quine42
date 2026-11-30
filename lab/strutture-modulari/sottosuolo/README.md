# Il sottosuolo a blocchi: cantine, fogne e metropolitana sotto i complessi (T598)

Lo studio è [`docs/design/sottosuolo-a-blocchi.md`](../../../docs/design/sottosuolo-a-blocchi.md), le domande
[`docs/pipeline/domande/T598.md`](../../../docs/pipeline/domande/T598.md). Nasce dalla risposta dell'autore a D6 di T568 (29/11): il sottosuolo gestito
con la massa come i blocchi, perché gli spazi sotto terra non si sovrappongano; in `neapolis` fogne e metropolitana esplorabili. Qui c'è la prova, sui
complessi di `neapolis` del gioco (il blocco di 2 × 2 luoghi e il lotto di un luogo), senza chiamate ai modelli e senza toccare il gioco: i pezzi del
kernel (il set strutturale, l'onda, il cammino, la regola delle cantine) sono usati come sono.

```bash
npx vite-node lab/scripts/strutture-sottosuolo.ts -- [--semi 6] [--foto] [--json lab/strutture-modulari/sottosuolo/misure.json]
```

Da quattro a sei minuti con 6 semi e le foto, secondo il carico della macchina (ogni seme tesse il complesso del gioco, il sottosuolo, e cammina due volte: i voxel uniti e il complesso da
solo); `misure.json` è quella corsa.

## L'idea in una riga

Sotto il complesso, **due strati di vani** della stessa misura di quelli di sopra (−1 cantine e fogne, −2 metropolitana), **una lettera per vano**: la
massa del sottosuolo, letta dal complesso, decide che cosa sta in ogni vano, e due spazi non possono sovrapporsi; il set del sottosuolo la veste con
l'onda del kernel; tre giunti la attaccano al complesso; il cammino del kernel dalla strada dice se ogni spazio si raggiunge.

## I file

| file | che cosa |
|---|---|
| `tasselli.ts` | **il set del sottosuolo** nel formato di T591 (`BrickSetSpec`, un programma MarkovJunior a scatole per tassello, letto da `loadBricks` e `brickSet` del kernel): la terra, le cantine di tufo (ogni lato aperto, muro o porta), le fogne a volta di mattoni col canale fra due camminamenti (fondo, dritta, curva, T, croce) e il tombino con la scala alla marinara, la galleria col binario e il camminamento di servizio, il binario della stazione col ciglio della banchina, la banchina a piastrelle, le scale a segmenti di 1 × 2 vani con la geometria del nucleo di T543 (il piede della cantina, della scala di servizio, della metropolitana; il segmento che passa uno strato); 35 tasselli, 183 motivi. Dal T611 (ADR-0306) i costruttori sono quelli del seme (`tools/bricks/under.ts`) e il set è `under` di `universe/modules/bricks.neapolis/`: qui si legge come lo legge il kernel |
| `massa.ts` | **la massa del sottosuolo** (`underMassing`): dal complesso (le lettere della sua massa, gli edifici, i nuclei della distinta), in ordine: i piedi delle scale delle cantine sotto i nuclei, la metropolitana (la galleria lungo una fila, la stazione, la scala fino a una bocca), le fogne sotto le strade fuori dalla griglia al mezzo dei lati, la scala di servizio, i tombini, le cantine; una richiesta su un vano preso è respinta e contata, ciò che non trova posto non si scava; dove una bocca può aprirsi (`mouthOk`: un vano semplice di strada o di vicolo, nessuna porta che lo guardi); **le maschere** dell'onda (`underMasks`, come `cellMasks`) |
| `giunti.ts` | **i giunti** col complesso, sui voxel uniti: il nucleo che scende (il segmento del pian terreno riscritto come quello di un piano, nei colori del nucleo), la bocca (la lastra aperta sopra le rampe, la ringhiera), il coperchio del tombino; la salita di ogni tombino |
| `misure.json` | la corsa di 6 semi con le foto |
| `foto/` | `block-sottosuolo.png` (il sottosuolo del blocco senza la terra, dal davanti e dal retro), `block-sezioni.png` (il blocco tagliato sulla fila della banchina e su quella della fogna), `block-da-fuori.png`; le stesse del lotto |
| `../../scripts/strutture-sottosuolo.ts` | lo script: il complesso del gioco (`buildComplex`), la massa del sottosuolo, l'onda (`weave`), i giunti, la regola delle cantine del mondo (`groundOfForm` con la `base`), il cammino del kernel (`walkIn` con la `base`) contro il grafo delle facce vano per vano, il complesso da solo per sapere che cosa i giunti gli tolgono, il cammino di ogni tassello da solo (`walkBrick`), tempi e memoria, le foto |

## Che cosa dicono le misure

In 6 blocchi su 6 e in 4 lotti su 4 con qualcosa sotto, **il corpo arriva dalla strada in ogni vano sotterraneo** e il cammino concorda col grafo;
vale la regola delle cantine del mondo; il complesso perde solo il vano delle rampe di ogni bocca. Le rinunce: una fogna e una metropolitana nei blocchi,
tre fogne nei lotti (nessun posto per la scala o la bocca). Il sottosuolo di un blocco costa 1,7-4,9 s (circa un quarto del complesso) e 14 MB. Il resto, e che cosa
ha insegnato, nello studio (§ 4 e § 5).

Da T612 (U2, ADR-0314) il sottosuolo è nel gioco: il piano di `massa.ts` è il programma MarkovJunior della massa
(`tools/bricks/undermassing.ts`, `massings[].under`), le maschere e i giunti sono del kernel (`src/kernel/complexunder.ts`) e `buildComplex`
lo tesse sotto ogni complesso di `neapolis`; questa prova resta il riferimento delle misure dello studio.
