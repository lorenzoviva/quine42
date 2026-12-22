# Le reti sulla terra già vista (T733, C11 della catena delle scale)

Data: 2026-12-22 · kernel 0.14.25 · Decisione:
[ADR-0403](../../../docs/adr/0403-le-reti-sulla-terra-gia-vista-la-scala-i-cantieri-il-rientro-sicuro.md) · Dettagli:
[`docs/architettura/reti-del-mondo.md`](../../../docs/architettura/reti-del-mondo.md#la-terra-vista-e-i-cantieri) · Studio:
[`docs/design/catena-delle-scale.md`](../../../docs/design/catena-delle-scale.md) §§ 7, 8.2

Il «Fatto quando» di T733 chiede, **su una copia di `sidera`**: una via che attraversa la terra vista coi suoi cantieri senza toccare
nessun edificio; e nel browser, **su due schede in multigiocatore**, vedere avanzare un cantiere, uscire sulla fascia e rientrare sul punto
sicuro. Qui ci sono l'universo della prova, la misura in Node, ciò che si è visto dalle due schede e il difetto che la prova ha trovato.

## L'universo della prova

Una copia di `sidera` della run 4 (107 luoghi pianificati dal Concilio, 75 strutture, kernel 0.13.39: la terra vista), su cui
[`prepara.mjs`](prepara.mjs) lascia tutto com'è (i luoghi, lo stato, i viandanti) e scrive a mano due tipi di rete, come un universo di
prima che riceve le sue reti: `net.maestra` (fra le contrade, sezione `highroad`) e `net.via` (la griglia delle città, sezione `street`).
Nessuna chiamata. Il nome dell'universo resta quello che ha (i piani dei luoghi stanno sotto quel nome).

```sh
git clone <…>/beta-run-4/universes/sidera universes/sidera-vista     # una copia: prepara.mjs la cambia sul posto
git -C universes/sidera-vista remote remove origin
node lab/banco/terra-vista/prepara.mjs universes/sidera-vista --partita multiplayer --giorno 120
```

`--giorno 120` accorcia il giorno del mondo di prova a due minuti (il minimo che la natura ammette): una fase di un cantiere dura un
giorno del mondo, e così le quattro fasi si vedono in sei minuti. In un mondo normale un giorno dura dieci minuti.

## La misura in Node

`npx vite-node lab/scripts/reti-terra-vista.ts -- universes/sidera-vista` apre la copia come la prende il browser (i suoi file, le
migrazioni, i piani in una memoria) e **non la scrive**: rileva la terra vista, fa decidere alla scala i cantieri di ogni luogo, fa
avanzare le fasi un giorno alla volta e confronta prima e dopo ciò che non deve cambiare.

| | `sidera` (107 luoghi di prima) |
|---|---|
| suolo libero nel rilievo | 86 % |
| lati dei luoghi per stanza libera, da 0 a 6 caselle | 77 · 64 · 37 · 33 · 27 · 16 · 174 |
| cantieri | **19**: 11 tratte della maestra, 8 confini di via |
| di cui con la sezione stretta · per un giro | 15 · 1 |
| luoghi rivisti | 66 su 107 |
| transenne (fasi 1-3) | 390-392 caselle |
| caselle cambiate: fondo · sede · finito | 443 · 1674 · 1674 |
| caselle di via posate · di bordo che continuano fra due luoghi di prima | 1888 · 704 |
| strutture dei luoghi · toccate | 75 · **0** |
| livelli o caselle cambiati fuori dalle fasce · luoghi staccati dalla loro rete | **0 · 0** |
| tempi: apertura e rilievo · decisioni | 60-70 s · 20 s |

In `sidera` quasi tutta la terra chiusa è acqua (i canali): senza i ponti bassi i lati chiusi erano 223 su 428 e i cantieri 2; coi
ponti bassi (un'acqua che si nuota, dove il suolo non sta sotto il pelo) i lati chiusi sono 77 e i cantieri 19. Quasi tutte le tratte
della maestra entrano strette (una carrareccia di due caselle): è la città vecchia dello studio.

## La prova nel browser, due schede

Il server di sviluppo nel turno `browser` (`node node_modules/vite/bin/vite.js --port 4877 --strictPort`), due schede di Claude in
Chrome: `?skip&offline&universo=sidera-vista&viandante=me` (il master) e `&viandante=ospite`. Il mondo è un processo sul server: è lui
che rileva, decide e fa avanzare; le schede ricevono le caselle e le **transenne** (`ChunkView.site`).

- **Il mondo comincia i cantieri da sé**: 55 secondi dopo l'apertura la copia ha il rilievo dei suoi 107 luoghi in `world/nets.json` e
  quattro commit «reti: cantiere di «la strada maestra» su N luoghi già visti», uno per tratta (19, 18, 12 e 8 luoghi).
- **Le transenne nelle due schede**: 12 dei 16 luoghi caricati le hanno; per i cinque luoghi attorno ai viandanti il numero delle
  transenne, la loro impronta e l'impronta delle caselle sono **uguali nella scheda del master e in quella dell'ospite**. Due file di
  transenne bianche e rosse lungo il confine fra (0,-5) e (0,-4), coi varchi ogni sei caselle.
- **La fase aspetta chi sta sulla fascia**: alla prima corsa il master stava a meno di mezza casella dalla fascia di (0,-4); dopo un
  giorno del mondo i piani salvati dicevano la fase 2 in (0,-5), (-1,-4) e (1,-4) e ancora la fase 1 in (0,-4).
- **Uscire sulla fascia e rientrare**: l'ospite va nel varco della fascia di (0,-4) (3,42, -71,43: una casella del cantiere) e chiude
  la scheda; il server lo salva lì, al secondo 865,9 del mondo. Liberata la fascia, il cantiere passa alla fase 2 (929,6). L'ospite
  riapre la scheda e **compare in 3,50, -70,50**: il centro della casella della rete del luogo più vicina fuori dal cantiere, una casella
  a sud delle transenne. Il master lo vede nello stesso punto.
- **Le fasi**: a 810 l'inizio e le transenne; a 929,6 il fondo (i cespugli sulla fascia spariscono); a 1050 la sede (le due file di
  caselle fra le transenne diventano asfalto); a 1170 le transenne se ne vanno. Un giorno del mondo esatto fra una fase e l'altra.
- **La via si cammina**: l'ospite sale sulla via e la percorre verso est per dieci caselle e mezza, tutte d'asfalto, senza che il
  server lo corregga; il master lo vede sulla via in (14,0, -72,0). Più a est la via passa l'acqua del canale su un ponte basso.
- Alla fine le impronte delle caselle dei cinque luoghi sono uguali nelle due schede, nessuna transenna resta, nessun guasto.
- La luce: le schede tengono la luce del giorno solo nel disegno (`daylight` dello specchio dalla console), niente che il mondo salvi.
  La camera del master è allontanata e alzata dalla console (`view.distance`, `view.pitch`).

| Schermata | Scheda | Che cosa |
|---|---|---|
| [`browser/transenne-master.jpg`](browser/transenne-master.jpg) | master | fase 1: le due file di transenne lungo il confine, coi varchi; gli edifici com'erano |
| [`browser/ospite-sulla-fascia.jpg`](browser/ospite-sulla-fascia.jpg) | ospite | l'ospite nel varco, sulla fascia del cantiere, prima di uscire |
| [`browser/rientro-ospite.jpg`](browser/rientro-ospite.jpg) | ospite | rientrato: una casella a sud delle transenne, sulla rete del luogo; la fascia senza più cespugli (fase 2) |
| [`browser/sede-master.jpg`](browser/sede-master.jpg) | master | fase 3: l'asfalto fra le transenne |
| [`browser/via-finita-ospite.jpg`](browser/via-finita-ospite.jpg) | ospite | finito: l'ospite sulla via, che a est passa il canale |
| [`browser/via-finita-master.jpg`](browser/via-finita-master.jpg) | master | finito: la via attraversa il luogo dove stavano le transenne, gli edifici com'erano |

## Il difetto trovato

Alla prima corsa la scena del master è diventata **nera** appena le transenne sono entrate in vista. I colori delle transenne non erano
nella tavola dei colori che il terreno dà al suo worker (`ChunkInput.rgb`): il worker leggeva un colore che non c'era e scriveva `NaN`
negli attributi di colore della mesh, e il passo a cartone anneriva tutto. Corretto in `src/render/terrain.ts` (i tre colori nella
tavola); i test del worker del terreno non lo vedevano perché nessun luogo di prova ha un cantiere.

## Che cosa non è provato

- Un cantiere su un universo col rilievo vero: i dirupi sono tenuti nel rilievo, ma nessun test e nessuna prova lo guarda.
- I posti arredati di un luogo rivisto: in `sidera` la libreria ne dà due in tutto.
- Le cose solide del piano spostate fuori dalla fascia: il test afferma che a cantiere finito nessuna sta sulla via, ma nel browser non è stato guardato.
- Il rientro di chi era su una fascia a cantiere **finito** (resta dov'è: è sulla via).
