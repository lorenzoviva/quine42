# I bivi degli individui: la misura (T245h)

Data: 2026-12-03 · universo `valmora` (una copia in memoria) · via diretta ad Anthropic, `claude-sonnet-5-5` · sceglie l'Attore, dalla scheda · tetto $0.300

| Individuo | Carattere | Bivio | Scelta | Battuta | Token (ingresso / dalla cache / risposta) | Costo |
|---|---|---|---|---|---|---|
| Micetto (Cacciatore di topi) | dal seme | missing:item.grano | give_up (actor) | Grano, grano... io sono un gatto, i topi si cacciano anche senza. Vado a scaldarmi in piazza, bonombo. | 8360 / 0 / 64 | $0.021 |
| Ombra (Cacciatore di topi) | dal seme | blocked | wait (actor) | Bonombo, giornata storta. Aspetto un poco, poi riprovo. | 7824 / 0 / 43 | $0.019 |
| Aldo (Bottaio) | dal seme | missing:item.ciocco | ask_neighbour (actor) | Mi manca un ciocco, bonombo... vado a chiederlo a Cosimo, che di legna ne ha sempre. | 8440 / 0 / 63 | $0.021 |
| Fiocco (Cacciatore di topi) | dal seme | missing:item.grano | ask_neighbour (actor) | Bonombo. Manca grano, io non mi fido dei forestieri. Chiedo a chi sta qui vicino. | 8961 / 6653 / 61 | $0.0059 |
| Ottone (tessitrice) | dal seme | blocked | wait (actor) | (si accuccia accanto al telaio, la coda che frusta piano) Frrr... mrrau. | 8014 / 6631 / 49 | $0.0039 |
| Bastiano (fornaio) | dal seme | missing:item.ciocco | ask_neighbour (actor) | Bonombo, macico... ho lasciato il ciocco da qualche parte, come sempre: ne hai uno da prestarmi per il forno? | 8159 / 6642 / 70 | $0.0044 |

## Per compito

| Compito | Chiamate | Ingresso medio (token) | Dalla cache | Risposta media | Sistema / richiesta (caratteri) | Costo medio |
|---|---|---|---|---|---|---|
| `npc.decide` | 6 | 8293 | 3321 | 58 | 15671 / 3636 | $0.013 |

In tutto: 6 chiamate pagate, $0.075; il varco ha contato $0.075.
