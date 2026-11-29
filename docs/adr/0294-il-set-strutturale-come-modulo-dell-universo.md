# ADR-0294 — Il set strutturale come modulo dell'universo, letto e collaudato dal kernel

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T591 (M1 della catena delle strutture modulari; D/T568 chiusa dall'autore il 29/11, A a tutte; le note del 29/11 in
  `docs/userchats/to-do-2026-11-29.md`)
- **Estende**: ADR-0041 (un programma per tipo), ADR-0174 e ADR-0176 (`wfc` nel motore e nel mondo), ADR-0206 e ADR-0208 (il lotto di più
  luoghi), ADR-0250 (la regola 10), ADR-0260 (le stanze chiuse), ADR-0214 (lo Scenografo)

## Contesto

Cinque prove nel laboratorio (`docs/design/strutture-modulari.md` § 10-14) hanno trovato la via dei complessi: una `wfc` che decide **solo la
struttura** su un set di tasselli, una **tipologia per edificio** scelta dalla massa prima dell'onda, la vestizione delle facciate e i tetti come
passi sopra la massa. L'autore ha detto A a tutte le domande di T568 (D1 la via, D2 il kernel tiene il set e le maschere, D8 il collaudo col
cammino, D9 il pacchetto come modulo dell'universo «indipendente, trasportabile e iniettabile») e ha aggiunto il 29/11: ogni tassello ha i suoi
**tag** (che cosa è e i props che porta, perché chi viene dopo li sostituisca coi modelli della libreria), ogni stanza la sua **funzione**
(abitazione: ingresso, soggiorno, camera, cucina, bagno, ripostiglio; edifici pubblici: taverna, saloon, bar, sala del ristorante, cucina, stanza
d'albergo, ripostiglio), passata allo Scultore e allo Scenografo, e nel set la **tromba delle scale** di T543 e i **soppalchi** (di metallo nello
steampunk), con la regola 10. Fin qui niente era nel kernel.

## Decisione

1. **Il formato** (D9, regola 5): un set strutturale è un **modulo `data`** con `bricks` nel manifest (`BrickSetSpec`, `src/kernel/bricks.ts`):
   l'ambientazione, le lettere della struttura (col nome, il colore e la parte della tavolozza di un edificio che le ridipinge: `own`, M3), e i
   tasselli: nome, famiglia, grandezza in vani (al più 3 per asse), peso, dentro/fuori, coperto, i ruoli della massa per vano, le cuciture che si
   camminano (`walk`), i vani dove nessuno sta (`void`), i **tag** (`BRICK_TAGS`) e i **props** (`BRICK_PROPS`, per tipo e per lettere), una nota
   nella lingua del mondo e il **programma MarkovJunior** nella cartella del modulo (`bricks/<nome>.xml`, regola 11). Il modulo porta tutto con sé:
   copiato in un altro universo, il set c'è intero. Le tipologie (M3) e il programma della massa (M4) staranno nello stesso modulo, accanto a
   `bricks`. Il validatore vuole `bricks` solo in un modulo `data` e ne controlla la forma (`brickSetErrors`); i programmi li esegue chi legge il
   set (`structuralSet`): un programma che manca, non compila, non finisce o scrive una lettera che il set non ha torna col nome del tassello.
2. **Le facce le legge il kernel** dai voxel di ogni programma (le tabelle di T543: aria, muro, parapetto, passaggio dentro o fuori con l'altezza
   e il tratto, porta; solaio o aperto), fa i motivi nelle otto simmetrie e il propagatore di `src/mj/wfc.ts`, e controlla il set (ogni motivo ha
   un vicino per lato, ogni passaggio si chiude con un vano solo, l'angolo di una stanza c'è, le cuciture e i vuoti stanno nel tassello, i props
   sono nei voxel).
3. **Il collaudo col cammino del kernel** (D8 A, `src/kernel/brickproof.ts`): in ogni tassello, chiuso in un anello di muro coi passaggi portati
   fuori come li porterebbe il vicino, un corpo cammina a piedi (`walkIn` con `from` e `closed`, ADR-0260) da un passaggio a ogni altro e in ogni
   vano che le cuciture dicono camminato; su una **massa di prova** tessuta a mano (la tromba delle scale dalla strada al torrino coi ponti
   davanti alle porte, una casa col portone, la stanza e il soppalco) il cammino sui voxel arriva negli stessi vani del grafo delle facce
   (`compareWalk`, che M2 userà su ogni seme di un complesso). Il collaudo ha trovato, scrivendo il seme, la rampa del soppalco senza piede e
   senza pianerottolo; trova una panca di traverso che le facce dicono aperta.
4. **Le maschere dalla massa** stanno nel kernel (`cellMasks`, `src/kernel/brickfabric.ts`, dal laboratorio di T568): il muro di confine fra due
   edifici, la porta di ogni vano di una bottega sulla strada, la porta in cima alla scala esterna, i recinti dei giardini, nessun tassello di più
   vani fuori dalla griglia; la massa la legge una vista (`MassingView`) che M2 e M4 riempiono.
5. **Le stanze e la loro funzione**: le stanze di un tessuto sono i vani di stanza dello stesso edificio i cui lati aperti dentro si incontrano
   (o che sono un tassello solo, il soppalco); una porta divide due stanze (`fabricRooms`). La funzione la dà il kernel da ciò che l'edificio è
   (`BuildingUse`: abitazione, bottega, taverna, saloon, bar, ristorante, locanda; lo dirà la tipologia), dal piano, dalla grandezza e dalla porta
   da fuori (`assignRoomUses`, deterministica). La **distinta del tessuto** (`fabricRecord`) dice vano per vano il tassello, i tag, i props col
   loro riquadro nei voxel del complesso, l'edificio e la stanza, e le stanze con la funzione: è ciò che M2 scriverà nella forma. Lo Scenografo
   la legge nelle sue regole: `InteriorRule.use` (una regola può dire la funzione della stanza; quella che non la conosce prende solo le regole
   che non ne dicono una), lo schema la offre quando la richiesta ha stanze con una funzione.
6. **Il seme ha tre set**, `bricks.neapolis`, `bricks.aurora`, `bricks.steampunk` (52, 46 e 47 tasselli con l'aria, 297, 264 e 269 motivi): i tasselli
   strutturali della quinta prova, più il **soppalco** (2 × 1 vani e due piani, il ballatoio di cemento, di legno o di ferro, la sua scala) e, nello
   steampunk, la **scala d'emergenza** di ferro scuro al posto del profferlo; la tromba delle scale di T543 in tutti. Li scrive
   `tools/bricks/` (i costruttori in TypeScript, i programmi come scatole di una lettera); il kernel non lo importa, e un test vuole che il seme
   sia ciò che i costruttori scrivono.
7. Kernel **0.12.5**: niente cambia per gli universi della 0.12 (un campo nuovo, facoltativo; il modulo nuovo del seme).

## Conseguenze

- M2 (il complesso nel gioco) parte da qui: il set da un modulo, le maschere, il collaudo dei semi con `compareWalk`, la distinta nella forma;
  M3 aggiunge le tipologie e `BuildingUse` alla tipologia; M4 il programma della massa nello stesso modulo; M5 sostituisce i props coi modelli
  della libreria leggendo la distinta.
- Il Concilio non scrive ancora set: quando lo farà (M5), un set nuovo passa dal validatore, dal controllo delle facce e dal collaudo come quelli
  del seme, e ciò che non passa torna col motivo (regola 2).
- Un set costa al caricamento 0,3-0,7 s (i programmi, le simmetrie, il propagatore), il collaudo 0,4-0,8 s: si fanno una volta per set.
- Sicurezza: nessuna superficie nuova (un campo di un manifest con la forma controllata, programmi MarkovJunior che girano nei tetti del motore;
  niente arriva a Lua, al filo o al server).
