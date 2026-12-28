# T836 — Le case portano il segno del loro mondo (ADR-0459)

La prova coi modelli veri: Opus 5.5 a sforzo `low` dalla coda dell'abbonamento, lo Scultore e l'Artista della rigenerazione, sui mondi di `T743` letti e mai scritti
(`lab/banco/ornamenti/`). In ogni foto la riga di sopra è **prima** (la stessa richiesta senza segni), quella di sotto **dopo**: il seme 1 da davanti, da destra e da dietro, poi i
semi 2 e 3 da davanti, cioè le altre case della stessa via.

I due elenchi li ha scritti l'Artista in una chiamata per mondo, con gli arredi: 29 e 30 secondi, circa 3 000 token in tutto (`lab/banco/ornamenti/orichalcum.json`, `neapolis.json`). A
`orichalcum` comignolo, ciminiera, orologio, tubo del vapore, caldaietta, cappello girevole, insegna di bottega; a `neapolis` antenna, comignolo, persiane, balcone, tenda da sole,
insegna, orologio, saracinesca.

| Mondo | Casa | Segni chiesti | Voto (prima → dopo) | Si riconosce il mondo, alla cieca | Chiamate | Tempo | Token in uscita |
|---|---|---|---|---|---|---|---|
| orichalcum | casa comune (Media) | caldaia, comignolo | 6 → 6 | 3 → **6** | 4 → 5 | 218 → 516 s | 11 096 → 40 103 |
| orichalcum | officina (Media) | caldaia, orologio | 4 → 5 | 2 → **3** | 4 → 6 | 300 → 627 s | 10 632 → 18 030 |
| orichalcum | cappella (Media) | insegna, comignolo | 4 → 3 | 2 → **3** | 5 → 6 | 404 → 489 s | 14 536 → 24 681 |
| orichalcum | casa operaia (Grande) | comignolo, tubo, caldaia | 6 → 4 | 4 → 3 | 6 → 7 | 490 → 370 s | 29 651 → 38 329 |
| neapolis | casa comune (Media) | persiane, antenna | 5 → 5 | 3 → **4** | 5 → 4 | 527 → 287 s | 14 820 → 9 988 |
| neapolis | trattoria (Media) | insegna, comignolo | 5 → 5 | 2 → **3** | 4 → 6 | 293 → 384 s | 20 469 → 32 261 |

Il voto è quello di sempre, ma dopo l'Artista guarda anche i segni, quindi i due numeri non sono dello stesso metro. **Alla cieca** è un'altra domanda: le due tavole insieme, in un ordine non detto,
col solo tema del mondo e nessuna parola sui segni (`confronto.json`). Il tempo è anche di chi aspettava nella coda. Un giro per casa: sono indizi, non medie.

**Che cosa si vede.** I segni ci sono, grandi, e il mondo si riconosce un po' di più in cinque case su sei; il voto di qualità non sale (in media da 5,0 a 4,7). La casa comune di
`orichalcum` ha la caldaia accesa accanto alla porta e il comignolo col cappello; l'officina l'orologio sul timpano; quella di `neapolis` le persiane verdi e l'antenna. L'insegna della cappella lo Scultore l'ha lasciata fuori,
come la richiesta gli permette, e ha messo un campaniletto sul tetto (che alla cieca non basta a dire «cappella»). La Grande è la meno riuscita: la caldaia e il tubo ci sono, il comignolo no, e il tetto senza abbaini pesa più dei segni.

**Che cosa resta.** Le case in sé sono povere per altro (tetti troppo alti sulla Media, facciate con poche finestre): non lo fanno i segni. I token in uscita crescono di tre quinti (da 101 000 a 163 000 sulle sei case), per
i programmi più lunghi e per i ritorni allo Scultore quando un segno manca.

**Tre giri per arrivarci**: (1) a parole sole il comignolo era largo due voxel e la caldaia stava sul fianco: ora la richiesta dice i voxel e dove guarda il gioco; (2) nell'officina i due segni erano nel
programma e nessun seme li mostrava, perché le loro regole non trovavano posto: ora il kernel li cerca e lo dice (`signsLacking`); (3) sulla Grande la stessa misura era uno stecco: ora cresce con la casa. Le foto e la
tabella sono dell'ultimo giro; solo la casa operaia ha la misura che cresce, che per una Media non cambia niente. Il ritorno di un secondo seme che non regge, e la regola che conta i semi, sono
venuti dopo: con quella di oggi la cappella di dopo ne terrebbe quattro, l'officina uno (il suo secondo seme ha una stanza larga 2,9 caselle).
