# La catena delle scale: le misure e le prove (T696)

Lo studio è [`docs/design/catena-delle-scale.md`](../../docs/design/catena-delle-scale.md), le domande
[`docs/pipeline/domande/T696.md`](../../docs/pipeline/domande/T696.md). Unisce le reti su più blocchi (T679, [`lab/reti/`](../reti/README.md)) e
la planimetria dei complessi (T680, [`lab/strutture-modulari/planimetria/`](../strutture-modulari/planimetria/README.md)) dopo le risposte
dell'autore del 6/12. Qui stanno le uscite degli script che misurano ciò che i due studi non avevano misurato. Niente codice del gioco, nessun
modello chiamato, niente scritto negli universi.

## Gli script

- **`lab/scripts/catena-scale.ts`**: quattro misure.
  - `--libreria universes/<nome>…`: i pool da cui gli strati bassi tirano. I modelli che sono una porta, un portone, una serranda, una
    finestra; i mobili della libreria per le stanze più fini che l'autore chiede (camera, cucina, bagno, salone, sgabuzzino; esposizione,
    casse, camerini, distributori), per le parole del loro id e del loro nome; i veicoli; le cose di un marciapiede; i ruoli delle strutture;
    le opere grandi che i testi del mondo nominano (bibbia, atlante, nomi, promesse, trame) e quelle che sono già una regione.
  - `--bordi universes/<nome>… [--foto <cartella>]`: la terra già vista contro una rete che arriva dopo. Ogni piano posato com'è; per ogni
    confine fra due luoghi, casella per casella lungo i suoi 18, le caselle libere di traverso prima di un muro, di un lotto, del lotto di un
    blocco o della scatola di una struttura, fino a 4 per parte: la **larghezza libera** è il minimo (piena 8, media 6-7, stretta 4-5, corsia
    2-3, chiusa sotto 2). I confini la cui linea è acqua per metà o più sono contati a parte. Poi le tratte fra i nodi di due contrade vicine
    che toccano terra vista: sul migliore dei due tracciati a gomito, e col giro più largo entro tre luoghi. Nel conto «coi vicoli dei
    complessi» l'anello di vani di strada di un complesso conta come sede.
  - `--lotti universes/<nome>… [--campioni 24]`: ciò che resta ai lotti. Ogni ambiente abitato dell'universo steso su bozze del suo mondo
    (lontano dai luoghi pianificati, terra per l'85 % almeno) con la fascia lungo i bordi tenuta dal kernel come oggi l'orlo di un blocco
    (`layout` con `apron`): 2, 3, 4 caselle sui quattro lati, 4 e 6 su due. I lotti, quelli che reggono una Grande (7 × 7), i luoghi senza lotti.
  - `--masse [--semi 12] [--tessuti 2]`: le masse dei tre set del seme sul loro terreno e su uno e due anelli di vani in meno: gli edifici, i
    vani costruiti, quanti nell'anello di bordo, e qualche complesso tessuto intero.
- **`lab/scripts/catena-unita.ts`**: le unità e le stanze come programmi della libreria
  ([`programmi.ts`](../strutture-modulari/planimetria/programmi.ts)).
  - senza opzioni (`--semi 24`): le sole planimetrie su molti semi di ogni massa: le abitazioni con cucina, bagno e camera con la regola di
    T680 e coi programmi MarkovJunior (il piano diviso in unità, l'unità divisa in stanze, almeno tre vani a abitazione); quanti programmi
    riescono al primo seme, quanti dopo, quanti restano alla regola; le parti troppo piccole; il tempo.
  - `--tessuti 3 [--foto]`: tre semi di ogni massa di un lotto e uno di ogni blocco tessuti su quelle planimetrie con l'onda del kernel
    (`weave`), i passi e le porte di T680, e collaudati col cammino (`proveComplex`).
- **`lab/scripts/catena-piani.ts`** (T723, ADR-0386): la planimetria **del kernel** (`src/kernel/complexplan.ts`, `planproof.ts`), coi tipi
  di unità e i programmi dei piani scritti nei moduli del seme (`tools/bricks/plans.ts`). Niente voxel: la massa, la sua riparazione, la
  planimetria e la regola 10 sulla planimetria.
  - senza opzioni (`--semi 24`): su molti semi di ogni massa le abitazioni con cucina, bagno e camera, le unità con più o meno di una
    porta, i vani senza via, ciò che i programmi hanno disposto e ciò che è rimasto alla regola del kernel (e perché), ciò che la riparazione
    delle masse ha abbassato; `--senza-programmi` la sola regola del kernel.
  - `--pianta <ambientazione> <massa> <seme> [quartiere]`: una planimetria piano per piano a lettere (a sinistra le unità, a destra le
    stanze: `L` il soggiorno, `K` la cucina, `W` il bagno, `D` la camera, `m` il ripostiglio, `P` la bottega, `F` i camerini, `V` i
    distributori, `T` la sala di un locale, `R` la camera in affitto, `h` l'androne o il ballatoio, `G` la rimessa; `#` il pianerottolo,
    `=` le rampe), le porte per tipo, i terrazzi, la regola 10.

- **`lab/scripts/catena-vesti.ts`** (T724, ADR-0391): i complessi del seme **tessuti sulle loro planimetrie** come li tesse il gioco
  (`buildComplex`: la massa riparata, la planimetria, il set che la veste di `src/kernel/planfabric.ts`, l'onda, i passi, il collaudo su ogni
  piano). Per ogni massa: quanti reggono al seme chiesto, ciò che trova il collaudo (i vani di stanza dove il corpo non arriva a terra e ai
  piani, i vani che solo il grafo raggiunge, i vani aperti e le stanze dove una persona del mondo non arriva), le celle di corridoio, le
  unità e le abitazioni con le loro stanze, le porte per tipo, il tempo; `--prima` gli stessi complessi come prima della planimetria
  (l'onda decide il dentro), `--senza-sottosuolo` senza le cantine e le reti.

## Come rifare le misure

Gli universi sono **copie** di quelli della run 4 (`.claude/worktrees/beta-run-4/universes/`), clonate nel worktree (`universes/` è fuori da git):

```bash
for u in neapolis orichalcum sidera aurora thalassa astra; do git clone <run-4>/universes/$u universes/$u; done
npx vite-node lab/scripts/catena-scale.ts -- --libreria universes/neapolis universes/orichalcum universes/sidera universes/aurora universes/thalassa universes/astra --json lab/catena/misure/libreria.json
npx vite-node lab/scripts/catena-scale.ts -- --bordi universes/sidera --foto lab/catena/foto --json lab/catena/misure/bordi-sidera.json
npx vite-node lab/scripts/catena-scale.ts -- --lotti universes/neapolis universes/orichalcum universes/sidera universes/aurora --json lab/catena/misure/lotti.json
npx vite-node lab/scripts/catena-scale.ts -- --masse --semi 12 --tessuti 2 --json lab/catena/misure/masse.json
npx vite-node lab/scripts/catena-unita.ts -- --semi 24 --json lab/catena/misure/unita.json
npx vite-node lab/scripts/catena-unita.ts -- --tessuti 3 --foto --json lab/catena/misure/unita-tessuti.json
npx vite-node lab/scripts/catena-piani.ts -- --semi 24 --json lab/catena/misure/piani.json > lab/catena/misure/piani.txt
npx vite-node lab/scripts/catena-piani.ts -- --semi 24 --senza-programmi --json lab/catena/misure/piani-regola.json > lab/catena/misure/piani-regola.txt
npx vite-node lab/scripts/catena-vesti.ts -- --semi 8 --blocchi 3 --json lab/catena/misure/vesti.json > lab/catena/misure/vesti.txt
npx vite-node lab/scripts/catena-vesti.ts -- --semi 8 --blocchi 3 --prima --json lab/catena/misure/vesti-prima.json > lab/catena/misure/vesti-prima.txt
```

`--bordi` prende tre minuti a universo; `--masse` e `--tessuti` tessono complessi (un blocco 5-11 s). `astra` (il vuoto) non è misurato in
`--bordi`: lo script conta l'acqua, non il vuoto.

## Le uscite

In [`misure/`](misure/): `libreria.txt` e `.json` (i sei universi); `bordi-<universo>.txt` e `.json` (`neapolis`, `orichalcum`, `sidera`,
`aurora`, `thalassa`); `lotti.txt` e `.json` (i quattro di terra); `masse.txt` e `.json`; `unita.txt` e `.json` (192 planimetrie);
`unita-tessuti.txt` e `.json` (18 complessi); `piani.txt` e `.json` (T723: le 192 planimetrie del kernel coi programmi del seme) e
`piani-regola.txt` e `.json` (le stesse con la sola regola del kernel).

In [`foto/`](foto/): `bordi-<universo>.png` (tre pixel a casella: la terra vista con ciò che vi sta, in grigio scuro lotti e strutture, in
grigio chiaro i vicoli di bordo dei complessi, in celeste l'acqua; ogni confine all'asciutto nel colore della sua larghezza libera: verde
piena, verde chiaro media, giallo stretta, arancio corsia, rosso chiusa; i quadrati bianchi i nodi delle contrade) e
`unita-<ambientazione>-<massa>-1.png` (le piante dei piani di un complesso tessuto sulla planimetria dei programmi, il pian terreno a
sinistra; i colori di T680, più il rosa carico dei camerini).

## I numeri in breve

| | `neapolis` | `orichalcum` | `sidera` | `aurora` |
|---|---|---|---|---|
| modelli di porta, portone, serranda, finestra | 0 | 0 | 0 | 0 |
| mobili da bagno · da salone · camerini | 0 · 0 · 0 | 0 · 1 · 0 | 0 · 0 · 0 | 0 · 0 · 0 |
| veicoli | 1 | 0 | 0 | 1 |
| confini asciutti fra due luoghi pianificati con la via doppia intera (8 caselle) | 88 % | 48 % | 37 % | 66 % |
| … con almeno la via stretta (4 caselle) | 98 % | 95 % | 87 % | 94 % |
| … chiusi | 1 % | 5 % | 3 % | 5 % |
| tratte fra contrade chiuse, sul diritto · col giro | 0 · 0 | 0 · 0 | 0 · 0 | 0 · 0 |
| luoghi con un lotto da Grande: oggi → via doppia su quattro lati → su due | 17 → 9 → 17 % | 79 → 34 → 49 % | 82 → 64 → 78 % | 43 → 28 → 40 % |

Le masse: nell'anello di bordo 0 vani costruiti su 288 (lotto) e su 672 (blocco), in ogni ambientazione; su un anello in meno reggono tutte,
su due la torre di `neapolis` e le schiere dello steampunk non entrano.

Le unità (2 812 abitazioni con la regola di T680, 2 374 coi programmi): con cucina, bagno e camera il 9 % → il 100 %; unità riuscite al primo
seme 2 871 su 2 876, piani 1 618 su 1 769, nessuno lasciato alla regola; un millisecondo a unità. Tessuti e camminati 18 complessi su 18.

## La planimetria nel kernel (T723)

Su 24 semi di ogni massa del seme (192 planimetrie, 15 886 vani di unità), coi programmi del seme e con la sola regola del kernel:

| | coi programmi | con la sola regola |
|---|---|---|
| abitazioni con cucina, bagno e camera | 1 905 su 1 905 | 2 463 su 2 463 |
| vani senza via · unità con due ingressi · senza porta | 0 · 0 · 0 | 0 · 0 · 0 |
| piani e unità disposti dai programmi | 2 112 su 2 112 · 3 034 su 3 034 | — |
| fogli riusciti al primo seme | 5 131 su 5 146 | — |
| camere in affitto col bagno | 137 su 186 | 98 su 98 |
| botteghe coi camerini | 47 su 402 | 0 su 430 |
| vani abbassati dalla riparazione delle masse | 68 (le insulae di `neapolis`: 20 nel lotto, 48 nel blocco) | gli stessi |

Le abitazioni sono meno coi programmi perché le case di `aurora`, le case strette dello steampunk e la villetta di `neapolis` sono
**intere** (un'unità su tutti i piani); in `neapolis`, dove si vive a piani, sono di più (i piani larghi hanno il ballatoio).
