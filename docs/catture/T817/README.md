# T817 — Effetti, luci, pioggia da una stanza, porte (26/12/2026)

Viste in Chrome sulla build del branch (il codice di 0.14.64), 60 fotogrammi al secondo, coi modelli locali; il banco è [`lab/banco/a-schermo/`](../../../lab/banco/a-schermo/README.md) (e
[`lab/banco/effetti/`](../../../lab/banco/effetti/README.md) per effetti e suoni). La luce è tenuta a mezzogiorno nel solo disegno, dove non si dice altro.

## La pioggia vista da una stanza

| Foto | Che cosa si vede |
|---|---|
| `1-pioggia-dal-chiuso-prima.jpg` | prima della correzione: due strisce in primo piano sembrano cadere sul pavimento della casa |
| `2-pioggia-dal-chiuso-dopo.jpg` | dopo, la stessa casa: piove tutto attorno, nella stanza niente |
| `3-neve-dal-chiuso.jpg`, `4-cenere-dal-chiuso.jpg`, `5-polvere-dal-chiuso.jpg` | lo stesso con neve, cenere e polvere |

## Gli effetti di un modulo e le luci

- `6-effetti.jpg`: scintille, fumo, un bagliore azzurro sul viandante, polvere, uno schizzo. A 30 caselle non arriva niente. Una scossa di misura 4 sposta la vista di 0,20 caselle a una casella di
  distanza, di 0,04 a diciotto, di niente a trenta.
- `22-in-molti.jpg`: due viandanti dello stesso mondo (la tempesta di polvere rossa è un'altra prova): il fumo nato accanto a ciascuno, dallo schermo di uno; i messaggi arrivano a tutti e due. Portati a 37 caselle di distanza, ognuno riceve solo ciò che nasce
  entro 24 caselle da sé.
- I lampi, misurati: la luminanza media (0-1) di un quadrato di 120 pixel al centro dello schermo, di notte, e i lampi del secondo peggiore (una coppia di cambi opposti di almeno 0,1, WCAG 2.3.1; il limite è tre).

| Che cosa lampeggia | Prima | Dopo |
|---|---|---|
| `world.flash`, dodici bagliori di misura 4 al secondo | — | 0,03-0,40, 3 al secondo |
| `world.flash`, misura 1 e 0,25 | — | 2 e 0 al secondo |
| un incantesimo ogni dodicesimo di secondo | non contato | 0,04-0,24, 2 al secondo |
| una lampada accesa e spenta a ogni tick | 0,03-0,22, 30 al secondo | 0,03, nessuno |
| una lampada, 10 e 5 volte al secondo | 0,03-0,22, 10 e 4,5 al secondo | fino a 0,04 e 0,05, nessuno |
| otto lampade insieme, 5 e 3 volte al secondo | 0,03-0,36, 4,5 e 3 al secondo | fino a 0,07 e 0,09, nessuno |
| otto lampade insieme, una volta al secondo | 0,03-0,36, 1 al secondo | 0,20-0,36, 1,5 al secondo |

## L'atmosfera dove nessuno l'aveva vista

| Foto | Che cosa si vede |
|---|---|
| `7-classica-pioggia.jpg` … `10-classica-polvere.jpg` | con `?classica`: pioggia e cielo di tempesta, neve con il suolo bianco, cenere, polvere |
| `11-astra-stazione-pioggia.jpg` | in una copia di `astra`, sulla stazione: la pioggia chiesta da un modulo cade anche sotto le stelle, perché è lui a chiederla |
| `12-astra-brina-neve.jpg`, `13-astra-ocra-polvere.jpg`, `14-astra-ocra-cenere.jpg` | sui pianeti Brina e Ocra Bassa, a più di un milione di caselle dalla partenza |

## Le porte di T810, su copie dei mondi dell'autore

| Foto | Che cosa si vede |
|---|---|
| `15-orichalcum-passerella.jpg`, `16-orichalcum-dentro.jpg` | `orichalcum` `2,0#s0`: la passerella di una casella a `8,13`, dritta davanti alla porta; dentro coi tasti; dalla soglia si raggiungono a piedi tutti i 70 punti del pavimento |
| `17-sidera-porte.jpg`, `18-sidera-dentro.jpg` | `sidera` `-3,1`, mai visto: due case, le porte su marciapiede e terra; dentro da tutte e tre le porte (42 e 87 punti, tutti) |
| `19-aurora-locanda-sul-mare.jpg`, `20-aurora-locanda-dentro.jpg` | `aurora` `-5,7`, mai visto: una locanda sulla riva con la porta verso il sentiero e non verso il mare; si entra, nessun mobile sulla soglia. Dalla soglia si raggiungono 32 punti del pavimento su 50: gli altri 18 non a un passo di un quarto di casella |
| `21-sidera-banco-davanti-alla-porta.jpg` | `sidera` `-6,-3#s0`: un banco da lavoro dritto davanti alla porta, a 1,3 caselle: si entra e si gira a destra |

- Nel gioco `aurora` `-3,1` non ha case: è il Cippo delle Quattro Frecce, un crocevia aperto. Le tre case che T810 vi misurò sono del banco in Node, che apre l'universo senza l'idrografia oltre il visto e lì
  compone un altro luogo. Anche `sidera` `-3,1` oggi non ha acqua davanti alle porte.
- Passate a macchina 90 porte a terra, 20 in `aurora` e 70 in `sidera` (`SCHERMO.tutte()`): da ognuna si va verso l'esterno e sul pavimento della casa.
