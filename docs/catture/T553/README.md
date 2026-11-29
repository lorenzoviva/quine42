# T553 — La prova pagata del terreno ricco (C9), le foto e il costo

Tre esecuzioni su Gemini diretto (`lab/scripts/terreno-ricco-prova.ts`, ADR-0296), la chiave dal `.env` della cartella principale, un
registro e un tetto di 1,5 $ su tutte (`conto.txt` è il registro per universo, modello e compito). Copie nel worktree: `mesa` e
`neapolis` clonate da quelle della run #2 (le stesse delle foto di T549), `polvere` un universo nuovo. Lo Scultore è quello dell'universo
(il Paesaggista su 3.1 Flash-Lite, due programmi, l'Artista su 3.5 Flash). Le foto: preview della build, `?skip&offline` (nessuna chiamata
nel guardare), luce di mezzogiorno, tappeto fermo, HUD nascosto, il vento del mondo dichiarato dalla console dove non c'era (`applyAutomata`,
come in T551).

## Il costo

| esecuzione | chiamate | $ | di cui |
|---|---:|---:|---|
| `ripara mesa` | 38 | 0,179 | Cartografo 0,006 · Paesaggista 0,122 (31 chiamate) · Artista 0,051 |
| `ripara neapolis` | 37 | 0,162 | Cartografo 0,005 · Paesaggista 0,113 · Artista 0,038 · parti del mondo 0,007 |
| `genesi polvere` (Far West, 9 luoghi) + riparazione | 166 | 0,753 | la Fucina 0,44 (forge.*), i contenuti 0,19, i piani 0,026, la Genesi 0,06, il Paesaggista 0,025 |
| **in tutto** | 241 | **1,094** | sotto il tetto di 1,5 $ |

Un modello di copertura o un braccio costa 0,02-0,03 $ (5-7 chiamate: due programmi, le revisioni, il giudizio). Nella Genesi la
copertura e il vento sono una chiamata sola (0,002-0,004 $); il grosso della Genesi è la Fucina. Una chiamata di `content.physics` da sola
è costata 0,099 $ (un'uscita lunghissima su Flash-Lite): da guardare.

## Che cosa ha fatto il Concilio

**mesa** (9 terreni senza copertura né vento, 2 linee col braccio del seme): il Cartografo ha dato a ogni terreno copertura e vento in una
chiamata, quattro coperture nuove da scolpire. Il Paesaggista: «staccionata del corral» (braccio) 4/10, «Cristalli di brina» 2/10, «Zolle di
terra bruna» 4/10, «Muschio secco» 4/10; falliti i «binari» (il braccio non parte dal mezzo della casella) e la «Sabbia fine e calda del
deserto» (nessun voxel visibile): sono tornati al seme (`terreno:ritorno`: `arm-rails`, i sassolini del seme sulla sabbia).
**neapolis** (8 terreni, 3 linee): «binari» 6/10, «Muschio tra le pietre» 6/10, «Erba selvatica» 6/10, «Conchiglie frammentate» 5/10;
falliti la «siepe» (il corpo galleggia) e la «cancellata» (pezzi staccati), tornate ai bracci del seme.
**polvere** (Genesi): il Cartografo ha scelto solo coperture della libreria (nessuna nuova) e ha scritto il vento di ogni terreno (lanugine
e cespugli rotolanti sulla prateria, polvere sul sentiero, sabbia, pula sul grano); **nessun terreno di binari** nonostante il tema
(«Dust and Rails», la bibbia «La Frontiera di Ruggine e Binari»): la ferrovia vive solo nei nomi delle cose. La staccionata della Genesi è
una linea, il suo braccio è fallito (non arriva al bordo della casella) ed è tornato a `arm-fence`. Un terreno nato dopo la Genesi
(`x`) senza vento: la riparazione l'ha chiesto (una chiamata).

Il Paesaggista su Flash-Lite **sbaglia i bracci** (3 riusciti su 7: il contratto del braccio, dal mezzo al bordo e attaccato a terra, è
difficile per lui) e fa coperture **mediocri** (2-6/10). Il ritorno al seme ha evitato che un mondo restasse più povero di prima.

## Trovato e corretto qui

- **La Genesi toglieva il cespuglio rotolante**: il modulo `object.tumbleweed` è d'esempio (`origin: esempio`) e la Genesi toglie gli esempi;
  il Cartografo poteva darlo a un terreno ma nel mondo nuovo non c'era. Ora un modulo d'esempio che un terreno fa rotolare resta
  (`rolledBy`); `polvere`, generata prima della correzione, l'ha avuto con un commit a mano nella copia.
- Il Cartografo ha messo sassolini sulla «pista battuta» di `mesa` nonostante il prompt (il sentiero va nudo) e muschio sul «marciapiede» di
  `neapolis`: si vede (foto 2), non è un errore del kernel.

## Le foto

1. `1-mesa-corral-zolle-binari.jpg` — `mesa`: lo staccionato del corral col braccio del Paesaggista (pali scuri, traverse a mattoncini), dentro
   il «Muschio secco» sulla ceppaia, il campo arato con le «Zolle di terra bruna» (rosse), il grano, i binari col braccio del seme (il suo
   fallito) sulla massicciata coi sassolini, la brina coi «Cristalli di brina» (blu, 2/10) in alto, i ciuffi della prateria, la polvere nel
   vento (puntini). Il recinto, il campo, la ceppaia, il grano e i binari sono posati con `setTile` nella copia: nei luoghi caricati di `mesa`
   ci sono solo prateria, brina, bosco e acqua.
2. `2-neapolis-binari-muschio-aiuola.jpg` — `neapolis`: i binari col braccio del Paesaggista (6/10), l'«Erba selvatica» fra le rotaie, le
   aiuole coi ciuffi e gli arbusti del seme, il «Muschio tra le pietre» sul marciapiede.
3. `3-neapolis-binari-vicino.png` — gli stessi binari da vicino: traverse e rotaie rosse, leggibili ma a griglia.
4. `4-polvere-prateria-lanugine-rotolanti.jpg` — `polvere`, il mondo nuovo: la prateria fitta (ciuffi 2,5 e arbusti 0,5 a casella), la
   lanugine nel vento (puntini bianchi), due cespugli rotolanti (in basso a destra) posati dal kernel perché il Cartografo li ha detti.

In console nessun errore del gioco.
