# La prova pagata delle strutture modulari (T596, M6)

Lo studio è [`docs/design/strutture-modulari.md`](../../../docs/design/strutture-modulari.md) (§ 11, M6); il tetto lo ha deciso l'autore in
[`docs/pipeline/domande/T596.md`](../../../docs/pipeline/domande/T596.md) (4 $ sulla via diretta ad Anthropic). Lo script:

```bash
npx vite-node lab/scripts/strutture-prova-pagata.ts -- --offline                          # i modelli locali: niente speso
npx vite-node lab/scripts/strutture-prova-pagata.ts -- [--solo neapolis] [--tetto 4]      # la prova (le copie in ../step8.2A-lab3d/universes)
npx vite-node lab/scripts/strutture-prova-pagata.ts -- --aggiungi --solo orichalcum       # un universo in più, sulle misure già fatte
npx vite-node lab/scripts/strutture-prova-pagata.ts -- --voti                             # solo i voti che mancano
```

Per ogni universo un kernel si avvia sui suoi file come li prende il browser (le copie di `neapolis`, `aurora` e `orichalcum` dopo la
rigenerazione a1, lette e mai scritte) e le funzioni del gioco fanno il resto:

- l'**Architetto** (Opus 5.5) scrive due masse nuove: quella della Genesi (`genesis.massing`) e una che una regione chiede (`massing.write`);
- l'**Architetto** e l'**Artista** (Sonnet 5.5) scrivono tre tipologie (`typology.forms`, `typology.palette`), che il kernel tiene coi suoi
  controlli (`typologyErrors`, `proveTypology`);
- il kernel le mette nel modulo dell'universo con un quartiere `prova`;
- per ogni massa nuova, tre semi del complesso misurati (premesse, regola 10 col cammino, coerenza delle facciate, tetti) e fotografati;
- lo **Scenografo** (Sonnet 5.5) arreda ogni massa con le funzioni delle stanze (`furnishing.make`);
- l'**Artista** dà il voto a ogni complesso guardando i quattro lati (`model.judge`).

Ogni chiamata è in `chiamate.jsonl`, con i token e i dollari presi dall'`usage`; ogni risposta in `risposte/`. Le misure sono in `misure.json`,
ciò che il Concilio ha scritto in `<universo>/` (il manifest del modulo e le masse), le foto in `foto/`:
- `<universo>-<massa>-seme<n>.png`, i quattro lati;
- `…-interno.png`, il pian terreno arredato visto dall'alto.

Il primo giro (`giro-1/`, solo `neapolis`) e il primo tentativo di `orichalcum` (`giro-1/orichalcum-a/`) sono tenuti a parte.

## Il costo

| | chiamate | $ |
|---|---|---|
| masse (Opus), `genesis.massing` + `massing.write` | 4 + 6 | 0,74 |
| tipologie, forme (Opus) | 14 | 0,26 |
| tipologie, tavolozze (Sonnet) | 12 | 0,07 |
| interni (Sonnet) | 7 | 0,07 |
| voti dell'Artista (Sonnet) | 13 | 0,17 |
| **il secondo giro** (`chiamate.jsonl`) | **56** | **1,31** |
| il primo giro (3 masse scartate, 1 chiamata interrotta, 2 di diagnosi) | 6 | ~0,4-0,5 |
| **in tutto** | | **~1,75 di 4** |

Per universo, nel secondo giro: `neapolis` 0,40 $, `aurora` 0,33 $, `orichalcum` 0,58 $ (due tentativi, il primo fermato dal seme che non
si tesse). Una massa che entra costa 0,05-0,11 $ a chiamata; una tipologia ~0,02 $ (forme e tavolozza, la prima con il sistema da scrivere
in cache ~0,05 $); un interno ~0,003-0,017 $; un voto ~0,01-0,02 $.

## Che cosa è uscito

| universo | masse entrate | tipologie | interni | complessi misurati | regola 10 | finestre allineate, campate | voto dell'Artista |
|---|---|---|---|---|---|---|---|
| `neapolis` | 1 di 2 (giro 1: 0 di 5) | 3 di 3 | 1 di 1 | 3 di 3 | tutto raggiunto | 100 %, 100 % | 5, 5, 5 |
| `aurora` | 2 di 2 | 3 di 3 | 2 di 2 | 6 di 6 | tutto raggiunto | 100 %, 75-100 % | 6, 6, 6 · 5, 6, 5 |
| `orichalcum` | 2 di 2 (una al secondo giro) | 3 di 3 (una al secondo giro) | 2 di 2 | 4 di 6 (2 semi non si tessono) | tutto raggiunto | 100 %, 100 % | 5 · 5, 5, 6 |

**Le misure.** In ogni complesso tessuto il pian terreno è raggiunto tutto (nessuna stanza fuori, il grafo e il cammino d'accordo). Le
facciate restano coerenti anche con le tipologie del Concilio (finestre allineate al 100 %, una o due forme, uno-tre colori per edificio).
Le tipologie nuove si vedono addosso agli edifici, insieme a quelle del seme coi loro pesi.

**I voti: 5-6 su 10**, sotto la soglia di approvazione dell'Artista (7). Le critiche, in ordine di frequenza:
- **Un edificio solo sul lotto**: a `neapolis` e `orichalcum` le masse promettono 1-3 edifici e su questi semi ne posano uno. L'Artista
  legge «una casa sola su un lotto vuoto», non un quartiere né una fila.
- **Le case di `aurora` addossate**: si leggono come un isolato compatto, non come «cascinali sparsi».
- **Il recinto che il concetto dice e la massa non posa** («ognuna nel suo recinto»).
- **I tetti di ardesia scura** di una tipologia, che «inghiottono» le facciate viste dall'alto.

## Ciò che la prova ha trovato e corretto (ADR-0304, kernel 0.12.15)

1. **L'interno di un complesso non restava mai.** `setInterior` voleva un programma in `models/`: lo Scenografo pagava una chiamata e nessun
   complesso restava arredato. Ora la voce del complesso tiene solo l'interno (test in `tests/complex.test.ts`).
2. **Il torrino si apre solo oltre `T`.** Nel primo giro tutte e cinque le masse di `neapolis` cadevano con «l'onda non si chiude».
   L'Architetto metteva le terrazze accanto al torrino, come il prompt gli lasciava fare, ma il tassello ha la porta solo sul lato di `T`
   opposto a `V`. La prova per esclusione sulla stessa massa: con la terrazza oltre `T` l'onda si chiude, altrove no. Ora il kernel lo dice
   prima dell'onda, vano per vano (`turretErrors`), e il prompt lo chiede. Al secondo giro le masse col torrino sono entrate.

## Il giro delle regole dei tasselli (T634, ADR-0319, kernel 0.13.7)

Le regole che `waveWhy` ha trovato (T618) sono ora nel prompt e nella guida dell'Architetto e nel collaudo, sulle lettere, prima
dell'onda (`bayErrors`): la porta del pianerottolo `q` `k` `j` solo sul lato opposto alla rampa, e lì una stanza dello stesso edificio (mai
l'aria, una rampa, un altro edificio); ogni stanza ha da dove entrare; sopra stanze, portici e cima del nucleo un solaio, e il nucleo sale
coi suoi segmenti.

**Le regole contro le risposte di prima.** Su tutte le masse dei due giri di T596 (12 risposte, 3 semi l'una), col modulo del seme di oggi:
ogni seme che le regole fermano non si tesse davvero, e ogni seme che non si tesse dall'inizio lo fermano, col vano e la regola (nessun
falso allarme, nessuno sfuggito). Sulle masse del seme parlano solo del blocco di `neapolis` ai semi 2 e 7, che davvero non si tessono (il
collaudo dei blocchi non tesse, e lì le regole non si applicano).

**La prova pagata piccola** (`giro-t634/`, `--solo-masse --guida seme`: solo le masse e i loro complessi, la guida del seme al posto di
quella della copia, niente tipologie, interni né voti):

```bash
npx vite-node lab/scripts/strutture-prova-pagata.ts -- --solo-masse --guida seme --copia -012 --da ../step8.2A-lab3d/universes \
  --solo neapolis,orichalcum --tetto 1 --out lab/strutture-modulari/prova-pagata/giro-t634
```

| universo | massa | chiamate | $ | entrata | complessi tessuti | regola 10 | finestre allineate |
|---|---|---|---|---|---|---|---|
| `neapolis` | «rione di palazzine staccate con i bassi e i cortili fra loro» (Genesi) | 1 | 0,107 | sì | 3 di 3 (2-3 edifici) | tutto raggiunto | 80-100 % |
| `neapolis` | «isolato a corte del Novecento» (la regione) | 2 | 0,184 | no | — | — | — |
| `orichalcum` | «Cortile di fonderia: case di mattoni e botteghe attorno a un'aia di fuliggine» (Genesi) | 1 | 0,117 | sì | 3 di 3 (2 edifici) | tutto raggiunto | 100 % |
| `orichalcum` | «fila di case operaie presso le fonderie» (la regione) | 1 | 0,085 | sì | 3 di 3 (5 edifici) | tutto raggiunto | 100 % |
| **in tutto** | | **5** | **0,49** | **3 di 4** | **9 di 9** | | |

- **Nessuna massa è caduta per l'onda**, né per una regola dei tasselli: le tre entrate al primo colpo (a T596 la corte e le file erano
  cadute con «le condizioni iniziali sono contraddittorie», e le file entrate solo al secondo tentativo). Ogni seme dei complessi si tesse.
- **La corte di `neapolis` cade per una premessa sua**: promette `green` da 0,03 a 0,08 e la sua terra libera è verde a 0,167, le due volte
  con la stessa massa (la seconda risposta ha cambiato il nome, non il programma né la promessa). Non è una regola dei tasselli: è
  l'Architetto che non sa misurare la sua quota di verde (il motivo dice la misura e il limite; non dice quali vani sono verdi).
- Le foto (`giro-t634/foto/`) mostrano i lotti come piccoli quartieri: due-tre palazzine staccate coi giardini a `neapolis`, le case di
  mattoni attorno all'aia e la fila di cinque case strette nello steampunk.

## Ciò che resta (le proposte sono in `docs/pipeline/domande/T596.md`)

- **Altre contraddizioni dell'onda senza un motivo utile.** Al secondo giro sono cadute ancora due masse, sempre con «le condizioni
  iniziali sono contraddittorie»: la corte di `neapolis`, e il primo tentativo delle file di `orichalcum` (poi entrato). Da T618 (ADR-0315)
  il collaudo dice i vani che contraddicono l'onda: nelle file la porta del pianerottolo (`q` `k` `j`) dà sull'aria, perché sta sul lato
  opposto alla rampa, come nel torrino; nella corte la stanza d'angolo `B` si aprirebbe solo verso il nucleo e un altro edificio
  (`tests/onda-motivo.test.ts`). Da T634 (ADR-0319) le due masse si fermano prima dell'onda, sulle lettere, e il prompt dice le regole:
  vedi sopra il giro delle regole.
- **Il collaudo tesse solo il seme 1.** Due semi della massa delle officine di `orichalcum` non si tessono in nessuno dei quattro tentativi
  (e uno della prima massa delle file). Nel mondo quel complesso non nascerebbe.
- **Un edificio solo**: le premesse lo permettono, e l'Artista lo boccia.
- **L'immagine dell'Artista nel gioco**: `views` usa `pngDataUrl` (PNG non compresso). Una tavola di un complesso pesa ~6 MB, oltre il
  corpo dei varchi (2 MB): qui il 413. La prova ha usato il PNG compresso del laboratorio (~70 KB). Corretto da T619: `encodePng`
  comprime (deflate vero) e `views` sta sotto `VIEW_BYTES`.
- **`orichalcum` non ha i complessi nel gioco**: il testo del suo tema non è più quello del seme, parola per parola, e `complexModuleOf` non
  ne riconosce l'ambientazione. La prova l'ha presa per nome (`steampunk`).
- **I props**: qui sono quelli del set. Il gioco li veste coi modelli della libreria approvati dall'Artista (T595), che la prova non ha
  chiamato.
