# ADR-0287 — Le facce fuse: meno triangoli nelle forme, lo stesso aspetto

- **Stato**: accettato
- **Data**: 2026-11-28
- **Task**: T523 (la domanda dell'autore del 26/11: come si ottimizzano vertici e triangoli in gioco)
- **Estende**: ADR-0185 (la mesh in due passate, senza le facce sul fondo), ADR-0093 (il cartone e l'inchiostro), ADR-0046 (i voxel
  luminosi), ADR-0108 (la cache delle forme)

## Contesto

`meshVoxels` (`src/mj/mesh.ts`) disegna un quadrato per ogni faccia di un voxel che tocca il vuoto: toglie le facce nascoste e, nelle forme
del gioco, quelle sul fondo (ADR-0185), ma non fonde le facce complanari. Un muro di 100 × 60 voxel sono 6000 quadrati, 12 000 triangoli e
24 000 vertici, dove un rettangolo ne basterebbe. Non lo faceva per tre ragioni di aspetto, che una fusione qualunque avrebbe rotto:

1. **la grana**: ogni voxel ha il suo tono (`0.93 + 0.1 · hash(x, y, z)`) moltiplicato nei colori dei suoi quattro vertici: due facce
   vicine non hanno mai lo stesso colore;
2. **l'occlusione ambientale** ai vertici (le due facce di lato e l'angolo davanti a ogni angolo), interpolata sulla faccia, e la diagonale
   del quadrato scelta perché resti liscia;
3. **il vento** della vegetazione, un peso per vertice che è una funzione della sua altezza (`sway`, il quadrato dell'altezza relativa).

E una quarta che viene dalla fusione stessa: **le giunzioni a T**, dove il lato lungo di un rettangolo passa per l'angolo di un quadrato
vicino; la GPU lascia ogni tanto un pixel scoperto fra i due (una crepa) e l'inchiostro del cartone ne fa un punto scuro con la sua croce
(misurato: decine di punti per foto nella prima prova).

## Decisione

1. **`meshVoxels(…, { merge: true })`** (`meshMerged`): le stesse facce di prima, trovate allo stesso modo (i voxel in ordine, sei facce
   ciascuno, `drawn` e l'occlusione di prima), in una lista per ogni verso; poi, verso per verso e fetta per fetta, da ogni faccia non ancora
   presa un rettangolo goloso. Si fondono solo facce della **stessa lettera** (colore, parte dell'inchiostro, bagliore) con la **stessa
   luce**: la stessa ai quattro angoli (un muro, un pavimento, un tetto lontano dagli spigoli; ogni faccia di ciò che brilla, che non ha
   occlusione) in due dimensioni, o la stessa alle due estremità lungo un asse (la striscia in ombra al piede di un muro) lungo quell'asse
   soltanto: così l'interpolazione sul rettangolo è quella di prima con qualunque diagonale. Una faccia
   che non si fonde resta il quadrato di prima, con la sua diagonale scelta come prima (con la grana, perché due diagonali quasi uguali non
   si scambino). Di ciò che ondeggia, un lato non si fonde mai in altezza (il peso del vento è una funzione dell'altezza): solo lungo il suolo.
   **Il vetro non si fonde**: ciò che lascia passare la luce si disegna senza scrivere la profondità, e l'ordine dei suoi triangoli è come
   si mescola; le sue facce restano i quadrati di prima nell'ordine di prima (i voxel in ordine, sei facce ciascuno), dopo l'opaco (la prima
   prova le fondeva, e le chiome di vetro di `sidera-albero-vetro` cambiavano colore a ogni faccetta).
2. **La grana nello shader**: i colori dei vertici sono senza grana e ogni vertice dice dov'è nella griglia (l'attributo `voxel`, quattro
   `Uint16`: x, y, z del motore e `VOXEL_ON`, 2); il vertex shader passa la posizione mezzo voxel dentro la faccia, il fragment shader prende
   il voxel sotto il pixel e la sua grana con lo stesso hash in 32 bit senza segno (`voxelGrainOf`, `VOXEL_GRAIN` in `materials.ts`; il `| 0`
   e `Math.imul` di JavaScript sono l'aritmetica di `uint`, provato in `tests/mesh-fusa.test.ts`) e la moltiplica al colore, anche a quello
   che un voxel luminoso emette (`addVoxelGrain` in `addGlow`: ogni materiale del mondo, della corona, delle icone). Una geometria senza
   l'attributo (il terreno, i sostitutivi, le mesh di prima) legge una costante il cui quarto numero è 0 o 1, mai 2: grana 1.
3. **Niente giunzioni a T**: sui lati di un rettangolo fuso un vertice in più in ogni punto dove sta un angolo di un'altra faccia della
   mesh (un bit per punto del reticolo), e il rettangolo coi suoi punti in n − 2 triangoli senza triangoli piatti: un ventaglio dall'angolo 0
   sui lati lontani e, al posto del primo e dell'ultimo triangolo, dove un lato vicino ha punti, un ventaglio dal terzo punto. Ogni lato di
   ogni poligono passa solo per i vertici che ha (provato).
4. **Dove**: le forme del gioco (`formMeshes` per corpi, arti e fotogrammi; `dressMeshes`; `changedBody`, `stagedBody`) fondono sempre;
   `meshVoxels` senza `merge` dà la mesh di prima byte per byte (il laboratorio, l'editor, il sito, il tornio, i controlli dello Scultore).
   **`?nonfuse`** nell'indirizzo mostra le forme di prima (un quadrato a faccia, la grana nei colori) per confrontarle, come `?classica` il
   vecchio aspetto; con lui le forme non vanno su disco (`keepsFormsHere`). `FORMS_DB_VERSION` sale a 7: le mesh salvate prima sono buone
   ma con tutti i loro triangoli.
5. **Il terreno resta com'è**, byte per byte (l'impronta «senza i modelli» non cambia): ogni casella ha il suo tono (`k0`, tredici livelli
   dall'hash della casella), le cime e i lati di due caselle vicine non hanno quasi mai lo stesso colore, e il terreno è lo 0,5 % dei
   triangoli della scena (misurato). Portare il tono nello shader come la grana si può fare, se un giorno servirà; oggi non rende.
6. **I controlli dello Scultore contano come prima** (`trianglesOf`: la copertura al più 600 triangoli, i bracci 1600): le facce prima della
   fusione, un tetto più largo di ciò che il mondo disegna. Cambiarlo cambierebbe ciò che il validatore accetta.

## Conseguenze

- I triangoli dei 99 programmi del seme a un seme: da 16,5 a 5,3 milioni (il 32 %); le strutture al 17 % (1-24 %), gli edifici della
  corona al 25 %, le persone al 74 %, i mobili al 79 %; ciò che è quasi tutto vetro (il circuito, gli schermi) come prima; gli alberi, i
  cespugli, le rocce e la copertura al 97 %: lì l'occlusione cambia a ogni faccia e non c'è niente da fondere senza cambiare l'aspetto. La
  mesh si fa in meno tempo di prima (13,2 s contro 16,8 per tutti), perché scrive meno vertici.
- In gioco (`misura-frame.mjs --mesh`, i numeri in [`docs/design/gpu.md`](../design/gpu.md) § 7): nelle città di neapolis e sidera i
  triangoli per frame scendono al 38-40 % (3,95 → 1,50 M, 7,38 → 2,96 M) e i buffer delle mesh sulla GPU a un quarto (138 → 32 MB, 154 →
  38 MB); nel seme, fatto di alberi e copertura, i triangoli al 91 % e i buffer da 40 a 15 MB. Le draw call e il tempo della GPU non
  cambiano su questa macchina, che ha margine: conta su una GPU integrata e su un telefono, da rimisurare lì.
- Le foto prima e dopo, col mondo fermo alla stessa ora: le stesse a occhio; i pixel diversi sono quasi tutti di 1-2 livelli su 255 (la
  grana calcolata nello shader invece che nei vertici), al più qualche decina oltre 32 su 1,9 milioni, sui bordi (il lato lungo e i lati
  corti di prima sono la stessa linea a meno di 1/512 di pixel). Il controllo, le stesse mesh in due caricamenti, ne ha 0.
- Il terreno byte per byte: l'impronta del terreno da solo è la stessa in tutti i 95 luoghi; quella coi modelli dei terreni cambia
  (`f3b07f5fdd12b353`, prima `0bac54d776e03d3b`), e torna quella di prima con le forme non fuse.
- Un vertice costa 8 byte in più (l'attributo `voxel`); le mesh fuse ne hanno molti meno, quindi pesano molto meno.
- Ciò che resta per la vegetazione è un livello di dettaglio (LOD) per la distanza, che non dà lo stesso aspetto da vicino: un'altra domanda.
