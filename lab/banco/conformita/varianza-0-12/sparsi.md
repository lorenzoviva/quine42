## Quanto variano fra i semi

6 semi per programma, alla scatola del gioco (i nostri) o di models.xml (mxgmn, nel riferimento); la mediana delle coppie di semi. «Forma»: i voxel pieni in un seme e vuoti nell’altro, sui pieni in almeno uno; «lettere»: le celle piene in almeno uno con un’altra lettera. Statico: forma sotto 0,01 (la soglia di lab/banco/varianza.ts).

| dove | programmi misurati | forma: mediana | statici (forma < 0,01) | lettere: mediana | non misurati |
|---|---|---|---|---|---|
| seme | 103 | 0.023 | 49 | 0.214 | 0 |
| forte dell’autore | 1 | 0.920 | 0 | 0.965 | 0 |
| aurora | 8 | 0.003 | 6 | 0.007 | 0 |
| mesa | 48 | 0.000 | 29 | 0.014 | 0 |
| neapolis | 69 | 0.054 | 26 | 0.062 | 0 |
| orichalcum | 69 | 0.077 | 29 | 0.132 | 0 |
| sidera | 70 | 0.179 | 19 | 0.201 | 0 |
| mxgmn | 36 | 0.579 | 5 | 0.623 | 0 |
| mxgmn nel nostro motore | 36 | 0.579 | 5 | 0.623 | 0 |

### I costrutti e la varianza (tutti i programmi misurati, nostri e di mxgmn)

| costrutto | programmi con | forma: mediana con | statici con | programmi senza | forma: mediana senza |
|---|---|---|---|---|---|
| one | 253 | 0.287 | 37 | 151 | 0.000 |
| prl a moneta | 223 | 0.195 | 55 | 181 | 0.000 |
| markov | 16 | 0.321 | 6 | 388 | 0.061 |
| path | 6 | 0.321 | 1 | 398 | 0.061 |
| wfc | 15 | 0.657 | 0 | 389 | 0.052 |
| field | 6 | 0.477 | 0 | 398 | 0.059 |
| temperature | 2 | 0.786 | 0 | 402 | 0.063 |
| all | 293 | 0.239 | 73 | 111 | 0.000 |
| map | 57 | 0.337 | 1 | 347 | 0.021 |
| forme | 297 | 0.007 | 150 | 107 | 0.381 |
| import | 50 | 0.319 | 2 | 354 | 0.024 |

Dei nostri 368 programmi misurati, 90 non hanno né `one`, né una `prl` a moneta, né `path`, `wfc` o `convchain`: 90 di loro sono statici. Di quelli di mxgmn, 2 su 36.

