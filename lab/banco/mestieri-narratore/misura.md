# Il Narratore scrive mestieri e imprese: la misura (T245g)

Data: 2026-12-02 · universo `valmora` (una copia in memoria) · via diretta ad Anthropic, `claude-haiku-5-5` per `gemini-3.1-flash-lite` · tetto $0.500

## I mestieri (`job.program`)

Dei mestieri delle persone senza programma, i primi 4.

| Mestiere | Esito | Chiamate | Token (ingresso / dalla cache / risposta) | Costo |
|---|---|---|---|---|
| cacciatore di topi | programma «rat-catcher» | 2 | 18538 / 11811 / 1384, 18669 / 11811 / 1960 | $0.0033 |
| bottaio | programma «cooper» | 1 | 18383 / 11811 / 1977 | $0.0018 |
| tessitrice | programma «weaver» | 1 | 18437 / 11811 / 1614 | $0.0016 |
| fornaio | programma «baker» | 2 | 18410 / 11811 / 1316, 18495 / 11811 / 2377 | $0.0034 |

## Le imprese (`venture.plan`)

| Richiesta | Esito | Chiamate | Token (ingresso / dalla cache / risposta) | Costo |
|---|---|---|---|---|
| Il vecchio ponte sul torrente è crollato: la gente del posto ne costruisce uno nuovo. | «Il ponte nuovo sul torrente» (construction, Taglio dei tronchi → Sgrossatura e incastri → Posa delle travi sul torrente → Assito e corrimano; squadra di 5) | 1 | 13406 / 0 / 825 | $0.0021 |
| Si prepara la festa del raccolto, in piazza, con tutto il paese. | «La festa del raccolto in piazza di Prato dell'Eco» (feast, Raccolta del grano → Pane per la piazza → Tavole e panche → Ghirlande di lana → Pesce alla brace → Semina dei fiori; squadra di 6) | 1 | 13426 / 12641 / 959 | $0.0007 |

## Per compito

| Compito | Chiamate | Ingresso medio (token) | Dalla cache | Risposta media | Sistema / richiesta (caratteri) | Costo medio |
|---|---|---|---|---|---|---|
| `job.program` | 6 | 18489 | 11811 | 1771 | 27091 / 8654 | $0.0017 |
| `venture.plan` | 2 | 13416 | 6321 | 892 | 27091 / 1728 | $0.0014 |

In tutto: 8 chiamate pagate, $0.013; il varco ha contato $0.013.

## Il registro

- kernel: il programma di «cacciatore di topi» non torna: rat-catcher: ciò che porta «bastone-nodoso» non è un oggetto del registro; rat-catcher: ciò che porta «sacca-di-cuoio» non è un oggetto del registro; rat-catcher: ciò che p
- narrator: la giornata di «cacciatore di topi»: take take go patrol · patrol wait patrol · carry go chat go eat · rest
- narrator: la giornata di «bottaio»: go gather go chat · carry produce use wait · go eat chat · go rest
- narrator: la giornata di «tessitrice»: go produce · go gather go produce chat · carry chat eat · go rest
- kernel: il programma di «fornaio» non torna: baker: ciò che produce «cibo-da-viaggio» non è un oggetto del registro; baker: ciò che porta «cibo-da-viaggio» non è un oggetto del registro.
- narrator: la giornata di «fornaio»: go gather go produce · carry go chat wait · go eat chat · rest
- narrator: «Il ponte nuovo sul torrente» a «Prato dell'Eco»: Taglio dei tronchi → Sgrossatura e incastri → Posa delle travi sul torrente → Assito e corrimano
- narrator: «La festa del raccolto in piazza di Prato dell'Eco» a «Prato dell'Eco»: Raccolta del grano → Pane per la piazza → Tavole e panche → Ghirlande di lana → Pesce alla brace → Semina dei fiori
