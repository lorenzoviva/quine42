# ADR-0294 — Ciò che il vento porta: le particelle e le cose, una primitiva a due livelli

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T551 (C7 di [`docs/design/terreno-ricco.md`](../design/terreno-ricco.md), § 2.5 e § 7; D5 A di [`docs/pipeline/domande/T509.md`](../pipeline/domande/T509.md),
  con la risposta dell'autore: «16 sono tante e il pensiero non è solo ai cespugli: foglie portate dal vento, polline, l'acqua delle onde che
  si infrangono. Una primitiva del kernel di ciò che il vento porta, su cui poi si creano le coperture»)
- **Estende**: ADR-0255 (il vento del mondo e la sua vista grossolana), ADR-0269 e ADR-0275 (la copertura dei terreni e quella dal nome),
  ADR-0230 (le rive e la schiuma), ADR-0227 (il passo dei veicoli prima dei solidi)

## Contesto

Lo studio di T509 aveva misurato i cespugli rotolanti di `mesa` portati sul vento da un sistema Lua: 0,25 ms a cosa a tick (otto rotolanti, un
ottavo del frame), lo stesso lavoro nel kernel 6-8 µs; proponeva una primitiva del kernel, `physics.drift`, con al più 16 cose sulla finestra.
L'autore l'ha voluta (D5 A) ma più larga: ciò che il vento porta non sono solo i cespugli, sono anche le foglie, il polline, la spruzzaglia delle
onde sulla riva, e molti, non 16; e la copertura (ADR-0269) deve poterci dire le sue particelle.

## Decisione

1. **Una primitiva a due livelli, un solo campo dove nasce**: `TerrainDef.windborne`, al più tre voci (`WINDBORNE_LIMITS`), ognuna
   `{ kind, rate, color? }` (le **particelle**) o `{ module, rate }` (le **cose portate**); `rate` 0-1 a passi di 0,05, 0,5 non detto. Si legge
   senza fidarsi (`readWindborne`, `src/kernel/windborne.ts`, puro e senza import: lo legge anche la copertura che il worker del terreno
   importa); il validatore dei manifest dice che cosa non va (`windborneErrors`). Un elenco vuoto dice «niente».
2. **I tipi di particella sono del kernel**, nove (`PARTICLE_KINDS`): `leaf`, `petal`, `pollen`, `fluff`, `chaff`, `dust`, `sand`, `snow`, `spray`.
   Ognuno ha il suo modo di andare sul client (`PARTICLE_LOOK`, `src/render/windbornestep.ts`: la misura, i colori, la vita, l'altezza a cui
   nasce, quanto segue il vento, come cade o sale, il dondolio, il giro, quanto resta a terra). Un tipo nuovo è una riga lì e nel kernel,
   non un programma: il Concilio sceglie fra questi. **La spruzzaglia** è della riva: detta di un liquido, nasce solo sulle caselle d'acqua
   accanto a una terra, sul bordo, quando l'onda vi rompe (il respiro della schiuma di `sea.ts`, `breaking`), e va verso la terra; detta di un
   suolo non vale (il validatore la rifiuta).
3. **Come la copertura dichiara le sue particelle** (la domanda dell'autore): ogni tipo della copertura ha il suo campo,
   `CoverKind.windborne`, al più due voci, **solo particelle** (una cosa del mondo è del terreno: la copertura è aspetto). Il tasso di un tipo
   della copertura è pesato da quanto è fitto (due istanze a casella o più: tutto; mezza: un quarto). `readCover` lo tiene, `coverErrors` lo
   controlla. Così il Paesaggista e il Cartografo, quando scrivono una copertura nuova, dicono anche che cosa il vento ne stacca.
4. **Dal nome, per gli universi di prima** (come la copertura dal nome, ADR-0275, D6 A): un terreno senza il campo prende ciò che dice il suo
   nome, in memoria, mai scritto (`windborneByName`): il bosco le foglie (anche dalle chiome: nascono in alto), il frutteto i petali, il prato
   e la prateria il polline e la lanugine, il grano la pula, la sabbia e il deserto la sabbia, la neve e la brina la neve, la pista e il
   sentiero non lastricati la polvere; il mare (profondo, una secca, un nome di mare; mai un fiume né un lago) la spruzzaglia; mai l'asfalto,
   il selciato, un marciapiede. Un tipo di copertura senza il campo prende ciò che dice l'id del suo programma (l'arbusto le foglie, il ciuffo
   la lanugine, il grano la pula). `Kernel.shedding(code)` dice per ogni terreno del mondo le sue particelle e le sue cose (`Shedding`), una
   volta per tavolozza.
5. **Le particelle, solo aspetto** (`WindborneLayer`, `src/render/windborne.ts`): nascono sulle caselle entro `WINDBORNE.reach` (24) dal
   viandante, ognuna come dice il tasso del suo terreno e la forza del vento lì, mosse dalla **vista grossolana del vento** che il client ha già
   (ADR-0255: la stessa in uno specchio), a istanze di una scatoletta colorata, una InstancedMesh per le solide e una per le morbide (polvere e
   spruzzaglia), senza ombre né inchiostro, solo la parte disegnata mandata alla GPU. **Il tetto** si misura sul frame (`misura-frame.mjs
   --vento`): `WINDBORNE.max`, 2000 particelle insieme. Mai nello stato, mai sul filo (al client va solo il campo del terreno: `windborne` è
   nei `TILE_FIELDS`), ogni client le sue; senza vento nessuna, come prima. Nascoste nella corona, negli interni e sul viaggio fra le stelle.
6. **Le cose portate, fisiche**: `physics.drift` 0-1 nel manifest (`driftOf`): solo una cosa leggera (al più `DRIFT.maxMass`, 5), mai
   qualcuno, un oggetto, un veicolo, un muro che non si spinge; non detta, ciò che il nome dice un cespuglio rotolante (`saysDrift`,
   `DRIFT.byName` 0,8). Alla nascita il corpo tiene la sua deriva (`body.drift`, che arriva ai client con il corpo) e il componente `drift`
   (`vx`, `vy`), **che scrive solo il kernel**; niente `vel`, così la spinta in Lua di `sys.physics` la lascia al kernel. **Il passo**
   (`Kernel.driftTick`, dopo i veicoli e prima dei solidi): le cose entro `DRIFT.reach` (48) da un viandante, le più vicine prima, **al più
   `DRIFT.moving` (32)**, prendono la via del vento dove stanno (`driftWay`: `DRIFT.speed` 2,4 caselle al secondo a vento pieno e deriva 1, la
   presa `DRIFT.grip`, una raffica loro dal nome e dal tempo del mondo), il viandante che ci cammina contro le sposta come `sys.physics`, e
   vanno asse per asse dove una cosa sta (`driftFits`: `free`, quindi mai l'acqua né ciò che è solido né un dislivello oltre il gradino, e mai
   oltre il mondo caricato); contro ciò che le ferma tengono un terzo della via, all'indietro. Le altre riposano: il vento non muove niente
   lontano da tutti, come un veicolo all'ancora. Andata in un altro luogo, la cosa è di quel luogo. Il mondo fermo (`pace: hold`) non dà
   vento: la via si spegne, una spinta resta. In molti le muove il server, come ogni entità: lo specchio non le muove, le vede muoversi.
7. **Il rotolare a schermo** (`rollOn`, `src/render/entities.ts`): il corpo gira attorno all'asse orizzontale di traverso alla via fatta nel
   frame, della via sul raggio, attorno al suo mezzo, e saltella un poco, di più quanto più va. Solo disegno, dalle posizioni che il kernel (o
   il server) scrive.
8. **Dove nascono le cose**: una voce `{ module, rate }` del terreno: quando un luogo entra nel mondo il kernel vi posa, dal seme, `rate` ×
   le caselle di quel terreno / `DRIFT.tilesPerThing` (120) cose del modulo, al più `DRIFT.perPlace` (3) a luogo, mai su un lotto o una porta,
   dove una cosa sta (`scatterWindborne`, come la capsula di un approdo): mai nel piano, rifatte col luogo, una che è rotolata in un altro
   luogo caricato non si rifà due volte. **Solo in un mondo col vento**, mai in uno specchio. Le terre aride per il nome (deserto, steppa,
   prateria, brullo, sterpaglia, badlands, mesa) rotolano il **cespuglio rotolante del seme** (`object.tumbleweed`, col suo programma
   `tumbleweed`, classe `bush`, una palla cava di sterpi), dove l'universo lo ha (un modulo nuovo del seme arriva a ogni universo del contratto,
   `upgradeFromSeed`): così `mesa` prende i suoi rotolanti senza chiamate, quando ha il vento.
9. **Chi la scrive**: il Fisico della Fucina (`PhysicsSpec.drift`, lo schema e il suo prompt) per una cosa leggera e secca che il vento rotola;
   la Fucina la tiene solo per una cosa (`type: object`) entro la massa e la fa spingibile; un veicolo non la ha. Il Cartografo la mette come
   ogni cosa del catalogo, ma **il catalogo la offre solo in un mondo col vento** (altrove starebbe ferma); quello dei modelli locali non la
   mette mai in un piano (i mondi offline del seme restano quelli di prima: la mette il kernel, per il terreno). I modelli locali rispondono la
   deriva 0,8 a ciò che il nome dice un cespuglio rotolante.

## Conseguenze

- Il contratto non cambia: tutto è aggiuntivo (un campo assente vale «quello del nome» per i terreni e 0 per le cose); il kernel sale a 0.12.5.
- Il seme ha un modulo e un modello in più (`object.tumbleweed`, `tumbleweed.xml`); i suoi terreni prendono le particelle del loro nome
  (prato, sentiero, bosco, mare, campo arato, sabbia, neve, grano maturo, ceppaia, secca) appena il mondo ha un vento: `aurora`, senza
  vento, si vede come prima.
- **Le misure** (`misura-frame.mjs --vento --universo mesa`, la RTX 2070 di T331, mediane): il passo delle particelle costa circa 0,8 µs a
  particella sul thread della pagina e la GPU 0,4 ms a mille; come le terre di `mesa` le perdono (726) +0,73 ms di JS, al tetto di 2000
  +1,68 ms di JS e +0,9 di GPU (le entità costano 2 ms), a 4000 +3,2, a 8000 +6,2: il tetto è 2000. 32 cose portate 0,33 ms a tick nel
  kernel. I numeri e le foto in `docs/architettura-dettagli.md#automi` e `docs/catture/T551/`.
- Lua non ha API nuove: legge `body.drift` e il componente `drift` come copie, come ogni componente; non scrive la via.

## Non fatto

- Il Paesaggista e il Cartografo della Genesi non scrivono ancora `windborne` (né sui terreni né sulla copertura): oggi lo dà il nome. Lo
  schema della Genesi può prenderlo quando un task lo chiede.
- In molti il client non riceve la copertura dei terreni (`cover` non è nei `TILE_FIELDS`, da T545): le particelle che vengono dalla
  copertura le vede solo chi gioca da solo; quelle del terreno, del nome e della riva tutti.
