# La planimetria del piano dei complessi (T680)

Lo studio è [`docs/design/planimetria-complessi.md`](../../../docs/design/planimetria-complessi.md), le domande
[`docs/pipeline/domande/T680.md`](../../../docs/pipeline/domande/T680.md). Nasce dalla prova dell'autore del 5/12 in `neapolis` (run 4): nei
complessi «è come al Colosseo, mille porte da tutte le parti», le porte «sono solo arcate», «troppi sgabuzzini, a maglia, quadrati come
box delle auto»; e dalla sua proposta: una **planimetria del piano**, e le porte scritte poi da un programma MarkovJunior sulla sua base.

Qui ci sono le misure dei complessi di oggi e la prova della proposta, sui tre moduli del seme (`neapolis`, `aurora`, lo steampunk), senza
chiamate ai modelli e senza toccare il gioco: i pezzi del kernel (la massa, il set, l'onda, i passi, il cammino) sono usati come sono.

> **Dal T723 la planimetria è nel kernel** (`src/kernel/complexplan.ts`, `sheet.ts`, `planproof.ts`; ADR-0386), coi tipi di unità e i
> programmi dei piani scritti nei moduli del seme: la misura è `lab/scripts/catena-piani.ts`. Qui resta la prova di T680 e di T696: `pianta.ts`
> e `programmi.ts` sono la regola e i programmi da cui il kernel è partito (là non cambiano più), `tessuto.ts` e `porte.ts` (le stanze a
> pareti, la tromba delle scale con le porte sui fianchi, il passo delle porte) erano ciò che mancava al gioco.
>
> **Dal T724 il gioco tesse i complessi sulla planimetria** (`src/kernel/planfabric.ts`, ADR-0391): le stanze a pareti e i nuclei con le
> porte della planimetria li compone il kernel dai tasselli del set; la misura è `lab/scripts/catena-vesti.ts`. Di qui resta da portare il
> passo delle porte (`porte.ts`), che la catena fa con le aperture dal pool (C3).

```bash
npx vite-node lab/scripts/planimetria-complessi.ts -- [--semi 8] [--blocchi 3] [--solo neapolis] [--foto] [--json lab/strutture-modulari/planimetria/misure.json]
npx vite-node lab/scripts/planimetria-complessi.ts -- --pianta neapolis lot 1 centro [--foto]   # un complesso, oggi e sulla planimetria, a lettere
npx vite-node lab/scripts/planimetria-complessi.ts -- --massa neapolis lot 1 centro             # le lettere della sua massa
npx vite-node lab/scripts/planimetria-complessi.ts -- --piani 24 [--problemi] [--json lab/strutture-modulari/planimetria/misure-piani.json]   # le sole planimetrie, su molti semi
```

`--senza-pianta` misura solo i complessi di oggi; `--porte-nude` tesse sulla planimetria senza vestire le porte; `--semi-chiesti` tesse la
planimetria al seme chiesto invece che a quello a cui il complesso del gioco è arrivato. La corsa intera (8 semi per ogni massa del lotto di un
luogo, 2 della torre, 3 blocchi, con le foto) dura da dodici minuti a mezz'ora secondo il carico della macchina; `misure.json` è quella corsa,
`misure-piani.json` quella delle sole planimetrie (24 semi per massa, un minuto).

## L'idea in una riga

Oggi il dentro di un edificio lo decide l'onda, vano per vano, coi pesi dei tasselli: non sa che cos'è un appartamento. La **planimetria**
lo decide prima dell'onda, dalla massa: le parti comuni, le abitazioni, le botteghe, **una porta per unità**, una porta per stanza, il tipo
di ogni porta, di chi è ogni terrazzo; l'onda veste ciò che la planimetria dice, e un passo del kernel veste le porte per tipo.

## I file

| file | che cosa |
|---|---|
| `misura.ts` | **la pianta di oggi**, letta da un complesso del gioco (`buildComplex`): il tessuto ricostruito dalla distinta (`fabricOf`), le porte una volta per lato con ciò che uniscono, le stanze (`fabricRooms`, `assignRoomUses` del kernel) con la misura, le porte, i muri sull'aperto, le **celle di corridoio** (ogni vano di un tassello `corridor`), le **unità** (le stanze di un piano unite da porte fra stanze) e come ci si entra, i terrazzi e chi li raggiunge, i vani in strisce larghe un vano; la pianta a lettere (`asciiStorey`) |
| `pianta.ts` | **la planimetria proposta** (`planOf`): una funzione pura della massa, delle tipologie e del seme: le unità (`common`, `dwelling`, `shop`, `hall`, `lodging`, `garage`, `storage`), le stanze con la funzione, le porte col tipo (`main` il portone, `front` la porta di casa, `inner`, `shop`, `garage`, `terrace`, `stair`), i lati di ogni vano, i terrazzi col proprietario; le premesse per ambientazione (`PLAN_PREMISES`); la regola 10 sulla planimetria (`checkPlan`) |
| `programmi.ts` | **T696** ([`docs/design/catena-delle-scale.md`](../../../docs/design/catena-delle-scale.md) § 4): i due strati della planimetria come **programmi della libreria** in MarkovJunior, eseguiti dal motore del gioco. Il tipo di unità (`UnitProgram`: il programma, le funzioni delle sue lettere, i minimi, i vani minimi), il foglio di un'unità che il kernel prepara (`unitSheet`), l'esecuzione e la lettura coi minimi (`runUnit`), i quattro tipi della prova (un appartamento, una camera da affittare, una bottega, un negozio di vestiti), il programma del piano che divide un piano in abitazioni (`floorWith`). `pianta.ts` li prende da due ganci facoltativi delle premesse (`zone`, `floor`) e da `least`, i vani minimi di un'abitazione; senza, la regola di T680 è quella di prima. La misura: `lab/scripts/catena-unita.ts`, le uscite in [`lab/catena/`](../../catena/README.md) |
| `tessuto.ts` | **come il set la veste**: le stanze «a pareti» (`roomBrick`: il solaio e quattro lati, ognuno aperto, muro o muro con la porta, una per classe sotto le otto simmetrie), i segmenti della tromba delle scale con la porta sui fianchi del pianerottolo (`coreVariant`), il set con ciò che le planimetrie chiedono (`planSet`), le maschere dell'onda dalla planimetria (`planMasks`: quelle dure di `cellMasks` più i lati della planimetria), il complesso tessuto coi passi del kernel (`weavePlanned`: `weave`, `stitch`, `assemble`, i props senza modelli, le facciate, i tetti, lo stiramento, `proveComplex`), i vani dove il cammino del kernel non arriva (`unwalkedBays`) |
| `porte.ts` | **le porte vestite per tipo** (`dressDoors`, `DOORS_XML`): un foglio con una striscia per porta e un solo programma MarkovJunior, come le facciate: il portone (gli spigoli arrotondati, la cornice, due mezze ante aperte), la porta di casa (l'anta aperta nell'abitazione, la targa d'ottone), la porta fra due stanze, la bottega (l'anta a vetri, la vetrina cresciuta ai lati dentro il muro, la tenda), il garage (l'apertura allargata, il telaio di ferro, il cassonetto), il terrazzo (due mezze ante a vetri); il grembiule delle porte, dove nessun'anta sta |
| `disegno.ts` | **la pianta come immagine**: il complesso tagliato sopra il pavimento di ogni piano e visto dall'alto, un voxel un pixel (le porte sono i vuoti dei muri, le finestre il vetro), il pavimento nel colore di ciò che il vano è |
| `misure.json` | la corsa intera: per ambientazione e per massa, `today` (i complessi del gioco), `planned` (gli stessi sulla planimetria, misurati allo stesso modo), `plan` (ciò che le planimetrie dicono, il collaudo, il passo delle porte) |
| `misure-piani.json` | le sole planimetrie su 24 semi per massa: unità, stanze, stanze senza un muro sull'aperto, porte, abitazioni per grandezza, terrazzi, vani senza via (anche con la tromba delle scale di oggi, con la sola porta davanti) |
| `foto/` | `confronto-<ambientazione>-<massa>-<seme>.png` (le piante dei piani oggi, sopra, e sulla planimetria, sotto; il pian terreno a sinistra) e `confronto-fuori-…` (da fuori, davanti e dietro) per i quattro complessi dello studio; `oggi-…` e `pianta-…` per i primi due semi di ogni massa |
| `../../scripts/planimetria-complessi.ts` | lo script |

## I colori delle piante

Giallo il soggiorno, arancio la cucina, celeste il bagno, azzurro la camera, grigio il ripostiglio, rosa la bottega, viola la sala di un
locale, lilla la camera d'albergo, verde l'ingresso; **beige le celle di corridoio** (solo oggi); grigio scuro il garage, crema l'androne e
il terrazzo comune (solo sulla planimetria); marrone la tromba delle scale. I muri sono neri, il vetro blu, le ante aperte linee sottili.

## Che cosa dicono le misure

43 complessi (184 edifici, 373 piani). **Oggi**: le celle di corridoio sono il 49 % dei vani costruiti in `neapolis`, il 29 % in `aurora`, il
25 % nello steampunk; il 49 % dei piani di `neapolis` non ha una stanza; nessuna delle 275 stanze è un ripostiglio; un piano di `neapolis` ha
7,1 porte (fino a 24), a terra il 51 % dei lati sull'aperto ha una porta; 35 vani sono chiusi da ogni lato. **Sulla planimetria**: 43 su 43
tessuti dall'onda del kernel al primo tentativo, nessuna cella, le porte da fuori da 4,4 a 1,3 per edificio in `neapolis`, ogni abitazione un
ingresso solo, il cammino concorde col grafo in tutti, 5 vani chiusi (la massa li lascia senza via); 1 208 porte vestite, un decimo di secondo
a complesso. Il resto, e che cosa ha insegnato, nello studio (§ 3, § 5, § 10).
