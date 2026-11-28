# ADR-0286 — I semi delle istanze mescolati prima della corsa (contratto 0.12)

- **Stato**: accettato
- **Data**: 2026-11-28
- **Task**: T570 (D/T539 domanda 2, risposta A dell'autore)
- **Estende**: ADR-0041 (un'istanza è un seme), ADR-0160 (le strutture a più semi), ADR-0278 (la semantica dell'originale, contratto 0.11),
  ADR-0282 (la varianza fra i semi)
- **Misura**: [`lab/banco/conformita/varianza-0-12.md`](../../lab/banco/conformita/varianza-0-12.md); prima: `lab/banco/conformita/varianza-dopo.md`
  (T539), § 5.1 di [`docs/design/markov-allineamento.md`](../design/markov-allineamento.md)

## Contesto

Il gioco dà alle istanze di un modello pochi semi, `1 + hash % semi` (`Forms.seedFor`): 1…N, consecutivi. Dal contratto 0.11 ogni programma
tira da `System.Random` di .NET come l'originale, e T539 ha misurato che con semi consecutivi quel generatore (il sottrattivo di Knuth) è
correlato: i primi numeri di semi vicini stanno su una retta, e le scelte fatte coi primi numeri della corsa (un dado `one steps="1"`, il
piano grossolano di una struttura) escono uguali o a schema. Dopo il porto, 25 programmi su 368 variavano meno ai semi 1-6 che a semi lontani
(l'altare runico del seme 0,034 contro 0,386: a ogni seme 1-6 il blocco col libro). La correlazione è dei semi che il gioco dà, non del motore,
che resta voxel per voxel l'originale al seme dato. All'autore la domanda 2 di D/T539; risposta **A**: mescolare i semi delle istanze.

## Decisione

1. **Il seme mescolato** (`instanceSeed` in `src/kernel/rng.ts`): una funzione pura del seme dell'istanza, un hash (`hash32`) portato a un
   intero positivo di 31 bit, mai 0, un numero diverso per ogni seme; NaN e ciò che non è un numero danno un seme anch'esso (regola 7).
2. **Il gioco tiene il seme dell'istanza**: piani, stato, componenti (`FormComp.seed`), chiavi delle forme, profili e carte dicono ancora
   1…N. **Solo la corsa prende quello mescolato**, dovunque il gioco fa la forma di un'istanza: `Forms.request` (e con lei i worker del
   browser, il thread di Node, le foto dell'Artista, le carte del sito, i mobili degli interni, che girano al primo seme mescolato, e le parti
   del mondo, che `sameGridErrors` prova con le richieste), i controlli dello Scultore (`checkOnce`, `planBlock`, le lettere delle azioni, la
   traccia, quindi anche la varianza di T537, la copertura e i bracci), il validatore (il primo seme), le carte fatte a mano (ogni seme della
   classe), il tornio della corona e l'anteprima del viandante nel profilo del sito.
3. **Le azioni restano al seme dell'istanza** (`act(…, f.seed)` nel mondo, `walkIn(…, seed)` nei controlli): girano sulla forma fatta, e i due
   lati erano e restano uguali.
4. **Ciò che non cambia**: il motore (`runMjx`, `runOn`, `Stepper` al seme dato), i banchi di conformità con l'originale, i test col seme
   dato, il rilievo collinare e gli strati degli ambienti (semi del luogo, già hash delle coordinate), gli automi, i laboratori dei giocatori
   (`lab/3d/`, `lab/editor/`: il programma al seme che vi si sceglie, come l'originale).
5. **Contratto 0.12** (kernel 0.12.0): cambia l'aspetto di ogni modello del mondo (lo stesso concetto, un'altra istanza). La migrazione
   0.11 → 0.12 non cambia nessun file dell'universo né i piani (`migrate0_12` è l'identità; i programmi di una carta fatta a mano passano
   così come sono, `PROGRAM_STEPS['0.11']`); le chiavi delle forme cambiano da sole, perché la richiesta porta il seme mescolato, e la cache
   delle mesh del browser non serve più le forme di prima.
6. **La misura** (`conformita-mj.ts --varianza` prende ora i semi del gioco mescolati; `--consecutivi` i semi 1-K com'erano, `--da N` un altro
   gruppo di semi del gioco): rifatta in `lab/banco/conformita/varianza-0-12.md`.

## Conseguenze

- L'altare runico varia ai semi del gioco come a semi lontani (0,459 contro 0,386 di forma, 0,034 ai semi 1-6 crudi;
  `tests/instance-seeds.test.ts`); dei 25 programmi che T539 trovava più fermi ai semi 1-6, quelli che restano sotto i semi lontani lo sono
  quanto lo è un altro gruppo di semi indipendenti: rumore di sei semi, non correlazione (la misura).
- Ogni universo cambia aspetto aprendosi col kernel 0.12; ciò che è salvato di un mobile tolto da un interno (`FormComp.out`) nomina la chiave
  di un mobile che con l'edificio nuovo può non esserci più, e allora non toglie niente (come a ogni contratto che ha cambiato le forme).
- Con le istanze nuove il banco e la credenza della bottega del villaggio del seme chiudono la striscia stretta di pavimento della casa
  generica fra la porta e il punto di lavoro del cuoco, scelto fra i punti del pavimento senza guardare i mobili (`placeFor`): una fragilità
  di prima (dove stanno i mobili dipende dalla loro istanza; la guardia di T513 tiene le stanze e le porte, non il posto di un mestiere) che
  i semi nuovi mostrano. `tests/mestieri.test.ts` prova il mestiere togliendo i due mobili; la correzione è da fare.
- Una carta fatta a mano disegnata nel laboratorio al seme 1 nel mondo è l'istanza del seme 1 mescolato: un'altra forma dello stesso
  programma. Il laboratorio non lo mostra ancora.
