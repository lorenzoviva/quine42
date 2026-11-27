# La quarta prova delle strutture modulari: i set estratti dai modelli ricchi del banco (T559)

Lo studio è [`docs/design/strutture-modulari.md`](../../../docs/design/strutture-modulari.md) (§ 13); la terza prova, T557, è in
[`../estratti/README.md`](../estratti/README.md), la seconda, T543, in [`../grande/README.md`](../grande/README.md). Il chiarimento dell'autore
(27/11): i modelli «statici» da cui estrarre i tasselli sono quelli ricchi del giro di conferma del banco, [`lab/banco/conferma/`](../../banco/conferma/)
(T173, giudicati in `giudizio.md`), non le strutture povere di `neapolis` e `mesa`; la terna scelta è **`moderna`**, **`steampunk`** e **`locanda`**;
i quartieri di T543 restano validi e il metro è il loro dettaglio. Qui c'è l'estrattore di T557 affinato per quei modelli, tre set, tre programmi
completi (massa, onda, ricucitura in MarkovJunior, vestizione, voxel), misurati a 8 semi su un lotto e sul lotto di un blocco e fotografati
accanto ai modelli d'origine e alla `villa` di T543. Nessun modello è stato chiamato e niente del gioco cambia.

```bash
npx vite-node lab/scripts/strutture-modulari-conferma.ts -- [--semi 8] [--foto] [--json lab/strutture-modulari/conferma/misure.json]
```

Circa quattro minuti a 8 semi con le foto. I modelli si leggono da `lab/banco/conferma/<bersaglio>/<n>/modello.xml`, i quartieri di T543 si
rifanno dal loro laboratorio (`../grande/`).

## I file

| file | che cosa |
|---|---|
| `sorgente.ts` | il modello del banco come libreria di una voce sola (la classe, la scatola, la densità e la cantina del bersaglio, le parti del seme che importa), eseguito come lo esegue il banco (`lab/banco/misure.ts`) |
| `caricatore.ts` | **la sorgente di un set da un modello del banco** (`loadBenchSource`), un `Source` di T557 che l'estrattore, il set e il programma di T557 prendono così come sono. Cambia da `loadSource` di T557 in tre punti: **i piani** (i solai letti dai voxel, uno strato che copre buona parte dell'edificio e molto più di due voxel sotto; ogni piano su un vano suo, il solaio in fondo, stirato o premuto a 32: i modelli del banco sono a 20 voxel per casella con 34-36 voxel da solaio a solaio); **i mobili per forma** (un voxel la cui colonna arriva al soffitto è muro, pilastro, architrave, vetro; il resto è tagliato in pezzi e un pezzo resta se è sottile, largo, una scala o, sul tetto, alto; il resto, tozzo e basso sotto un soffitto, è un mobile e va); **le scale per forma e fatte rampa** (la scala di `moderna/1` è «legno»; un gradino di 4 voxel a 20 è 3,75 a 16, più del passo del cammino: le colonne della scala si alzano fino a un passo da quella accanto e il primo gradino si abbassa a un passo dal pavimento) |
| `masse.ts` | **le tre masse**: `ville` (ville sole nei giardini, 3 × 3, 3 × 2 e a volte 2 × 2, molti lotti lasciati a giardino, uno o due piani), `officine` (3 × 2 fino a 4 × 4, un cortile stretto, due o tre piani), `locande` (2 × 2 sul fronte della strada maestra e qualcuno arretrato, da uno a tre piani, pochi lotti vuoti); **la massa come inviluppo** (`roles`): l'orlo di un'impronta a terra (`Y`, scritto per ultimo) può essere stanza o porticato, l'interno è stanza, sopra stanza o terrazza, il tetto è tetto, la strada è strada |
| `impronte.ts` | **le impronte che un set regge** (D4 di T557): la prima onda del programma su un lotto con un edificio solo di ogni impronta e altezza scritto a mano, e su un blocco con due edifici di due piani oltre un cortile; a quanti semi l'onda lo risolve |
| `dettaglio.ts` | **il dettaglio in numeri**, uguale per ogni griglia: i materiali (le lettere che fanno almeno l'1 % della superficie), i bordi di materiale (la parte della superficie dove un voxel tocca una lettera diversa: cornici, fasce, travi), il rilievo (la parte delle facciate dove la facciata si rompe in profondità: stipiti, lesene, balconi, rientranze), la superficie sul volume |
| `programmi/*.xml` | **i tre programmi**: 18,5-20,3 mila caratteri, 127-148 simboli |
| `insiemi/*.json` | i set come li terrebbe il kernel: una riga a tassello, una a firma |
| `misure.json` | la corsa di 8 semi con le foto |
| `../../scripts/strutture-modulari-conferma.ts` | lo script |

Due cambi minimi al laboratorio di T557, che resta uguale per difetto: `MassingSpec.roles` (`../estratti/masse.ts`, i ruoli che ogni lettera
della massa lascia mettere all'onda, coi valori di T557 in `ROLES`) e la mappa della prima onda che li legge (`../estratti/programma.ts`).

## Le sorgenti e i set

Due modelli per bersaglio, quelli passati (`giudizio.md`): `moderna/1` e `moderna/2`, `steampunk/1` e `steampunk/2`, `locanda/2` (alla prima) e
`locanda/1/seconda` (alla seconda). I modelli del banco sono **uguali a ogni seme** (disegnati come in un CAD): un seme per modello, com'è e senza
le scale; i tasselli vengono da due modelli diversi, non da semi diversi.

| | `moderna` | `steampunk` | `locanda` |
|---|---|---|---|
| vani (larghi × profondi × piani col tetto) | 3 × 3 × 3, 3 × 2 × 3 | 3 × 3 × 3, 3 × 2 × 3 | 3 × 2 × 3, 2 × 2 × 3 (sopra la cantina) |
| solai letti (voxel a 20) | 0/34/68, 0/34/74 | 0/34/68, 0/34/68 | 20/54/88, 20/56/90 |
| voxel tolti per nome, per forma | 1 568 e 18 942; 1 581 e 21 905 | 914 e 21 275; 1 398 e 10 332 | 9 177 e 5 364; 2 112 e 11 001 |
| voxel di scala (e di rampa aggiunti) | 12 267 (+1 780); 11 741 (+251) | 12 196 (+2 757); 13 683 (+1 022) | 9 435 (+3 390); 14 218 (+1 300) |
| **tasselli** | **52**: 29 di stanza, 19 di tetto, 2 di cortile, 2 scale di 1 × 1 × 2 | **65**: 32 di stanza, 28 di tetto, 3 di cortile, 2 scale | **46**: 24 di stanza, 18 di tetto, 1 di cortile, 3 scale (2 × 1 × 2, 1 × 1 × 2, 1 × 2 × 2) |
| vani del set, copie per la ricucitura | 56, 48 (34 porte, 1 rampa, 9 fori) | 70, 44 (31 porte, 1 rampa, 8 fori) | 62, 44 (28 porte, 2 rampe, 6 fori) |
| firme, lettere vestite, simboli | 56, 104, 137 | 70, 114, 148 | 55, 92, 127 |
| il programma | 19 272 caratteri | 20 321 | 18 575 |

Tolti per nome: piante, verde, tessuti, acqua, vapore, luci, fuoco, botti, lanterne; per forma: cucine, divani, letti, tavoli, armadi, la caldaia
più piccola. Restano (sono sottili, larghi o alti): ringhiere, parapetti, pensiline, le ciminiere, la caldaia grande di `steampunk/1`, qualche
mensola contro un muro.

## Le impronte che ogni set regge (D4 di T557)

| set | un edificio solo (4 semi) | due di due piani oltre un cortile |
|---|---|---|
| `moderna` | ogni impronta da 2 × 2 a 5 × 5, da uno a tre piani | tutte |
| `steampunk` | ogni impronta, ma da 3 × 3 in su solo con un piano sopra la sala (le officine della sorgente lo hanno sempre) | tutte |
| `locanda` | 2 × 2 a ogni altezza, 3 × 2 solo di due piani, niente più grande | 2 × 2 e 3 × 2 di fianco sul lato corto; mai 2 × 3 sul lato lungo |

Le masse sono scritte su queste misure: le officine di due o tre piani, le locande di 2 × 2. Prima, con la massa di T557 (ogni vano dell'impronta
una stanza, ogni piano tutto stanze), l'onda rifiutava **ogni** seme del blocco di `moderna` e di `steampunk`; con le locande anche di 3 × 2
(sul fronte, arretrate o di due piani) da 0 a 3 semi su 6-8; con l'inviluppo e le impronte misurate, **48 semi su 48**.

## Le misure (8 semi, `misure.json`)

«Senza» è l'onda sola, «MJ» la ricucitura del programma, «T543» la ricucitura del kernel della seconda prova sulla stessa onda; sul grafo dei vani,
dall'anello di strada.

| set | terreno | semi | ms (massa · onda · ricucitura · voxel) | pian terreno senza / MJ / T543 | piani alti senza / MJ / T543 | tetti MJ | porte, scale dentro, fuori | stanze (la più grande) | tasselli usati, bit |
|---|---|---|---|---|---|---|---|---|---|
| moderna | lotto | 8/8 | 363 (1 · 7 · 3 · 353) | 88 / **90** / 95 % | 0 / **64** / 0 % | 69 % | 1,5, 0,1, 0,9 | 2,8 (5) | 11 di 52, 2,9 |
| moderna | blocco | 8/8 | 428 (3 · 30 · 21 · 375) | 95 / **96** / 97 % | 0 / **82** / 0 % | 36 % | 7,6, 0,4, 6,1 | 17,5 (6) | 31 di 52, 4,1 |
| steampunk | lotto | 8/8 | 428 (1 · 9 · 15 · 404) | 100 / **100** / 100 % | 9 / **77** / 9 % | 15 % | 2,3, 0, 2,3 | 2,5 (6) | 24 di 65, 3,8 |
| steampunk | blocco | 8/8 | 527 (2 · 36 · 5 · 484) | 86 / **100** / 86 % | 23 / **92** / 23 % | 8 % | 6,8, 0, 6 | 13,9 (6) | 50 di 65, 4,8 |
| locanda | lotto | 8/8 | 364 (1 · 8 · 2 · 353) | 100 / **100** / 100 % | 0 / **89** / 0 % | 57 % | 2,3, 0,3, 2 | 3,4 (4) | 11 di 46, 3,2 |
| locanda | blocco | 8/8 | 467 (3 · 37 · 8 · 419) | 100 / **100** / 100 % | 0 / **81** / 0 % | 64 % | 14, 3,3, 12,8 | 23,9 (4) | 17 di 46, 3,9 |

- **Tutto nei tetti del mondo** (`worldNodeErrors` non dice niente, `FORM_LIMITS` e `WORLD_NODE_LIMITS` nella corsa): il blocco (480 × 480 × 96-128
  voxel) in 0,43-0,53 s, al più 0,77; quasi tutto per scrivere i voxel.
- **La ricucitura in MarkovJunior** porta i piani alti dallo 0-23 % dell'onda sola al **64-92 %**, il pian terreno al 90-100 %; quella del kernel
  di T543 sulla stessa onda **non apre niente** (0-0,9 vani rivestiti), come in T557. Il pian terreno di `moderna` resta al 96 %: qualche porticato
  d'orlo si apre solo verso un'altra stanza che la ricucitura non vede.
- **Le scale**: la **scala esterna** fa quasi tutto (6-13 a blocco); la rampa interna 0-3,3; il tassello della scala (trovato ora per forma)
  appare in `moderna` e `steampunk` dove la massa lo regge.
- **I tetti**: le falde della locanda e delle officine non si camminano; si raggiungono le terrazze (64 % dei tetti della locanda, che sono anche
  i ballatoi, 36-69 % di `moderna`).
- **Il cammino del kernel** (`walkIn`, le ante aperte) sui voxel del primo seme con un edificio: `steampunk` blocco 58 vani e nessuna differenza
  dal grafo; `moderna` blocco 60 e **10 solo dal grafo** (e 2 solo dal cammino); `locanda` blocco 74 e **12 solo dal grafo**; sui lotti 1-4 solo
  dal grafo, e 6 vani di `steampunk` che il cammino raggiunge e il grafo no (un ballatoio). Le rampe nate dai gradini della sorgente reggono
  (nessuna differenza in `steampunk`, dove sono di più); ciò che il grafo crede e il cammino no sta oltre le porte aperte nei vani di tetto a
  falde e nei porticati di vetro.

## La varianza

| | la massa fra due semi | l'onda sola, massa ferma | l'uso dei tasselli | i colori |
|---|---|---|---|---|
| `moderna` | 27 % dei vani | 33 % delle firme | 0,27 | 0,08 |
| `steampunk` | 23 % | 26 % | 0,32 | 0,09 |
| `locanda` | 20 % | 6 % | 0,06 | 0,02 |

Fra i set i colori distano 0,47 (`moderna`/`steampunk`), 0,65 (`steampunk`/`locanda`), 0,76 (`moderna`/`locanda`). `moderna` e `steampunk` variano
più di T557 (13 % e 38 % l'onda sola, 0,18-0,21 i tasselli): due modelli diversi danno più firme che quattro semi dello stesso; la locanda quasi
niente: le sue impronte di 2 × 2 hanno poche soluzioni, e la varietà viene dalla massa (altezze, posti, lotti vuoti).

## Il dettaglio, accanto a T543 (il metro dell'autore)

| griglia | materiali | bordi di materiale | rilievo | superficie/volume |
|---|---|---|---|---|
| T543 `villa` (blocco, via A, seme 1) | 6 | 13 % | 13 % | 0,55 |
| T543 `palazzina` | 8 | 13 % | 12 % | 0,60 |
| T543 `popolare` | 6 | 13 % | 12 % | 0,57 |
| **T559 `moderna`** (blocco, seme 1) | 9 | **34 %** | 17 % | 0,81 |
| **T559 `steampunk`** | 11 | **27 %** | **21 %** | 0,62 |
| **T559 `locanda`** | 7 | 12 % | 17 % | 0,60 |
| statici `moderna/1`, `/2` | 10, 6 | 16 %, 42 % | 12 %, 15 % | 0,65, 0,60 |
| statici `steampunk/1`, `/2` | 10, 10 | 24 %, 28 % | 25 %, 19 % | 0,49, 0,56 |
| statici `locanda/2`, `/1/seconda` | 8, 9 | 18 %, 25 % | 12 %, 16 % | 0,51, 0,53 |

**Per superficie** i set estratti da questi modelli sono più dettagliati dei quartieri di T543: `steampunk` e `moderna` hanno il doppio dei bordi di
materiale e più rilievo, `locanda` lo stesso dei bordi e più rilievo; e tengono il dettaglio dei loro modelli d'origine (che T557, da
`neapolis` e `mesa`, non poteva avere). **Per quartiere** no: le foto mostrano T543 pieno (ogni vano costruito, giardini, tetti a terrazza
arredati, scale bianche, recinti), i quartieri di T559 radi, edifici su lotti grigi; e `moderna` ha ancora qualche **lama di vetro** (le
facciate continue della villa che il vano taglia restano in piedi da sole quando l'onda mette accanto un porticato). Il dettaglio di T543 è
anche quello del suo terreno e dei suoi giardini, che qui non ci sono (la strada è il selciato della sorgente). Il confronto in foto:
`foto/moderna-accanto-a-villa-t543.png` (la `villa` di T543 a sinistra, `moderna` a destra, dal davanti e dal retro) e `foto/accanto-a-t543.png`
(la `palazzina` e la `popolare` di T543, `steampunk` e `locanda`).

## Le foto

| | |
|---|---|
| `foto/accanto-alle-sorgenti.png` | per ogni set i due modelli statici come li ha disegnati il Concilio, accanto al blocco del primo seme |
| `foto/sorgenti-<set>.png` | ogni modello statico, poi allineato ai vani e ripulito (mobili e props via), dal davanti e dal retro |
| `foto/catalogo-<set>.png` | i tasselli estratti, uno per tassello |
| `foto/<set>-lotto.png`, `foto/<set>-blocco.png`, `foto/<set>-blocco-due-lati.png` | i primi tre semi con un edificio, su un lotto e sul lotto di un blocco; il blocco da due lati |
| `foto/moderna-accanto-a-villa-t543.png`, `foto/accanto-a-t543.png` | il confronto con T543 |

## Che cosa ha insegnato, in ordine

1. **I modelli ricchi si estraggono, ma non coi nomi**: lo Scultore del banco disegna la scala e i mobili nello stesso «legno» del rivestimento; i
   mobili e le scale si riconoscono per forma (la colonna che arriva al soffitto, il pezzo tozzo e basso, il pezzo a gradini). Restano dentro le
   cose sottili, larghe o alte che non sono edilizia (la caldaia grande, una mensola).
2. **Un passo di piano diverso dal vano si porta, un gradino no**: i piani di 34-36 voxel a 20 si portano a 32 (un piano su un vano), ma i gradini
   di 4 voxel diventano di 3,75 e il cammino non li sale: vanno resi rampa. Un modello fatto per i vani (D5) non ne avrebbe bisogno.
3. **La massa dev'essere un inviluppo**: i modelli ricchi hanno porticati, terrazze e volumi sfalsati sull'orlo; con la massa rigida di T557 l'onda
   rifiuta ogni blocco. Ma l'inviluppo ha due trappole: il porticato dentro l'impronta (l'onda riempie l'impronta di vani d'orlo, una lama di vetro
   o un paletto) e l'aria al posto del tetto (il vano d'aria pesa cento volte un tetto e l'onda lo preferisce, lasciando sotto solo ciò che regge
   il cielo). L'orlo distinto dall'interno, la terrazza sì e l'aria no.
4. **Le impronte si misurano in pochi secondi e decidono la massa**: la locanda regge solo 2 × 2 accanto ad altri edifici; le officine non reggono
   una sala grande di un piano solo. Misurate una volta per set, l'onda non rifiuta più nessun seme.
5. **La strada è solo strada**: i cortili della sorgente portano pezzi di muro (vetri, paletti) che l'onda spargeva per le strade.
6. **Due modelli valgono più di quattro semi**: i modelli del banco sono uguali a ogni seme; due modelli dello stesso bersaglio danno firme diverse
   e la varianza dell'onda sale al 26-33 %.
7. **Il dettaglio per superficie c'è, il quartiere no**: il metro di T543 è anche densità e terreno (giardini, cortili, tetti arredati), che una
   massa rada sul selciato della sorgente non dà.

## Che cosa non fa

I tasselli non variano per seme (i modelli del banco sono uguali a ogni seme). Le lame di vetro di `moderna` restano dove l'onda mette un porticato
accanto a una facciata continua. La caldaia grande di `steampunk/1` e qualche mobile sottile restano. Il terreno è in piano e la strada è il selciato
della sorgente, senza giardini. Il cammino del kernel è misurato sul primo seme con un edificio, non su tutti. Niente è nel kernel, nel renderer o
sul filo: le due `wfc` del set le costruisce il laboratorio, `insiemi/*.json` non lo legge nessuno. I tempi sono di una macchina carica di altri
agenti.
