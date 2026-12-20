# ADR-0399 — I posti delle sedi: l'arredo sul bordo del marciapiede, i cartelli coi nomi delle vie e delle linee, la sosta, i passi carrai

Data: 2026-12-20 · Stato: accettato (task T731 del backlog, tappa C9 della catena delle scale) · Completa: ADR-0390 (le reti sui confini,
`SpotRule`), ADR-0396 (la sede nei luoghi), ADR-0346 (la riserva dei nomi), ADR-0327 (i props a posteriori: «niente» fra le scelte),
ADR-0363 (la via libera accanto a un prop), ADR-0391 (la planimetria: i box auto), ADR-0397 (i posti della riva)

## Contesto

Dopo la sede nei luoghi (ADR-0396) le vie di un mondo con le reti erano nude: niente lampioni, niente cartelli, niente mezzi in sosta, e gli
oggetti dell'anello di un complesso che dà su una via sparivano coi suoi vani. Lo studio di T696 ([`docs/design/catena-delle-scale.md`](../design/catena-delle-scale.md)
§ 6.2, riga C9 del § 8.2) e quello di T679 ([`docs/design/reti-su-piu-blocchi.md`](../design/reti-su-piu-blocchi.md) § 5.6) chiedono i
**posti**: punti della sede dove il kernel posa una cosa della libreria, con tre garanzie che sono del kernel e non di chi scrive l'universo.
Con il marciapiede di due caselle (la sezione raddoppiata dall'autore) la regola diventa semplice: la casella verso la carreggiata è
dell'arredo, quella verso il muro di chi cammina.

## Decisione

1. **I posti nascono dalla geometria** (`src/kernel/netspots.ts`, `seatSpots`, puro): sulla sede di superficie di un luogo
   (`SeatGround`, che ora dice di ogni casella la fascia, il nodo e la rete) un posto è
   - `kerb` (e `platform`): la casella di un marciapiede (di una banchina) che ha la carreggiata, il binario o la sosta da un lato **e il
     marciapiede dietro**: solo sui marciapiedi di due caselle; quello di una non prende niente;
   - `corner`: la casella interna del marciapiede nel quadrato di un nodo, con la carreggiata su due lati ad angolo retto;
   - `verge` e `trackside`: il ciglio accanto alla carreggiata o al binario;
   - `parking`: la fascia di sosta (nuovo valore dell'asse chiuso `SPOT_PLACES`, accanto ai sette di ADR-0390).
   Lungo una fascia un posto viene **ogni `every` caselle contate sulla coordinata del mondo**, con lo scarto dal seme, il marciapiede di
   fronte a mezzo passo: una fila di lampioni continua oltre il bordo di un luogo. Una regola prende il posto della prima regola della sua
   rete che lo vuole (`net.spots`); un tipo che non ne dice ha quelle del kernel (`DEFAULT_SPOTS`: il cartello negli angoli, il lampione e
   l'arredo sul bordo, i mezzi nella sosta, il cartello della linea accanto al binario).
2. **Le tre garanzie**:
   - **mai in carreggiata, sul binario, su un ponte, né davanti a una porta, a un varco, a uno sbocco o a un passo carraio** (`fronting`):
     dritto fuori da ogni porta dei lotti, varco, guado, via del luogo che sbuca sulla sede (entro `FRONT_REACH` caselle) la sede incontrata
     resta sgombra per tutta la sua profondità, con le caselle accanto;
   - **un corpo e mezzo libero** (`SPOT_FREE`, 1,05 caselle: una persona del mondo e mezza): sul bordo di un marciapiede di due entra solo
     una cosa che sta in una casella, che si ferma dove la posano (né persona né mezzo) e il cui corpo è al più `SPOT_RADIUS` (0,475), posata
     appoggiata al cordolo (`spotPoint`); la casella dietro è sempre vuota;
   - **ogni cosa ha la sua origine** (`<luogo>#k<n>`): presa o rotta resta presa o rotta, come le cose di un piano.
3. **Ciò che sta su un posto è scritto nel piano** (`ChunkPlan.spots`, `PlanSpot`): la prima volta che il kernel posa un luogo con una sede
   (`placeSpots` in `applyPlan`, qualunque via abbia fatto il piano: composto, di un blocco, riempitivo) sceglie col seme e scrive; dopo lo
   rilegge senza fidarsi (`readPlanSpots`). Un cambio della libreria non sposta niente di ciò che è stato visto. Su ogni posto: **niente**
   per una quota fissa (`SPOT_NOTHING`, ADR-0327), altrimenti ciò che il nome del posto chiede (`spotWhat`):
   - **i cartelli** (`*.sign`): una cosa che si legge fatta per quel posto, se no il cartello del seme (`Kernel.SIGN_MODULE`), col **nome
     della via** (`road.sign`) o della **linea** (`line.sign`) scritto come un'insegna (`SignComp`): «Leggi» lo dice senza chiamate. Ad un
     angolo i nomi delle due vie. Senza un nome nella riserva il cartello non si posa;
   - **i mezzi** (`parking`, `*.parking`): un mezzo di terra della libreria fatto per quel posto, se no uno dei mezzi di terra del Concilio
     che il luogo regge, al suo ormeggio (`placeVehicle`) nella fascia di sosta;
   - **le cose**: un modulo fatto per quel posto (il campo nuovo del manifest **`spot`**, da 1 a 4 nomi, solo per le entità, col suo
     `weight`), se no il **prop dell'ambientazione** del suo genere (`road.lamp` → `prop-<ambientazione>-lamp`, se la libreria lo ha e
     sta in una casella: una cosa del kernel col suo modello, il suo nome e un corpo di palo), se no, per l'arredo senza genere
     (`*.furniture`), una cosa della libreria la cui regola di comparsa dice il marciapiede. Ciò che non lascia il corpo e mezzo non c'è.
4. **I nomi delle vie e delle linee** sono due generi nuovi della riserva (`road`, `line` in `NAME_KINDS`; il Cartografo li scrive alla
   Genesi coi nomi dei luoghi, `namesWanted`). Una via è una linea del reticolo di una rete nella regione del luogo che dà il nome al suo
   confine (fuori dalle regioni, nella sua contrada): la chiave `road:<rete>:<x|y><n>:<regione>`; una linea `line:<rete>:<x|y><n>`. Il primo
   luogo che la posa tira un nome libero (della regione, poi dei comuni; una linea qualunque) e lo segna lì (`at`): ogni cartello lungo la
   via dice lo stesso nome, qualunque luogo si posi dopo.
5. **I passi carrai e le porte dei complessi** (`complexFronts`, quando la forma del complesso è pronta): dritto fuori da ogni porta di
   strada del pian terreno (dell'edificio, di casa, di bottega, del box) la sede incontrata resta sgombra (le cose dei posti lì se ne vanno,
   non prese); davanti a un **box** il cordolo si abbassa: le caselle del marciapiede prendono il terreno della carreggiata. È ricavato dalla
   forma ogni volta che è pronta (la forma è del seme: la stessa a ogni caricamento), mai salvato.
6. **I posti della riva sono posti delle sedi** (T761, integrando ADR-0397): il mulino, il lavatoio e il pontile che `bankSpots` trova
   (`SeatGround.spots`) diventano posti come gli altri (`bankSeatSpots`, `SPOT_PLACES` con `parking` e i tre della riva), con le stesse
   garanzie: appoggiati verso l'acqua che guardano, mai su un ponte né davanti a una porta, solo dove la casella dietro è della sede e si
   cammina. Vengono prima di quelli del marciapiede e ciò che vi sta finisce in `ChunkPlan.spots` come il resto; una cosa su un posto della
   riva toglie i posti del marciapiede dalla sua casella e dalle quattro accanto, così chi cammina la riva passa.
7. Lua li legge con `world.net_spots` di ADR-0398 (T762): oltre ai posti della riva, i posti del marciapiede dove il piano ha messo una cosa,
   col posto della regola della loro rete e il lato verso cui la cosa si appoggia, in copia ed entro lo stesso raggio.
8. Il kernel sale a **0.14.21** (0.14.19 è di ADR-0397, 0.14.20 di ADR-0398): il contratto non cambia (un piano senza `spots` è di prima e la prende la prima
   volta che si posa con una sede; un universo senza tipi di rete non ne ha).

## Conseguenze

- `neapolis` con le sue reti ha i lampioni del suo set lungo i marciapiedi, la cabina dove la libreria la mette sul marciapiede, i cartelli
  coi nomi delle vie negli angoli, i mezzi in sosta sui viali; l'edicola e la panchina della run 4 (corpo di 0,5) non entrano sul bordo di
  un marciapiede di due: le scriverà più strette, o fatte per un posto, l'arricchimento.
- La chiave di una via è per regione (o contrada): una via lunga che passa da una regione all'altra cambia nome al confine. Il nome che
  prende dipende da quale luogo la posa per primo (come il nome di un luogo): la posizione dei posti e ciò che vi sta no.
- I passi carrai cambiano le caselle di un luogo quando la forma del complesso arriva: non sono nel piano.
- Restano fuori: le regole dei posti scritte dalla Genesi delle reti (C10), i posti `wall` e `pole` (gallerie e sostegni, C12, C18), le
  fermate e le stazioni (C15-C17), gli oggetti dell'anello di un complesso come posti, le luci dei lampioni.
