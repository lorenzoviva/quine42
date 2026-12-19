# ADR-0395 — L'Architetto scrive la planimetria di una tipologia; l'attico come premessa delle masse; i balconi praticabili

Data: 2026-12-19 · Stato: accettato (task T728 del backlog, tappa C6 della catena delle scale) · Completa: ADR-0386 (la planimetria nel kernel,
a programmi), ADR-0391 (il set veste la planimetria), ADR-0392 (le aperture dal pool), ADR-0302 (le tipologie che crescono col mondo), ADR-0365
(i piani di un universo)

## Contesto

Con ADR-0386 la planimetria di un complesso è un programma della libreria (i programmi dei piani, i tipi di unità coi loro minimi), ma li
scriveva solo il seme: lo studio della catena ([`catena-delle-scale.md`](../design/catena-delle-scale.md) §§ 4.4, 8.2, riga C6) chiedeva che li
scrivesse il Concilio, con la guida che insegna la «voce che corre» (un programma non sa contare), e lasciava da provare con un modello vero
che l'Architetto ne scriva di buoni. L'autore aveva scelto nelle risposte a T680 anche l'**attico** (D7 B: l'ultimo piano più piccolo di quello
sotto, col terrazzo della casa e la sua portafinestra) e i **balconi praticabili** (D7 C: oggi un balcone è un disegno della facciata).

## Decisione

1. **La planimetria di una tipologia la scrive l'Architetto** (`src/kernel/agents/plans.ts`, compito `typology.plan`, lo Scultore delle
   strutture con la specialità `architect`). Quando una regione chiede una tipologia (`writeTypology`), dopo le forme e la tavolozza
   l'Architetto dice i programmi dei suoi piani per nome fra quelli del modulo (`ground`, `upper`, `top`) e, dove il genere di edificio vuole
   ciò che il modulo non ha, **un tipo di unità suo** (il programma delle stanze sul foglio dell'unità, le lettere → funzioni, i minimi `needs`
   e `bays`, `whole`) e **un programma di piano che lo tiene** (suo, o `like` un piano del modulo di cui prende il programma, dando il tipo
   nuovo alle lettere che erano le case); i livelli che lo prendono dicono `new`. Lo schema (`planSchema`) nomina i piani e i tipi del modulo.
2. **Il kernel legge, prova, rimanda** (regola 2): `readPlan` (nomi semplici e file nuovi che non prendono quelli del modulo, un tipo nuovo che
   nessun piano tiene, un `new` senza il piano, un piano che il modulo non ha: il motivo), `provePlanned` (il tipo nuovo con `provePlan` nei pool
   della sua specie e sulle forme di prova del kernel; il piano nuovo col tipo, sui livelli che lo prendono; la tipologia fra le voci del
   modulo con `planErrors`); ciò che non regge torna una volta col motivo e le misure. Il piano nuovo va in testa ai livelli che lo prendono,
   seguito dai programmi della tipologia del modulo più simile (`withFallbacks`): un ballatoio scritto per i piani grandi lascia i piccoli a
   quelli che reggono già. Se nemmeno la seconda risposta regge, la tipologia prende la planimetria della più simile (`likeTypology`): arriva
   comunque, e mai rotta.
3. **La guida** (`prompts/agents/sculptor/plan.md` nel seme, quella del kernel se l'universo non l'ha): i due fogli e le lettere del kernel,
   «il kernel conta, il programma dispone», le stanze grandi un vano, **dove sta un'unità lo dice ciò che è** (una casa, le camere, un
   ripostiglio entrano dalla scala a ogni piano; una bottega e una sala solo dalla strada, quindi a terra: un mestiere sopra terra è una casa
   con la stanza del mestiere), e **la voce che corre** con l'esempio dell'appartamento del seme.
4. **I modelli locali** scrivono il campione (`samplePlan`): un tipo come quello che la tipologia più simile tiene ai piani sopra, col suo
   programma, e il piano che lo tiene (`like`); regge `provePlan` nei tre moduli del seme.
5. **Nel modulo**: `growForQuarter` scrive accanto alla tipologia i tipi di unità e i programmi di piano nuovi (`units`, `plans`) e i loro
   programmi in `plans/`, nello stesso commit del quartiere, dopo `complexErrors` e `planErrors` sul manifest cresciuto. Il compito è nel
   censimento (`CENSUS`, «Strutture nuove all'ora») e nella carta `region.quarter`.
6. **L'attico è una premessa delle masse** (`MassingPremises.attic`, la quota 0-1 degli edifici col loro attico; `atticFor`: della massa,
   altrimenti del modulo; una massa a sé solo la sua, la stazione nessuna). Il kernel la applica in `runMassing` **dopo i piani dell'universo**
   (`setBackAttics`): ogni edificio come si vede, di due piani o più e coi piani uno sull'altro, tira dal seme e dalla prima colonna se ha
   l'attico; allora le stanze dell'ultimo piano che danno sulla strada (o, se nessuna, su un cortile o un giardino) diventano un terrazzo `R`,
   l'aria sopra, una alla volta dalle punte del fronte, finché ciò che resta del piano regge: parti di almeno tre vani di stanza (`ATTIC`),
   ognuna accanto a un pianerottolo dal lato lontano dalle rampe (la sua porta dalla scala è lì e `mendWays` non abbassa niente). Mai la stanza
   davanti a un pianerottolo, accanto a una scala esterna, a un ponte o al torrino. **I piani di un edificio non cambiano**: le quote di T689
   restano come sono state tirate. Il seme: `neapolis` 0,35 (la torre no, è a sé), lo steampunk 0,25, `aurora` nessuno.
7. **Il terrazzo ha la sua portafinestra**: la planimetria lo dà alla casa accanto allo stesso livello per la **prima stanza che non è un
   bagno, un ripostiglio né i camerini** (prima la prima stanza e basta: un attico col bagno sul fronte restava col terrazzo coperto); la porta
   è `terrace`, l'anta dal pool (la portafinestra, ADR-0392).
8. **I balconi praticabili** (`src/kernel/balconies.ts`): un solaio profondo una casella fuori dal muro (16 voxel a 16 la casella), largo il
   vano meno tre voxel per lato, la ringhiera sui tre lati liberi (un corrimano a terra e uno in cima, alti 10 voxel, oltre il gradino, coi
   montanti), una porta `terrace` nel muro della stanza. Stanno nei voxel del vano accanto (l'aria sopra la strada, il cortile, il giardino):
   l'onda non li vede (una porta sull'aria non è una faccia che possa accordare) e il kernel li posa dopo l'onda, in tre passi:
   - **dove** (`balconyPlaces`, dalla planimetria): sui piani che dicono i balconi della tipologia (`first`, `all`, `top`; mai a terra), al più
     uno per casa e per piano, da una stanza da cui si esce (il soggiorno prima, una camera, una camera in affitto, la cucina; mai un bagno, un
     ripostiglio, i camerini), su un lato che la planimetria lascia muro e che dà sull'aria fino alla terra libera di nessun edificio; fra
     questi quello che il seme mette primo per colonna e lato (non per piano: i balconi di una casa stanno uno sopra l'altro dove possono);
   - **la guardia** (`balconyClear`), dopo i props della terra e prima delle facciate: niente di una sede o di un giardino (un lampione, un
     albero, un carro, un modello della libreria) sale fino a 8 voxel sotto il solaio né sta nel suo spazio; dove c'è, la finestra resta;
   - **il balcone** (`layBalconies`), dopo le facciate (che lasciano quel muro senza finestre, `dressFacades(…, walkable)`): la porta del set
     nel muro (quella che la stanza ha, telaio compreso, `doorVoxels`), il solaio spesso quanto il pavimento della stanza e a filo con esso
     (`floorHeight`), la ringhiera, e nel suo spazio niente di ciò che la facciata aveva disegnato.
9. **Il collaudo ci cammina** (`ComplexProof.balconiesOut`): il corpo del viandante, da fuori, deve stare sul solaio dentro la ringhiera
   all'altezza del suo piano; un balcone dove non arriva pesa nel punteggio del seme. Le porte dei balconi sono nella planimetria della forma
   come le altre (`PlanInfo.doors`, `terrace`; `PlanInfo.balconies`), così le ante dal pool, le porte vere e la guardia dell'arredo le vedono.
10. **Le versioni**: `COMPLEX_VERSION` 17 (gli attici, i balconi, la porta del terrazzo cambiano i voxel), `balconies.ts` nella versione di ciò
    che fa una forma (`server/formsEngine.ts`); `KERNEL_VERSION` sale di `Z` (0.14.17): `premises.attic` è un campo nuovo facoltativo, ogni
    lettura di prima resta buona.

## Conseguenze

- **La prova pagata** (`npx vite-node lab/scripts/catena-architetto-prova.ts`, Opus 5.5 per la via diretta ad Anthropic, le forme e la
  tavolozza dai modelli locali): **0,55 $** in 10 chiamate, tre tipologie dei tre moduli del seme. Al primo tentativo nessuna reggeva (un tipo
  che vuole un ripostiglio dove non c'è posto, stanze raggiunte solo da un bagno, caselle lasciate `U`, una sala o una bottega a un piano alto
  senza ingresso, un piano scritto che nessun livello prendeva): il motivo è tornato all'Architetto e al secondo hanno retto la casa del
  tessitore di `aurora` (un'abitazione con la bottega del telaio accanto alla porta), il laboratorio dell'orologiaio dello steampunk (una
  bottega a terra col banco e il deposito) e, dopo che la guida e il prompt hanno detto dove sta una bottega, lo studio medico di `neapolis`
  (una casa con lo studio, al primo piano). Le risposte che reggono sono nei test (`tests/fixtures/architetto-planimetria.json`), le
  misure e le risposte in [`lab/catena/architetto/`](../../lab/catena/architetto/README.md).
- **Gli attici del seme** (24 semi): 42 nei blocchi di `neapolis`, 10 nelle villette, 6 nei lotti, 3 nei lotti dello steampunk; ogni
  terrazzo d'attico con la sua porta; nessuna planimetria peggiore (criteri 9 e 10 verdi). Le case strette dello steampunk nei blocchi non
  hanno un ultimo piano abbastanza largo da arretrare.
- **I balconi** stanno sulle tipologie che li dicono (in `neapolis` la palazzina rosa, di tufo, la stecca…; lo steampunk l'albergo):
  camminati tutti nei lotti di prova (`tests/architetto-planimetria.test.ts`). I balconi disegnati della facciata restano sulle altre finestre.
  Sui lotti di 12 semi coi pezzi del pool: 29 balconi in `neapolis` e 37 nello steampunk, tutti camminati; la portafinestra del pool c'è in
  20 e in 14: dove l'anta piegata non sta accanto agli stipiti (`fit`, come per tante porte di casa e i portoni in C3) la porta resta il vano
  nudo del set.
- **Nel browser** (la preview, un lotto di `neapolis` posato dalla console, gli aiuti di `lab/catena/browser/attico.js`): il viandante esce
  dalla stanza dell'attico sul terrazzo e dalla stessa stanza sul balcone, col passo del kernel (`stepWanderer`) sul cammino che la sua
  collisione trova; le foto in `lab/catena/browser/foto-t728/`.
- **Un universo** con un manifest del set che il seme non ha riscritto prende l'attico dal seme; uno che l'ha riscritto (un quartiere del
  Concilio) no, finché il suo master o la sua Genesi non lo dicono: l'attico è una premessa dell'autore.
- **Sicurezza**: nessuna superficie nuova. I programmi dell'Architetto girano sul motore dentro i tetti del foglio (`SHEET_LIMITS`) e passano
  dal validatore; il compito nuovo è dentro «Strutture nuove all'ora»; i balconi sono voxel di una forma.

## Che cosa non fa

- **Uffici e botteghe ai piani alti**: una bottega e una sala entrano solo dalla strada (ADR-0386, `settle`); un mestiere sopra terra è una
  casa con la stanza del mestiere. Un ingresso dalla scala per un'unità che non si abita resta da decidere.
- **L'attico nelle masse dell'Architetto**: la quota è dell'autore e il kernel la applica a ogni massa del modulo, anche a quelle scritte dal
  Concilio; l'Architetto la legge nelle premesse, non la scrive.
- **Un balcone su un cortile chiuso fra edifici più alti, su un portico, su un tetto più basso**: solo sopra la terra libera.

## Alternative scartate

- **Il balcone come tassello del set** (un vano di più): l'onda dovrebbe accordare una porta sull'aria, e ogni set del Concilio dovrebbe
  scriverlo.
- **L'attico scritto nei programmi delle masse**: MarkovJunior non sa quante stanze restano all'ultimo piano né dove si apre il pianerottolo;
  e le quote dei piani di T689, che abbassano gli edifici dopo il programma, appiattivano ogni gradino.
- **Rifiutare la tipologia se la sua planimetria non regge**: la tipologia è già passata da forme e tavolozza; la planimetria della più
  simile regge sempre.
