# ADR-0403 — Le reti sulla terra già vista: la scala senza demolizioni, i cantieri, il rientro sicuro

Data: 2026-12-22 · Stato: accettato (task T733 del backlog, tappa C11 della catena delle scale) · Completa: ADR-0390 (le reti sui confini),
ADR-0396 (la sede nei luoghi: la firma, i luoghi di prima), ADR-0398 (i tipi a mondo acceso), ADR-0400 (le opere: la quarta via),
ADR-0391 (il rientro sicuro), ADR-0250 (regola 10)

## Contesto

Un universo che riceve i suoi tipi di rete dopo che i suoi luoghi sono stati visti (`--rigenera reti`, il master, la libreria) fin qui
li teneva fuori: i luoghi pianificati prima delle reti stavano in `world/nets.json → before`, i loro confini erano «tenuti» e le linee del
mondo giravano attorno o si fermavano al nodo prima (ADR-0396). L'autore (D3 di T679) ha chiesto di più e ha detto come: dove il posto è
libero la rete si adatta alla terra già vista; niente spezzoni a caso, niente sovrascritture; «nella realtà andrebbero sostituite,
gradualmente, con una serie di cantieri»; e chi esce dal gioco e rientra con il terreno cambiato sotto i piedi deve ritrovarsi in un posto
sicuro. Lo studio di T696 ([`docs/design/catena-delle-scale.md`](../design/catena-delle-scale.md) § 7) propone la **scala delle cinque
vie** e misura che basta; l'autore ha scelto **D1 A**: la scala coi cantieri, **senza demolire mai**.

## Decisione

1. **Il rilievo della terra vista** (`landOf`, `netsite.ts`; `Kernel.landSurvey`). Quando un universo riceve i suoi tipi di rete il kernel,
   con l'elenco dei luoghi di prima, **rileva** una volta il suolo di ognuno e lo scrive (`world/nets.json → land`: una casella un bit). È
   libero il suolo aperto che si cammina e ciò che vi cresce; **mai** un muro, un pavimento, una porta, una roccia, un lotto, la scatola
   di una struttura, un molo o un guado, un dirupo (due caselle aperte oltre il gradino), né **ciò che un viandante ha cambiato**: ogni
   modifica dopo il layout (`edits`, `digs`, l'acqua scorsa, la copertura fatta cosa: `touchedTiles`), una casa di un'impresa, una cosa
   spostata e posata, un veicolo. Il piano non dice chi ha scritto una modifica: contano tutte. Un'acqua che si nuota è libera dove il
   suolo della sua casella non sta sotto il pelo (un ponte basso vi resta al pelo che l'acqua aveva).
2. **La scala vive nel grafo** (`worldnet.ts`). La sorgente dice la **stanza** di un confine (`NetSource.room`: le caselle libere di
   traverso sul lato più stretto, il minimo lungo il confine) e il quadrato libero dei quattro luoghi attorno a un angolo
   (`NetSource.corner`). Per ogni tratta, in ordine: **posare** (la sezione intera dove la sua metà ci sta, e i quadrati dei suoi nodi);
   **stringere** (la sezione stretta del tipo, `narrowOf`: quella che dice, o le sue fasce dimezzate senza cigli né sosta; per tutta la
   tratta, da nodo a nodo); **girare** (i tracciati fino a `DETOUR_PLACES`, 3 luoghi, oltre il rettangolo dei due nodi, interi e poi
   stretti); altrimenti il **capolinea** (la tratta non c'è, `held`: la linea finisce al nodo prima). Per la griglia ogni confine è una
   tratta: intera, stretta o niente. **Mai una demolizione**: ciò che non è libero non si tocca, e nessuno sposta un edificio.
3. **Sulla terra vista la sede sta sul suolo com'è** (`laid`, il decimo valore di `WORKS`): nessuna terra mossa, nessuna quota sua. Le
   caselle posate non si appuntano (`seatGround`), e nei luoghi rivisti nemmeno i ponti: così **nessun lotto si muove**. Dove la terra
   vista comincia o finisce lungo una tratta c'è un punto fermo alla quota del suolo: un tronco è tutto visto o tutto nuovo.
4. **La revisione del piano** (`ChunkPlan.works`, `PlanWorks`): i testi delle sedi dei lati e dei nodi degli angoli che i cantieri posano
   sul luogo (come la firma `nets`), e per ogni cantiere quali lati e angoli sono suoi, quando è cominciato e la fase raggiunta lì. Il
   luogo **non si ricompone**: il programma dell'ambiente gira come sempre, senza la sede; le caselle del cantiere si posano sopra il
   layout e **sotto** ciò che è stato scritto dopo (una modifica di un viandante vince sempre), solo dove il rilievo le dà libere.
5. **Il cantiere è un'impresa del mondo a fasi** (`sitePlace`): deciso (niente a terra); le **transenne** (la fascia recintata, coi
   varchi dove passava una via del luogo, davanti alle porte e ogni `SITE_GAP` caselle del mondo: se chiudessero qualcosa, niente
   transenne); il **fondo** (ciò che cresce diventa terra nuda); la **sede** (i terreni delle fasce, i ponti bassi sull'acqua); l'**arredo**
   (le transenne se ne vanno, i posti si arredano). Una fase dura un giorno del mondo (`stageAt`); un luogo lasciato torna alla fase che
   l'orologio gli dà. Le transenne sono dati del luogo (`Chunk.site`), un muro a terra, disegnate dal terreno; ai client con
   `ChunkView.site`. Il ritmo del mondo in pausa ferma decisioni e fasi.
6. **Una tratta intera in un commit** (regola 6): i piani di tutti i luoghi visti che un cantiere tocca prendono la revisione insieme, e
   il mondo tiene il cantiere (`world/nets.json → works`): `R` torna a prima della tratta intera. La decisione la prende il mondo, mai un
   client, nelle pause (`pumpWorks`), leggendo il suolo poco alla volta.
7. **In molti la fase aspetta** (`advanceWorks`): le caselle di un luogo non cambiano mentre un viandante sta sulla sua fascia.
8. **Il rientro sicuro sul luogo rivisto** (`safeReturnWanderer`): il salvataggio di un viandante dice quando (`WandererState.at`); chi
   torna in un luogo rivisto dopo, e non sta sulla sua rete fuori dai cantieri, va sulla casella più vicina della rete del luogo (regola
   10) fuori dai cantieri. Si chiede quando il luogo è posato con la sua rete, e all'ingresso se è già posato.
9. **Ciò che sta sulla fascia**: le cose solide del piano si spostano sulla casella della rete più vicina fuori dalla fascia; mai ciò
   che un viandante ha spostato (teneva la sua casella nel rilievo).

## Conseguenze

- `KERNEL_VERSION` 0.14.25: stesso contratto. Un universo senza luoghi di prima non cambia; uno di prima delle reti cambia solo dove un
  cantiere arriva, e solo sulle caselle libere. `world/nets.json` di prima (senza `land`) è rilevato alla prima apertura.
- I luoghi nuovi accanto alla terra vista firmano ciò che la scala vi posa (non più un lato vuoto): la via continua oltre il bordo.
- Misurato su una copia di `sidera` della run 4 (107 luoghi, 75 strutture; `lab/scripts/reti-terra-vista.ts`): suolo libero 86 %, 19
  cantieri (11 tratte della maestra, 8 confini di via), 15 stretti e 1 per un giro, 66 luoghi rivisti, 1888 caselle di via, **nessuna
  struttura toccata, nessun livello cambiato fuori dalle fasce, nessun luogo staccato**.
- Test: `tests/reti-terra-vista.test.ts` (il rilievo, la scala nel grafo, la revisione, le fasi e le transenne), `tests/reti-cantieri.test.ts`
  (una città vista prima delle reti fase per fase, l'attesa in molti, il rientro sicuro, il criterio 13).

## Che cosa resta

- **La quarta via** (sopra o sotto) resta spenta: uno scavo sotto un luogo visto appunterebbe il terreno sopra e muoverebbe i lotti.
- Solo la terra vista **prima delle reti**: un tipo aggiunto dopo non entra nei luoghi nati con le reti di allora (criterio 11).
- Le tratte chieste da Lua (`world.net_ask`) restano tenute e non tracciate.
- Un ponte basso sulla terra vista ferma le barche; i posti di un luogo rivisto si arredano solo quando tutti i suoi cantieri sono finiti.
- Sulla terra vista non si divide una sede (la via col tram), non si scava un canale, e una rete col raggio vi gira solo dove il luogo
  dentro la curva lascia il suo raggio.
