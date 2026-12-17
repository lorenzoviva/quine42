# ADR-0388 — I varchi dei complessi larghi quanto una persona, le bocche del sottosuolo non sono suolo

Data: 2026-12-17 · Stato: accettato (task T710 del backlog) · Completa: ADR-0295 (il set strutturale), ADR-0314 (il sottosuolo del complesso),
ADR-0363 (il collaudo coi vani aperti)

## Contesto

Il collaudo di T697 (ADR-0363) cammina da fuori col corpo di una persona del mondo (`PERSON_R`, 0,35: 0,7 caselle, 11,2 voxel) e dice i vani
aperti del pian terreno che non raggiunge (`ComplexProof.openOut`). Nei 13 complessi delle copie della run 4 ne restavano 16, in ogni seme (12 col kernel 0.14.8);
T697 li attribuiva a «una scala esterna bassa sopra una strada di bordo» in `orichalcum` e agli «archi dei portici» in `neapolis`. Rifatti
uno per uno (`lab/scripts/vani-chiusi.ts`, le colonne di voxel e la mappa dei piedi), le cause sono due, e nessuna è quella:

- **I varchi dei tasselli erano più stretti di una persona.** La porta (`door`), il fondo del corridoio (`corridorEnd`), la porta del
  pianerottolo della tromba delle scale (`core`) e il cancello del giardino col recinto erano larghi 12 voxel (0,75 caselle): il corpo di
  11,2 voxel ci stava in un margine di 0,8 voxel, e il cammino del kernel, una colonna di voxel alla volta, non ci passava. Un cortile o un
  portico che la massa chiude fra le case e che si raggiunge solo da una porta o da un corridoio era chiuso (in `neapolis` il cortile coi
  due portici del lotto del centro, i due cortili del blocco); e nessuna persona entrava nelle stanze dalle porte. Il portone (14 voxel) sì.
- **Le bocche del sottosuolo contate come suolo.** Dove una scala delle fogne o della metropolitana sale in una strada o in un cortile, i
  giunti (`joinUnder`) aprono il lastrico sopra le rampe e mettono la ringhiera tutt'attorno: quel vano non ha più suolo, è la scala. Tutti
  i vani di `orichalcum` e tre di `neapolis` erano questo (la scala di servizio sulla strada di bordo accanto a una cucitura). La scala la
  collauda già il cammino del sottosuolo (`under.missing`); una persona non scende le sue rampe di 13 voxel, come non sale quelle della
  tromba delle scale, che hanno la stessa geometria (vedi le conseguenze).

## Decisione

1. **Ogni varco dei tasselli del seme è largo 14 voxel** (`tools/bricks/builders.ts`, come il portone): la porta, il fondo del corridoio, la
   porta del pianerottolo della tromba (il telaio un voxel più in là per lato) e il cancello del recinto. Le facce si leggono dai voxel
   (`sideFace`) e due passaggi si accordano se si sovrappongono di `DOOR_W` (11): la struttura delle onde resta; cambiano 15 tasselli in `neapolis` e in `aurora`, 16 nello steampunk
   (46 programmi in `universe/modules/bricks.*/bricks/`), i manifest no. Un test vuole ogni passaggio dei tre set largo almeno quanto una
   persona e un voxel per lato (`tests/varchi-complessi.test.ts`).
2. **Il vano sopra le rampe di una bocca non è un vano aperto** per il collaudo della persona (`proveComplex` riceve `mouths`, i vani delle
   rampe delle scale che salgono, `mouthFlights`): è della scala, e la scala la prova il cammino del sottosuolo. Il pianerottolo della bocca
   resta un vano aperto come prima.
3. **Gli universi prendono i tasselli dal seme col kernel.** I programmi dei tasselli che un universo non ha mai cambiato seguono il seme
   all'apertura (`upgradeFromSeed`, l'impronta in `seed.json`): in `neapolis` e in `orichalcum`, sia le copie della run 4 sia quelli
   dell'autore, i 46 programmi arrivano così, senza un commit a mano (che, senza riscrivere `seed.json`, li farebbe sembrare cambiati
   dall'universo e fermerebbe gli aggiornamenti dopo). Il commit lo fa il mondo alla prima apertura («aggiornamento dal kernel: seme»).
4. `COMPLEX_VERSION` 12 (il collaudo può tenere un altro seme), kernel 0.14.10 (0.14.9 l'ha preso ADR-0387, T755): il contratto non cambia.

## Conseguenze

- Nei 13 complessi delle copie, a tre semi ciascuno, nessun vano aperto chiuso (prima, al seme del mondo, 8 in `neapolis` e 4 in `orichalcum`, 12 a tre semi; misure in `lab/reti/misure/t710/`); il blocco di `neapolis` 105 vani aperti su 105 a piedi, e 2 sopra le rampe di una bocca;
  le persone del mondo entrano dalle porte nelle stanze del pian terreno.
- Le porte, i fondi dei corridoi e la porta della tromba sono un voxel più larghi per lato: lo si vede appena.
- Resta: una persona del mondo non sale né scende le rampe delle trombe delle scale e delle scale del sottosuolo (13 voxel, il corpo 11,2);
  con 0,3 sì. Il collaudo non lo chiede (le stanze dei piani le prova il viandante); se gli abitanti devono salire, è un lavoro sulla
  geometria della tromba (T543) o sul corpo degli abitanti.
- Le bocche occupano tutta la larghezza di una strada larga un vano: chi cammina lungo la strada di bordo gira attorno, fuori dal lotto.
- `aurora` prende i tasselli nuovi dal seme come gli altri due alla prima apertura.
