# L'acqua a schermo sulla GPU: le misure (T485, ADR-0329)

`node lab/scripts/misura-frame.mjs <porta> --onde --json lab/terreno-3d/misure/onde-frame.json` contro la preview della build, Chrome 158
headless sulla RTX 2070 (ANGLE D3D11, 1904 × 985, senza vsync), la partenza del seme (che dichiara già l'acqua del mondo come automa:
le sue correnti tengono il campo sveglio anche «a riposo»), accanto all'acqua più vicina, la camera alla massima distanza (15), 8 s a riga.

Il campo: 512 × 512 celle (otto per lato di casella su 64 caselle), due bersagli RGBA16F, un passo ogni 1/60 s.

| riga | fps | frame JS (mediana / p95, ms) | tick (ms) | GPU (mediana / p95, ms) | JS del campo a frame (ms, il peggiore) | draw call |
|---|---:|---|---:|---|---|---:|
| caricamento a freddo | 50 | 14,10 / 36,50 | 7,25 | 6,32 / 13,45 | 0,332 (3,7) | 258 |
| il campo spento (l'acqua come prima) | 103 | 9,30 / 14,00 | 5,60 | 5,16 / 6,62 | 0,002 | 275 |
| il campo a riposo (niente lo muove, le correnti del seme sì) | 103 | 9,10 / 13,90 | 5,27 | 5,47 / 6,86 | 0,114 (0,8) | 262 |
| il campo pieno (24 sorgenti a ogni frame) | 100 | 9,90 / 14,00 | 5,46 | 5,37 / 6,72 | 0,154 (1,1) | 262 |
| il campo pieno, l'acqua non lo legge | 103 | 9,40 / 13,70 | 5,41 | 5,50 / 7,06 | 0,142 (1,3) | 269 |
| il campo pieno, una pioggia che allaga le rive | 37 | 24,10 / 37,60 | 8,96 | 10,67 / 19,35 | 0,516 (1,6) | 276 |
| la stessa pioggia, l'acqua non legge il campo | 35 | 26,90 / 38,60 | 8,14 | 11,98 / 23,44 | 0,581 (1,7) | 266 |
| la stessa pioggia, il campo spento | 46 | 20,30 / 35,10 | 7,50 | 8,50 / 17,82 | 0,001 | 264 |

**Il passo da solo** (120 passi fra due frame, la timer query della GPU, mediana di 5): 0,035 ms senza sorgenti, 0,060 con le 24
(nella prova di prima 0,039 e 0,034, in quella prima ancora 0,080 e 0,063).

- **La GPU non lo vede**: fra il campo spento, a riposo, pieno e pieno senza che l'acqua lo legga il frame GPU sta fra 5,2 e 5,5 ms di
  mediana, in un ordine che cambia da una prova all'altra (nella prova di prima: 6,0 spento, 5,2 a riposo, 5,0 pieno, 5,0 senza disegno); il
  passo costa meno di un decimo di millisecondo, e il disegno dell'acqua cinque letture in più a frammento.
- **Il JS del campo** sulla pagina 0,1-0,15 ms a frame (la maschera e le correnti solo quando cambiano, le sorgenti, i passi); con le
  correnti lette sei volte al secondo e le caselle che la pioggia allaga 0,5-0,6 (il frame peggiore 1,7). Al caricamento il frame peggiore
  del campo era di 27 ms (la maschera di tutti i luoghi in un colpo): con quattro luoghi a frame (`RIPPLE.placesPerFrame`) 3,7; il programma
  del passo, compilato al primo passo, costava un frame di 114 ms: compilato prima (`compileAsync`) non si vede più.
- **La pioggia** che allaga le rive costa da sola ciò che costa (le caselle che cambiano tipo, le mesh e i solidi rifatti, la via di T483):
  col campo spento il frame resta a 20-21 ms di JS e 8,5-10,6 di GPU, nelle due prove con l'ordine inverso; le tre righe della pioggia vanno
  lette insieme, l'allagamento cresce mentre si misura.
- **Non misurato**: le GPU integrate e i telefoni.

Le foto della misura (il lago mosso dalle 24 sorgenti, la corrente della pioggia) sono in `docs/catture/T485/`.
