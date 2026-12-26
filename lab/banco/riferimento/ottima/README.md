# Il riferimento dell'ottima: il forte dell'autore (T371, D53)

L'autore (13/11, D53): il forte disegnato a mano (`docs/img/castello-gargantuan-handmade.png`:
cortili come unioni di rettangoli, mura irregolari con torri agli angoli, mastio su più piani) fissa lo standard della qualità «ottima». Non
ci si aspetta che i modelli di oggi lo raggiungano: è il riferimento. La prima versione (**v1**, 15/11) misurava `lab/mjx/models/handmade/forte-handmade.xml`
sotto la semantica di prima; dal 26/12 la versione corrente è la **v2**, su `lab/mjx/models/handmade/forte-handmade-mj.xml` (la copia che T533 ha
portato alla semantica di MarkovJunior di mxgmn, ADR-0278), perché il riferimento è **versionato**: una versione nuova sostituisce le misure, la
scala resta e `forte-v1.*` rimane come storia. La scala del forte è quella di
D61 (A2): **10 voxel per casella, 50 × 50 caselle** (`REFERENCE_VPT`); il programma e i suoi 500 × 500 × 150 voxel non cambiano, la sua voce
nella libreria è di T404. La decisione è [ADR-0210](../../../../docs/adr/0210-il-forte-dell-autore-riferimento-dell-ottima.md).

```bash
npx vite-node lab/scripts/banco-ottima.ts -- --riferimento [--versione v2] [--semi 1,2,3]   # il forte: forte-<v>.json (i tratti, l'impronta), .xml (la copia ferma), .png (i quattro lati), -viste.txt; 7-8 s a seme
npx vite-node lab/scripts/banco-ottima.ts -- [--solo argon-giro2,rocca] [--semi 1,2,3] [--taglia gargantuan] --json giudizi.json --tabella tabella.md   # ogni forte contro il riferimento
npx vite build --mode development --outDir .tmp/dist-dev && npx vite preview --outDir .tmp/dist-dev --port <n> --strictPort
node lab/scripts/foto-ottima.mjs --url http://localhost:<n>/lab/3d/ [--versione v1] [--vpt 10]   # la foto nel laboratorio 3D, Chrome headless sulla GPU (localhost: la preview non ascolta su 127.0.0.1)
npx vitest run lab/tests/ottima.test.ts
```

Nessuna chiamata ai modelli: costo in dollari zero. **Una versione nuova del forte**: `--riferimento --versione v2` prende `REFERENCE_FILE` com'è in quel momento e scrive `forte-v2.*` insieme alla sua copia ferma `forte-v2.xml`, poi `REFERENCE_VERSION` in `../ottima.ts` passa a `v2` e la tabella si rifà; `forte-v1.*` resta come storia. **Il test e il banco leggono la copia ferma** della versione corrente (`referenceXmlPath` in `../ottima.ts`, mai il file vivo su cui l'autore lavora): che `REFERENCE_FILE` cambi resta un avviso del banco, mai un rosso della suite.

## Il forte v2 (e il confronto con la v1)

`forte-v2.json` e `forte-v2.xml`: `lab/mjx/models/handmade/forte-handmade-mj.xml` al commit `09f7eb49` (portato da T533 alla semantica di mxgmn, approvato il 26/12), 500 × 500 × 148 voxel, tre semi (5,3-5,7 s l'uno in Node), i tratti di ognuno e la media; la varietà fra i semi (`planDistance`, la misura che il kernel rimanda allo Scultore) è **0,835** (0,929 nella `v1`). `forte-v2-viste.txt` è ciò che lo Scultore vedrebbe di lui con le viste in testo del kernel (`viewsText`, ≈ 4 493 token stimati).

![il forte v2 dai quattro lati](forte-v2.png)

La foto nel laboratorio 3D vuole il browser: resta quella della `v1` (`forte-v1-lab3d.png`).

Confronto tratto per tratto fra la **v1** (`forte-handmade.xml` al commit `394783b5`, semantica di prima) e la **v2** (`forte-handmade-mj.xml` al commit `09f7eb49`, semantica di mxgmn; media sui semi 1, 2, 3):

| tratto | v1 | v2 | differenza (v2 vs v1) |
|---|---|---|---|
| pianta coperta (`footprintTiles`, caselle, fuori scala) | 745.7 | 1316.3 | +570.7 (+77 %) |
| angoli convessi (`corners`, fuori scala) | 43.7 | 53 | +9.3 (+21 %) |
| cortile (`courtyard`) | 45,8 % | 50,2 % | +4,4 punti |
| cortile a rettangoli (`courtyardBends`) | 22.7 | 24 | +1.3 |
| mura irregolari (`wallBends`) | 39.7 | 49 | +9.3 |
| torri agli angoli (`cornerTowers`) | 88,2 % | 93,6 % | +5,4 punti |
| torri (`towers`) | 9.7 | 14.7 | +5.0 |
| mura (`wallHeight`, viandanti) | 1,70 | 1,68 | −0,02 |
| cima (`topHeight`, viandanti) | 5,33 | 5,87 | +0,53 (seme 1 a 7,47 vs 5,87) |
| sagoma (`skyline`) | 7.3 | 5.3 | −2.0 |
| piani raggiunti (`storeys`) | 3.3 | 4 | +0.7 (semi: 5, 4, 3 vs 4, 3, 3) |
| piani in quota (`upperStoreys`) | 2.3 | 3 | +0.7 (semi: 4, 3, 2 vs 3, 2, 2) |
| piani con stanze (`roomFloors`) | 6.3 | 9 | +2.7 (semi: 12, 9, 6 vs 9, 4, 6) |
| merlature (`crenels`) | 81,5 % | 82,6 % | +1,1 punti |
| aperture (`openings`) | 8,1 % | 11,9 % | +3,8 punti |
| mastio lontano dal portone (`keepFromGate`) | 0,573 | 0,223 | −0,350 (semi: 0,29, 0,21, 0,17 vs 0,72, 0,51, 0,49) |
| varietà fra i semi (`variety`, fuori scala) | 0.929 | 0.835 | −0.094 |

Che cosa cambia passando dalla `v1` alla `v2`: la traduzione con i piani a moneta non perde né il cortile aperto né i piani raggiunti né le torri — al contrario, pianta (+571 caselle), cortile (50 % vs 46 %), torri (14.7 vs 9.7), piani raggiunti (4 vs 3.3), piani in quota (3 vs 2.3) e piani con stanze (9 vs 6.3) salgono tutti. Perde invece sulla distanza fra mastio e portone (**`keepFromGate` scende da `0,57` a `0,22`** perché nei semi 1-3 della `v2` il mastio nasce vicino al portone), sulla **sagoma (`skyline` da `7.3` a `5.3`)** per la grande terrazza uniforme che lascia meno quote sopra l'1,5 % del costruito, e sulla **varietà** (`0,84` vs `0,93`).

## Il forte v1 (storia)

`forte-v1.json` e `forte-v1.xml`: `lab/mjx/models/handmade/forte-handmade.xml` al commit `394783b5` (15/11), 500 × 500 × 148 voxel, tre semi (6-7 s l'uno in
Node), i tratti di ognuno e la media; la varietà fra i semi (`planDistance`, la misura che il kernel rimanda allo Scultore) è **0,93**: a ogni
seme il cortile, il mastio e le torri sono altrove, è un altro forte, ben oltre la fascia 0,15-0,6 che il prompt dice a chi scrive.

![il forte v1 dai quattro lati](forte-v1.png)
![il forte v1 nel laboratorio 3D a 10 voxel per casella, il viandante nel portone](forte-v1-lab3d.png)

I quattro lati sono a cartone, un pixel per voxel, seme 1; nel laboratorio (`?modello=forte-handmade&vpt=10`) il viandante nel portone alla scala
del gioco (le misure in viandanti sono in [`../forte-scala.md`](../forte-scala.md), T403; le foto da vicino in `docs/img/forte-scala-10.png`).
`forte-v1-viste.txt` è ciò che lo Scultore vedrebbe di lui con le viste in testo del kernel (`viewsText`, un carattere una casella: pianta,
altezze, fronte, lato, tre tagli; ≈ 4 400 token).

## La scala (`../ottima.ts`)

Quattordici tratti letti **dai soli voxel**, mai dalle lettere della palette (una lettera conta se ha un colore e non è nascosta; solo per le
aperture conta anche un nome che dice vetro o feritoia), così un forte di Gemini, di Claude o a mano si misura allo stesso modo. Le quote e le
altezze in viandanti non dipendono dalla densità. Un programma vale, su ogni tratto, la quota del riferimento che raggiunge (al più 1); il voto
su 10 è la media; un tratto che il riferimento non ha resta fuori dalla media.

| tratto | che cosa misura |
|---|---|
| cortile | della pianta dentro il contorno (ciò che è alto almeno una casella, e ciò che racchiude), la parte che è cortile |
| cortile a rettangoli | gli angoli rientranti del cortile: un rettangolo solo ne ha zero, un'unione di rettangoli molti |
| mura irregolari | gli angoli rientranti del contorno esterno (mura che girano, torri che sporgono) |
| torri agli angoli | degli angoli convessi del contorno, la parte con una torre entro una cella (un quarto di casella) |
| torri | le masse separate più alte delle mura di almeno mezza casella: torri, mastio, torre della porta |
| mura | l'altezza mediana dell'anello esterno, in viandanti |
| cima | il punto più alto, in viandanti |
| sagoma | le altezze della cima, ognuna su almeno l'1,5 % del costruito |
| piani raggiunti | i piani coperti che il corpo del kernel raggiunge a piedi dal portone (`habitableParts`, il forte girato col portone davanti, su qualunque lato stia) |
| piani in quota | di quelli, i piani almeno un viandante sopra il suolo: camminamenti, piani alti, terrazze |
| piani con stanze | i pavimenti con una stanza in cui si sta in piedi (la luce e il lato di `PARTS`) |
| merlature | la parte del perimetro con la cima a denti: corse corte con i vicini tutti e due più alti o più bassi di un voxel fino a mezza casella; il bordo di un tetto scende da un lato solo e non conta |
| aperture | la parte del perimetro con un vuoto fra due pieni nella faccia (feritoie) o vetro (finestre) |
| mastio lontano dal portone | la distanza fra la massa più alta e il portone (un varco nell'anello che si passa a terra, anche sotto una torre della porta), sulla diagonale del contorno |

Il contorno si legge su celle di un quarto di casella: una cella è «alta» se metà delle sue colonne arrivano a una casella (le mura; non
una siepe, una staccionata, un pozzo); un varco dell'anello fino a una casella e mezza (un portone senza torre) è chiuso per il riempimento
che decide che cos'è fuori, così il cortile resta cortile. La varietà fra i semi è accanto, non nel voto.

## I forti contro il riferimento v2 (semi 1, 2, 3; valore e, fra parentesi, la quota del riferimento)

Le taglie degli Scultori alla densità della loro voce (`structureVoxels`, `vptOf`): dal T405 (ADR-0209) gli stessi voxel di prima a 16 voxel
per casella, quindi più alti in viandanti; dal T533 (ADR-0278, contratto 0.11) tutti i programmi girano con la semantica dell'originale (`mj`).
Tutti e 16 i forti del banco compilano e finiscono nel tempo con la semantica di oggi (`giudizi.json` e `tabella.md` rifatti contro la `v2`).

| programma | voto | cortile | cortile a rettangoli | mura irregolari | torri agli angoli | torri | mura | cima | sagoma | piani raggiunti | piani in quota | piani con stanze | merlature | aperture | mastio lontano dal portone | varietà |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **il forte dell'autore v2** · 500 × 500 × 148 a 10 | 10,0 | 50 % (100 %) | 24 (100 %) | 49 (100 %) | 94 % (100 %) | 14.7 (100 %) | 1,68 (100 %) | 5,87 (100 %) | 5.3 (100 %) | 4 (100 %) | 3 (100 %) | 9 (100 %) | 83 % (100 %) | 12 % (100 %) | 0,22 (100 %) | 0.83 |
| Argon, T355 giro2 (voto 9) · Enorme, 150 × 150 × 120 | 6,0 | 41 % (81 %) | 9 (38 %) | 8.7 (18 %) | 100 % (100 %) | 6 (41 %) | 1 (59 %) | 3,29 (56 %) | 8.7 (100 %) | 2 (50 %) | 1 (33 %) | 3 (33 %) | 29 % (35 %) | 25 % (100 %) | 0,24 (100 %) | 0.16 |
| Argon, T355 giro3 (voto 7) · Enorme, 150 × 150 × 120 | 5,4 | 47 % (94 %) | 13 (54 %) | 9.3 (19 %) | 100 % (100 %) | 7 (48 %) | 1,04 (62 %) | 2,67 (45 %) | 9 (100 %) | 0 (0 %) | 0 (0 %) | 4 (44 %) | 14 % (18 %) | 49 % (100 %) | 0,16 (70 %) | 0.35 |
| Carbon, T391 giro2 (voto 9) · Enorme, 150 × 150 × 120 | 5,1 | 28 % (56 %) | 13 (54 %) | 7.3 (15 %) | 82 % (88 %) | 5 (34 %) | 1,2 (71 %) | 4,49 (76 %) | 8.7 (100 %) | 0.3 (8 %) | 0 (0 %) | 2 (22 %) | 37 % (45 %) | 28 % (100 %) | 0,11 (48 %) | 0.61 |
| Carbon, T391 giro3 (voto 7) · Enorme, 150 × 150 × 120 | 6,2 | 38 % (75 %) | 15.3 (64 %) | 7.7 (16 %) | 78 % (83 %) | 6.7 (45 %) | 1,03 (61 %) | 5 (85 %) | 10 (100 %) | 2 (50 %) | 1 (33 %) | 3 (33 %) | 24 % (29 %) | 27 % (100 %) | 0,21 (95 %) | 0.44 |
| Carbon, T391 giro1, Grande (voto 8) · Grande, 100 × 100 × 80 | 5,0 | 26 % (51 %) | 4 (17 %) | 4.7 (10 %) | 61 % (65 %) | 4 (27 %) | 1 (59 %) | 3,33 (57 %) | 13.7 (100 %) | 2 (50 %) | 1 (33 %) | 2 (22 %) | 24 % (29 %) | 26 % (100 %) | 0,16 (73 %) | 0.35 |
| Hydrogen, T391 giro3, Grande (voto 7) · Grande, 100 × 100 × 80 | 4,5 | 11 % (22 %) | 3 (13 %) | 5.3 (11 %) | 50 % (53 %) | 2.3 (16 %) | 1,21 (72 %) | 3,13 (53 %) | 13 (100 %) | 2 (50 %) | 1 (33 %) | 3 (33 %) | 0 % (0 %) | 26 % (100 %) | 0,15 (68 %) | 0.34 |
| Opus 5.5, T392 giro1 (voto 9) · Enorme, 150 × 150 × 120 | 4,8 | 31 % (61 %) | 6 (25 %) | 20 (41 %) | 0 % (0 %) | 1 (7 %) | 1,67 (99 %) | 3 (51 %) | 6 (100 %) | 1.3 (33 %) | 0.7 (22 %) | 3 (33 %) | 27 % (32 %) | 23 % (100 %) | 0,14 (61 %) | 0.13 |
| Opus 5.5, T392 giro2 (voto 9) · Enorme, 150 × 150 × 120 | 5,2 | 28 % (55 %) | 7 (29 %) | 8 (16 %) | 100 % (100 %) | 6 (41 %) | 1 (59 %) | 3 (51 %) | 7 (100 %) | 1.3 (33 %) | 0.7 (22 %) | 3 (33 %) | 28 % (34 %) | 9 % (74 %) | 0,17 (78 %) | 0.03 |
| Opus 5.5 via OpenRouter, T402 giro1 (voto 6) · Enorme, 150 × 150 × 120 | 4,9 | 45 % (89 %) | 4.3 (18 %) | 12.3 (25 %) | 31 % (33 %) | 3.3 (23 %) | 1,33 (79 %) | 3,04 (52 %) | 5.7 (100 %) | 1.3 (33 %) | 0.7 (22 %) | 2 (22 %) | 22 % (26 %) | 11 % (89 %) | 0,16 (70 %) | 0.43 |
| Sonnet 5.5, T392 giro1 (voto 9) · Enorme, 150 × 150 × 120 | 5,8 | 38 % (75 %) | 9.3 (39 %) | 10.7 (22 %) | 73 % (78 %) | 12 (82 %) | 1,69 (100 %) | 4 (68 %) | 6.7 (100 %) | 2 (50 %) | 1 (33 %) | 3 (33 %) | 16 % (19 %) | 6 % (54 %) | 0,15 (65 %) | 0.28 |
| Fable 5.1, T392 giro2 (voto 8) · Enorme, 150 × 150 × 120 | 5,6 | 31 % (62 %) | 5 (21 %) | 8 (16 %) | 100 % (100 %) | 6 (41 %) | 1 (59 %) | 3 (51 %) | 6 (100 %) | 2 (50 %) | 1 (33 %) | 3 (33 %) | 28 % (34 %) | 10 % (85 %) | 0,25 (100 %) | 0.00 |
| il forte del banco delle taglie (T346, a mano) · Enorme, 150 × 150 × 120 | 3,6 | 40 % (80 %) | 7 (29 %) | 0 (0 %) | 0 % (0 %) | 1 (7 %) | 1,03 (61 %) | 3,21 (55 %) | 5 (94 %) | 2 (50 %) | 1 (33 %) | 2 (22 %) | 51 % (62 %) | 1 % (7 %) | 0 (0 %) | 0.13 |
| la rocca scritta come lo Scultore (T354, a mano) · Enorme, 150 × 150 × 120 | 5,3 | 44 % (88 %) | 5 (21 %) | 10 (20 %) | 100 % (100 %) | 6 (41 %) | 1 (59 %) | 3,33 (57 %) | 6 (100 %) | 2 (50 %) | 1 (33 %) | 3 (33 %) | 23 % (28 %) | 5 % (42 %) | 0,15 (65 %) | 0.00 |
| il forte grande di T339 (a mano, il riferimento di prima) · 384 × 384 × 96 a 12 | 5,9 | 61 % (100 %) | 11.3 (47 %) | 28 (57 %) | 100 % (100 %) | 10.7 (73 %) | 1,33 (79 %) | 4,28 (73 %) | 4.3 (81 %) | 0.3 (8 %) | 0 (0 %) | 0 (0 %) | 22 % (27 %) | 30 % (100 %) | 0,19 (84 %) | 0.97 |
| la rocca di frontiera del cantiere (T181, a mano) · 120 × 120 × 96 a 16 | 5,9 | 24 % (47 %) | 4 (17 %) | 3.7 (7 %) | 83 % (88 %) | 5 (34 %) | 1,55 (92 %) | 4 (68 %) | 5.7 (100 %) | 3 (75 %) | 2 (67 %) | 0 (0 %) | 21 % (25 %) | 31 % (100 %) | 0,22 (100 %) | 0.86 |
| la villetta, la risposta offline (T354): non un forte · Enorme, 150 × 150 × 120 | 3,9 | 0 % (0 %) | 0 (0 %) | 5.3 (11 %) | 0 % (0 %) | 1 (7 %) | 2,71 (100 %) | 3,4 (58 %) | 14 (100 %) | 2 (50 %) | 1 (33 %) | 3 (33 %) | 0 % (0 %) | 22 % (100 %) | 0,12 (53 %) | 0.27 |

Che cosa dicono:

- **Gli Scultori stanno fra 4,5 e 6,2 su 10** (prima contro la `v1` stavano fra 4,6 e 6,5): Carbon giro3 (6,2), Argon giro2 (6,0) e Sonnet (5,8)
  in testa; il voto dell'Artista continua a non seguire la scala (Opus col voto 9 fa 4,8-5,2). Il forte grande di T339 e la rocca di frontiera
  del cantiere (T181) fanno 5,9; la rocca scritta come lo Scultore 5,3; il forte del banco delle taglie 3,6.
- **Dove sono vicini**: la sagoma (quasi tutti 100 % contro il `5.3` della `v2`), la quota del cortile (26-47 % all'Enorme contro 50 %), le aperture
  (quasi tutti oltre il `12 %` della `v2`), il rapporto `keepFromGate` (che nella `v2` è `0,22`, quindi molti lo raggiungono, ma solo perché la
  `v2` stessa ha il mastio vicino al portone).
- **Dove mancano**: il cortile resta un rettangolo cresciuto a passi (3-15.3 angoli rientranti contro 24) e il contorno lo segue (4.7-20 contro 49);
  le torri sono meno (2.3-12 contro 14.7); le mura sono basse (1-1,33 viandanti contro 1,68, tranne Opus giro1 e Sonnet a 1,67-1,69) e la cima
  pure (2,67-5 contro 5,87); **0-2 piani raggiunti e 0-1 in quota** (contro 4 e 3 della `v2`, e 3-9 piani con stanze: con la semantica `mj` Argon
  giro3 resta a 0 piani raggiunti e Carbon giro2 a 0.3, Opus a 1.3); le merlature stanno sul mastio o sulle torri, non su tutto l'anello (0-37 %
  contro 83 %). Il forte di T339 ha la composizione (cortile 61 %, 28 angoli, 10.7 torri) e non gli interni (0.3 piani raggiunti, nessuna stanza).
- **La varietà**: il forte dell'autore `v2` 0,84 (`v1` 0,93), gli Scultori 0,00-0,61 (Fable 0,00 e Opus giro2 0,03 quasi fermi), le rocche a mano 0,00 e 0,86.
- **I limiti della scala**: i tratti generici (mura, cima, sagoma, piani, aperture) danno punti a ogni edificio, e la villetta, che non è un forte,
  fa 3,9 con zero su cortile, angoli, torri e merlature: la scala misura la distanza dal forte, non giudica una fattoria. I piani raggiunti sono
  quelli della camminata del kernel (il corpo largo 0,44 caselle, un gradino di un quinto): il forte dell'autore `v2` ne ha 3-5 raggiunti (media 4) su 6-12 piani con stanze.

## Il metro nel prompt dello Scultore (ADR-0210)

Nel prompt delle strutture (`universe/prompts/agents/sculptor.md` dopo `<!-- strutture -->`) il forte è **un metro, non un esempio**: ADR-0183 ha
misurato che un programma nel prompt si copia (T337), quindi la sezione «The measure of «done well»: the reference fort» lo descrive in dieci righe
(il cortile unione di rettangoli, la cinta col corridoio e il camminamento raggiunto dalle scale, le torri cave sugli angoli e lungo i lati, la torre
della porta, il mastio lontano dal portone su più piani, le caserme, la strada, un altro forte a ogni seme) e dice di fare lo stesso per il proprio
concetto, senza copiare il forte in una fattoria. Il forte vi è detto in voxel (500 × 500, la scatola della gargantuesca), non in caselle: è a 10
voxel per casella e lo Scultore scrive a 16 (T405), così le sue 50 caselle non dicono a chi scrive una scatola che non ha (T408). Il prompt delle strutture resta **sotto la misura che aveva prima** (16 023 caratteri dopo T405 il 17/11,
≈ 4 900 token a 3,26 caratteri per token come li ha contati T325; ora 16 010; prima di T405 15 933): ciò che il metro aggiunge l'hanno reso i doppioni di ciò che la richiesta
già dice (`bodyLine`, `BLOCKS`); `tests/sculptor-structures.test.ts` lo tiene lì.

## Ciò che non è provato

- **Lo Scultore vero col metro nel prompt**: nessuna chiamata qui; se il metro cambia i forti di Gemini e di Claude lo dice un giro come quello di
  T355 (`lab/scripts/scultore-gemini.ts`), misurato con questa scala.
- **La voce del forte nella libreria** (`vpt: 10`, il blocco di 3 × 3 luoghi) è di T404; qui il forte si misura dal suo programma a 10.
- **La foto nel laboratorio 3D della `v2`** (`forte-v2-lab3d.png`): vuole il browser; per ora resta quella della `v1` (`forte-v1-lab3d.png`).
