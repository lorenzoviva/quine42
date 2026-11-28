## Quanto variano fra i semi

6 semi per programma, alla scatola del gioco (i nostri) o di models.xml (mxgmn, nel riferimento); la mediana delle coppie di semi. «Forma»: i voxel pieni in un seme e vuoti nell’altro, sui pieni in almeno uno; «lettere»: le celle piene in almeno uno con un’altra lettera. Statico: forma sotto 0,01 (la soglia di lab/banco/varianza.ts).

| dove | programmi misurati | forma: mediana | statici (forma < 0,01) | lettere: mediana | non misurati |
|---|---|---|---|---|---|
| seme | 103 | 0.031 | 49 | 0.222 | 0 |
| seme (prima) | 98 | 0.182 | 46 | 0.270 | 0 |
| forte dell’autore | 1 | 0.842 | 0 | 0.921 | 0 |
| forte dell’autore (prima) | 1 | 0.915 | 0 | 0.955 | 0 |
| aurora | 8 | 0.004 | 6 | 0.007 | 0 |
| aurora (prima) | 8 | 0.003 | 6 | 0.007 | 0 |
| mesa | 48 | 0.000 | 29 | 0.015 | 0 |
| mesa (prima) | 48 | 0.000 | 30 | 0.013 | 0 |
| neapolis | 69 | 0.032 | 29 | 0.044 | 0 |
| neapolis (prima) | 69 | 0.031 | 30 | 0.044 | 0 |
| orichalcum | 69 | 0.077 | 29 | 0.125 | 0 |
| orichalcum (prima) | 69 | 0.043 | 29 | 0.090 | 0 |
| sidera | 70 | 0.176 | 19 | 0.214 | 0 |
| sidera (prima) | 70 | 0.128 | 20 | 0.142 | 0 |
| mxgmn | 36 | 0.584 | 5 | 0.628 | 0 |
| mxgmn nel nostro motore | 36 | 0.584 | 5 | 0.628 | 0 |

### I costrutti e la varianza (tutti i programmi misurati, nostri e di mxgmn)

| costrutto | programmi con | forma: mediana con | statici con | programmi senza | forma: mediana senza |
|---|---|---|---|---|---|
| one | 249 | 0.320 | 37 | 155 | 0.000 |
| prl a moneta | 223 | 0.204 | 57 | 181 | 0.000 |
| markov | 16 | 0.299 | 6 | 388 | 0.062 |
| path | 6 | 0.299 | 1 | 398 | 0.062 |
| wfc | 15 | 0.658 | 0 | 389 | 0.043 |
| field | 6 | 0.445 | 0 | 398 | 0.061 |
| temperature | 2 | 0.791 | 0 | 402 | 0.063 |
| all | 289 | 0.278 | 72 | 115 | 0.000 |
| map | 57 | 0.372 | 1 | 347 | 0.021 |
| forme | 297 | 0.005 | 153 | 107 | 0.401 |
| import | 49 | 0.356 | 1 | 355 | 0.025 |

Dei nostri 368 programmi misurati, 92 non hanno né `one`, né una `prl` a moneta, né `path`, `wfc` o `convchain`: 92 di loro sono statici. Di quelli di mxgmn, 2 su 36.

### Prima e dopo, programma per programma

Prima: il testo sul disco col flusso di prima (`ours`; il seme del contratto 0.10 da git, il forte il file dell’autore). Dopo: portato (`portProgram`; il forte la copia per lo 0.11) con la semantica dell’originale. Solo i programmi misurati nei due.

| dove | programmi nei due | forma: mediana prima | dopo | varia di più (+0,01) | di meno (−0,01) | statici prima → dopo | diventano statici | non più statici |
|---|---|---|---|---|---|---|---|---|
| seme | 98 | 0.182 | 0.089 | 17 | 26 | 46 → 46 | 0 | 0 |
| forte dell’autore | 1 | 0.915 | 0.842 | 0 | 1 | 0 → 0 | 0 | 0 |
| aurora | 8 | 0.003 | 0.004 | 0 | 0 | 6 → 6 | 0 | 0 |
| mesa | 48 | 0.000 | 0.000 | 10 | 2 | 30 → 29 | 1 | 2 |
| neapolis | 69 | 0.031 | 0.032 | 19 | 8 | 30 → 29 | 0 | 1 |
| orichalcum | 69 | 0.043 | 0.077 | 19 | 8 | 29 → 29 | 0 | 0 |
| sidera | 70 | 0.128 | 0.176 | 29 | 8 | 20 → 19 | 0 | 1 |

Cambiati di più di 0,05 di forma (92; i primi 40):

| dove | programma | forma prima | dopo | costrutti dopo |
|---|---|---|---|---|
| sidera | struttura-l-hangar-delle-navette-leggere | 0.030 | 0.510 | one, all, map, import |
| neapolis | struttura-la-torre-della-banca-del-golfo | 0.046 | 0.477 | one, all, map, import |
| seme | fantasy-altare-runico | 0.463 | 0.034 | one, prl a moneta, forme, all |
| sidera | futuristico-drone-cargo | 0.469 | 0.847 | one, prl a moneta, forme, all |
| orichalcum | telegrafo-pneumatico | 0.475 | 0.128 | one, forme, all |
| neapolis | struttura-laboratorio-artigiano | 0.072 | 0.384 | one, prl a moneta, all, map, import |
| neapolis | struttura-laboratorio | 0.056 | 0.366 | one, prl a moneta, all, map, import |
| neapolis | struttura-condominio | 0.045 | 0.355 | one, prl a moneta, all, map, import |
| seme | fantasy-trono-di-pietra | 0.603 | 0.304 | one, prl a moneta, forme, all |
| sidera | struttura-stazione-di-transito | 0.189 | 0.479 | one, prl a moneta, all, map, import |
| seme | banco | 0.537 | 0.827 | one, prl a moneta, forme, all |
| neapolis | struttura-mercato-a-padiglione | 0.044 | 0.320 | one, prl a moneta, all, map, import |
| neapolis | casa-comune-structure-f2e1f8de | 0.156 | 0.425 | one, all, map, import |
| sidera | casa-comune-structure-052c7ac8 | 0.039 | 0.305 | one, prl a moneta, all, map, import |
| orichalcum | struttura-taverna-delle-caldaie | 0.043 | 0.307 | one, prl a moneta, all, map, import |
| neapolis | struttura-mercato-coperto-rionale | 0.074 | 0.333 | one, prl a moneta, all, map, import |
| orichalcum | struttura-palazzina-degli-inventori | 0.041 | 0.298 | one, prl a moneta, all, map, import |
| neapolis | struttura-bistrot | 0.183 | 0.439 | one, prl a moneta, all, map, import |
| mesa | obj-cisterna-della-stazione | 0.068 | 0.317 | one, prl a moneta, all, map, import |
| orichalcum | struttura-palazzo-dei-meccanici | 0.141 | 0.390 | one, prl a moneta, all, map, import |
| sidera | struttura-bar-orbitale | 0.114 | 0.348 | one, prl a moneta, all, map, import |
| sidera | struttura-laboratorio-del-plasma | 0.277 | 0.495 | one, prl a moneta, all, map, import |
| neapolis | obj-gozzo-tirato-a-secco | 0.284 | 0.499 | one, prl a moneta, all, map, import |
| sidera | struttura-santuario-della-luce | 0.196 | 0.410 | one, prl a moneta, all, map, import |
| orichalcum | casa-comune-structure-ee18c0d6 | 0.037 | 0.251 | one, prl a moneta, all, map, import |
| sidera | struttura-il-portone-sorvegliato-della-t | 0.184 | 0.398 | one, all, map, import |
| orichalcum | struttura-cattedrale | 0.181 | 0.388 | one, prl a moneta, all, map, import |
| neapolis | struttura-chiesa-moderna | 0.288 | 0.481 | one, prl a moneta, all, map, import |
| sidera | struttura-l-hangar-dei-rifornimenti-dell | 0.181 | 0.374 | one, all, map, import |
| seme | viandante | 0.275 | 0.087 | one, prl a moneta, forme, all |
| neapolis | moderno-antenna | 0.540 | 0.351 | one, forme, all |
| sidera | sidera-torre-telemetria | 0.191 | 0.369 | one, prl a moneta, forme, all |
| sidera | struttura-santuario-quantico | 0.197 | 0.374 | one, prl a moneta, all, map, import |
| orichalcum | steampunk-caldaia-a-pressione | 0.214 | 0.385 | one, prl a moneta, forme, all |
| sidera | struttura-lounge-criogenica | 0.226 | 0.396 | one, prl a moneta, all, map, import |
| neapolis | struttura-torre-panoramica | 0.187 | 0.346 | one, prl a moneta, all, map, import |
| sidera | struttura-scalo-navette | 0.150 | 0.307 | one, prl a moneta, field, all, map, import |
| neapolis | struttura-mercato-coperto | 0.146 | 0.302 | one, prl a moneta, all, map, import |
| mesa | obj-abbeveratoio-di-pietra | 0.133 | 0.287 | one, all, map, import |
| orichalcum | persona-vapore | 0.170 | 0.021 | one, prl a moneta, forme, all |

