# La varianza dopo l'allineamento (T539, A1-14)

Data: 2026-11-28 · kernel 0.11.4 · Studio: [`docs/design/markov-allineamento.md`](../../../docs/design/markov-allineamento.md) § 5 e § 5.1 ·
Nessuna chiamata ai modelli.

> Dal contratto 0.12 (T570) il gioco mescola i semi delle istanze: la misura ai semi del gioco rifatta è in
> [`varianza-0-12.md`](varianza-0-12.md).

La misura di T500 (§ 5 dello studio) rifatta sul motore allineato: ogni programma **come il contratto 0.11 lo fa girare** (portato da
`portProgram` con i file che importa, la semantica dell'originale; il forte dell'autore la sua copia per lo 0.11,
`lab/mjx/models/handmade/forte-handmade-mj.xml`, perché il porto lascia a mano i suoi cicli) accanto a **com'era** (il testo sul disco col
flusso di prima, `ours`; il seme del contratto 0.10 al commit prima di T533, `09f7eb49^`). Sei semi per programma, alla scatola del gioco,
la mediana delle coppie di semi; «forma» e «lettere» come in T500, statico sotto 0,01 di forma. I cinque universi sono quelli sul disco
(`step8.2A-lab3d/universes/`), solo i programmi del Concilio (`--solo-concilio`: non le copie del seme di oggi né di quello dello 0.10).

```bash
# ai semi 1-6, come il gioco dà i semi alle istanze (Forms.seedFor: 1 + hash % semi)
npx vite-node lab/scripts/conformita-mj.ts -- --varianza --semi 6 --prima --seme-prima 09f7eb49^ --universi <universi> --solo-concilio \
  --md varianza-dopo/semi-1-6.md --json varianza-dopo/semi-1-6.json
# a sei semi lontani fra loro (--sparsi), come MarkovJunior di mxgmn tira i suoi
npx vite-node lab/scripts/conformita-mj.ts -- --varianza --semi 6 --sparsi --prima --seme-prima 09f7eb49^ --universi <universi> --solo-concilio \
  --md varianza-dopo/sparsi.md --json varianza-dopo/sparsi.json
# le due misure a confronto, programma per programma
npx vite-node lab/scripts/varianza-semi.ts -- varianza-dopo/semi-1-6.json varianza-dopo/sparsi.json --md varianza-dopo/semi.md
```

Ogni misura dura circa 25 minuti su questa macchina. I rapporti interi: [`semi-1-6.md`](varianza-dopo/semi-1-6.md),
[`sparsi.md`](varianza-dopo/sparsi.md), [`semi.md`](varianza-dopo/semi.md) (coi JSON accanto).

## In breve

1. **L'allineamento non cambia la varianza dei programmi che esistono.** A semi lontani fra loro, prima e dopo hanno la stessa mediana
   (0,034 e 0,035 su 363 e 368 programmi), universo per universo (neapolis 0,032 e 0,032, orichalcum 0,077 e 0,077, sidera 0,187 e
   0,179), e gli statici restano quelli (29 → 29 in neapolis e orichalcum, 19 → 19 in sidera, nessuno diventa statico). È la risposta di
   T500 confermata dopo il porto: la varianza non viene dal motore ma da ciò che il programma scrive.
2. **Il forte dell'autore** varia come prima (0,924 prima, 0,920 la copia per lo 0.11, a semi sparsi; 0,915 e 0,842 ai semi 1-6), e
   **mxgmn** è uguale nel riferimento e nel nostro motore, 36 modelli su 36 (T500 ne faceva girare 29 nei due).
3. **Ma il gioco non tira semi lontani: dà alle istanze di un modello i semi 1…N** (`Forms.seedFor`: `1 + hash % seedsOf`, 4 per le
   strutture), e il controllo di T537 confronta i semi 1-3 o 1-4. **Con semi consecutivi tutti e due i generatori sono correlati**: il
   nostro di prima (`Rng`) e `System.Random` di .NET (il sottrattivo di Knuth: i primi numeri di semi vicini stanno su una retta,
   0,249 0,771 0,294 0,816 0,338 0,861 ai semi 1-6). Le scelte che si fanno coi primi numeri della corsa (un dado `one steps="1"`, il piano
   grossolano di una struttura) escono uguali o a schema:

   | braccio | programmi | forma: mediana ai semi 1-6 | a semi sparsi | ai semi 1-6 varia meno (−0,05) | di più (+0,05) | statici solo ai semi 1-6 |
   |---|---|---|---|---|---|---|
   | prima (`ours`, il testo sul disco) | 363 | 0,036 | 0,034 | 57 | 24 | 3 |
   | dopo (portato, la semantica dell'originale) | 368 | 0,035 | 0,035 | 25 | 39 | 1 |
   | mxgmn (riferimento e nostro motore) | 72 | 0,584 | 0,579 | 0 | 4 | 0 |

   Prima soffrivano soprattutto le strutture del Concilio, a piano grossolano: l'hangar delle navette leggere di sidera 0,030 ai semi 1-6
   contro 0,516 a semi sparsi, la torre della banca di neapolis 0,046 contro 0,477, il condominio 0,045 contro 0,355. Dopo, quelle
   variano (0,510, 0,477, 0,355 ai semi 1-6) e soffrono i dadi dei modelli piccoli: l'altare runico del seme 0,034 contro 0,386 (ai semi 1-6
   esce sempre il blocco col libro: il corpo e la cima sono due `one steps="1"` sui primi numeri), il telegrafo di orichalcum 0,128 contro
   0,450, il viandante 0,087 contro 0,239, la persona a vapore 0,021 contro 0,159. Il porto **ha spostato chi perde varianza nel gioco, e
   ne perdono meno** (25 programmi invece di 57), ma non l'ha tolta.
4. **Per questo la tabella di T500 e quella di oggi ai semi 1-6 sembrano dire che l'allineamento cambia la varianza** (orichalcum 0,043 → 0,077,
   sidera 0,128 → 0,176, il seme 0,182 → 0,089 sui 98 programmi nei due): è l'effetto dei semi consecutivi, diverso nei due generatori.
   A semi sparsi la differenza sparisce. (Il seme «prima» qui è quello dello 0.10 al commit prima di T533, non quello che T500 ha misurato:
   98 programmi, non 94.)
5. **I costrutti** (sui programmi di oggi: i nostri portati, mxgmn nel riferimento) dicono ciò che diceva T500: con `one` 0,320 di forma e
   senza 0,000; con le forme 0,005 e senza 0,401; con `wfc` 0,658, con `field` 0,445, con `path` 0,299; dei nostri 368 programmi, 92 non
   hanno niente che tiri a caso e sono tutti statici.

## Che cosa ne viene

- **Il motore allineato è a posto**: a parità di semi lontani dà ai programmi di prima la varianza di prima, e a mxgmn quella dell'originale.
- **I semi delle istanze sono un problema del kernel, non del motore** (la domanda 2 di [`docs/pipeline/domande/T539.md`](../../../docs/pipeline/domande/T539.md)):
  MarkovJunior di mxgmn non lo vede perché i suoi semi sono numeri a caso (`meta.Next()`); il gioco, coi semi 1…N, lo vede a ogni modello
  che decide coi primi numeri della corsa. Mescolare il seme dell'istanza prima del generatore (nelle forme del gioco, non nel motore, che
  resta voxel per voxel l'originale al seme dato) toglierebbe la correlazione a tutti e due i generatori; cambia l'aspetto di ogni modello
  già nel mondo (un contratto).
- **Il controllo di T537 dice il vero sul gioco** (misura i semi che il gioco usa), ma oggi segnala anche programmi che a semi lontani
  variano (l'altare runico ai semi 1 e 2 è lo stesso); con i semi mescolati il suo avviso direbbe ciò che il programma sa fare.
- **La prova pagata degli Scultori** (la seconda metà di A1-14) aspetta il tetto dell'autore (la domanda 1); misurerà la varianza dei
  programmi nuovi ai semi del gioco e a semi sparsi, perché le due cose ora si sa che differiscono.

## Che cosa non è misurato

- La varianza dei programmi che riempiono tutta la griglia (si legge nelle lettere, come in T500).
- I programmi del Concilio che non finiscono in 8 s o in 2 milioni di passi (`MJX_LIMITS`, come in T500): nessuno, prima e dopo, nei
  cinque universi; il forte con 30 s (la sua copia per lo 0.11 ne vuole 7-9).
- I semi sparsi sono sei numeri fissi (`i × 2654435761 >>> 1`); un altro gruppo di semi lontani dà mediane vicine ma non uguali.
- Come i giocatori vedano la differenza: nessuna verifica nel browser (il task non la chiede).
