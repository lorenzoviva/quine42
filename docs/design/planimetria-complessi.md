# La planimetria del piano dei complessi: porte con un senso, parti comuni e case, terrazzi, finestre, sgabuzzini (T680)

> **Rivisto e unito** alle reti, dopo le risposte dell'autore del 6/12, in [`catena-delle-scale.md`](catena-delle-scale.md) (T696): lì la
> planimetria come programma della libreria, i tipi di unità coi loro minimi, le porte dal pool e le porte vere, e la catena dei task rivista
> (§ 3-5, § 8). Questo studio resta il riferimento per le misure dei complessi di oggi e per la prova col set; la sua regola (`planOf`) è il
> ripiego del kernel.

Data: 2026-12-06 · Richiesta: l'autore, 5/12, dopo la prova della run 4 in `neapolis` ([`docs/userchats/to-do-2026-12-05.md`](../userchats/to-do-2026-12-05.md)):
«Le porte: nei complessi è come al colosseo, mille porte da tutte le parti, architettura non ben definita, eppure ci sono già le basi. Perché non
facciamo una "planimetria" del piano? [...] Le porte sono solo arcate, sarebbe da fare vetrine, portoni, porte di casa, porte del terrazzo, tutte
diverse. Magari scritte a posteriori con un programma MJ sulla base della planimetria. La planimetria dovrebbe includere il dettaglio di quali muri
hanno le porte, quali porte, dove sono le finestre (dallo step precedente), quali sono gli spazi condominiali e quali invece quelli abitativi.
Compresi i terrazzi»; e «alcune stanze dei complessi sono sgabuzzini [...] sono troppi, ci sono maglie a volte, sembrano box delle auto, tutti
attaccati e quadrati» · Nasce da: il complesso (T592, [ADR-0297](../adr/0297-il-complesso-nel-gioco.md)), il set strutturale e la distinta (T591,
[ADR-0295](../adr/0295-il-set-strutturale-come-modulo-dell-universo.md)), le tipologie ([ADR-0299](../adr/0299-le-tipologie-come-dato.md)), l'arredo dei complessi
([ADR-0326](../adr/0326-l-arredo-dei-complessi-senza-lo-scenografo.md)); i dettagli in
[`architettura/strutture-modulari.md`](../architettura/strutture-modulari.md) · Prototipo:
[`lab/strutture-modulari/planimetria/`](../../lab/strutture-modulari/planimetria/README.md),
`npx vite-node lab/scripts/planimetria-complessi.ts -- --semi 8 --blocchi 3 --foto` · Domande: [`docs/pipeline/domande/T680.md`](../pipeline/domande/T680.md).

Niente codice del gioco: il codice nuovo sta solo in `lab/`, i pezzi del kernel (la massa, il set, l'onda, i due passi, il cammino) sono usati come
sono. Nessun modello chiamato.

## In breve

1. **Che cosa c'è oggi**, misurato su 43 complessi del gioco (184 edifici, 373 piani, i tre moduli del seme): il dentro di un edificio lo decide
   l'onda, vano per vano, coi pesi dei tasselli. In `neapolis` **metà dei vani costruiti (49 %) sono celle di corridoio** (ogni vano di un tassello
   `corridor` è una cella chiusa di 2 × 2 caselle con un'arcata a ogni capo) e **metà dei piani (49 %) non ha nemmeno una stanza**; in `aurora` le
   celle sono il 29 %, nello steampunk il 25 %. Un piano di `neapolis` ha in media 7,1 porte (fino a 24), **6 su 10 sono arcate delle celle**; a
   terra **un lato su due** (51 %) che dà sull'aperto ha una porta, 4,4 porte da fuori per edificio (fino a 16).
2. **Gli sgabuzzini non sono ripostigli**: su 275 stanze **nessuna** ha la funzione `storeroom`. Ciò che l'autore ha visto sono le celle: il 40 %
   di quelle di `neapolis` sta in una maglia. Nascono dove la massa lascia strisce larghe un vano e il set non ha stanze strette (`neapolis`: il
   76 % delle celle), o dai soli pesi dell'onda (`aurora`: il 74 % sta dove una stanza entrava). L'arredo lì non posa niente: una cella non è una
   stanza.
3. **Vani che nessuno raggiunge**: in 43 complessi **35 vani** di stanza o di cella (21 in `neapolis`, 14 nello steampunk) sono chiusi da ogni
   lato: il cammino del kernel non ci arriva. La tromba delle scale ha una porta sola, davanti al pianerottolo: ciò che sta sui suoi fianchi
   resta chiuso, e il collaudo di oggi lo lascia passare (chiede solo le stanze del pian terreno).
4. **La proposta: la planimetria**, un dato del kernel fra la massa e l'onda: per ogni piano di ogni edificio le **unità** (le parti comuni, le
   abitazioni, le botteghe, la sala di un locale, un garage, un ripostiglio), le **stanze** con la funzione, **una porta per unità** e una per
   stanza, il **tipo** di ogni porta, di chi è ogni terrazzo. Una funzione pura di massa, tipologie e seme: pochi millisecondi a complesso.
5. **Che cosa chiede al set**: le stanze «a pareti» (il solaio e quattro lati, ognuno aperto, muro o muro con la porta: oggi il seme ne scrive 5
   classi su 21) e la tromba delle scale con la porta anche sui **fianchi del pianerottolo**.
6. **Provata coi pezzi del kernel**: gli stessi 43 complessi tessuti sulla planimetria con l'onda del kernel (`weave`) e collaudati col cammino
   (`proveComplex`): **43 su 43**, nessuna cella, nessuna ricucitura dentro gli edifici; le porte da fuori scendono da 4,4 a 1,3 per edificio in
   `neapolis` (da 3,7 a 1 in `aurora`, da 3,8 a 1,8 nello steampunk), i lati a terra con una porta dal 51 al 17 %; ogni abitazione ha un ingresso
   solo; restano 5 vani dove il corpo non arriva (oggi 35), che la massa stessa lascia senza una via.
7. **Le porte vestite da un programma MarkovJunior** (`DOORS_XML`, § 6) su un foglio con una striscia per porta, come le facciate: portone,
   porta di casa, porta fra due stanze, bottega con la vetrina e la tenda, garage, porta del terrazzo. 1 208 porte in 43 complessi, un decimo di secondo a
   complesso in media, e il cammino passa come prima.
8. **Che cosa ha insegnato** (§ 10): le celle e non i nomi sono il difetto; un pianerottolo con una porta sola chiude ciò che ha ai fianchi;
   un'anta aperta può chiudere la porta accanto; un carretto del set stava davanti a un portone; le masse del seme non fanno terrazzi di un
   appartamento. **La catena** (§ 11): sei task, circa il 27 %; le domande in [`domande/T680.md`](../pipeline/domande/T680.md).

Le foto (`lab/strutture-modulari/planimetria/foto/`): **`confronto-neapolis-lot-1.png`** (lo stesso complesso di `neapolis` oggi, sopra, e sulla
planimetria, sotto; un piano accanto all'altro, il pian terreno a sinistra), `confronto-aurora-lot-1.png`, `confronto-steampunk-lot-1.png`,
`confronto-neapolis-block-1.png`; gli stessi da fuori in `confronto-fuori-…`; le piante dei primi due semi di ogni massa in `oggi-…` e
`pianta-…`. I colori: beige le celle di corridoio, giallo il soggiorno, arancio
la cucina, celeste il bagno, azzurro la camera, rosa la bottega, viola la sala di un locale, lilla la camera d'albergo, grigio il ripostiglio,
crema l'androne e il terrazzo comune; i muri neri, il vetro blu, le ante aperte linee sottili.

![Lo stesso complesso di neapolis oggi e sulla planimetria](../../lab/strutture-modulari/planimetria/foto/confronto-neapolis-lot-1.png)

## 1. Che cosa chiede l'autore

Quattro cose, dopo aver visitato una decina di complessi di `neapolis`:

- **Porte con un senso**: non «mille porte da tutte le parti», ma un'architettura che si legge: da dove si entra, dove sta la scala, dov'è casa.
- **Porte diverse**: oggi «sono solo arcate»; chiede portoni, porte di casa, vetrine delle botteghe, porte del terrazzo.
- **Una planimetria del piano** che dica quali muri hanno le porte e quali porte, dove sono le finestre, quali spazi sono condominiali e quali
  abitativi, terrazzi compresi; e le porte scritte poi da un programma MarkovJunior sulla sua base.
- **Meno sgabuzzini**: «va bene uno ogni tanto, oppure potrebbe diventare un garage».

Accanto, nella stessa prova: i mobili nelle case dei complessi sono pochi (T682) e un mobile chiudeva una porta (T681).

## 2. Come nasce oggi il dentro di un complesso

La catena di `buildComplex` (`src/kernel/complex.ts`) è: la massa, le maschere, l'onda, la ricucitura, i voxel, le facciate e i tetti, il
collaudo, la distinta. Per il dentro di un edificio contano sei cose.

- **La massa** dà a ogni vano una lettera (`H` una stanza del pian terreno, `B` una stanza sopra, `q Q k K j J` il pianerottolo e le rampe della
  tromba delle scale) e a ogni colonna il suo edificio e la sua tipologia. Non dice altro del dentro.
- **Le maschere** (`cellMasks`, `brickfabric.ts`) vietano i passaggi fra due edifici e chiedono, se possono, **una porta su ogni vano del pian
  terreno di una bottega che dà sulla strada**, e la porta in cima a una scala esterna.
- **L'onda** (`weave`) sceglie i tasselli coi loro pesi: le stanze (`sala` 2, `stanza` 4,5, `angolo` 3,8, `porta` 2, `porta-angolo` 2,5,
  `ingresso` 1) e i corridoi (2,4 in tutto). Un tassello di stanza di `neapolis` e di `aurora` ha almeno due lati aperti verso altre stanze: la
  stanza più piccola è di 2 × 2 vani. Un tassello di **corridoio** è un vano chiuso da quattro muri, con un'arcata (12 voxel) a ogni capo: tre
  vani di corridoio in fila sono tre celle con due arcate in mezzo, non un corridoio. Le stanze larghe un vano le ha solo lo steampunk (T616).
- **La tromba delle scale** (`nucleo-*`, 1 × 2 vani) ha **una porta sola**, davanti al pianerottolo, dal lato opposto alle rampe.
- **La ricucitura** (`stitch`) apre un passaggio dove un vano voluto non è raggiunto e uno raggiunto gli sta accanto; mai attraverso un tassello
  di più vani, quindi mai attraverso un fianco della tromba delle scale.
- **Il collaudo** (`proveComplex`) cammina i voxel finali da fuori: un seme passa al seguente se il grafo arriva dove il cammino non arriva, o
  se una stanza **del pian terreno** non è raggiunta. Un vano chiuso a un piano alto non lo ferma.

Dopo l'onda, `fabricRooms` legge le stanze (i vani di stanza uniti dai lati aperti; una porta le divide; un corridoio non è una stanza) e
`assignRoomUses` dà loro la funzione dalla grandezza: a terra il soggiorno, la cucina, il bagno e poi ripostigli; sopra camere e un bagno; dietro
una bottega, ripostigli. Ogni porta è lo stesso vuoto di 12 × 27 voxel col suo telaio (il portone di un `ingresso` è largo 14): nessuna anta,
niente che distingua una bottega da una casa. Le finestre le posa dopo il passo delle facciate (`dressFacades`), sugli assi che il ritmo della
tipologia dice, su ogni muro intero che dà sull'aperto.

Nessun passo sa che cos'è un appartamento.

## 3. Le misure di oggi

Lo script tesse i complessi come il gioco (`buildComplex`, senza il sottosuolo, che non cambia ciò che sta sopra), ognuno nel quartiere di una
regione come nel mondo, e legge la pianta di ogni piano dal tessuto (`misura.ts`): le porte una volta per lato, con ciò che uniscono; le stanze e
le loro funzioni come le legge il kernel; le **celle** (i vani dei corridoi); le **unità** (le stanze di un piano unite da porte fra stanze) e i
loro ingressi; i vani dove il cammino del kernel non arriva. 8 semi per ogni massa del lotto di un luogo, 2 della torre, 3 blocchi.

| ambientazione · massa | complessi · edifici · piani | vani di stanza | celle di corridoio | piani senza una stanza | vani in strisce larghe un vano | porte a piano (media · massimo) | lati a terra con una porta | porte da fuori a edificio (media · massimo) | vani chiusi |
|---|---|---|---|---|---|---|---|---|---|
| `neapolis` · lotto di un luogo | 8 · 28 · 48 | 30 % | 55 % | 26 (54 %) | 175 su 333 (53 %) | 6,2 · 17 | 51 % | 3,6 · 8 | 6 |
| `neapolis` · villetta | 8 · 24 · 32 | 35 % | 48 % | 17 (53 %) | 59 su 155 (38 %) | 5,7 · 11 | 53 % | 4,7 · 7 | 0 |
| `neapolis` · torre | 2 · 2 · 20 | 40 % | 44 % | 2 (10 %) | 108 su 252 (43 %) | 7,7 · 12 | — | 1 · 1 | 0 |
| `neapolis` · blocco | 3 · 44 · 71 | 40 % | 48 % | 38 (54 %) | 282 su 716 (39 %) | 8,2 · 24 | 51 % | 4,9 · 16 | 15 |
| `aurora` · lotto di un luogo | 8 · 12 · 19 | 59 % | 24 % | 1 (5 %) | 11 su 113 (10 %) | 3,9 · 7 | 32 % | 3,1 · 6 | 0 |
| `aurora` · blocco | 3 · 30 · 42 | 54 % | 31 % | 5 (12 %) | 22 su 256 (9 %) | 5,2 · 12 | 39 % | 3,9 · 8 | 0 |
| steampunk · lotto di un luogo | 8 · 16 · 52 | 47 % | 22 % | 6 (12 %) | 184 su 232 (79 %) | 3,3 · 9 | 43 % | 3,9 · 6 | 6 |
| steampunk · blocco | 3 · 28 · 89 | 42 % | 26 % | 19 (21 %) | 338 su 374 (90 %) | 3,3 · 9 | 49 % | 3,7 · 6 | 8 |
| **tutti** | **43 · 184 · 373** | **42 %** | **39 %** | **114 (31 %)** | 1 179 su 2 431 (48 %) | — | 46 % | 4,1 · 16 | **35** |

(Il resto dei vani sono le trombe delle scale. «Vani chiusi»: stanze e celle dove il cammino del kernel, da fuori, non arriva.)

Le porte, per ciò che uniscono:

| | `neapolis` | `aurora` | steampunk |
|---|---|---|---|
| le arcate e le porte delle celle di corridoio | 740 (61 %) | 138 (47 %) | 213 (46 %) |
| sulla strada | 171 | 55 | 139 |
| sul cortile o sul giardino | 201 | 100 | 28 |
| sul portico | 59 | — | — |
| fra una stanza e il pianerottolo | 22 | 0 | 62 |
| fra due stanze | 13 | 0 | 8 |
| in cima a una scala esterna, su un ponte | 10 | — | 17 |
| **in tutto** | **1 216** | **293** | **467** |
| di cui portoni | 15 | 18 | 18 |

Le stanze e le unità:

| | `neapolis` | `aurora` | steampunk |
|---|---|---|---|
| stanze | 101 | 52 | 122 |
| quadrate di 2 × 2 vani | 41 (41 %) | 35 (67 %) | 1 |
| funzioni | 52 camere, 33 soggiorni, 5 cucine, 4 botteghe, 4 sale, 2 bagni, 1 ingresso | 30 soggiorni, 15 camere, 6 taverne, 1 camera d'albergo | 40 camere, 36 botteghe, 35 soggiorni, 5 camere d'albergo, 4 taverne, 2 cucine |
| **ripostigli** | **0** | **0** | **0** |
| porte per stanza (media, massimo) | 2,4 · 6 | 2,3 · 4 | 1,3 · 4 |
| celle di corridoio | 814 | 127 | 218 |
| celle in una maglia (due celle accanto o più) | 323 (40 %) | 31 (24 %) | 39 (18 %) |
| unità (stanze unite da porte) | 98 | 52 | 118 |
| unità con un solo ingresso | 34 | 14 | 82 |
| piani con almeno un'unità così | 31 su 171 (18 %) | 14 su 61 (23 %) | 81 su 141 (57 %) |
| terrazzi raggiunti: dal torrino, da una scala esterna o un ponte, da una stanza | 33 · 13 · 0 | — | 26 · 20 · 0 |

Che cosa dicono:

- **Le celle.** Sono la metà di `neapolis` e un quarto degli altri due. In `neapolis` il 43 % dei vani che la massa dà alle stanze sta in strisce
  larghe un vano (attorno alla tromba delle scale, nei «bassi» di una o due colonne), dove nessuna stanza del set entra: lì l'onda può mettere
  solo celle, e tre celle su quattro stanno lì. In `aurora` le strisce sono il 9 %, eppure le celle sono il 29 %: tre su quattro stanno dove una
  stanza entrava, le ha scelte il peso. Nello steampunk le stanze strette ci sono, e le celle che restano (25 %) sono quasi tutte nelle strisce.
- **Le porte.** In `aurora` non c'è una sola porta fra due stanze né fra una stanza e il pianerottolo: dalla scala si entra sempre in una cella.
  A terra un lato su due che dà sull'aperto ha una porta in `neapolis` e nello steampunk (uno su tre in `aurora`): è il «Colosseo». Le botteghe
  hanno una porta per vano sulla strada perché le maschere la chiedono.
- **Gli sgabuzzini.** Nessuna stanza è un ripostiglio per il kernel. Una cella è una stanzetta quadrata di 2 × 2 caselle (circa due metri per
  due), con due porte in media: quattro su dieci in `neapolis` hanno almeno altre due celle accanto. È la maglia di «box delle auto».
- **Gli appartamenti.** Un'unità con un solo ingresso, ciò che chiameremmo un appartamento, c'è in un piano su cinque in `neapolis` e in
  `aurora`. Le altre unità hanno due ingressi o più (63 su 98 in `neapolis`): si attraversano.
- **I terrazzi.** Quelli che una scala raggiunge sono tutti comuni: dal torrino o da una scala esterna. Nessuno è di un'abitazione, perché le
  masse del seme non fanno mai un piano più piccolo di quello sotto nello stesso edificio. Gli altri (114 in `neapolis`) li copre il tetto.
- **I mobili** (per T682): l'arredo posa solo nelle stanze con una funzione. In metà dei piani di `neapolis` non c'è una stanza.

## 4. La planimetria

### 4.1 Che cosa dice

Per ogni complesso, un dato solo (`ComplexPlan`, nella prova `Plan` di `pianta.ts`):

| | che cosa | i valori |
|---|---|---|
| **unità** (`units`) | un insieme di vani di un piano di un edificio con un solo ingresso | `common` le parti comuni (l'androne dal portone alla scala; il pianerottolo è comune da sé), `dwelling` un'abitazione, `shop` una bottega, `hall` la sala di un locale con la cucina e il retro, `lodging` le camere di una locanda, `garage`, `storage` il ripostiglio dell'edificio |
| **stanze** (`rooms`) | i vani di un'unità che stanno insieme, con la funzione | le funzioni del kernel (`ROOM_USES`: soggiorno, cucina, camera, bagno, ripostiglio, bottega, sala…) più `garage` e `hall` (l'androne) |
| **porte** (`doors`) | un lato di un vano, e il tipo | `main` (il portone: dalla strada alle parti comuni), `front` (la porta di casa), `inner` (fra due stanze della stessa unità), `shop`, `garage`, `terrace`, `stair` (la porta propria della tromba delle scale) |
| **lati** (`sides`) | ogni lato di ogni vano di stanza e di ogni pianerottolo | aperto (dentro una stanza), muro, porta (al centro del lato, o al capo dove sta il pianerottolo) |
| **terrazzi** (`terraces`) | i vani di terrazzo di un edificio a un livello | `common` (ci arriva il torrino), di un'unità (l'abitazione accanto, con la sua porta `terrace`), di nessuno (lo copre il tetto) |
| **finestre** (`windows`, non nella prova) | ogni muro che dà sull'aperto | il tipo della tipologia sul suo asse («dallo step precedente»), la vetrina per una bottega, la finestrella per un bagno, niente per un garage o un ripostiglio |

Tre regole la tengono insieme: **un'unità ha un solo ingresso** dalle parti comuni o da fuori; **dentro un'unità ogni stanza ha una porta sola
verso la stanza più vicina all'ingresso** (un albero: niente giri, mai attraverso un bagno o un ripostiglio se c'è un'altra via); **ogni altro
lato fra due stanze, due unità, due edifici è un muro**.

### 4.2 Come nasce

Una funzione pura della massa (le lettere e gli edifici), di ciò che ogni edificio è (la tipologia: `use`, `ground`) e del seme (`planOf`), piano
per piano:

1. **Le parti.** I vani di stanza del piano (`H`, `B`) uniti per lato; i pianerottoli delle trombe delle scale, col davanti (opposto alle rampe) e i
   due fianchi.
2. **L'androne.** Al pian terreno di un edificio con la scala (non un locale pubblico): la via più corta di vani dal davanti del pianerottolo a un
   lato che dà sull'aperto (la strada prima, poi un cortile, un portico, un giardino). Quei vani sono comuni, in fondo c'è il **portone**. Se la
   scala dà già sull'aperto, il portone è la sua porta.
3. **Che cos'è ogni parte che resta.** La sala di un locale (`use` taverna, bar, ristorante, locanda): la sala sulla strada, la cucina in fondo, un
   ripostiglio dietro la cucina se è grande, la sua porta sulla strada. Le botteghe di un pian terreno a botteghe: una ogni due vani di fronte
   strada, ognuna la sua porta, un retro da quattro vani in su. Una parte piccola (uno o due vani) su una strada: un garage, secondo la quota
   dell'ambientazione. Un vano cieco accanto all'androne: il ripostiglio dell'edificio, uno. Tutto il resto: **abitazioni**, tante quanti gli
   ingressi che la parte ha (il davanti e i fianchi di un pianerottolo, un lato sull'androne, la cima di una scala esterna, o la strada per una
   casa senza scala) e quanto è grande; i vani si dividono fra loro crescendo ognuna dal suo ingresso, un vano a turno.
4. **Le stanze di un'abitazione.** Il soggiorno all'ingresso (due vani su cinque), poi stanze di due vani; la cucina accanto al soggiorno, il bagno
   la più piccola (cieca, se c'è), un ripostiglio solo cieco e solo in un'abitazione grande, il resto camere.
5. **I terrazzi**, come nella tabella.

Costa da 0,3 a 3 ms a complesso (192 planimetrie misurate, 24 semi per massa; il blocco il più lento). Su ogni piano con la stessa forma dà la
stessa pianta: il «piano tipo» di un palazzo.

### 4.3 Dove nasce

Dopo la massa e la scelta delle tipologie, **prima dell'onda**: è la seconda metà del passo 1 di `buildComplex`. Chi viene dopo la legge:

| passo | oggi | con la planimetria |
|---|---|---|
| maschere (`cellMasks`) | la lettera, il muro di confine, una porta per vano di bottega, il soppalco dove la tipologia lo ammette | in più, su ogni vano che la planimetria decide, il tassello coi suoi quattro lati; le porte delle botteghe le dice lei |
| onda (`weave`) | decide stanze, corridoi, muri, porte | veste: dentro gli edifici ha una scelta sola; restano sue le strade, i cortili, i giardini, i terrazzi, le scale esterne |
| ricucitura (`stitch`) | apre i passaggi che mancano | dentro gli edifici non ha da fare (0 vani ricuciti nella prova); resta per i terrazzi |
| facciate (`dressFacades`) | le finestre su ogni muro intero | le finestre che la planimetria dice (§ 6) |
| **porte** (nuovo) | — | il passo che veste ogni porta per tipo (§ 6) |
| collaudo (`proveComplex`) | le stanze del pian terreno | ogni vano di ogni unità, a ogni piano |
| distinta (`fabricRecord`) | le stanze da `fabricRooms`, le funzioni da `assignRoomUses` | le stanze, le funzioni e le unità della planimetria |
| arredo (`furnishComplex`) | per funzione, edificio per edificio | per unità; le porte da tenere libere sono un dato |

La planimetria non si salva: come la distinta, è nella forma (`ComplexInfo.plan`), rifatta uguale da ogni kernel.

### 4.4 Le premesse per ambientazione e per tipologia

Tre numeri nella prova (`PLAN_PREMISES`): da quanti vani un piano si divide in due abitazioni e in tre (`neapolis` 4 e 9, `aurora` 6 e 12, lo
steampunk 5 e 10) e la quota dei garage (0,6, 0,25, 0,35). Nel gioco stanno nel modulo del set accanto alle premesse delle masse (ADR-0301), e
la tipologia dice come si abita il suo edificio (`flats` o `house`, la domanda D2), le funzioni delle sue stanze (già oggi: `rooms`) e i tipi
delle sue porte (D3).

## 5. Come il set la veste

### 5.1 Le stanze «a pareti»

Un vano di stanza è il suo solaio e quattro lati, ognuno aperto, muro o muro con la porta: 81 combinazioni, **21 classi** a meno delle otto
simmetrie. Il set del seme ne scrive 5 (`sala`, `stanza`, `angolo`, `porta`, `porta-angolo`, più le due col portone; lo steampunk altre tre). Una
planimetria chiede quelle che servono: `neapolis` tutte e 21, più 12 con la porta al capo del lato (sotto); `aurora` 17 in tutto, lo steampunk 13.
Due modi di averle:

- **A. La famiglia intera nel set**: i costruttori del seme (`tools/bricks/builders.ts`, dove `room` è già «il solaio più i muri che gli dico»)
  scrivono le 21 classi e le 27 con una porta al capo: 48 tasselli di stanza al posto di 8. Nessun concetto nuovo; `BRICK_LIMITS.bricks` (96) va
  alzato, i motivi salgono da 297 a 517 in `neapolis` (il tetto dell'onda è 1 024).
- **B. Le stanze composte dal kernel**: il set dice tre **pareti** (cieca, con la porta, con la porta al capo) e il kernel compone il vano che la
  planimetria chiede, leggendo le facce dai voxel come per ogni tassello. Il set si accorcia invece di allungarsi, e chi scrive un set nuovo (il
  Concilio) scrive tre pareti invece di quarantotto stanze.

La prova fa come B (`roomBrick` in `tessuto.ts` compone il vano come i costruttori del seme: il solaio, i muri, le porte col telaio, nelle lettere
del set) e lo dà all'onda come A (un tassello per classe). **Consiglio: B**, da decidere in P2 coi numeri del set vero.

I corridoi a celle non servono più: un corridoio è una stanza larga un vano coi capi aperti.

### 5.2 La tromba delle scale con le porte sui fianchi

Con la sola porta davanti, 23 vani su 864 nei lotti di `neapolis` e 99 su 5 823 nei blocchi restano senza via (39 nello steampunk), perché stanno
sui fianchi della scala. Un pianerottolo vero ha più porte. La prova scava la porta nel fianco dei segmenti del set (`coreVariant`: tre segmenti in
più per tipo, fianco sinistro, destro, tutti e due): con le porte sui fianchi i vani senza via scendono a 15 e 33 in `neapolis` e a 0 altrove.

Il pianerottolo è profondo 12 voxel, al davanti del suo vano: la porta sul fianco sta ai voxel 2-13 del lato, **non al centro** (10-21), e la
stanza accanto deve avere la sua porta lì. Sono le 12 classi «con la porta al capo» di `neapolis`.

### 5.3 Le maschere e la prova

`planMasks` tiene le maschere dure di `cellMasks` (la lettera, il muro di confine, un tassello di più vani dentro la griglia e in un edificio, il
recinto dei giardini) e su ogni vano che la planimetria decide lascia solo il motivo coi suoi quattro lati. Poi i passi del kernel come sono:
`weave`, `stitch`, `assemble`, i props senza modelli, `dressFacades`, `roofComplex`, lo stiramento all'altezza dei piani, `proveComplex`. Gli
stessi 43 complessi, allo stesso seme, nello stesso quartiere:

| ambientazione · massa | porte a piano (media · massimo) | lati a terra con una porta | porte da fuori a edificio (media · massimo) | vani chiusi | le abitazioni: vani · stanze · per piano | secondi a complesso |
|---|---|---|---|---|---|---|
| `neapolis` · lotto di un luogo | 6,2 · 17 → **3,8 · 7** | 51 % → **24 %** | 3,6 · 8 → **1,5 · 7** | 6 → 1 | 3,7 · 1,9 · 1,8 | 1,7 → 1,9 |
| `neapolis` · villetta | 5,7 · 11 → **3,1 · 5** | 53 % → **11 %** | 4,7 · 7 → **1 · 1** | 0 → 0 | 3,1 · 1,7 · 1,5 | 1,1 → 1,3 |
| `neapolis` · torre | 7,7 · 12 → **7,3 · 8** | — | 1 · 1 → 1 · 1 | 0 → 0 | 4,7 · 2,7 · 3 | 4,4 → 4,8 |
| `neapolis` · blocco | 8,2 · 24 → **5,1 · 14** | 51 % → **17 %** | 4,9 · 16 → **1,4 · 4** | 15 → 4 | 5,9 · 3 · 1,8 | 7,9 → 9,7 |
| `aurora` · lotto di un luogo | 3,9 · 7 → **3,4 · 5** | 32 % → **10 %** | 3,1 · 6 → **1 · 1** | 0 → 0 | 3,6 · 2 · 1,5 | 1,4 → 1,3 |
| `aurora` · blocco | 5,2 · 12 → **3,4 · 5** | 39 % → **10 %** | 3,9 · 8 → **1 · 1** | 0 → 0 | 3,8 · 2 · 1,5 | 8,0 → 6,5 |
| steampunk · lotto di un luogo | 3,3 · 9 → **2,7 · 5** | 43 % → **19 %** | 3,9 · 6 → **1,8 · 2** | 6 → 0 | 3,8 · 2 · 1,2 | 1,5 → 1,5 |
| steampunk · blocco | 3,3 · 9 → **2,5 · 5** | 49 % → **25 %** | 3,7 · 6 → **1,9 · 2** | 8 → 0 | 3,9 · 2 · 1,1 | 5,9 → 6,7 |

(Oggi → sulla planimetria. Le sette porte da fuori di un edificio di `neapolis` sono una fila di botteghe, ognuna la sua.)

- **Si tessono tutti**: 43 su 43 al primo tentativo dell'onda; dentro gli edifici la ricucitura non tocca niente (i vani che riveste sono
  terrazzi, come oggi).
- **Il cammino concorda col grafo** in tutti: nessun vano che il grafo raggiunge e il corpo no. Restano 5 vani dove il corpo non arriva, tutti in
  `neapolis` e tutti lasciati senza una via dalla massa: un edificio di una colonna chiuso fra altri, e due piani alti accanto alle sole rampe di
  una scala (§ 10, punto 7). Oggi sono 35.
- **I semi.** Oggi 2 complessi su 43 rinunciano al seme chiesto e passano al seguente. Sulla planimetria il blocco di `aurora` regge al seme
  chiesto; quello di `neapolis` no, per la massa (due edifici di una colonna chiusi fra altri).
- **Le porte.** Per piano scendono di un terzo o della metà, e ognuna ora è di un tipo: in `neapolis` 282 porte di casa, 412 fra stanze, 35 di
  bottega, 29 portoni, 30 della scala, 3 di garage. A terra i lati con una porta scendono dal 51 al 17 % (`aurora` dal 37 al 10 %, lo steampunk
  dal 47 al 22 %).
- **Le abitazioni.** 282 in `neapolis` (4,6 vani e 2,4 stanze in media, 1,9 per piano), 78 in `aurora` (3,8 vani, 2 stanze), 107 nello steampunk.
  Ognuna con un ingresso solo (il controllo della planimetria: 0 con due).
- **I tempi** sono dello stesso ordine di oggi (da 1,1-8,0 s a 1,3-9,7 s a complesso, sulla stessa macchina, con altri agenti accanto): la
  planimetria costa millisecondi, il passo delle porte da 0,03 a 0,37 s (un decimo di secondo in media), il collaudo da 0,5 a 3,9 s come oggi.

![aurora oggi e sulla planimetria](../../lab/strutture-modulari/planimetria/foto/confronto-aurora-lot-1.png)

## 6. Le porte e le finestre: il programma MarkovJunior

I tasselli lasciano ogni porta come lo stesso vuoto; la planimetria dice che cos'è. Il passo delle porte (`dressDoors` in `porte.ts`) fa come
quello delle facciate: il kernel stende tutte le porte del complesso su **un foglio**, una striscia per porta (il muro, ciò che gli sta davanti e
la stanza dietro), coi segni del suo tipo; **un solo programma MarkovJunior** le disegna tutte; ciò che è cambiato torna nel complesso coi colori
della tipologia dell'edificio.

```xml
<sequence values="AxWnoOGKPHIVvYTBRslhigabrf" symmetry="(x)">
  <!-- il portone: gli spigoli in alto arrotondati, la cornice, due mezze ante aperte nell'androne -->
  <all in="WO WW" out="Ws WW" steps="1"/>
  <all steps="1">
    <rule in="sO WW" out="ss WW"/>
    <rule in="WO Ws" out="Ws Ws"/>
  </all>
  <all in="K" out="s"/>
  <all in="P/." out="P/P" steps="5"/>
  <all in="P" out="l"/>
  <!-- la porta di casa: l'anta aperta nell'abitazione, la targa d'ottone -->
  <all in="H/." out="H/H" steps="11"/>
  <all in="H" out="h"/>
  <all in="B" out="b"/>
  <!-- una porta fra due stanze -->
  <all in="I/." out="I/I" steps="11"/>
  <all in="I" out="i"/>
  <!-- una bottega: l'anta a vetri, la vetrina che cresce ai lati della porta dentro il muro, il suo telaio, la tenda -->
  <all in="V/." out="V/V" steps="11"/>
  <all in="V" out="g"/>
  <all in="vW" out="vv" steps="5"/>
  <all>
    <rule in="Wv" out="fv"/>
    <rule in="W v" out="f v"/>
    <rule in="v W" out="v f"/>
  </all>
  <all in="v" out="g"/>
  <all in="./Y" out="Y/Y" steps="3"/>
  <all in="Y" out="a"/>
  <!-- un garage: l'apertura allargata, il telaio di ferro, il cassonetto della serranda -->
  <all in="GW" out="GG" steps="4"/>
  <all>
    <rule in="GW" out="Gr"/>
    <rule in="G W" out="G r"/>
  </all>
  <all in="R" out="r"/>
  <!-- un terrazzo: due mezze ante a vetri aperte fuori -->
  <all in="./T" out="T/T" steps="5"/>
  <all in="T" out="g"/>
</sequence>
```

| tipo | che cosa disegna |
|---|---|
| `main`, il portone | gli spigoli in alto del vano arrotondati, una cornice del colore delle modanature un voxel in fuori, due mezze ante aperte dentro l'androne |
| `front` | un'anta aperta dentro l'abitazione, del colore delle persiane dell'edificio, e una targa d'ottone sopra la porta dalla parte del pianerottolo |
| `inner` | un'anta più chiara aperta nella stanza |
| `shop` | un'anta a vetri, la **vetrina** che cresce ai due lati della porta dentro il muro (fra il davanzale e l'architrave) col suo telaio, la tenda |
| `garage` | il vano allargato da 12 a 20 voxel, il telaio di ferro, il cassonetto della serranda sopra |
| `terrace` | due mezze ante a vetri aperte sul terrazzo |
| `stair` | niente: resta la porta della tromba delle scale com'è |

**Un'anta sta sempre aperta accanto al vano, mai dentro**: il passaggio che le facce dei tasselli promettono resta, e il collaudo cammina il
complesso dopo il passo come prima. Nella prova: 1 208 porte vestite, il programma finito ogni volta, un decimo di secondo a complesso in media (0,37 s
un blocco di `neapolis`); il cammino concorda col grafo in tutti e 43. I colori sono quelli che la facciata ha già (le persiane, le modanature, il telaio, l'insegna) più tre comuni (l'ottone,
il ferro, il legno chiaro): un blocco usa già circa 236 delle 255 lettere di un complesso.

**Chi lo scrive** (D3). Il consiglio è la via delle finestre: un programma del kernel per tutte le ambientazioni, e la **tipologia dice il tipo**
di ogni sua porta fra quelli che il programma conosce, come dice `window` fra otto finestre. Il seme lo dice a mano (il portone ad arco con la
cornice di travertino e la serranda in `neapolis`; la porta di assi e il banco sotto l'arco in `aurora`, senza vetro; la porta di ferro e vetro e
la vetrina a riquadri nello steampunk); l'Architetto, che è una specialità dello Scultore, lo scrive con le forme di una tipologia nuova
(`typology.forms`), l'Artista i colori; `proveTypology` misura che la porta si legga sul muro e che ci si passi. Le altre vie (un programma per
ambientazione nel modulo, le ante come modelli della libreria posati come i props) sono nella domanda.

**Le finestre.** Oggi `dressFacades` decide da sé dove stanno, dopo l'onda. Con la planimetria il muro di ogni vano è noto prima: la stessa
regola (gli assi del ritmo della tipologia, mai su una porta) si applica nella planimetria, che così **sa dove sono le finestre** e le corregge
con la funzione: la vetrina per i lati sulla strada di una bottega (oggi una bottega ha le finestre delle case sopra), la finestrella per un bagno,
niente per un garage e un ripostiglio; una camera e un soggiorno hanno sempre un muro sull'aperto. `dressFacades` disegna ciò che legge. La prova
non lo fa: conta solo i muri sull'aperto di ogni stanza (su 192 planimetrie sono ciechi 47 bagni su 277 e 7 ripostigli su 73, ma anche 6 cucine,
un soggiorno e una camera: la regola va scritta).

## 7. Gli sgabuzzini: che cosa diventano

Le celle spariscono, perché la planimetria non posa mai un tassello di corridoio. Restano i locali piccoli veri:

- **Il ripostiglio di un'abitazione**: solo un vano senza un muro sull'aperto, solo in un'abitazione con almeno cinque stanze.
- **Il ripostiglio dell'edificio**: un vano cieco accanto all'androne, uno per edificio; e il retro di una bottega o di una sala grande. In tutto,
  nella prova, i ripostigli sono 7 nei 21 complessi di `neapolis`, uno in `aurora`, nessuno nello steampunk.
- **Il garage**: una parte di uno o due vani del pian terreno che dà su una strada e non ha la scala, secondo la quota dell'ambientazione, al più
  due per edificio; la sua porta è larga 20 voxel. Su 24 semi: 12 nelle villette e 28 nei blocchi di `neapolis`; nessuno sul lotto di un luogo, che
  ha attorno il vicolo e non una strada. In `aurora` e nello steampunk è una rimessa (il carro, la carrozza). Quando la libreria ha un veicolo, il
  garage è il posto dove il kernel lo mette.
- **I locali di un vano solo** (49 su 990 abitazioni nelle planimetrie dei lotti e dei blocchi di `neapolis`: i «bassi» di una colonna che la
  scelta del quartiere stacca dal vicino): la prova ne fa abitazioni, ma un vano non è una casa. Nel gioco sono una bottega, un garage o un
  ripostiglio secondo dove danno: uno ogni due lotti, tre ogni due blocchi.

## 8. La regola 10

- **Sulla planimetria**, prima di ogni voxel (`checkPlan`): dall'aperto si arriva in ogni vano di ogni unità per le porte della planimetria, i
  lati aperti delle stanze, i pianerottoli e le rampe; nessuna unità ha due ingressi. Un seme la cui planimetria lascia fuori un vano passa al
  seguente, come un'onda che non si chiude; e la prova di una massa (`bayErrors`, che oggi chiede solo che una stanza abbia accanto qualcosa) la
  rimanda a chi l'ha scritta con il vano che resta chiuso.
- **Sui voxel**: `proveComplex` com'è, e in più **ogni stanza di ogni piano**, non solo del pian terreno.
- **Un mobile non chiude una porta** (T681 lo corregge già guardando i voxel): con la planimetria le porte sono un dato, e la guardia dell'arredo
  tiene libera la casella di ogni porta e quella davanti, dai due lati, senza cercarle. Le ante sono voxel dell'edificio: l'arredo non ci scrive.
- **Un'anta non chiude un'altra porta**: il passo delle porte non posa un'anta sul pavimento davanti a un'altra porta dello stesso vano (§ 10,
  punto 4). Se il collaudo perde un vano dopo il passo, le porte di quel vano restano nude, come i props (mai un complesso peggiore di prima).
- **Un oggetto non sta davanti a un portone**: il grembiule dei props (`PROP_APRON`) legge le porte della planimetria.

## 9. I complessi di prima

- **`COMPLEX_VERSION` 9**: i voxel di ogni complesso cambiano dentro; le forme tenute di prima (ADR-0108) si rifanno. Fuori cambia
  poco: la massa, le tipologie, i tetti, le finestre sui muri interi restano; cambiano le porte e ciò che la planimetria dice delle finestre.
- **Nessun formato cambia**: la planimetria non si salva, il piano di un luogo dice ancora solo `structures[].complex`, le regole dell'arredo per
  funzione (`InteriorRule.use`) valgono come sono; `ROOM_USES` guadagna `garage` e `hall`. Sale l'incremento del kernel, non il contratto: un
  universo di oggi resta buono.
- **Che cosa si sposta dentro** (la domanda D6): i mobili si rifanno dalle regole a ogni forma; le cose che un viandante ha posato su un
  pavimento e le persone di casa possono trovarsi in un muro, e vanno rimesse sul pavimento libero più vicino del loro vano, una volta, al
  caricamento; il contenuto di un mobile aperto è salvato per origine e chiave (`pieceOrigin`: l'id e l'angolo della scatola), e un mobile che
  cambia posto lo perde se il task non lo porta con sé; un mobile già preso (`FormComp.out`) ricompare al suo posto nuovo.
- **L'alternativa per luogo**: un segno nel piano (`structures[].complex.plan`) lascia i complessi già posati come sono; costa tenere per sempre
  i due modi di tessere.

## 10. Che cosa ha insegnato la prova

1. **Il difetto sono le celle, non i nomi.** Il kernel non chiama ripostiglio nessuna stanza; cambiare `assignRoomUses` non toglierebbe uno
   sgabuzzino. Le celle sono un tassello del set (il corridoio chiuso ai capi) più una massa che lascia strisce e pesi che lo scelgono. La via
   corta, dare anche a `neapolis` e ad `aurora` le stanze strette dello steampunk, porterebbe ai numeri dello steampunk di oggi: un quarto di
   celle invece di metà, ma ancora un lato su due a terra con una porta e un'unità su quattro che si attraversa. Senza qualcuno che decida
   chi abita dove, le porte restano a caso.
2. **Un pianerottolo con una porta sola chiude ciò che ha ai fianchi.** Oggi quei vani restano sigillati e il collaudo non lo dice. Le porte sui
   fianchi li aprono quasi tutti (§ 5.2).
3. **Il pianerottolo è profondo 12 voxel**: una porta sul fianco non sta al centro del lato. O le stanze hanno la porta al capo (la prova), o la
   tromba delle scale si ridisegna col pianerottolo profondo un vano.
4. **Un'anta aperta può chiudere la porta accanto.** In due lotti di `aurora` l'anta della porta di casa, aperta nel soggiorno, stava sul
   pavimento davanti alla porta della camera: il cammino non arrivava più in due vani. Ogni porta ha un **grembiule** (mezzo vano davanti al suo
   vuoto, dai due lati) dove nessun'altra anta sta: con questa regola il cammino passa in tutti i complessi.
5. **Un carretto davanti a un portone.** Tessendo coi voxel dei props del set, un edificio intero dello steampunk (20 vani) non si raggiungeva:
   un oggetto della strada stava davanti al suo portone. Nel gioco i props si posano a posteriori con un grembiule davanti ai lati aperti (ADR-0327); la
   planimetria gli dà le porte.
6. **Il grafo delle facce è più severo del cammino all'aperto**: le facce di un tassello di cortile vedono ancora i voxel del suo oggetto (che
   non si disegna più), e il grafo dice chiuso dove il corpo passa. Non è un errore del complesso (il collaudo li conta a parte), ma è una misura
   da non usare per dire «non raggiunto».
7. **Le masse che la planimetria non serve.** Su 24 semi restano 15 vani su 864 nei lotti di `neapolis` e 33 su 5 823 nei blocchi: un piano alto
   accanto alle sole rampe della scala, un edificio di una colonna chiuso fra altri. È un difetto della massa, che oggi passa: la prova di una
   massa deve leggere la planimetria, e le masse del seme vanno riparate.
8. **Abitazioni troppo grandi e troppo piccole.** Un piano largo con una scala sola dà abitazioni fino a 23 vani e 11 stanze: oltre una
   misura serve il **ballatoio**, un corridoio comune dal pianerottolo (una stanza larga un vano, coi capi aperti). E un vano solo non è una casa
   (§ 7).
9. **Nessun terrazzo di un appartamento.** La planimetria sa darlo (la porta `terrace` verso il terrazzo accanto, allo stesso livello, dello
   stesso edificio) ma in 43 complessi e 192 planimetrie non è successo mai: le masse non fanno arretramenti. Serve l'attico (D7).
10. **Soppalchi e scale interne spariscono**, se la planimetria non li posa: oggi li sceglie l'onda. Vanno nella planimetria come abitazioni su
    due piani (P5), prima che l'autore veda i complessi nuovi.
11. **La tenda e la cornice si contendono lo stesso posto.** La tenda di una bottega è entrata solo dove la facciata non aveva già un
    marcapiano o una cornice; la targa, la cornice del portone e l'insegna sono dello stesso foglio. Il passo delle porte e quello delle facciate
    devono leggere la stessa planimetria, e conviene siano un passo solo.
12. **La planimetria non costa.** Millisecondi; il complesso intero costa come oggi, e l'onda con le maschere strette si è chiusa al primo
    tentativo in tutti e 43.

## 11. La catena (da approvare)

| | task | provider · sforzo · stima | dipende da |
|---|---|---|---|
| P1 | **La planimetria nel kernel**: `src/kernel/complexplan.ts` (`planOf`: unità, stanze, porte col tipo, lati, terrazzi, finestre), le premesse nel modulo e il campo della tipologia (D2), `checkPlan`; nella forma accanto alla distinta (`ComplexInfo.plan`); le regole che la prova ha trovato (niente abitazioni di un vano, il ballatoio oltre una misura, soggiorno e camera con un muro sull'aperto); la prova di una massa con la planimetria e le masse del seme riparate; test su molti semi dei tre moduli. Nessun voxel cambia ancora | claude · high · 4 % | D1, D2 |
| P2 | **Il set veste la planimetria**: le stanze a pareti e la tromba delle scale con le porte sui fianchi nei tre set del seme (`tools/bricks/`), `cellMasks` dalla planimetria, le celle fuori dai complessi, stanze e funzioni della planimetria nella distinta, il collaudo su ogni piano, il grembiule dei props davanti alle porte, il nucleo che scende nel sottosuolo con le sue varianti; `COMPLEX_VERSION` 9 e la versione del kernel; i complessi già visti (D6); verifica nel browser (salire in un appartamento, entrare in una bottega, in `neapolis`, `aurora` e orichalcum) | fable · max · 8 % | P1, D6 |
| P3 | **Le porte e le finestre dalla planimetria**: il passo delle porte col suo programma, i tipi per tipologia (D3) nei tre moduli del seme, le finestre lette dalla planimetria (la vetrina, il bagno, niente su garage e ripostigli), tenda e insegna nello stesso foglio delle facciate, le porte nude dove il collaudo perde un vano; verifica nel browser | claude · high · 5 % | P2, D3, D4 |
| P4 | **L'arredo sulla planimetria**: lo Scenografo e le regole del kernel per unità, le funzioni nuove (`garage`, `hall`, il ripostiglio dell'edificio), la guardia di T681 dalle porte della planimetria, niente mobile davanti a una finestra, un veicolo della libreria nel garage (D5); verifica nel browser | claude · high · 3 % | P2, T681, T682 |
| P5 | **Le abitazioni su due piani**: il soppalco e la scala interna del set posati dalla planimetria (un'abitazione prende i vani sopra), le case intere di D2, i piani alti che il pianerottolo non raggiunge; esce insieme a P2 | claude · extra · 4 % | P2, D2 |
| P6 | **L'Architetto e la planimetria**: i campi nuovi della tipologia nello schema di `typology.forms` e nei prompt, `proveTypology` e `proveMassing` con la planimetria, il campione dei modelli locali; l'attico nelle masse del seme (D7) | claude · high · 3 % | P1, P3, D7 |

L'ordine: P1 → P2 con P5 → P3, P4 e P6. In tutto circa il **27 %** più quattro verifiche nel browser. Le porte che si aprono (D4 B) sono un task
a sé, dopo.

## 12. I nomi proposti

| nome | inglese nel codice | che cosa |
|---|---|---|
| planimetria | `plan` (`ComplexPlan`, `planOf`) | ciò che il kernel decide del dentro di un complesso prima dell'onda: unità, stanze, porte, lati, terrazzi, finestre |
| unità | `unit` | i vani di un piano con un solo ingresso: un'abitazione, una bottega, le parti comuni |
| parti comuni | `common` | ciò che è di tutti in un edificio: l'androne, il pianerottolo, il terrazzo del torrino |
| androne | `hall` (la funzione della stanza comune) | i vani dal portone alla scala |
| porta di casa | `front` | l'ingresso di un'abitazione |
| portone | `main` (il tipo della porta; nel set è il tassello `ingresso`) | l'ingresso di un edificio dalla strada |
| stanza a pareti | `walled room` (`roomBrick`) | un vano di stanza detto dai suoi quattro lati |
| grembiule di una porta | `apron` (come `PROP_APRON`) | il pavimento davanti a un vuoto, dai due lati, dove niente sta |
| cella di corridoio | — (solo nello studio) | un vano di un tassello `corridor` di oggi |

(«Vano», «tassello», «massa», «tipologia», «distinta» sono già nel glossario.)

## 13. Che cosa non è provato

- **Nel gioco e nel browser**: niente; nessun complesso sulla planimetria è stato camminato da un viandante né arredato.
- **Il sottosuolo**: la prova tesse senza (`under: false`); il nucleo che scende in cantina sostituisce il segmento del pian terreno, e con le
  varianti dei fianchi va rifatto.
- **Le stanze come tasselli veri**: i vani a pareti sono composti in TypeScript dai muri del set, non scritti come programmi del modulo né
  collaudati uno per uno (`walkBrick`); le porte al capo e le varianti del nucleo anche.
- **Soppalchi, scale interne, case intere**: la planimetria della prova non li posa; un piano alto senza scala resta chiuso.
- **Le finestre nella planimetria**: restano del passo delle facciate com'è; la vetrina è solo quella del vano della porta.
- **L'arredo**: nessun complesso sulla planimetria è stato arredato; quanti mobili entrano in un'abitazione di 2-5 vani è di T682.
- **Le ante in un mondo vero**: stanno accanto al vuoto e il cammino passa, ma un'anta lunga 12 voxel dentro una stanza non è stata vista a
  schermo, né contro i mobili.
- **Le tipologie del Concilio**: nessuna tipologia scritta dall'Architetto è stata provata con una planimetria; i tipi delle porte per tipologia
  sono solo proposti.
- **Le stazioni del vuoto** (la massa `station`): fuori dalla prova.
