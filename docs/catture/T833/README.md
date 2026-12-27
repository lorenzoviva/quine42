# T833 — Un mezzo di terra è un mezzo

Kernel 0.14.75 (ADR-0453), sulle copie dei tre mondi di T743 (gli originali non sono stati toccati). Nel gioco offline, Chrome headless con la GPU di questa macchina, tasti e mouse veri. Il banco:
[`lab/banco/mezzi/`](../../../lab/banco/mezzi/README.md).

| Foto | Che cosa si vede |
|---|---|
| `prima-neapolis.png`, `prima-orichalcum.png` | com'erano: l'utilitaria larga una casella con chi guida fuori dal tetto, le moto e la bici cavalcate di traverso, la carrozza grande quanto un baule |
| `generici.png` | gli otto generici del seme, uno per genere: davanti, di fianco, di dietro, poi con chi guida e chi ci sta sopra, e senza il tetto |
| `scultore-neapolis.png`, `scultore-orichalcum.png`, `scultore-aurora.png` | i sei riscolpiti dai modelli veri: utilitaria, bicicletta, Vespa, carrozza, carro del fieno coi buoi, carretto a mano |
| `auto-parcheggiato.jpg`, `auto-alla-guida.jpg`, `auto-2-up.jpg` | `neapolis`: l'utilitaria accanto al viandante, «Sali», e in giro per l'isolato |
| `bici-2-up.jpg` | la bicicletta con la camera girata di un quarto: va lungo le sue ruote; accanto l'utilitaria, alla stessa scala |
| `carrozza-parcheggiato.jpg`, `carrozza-1-left.jpg`, `carrozza-3-right.jpg` | `orichalcum`: la carrozza di città, il cocchiere a cassetta, il cavallo davanti |
| `generico-moto-alla-guida.jpg`, `generico-carretto-alla-guida.jpg` | due mezzi che lo Scultore non ha ancora rifatto: la moto da strada e il carretto delle caldarroste (col suo braciere acceso), che si spinge dalle stanghe |
| `molti-bea-vede-chi-guida.jpg`, `molti-bea-vede-in-corsa.jpg` | in molti, lo schermo di Bea: l'altro viandante al volante, dentro |

## Che cosa si è misurato

- **Un isolato intero nel gioco** (`browser.mjs`, i tasti della via, ogni svolta un poco prima o dopo): l'auto 18 s, la bicicletta con la camera girata 16 s, la carrozza 27 s;
  36-53 fotogrammi al secondo, nessun errore in console. Fatto due volte, la seconda sulla build finale con il base di T837: un urto in tutto, dell'auto, la prima volta. Lo stesso giro in Node (`isolato.ts`): 14, 14 e 26 s, zero urti.
- **La città di prova** (`guida.ts`, strade di 2 · 4 · 2 caselle coi lampioni): bici, moto, carretto, carro, carrozza e auto finiscono il giro nei due versi, anche con un'auto in sosta per lato; il furgone senza auto in sosta
  (fra un'auto e un lampione restano 2,55 caselle, lui è largo 2,3); l'autobus gira nei viali di 3 · 6 · 3, non in una strada. Col moto di prima (`--prima`) un'auto a misura vera si ferma alla seconda svolta.
- **In molti** (server di sviluppo, due browser, `molti.mjs`): in 700 fotogrammi nessun salto oltre 0,3 caselle, l'auto di chi guida e quella di chi guarda a 0,04 caselle al più.
- **Dove stanno** (`dove.ts`, 25 luoghi attorno all'inizio): 38 mezzi a `neapolis`, tutti salgono e vanno. Nessuno chiude la strada; quelli nei box dei complessi sono bici e moto.
- **Quanto costa** guidare: un terzo di millisecondo a tick, 7,6 ms il più lungo.

## I sei coi modelli veri

Sull'abbonamento (`npm run genera -- <universo> --rigenera modelli --tipi … --via coda`), Opus 5.5 a sforzo basso, il predefinito della rigenerazione; il listino è ciò che sarebbero costati con l'API, nessuna chiamata l'ha usata.

| Mezzo | Mondo | Genere | Voto dell'Artista (prima) | Chiamate | Al listino |
|---|---|---|---|---|---|
| Utilitaria parcheggiata lungo il marciapiede | `neapolis` | auto | 5 (5) | 4 | 0,32 $ |
| Bicicletta da città sul cavalletto | `neapolis` | bici | 6 (5) | 4 | 0,32 $ |
| Vespa 125 sul cavalletto | `neapolis` | moto | 5 (4) | 5 | 0,31 $ |
| Carrozza di città con le lanterne d'ottone | `orichalcum` | carrozza | 6 (6) | 4 | 0,50 $ |
| Carretto a mano | `aurora` | carretto | 6 (6) | 4 | 0,23 $ |
| Carro del fieno | `aurora` | carro | 7 (6) | 2 | 0,20 $ |

Uno solo su sei è tornato allo Scultore per un controllo (la Vespa, una volta). I voti dell'Artista guardano lo stile e non dicono che prima ci si guidava di traverso: quello lo dicono i controlli del kernel.

## Che cosa manca

- Le ruote e le gambe del cavallo non girano: il modello è fermo mentre va.
- Nei box dei complessi, di due caselle, un'auto a misura vera non entra.
