# Lo scavo del layout prima e dopo (T550, ADR-0284)

Data: 2026-11-28 · kernel 0.11.4 (prima) e 0.11.5 (dopo) · `lab/scripts/rete-gradini.ts --griglia 6` · Node, offline, nessuna chiamata.

**Che cosa si misura.** La regola 10 dei gradini sui 169 luoghi del seme di un quadrato 13 × 13 attorno all'origine, pianificati uno per
uno coi modelli locali (`planAhead`: gli stessi a ogni corsa). Con `--scavo N` il sentiero del seme (`p`) dice `cut: N`: una strada
incassata dovunque il layout lo scrive. È il caso più duro che il seme permetta: i sentieri sono le vie della rete, arrivano ai varchi e alle
porte, corrono lungo i laghi. **Prima** è il kernel 0.11.4, che ignora il campo: i numeri di oggi con lo stesso universo. **Dopo** è il kernel
di T550. Le corse pianificano senza far passare il tempo, quindi l'acqua non scorre (`flooded` 0): il riempimento è provato da
`tests/scavo.test.ts`.

I file: `scavo/prima-<caso>.json`, `scavo/dopo-<caso>.json` (con l'elenco delle coppie oltre il gradino, `overPairs`).

## I numeri

| caso | coppie aperte | oltre il gradino prima → dopo | coppie nuove / tolte | rampe | raggiunte | enclavi tenute | staccate |
|---|---:|---:|---:|---:|---:|---:|---:|
| seme, senza scavo | 91 576 | 0 → 0 | — | 0 → 0 | 48 174 → 48 174 | 0 | 0 |
| `--scavo 1` | 91 576 | 0 → 0 | — | 0 → 0 | 48 174 → 48 174 | 0 | 0 |
| `--scavo 2` | 91 576 | 0 → 0 | — | 0 → 0 | 48 174 → 48 174 | 0 | 0 |
| `--rialzo 8 --scavo 2` | 91 576 | 2 835 → 2 838 | 23 / 20 | 162 → 156 | 45 554 → 45 556 | 95 → 95 | 0 → 0 |
| `--vero --scavo 2` | 95 511 | 4 061 → 4 051 | 53 / 63 | 191 → 178 | 47 868 → 47 876 | 120 → 121 | 46 → 46 |
| `--vero --arcipelago --scavo 2` | 108 109 | 139 → 137 | 0 / 2 | 0 → 0 | 54 408 → 54 408 | 0 | 0 |

Le caselle del sentiero, dopo:

| caso | caselle | scavate in tutto | in parte | no: bordo | no: lotto | no: trattenute | livelli scesi | `cliffs` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `--scavo 1` | 3 927 | 2 723 | 0 | 668 | 525 | 11 | 2 723 | 0 |
| `--scavo 2` | 3 927 | 2 438 | 285 | 668 | 525 | 11 | 5 161 | 0 |
| `--rialzo 8 --scavo 2` | 3 927 | 2 446 | 278 | 668 | 525 | 10 | 5 170 | 0 |
| `--vero --scavo 2` | 3 784 | 2 533 | 209 | 658 | 364 | 20 | 5 275 | 0 |
| `--vero --arcipelago --scavo 2` | 345 | 211 | 43 | 51 | 34 | 6 | 465 | 0 |

`cliffs` sono le coppie di caselle aperte di un luogo entro il gradino sui livelli prima della rete e oltre dopo, senza la terra di una
rampa su nessuna delle due: ciò che lo scavo da solo avrebbe separato. **Zero in ogni caso**, come `cutLevels` garantisce per costruzione.

## Che cosa dicono

- **Col rilievo collinare lo scavo è invisibile alla regola 10**: nessuna coppia oltre il gradino prima né dopo, la stessa raggiungibilità
  casella per casella, nessuna rampa; il 62 % delle caselle del sentiero scende di due livelli, il 7 % di uno (trattenute da un vicino più alto
  di un livello), il 31 % resta dov'era perché sta sul bordo (i varchi: il luogo accanto incontra il suo livello) o su un lotto (la via alla
  porta, piana per la struttura); 11 caselle su 3 927 sono trattenute del tutto (un pendio di un gradino).
- **Col rialzo e col rilievo vero** le coppie oltre il gradino cambiano di poco (+3 e −10 su migliaia) e mai per lo scavo (`cliffs` 0): la
  rete pareggia le sue rampe sui livelli scavati, quindi le posa altrove (162 → 156, 191 → 178) e i dirupi che una rampa toccava sono altri.
  La raggiungibilità cresce appena (+2, +8 caselle): dove un sentiero incassato incide l'orlo di un dirupo, lo rende camminabile.
- **Le diagonali** oltre il gradino (che la regola non conta: la collisione guarda i lati) passano da 14 a 23 con uno scavo di 1 e a 182 con
  uno di 2: l'angolo fra un fosso e un vicino più alto. Ogni lato resta entro il gradino, quindi un corpo che passa l'angolo lo cammina.
- **Il tempo della rete** di un luogo resta sotto il millisecondo in mediana (0,43-0,54 → 0,49-0,60 ms).

## Come rifarle

```bash
npx vite-node lab/scripts/rete-gradini.ts -- --griglia 6 --scavo 2 --json lab/terreno-ricco/misure/scavo/dopo-scavo2.json
npx vite-node lab/scripts/rete-gradini.ts -- --griglia 6 --rialzo 8 --scavo 2 --json …
npx vite-node lab/scripts/rete-gradini.ts -- --griglia 6 --vero --scavo 2 --json …
npx vite-node lab/scripts/rete-gradini.ts -- --griglia 6 --vero --arcipelago --scavo 2 --json …
```

Il «prima» si rifà sul commit prima di T550 (il campo non c'è: lo script lo scrive e il kernel lo ignora).

## Le foto (nel browser, la build sulla preview, `?skip&offline`)

Il seme col sentiero incassato di due livelli, dato dalla console (`quine.palette.p.cut = 2`, poi `quine.syntheticRise()` che stende di nuovo
la rete dei luoghi caricati e `quine.fillCut(ch)` per ognuno: i piani nuovi hanno già il segno). Nel «Lago del Nastro» (1,0) il sentiero corre
accanto agli stagni: scavato sotto la loro superficie, l'acqua lo riempie e 20 caselle diventano un canale unito agli stagni, col registro di
ciò che erano; nella «Campagna del Primo Passo» (0,0) il sentiero largo quattro caselle scende di due livelli sotto il prato (da 4 a 2), asciutto,
con le sponde ai lati, e la casella sul bordo resta al livello del luogo accanto. Sui tre luoghi caricati, 1 872 coppie di caselle aperte e
nessuna oltre il gradino.

![prima: il sentiero al livello del prato, gli stagni sotto](../foto/scavo-prima.jpg)
![dopo: il sentiero scavato sotto la superficie degli stagni è diventato un canale](../foto/scavo-canale.jpg)
![il canale dall'altra parte, unito al lago](../foto/scavo-canale-lago.jpg)
![la strada incassata asciutta di (0,0), due livelli sotto il prato, con le sponde](../foto/scavo-strada-incassata.jpg)
