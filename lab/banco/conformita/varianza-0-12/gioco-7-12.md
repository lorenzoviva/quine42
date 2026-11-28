## Quanto variano fra i semi

6 semi per programma, alla scatola del gioco (i nostri) o di models.xml (mxgmn, nel riferimento); la mediana delle coppie di semi. «Forma»: i voxel pieni in un seme e vuoti nell’altro, sui pieni in almeno uno; «lettere»: le celle piene in almeno uno con un’altra lettera. Statico: forma sotto 0,01 (la soglia di lab/banco/varianza.ts).

| dove | programmi misurati | forma: mediana | statici (forma < 0,01) | lettere: mediana | non misurati |
|---|---|---|---|---|---|
| seme | 103 | 0.022 | 49 | 0.189 | 0 |
| forte dell’autore | 1 | 0.929 | 0 | 0.974 | 0 |
| aurora | 8 | 0.003 | 6 | 0.007 | 0 |
| mesa | 48 | 0.000 | 29 | 0.016 | 0 |
| neapolis | 69 | 0.044 | 26 | 0.062 | 0 |
| orichalcum | 69 | 0.077 | 29 | 0.130 | 0 |
| sidera | 70 | 0.144 | 19 | 0.175 | 0 |
| mxgmn | 36 | 0.575 | 5 | 0.625 | 0 |
| mxgmn nel nostro motore | 36 | 0.575 | 5 | 0.625 | 0 |

### I costrutti e la varianza (tutti i programmi misurati, nostri e di mxgmn)

| costrutto | programmi con | forma: mediana con | statici con | programmi senza | forma: mediana senza |
|---|---|---|---|---|---|
| one | 253 | 0.312 | 37 | 151 | 0.000 |
| prl a moneta | 223 | 0.189 | 55 | 181 | 0.000 |
| markov | 16 | 0.443 | 6 | 388 | 0.065 |
| path | 6 | 0.470 | 1 | 398 | 0.065 |
| wfc | 15 | 0.657 | 0 | 389 | 0.046 |
| field | 6 | 0.479 | 0 | 398 | 0.063 |
| temperature | 2 | 0.785 | 0 | 402 | 0.067 |
| all | 293 | 0.259 | 73 | 111 | 0.000 |
| map | 57 | 0.367 | 1 | 347 | 0.021 |
| forme | 297 | 0.007 | 150 | 107 | 0.413 |
| import | 50 | 0.337 | 2 | 354 | 0.026 |

Dei nostri 368 programmi misurati, 90 non hanno né `one`, né una `prl` a moneta, né `path`, `wfc` o `convchain`: 90 di loro sono statici. Di quelli di mxgmn, 2 su 36.

