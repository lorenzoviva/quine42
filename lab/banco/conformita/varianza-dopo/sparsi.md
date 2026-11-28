## Quanto variano fra i semi

6 semi per programma, alla scatola del gioco (i nostri) o di models.xml (mxgmn, nel riferimento); la mediana delle coppie di semi. «Forma»: i voxel pieni in un seme e vuoti nell’altro, sui pieni in almeno uno; «lettere»: le celle piene in almeno uno con un’altra lettera. Statico: forma sotto 0,01 (la soglia di lab/banco/varianza.ts).

| dove | programmi misurati | forma: mediana | statici (forma < 0,01) | lettere: mediana | non misurati |
|---|---|---|---|---|---|
| seme | 103 | 0.023 | 49 | 0.214 | 0 |
| seme (prima) | 98 | 0.143 | 47 | 0.244 | 0 |
| forte dell’autore | 1 | 0.920 | 0 | 0.965 | 0 |
| forte dell’autore (prima) | 1 | 0.924 | 0 | 0.960 | 0 |
| aurora | 8 | 0.003 | 6 | 0.007 | 0 |
| aurora (prima) | 8 | 0.003 | 6 | 0.006 | 0 |
| mesa | 48 | 0.000 | 29 | 0.014 | 0 |
| mesa (prima) | 48 | 0.000 | 30 | 0.017 | 0 |
| neapolis | 69 | 0.032 | 29 | 0.043 | 0 |
| neapolis (prima) | 69 | 0.032 | 29 | 0.043 | 0 |
| orichalcum | 69 | 0.077 | 29 | 0.132 | 0 |
| orichalcum (prima) | 69 | 0.077 | 29 | 0.119 | 0 |
| sidera | 70 | 0.179 | 19 | 0.201 | 0 |
| sidera (prima) | 70 | 0.187 | 19 | 0.209 | 0 |
| mxgmn | 36 | 0.579 | 5 | 0.623 | 0 |
| mxgmn nel nostro motore | 36 | 0.579 | 5 | 0.623 | 0 |

### I costrutti e la varianza (tutti i programmi misurati, nostri e di mxgmn)

| costrutto | programmi con | forma: mediana con | statici con | programmi senza | forma: mediana senza |
|---|---|---|---|---|---|
| one | 249 | 0.288 | 37 | 155 | 0.000 |
| prl a moneta | 223 | 0.190 | 57 | 181 | 0.000 |
| markov | 16 | 0.321 | 6 | 388 | 0.058 |
| path | 6 | 0.321 | 1 | 398 | 0.058 |
| wfc | 15 | 0.657 | 0 | 389 | 0.046 |
| field | 6 | 0.477 | 0 | 398 | 0.057 |
| temperature | 2 | 0.786 | 0 | 402 | 0.059 |
| all | 289 | 0.239 | 72 | 115 | 0.000 |
| map | 57 | 0.349 | 1 | 347 | 0.017 |
| forme | 297 | 0.004 | 153 | 107 | 0.386 |
| import | 49 | 0.334 | 1 | 355 | 0.023 |

Dei nostri 368 programmi misurati, 92 non hanno né `one`, né una `prl` a moneta, né `path`, `wfc` o `convchain`: 92 di loro sono statici. Di quelli di mxgmn, 2 su 36.

### Prima e dopo, programma per programma

Prima: il testo sul disco col flusso di prima (`ours`; il seme del contratto 0.10 da git, il forte il file dell’autore). Dopo: portato (`portProgram`; il forte la copia per lo 0.11) con la semantica dell’originale. Solo i programmi misurati nei due.

| dove | programmi nei due | forma: mediana prima | dopo | varia di più (+0,01) | di meno (−0,01) | statici prima → dopo | diventano statici | non più statici |
|---|---|---|---|---|---|---|---|---|
| seme | 98 | 0.143 | 0.096 | 17 | 22 | 47 → 46 | 0 | 1 |
| forte dell’autore | 1 | 0.924 | 0.920 | 0 | 0 | 0 → 0 | 0 | 0 |
| aurora | 8 | 0.003 | 0.003 | 1 | 0 | 6 → 6 | 0 | 0 |
| mesa | 48 | 0.000 | 0.000 | 4 | 3 | 30 → 29 | 0 | 1 |
| neapolis | 69 | 0.032 | 0.032 | 14 | 9 | 29 → 29 | 0 | 0 |
| orichalcum | 69 | 0.077 | 0.077 | 8 | 12 | 29 → 29 | 0 | 0 |
| sidera | 70 | 0.187 | 0.179 | 11 | 15 | 19 → 19 | 0 | 0 |

Cambiati di più di 0,05 di forma (49; i primi 40):

| dove | programma | forma prima | dopo | costrutti dopo |
|---|---|---|---|---|
| seme | fantasy-cristallo-arcano | 0.615 | 0.130 | one, prl a moneta, forme, all |
| orichalcum | steampunk-stufa-in-ghisa | 0.503 | 0.024 | one, prl a moneta, forme, all |
| seme | fantasy-trono-di-pietra | 0.559 | 0.130 | one, prl a moneta, forme, all |
| neapolis | struttura-la-torre-della-banca-del-golfo | 0.477 | 0.050 | one, all, map, import |
| seme | fantasy-calderone-bollente | 0.476 | 0.052 | one, prl a moneta, forme, all |
| seme | fantasy-libreria-alchemica | 0.645 | 0.279 | one, prl a moneta, forme, all |
| sidera | futuristico-drone-cargo | 0.686 | 0.400 | one, prl a moneta, forme, all |
| neapolis | struttura-laboratorio-artigiano | 0.356 | 0.072 | one, prl a moneta, all, map, import |
| neapolis | struttura-laboratorio | 0.340 | 0.074 | one, prl a moneta, all, map, import |
| seme | barile | 0.384 | 0.125 | one, prl a moneta, forme, all |
| seme | fantasy-bancarella-mercato | 0.393 | 0.179 | one, prl a moneta, forme, all |
| orichalcum | steampunk-pompa-idraulica | 0.385 | 0.180 | one, forme, all |
| sidera | struttura-lounge-criogenica | 0.396 | 0.226 | one, prl a moneta, all, map, import |
| seme | banco | 0.797 | 0.951 | one, prl a moneta, forme, all |
| seme | viandante | 0.086 | 0.239 | one, prl a moneta, forme, all |
| orichalcum | persona-vapore | 0.021 | 0.159 | one, prl a moneta, forme, all |
| mesa | obj-abbeveratoio-di-pietra | 0.273 | 0.137 | one, all, map, import |
| seme | structure | 0.275 | 0.403 | one, prl a moneta, forme, all, map |
| sidera | struttura-faro | 0.414 | 0.287 | one, prl a moneta, all, map, import |
| sidera | shape-herb | 0.453 | 0.577 | one, forme, all |
| neapolis | struttura-torre-panoramica | 0.321 | 0.201 | one, prl a moneta, all, map, import |
| seme | rock | 0.571 | 0.451 | one, prl a moneta, forme, all |
| orichalcum | chiave-inglese | 0.333 | 0.450 | one, forme, all |
| neapolis | edicola | 0.188 | 0.300 | one, forme, all |
| seme | fattoria | 0.527 | 0.637 | one, prl a moneta, path, forme, all |
| sidera | futuristico-torretta-sensoriale | 0.529 | 0.421 | one, prl a moneta, forme, all |
| seme | cover-tuft | 0.883 | 0.793 | one, prl a moneta, forme, all |
| sidera | futuristico-capsula-criogenica | 0.454 | 0.364 | one, prl a moneta, forme, all |
| orichalcum | steampunk-lampione-a-gas | 0.519 | 0.432 | one, forme, all |
| seme | betulla | 0.652 | 0.736 | one, prl a moneta, forme, all |
| neapolis | struttura-mercato-coperto | 0.285 | 0.369 | one, prl a moneta, all, map, import |
| orichalcum | struttura-il-capanno-di-collaudo--medium | 0.112 | 0.195 | one, prl a moneta, forme, all |
| sidera | struttura-laboratorio-di-fusione | 0.289 | 0.371 | one, prl a moneta, all, map, import |
| orichalcum | struttura-officina | 0.273 | 0.353 | one, prl a moneta, all, map, import |
| sidera | futuristico-modulo-idroponico | 0.235 | 0.314 | one, prl a moneta, forme, all |
| sidera | struttura-il-portone-sorvegliato-della-t | 0.442 | 0.364 | one, all, map, import |
| neapolis | casa-comune-building-f2e1f8de | 0.277 | 0.354 | one, forme, all |
| sidera | futuristico-sintetizzatore-materia | 0.175 | 0.252 | one, prl a moneta, forme, all |
| orichalcum | shape-herb | 0.444 | 0.519 | one, forme, all |
| seme | cartello | 0.815 | 0.886 | one, prl a moneta, forme, all |

