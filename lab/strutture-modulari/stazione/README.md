# La sala della stazione (T597, M7)

Lo script `npx vite-node lab/scripts/strutture-stazione.ts -- [--semi 4] [--foto]` prova la massa `station` di ogni modulo del seme come il
kernel prova una massa (`proveMassing`: la forma, le premesse dell'ambientazione, l'onda e il cammino su sei semi), le sue tipologie
(`proveTypology`) e tesse la sala su qualche seme; con `--foto` un foglio per ambientazione in `foto/`, due lati per seme. Nessun modello
chiamato. ADR-0307, lo studio `docs/design/strutture-modulari.md` § 9 e § 11 (M7).

## Le misure (4 semi, 29/11)

| ambientazione | massa | tipologie | edifici | tetti | prova del seme | tempo |
|---|---|---|---|---|---|---|
| `aurora` | regge (6 semi; il verde della terra libera sopra 0,5) | `stazione-cupola`, `stazione-modulo` reggono | la sala e i moduli | la cupola e i padiglioni bassi | piena, al primo tentativo | 1,2-1,4 s |
| `neapolis` | regge | reggono | la sala e i moduli | la cupola e i padiglioni bassi | piena, al primo tentativo | 1,1-1,2 s |
| `steampunk` | regge (ogni edificio di due piani) | `stazione-cupola` regge | la sala sola | la cupola | piena, al primo tentativo | 1,0-1,2 s |

Le foto: la sala di due piani con la cupola a fasce dei due colori del tetto, i moduli dello scafo col tetto basso, le passerelle fino al
bordo del lotto, i lampioni e le panche dei tasselli di strada.

## Che cosa non c'è

- Gli approdi delle capsule restano quelli del kernel sul bordo della stazione (ADR-0234): le passerelle non sono moli.
- La cupola è a gradini di un voxel (il tamburo, il guscio ripido, a 45°, poi piatto), senza lanterna in cima.
- Due moduli dello scafo staccati contano come un edificio della stessa tipologia (lo stesso simbolo): nessun quartiere li veste.
