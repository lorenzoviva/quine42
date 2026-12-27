# T828 — I binari interi

Solo disegno (kernel 0.14.75, nessuna modifica al kernel), nel gioco offline sulle copie dei mondi di `T743` (gli originali non sono stati toccati). Il banco: [`lab/banco/binari/`](../../../lab/banco/binari/README.md).

| Prima | Dopo | Che cosa si vede |
|---|---|---|
| ![](1-stazione-prima.jpg) | ![](1-stazione-dopo-a.jpg) | la stazione della metropolitana di `neapolis`, dalla banchina: prima le rotaie finivano contro il cielo in fondo al taglio e le traversine erano tagliate dalle banchine; ora entrano nella bocca della galleria |
| ![](1-stazione-di-lato-prima.jpg) | ![](1-stazione-di-lato-dopo.jpg) | la stessa di lato: una striscia nera copriva mezzo binario, dietro la scala e ai capi si vedeva il cielo |
| ![](2-curva-prima.jpg) | ![](2-curva-dopo.jpg) | la curva dopo la stazione: rotaie spezzate casella per casella nei due versi, ora un arco |
| | ![](1-stazione-dopo-b.jpg) | l'altro capo della stazione, dove il binario cambia livello fra le banchine: la rampa, e la galleria che prosegue |
| ![](3-neapolis-1-3-prima.jpg) | ![](3-neapolis-1-3-dopo.jpg) | `neapolis`, fra `-1,-3` e `-1,-2`: una via del campo |
| ![](4-neapolis-4-1-prima.jpg) | ![](4-neapolis-4-1-dopo.jpg) | `neapolis`, fra `4,1` e `4,2` |
| | ![](4-neapolis-4-1-col-tram.jpg) | lo stesso posto col tram che passa |
| ![](5-orichalcum-prima.jpg) | ![](5-orichalcum-dopo.jpg) | `orichalcum`, fra `3,5` e `3,6`: una buca di tre caselle |
| | ![](6-orichalcum-sul-ponte.jpg) | `orichalcum`, vicino a `44,-15`, di notte (luce tenuta a giorno): la raccoglitrice sul ponte; dietro, due rampe |

## La stazione della metropolitana

- **Perché erano tronche.** Tre cause, tutte nel disegno: le rotaie sotto il suolo si disegnavano una per casella, dritte, quindi in curva si spezzavano nei due versi; il taglio di chi sta sotto non
  disegnava la terra sopra la galleria dove il disco finisce, e le rotaie arrivavano al cielo; la faccia fra la volta del binario e quella della banchina stava sotto il taglio e copriva mezzo binario.
- **La galleria è vera**: scavata di luogo in luogo, sulla stessa linea del binario.
- **Di treni lì non ne passa nessuno**: le corse di linea servono solo le reti a terra («Che cosa non c'è ancora: i treni sotto il suolo», `reti-del-mondo.md`). Nella stazione `runsSeen()` è vuoto.

## La carrozza sulla pendenza

Il tram di `neapolis` al passaggio di `90, 36`, fotogramma per fotogramma (circa 11 al secondo nella scheda, 4 caselle al secondo): scende **di scatto**. Da 1,00 a 0,67 caselle fra due fotogrammi, quando la coda
lascia la casella alta, cioè 1,75 caselle dopo il cambio di livello; e un secondo scatto più piccolo, 0,08, quando il livello del binario non è più quello del suolo sotto il suo mezzo (`railHeight` non toglie
l'affondo di 0,08 che il veicolo ha quando poggia sul suolo). Prima di `T828` era lo stesso. Le ruote non affondano mai nella rampa.

## La gente col fiume in mezzo

Il mondo lasciato andare dieci minuti (un giorno intero, notte compresa) nella pagina, ogni mezzo secondo la posizione di tutti (`T828.live`).

| Posto | Persone e animali | Fermi più di cinque secondi con la meta lontana |
|---|---:|---|
| `aurora` `0,-3` | 20 | nessuno; l'attesa più lunga è di Ercole Mondagrani, 7,5 s mentre parla, a `5,4, -41` alla fine dei dieci minuti. Caramello (lì oggi un cavallo, non un cane) cammina 77 caselle e non aspetta mai più di mezzo secondo |
| `orichalcum` `0,0` | 20 | nessuno; al più un secondo. Sette passano sui ponti, uno anche nel guado |

![](7-aurora-casa-a-due-piani.jpg)

- **La casa a due piani** (`aurora`, `0,-3#s0`, la scala lungo il muro di fondo): di notte (secondo 533 del giorno 1) i tre che vi abitano sono ognuno nella sua stanza a terra, a non più di 0,6 caselle dalla meta. Così
  le altre tre case abitate attorno, salvo un difetto: in `-1,-3#s0` Mastro Tebaldo e Ilde Tessipani dormono a 1,7 e 2 caselle dal loro posto, alla stessa ora. Mirella Palaferma (`0,-2`) a quell'ora sta sulla soglia o appena fuori, a `11,2, -32,3`.
- **La locanda dell'`aurora` dell'autore** (`-5,7#s0`, due piani, nessuno vi abita): dalla strada un corpo largo come quello delle persone arriva a tutti i 50 punti del pavimento a terra, oltre la scala compresi; nella casa accanto a 132 su 132.
