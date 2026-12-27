# ADR-0452 — Il castello è la grande opera di una terra: massa, mura e mastio del set medievale

Data: 2026-12-27 · Stato: accettato (task T837) · Riferimenti: ADR-0183 (il forte dell'autore è il metro, non una miniatura), ADR-0297 e ADR-0299 (le masse e le
tipologie come dato), ADR-0302 (i quartieri delle regioni), ADR-0314 e ADR-0317 (il sottosuolo dei complessi), ADR-0345 (le distribuzioni), ADR-0386 e ADR-0391 (la
planimetria a programmi), ADR-0396 (i blocchi del distretto), ADR-0402 (gli impianti), ADR-0415 (prima nel seme, poi nel kernel); note dell'autore sulla run 5

## Contesto

L'autore, dopo la run 5: «i castelli sono brutti, sono tornati quelli ad edificio moderno […] il mio esempio (forte-handmade-mj) è un megacastello, si può riadattare
al nuovo metodo architetturale?».

Un castello non lo faceva nessuno. I complessi rifiutavano il luogo **dal nome** (`settles`: castello, forte, rocca), quindi al suo posto stava il timbro a caselle
dell'ambiente, coi muri di un blocco e il tetto piatto; e la regione di `aurora` nata per una grande difesa (Roccaserena, `structures.defense` 40) prendeva l'unica struttura
di quel ruolo che la libreria avesse: una caserma a due piani, in ogni suo luogo.

Il forte dell'autore è una composizione, non un modello da rimpicciolire: una corte a rettangoli, la cinta attorno, le torri sugli spigoli, la porta fra due torri, il mastio
lontano dalla porta. È ciò che una massa sa dire.

## Decisione

1. **Il castello è un complesso di `aurora`.** Due masse del seme (`tools/bricks/castle.ts`): su un blocco di 2 × 2 luoghi il forte (la corte cresce da quattro rettangoli, la
   cinta di un vano, torri di un vano sugli spigoli e a metà dei tratti lunghi, la porta fra due torri, il mastio di 3 × 3 vani e quattro piani il più lontano possibile, la
   scala di pietra al camminatoio, la sala, la casa delle guardie e la cappella contro le mura), sul lotto di un luogo una rocca. Ciò che al forte sono quattro voxel del suo
   disegno a un quarto, qui è un vano: le torri sono larghe due caselle e le mura alte due e mezza come le sue, la pianta metà. Sei tipologie, coi loro piani.
2. **Al motore ciò che mancava, senza un nome di dominio** (K5). *Alla massa*: la **scala a chiocciola** in un vano (`i` `I` `W`) e il **passaggio di una porta** attraverso un
   edificio (`p` `o`); `typologies`, i nomi che i suoi simboli dicono, così è la stessa in un universo la cui lista è un'altra; `wings`, le colonne che sono un'ala di un altro
   edificio (le torri della cinta); `props`, quanto sta all'aperto. *Alla tipologia*: `walk` (cinge: il suo tetto è una via sola, da scala a scala), `entry: 'court'` (si entra solo
   da dentro la porta), `parapet: 'merlons'`, `relief`, la finestra `slit`, `cellar` (il tag dei tasselli che vuole sotto), il livello `first` del suo `plan`. Una massa `landmark` tiene le sue
   premesse al posto di quelle del modulo, dove le dice.
3. **I merli, le feritoie e lo sbalzo delle torri sono un passo sopra i voxel** (`battlements.ts`, dopo i tetti), come le facciate: solo aspetto, mai dove passa un corpo. Il parapetto che si
   cammina è dei tasselli.
4. **Le stanze**: quattro funzioni nuove, `great-hall`, `worship`, `armoury`, `dormitory`, coi loro mobili in `world.settings` (il trono e l'altare, uno per stanza: `once`) e tre modelli nel seme; le **segrete** sono
   tasselli del sottosuolo col tag `cell`, che nessuna cantina prende se la tipologia non li chiede. Le guardie abitano le camerate: contano fra le case del complesso.
5. **Chi lo prende: un campo, mai il nome.** Un quartiere può avere un **ruolo** (`QuarterSpec.role`, l'asse delle distribuzioni): non è un quartiere di case ma la **grande opera** di una terra.
   La prende una terra il cui ambiente dichiara quel ruolo (`EnvironmentDef.role`, che la Genesi può scrivere solo se il set ne ha una), la cui distribuzione ne è guidata (il ruolo
   più pesato, mai alla pari), o che nomina il quartiere. Una per regione, o per contrada fuori dalle regioni, la più vicina al mezzo che il suolo regge: prima un blocco, poi un lotto; funzione
   del seme e della mappa, la stessa da qualunque luogo si arrivi, e nessun altro ne prende il suolo: né una cella del distretto, né il blocco di un vicino, né una promessa detta lì. Gli altri
   luoghi sono la sua terra (`ChunkPlan.land`: il disegno a caselle dell'ambiente, che sarebbe un altro castello, non corre), con le case ai suoi piedi in uno su due; un abitato che la vuole
   accanto resta com'è. Un borgo con la torre di guardia resta un borgo, una caserma una caserma.
6. **Un mondo già nato** col set riscritto dal suo Concilio non segue più il seme: `mergeWorks` porta le opere che gli mancano coi loro pezzi (masse, tipologie, piani, unità, tasselli, le
   lettere del sottosuolo) e non tocca una voce delle sue. Il suo ambiente non dichiara niente, ma la distribuzione della regione sì: Roccaserena ha il castello senza riscrivere nulla.

I complessi di prima restano gli stessi, voxel per voxel: i tasselli nuovi entrano fra i motivi dell'onda solo dove la massa ha le loro lettere. `COMPLEX_VERSION` non si alza.

## Alternative scartate

- **Il forte rimpicciolito come struttura, o scolpito dal Concilio**: ADR-0183 (una miniatura non si abita); gli Scultori stanno fra 4,5 e 6,2 sulla scala del forte.
- **Un impianto** (ADR-0402): sta una volta per mondo dove il caso lo mette, su più lotti con le strade in mezzo; un castello è un lotto solo, e la terra che lo vuole è già scritta.
- **Riconoscere il castello dalle parole**: è l'errore di prima, a rovescio; «Castello dei Sospiri» può essere una locanda.
- **I merli come tasselli**: otto facce in più per ogni parapetto, e l'onda dei complessi di prima sarebbe cambiata.
- **Le torri come edifici a sé**: fra due edifici c'è sempre un muro, e il camminatoio si fermerebbe a ogni torre.

## Conseguenze

- Sulla scala del forte (`fortTraits`, riferimento `v2`) il castello di un blocco vale **8,2 su 10**, la rocca di un lotto 6,6: ciò che manca è della grandezza (mura con 17 svolte contro 49, un
  piano raggiunto in meno). Cento semi su cento per massa, a piedi dalla porta a ogni piano, al camminatoio, alle segrete (`lab/banco/castello/`).
- Un blocco si tesse in 3-10 s e coi mobili ne prende 70, fra le case di `aurora` (30) e l'isolato di `neapolis` (120): le stanze delle mura si arredano una per una, sul loro ritaglio, o la
  guardia camminerebbe tutta la cinta a ogni pezzo.
- Un'altra ambientazione ha la sua grande opera scrivendo un quartiere col ruolo: un santuario (`sacred`), un porto (`harbour`). Nessun compito del Concilio scrive ancora masse con le mura: le
  legge (il Contratto), e l'Architetto non le vede offrire per un quartiere di case.
- La libreria di un mondo nuovo coi castelli chiede alla Fucina, se non li ha, un trono, un altare, una panca e un portalance (`used`): nel seme ci sono.
- Sicurezza: nessuna superficie nuova. I campi nuovi sono numeri e valori chiusi entro tetti, passano dal validatore e dal collaudo del kernel, e ai client arrivano coi file che già ricevono.
