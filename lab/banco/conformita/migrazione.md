# La migrazione 0.10 → 0.11, misurata (T533, A1-8)

Lo script è `lab/scripts/migrazione-0-11.ts` ([ADR-0278](../../../docs/adr/0278-la-migrazione-0-10-0-11.md)): ogni programma prima e dopo il porto
(`portProgram`, `src/mj/port.ts`), come il gioco ne fa le forme (`Forms.request`: la scatola, la cantina, i file che legge, il suo tempo), ai
semi 1 e 2: il programma di prima col flusso di prima (`semantics: 'ours'`), quello portato col flusso di prima (le riscritture esatte danno
la stessa griglia) e con la semantica dell'originale (il contratto 0.11: finisce?), il validatore dei modelli prima e dopo. Il seme è quello
del contratto 0.10 (`--prima`, il commit prima di T533) contro quello portato in questo task (coi due cicli riscritti a mano); i cinque
universi sono quelli sul disco (`step8.2A-lab3d/universes/`), letti e portati in memoria, niente scritto.

    npx vite-node lab/scripts/migrazione-0-11.ts -- --seme --prima <commit del seme 0.10>
    npx vite-node lab/scripts/migrazione-0-11.ts -- --universi <cartella degli universi> [--md f] [--json f]

## Il quadro

| dove | programmi | riscritti | esatti uguali col flusso di prima | finiscono con la semantica dell'originale | non tirano a caso: la griglia di prima | lasciati a mano | non reggono il validatore, e reggevano prima |
|---|---|---|---|---|---|---|---|
| seme | 144 | 45 (2 a mano) | 4 su 4 | 144 | 23 su 23 | 2 (riscritti) | 1 |
| aurora | 135 | 40 | 4 su 4 | 135 | 20 su 20 | 1 | 0 |
| mesa | 183 | 50 | 7 su 7 | 183 | 40 su 41 | 2 | 0 |
| neapolis | 187 | 72 | 22 su 22 | 187 | 41 su 41 | 2 | 0 |
| orichalcum | 190 | 66 | 18 su 18 | 190 | 41 su 42 | 2 | 1 |
| sidera | 163 | 62 | 24 su 24 | 163 | 25 su 25 | 2 | 0 |

- **Finiscono tutti**: i 144 programmi del seme e gli 858 dei cinque universi, nel loro tempo, con la semantica dell'originale. Prima della
  migrazione, coi programmi di oggi e l'interruttore acceso, 81 corse su 722 non finivano (T532, [`prestazioni.md`](prestazioni.md)): le
  `all` con una regola che scrive ciò che c'è (`k*` → `kk` e simili, ristrette), le `sequence` dentro le `map` che l'originale ripeteva
  (aperte), il `path` della fattoria (un passo), la `prl g → g` del fortino (tolta).
- **Le riscritture esatte** (le sequence aperte, i nodi dopo una map, le regole che non cambiano niente, `d`, i passi della convolution,
  `p` a 0) danno col flusso di prima la stessa griglia del programma di prima, ovunque. La regola ristretta tiene le stesse corrispondenze, ma
  il nostro motore le trova in un altro ordine (`structure` del seme): non è fra le esatte voxel per voxel.
- **I programmi che non tirano a caso** (la stessa griglia ai due semi, prima e dopo) danno dopo la griglia di prima, voxel per voxel: 23 su
  23 nel seme (la ruota, riscritta a mano, compresa). Negli universi le due eccezioni (`mesa/npc-corriere-a-cavallo`,
  `orichalcum/npc-fuochista`) tirano a caso: una `one steps="1"` fra due regole (lo straccio davanti o dietro), su cui i due semi si sono
  trovati d'accordo nelle due semantiche.
- **Il validatore**: `orichalcum/chiave-inglese` reggeva e non regge (pezzi staccati, il 10 % dei voxel): allo Scultore,
  `npm run genera -- orichalcum --rigenera modelli --tipi chiave-inglese`. Nel seme `cover-stones` disegna «due-quattro sassi», pezzi staccati
  per costruzione, che il controllo generico conta (la copertura ha i suoi controlli, `checkCover`); `sound-effect-death` non reggeva già
  prima (ripetitivo: è un effetto di sedici passi, che l'analisi non riconosce come effetto).
- **Quanto costa**: il porto dei 148 programmi di un universo di Claude Cloud (neapolis, con le strutture di 80 KB) circa 0,3 s, la
  migrazione intera di uno di quegli universi, da 0.1 a 0.11, circa 0,6 s (senza il passo 0.10 → 0.11, 0,16 s). La griglia di ogni nodo
  si calcola una volta per ambito (`gridOf`): calcolata per ogni nodo, il porto costava 2,4 s e una struttura grande 0,2 s.

## Le riscritture

| | seme | aurora | mesa | neapolis | orichalcum | sidera |
|---|---|---|---|---|---|---|
| i pesi di una `one` come copie | 77 | 75 | 81 | 90 | 78 | 76 |
| le regole ristrette a ciò che cambiano | 34 | 26 | 34 | 34 | 42 | 20 |
| le regole che non cambiano niente, tolte | 10 | 5 | 11 | 15 | 12 | 11 |
| le `sequence` annidate, aperte | 1 | 1 | 5 | 35 | 29 | 33 |
| `steps="1"` sul `path` | 3 | 3 | 3 | 3 | 3 | — |
| `p` tolto (pesi uguali) / `p="0"` | 2 | 2 | 2 | 2 | 3 | 9 / 1 |
| una regola divisa in due | — | — | — | — | 3 | — |

(Ogni universo ha le copie dei programmi del seme: chi non le ha cambiate segue il seme, che le porta già riscritte.)

## Ciò che resta a mano

- **I cicli del seme**: la ruota (`part-wheel`) e il circuito (`circuito-3D`), riscritti in questo task. Negli universi le loro copie
  seguono il seme se non sono state cambiate; una copia cambiata è una mancanza dello Scultore del giorno in cui l'universo è portato.
- **Il forte dell'autore**: `lab/mjx/models/handmade/forte-handmade-mj.xml`, accanto al suo file. Sei semi con la semantica dell'originale:
  finisce (7,4-8,8 s), la cima a 112, 88, 64, 112, 64, 88 voxel (il suo, col flusso di prima, 88, 88, 64 ai semi 1-3): una moneta per piano.
- **Le sezioni `<worn>`** dei cappelli del Concilio (`shape-hat` di mesa, neapolis, orichalcum, sidera): misurate prima che il porto sapesse
  le lettere del corpo (`z o r m`); ora le sue regole si restringono come le altre.

## Che cosa non è misurato

- Il tempo di ogni programma dopo la migrazione accanto a quello di prima (`prestazioni-mj.ts`): qui solo «finisce nel suo tempo».
- I programmi dei banchi (`lab/banco/`, 279 portati su 970) e le carte fatte a mano: nessuna sul disco.
- La distribuzione delle copie dei pesi su ogni `one` del seme: provata su un caso (400 semi, `tests/mj-port.test.ts`).
