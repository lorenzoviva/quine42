# La taglia minima abitabile: nessun edificio sotto 3 × 3 caselle di pavimento (T700)

Data: 2026-12-15 · Richiesta: l'autore, 15/12 ([`to-do-2026-12-15.md`](../userchats/to-do-2026-12-15.md)), guardando le foto di T688 · Nasce da:
le miniature di T675 ([`lab/banco/miniature/`](../../lab/banco/miniature/README.md)), lo stile di thalassa di T688
([`lab/banco/stile-thalassa/`](../../lab/banco/stile-thalassa/README.md)), le taglie ([ADR-0092](../adr/0092-le-taglie-di-dnd.md)), ciò che entra
nella taglia ([ADR-0179](../adr/0179-cio-che-entra-nella-taglia.md)), le strutture a 16 ([ADR-0209](../adr/0209-le-strutture-a-16-voxel-per-casella.md)),
la casa che usa la Grande ([ADR-0213](../adr/0213-la-casa-che-usa-la-grande.md)), le case alla misura del lotto
([ADR-0289](../adr/0289-le-case-alla-misura-del-lotto.md)), gli edifici né casetta né Grande ([ADR-0334](../adr/0334-gli-edifici-ne-casetta-ne-grande.md)),
il fantasma ([ADR-0366](../adr/0366-il-fantasma-di-cio-che-non-e-ancora-fatto.md)), la casa comune piccola che si entra (T685, in integrazione con
T699) · Misure: `lab/scripts/taglia-minima.ts`, le uscite e le foto in [`lab/banco/taglia-minima/`](../../lab/banco/taglia-minima/README.md) ·
Domande: [`domande/T700.md`](../pipeline/domande/T700.md).

> Livello 3 — [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md) · I dettagli: [`taglie.md`](../architettura/taglie.md),
> [`lotti.md`](../architettura/lotti.md), [`markovjunior-modelli.md`](../architettura/markovjunior-modelli.md),
> [`strutture-modulari.md`](../architettura/strutture-modulari.md).

## In breve

- **La soglia** (§ 1): al piano terra, raggiunte a piedi dalla porta, almeno **9 caselle² di pavimento dove un corpo cammina, larghe almeno 3**
  (un monolocale di circa 9 m²: una casella è circa un metro, la persona è alta 1,5). Misurata sulla stessa camminata dei controlli dello Scultore
  (`walkIn`), tarata su scatole note: un monolocale di 3 × 3 dentro dà 9,09 caselle² e 3,00 di larghezza, la Media di oggi al più 5,35 e 2,30.
- **Le misure** (§ 2): nei sei universi, entro 3 luoghi dal centro, **71 lotti su 147** con un edificio che si entra sono sotto la soglia (thalassa 34
  su 40, aurora 18 su 20, astra 12 su 12); **tutti** i lotti che indossano una Media o un edificio della classe `building` (67 su 67) e 4 Grandi su
  80. Nelle librerie nessuna voce Media o `building` passa: **in una scatola di 2,5 caselle 9 caselle² di pavimento non entrano, per geometria**.
- **Le vie** (§ 3): dodici, ma una sola radice: la scatola della Media (2,5 caselle a 20 voxel per casella, la metà della Grande nella scala di D&D)
  è la casa dei lotti piccoli, della casa comune, delle strutture chieste Medie, e nessun controllo misura il pavimento sotto la Grande.
- **Perché è tornato** (§ 4): ogni task ha misurato rispetto alla scatola della classe, o solo dalla Grande in su, o solo per ciò che nasce dopo;
  nessuno ha scritto la misura assoluta di un edificio abitabile, e la scatola della Media non è mai stata messa in dubbio.
- **La regola** (§ 5): la soglia in un punto del kernel (`HABITABLE` e una misura sola, imposta all'ingresso nella libreria e letta dove il mondo
  sceglie), e la scala degli edifici rifatta dal metro: **la Media diventa il monolocale di 4 × 4 × 4 caselle a 16 voxel per casella**, la classe
  `building` resta a ciò che non si entra (pozzo, fontana, edicola, forno, pompa).
- **La catena** (§ 6): sei task, TM1-TM6, ≈ 20 % della settimana; le riscolture dei sei universi ≈ 6 $ per le Medie e le case comuni piccole,
  ≈ 18 $ con le Grandi sotto la soglia; un ingrandimento gratuito per densità dove regge (6 voci, 31 lotti). `T676a` e `T676e` assorbiti, `T676b` ridotto, `T676c` e `T676d`
  invariati (§ 7). Sette domande per l'autore (§ 8).

## 1. La soglia e come si misura

**Le parole dell'autore** (15/12): «una casa di due tiles cube non è abitabile … un giocatore avrebbe difficoltà a entrarci, e se ci riesce dentro ci
starebbe lui e un singolo mobile … questa immagine [la colonna votiva di corallo di thalassa], in dimensioni del primo piano, potrebbe essere
realisticamente la più piccola (9 tiles quadre di pavimento) … un monolocale di circa 9 metri quadri: un capanno per gli attrezzi, una tenda indiana,
un igloo».

**La scala del mondo.** Nessun documento la dice, ma le misure la implicano: la persona è alta 1,5 caselle (`person`, `src/mj/classes.ts`), la luce di
un piano 1,875 (`PARTS.storey`), la porta 0,69 × 1,875 (`PARTS.door`): **una casella è circa un metro** (1,1-1,2 m se la persona è di 1,7). 9 caselle²
sono il monolocale dell'autore.

**La misura** (`floorOf` in `lab/scripts/taglia-minima.ts`): sulla camminata dei controlli dello Scultore (`walkIn` in `src/kernel/forms.ts`: dal
suolo davanti, attraverso la porta che l'azione `open` toglie, coi passi e i salti del mondo), al piano terra (il piano raggiunto più basso,
`storeysOf`), le colonne dove sta il centro di un corpo con qualcosa sopra, allargate del mezzo corpo (`BODY_R`, il corpo è un quadrato come lo legge
`rampBlocks`): sono **le caselle di pavimento calpestabile**. **Largo dentro**: il lato corto del riquadro di quel pavimento, preso sulle file larghe
almeno un corpo (la via della porta non lo allarga; un tramezzo, una scala o un camino in mezzo non lo stringono). Un voxel di tolleranza. Accanto,
per informazione: **la sala**, il quadrato più grande del pavimento nelle stanze come sono divise (una scala, un tramezzo lo spezzano); **in piedi**, lo
stesso quadrato sotto un soffitto di un piano (il corpo urta a 0,7 caselle, `surfaces(…, ceil(0.7 vpt))`, quindi si cammina anche sotto un soffitto di
una casella: la miniatura «si entra»).

**La taratura** (`taglia-minima.ts --taratura`, scatole con muri di 2 voxel, una porta di 12 × 30 voxel, il tetto piatto):

| scatola di prova | pavimento dalla porta | largo dentro | sala | verdetto |
|---|---|---|---|---|
| un monolocale di 3 × 3 caselle dentro (48 voxel a 16) | 9,09 | 3,00 | 3,00 | passa |
| lo stesso a 20 voxel per casella (60 voxel) | 9,06 | 3,00 | 3,00 | passa |
| la Media proposta, 4 × 4 caselle a 16 (60 voxel dentro) | 14,16 | 3,75 | 3,75 | passa |
| la Media di oggi, 2,5 caselle a 20 (46 voxel dentro, il massimo coi muri di 2) | 5,35 | 2,30 | 2,30 | sotto |
| un corridoio di 2 × 6 caselle dentro a 16 | 12,09 | 2,00 | 2,00 | sotto (stretto) |

**La colonna votiva** (`struttura-una-colonna-votiva-di-corallo-`, una Grande dell'Architetto, foto in `lab/banco/taglia-minima/foto/`): fuori è
larga circa 4 caselle (la torre sopra il basamento, vista di fronte, circa 3), ma i suoi muri sono spessi quasi una casella: **dentro ha 5,6
caselle² di pavimento, larghe 2,2**. Misurata dentro, è sotto la soglia che indica. Le due letture sono la domanda 1 (§ 8): il consiglio è il
pavimento dentro, perché «abitabile» è ciò che ci sta dentro (il viandante, un letto, un tavolo, una cassa), e il kernel lo misura sulla camminata.

## 2. Le misure

`npx vite-node lab/scripts/taglia-minima.ts -- universes/{neapolis,orichalcum,sidera,astra,thalassa,aurora} --raggio 3` sulle copie della run 4
(clonate da `worktrees/beta-run-4/universes/`, kernel 0.13.50, offline, senza scrivere): i lotti dei 49 luoghi entro 3 dal centro, ognuno col
programma che indossa al seme del suo lotto; ogni voce `structure` e `building` della libreria al seme 1; le masse dei complessi a 6 semi. Le tabelle
intere in [`lab/banco/taglia-minima/misure.md`](../../lab/banco/taglia-minima/misure.md).

### 2.1 I lotti

| universo | lotti (lati, muri compresi) | edifici che si entrano | sotto la soglia | per origine (sotto / lotti) |
|---|---|---|---|---|
| neapolis | 14: 10 di 5 × 5, 4 complessi | 10 | 4 | Medie dello Scultore 4/4; casa comune (Grande sul 5 × 5) 0/6; complessi 4 |
| orichalcum | 42: 20 di 7 × 7, 6 di 10 × 10, 6 di 7 × 8, 5 di 5 × 5, uno 3 × 4, uno 8 × 8 | 20 | 1 | Scultore 1/14 (il casotto dei facchini, Grande, 7,9 caselle²); casa comune 0/10; **15 fantasmi**; complessi 3 |
| sidera | 48: 25 di 7 × 7, 21 di 5 × 5, 2 di 7 × 8 | 45 | 2 | le due stamperie Medie 2/2; Grandi 0/15; casa comune (Grande, anche sui 5 × 5) 0/28 |
| astra | 12 di 4 × 4 | 12 | **12** | la capsula, casa comune dei lotti piccoli: 8,5 caselle², larga 2,6, già portata a 14 voxel per casella da T685 |
| thalassa | 40: 28 di 4 × 4, 6 di 3 × 4, 6 di 7 × 7 | 40 | **34** | casa comune 25/25 (3,2 caselle²); Medie dello Scultore 9/9; Grandi 0/6 |
| aurora | 23: 12 di 4 × 4, 3 di 3 × 4, 4 di 7 × 7 e più, 2 di 5 | 20 | **18** | case comuni del seme 13/13 (la Casetta, piena: 0; la Casa a graticcio: 3,8); Medie 4/4; l'ovile Grande 1; complessi 3 |
| **tutti** | | **147** | **71** | **ogni lotto con una Media o un `building`: 67 su 67**; Grandi 4 su 80 |

Le Medie misurate hanno da 0 a 3,2 caselle² di pavimento dalla porta (0 vuol dire che il corpo non entra: la porta di 0,65 caselle delle due Medie di
aurora, la vecchia fornace), larghe da 0,6 a 1,45; la casa comune di thalassa, sui 25 lotti, ha una stanza sola di 1,8 × 1,6 caselle.

Foto (80 pixel a casella, accanto alla persona, davanti, di lato e la pianta del piano terra con le caselle disegnate e in verde il pavimento
raggiunto dalla porta): `lab/banco/taglia-minima/foto/<universo>-<voce>.png`; per ogni universo `<universo>-a-confronto.png`, la persona, la Media
più piccola indossata, la casa comune di un lotto piccolo e di uno grande, una Grande.

### 2.2 Le librerie

Ogni voce `structure` e `building` delle sei librerie, al seme 1. Le voci del seme, che ogni libreria ha, sono contate a parte: la Casetta (0),
la Casa a graticcio (3,8 caselle²), la Fattoria (4,1) e la Locanda del Cinghiale Enorme (9,9 caselle², ma larga 1,8) sono sotto la soglia; le altre
Grandi del seme passano (10-20 caselle², larghe 3,7-5,6) ma nessuna ha una sala di 3 × 3. Le cose della classe `building`, che non si entrano
(l'edicola di neapolis, la pompa di orichalcum, il forno a legna e la fornace di thalassa, i pozzi e le fontane del seme), non contano.

| universo | Medie e `building` in cui si entra sotto la soglia | ingrandibili gratis per densità, nel loro lotto | Grandi dello Scultore sotto la soglia (indossate entro 3 luoghi) |
|---|---|---|---|
| neapolis | 3 su 3: il condominio dal portone verde, il forno di quartiere, la palazzina del forno (0-1 caselle²) | 2: il condominio a 10 voxel per casella (4,5 × 3,7 caselle, 10,7 caselle²), il forno a 9 (5,1 × 4,2), sui loro 5 × 5 | 3 (0): la rimessa delle barche, la delegazione di quartiere, la serra comunale |
| orichalcum | 0 (la casa comune dei lotti piccoli non è mai stata scolpita: il suo lotto mostra il fantasma) | — | 5 (1): il casotto dei facchini, la cava, il castello di pozzo, la torre dell'orologio, il magazzino di banchina |
| sidera | 2 su 2: le stamperie Medie (2,9 caselle²; la seconda è il riuso della prima) | 2: a 11 (4,1 × 3,5, 10,4 caselle²) sui loro 5 × 5 | 1 (1): la colombaia di lamiera |
| astra | 1 su 1: la capsula, 8,5 caselle² e larga 2,6 anche a 14 voxel per casella | 0: a 13 è larga 2,84; a 12 il gradino d'ingresso, 3 voxel, diventa più alto del passo e non si entra più | 6 (0): il memoriale, l'officina di scafo, il vivaio, la casamatta, la sala d'equipaggio, la stiva |
| thalassa | 7 su 7: la casa comune (3,2 caselle²), la casetta del fattore, del sorvegliante, del capomastro, il magazzino della calce, la sala del mercato, la vecchia fornace | 2: la casa comune a 13 (3,6 × 3,5 caselle, 8,6 caselle², porta di 2,4: sta nei 23 lotti di 4 × 4, nei due di 3 × 4 sporge un quarto di casella per lato), la sala del mercato a 11 (4,3 × 4,2); le altre ingrandite non stanno nel lotto (5,2-6 caselle) o, la fornace, non hanno pavimento | 4 (0): il capanno del molo, la cappella, la voliera, la torre di guardia |
| aurora | 3 su 3: la casa del borgomastro, la locanda, il riuso della locanda (0: la porta è di 0,65 caselle) | 0: la porta resta sotto 1,875 anche a 8 voxel per casella (1,63) | 2 (1): l'ovile col fienile, il mulino in rovina |
| **tutti** | **16 su 16** | **6, per 31 lotti** | **21 (3)** |

### 2.3 I complessi

Le masse dei moduli dei tre mondi coi complessi accesi, sei semi ciascuna. Un vano è 2 × 2 caselle coi muri sui suoi bordi: un edificio che a terra
non ha un quadrato di 2 × 2 vani coperti (stanze, portici, la scala) ha il pavimento largo meno di 3, comunque grande.

| universo | edifici misurati | senza 2 × 2 vani coperti a terra | le masse che ne fanno |
|---|---|---|---|
| neapolis | 120 | 41 | le insulae del lotto 6 su 19 (la più piccola di 1 vano), il blocco 13 su 55, le ville 6 su 12, il palazzo con le casette nel verde 10 su 16, la stazione 6 su 12; la torre nessuno |
| orichalcum | 74 | 4 | le officine nei vicoli 4 su 16 (larghe un vano) |
| aurora | 78 | 19 | il podere sparso 13 su 19 (gli annessi di 1 vano), la stazione 6 su 12; il borgo (lotto e blocco) nessuno |

La stazione è la massa dei mondi del vuoto (`body: station`): nei mondi di terra non si tesse. Il lotto, il blocco, le ville e la torre sono masse del seme; il podere sparso, il palazzo con le casette nel verde e le officine nei vicoli le ha scritte il Concilio per i quartieri delle regioni (ADR-0302). I dieci complessi indossati entro 3 luoghi non sono
stati tessuti voxel per voxel (un blocco vuole un minuto): la misura è sulle masse, che decidono gli edifici.

### 2.4 Le Grandi e le loro stanze

Le Grandi passano quasi tutte (76 su 80 lotti): 10-25 caselle² di pavimento al piano terra, larghe 3,5-6. Ma **le loro stanze sono piccole**:
nessuna Grande dello Scultore misurata ha una sala in cui stia un quadrato di 3 × 3 (tranne due: la stamperia della Corte di sidera, 3,06 a un seme,
e la cappella dei commiati di astra); il quadrato più grande va da 1,2 a 2,8 caselle, quasi sempre fra 1,8 e 2,5, perché il metodo dell'Architetto
divide il piano in campate di 28-32 voxel (la stanza minima di `PARTS.room` è 1,75 caselle). È lo stesso difetto in piccolo («ci starebbe lui e un
mobile»), ma non è quello che l'autore ha segnalato: è la domanda 4 (§ 8). Le Grandi sotto la soglia sono quasi tutte edifici che non sono
abitazioni, a cui il pavimento di `DWELLING` non si applica (cappelle, capanni, colombaie, torri, casematte, magazzini: 7-12 caselle², larghe 2,2-2,8).

### 2.5 Nel gioco

Dalla preview della build del worktree (kernel 0.13.50, offline), sulle stesse copie, in [`lab/banco/taglia-minima/browser/`](../../lab/banco/taglia-minima/README.md):

- `aurora-media-e-casetta.jpg`: in Piazza di Valmora il viandante fra la casa del borgomastro «a due piani» (la Media di 2,35 × 2,05 caselle, sopra:
  la sua porta misura 0,65 caselle, meno di metà del viandante) e la Casetta del seme, la casa comune dei lotti piccoli di aurora (sotto: 1,6 × 0,8
  caselle, larga quanto un viandante e mezzo e profonda meno di una casella).
- `thalassa-media-casa-comune-e-grande.jpg`: nel Borgo della Calce il viandante fra la sala del mercato Media (in alto a destra), la casa comune dei
  lotti piccoli (sotto) e la sala del mercato Grande dello stesso concetto (a sinistra): la Media e la casa comune sono poco più di un terzo della
  Grande per lato.
- `thalassa-dentro-la-casa-comune.jpg`: il viandante dentro la casa comune (il taglio della camera): la stanza è appena più grande di lui, e i 24
  punti dove il kernel posa qualcosa dentro (`interiorPoints`) stanno in 0,6 × 1 caselle.

## 3. Le vie per cui un edificio sotto la soglia arriva nel mondo

1. **La scatola della classe e della taglia** (`CLASSES`, `scaledTiles` in `src/mj/classes.ts`): `building` è Media di 2,5 × 2,5 × 2,5 caselle a
   20 voxel per casella («well, fountain, hut»), una `structure` Media è 2,5 × 2,5 × 2 (la Grande di 5 × 5 × 4 divisa per due, la scala di D&D).
   In 2,5 caselle, muri compresi, il pavimento interno è al più 2,4 × 2,4 = 5,8 caselle² (muri di un voxel): **nessuna Media può avere 9 caselle²**.
   La misura lo conferma: ogni voce Media o `building` delle sei librerie è sotto la soglia.
2. **I lotti piccoli e la loro classe** (`lotsOf`, `kernel.ts:6659`; `claimSizes`, `kernel.ts:6473`; `structuresHeld`, `kernel.ts:3362`): un lotto
   sotto 5 caselle è della classe `building`, quindi della Media di 2,5; dai 5 ai 6 («né casetta né Grande», ADR-0334) una struttura chiesta Media
   resta Media (`least` alza alla Grande solo dove la Grande sta, `kernel.ts:6490`); il compositore offre le voci alla taglia più grande che il lotto
   prende, cioè la Media sotto il 7. **Il limite è la scatola, non il lotto**: su un lotto di 4 × 4 starebbe una casa di 4 caselle.
3. **La casa comune dei lotti piccoli** (`commonHouseModel(house, classe)`, `modeldirector.ts:87`; `lotsOf`, `kernel.ts:6663`): una per classe di
   lotto; quella della classe `building` è scolpita nella scatola di 2,5. L'impronta di T572 (`SMALL_DWELLING`, 0,8 × 0,6 della scatola, cioè 2 × 1,5
   caselle) le impedisce di essere un giocattolo dentro la scatola, ma non di essere più piccola di quanto la scatola consente: le 25 case comuni di
   thalassa, 3,2 caselle². La capsula di astra, portata a mano a 14 voxel per casella da T685, è l'unica ingrandita: 8,5 caselle², ancora sotto.
4. **I prompt**: il Cartografo legge «medium a house» (`universe/prompts/agents/cartographer.md:12`) e «a small house, at most 4 × 4 tiles walls
   included» (`cartographer.md:65`); il Capomastro una scatola di «50×50×50 voxels = 2.5×2.5×2.5 tiles … well, fountain, hut» (`@@CLASSES@@`) e «a
   hut, a shop, a chapel is a house a person enters» (`sculptor/mason.md:12`); la richiesta dice «a building one enters, with the door at the front»
   (`modeldirector.ts:229`) col concetto com'è («a due piani», «la locanda con la cantina»). Lo Scultore fa ciò che gli si chiede nella scatola che
   gli si dà.
5. **I controlli dello Scultore sotto la Grande** (`checkOnce`, `agents/sculptor.ts:968` e `977`): porta, piani, stanze e pavimento di
   un'abitazione si misurano solo dalla Grande in su (`procedural`); per un'abitazione `building` solo l'impronta (`smallDwellingErrors`) e, con
   T685 (in integrazione), 2 caselle² di centri dove si entra (`enteredErrors`): un'entrata, non una stanza.
6. **Il validatore non misura** (`addModel` → `validateFile`, `kernel.ts:14747`: programma, scatola, tempo, appoggio): mai il pavimento (ADR-0179:
   «il validatore e i modelli del seme non applicano le misure»). Ciò che entra nella libreria senza i controlli dello Scultore tiene la sua misura.
7. **Le vie senza Scultore**: il **riuso** (`model.reuse`, `modeldirector.ts:326`: una voce della stessa classe indossata com'è; in aurora «una
   locanda con la cantina delle botti» Media è il riuso della locanda Media, in sidera la seconda stamperia Media), la **copia gratuita di un'altra
   taglia** (`ModelDirector.free`), le **carte** (portate da un universo parente, `broughtStructures` in `structureModelFor`; fatte a mano), la
   **rigenerazione** (`--rigenera modelli`: riscolpisce alla stessa taglia nella stessa scatola, quindi la stessa miniatura).
8. **Il seme**: la Casetta (1,6 × 0,8 × 1,6 caselle, piena dentro: 0) e la Casa a graticcio (3,4 × 2,1, 3,8 caselle²) sono le case comuni di aurora
   (ADR-0134; ADR-0289: «il casale del seme resta com'è»); la Fattoria del seme ha 4,1 caselle².
9. **Le Grandi che non sono abitazioni**: il pavimento di `DWELLING` (10 caselle² di centri a terra) vale solo per le abitazioni (`isDwelling`); una
   cappella, un capanno, una voliera, una torre hanno solo la stanza minima di 1,75: il capanno del molo di thalassa 7,1 caselle², il casotto dei
   facchini di orichalcum 7,9.
10. **I complessi**: le masse fanno edifici di un vano (2 × 2 caselle) o larghi un vano; le premesse (`footprint`) contano i vani, non la larghezza
    (§ 2.3).
11. **Le cose della classe `building`** (`thingClass`, `classes.ts:359`): le cose del Narratore e della Fucina che sembrano casette (la pompa, il
    chiosco, il forno, la fornace) non si entrano ma si disegnano come case (T675: la pompa vestita della Casetta); da T685 una `building` con un
    ruolo si arreda dove ha una stanza (`furnishedClass`, T685 in integrazione): il «lui e un singolo mobile».
12. **Il fantasma** (ADR-0366): l'impronta del lotto (4 × 4) e l'altezza della scatola della sua taglia; promette un edificio di 4 × 4 che, scolpito,
    sarà di 2,5. E **i lotti di 3 × 4** (thalassa 6, aurora 3, orichalcum 1): nessuna casa di 9 caselle² ci sta senza sporgere.

## 4. Perché ogni task precedente l'ha chiuso solo in parte

| task, ADR | che cosa ha fatto | perché il difetto è rimasto |
|---|---|---|
| T54, ADR-0092 | le taglie di D&D: la classe dà la scatola della sua taglia | la scala è lo spazio di una creatura, non il metro di una casa: l'edificio Medio è 2,5 caselle per «well, fountain, hut», la capanna e il pozzo nella stessa scatola; nessun minimo |
| T338, ADR-0179 | le parti abitabili a misure minime e «se l'area è piccola fai meno parti, non più piccole» | solo dalla Grande in su (`growsByRules`); la regola giusta non è mai scesa sotto la Grande, e il validatore non la applica |
| T405, ADR-0209 | le Grandi a 16 voxel per casella, 6,25 caselle | la Media è rimasta a 20 e a 2,5: il salto fra Media e Grande è passato da ×2 a ×2,5, e la porta di 1,875 non sta in una Media |
| T413, ADR-0213 | il pavimento di un'abitazione, 10 caselle² a terra e a un altro piano | solo per le abitazioni che crescono a regole |
| T428, ADR-0219 | `classFit`: un edificio piccolo rispetto alla sua scatola | relativo alla scatola: una Media che la riempie passa |
| T572, ADR-0289 | l'impronta della casa di un lotto piccolo; la Media alzata alla Grande sul lotto che la regge | relativa alla scatola (al più 2 × 1,5 caselle); l'alzata solo per la classe `structure` sui lotti di 7 o più |
| T651, ADR-0334 | gli edifici di 5-6 rifiutati negli ambienti nuovi; `--ripara` per densità | gli ambienti di prima restano, la Media resta di 2,5 sui loro lotti; `--ripara` non è mai stato applicato ai sei universi (è la voce e di T709) |
| T675 → T676a | la diagnosi; porta e piani a ogni taglia, una Media con un piano | la scatola resta di 2,5: una Media con la porta e il piano giusti ha comunque al più 5,8 caselle² |
| T685, ADR della casa comune piccola | la casa comune dei lotti piccoli si entra (2 caselle² dove si entra); la capsula di astra a 14 voxel per casella | la soglia è un'entrata, non una stanza; l'ingrandimento è a mano, su un universo, e arriva a 8,5 |
| T690, ADR-0366 | il fantasma al posto della Casetta e della Casa a graticcio | mostra la misura del lotto, non cambia quella del modello |
| T688, ADR-0367 | lo stile di ogni edificio | passa le Medie in miniatura di thalassa a T676e |

**Il filo comune**: ogni correzione ha misurato rispetto alla scatola della classe (T428, T572), o è valsa solo dalla Grande in su (T338, T413), o
solo per ciò che nasce dopo (T651, T685); nessuno ha scritto la misura assoluta di un edificio abitabile, e la scatola della Media, che per geometria
non regge 9 caselle² di pavimento, non è mai stata messa in dubbio. Nemmeno la scala del mondo (una casella, un metro) era scritta: si deduceva dalla
persona e dal piano.

## 5. La regola unica e il punto del kernel

### 5.1 La regola

> **Un edificio in cui si entra ha, al piano terra, raggiunte a piedi dalla porta, almeno 9 caselle² di pavimento dove un corpo cammina, larghe
> almeno 3 caselle. Ciò che è più piccolo non si entra: è paesaggio costruito (pozzo, fontana, edicola, forno, pompa, colonna), senza porta né
> arredo, e non è mai la casa di un lotto.**

### 5.2 La scala degli edifici, dal metro

| | scatola (caselle) | voxel per casella | lotto (muri compresi) | piani | che cosa |
|---|---|---|---|---|---|
| cosa costruita (classe `building`) | fino a 2,5 × 2,5 × 2,5 | 20 | nessuno: sta su una casella del luogo | — | pozzo, fontana, edicola, chiosco, forno, pompa: non si entra |
| monumento (classe `monument`) | 1 × 1 × 3 | 20 | nessuno | — | colonna, statua, portale (com'è) |
| **Media** (classe `structure`) | **4 × 4 × 4** | **16 (64 voxel)** | da 3 × 3 a 6 × 6 (al più mezza casella nell'anello libero attorno a ogni edificio) | uno e il tetto | **il monolocale**: capanno, casetta, bottega, la casa comune dei lotti piccoli |
| Grande | 6,25 × 6,25 × 5 | 16 | ≥ 7 × 7 | due | com'è |
| Enorme, Gargantuesca | 9,375 e 31,25 | 16 | ≥ 10 × 10, un blocco | | come sono |

Perché 4 × 4 a 16: con muri di 2 voxel restano 3,75 caselle dentro, **14 caselle² di pavimento** (taratura § 1): il monolocale col letto, il tavolo,
la cassa, e la soglia anche con muri spessi, un focolare o una scala; la stessa densità delle Grandi, quindi le stesse parti in voxel (porta 11 × 30,
piano 30); sta esatta sul lotto di 4 × 4, e sui lotti di 5-6 è l'80-67 % del lato (oggi la Media è il 45 %, le «case giocattolo» di ADR-0334); un
piano e il tetto in 4 caselle d'altezza. La scala di D&D resta per le creature e per le Grandi in su; per gli edifici sotto la Grande comanda il metro.

### 5.3 Il punto del kernel

- **Una soglia e una misura**: `HABITABLE = { floor: 9, side: 3 }` in `src/mj/classes.ts`, accanto a `PARTS` e `DWELLING`; `habitableFloor(walk,
  vpt, base)` in `src/kernel/forms.ts`, accanto a `habitablePartsOf` e sulla stessa camminata (la misura di questo studio, portata nel kernel);
  `habitableErrors` in `src/mj/check.ts` col motivo per lo Scultore («pavimento: 3,2 caselle² dalla porta, un edificio in cui si entra ne vuole
  almeno 9, larghe 3: il corpo della casa occupa la scatola, i muri sottili»).
- **Imposta in un punto: l'ingresso nella libreria** (`Kernel.addModel` → `Validator.validateFile` dei `models/*.xml`): un modello della classe
  `structure`, a ogni taglia (è la classe di ciò che si entra), sotto la soglia non entra, da qualunque via arrivi: Scultore, rigenerazione, copia
  di un'altra taglia, carta, editor. Lo Scultore la vede prima, nei suoi controlli a ogni taglia (`checkOnce`, dove T676a portava porta e piani),
  per non sprecare un tentativo. Vale per ciò che entra da ora (regola 2: tutto il generato passa dal validatore); le voci di prima non passano di
  nuovo dal validatore al caricamento, come per gli ambienti.
- **Letta dove il mondo sceglie**: il kernel scrive nella voce la misura di una voce che non la dice (`ModelInfo.floor`, al seme 1, una volta, pura;
  come `dressed`, mai il Concilio); il compositore (`structuresHeld`) e il riuso (`model.reuse`) non offrono per un luogo nuovo una voce sotto la
  soglia; i lotti dei luoghi già fatti indossano ciò che indossavano finché la voce non è ingrandita o riscolpita (niente fantasmi nuovi dove oggi
  c'è una casa).
- **Le cose costruite**: la classe `building` è il paesaggio costruito: la sua richiesta dice «non si entra: niente porta», `furnishedClass` non la
  arreda (T685 rivisto), non è mai la casa di un lotto.

### 5.4 Che cosa diventano i Medi di oggi

- **Il paesaggio costruito** (pozzo, fontana, edicola, forno, pompa, cisterna, colonna): resta com'è, classe `building`, non si entra.
- **Le case, le botteghe, i magazzini** (abitazioni ed edifici che si entrano): ingranditi alla Media nuova. Subito e gratis, dove regge,
  **l'ingrandimento per densità** (la `vpt` della voce, come `--ripara` di ADR-0334 e la capsula di T685: gli stessi voxel, più grandi; un «ponte»
  finché la rigenerazione non li riscolpisce, come lo chiama ADR-0289): 6 delle 16 Medie che si entrano, per 31 lotti, cioè la casa comune di
  thalassa a 13 voxel per casella (3,6 × 3,5 caselle, 8,6 caselle², la porta di 2,4) sui suoi 25 lotti, la sala del mercato Media di thalassa a 11,
  il condominio e il forno di neapolis a 10 e 9 sui loro 5 × 5, le due stamperie di sidera a 11. Le altre non reggono: ingrandite non stanno nel
  lotto, la porta resta bassa (le due Medie di aurora), il gradino d'ingresso diventa più alto del passo (la capsula di astra). I voxel ingranditi
  si vedono più grossi di quelli delle Grandi. Poi tutte riscolpite nella scatola nuova (≈ 0,3 $ l'una su Opus 5.5), prima le più indossate.
- **La migrazione** del contratto nuovo tiene ferme le voci di prima (la loro scatola, `vpt` 20 e la taglia di prima, come la 0.8 → 0.9 fece con
  ADR-0209): niente di già scolpito cambia da sé.
- **I lotti di 5-6**: la casa comune oggi è la Grande, che sborda di 0,6 caselle (T676b, punto 2); con la scala nuova su quei lotti va la Media,
  che non sborda (sidera ne ha 21 entro 3 luoghi, neapolis 6, orichalcum 5): una casa comune Media in più per universo, ≈ 0,3 $.

## 6. La catena

| task | che cosa | dove | dipende da | stima | browser |
|---|---|---|---|---|---|
| **TM1** | **La soglia nel kernel**: `HABITABLE`, `habitableFloor`, `habitableErrors`; i controlli delle Grandi la applicano subito (le non abitazioni sotto i 9: cappelle, capanni, torri); il censimento (`edifici-piccoli.ts`) con le colonne «pavimento» e «largo»; la scala del mondo scritta in `taglie.md`, la voce «pavimento abitabile» nel glossario | `src/mj/classes.ts`, `forms.ts`, `check.ts`, `agents/sculptor.ts` | — | 2,5 % | no |
| **TM2** | **La Media dal metro** (contratto 0.14 e migrazione): la Media di 4 × 4 × 4 a 16; i lotti fino a 6 della classe `structure` alla Media (la casa comune dei lotti piccoli compresa, con un id suo); la classe `building` solo cose costruite; `claimSizes`, `structuresHeld`, `lotsOf`, il fantasma alla misura nuova; i controlli a ogni taglia (porta, piano, stanze di T676a, un piano e il tetto per la Media, la soglia); i prompt del Cartografo e del Capomastro; la casa dei modelli locali (`MOCK_SMALL_HOUSE_PROGRAM`) di 4 × 4 | `classes.ts`, `kernel.ts`, `modeldirector.ts`, `migrations.ts`, prompt | TM1 | 7 % | sì |
| **TM3** | **Le vie senza Scultore**: il validatore rifiuta un modello `structure` nuovo sotto la soglia; `model.reuse` e il compositore non offrono voci sotto la soglia per i luoghi nuovi; `ModelInfo.floor` scritto dal kernel; la classe `building` senza porta né arredo (`furnishedClass`) | `validator.ts`, `kernel.ts`, `modeldirector.ts`, `roleinteriors.ts` | TM2 | 3,5 % | no |
| **TM4** | **Il seme**: la Casetta e la Casa a graticcio riscritte a mano come case che rispettano la soglia (la Media monolocale e una Grande), la Fattoria; vale per aurora e per ogni mondo dell'epoca del seme | `universe/models/`, `tests/` | TM2 | 2,5 % | sì |
| **TM5** | **I complessi**: un edificio di un complesso ha a terra almeno 2 × 2 vani coperti (misurato nelle prove delle masse e nelle premesse); gli annessi più piccoli diventano tettoie che non si entrano; le masse che ne fanno: del seme (le insulae, il blocco e le ville di neapolis) e scritte dal Concilio per i quartieri (il podere sparso di aurora, il palazzo con le casette nel verde di neapolis, le officine nei vicoli di orichalcum), queste ultime da rifare con l'Architetto o da stringere nel kernel | `massing.ts`, `complex.ts`, `tools/bricks/` | TM1 | 3 % | sì |
| **TM6** | **Le riparazioni dei sei universi** (assorbe T676e): l'ingrandimento per densità dove regge (gratis, uno script come `--ripara`), poi l'elenco delle riscolture coi costi e le voci di `config.json → generazione` nel formato di T709; niente spesa | `lab/scripts/taglia-minima.ts`, `tools/pipeline/config.json` | TM2, TM3, T709 | 1,5 % | no |

Fatti: TM1 in T717 ([ADR-0374](../adr/0374-la-soglia-abitabile-nel-kernel.md)), TM2 in T718 ([ADR-0377](../adr/0377-la-media-dal-metro.md): la Media di 4 × 4 × 4 a 16, i lotti dal metro
col segno `metric` dei piani nuovi, la casa comune Media con un id suo, i controlli a ogni taglia, contratto 0.14), TM3 in T719 ([ADR-0378](../adr/0378-la-soglia-abitabile-nel-validatore-e-senza-scultore.md): `HABITABLE` nel validatore/`addModel`/editor e nelle carte, `ModelInfo.floor` scritto dal kernel, compositore/`model.reuse`/`free` senza voci sotto soglia, `building` senza porta né arredo, kernel 0.14.1), TM4 in T720 ([ADR-0381](../adr/0381-le-case-del-seme-alla-soglia-abitabile.md): la Casetta monolocale Media a 16, la Casa a graticcio e la Fattoria sopra la soglia a ogni seme), TM5 in T721 ([ADR-0380](../adr/0380-gli-edifici-troppo-piccoli-dei-complessi.md): `smallBuildings`, annessi di un vano entro `annexCap`, fusioni e terrazze, kernel 0.14.2), TM6 in T722 (ingrandimento gratuito per densità `lab/scripts/taglia-minima.ts --ripara` registrato come `script: taglia-minima` in `tools/pipeline/generatore.mjs`, `regenerationTargets`/`requestOf` per `casa-comune-medium-*` e `struttura-*-medium` legacy a 4 × 4 × 4, misure dopo T718/T719 e voci `taglia-minima` in `tools/pipeline/config.json`, kernel 0.14.3).

**≈ 20 %** della settimana, tutti `claude` (TM2 a sforzo max). TM1 non cambia niente di ciò che si vede; TM2 è il passo che cambia il mondo e vuole
il browser (una Media nuova offline accanto alla persona e a una Grande). TM5 può andare in parallelo con TM2 (file diversi).

**I costi delle riscolture** (Opus 5.5 nella run 4: una Media ≈ 0,3 $, una Grande ≈ 0,6 $, fino a 0,95 $ con la revisione di stile di T688):

| universo | Medie e case comuni piccole da riscolpire | Grandi sotto la soglia (indossate entro 3 luoghi) | totale |
|---|---|---|---|
| neapolis | 3 e la casa comune Media dei 5 × 5: 1,2 $ | 3 (0): 1,8 $ | 3,0 $ |
| orichalcum | la casa comune Media dei 5 × 5: 0,3 $ (le strutture che mancano, già di T676e, ≈ 4 $ a parte) | 5 (1): 3,0 $ | 3,3 $ |
| sidera | 2 e la casa comune Media: 0,9 $ | 1 (1): 0,6 $ | 1,5 $ |
| astra | la capsula: 0,3 $ | 6 (0): 3,6 $ | 3,9 $ |
| thalassa | 7: 2,1 $ | 4 (0): 2,4 $ | 4,5 $ |
| aurora | 3: 0,9 $ (le case comuni del seme le rifà TM4, gratis) | 2 (1): 1,2 $ | 2,1 $ |
| **tutti** | **19: 5,7 $** (3,9 $ dopo l'ingrandimento gratuito di 6) | **21: 12,6 $** (le 3 indossate: 1,8 $) | **18,3 $** |

**Da coordinare**: la voce a di T709 (le undici Grandi di thalassa riscolpite per lo stile, 7-10,5 $) dopo TM1, perché quattro di quelle (il
capanno del molo, la cappella, la voliera, la torre di guardia) sono sotto la soglia e con TM1 le riscolpisce una volta sola; la voce e
(`edifici-piccoli.ts --ripara` su neapolis) è già l'ingrandimento per densità di § 5.4 e non cambia.

## 7. Come cambiano `T676a`-`T676e`

- **`T676a`** (porta e piani a ogni taglia, una Media ha un piano): **assorbito in TM2**. Le sue misure valgono, ma nella scatola nuova: in una
  Media di 2,5 la porta e il piano giusti non danno comunque una stanza.
- **`T676b`** (la copia gratuita mentre lo Scultore lavora e offline; una cosa che entra nella casa accanto): **ridotto**. La parte 1 resta com'è; la
  parte 2 nasce dalle case comuni Grandi sui lotti di 5 × 5, che con la Media di TM2 non sbordano più: resta solo la regola generale (una cosa fuori
  dai lotti evita l'impronta visibile delle strutture accanto), piccola. La domanda di T675 sulla Casetta di aurora passa qui, domanda 5, e a TM4.
- **`T676c`** (il set dei complessi dal nome): **invariato**, indipendente.
- **`T676d`** (il tetto alla ripetizione, B più le voci di C): **invariato**; tocca il compositore come TM2 (`structuresHeld`): meglio prima di TM2 o
  dopo, non insieme.
- **`T676e`** (le riparazioni a pagamento): **assorbito in TM6**. Le sue voci restano (le strutture mancanti di orichalcum, i 15 fantasmi entro 3
  luoghi), ma «ritagliare gli ambienti coi lotti 5 × 5» non serve più: con la Media nuova un lotto di 5 × 5 regge una casa vera.

## 8. Le domande per l'autore

Per intero, con le opzioni, in [`domande/T700.md`](../pipeline/domande/T700.md):

1. **La soglia**: 9 caselle² di pavimento dentro i muri, raggiunte dalla porta e larghe 3 (consiglio), o 3 × 3 d'impronta fuori?
2. **La scala**: la Media diventa il monolocale di 4 × 4 × 4 a 16, anche sui lotti di 5-6, e la classe `building` resta a ciò che non si entra?
3. **I Medi di oggi**: l'ingrandimento gratuito per densità subito dove regge, poi le riscolture (consiglio), solo le riscolture, o solo l'ingrandimento?
4. **Le Grandi**: la soglia per le nuove; le stanze di 1,8-2,5 caselle restano (consiglio) o la sala di ogni abitazione nuova va a 3 × 3?
5. **La Casetta e la Casa a graticcio di aurora** (la domanda di T675): riscritte a mano nel seme (consiglio), o case comuni sue (≈ 0,9 $)?
6. **I complessi**: almeno 2 × 2 vani coperti a terra per ogni edificio, gli annessi più piccoli tettoie (consiglio)?
7. **La catena**: tutta, TM1 subito (consiglio), o prima solo TM1-TM3?

## 9. Come si rifà

```bash
# dal worktree, con le copie della run 4 clonate in universes/ (git clone …/worktrees/beta-run-4/universes/<u> universes/<u>)
npx vite-node lab/scripts/taglia-minima.ts -- --taratura                                  # le scatole di prova di § 1
npx vite-node lab/scripts/taglia-minima.ts -- universes/{neapolis,orichalcum,sidera,astra,thalassa,aurora} --raggio 3 --semi 6 \
  --foto lab/banco/taglia-minima/foto --anche struttura-una-colonna-votiva-di-corallo- --json lab/out/t700-misure.json
npx vite-node lab/scripts/taglia-minima.ts -- universes/aurora --solo-complessi --semi 12   # solo le masse dei complessi
```

Senza chiamate e senza scrivere negli universi: legge i file tracciati e le mappe, ricarica i luoghi coi modelli locali (`reloadPlanned`), fa girare
ogni programma al seme del suo lotto. Circa 9 minuti per i sei universi.
