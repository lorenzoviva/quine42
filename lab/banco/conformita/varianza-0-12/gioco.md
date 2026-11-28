## Quanto variano fra i semi

6 semi per programma, alla scatola del gioco (i nostri) o di models.xml (mxgmn, nel riferimento); la mediana delle coppie di semi. «Forma»: i voxel pieni in un seme e vuoti nell’altro, sui pieni in almeno uno; «lettere»: le celle piene in almeno uno con un’altra lettera. Statico: forma sotto 0,01 (la soglia di lab/banco/varianza.ts).

| dove | programmi misurati | forma: mediana | statici (forma < 0,01) | lettere: mediana | non misurati |
|---|---|---|---|---|---|
| seme | 103 | 0.023 | 49 | 0.263 | 0 |
| forte dell’autore | 1 | 0.905 | 0 | 0.954 | 0 |
| aurora | 8 | 0.003 | 6 | 0.006 | 0 |
| mesa | 48 | 0.000 | 30 | 0.009 | 0 |
| neapolis | 69 | 0.062 | 28 | 0.085 | 0 |
| orichalcum | 69 | 0.051 | 31 | 0.122 | 0 |
| sidera | 70 | 0.146 | 20 | 0.176 | 0 |
| mxgmn | 36 | 0.585 | 5 | 0.633 | 0 |
| mxgmn nel nostro motore | 36 | 0.585 | 5 | 0.633 | 0 |

### I costrutti e la varianza (tutti i programmi misurati, nostri e di mxgmn)

| costrutto | programmi con | forma: mediana con | statici con | programmi senza | forma: mediana senza |
|---|---|---|---|---|---|
| one | 253 | 0.324 | 43 | 151 | 0.000 |
| prl a moneta | 223 | 0.237 | 60 | 181 | 0.000 |
| markov | 16 | 0.330 | 6 | 388 | 0.061 |
| path | 6 | 0.330 | 1 | 398 | 0.061 |
| wfc | 15 | 0.658 | 0 | 389 | 0.044 |
| field | 6 | 0.442 | 0 | 398 | 0.059 |
| temperature | 2 | 0.788 | 0 | 402 | 0.062 |
| all | 293 | 0.278 | 79 | 111 | 0.000 |
| map | 57 | 0.358 | 2 | 347 | 0.017 |
| forme | 297 | 0.004 | 155 | 107 | 0.404 |
| import | 50 | 0.352 | 3 | 354 | 0.023 |

Dei nostri 368 programmi misurati, 90 non hanno né `one`, né una `prl` a moneta, né `path`, `wfc` o `convchain`: 90 di loro sono statici. Di quelli di mxgmn, 2 su 36.

