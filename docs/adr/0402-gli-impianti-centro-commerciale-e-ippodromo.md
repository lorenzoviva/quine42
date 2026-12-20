# ADR-0402 — Gli impianti: la voce `precinct`, il foglio dei suoi luoghi, la sede interna, i lotti coi ruoli; il centro commerciale di neapolis e l'ippodromo di aurora

Data: 2026-12-20 · Stato: accettato (task T742 del backlog, tappa C20 della catena delle scale) · Completa: ADR-0390 (le reti sui confini, il
foglio del distretto), ADR-0396 (la sede nei luoghi, la firma, il distretto), ADR-0351 (le promesse: la terra libera, la regione riservata),
ADR-0297, ADR-0386 e ADR-0391 (il complesso, la planimetria a programmi, il set che la veste), ADR-0206 (i blocchi), ADR-0250 (regola 10)

## Contesto

Lo studio di T696 ([`docs/design/catena-delle-scale.md`](../design/catena-delle-scale.md) § 4.7, la riga C20 del § 8.2) chiede gli
**edifici grandi e speciali**: né un blocco né una rete, ma un **impianto**, un pezzo di distretto con un programma suo. L'autore ha scelto
(15/12, D4 A di [`domande/T696.md`](../pipeline/domande/T696.md)) la voce «impianto» e due esempi scritti a mano nel seme: il **centro
commerciale** di `neapolis` nella sua regione «Centro Commerciale Il Girasole» (già sulla carta della run 4, ancora vuota) e l'**ippodromo**
di `aurora`; l'aeroporto aspetta il volo (un aereo che non vola contraddirebbe la regola 10). Gli altri li scrive il Concilio quando un mondo
li chiede (non in questo task).

## Decisione

1. **La voce** (`src/kernel/precinct.ts`, `precincts` di un modulo dati, `PrecinctSpec`): l'id, il nome con l'articolo («l’ippodromo»), il
   nome della sua regione sulla carta (`place`), il concetto, l'ambientazione per cui è (`setting`), le parole con cui una regione dell'atlante
   la dice (`names`), l'**impronta** in luoghi (da 1 × 1 a 4 × 4), il **programma** sul foglio dei suoi luoghi (`precincts/<id>.xml`), la
   **parte** di ogni lettera che il programma lascia su un luogo (`complex` un complesso del modulo dei complessi, per massa; `lot` un lotto
   vestito dalla libreria: un modello per id, se no una struttura del suo ruolo; `yard` un piazzale lastricato col suo terreno e, se lo dice
   (`rides`), i mezzi del mondo che vi si muovono parcheggiati, come in un luogo abitato composto; `open` la terra com'è), la **sede interna** (le lettere dei luoghi e dei confini per cui passa, una sezione simmetrica di fasce, il raggio delle
   curve), le **premesse** (un anello lungo almeno tante caselle, tanti lotti), il **servizio** (il modulo di ciò che corre, quanti, quanto
   veloci, ogni quanto una corsa, quanti giri), gli ambienti preferiti. Il validatore lo vuole in un modulo dati (`precinctErrors`); chi legge
   i file prende solo le voci che reggono e il cui programma si compila (`readPrecincts`); la prova (`provePrecinct`) esegue il programma su
   sei semi e vuole le premesse.
2. **Il foglio dei suoi luoghi** (`precinctSheet`): la maglia doppia del foglio del distretto (ADR-0390) alla misura dell'impronta: una cella
   un luogo (`P`), fra due luoghi la cella del loro confine (`B`), dove ne toccano quattro la cella dell'angolo (`C`), il bordo dell'impianto
   (`E`), fuori (`X`). Il programma decide i luoghi, i confini e gli angoli dentro; il kernel lo esegue col seme del mondo e del luogo
   dell'impianto, a scalini (`runPrecinct`, i tentativi del foglio), e lo legge (`readErrors`): ogni luogo con una lettera della voce, un
   complesso su un quadrato di luoghi grande quanto il suolo della sua massa (1 un lotto, 2 × 2 un blocco), i confini della sede fra due suoi
   luoghi, con `ring` un anello solo. Dove nessun seme regge l'impianto non si posa (il dettaglio non si genera).
3. **La sede interna con la primitiva delle reti**: passa per il **mezzo dei luoghi** che prende e attraversa i confini fra loro (il duale
   della sede delle reti, che sta sui confini); dove gira, su un arco del raggio della voce attorno all'angolo del luogo dentro la curva
   (`seatLines`). Si posa come i **corsi del campo** delle reti (`FieldStrand` di `netseat.ts`, ora col terreno della fascia, `tile`): un
   corso ogni anello della sezione dall'esterno, piano alla **quota dell'impianto** (la mediana del rilievo sulla sua impronta), un fronte su
   ogni lato che attraversa, alla metà del lato, uguale per i due luoghi del confine (`seatField`). Così valgono le garanzie delle sedi: le
   caselle sono del kernel prima del luogo, appuntate alla quota, il varco del lato sulla sede, niente vi si posa (le regole dei posti di una
   rete non valgono su una sede interna).
4. **I lotti coi ruoli** (`lotOf`): il rettangolo più grande che la sede lascia in un luogo, a una casella da lei e dal bordo (chi cammina ne
   raggiunge il fronte, regola 10), dalla parte di fuori dell'impianto a parità; ciò che ci sta guarda la sede (`turn`, i quarti di giro).
   Il kernel lo riserva come il lotto di un blocco (le caselle non si camminano, il bordo sì, piano alla quota dell'impianto: `Chunk.blockLot`)
   e ci mette il modello che la voce dice per id dove la libreria lo ha (`PlanStructure.model`), se no il concetto (il fantasma del lotto,
   finché lo Scultore non lo scrive). Un modello d'impianto non si chiama `struttura-…`: il compositore non lo riusa su un lotto qualunque.
5. **Si posa come una promessa** (ADR-0351): una volta a sessione, prima del primo luogo che si pone (`preparePrecincts` all'inizio di
   `develop`), ogni voce dell'**ambientazione detta dall'universo** (`universe.json → setting`: il mondo del seme non ne ha, e non cambia) non
   ancora legata va in una **regione dell'atlante che la dice** (`regionSays`: nessuno è il suo master, l'impronta attorno al centro dentro la
   regione, mai vista, sulla terra), se no sulla **terra libera** oltre l'esplorato (`freeLand`), con una regione sua riservata
   (`precinct-<id>`). La terra: in ogni luogo al più un quarto d'acqua o di roccia, niente vuoto, il rilievo dell'impronta entro
   `PRECINCT_RISE` (12 livelli), e una sede ad anello mai sull'acqua né sulla roccia (`precinctDry`). Il registro `world/precincts.json`
   (`PrecinctBound`: l'id, l'angolo, la misura, la regione) lo scrive e lo committa solo il kernel; non esce ai client (regola 8f).
6. **Tutti i suoi luoghi insieme** (`composePrecinct`, `precinctPlans`): dal primo luogo chiesto, uno alla volta un impianto, come un blocco
   del distretto; ogni piano ha il **segno dell'impianto** (`ChunkPlan.precinct`, `PlanPrecinct`: l'id, l'angolo, la lettera, i corsi della
   sua sede come testi coi fronti, il lotto con la quota e il giro, il terreno del piazzale, i lati dentro l'impianto) e si posa da lui: **ciò
   che è scritto vince**, qualunque cosa dica poi la voce. Nessun programma d'ambiente gira su un luogo d'impianto; un piazzale è lastricato
   come una piazza (anche sui confini dentro l'impianto); un complesso sta sul blocco dei suoi luoghi col suo primo luogo che lo porta (come un
   blocco del distretto). Le firme delle reti tengono i lati di fuori e svuotano quelli dentro (`innerCleared`). Un impianto di cui un luogo è
   già scritto, o il cui programma non regge, non si posa in quella sessione: i suoi luoghi si compongono come gli altri. Né un blocco del
   distretto né un blocco gargantuesco prendono un suo luogo.
7. **Il servizio** (`serviceTick`, `servicePoints`): finché un luogo dell'impianto posato è caricato, i corridori del servizio (i cavalli,
   `npc.cavallo` del seme) stanno sulla sede dove dice il **tempo del mondo**: una corsa ogni `every` secondi di `laps` giri, a passi un po'
   diversi per seme, ognuno nella sua corsia della fascia su cui corre, con la tinta sua dove il modello ne ha una (la gualdrappa); fra due
   corse fermi alla partenza. Una funzione dell'ora sola, uguale su ogni macchina (in molti il server muove, lo specchio mostra); cose del
   luogo che il kernel mette e toglie (l'origine dal primo luogo dell'impianto), che nessuno monta (una corsa non si ruba). **Non sono
   individui**: il modulo del cavallo non ha persona (con la persona i modelli locali ne facevano un pastore con la famiglia, e online
   sarebbero state chiamate del Narratore); il componente `service` li fa figure per il renderer, che ne muove le zampe.
8. **Il seme** (`universe/modules/world.precincts/`): l'**ippodromo** di `aurora` (3 × 3 luoghi: il prato in mezzo, la pista di sabbia per
   gli otto luoghi attorno, larga quattro con un ciglio d'erba per parte, curve di mezzo luogo, 128 caselle di giro; la tribuna sul rettilineo
   a sud, le scuderie su quello a nord, l'erba ovunque; quattro cavalli, due giri ogni due minuti del mondo) e il **centro commerciale** di
   `neapolis` (2 × 3 luoghi: il complesso della galleria sul blocco di 2 × 2 a nord, il piazzale d'asfalto della sosta a sud coi mezzi del
   mondo parcheggiati). I modelli del
   seme `impianto-tribuna`, `impianto-scuderia`, `cavallo`. Il centro commerciale è un complesso del set di neapolis (la massa `galleria`, di
   peso 0, la tipologia `centro-commerciale`, i programmi dei piani della galleria e i tipi di unità dei negozi della galleria, della sala e
   dei bagni: i dettagli in [`strutture-modulari.md`](../architettura/strutture-modulari.md)), che un universo di prima col modulo riscritto
   riceve dal seme (`mergePlans`: le masse di peso 0 che gli mancano con le tipologie che le vestono da sole; i sorteggi di prima restano).

## Alternative scartate

- **La pista sulla primitiva delle sedi sui confini**, un anello attorno al luogo di mezzo: un cerchio di diciotto caselle di diametro in un
  impianto di cinquantaquattro, con le curve che tagliano il prato; la pista per il mezzo dei luoghi è lunga 128 caselle e lascia il prato
  intero. La stessa primitiva, sul campo.
- **Le tribune e le scuderie come complessi** (lo studio diceva «le scuderie come tipo di unità»): un complesso ha bisogno di un blocco di
  1 × 1 o 2 × 2 col suo lotto quadrato in mezzo, e la pista passa per il mezzo dei luoghi; un modello della libreria su un lotto qualunque
  basta, e un mondo che ne scolpisce uno suo lo mette lì.
- **Un impianto che sostituisce i luoghi già visti**: la terra vista non cambia (le promesse, ADR-0351); un impianto si posa solo sulla
  terra di nessuno.
- **Gli impianti anche nel mondo del seme e in ogni universo dal tema**: cambierebbe i mondi di ogni test e ogni Valmora; vale solo dove
  l'universo dice la sua ambientazione.

## Conseguenze

- Kernel 0.14.24 (`Z`): campi nuovi e facoltativi (`ChunkPlan.precinct`, `PlanStructure.model`, `FieldStrand.tile`, `precincts` nel
  manifest), un file nuovo dell'universo (`world/precincts.json`, già ammesso sotto `world/`), un modulo dati del seme; nessuna migrazione.
- Un universo con l'ambientazione detta prende i suoi impianti alla prima apertura con questo kernel: una regione in più sulla carta (o la
  sua), un commit del kernel.
- Sul filo: il componente `service` (l'id della voce e l'indice del corridore) fra le parti che escono ai client (`ENTITY_PARTS`), perché
  lo specchio ne muova le zampe; il lotto d'impianto esce come quello di un blocco (`ChunkView.block`), le quote della pista come quelle
  delle sedi (`pins`).
- Sicurezza: nessuna superficie nuova (nessuna rotta, nessuna API Lua; il registro non esce ai client, il componente `service` dice solo
  l'id pubblico di una voce e un indice; un programma di voce gira nei tetti del foglio).
- Non fatto: il Concilio che scrive un impianto quando un mondo lo chiede (il genere del direttore, l'incarico del Referente), l'aeroporto, i
  la gente nei negozi della galleria, le persone sulla tribuna.
