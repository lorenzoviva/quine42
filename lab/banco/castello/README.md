# Il banco del castello (T837, ADR-0452)

Il castello dei complessi di `aurora` guardato, misurato e camminato senza il gioco e senza chiamate. Il disegno e il metro è il forte dell'autore
(`lab/mjx/models/handmade/forte-handmade-mj.xml`, che si legge e non si tocca); le masse sono in `tools/bricks/castle.ts`.

| Attrezzo | Che cosa dice |
|---|---|
| `foto.ts -- [--massa castle-block] [--semi 1,2] [--lati 0,2] [--forte]` | i castelli alla luce del cartone, in `lab/out/t837/foto`; con `--forte` anche il forte |
| `misura.ts -- [--semi 1,2,3] [--json <file>]` | i quattordici tratti di `fortTraits` contro il riferimento `v2`, e il voto su 10 |
| `semi.ts -- [--massa castle-lot] [--semi 100] [--intero]` | quanti semi si camminano per intero dalla porta (stanze, scale, camminatoio, cime, corte: `tests/castello-criteri.ts`), che stanze hanno, quanto ci mettono |
| `arredo.ts -- [universes/<nome>] [--massa …] [--semi 1]` | che mobili ha ogni stanza, con la libreria del seme o di un universo del disco; i vani che i mobili chiuderebbero |
| `mondo.ts -- universes/<nome> <x,y> [--giro 2]` | un universo già nato, aperto come lo aprirebbe il gioco: che cosa il set ha ricevuto, dove sta la grande opera, i luoghi attorno. Non scrive niente |
| `impronte.ts -- --confronta tests/fixtures/complessi-prima-t837.json` | i ventitré complessi di prima, voxel per voxel, contro quelli di adesso |

## Le misure del 27/12/2026

| | sulla scala del forte (`v2`) | semi camminati per intero | un complesso |
|---|---|---|---|
| `castle-block` | **8,2** su 10 (semi 1-3) | 100 su 100, nessuno con un altro seme | 3,3 s spoglio, 9-12 s con facciate e tetti, 68 s coi mobili |
| `castle-lot` | 6,6 su 10 (semi 1-3) | 100 su 100, nessuno con un altro seme | 0,7 s, 2-3 s, 11 s |
| gli Scultori (`lab/banco/riferimento/`) | 4,5-6,2 | | |

Ciò che manca al blocco è della grandezza: la pianta è la metà di quella del forte (547 caselle contro 1316), quindi la cinta ha 17 svolte contro 49 e si arriva a tre piani invece di quattro.

I complessi di prima: tutti uguali, ventitré su ventitré.
