# Le opere delle reti nel browser (T734, C12 della catena delle scale)

Data: 2026-12-20 · kernel 0.14.22 · Decisione: [ADR-0400](../../../docs/adr/0400-le-opere-delle-reti-viadotti-gallerie-ponti-alti-fianchi.md) ·
Dettagli: [`docs/architettura/reti-del-mondo.md`](../../../docs/architettura/reti-del-mondo.md#le-opere) · Studi:
[`docs/design/reti-su-piu-blocchi.md`](../../../docs/design/reti-su-piu-blocchi.md) §§ 6.2-6.3,
[`docs/design/catena-delle-scale.md`](../../../docs/design/catena-delle-scale.md) §§ 7.2, 8.2

Il «Fatto quando» di T734 chiede, in un **mondo col rilievo vero (Far West)**, di attraversare una galleria, un viadotto e di passare sotto
un ponte alto, con le schermate. Qui ci sono l'universo della prova, ciò che si è misurato nella scheda e le schermate.

## L'universo della prova

Nessun universo ha ancora i suoi tipi di rete (li scrive la Genesi delle reti), quindi [`prepara.ts`](prepara.ts) fa, senza chiamate, il
seme con il **rilievo vero della frontiera** (terrazze, dirupi, massicci; il tema `western`), nato con l'idrografia, e i due tipi di
riferimento dei test come suoi moduli: la ferrovia sulle linee e la strada maestra fra le contrade, che costruiscono viadotti e gallerie.
L'universo è un repository git suo, come lo legge il server del gioco; lo script dice dove stanno le opere delle tratte vicine alla
partenza.

```sh
npx vite-node lab/banco/opere/prepara.ts -- universes/opere-farwest --seme 1337
```

Nel seme 1337: la galleria della ferrovia lungo x = −144 (38 caselle), quella della maestra lungo x = −216 da y −106,5 a −80,5 (27
caselle), il viadotto della maestra da (108, −25,5) a (125,5, −36) (29 caselle), quello della ferrovia lungo x = 126, e il ponte alto
della maestra sopra l'acqua attorno a (−216, −75).

## La prova nel browser

`npm run build` e `npx vite preview --port 4861 --strictPort` nel turno `browser`, una scheda di Claude in Chrome su
`?skip&offline&universo=opere-farwest`. Il viandante si sposta dalla console fermando il tappeto (`carpet().active = false` e lo
scostamento), cammina con `stepWanderer('me', …)` come il server cammina i passi di un client; la camera si gira con `view.yaw`.

- **La galleria**: dalla trincea davanti al portale nord (−216, −110) fino a (−216, −96), dentro il colle: i piedi seguono il profilo dello
  scavo (livello 23 → 19) mentre il terreno sopra sta a 39; il taglio del sotterraneo si accende (cinque caselle sotto il suolo).
- **Il difetto che la prova ha trovato** (corretto nello stesso task): al primo giro il corpo, entrando, saliva sul colle. Il tick del mondo
  (`settleHeights`) cancella l'altezza dei piedi dove non ci sono forme, e il corpo tornava al terreno; ora la tiene anche su un impalcato e
  in uno scavo (`worksUnder`), e il test lo prova col tick.
- **Il viadotto**: dal terrapieno a (108, −21) fino a (108, −33), sull'impalcato: i piedi sul piano (53 → 49) col terreno a 30 sotto, i
  parapetti ai due lati. Sotto lo stesso viadotto, dove la valle è una scarpata di roccia, non si passa; lungo la riga y = −36 (il terreno a
  40-46, l'impalcato a 50-52) il corpo cammina sotto l'impalcato da x 115 a 120 e il taglio verso la camera lo lascia vedere.
- **Il ponte alto**: l'impalcato a 8-10 livelli sopra l'acqua a 0, l'acqua lasciata sotto; il viandante nuota da (−217,5, −67,6) verso nord
  sotto l'impalcato (`swimming()` vero) e prosegue sulla terra a quota 0 sotto il ponte.
- Errori nella console: nessuno del gioco (solo messaggi dell'estensione del browser).

| Schermata | Che cosa |
|---|---|
| [`browser/galleria-portale.jpg`](browser/galleria-portale.jpg) | il portale nord della galleria della maestra: l'architrave e i piedritti di pietra, l'apertura nel fianco del colle, il colle sopra coi suoi sassi, la sede che entra; il viandante sulla trincea |
| [`browser/galleria-dentro.jpg`](browser/galleria-dentro.jpg) | dentro la galleria, nel taglio del sotterraneo: il pavimento della sede, le pareti di pietra, la volta a gradini dove lo scavo scende |
| [`browser/viadotto-impalcato.jpg`](browser/viadotto-impalcato.jpg) | sull'impalcato del viadotto della maestra: il piano a gradini di un livello, i parapetti, la valle sotto |
| [`browser/viadotto-sotto.jpg`](browser/viadotto-sotto.jpg) | sotto l'impalcato: il viandante sul terreno, l'impalcato tagliato dal lato della camera |
| [`browser/ponte-alto-sotto.jpg`](browser/ponte-alto-sotto.jpg) | sotto il ponte alto, dopo averci nuotato sotto: l'acqua e la terra a quota 0, l'impalcato tagliato attorno al viandante |
| [`browser/ponte-alto-acqua.jpg`](browser/ponte-alto-acqua.jpg) | il ponte alto dall'acqua: l'impalcato col parapetto due caselle sopra il pelo, il viandante che nuota accanto |

## Che cosa non si è visto

- Le pile si vedono poco nelle schermate (sotto questi viadotti il terreno è alto: pile di una casella e mezza); il test le conta.
- Una barca sotto il ponte alto: il mondo della prova non ha mezzi d'acqua; si è nuotato sotto (la luce è di due caselle).
- In molti: le opere vanno ai client sottili col luogo (`ChunkView.works`), provate dai test della lettura sul filo, non in due schede.
