# La catena delle scale: reti su più blocchi e planimetria in un processo solo, dalle carte del mondo alla segnaletica (T696)

Data: 2026-12-06 · Richiesta: l'autore, 6/12, rispondendo alle domande di T679 e di T680 (le sue parole per intero in
[`domande/T679.md`](../pipeline/domande/T679.md) e [`domande/T680.md`](../pipeline/domande/T680.md), «Le risposte dell'autore»): «credo che sia
necessario unire i due processi. In realtà fanno cose simili, solo a scale diverse. E una soluzione potrebbe essere proprio quella di introdurre
degli strati intermedi che effettuano logiche simili a scale via via più piccole. Dalla cartografia, la topologia del terreno, le reti su più
blocchi, i blocchi, i complessi, gli appartamenti, le stanze, l'arredamento e il mobilio, i veicoli, la segnaletica stradale […] Abbiamo messo su
una catena che mantiene la coerenza locale e globale alta. Dobbiamo solo colmare i gaps esistenti nella catena» · Unisce e rivede:
[`reti-su-piu-blocchi.md`](reti-su-piu-blocchi.md) (T679) e [`planimetria-complessi.md`](planimetria-complessi.md) (T680), che restano come
riferimento per le misure e per i dettagli che qui non cambiano · Nasce da: la direzione
([ADR-0342](../adr/0342-l-ia-scrive-la-libreria-il-kernel-compone-il-mondo.md)), la massa e i quartieri
([ADR-0297](../adr/0297-il-complesso-nel-gioco.md), [ADR-0301](../adr/0301-le-masse-scritte-dall-architetto.md),
[ADR-0302](../adr/0302-i-quartieri-e-cio-che-cresce.md)), i props a posteriori
([ADR-0327](../adr/0327-i-props-dei-complessi-a-posteriori.md)), le contrade ([ADR-0345](../adr/0345-le-distribuzioni-dei-pesi-le-terre-comuni-e-le-contrade.md)), le promesse
([ADR-0351](../adr/0351-le-promesse-chi-nomina-dichiara-la-terra-libera-lo-scheletro-il-non-visto.md)) · Misure e prove: `lab/scripts/catena-scale.ts` e `lab/scripts/catena-unita.ts`, le uscite in
[`lab/catena/`](../../lab/catena/README.md) · Domande: [`docs/pipeline/domande/T696.md`](../pipeline/domande/T696.md).

Niente codice del gioco: il codice nuovo sta solo in `lab/`. Nessun modello chiamato. Le misure sugli universi sono su **copie** dei sei della
run 4 (`neapolis`, `orichalcum`, `sidera`, `aurora`, `thalassa`, `astra`, clonati nel worktree): gli originali non sono stati toccati.

> **Che cosa è fatto.** La tappa **C1** (la planimetria nel kernel, a programmi) è fatta con `T723`
> ([ADR-0386](../adr/0386-la-planimetria-nel-kernel-a-programmi.md), i dettagli in
> [`strutture-modulari.md`](../architettura/strutture-modulari.md), le misure in [`lab/catena/`](../../lab/catena/README.md)). Rispetto a ciò
> che questo studio proponeva (§§ 3-4): come si abita un edificio lo dice il **tipo di unità** (`whole`, la casa intera), non un campo della
> tipologia (`flats`/`house`); il programma del piano disegna anche le **parti comuni** (l'androne è un cammino dalla scala alla strada, il
> ballatoio dal pianerottolo al fondo del piano), che qui non erano provate come lettere; i **minimi** li tiene anche la regola di ripiego del
> kernel, quindi il 100 % vale anche senza programmi; le masse che lasciano vani senza via le ripara una **regola del kernel** sulla lettura
> della massa (`mendWays`: una parte alta oltre le rampe scende a tetto), non una riscrittura dei programmi del seme, e non tocca ancora il
> tessuto; una parte alta troppo piccola è un ripostiglio dell'edificio (le abitazioni su due piani restano a C2).
>
> La tappa **C2** (il set veste la planimetria) è fatta con `T724` ([ADR-0391](../adr/0391-il-set-veste-la-planimetria.md), i dettagli in
> [`strutture-modulari.md`](../architettura/strutture-modulari.md), le misure in [`lab/catena/misure/vesti.txt`](../../lab/catena/misure/vesti.txt)).
> Rispetto a ciò che questo studio e quello di T680 proponevano (§ 4, § 7.4 qui; § 5 lì): le stanze a pareti le compone il kernel da **tre
> tasselli del set trovati dalle facce** (il pavimento, il muro cieco, il muro con la porta), non da tre «pareti» dette a parte; del nucleo
> il kernel compone anche la porta davanti **murata**, e allunga il pianerottolo sotto le porte dei fianchi perché una persona lo attraversi
> (le porte sono larghe 14 voxel dal T710, il pianerottolo ne è profondo 12); le porte fra due stanze stanno **al capo del lato** (in mezzo
> un vano di due caselle per due non tiene un mobile); una scala esterna senza porta in cima non c'è; il rientro sicuro non guarda una
> revisione del luogo ma solo se il corpo è libero dov'era, e le persone non ne hanno bisogno (si posano a ogni caricamento sui pavimenti
> di oggi). Non fatto: le abitazioni che prendono i vani sopra con la scala interna o col soppalco (restano le case intere). Dalla prova
> nel browser sono venute due correzioni che lo studio non prevedeva: il pian terreno di un palazzo dà **più abitazioni con la porta sulla
> strada** (con una sola via dalla scala era un appartamento solo, 24 vani nel blocco di `neapolis`), e l'arredo tiene libero **un quarto
> di ogni vano** di una stanza (i mobili di una stanza di più vani chiudevano il vano in fondo: il collaudo cammina l'edificio nudo).
>
> Le tappe **C3** e **C4** (le aperture dal pool, le porte vere) sono fatte con `T725` e `T726`
> ([ADR-0392](../adr/0392-le-aperture-dal-pool-della-libreria.md), [ADR-0393](../adr/0393-le-porte-vere.md), i dettagli in
> [`strutture-modulari.md`](../architettura/strutture-modulari.md)). Rispetto al § 5.3: lo stato sull'istanza non è l'elenco delle porte
> aperte ma degli **scarti dalla regola** (un complesso mai toccato non scrive niente; una porta dell'ora girata vale per la sua metà del
> giorno); l'anta non è un'entità ma esce dalla griglia della forma, che la porta nei due stati; la via delle persone vede **ogni porta
> aperta** (non un passo che costa), e chi la cammina apre e richiude; il collaudo nei due stati è quello di C3 più la prova che a porte
> chiuse, aprendo ciò che si raggiunge, si arriva dovunque; l'arredo tiene libero il riquadro dei due posti dell'anta.
>
> La tappa **C7** (il grafo, i confini e la primitiva di rete, puro) è fatta con `T729`
> ([ADR-0390](../adr/0390-le-reti-del-mondo-sui-confini.md), i dettagli in [`reti-del-mondo.md`](../architettura/reti-del-mondo.md), le
> carte e le misure in [`lab/reti/`](../../lab/reti/README.md)). Rispetto a ciò che questo studio e quello di T679 proponevano (§ 6 qui,
> §§ 5-6 lì): la sede nel codice è `seat` (`course` è già il corso dell'idrografia); il tracciato di una tratta non è solo «prima una fila
> poi una colonna» ma anche ogni «Z» fra i due nodi, e una linea paga l'arrivo di traverso al nodo; le quote di due tratte che si incontrano
> si accordano con un **punto fermo** alla quota della prima, e le svolte sono in piano a una quota loro; **un binario non gira mai a gomito**
> (la decisione del 15/12: un arco di raggio 6 almeno che taglia l'angolo del luogo dentro la svolta); un foglio del distretto copre una cella
> del reticolo delle contrade e ogni confine è di un foglio solo; l'appoggio `field` ha già il suo contratto (i fronti e i tratti
> dell'idrografia, letti come una rete del campo) e aspetta chi lo traccia (C22). Il distretto resta un dato d'ingresso (C8), i tipi degli
> universi e le primitive per Lua sono di C10.
>
> La tappa **C8** (la sede nei luoghi nuovi, il distretto e i fronti) è fatta con `T730`
> ([ADR-0396](../adr/0396-la-sede-nei-luoghi-il-distretto-e-i-fronti.md), i dettagli in [`reti-del-mondo.md`](../architettura/reti-del-mondo.md)).
> Rispetto a ciò che questo studio e quello di T679 proponevano (§§ 2.3, 3.2, 3.6, 6.1 qui; § 5.4 lì): la **firma** non è un riassunto dei
> quattro lati ma tutto ciò che serve a rifare il luogo (i testi dei lati e dei nodi), e **un luogo scritto si posa dalla sua firma, mai
> dal grafo** (il grafo costa da 200 a 380 bozze a freddo: chi riapre un mondo non lo paga); chi compone accanto a un luogo scritto ne
> prende il lato e gli angoli; la **quota** non è terra mossa come le rampe ma una quota appuntata, assoluta (il campo su cui la terra
> mossa si somma cambia con l'acqua dei luoghi caricati attorno); il **suolo si legge nelle pause** chiedendo al grafo i luoghi davanti
> ai viandanti con un tetto di letture per tick; il **distretto** non è ancora un programma: la densità è un dato dell'ambiente o del
> quartiere (`grid`), i ruoli (isolato, piazza, parco) e i blocchi li tira il seme con quote fisse, e un luogo di città che nessuna via
> tocca non è mai abitato; un **blocco** è una cella fra le linee della griglia rada, e circa metà delle celle di una città di prova
> hanno una maestra dentro (non sono blocchi: per questo una su tre è tirata); il **bordo di un complesso** che dà su una sede non si
> disegna e il suo lotto sta alla quota delle sedi; **viadotti e gallerie** non si posano finché non sono forme (C12): una tratta che li
> chiederebbe non c'è; i **luoghi di prima delle reti** stanno in un elenco dell'universo e tengono i loro confini (la terra vista coi
> cantieri è C11). Non fatto: il Cartografo che dice `grid` e scrive ambienti per l'isolato (va con la Genesi delle reti, C10: qui c'è la
> fascia fra le bozze di prova che lo controlla), le porte dei lotti girate verso il fronte (i fronti sono calcolati).
>
> La tappa **C12** (le opere) è fatta con `T734` ([ADR-0400](../adr/0400-le-opere-delle-reti-viadotti-gallerie-ponti-alti-fianchi.md), i
> dettagli in [`reti-del-mondo.md`](../architettura/reti-del-mondo.md#le-opere), la prova nel browser in
> [`lab/banco/opere/`](../../lab/banco/opere/README.md)). Rispetto a ciò che questo studio e quello di T679 proponevano (§§ 7.2, 8.2 qui;
> §§ 6.2, 9.1, 9.4 lì): le opere non sono forme tessute dal set dell'universo ma **dati del luogo** (l'impalcato, lo scavo coperto, le pile)
> che il kernel ricava dalla firma, su cui un corpo sta al pavimento più vicino ai piedi, e che il terreno del luogo disegna coi colori della
> tavolozza; **il ponte alto** è un'opera sua (`high`) dove un'acqua lunga quattro caselle si passa due caselle sopra il pelo, se la
> pendenza lo lascia (le rampe sono viadotti); dove la terra non copre la volta di uno scavo o arriva alla soletta di un impalcato la sede
> sta sulla terra (sul fianco di un colle la fascia va oltre il confine da cui il profilo legge il suolo); una corsa breve di terra mossa fra
> due corse della stessa opera ne fa parte; **la quarta via** è un'opzione del grafo (sotto prima, poi sopra, mai sulla terra) che accende
> chi posa le reti sulla terra vista con le revisioni dei piani (C11). La prova nel browser ha trovato il tick che riportava a terra chi
> stava su un'opera (corretto). Non fatto: le opere vestite dal set, le persone sugli impalcati e negli scavi, i posti `wall`.
>
> La tappa **C13** (il sottosuolo lungo i confini) è fatta con `T735`
> ([ADR-0404](../adr/0404-il-sottosuolo-lungo-i-confini-fogne-metropolitana-stazioni-allacci.md), i dettagli in
> [`reti-del-mondo.md`](../architettura/reti-del-mondo.md#il-sottosuolo-lungo-i-confini), la prova su due schede in
> [`lab/banco/sottosuolo-confini/`](../../lab/banco/sottosuolo-confini/README.md)). Rispetto a ciò che questo studio e quello di T679
> proponevano (§ 8.2 qui; §§ 3.2, 5.5, 7.4, 7.5 lì): le gallerie non sono forme del set ma **scavi coperti del kernel** su due strati
> per casella, ricavati dalla firma del piano come le opere; una rete sotto il suolo **misura la profondità da ciò che ha sopra** (la via,
> il letto di un'acqua, la galleria dello strato di sopra); le stazioni hanno una **bocca** (due pozzi a cielo aperto e la scala sotto il
> marciapiede, in due dei quattro luoghi attorno al nodo); i tombini sono posti delle vie; il pezzo di un complesso viene dai suoi
> **confini** (le cuciture sui lati accanto a una galleria, tutte alimentate) e l'**allaccio** si posa quando la forma è pronta; il
> passante di ADR-0321 nei luoghi che scavano non serve più. Misurato su un `neapolis` nuovo: scavata nel **100 %** dei luoghi che
> attraversa (49 su 49 le fogne, 31 su 31 la metropolitana; lo studio misurava il 3-8 %), dieci complessi su dieci con la cucitura, da un
> complesso a una banchina a tre luoghi in 80 caselle. La suite e la prova hanno trovato due difetti, corretti: una linea dal tracciato
> cercato che interrogava strada maestra e ferrovia a ogni confine provato (il doppio del suolo letto: ora misura da sola, e dove una
> loro trincea o un loro tunnel la taglia la galleria cede), e gli altri viandanti disegnati in strada quando stavano sotto il suolo
> (`OtherView.z`). Non fatto: il vestito del set, le fogne sempre in discesa, le persone e i treni nelle gallerie (C15-C16), i nomi
> delle stazioni, l'allaccio delle cantine delle case, il sottosuolo sotto la terra già vista.
>
> La tappa **C20** (gli impianti) è fatta con `T742` ([ADR-0402](../adr/0402-gli-impianti-centro-commerciale-e-ippodromo.md), i dettagli in
> [`impianti.md`](../architettura/impianti.md)). Rispetto al § 4.7: la **sede interna** non sta sui confini ma passa per il mezzo dei luoghi
> che il programma le dà e attraversa i confini fra loro (sui confini, attorno al luogo di mezzo di un 3 × 3, la pista sarebbe stata un cerchio
> di diciotto caselle), e si posa coi **corsi del campo** delle reti (`FieldStrand`), la stessa primitiva dei fiumi; le **tribune e le
> scuderie** sono modelli della libreria su un lotto che la pista lascia (`impianto-tribuna`, `impianto-scuderia`), non un tipo di unità di
> un complesso (un complesso vuole un blocco col lotto quadrato in mezzo, e lì passa la pista); l'impianto vale solo dove l'universo dice la
> sua ambientazione (il mondo del seme non cambia); il centro commerciale è 2 × 3 luoghi, il complesso della galleria sul blocco a nord e il
> piazzale della sosta a sud. Non fatto: il Concilio che scrive un impianto, l'aeroporto, la gente nei negozi.
>
> La tappa **C14** (miniere e dungeon) è fatta con `T736` ([ADR-0406](../adr/0406-gli-ipogei-miniere-e-dungeon-a-blocchi-su-piu-piani.md), i
> dettagli in [`ipogei.md`](../architettura/ipogei.md), la prova nel browser in [`lab/banco/ipogei/`](../../lab/banco/ipogei/README.md)).
> Rispetto a ciò che questo studio e quello di T679 proponevano (§ 6.5 qui; § 7.5 lì): un ipogeo non è la macchina di `complexunder.ts`
> (una massa, un set, l'onda) ma **scavi coperti del kernel a strati**, uno per piano, come le gallerie di C13; ogni piano è una griglia di
> celle di passo tre caselle che attraversa i confini fra i suoi blocchi (la galleria sotto un confine è una cella come le altre); le scale
> e i pozzi li decide il kernel, e anche **lo scheletro** (i corridoi fra l'ingresso del piano, i pianerottoli e le gallerie): il programma
> del piano, sul foglio di un piano della planimetria, dice solo chi sta dove, e una sala oltre i vani del suo tipo il kernel la divide in
> sale del suo tipo (senza, i programmi del seme non reggevano in un piano su quattro: le sale cresciute si fondevano); la bocca è una scala
> che si apre al cielo dove il suolo non la copre, su un lotto o nel fianco di un colle; il primo piano sta diciotto livelli sotto il suolo
> più basso (sotto ogni cantina), così i luoghi sopra si compongono come sempre, senza complesso; si lega una volta, come un impianto, sotto
> una regione che lo dice (le cripte di aurora sotto il castello del seme), e il registro tiene la firma di ogni suo luogo. Non fatto: il
> vestito del set, le bestie e le trappole, i carrelli sui binari, il Concilio che scrive un ipogeo.
>
> La tappa **C15** (il binario e il mezzo su rotaia) è fatta con `T737`
> ([ADR-0410](../adr/0410-il-binario-a-curve-ampie-e-il-mezzo-su-rotaia.md), i dettagli in
> [`reti-del-mondo.md`](../architettura/reti-del-mondo.md#i-binari-e-il-veicolo-su-rotaia) e in [`veicoli.md`](../architettura/veicoli.md), la
> prova su due schede in [`lab/banco/binario/`](../../lab/banco/binario/README.md)). Rispetto a ciò che questo studio e quello di T679
> proponevano (§ 8.2 qui; §§ 5.3, 6.1, 8 lì): il percorso non è un dato della fascia ma **pezzi ricavati dalla firma del piano** (rettilinei
> e quarti di cerchio fra vertici a due lati: la tangente continua è della geometria, non di un controllo), uguali per i luoghi che li
> dividono; perché esistano gli scambi, dove tre o quattro confini di una ferrovia si incontrano **ogni coppia ad angolo retto ha il suo
> arco** (prima i binari vi si incrociavano e basta); uno scambio ha **uno stato solo, del mondo**: la rotta di chi guida sceglie il ramo
> *e lo gira* (gli aghi dalla cabina), a mano lo gira chi sta accanto, e senza una rotta vale com'è; per Lua nessun nome nuovo (`steer`
> sceglie il ramo); il veicolo sta **al livello più alto del binario sotto di sé** (il binario sale un livello alla volta e un pianale
> rigido affonderebbe nella casella davanti); lo specchio non conosce il percorso «dalle caselle» ma dai pezzi che il server manda col
> luogo, e a uno scambio **non sceglie mai**: prende il ramo su cui il server aveva già il veicolo. Non fatto: i treni sotto il suolo, i
> binari doppi, i veicoli che nascono sui binari da sé (C16, C17).
>
> La tappa **C16** (il treno e il servizio) è fatta con `T738`
> ([ADR-0411](../adr/0411-il-treno-di-piu-carrozze-e-il-servizio-a-orario.md), i dettagli in
> [`reti-del-mondo.md`](../architettura/reti-del-mondo.md#i-treni-e-le-corse-di-linea), la prova in
> [`lab/banco/treno/`](../../lab/banco/treno/README.md)). Rispetto a ciò che questo studio e quello di T679 proponevano (§ 6.5 qui; § 8 lì): la
> coda è il campo `trail` di `carrier`, come detto, ma la muove il primo del treno e non chi porta; una corsa non percorre la linea da un capo
> all'altro (una linea non ha capi, e il binario è uno solo): la linea è divisa in **percorrenze**, ognuna col suo treno che fa la spola, e
> due non dividono mai una casella di binario; una corsa ha un orologio suo, perché ciò che ingombra il binario la fa tardare; le porte sono le
> azioni `open` e `close` del modello, come per le case. Non fatto: **un mezzo su rotaia nella libreria** di un universo vero (senza, le ferrovie
> nuove hanno il servizio e nessun treno: va chiesto all'arricchimento, con una classe lunga come una carrozza), i treni sotto il suolo, il
> tabellone delle partenze (C17), le persone del mondo a bordo.
>
> La tappa **C17** (le stazioni e i fronti) è fatta con `T739`
> ([ADR-0412](../adr/0412-le-stazioni-e-le-banchine-sui-binari.md), i dettagli in
> [`reti-del-mondo.md`](../architettura/reti-del-mondo.md#le-stazioni), la prova in
> [`lab/banco/stazioni/`](../../lab/banco/stazioni/README.md)). Rispetto a ciò che questo studio e quello di T679 proponevano (§ 7.5 lì): il
> ruolo «stazione» non è nell'asse chiuso dei ruoli, una stazione si riconosce dal nome, così valgono anche quelle che gli universi hanno
> già; il suo lotto non è quello che l'ambiente dà ma uno che il kernel riserva dietro la banchina, col segno di un impianto di un luogo solo;
> dove la libreria non ha una stazione c'è quella del seme, non solo la pensilina. Non fatto: i treni in deposito (servono i binari doppi).
>
> La tappa **C22** (i tracciati fuori griglia) è fatta con `T744`
> ([ADR-0413](../adr/0413-le-vie-del-campo-i-tracciati-fuori-griglia.md), i dettagli in
> [`reti-del-mondo.md`](../architettura/reti-del-mondo.md#le-vie-del-campo), la prova in
> [`lab/banco/fuori-griglia/`](../../lab/banco/fuori-griglia/README.md)). Rispetto a ciò che questo studio e quello di T679 proponevano
> (§§ 6.3, 6.5 qui; §§ 5.1, 5.3 lì): la via non è un cammino di caselle da lisciare ma una **linea** di rettilinei in otto direzioni e archi
> di cerchio, cercata già così su un reticolo a celle di tre caselle; il suolo è quello che il grafo legge già (`NetSource`, coi fiumi
> dell'idrografia posati), non un foglio a parte; ciò su cui due luoghi sono d'accordo sono i **pezzi** della linea, che ognuno firma e
> incide; in città e accanto ai nodi la tratta resta sui confini (banchine e stazioni non si spostano), e due vie non si incontrano mai
> fuori da un nodo. Non fatto: le vie sulla terra già vista, gli incroci in campagna, l'arredo lungo una via.

## In breve

1. **La catena c'è, e ha una forma sola.** Dal mondo al mobile ogni strato fa la stessa cosa a una scala più piccola: riceve un **foglio** che
   il kernel prepara con ciò che ha deciso lo strato sopra, un **programma della libreria** lo riscrive, il kernel lo **legge**, ne controlla i
   **minimi**, lo **collauda col cammino** e lo consegna allo strato sotto. Così nascono già il luogo (il programma dell'ambiente), la massa di
   un complesso, il suo sottosuolo, le facciate. Mancano sei anelli: le **reti** (T679), il **distretto**, il **piano** con le sue unità
   (T680), le **stanze**, le **aperture** e i **posti** di una strada (§ 2).
2. **Le primitive comuni sono dieci**, dette una volta (§ 2.3): il foglio, la partizione coi minimi, lo scheletro con le sue fasce, la porta,
   il posto, il collaudo col cammino, il sorteggio col sale, la firma, le premesse, il ripiego a scalini. Ogni strato nuovo è fatto solo di
   queste.
3. **La planimetria è un programma, a due strati** (§ 4), come chiede l'autore: un **programma del piano** divide il piano di un edificio in
   unità, un **programma dell'unità** (il «tipo di unità»: un appartamento, una camera da affittare, un negozio di vestiti…) ne dispone le
   stanze. Sono voci della libreria in MarkovJunior, scritte dall'IA online, eseguite offline dal kernel in 2D; il pool dipende dalla
   tipologia e dal piano; i **minimi** li garantisce il kernel, qualunque sia il programma.
4. **Provato coi pezzi del kernel** (§ 4.4). Con la regola di T680 solo **il 9 % delle abitazioni** ha una cucina, un bagno e una camera (245
   su 2 812, sugli stessi semi). Coi programmi **il 100 %** (2 374 abitazioni, il 16 % in meno perché un'abitazione vuole almeno tre vani): il
   programma riesce al primo seme nel 99,8 % delle unità e nel 91 % dei piani, nessuno è lasciato alla regola, e costa un millisecondo; 18 complessi
   tessuti su quei piani con l'onda del kernel e collaudati col cammino: 18 su 18, nessun vano chiuso, 961 porte vestite.
5. **Le porte vengono dalla libreria, e oggi la libreria non ne ha** (§ 5): in sei universi **nessun modello di porta**, di portone o di
   serranda; c'è la parte del seme che lo Scultore mette nei suoi programmi. E nessun **mobile da bagno**, uno o nessuno per il salone, nessun
   camerino. Il pool nasce col seme (sei tipi per ambientazione) e cresce con l'arricchimento. Le **porte vere** si appoggiano a ciò che c'è:
   una porta chiusa ferma già tutti, viandanti e persone, e le persone **non sanno aprirne una**: è il lavoro vero di quel task.
6. **Le strade doppie non toccano i complessi** (§ 6.1): la massa di un lotto lascia già attorno ai suoi edifici un anello di vani mai
   costruito (0 vani su 288 per massa, in ogni ambientazione), e fra il bordo del luogo e il primo muro ci sono 4 caselle: 2 di marciapiede e 2
   di mezza carreggiata. Toccano invece gli **ambienti**: coi programmi di oggi una via doppia su tutti e quattro i lati toglie da un terzo a
   metà dei lotti; su due lati quasi niente. La griglia fitta è per i complessi e per gli ambienti scritti per l'isolato: lo decide lo strato
   del **distretto**.
7. **La rete è una primitiva a tre livelli** (§ 6.3): un tipo di rete è un modulo dell'universo (dati); il suo tracciato può essere un
   programma sul foglio del distretto; e sotto ci sono le primitive basse (il confine, la sede, la forma a cavallo, il percorso) con cui un
   modulo fa qualunque rete. I tubi pneumatici di `sidera`, a metà partita, sono scritti passo per passo come esempio.
8. **La terra già vista è più libera di quanto si temeva** (§ 7.1): nei quattro universi di terra la via doppia intera sta oggi sul 37-95 % dei
   confini asciutti fra due luoghi già pianificati, una via di almeno 4 caselle sull'87-98 %; chiuso davvero è l'1-5 %. Nessuna tratta fra due contrade è chiusa, e con
   un giro di al più tre luoghi tutte hanno almeno la via stretta.
9. **Per dove la rete si interromperebbe, una scala di cinque vie** (§ 7): posare dove è libero, stringere, girare, passare sopra o sotto,
   fermarsi a un capolinea vero. Sempre con un **cantiere** (un'impresa del mondo, che il gioco ha già), mai una sovrascrittura; mai una
   demolizione senza il master. Per chi torna su un terreno cambiato, il **rientro sicuro**: la casella della rete del luogo più vicina.
10. **Gli edifici grandi e speciali** (§ 4.7) non sono né un blocco né una rete: sono un **impianto**, un distretto con un programma suo. Il
    centro commerciale sta in un complesso di un blocco; l'ippodromo è un blocco con una sede ad anello; l'aeroporto un distretto di più luoghi
    con le sue sedi. I mondi ne nominano già: `neapolis` ha la regione «Centro Commerciale Il Girasole», `orichalcum` «Il Viadotto delle Cento
    Arcate», `sidera` la «Stazione Sospesa di Quarto Ponte».
11. **La catena dei task** (§ 8): V1 (`T697`) e lo studio dell'idrografia (`T698`) sono pianificati; il resto sono 21 task in cinque tappe,
    circa il 135 %, su due fronti che non si toccano (il dentro degli edifici, le reti). Le prime due tappe (il 74 %) chiudono ciò che
    l'autore ha visto nella run 4.
12. **Le domande** nuove sono cinque, in [`domande/T696.md`](../pipeline/domande/T696.md): la terra già vista, la griglia in città, le porte
    chiuse, gli impianti, l'ordine.

## 1. Che cosa ha deciso l'autore

Le risposte del 6/12, per ciò che cambiano nei due piani.

| Decisione dell'autore | Che cosa cambia |
|---|---|
| unire i due processi in una catena di strati che fanno la stessa cosa a scale più piccole | questo studio: gli strati, i buchi, le primitive comuni (§ 2), una catena di task sola (§ 8) |
| la planimetria decide tutto il dentro (D1 A di T680), ed è **un programma** come la massa: scritto online dall'IA, aggiunto alla libreria, eseguito offline in 2D sulle primitive del kernel | la planimetria non è più una regola del kernel: è una voce della libreria, e la regola di T680 resta come ripiego (§ 3, § 4) |
| il **pool dei tipi di unità** dipende dalla tipologia e dal piano, ed è più fine | il tipo di unità è un dato del modulo con il suo programma (§ 4.2) |
| **minimi**: ogni abitazione un bagno, una cucina, una camera; taverna e ostello camere col bagno facoltativo; ogni negozio il minimo dei suoi tipi | i minimi sono del tipo di unità e li controlla il kernel (§ 4.3) |
| le porte **dal pool della libreria**, coi tag, e online se ne creano di nuove per il caso (D3 C) | il passo delle porte di T680 resta per la muratura; le ante sono modelli (§ 5.1, § 5.2) |
| **porte vere** che si aprono, subito (D4 B) | un task della prima tappa, non un seguito (§ 5.3) |
| ripostigli e garage come nella prova (D5 A); tutti i complessi sulla planimetria (D6 A); l'attico **e** i balconi praticabili (D7 B e C) | §§ 4.8, 8 |
| le reti sui confini (D1 A di T679); universi nuovi per le prove, `--rigenera reti` (D2 A) | come nello studio di T679 |
| i tipi di rete **anche a mondo acceso**, e sulla terra già vista dove il posto è libero (D3 B): proposte e rischi | § 6.4, § 7 |
| strade **circa il doppio**, marciapiedi di 2 caselle (D4) | § 6.1, § 6.2 |
| la griglia in città: una **primitiva del kernel** con l'implementazione in un modulo dell'universo, che il Concilio possa riusare per una rete che oggi non esiste, senza limiti di potenza (D5) | § 6.3 |
| treni a orario e guidabili (D6 A); canali ora, l'idrografia in uno studio (D7 A, `T698`); miniere e dungeon come sottosuolo a blocco (D8 A); V1 subito (D9 A, `T697`) | § 6.5, § 8 |

## 2. La catena delle scale

### 2.1 Gli strati

Ogni riga è uno strato: la **cella** del suo foglio, che cosa **riceve** da sopra, che cosa **decide**, che cosa **consegna** sotto. L'ultima
colonna dice se oggi c'è.

| | Strato | Cella | Riceve | Decide | Consegna | Chi lo scrive | Oggi |
|---|---|---|---|---|---|---|---|
| 0 | la natura del mondo | — | il seme, l'ambientazione | rilievo, climi, gravità, pianeti | i campi continui | la Genesi | c'è |
| 1 | la carta | la contrada (4 × 4 luoghi), il luogo | il seme, i biomi della bozza | regioni, contrade, l'ambiente di ognuna, le promesse | l'ambiente e i pesi di ogni luogo | il Cartografo (atlante, distribuzioni), `wardOf` | c'è (ADR-0345) |
| 2 | il terreno | la casella | la natura, il seme | suolo, quota, acqua, strati | la bozza e il rilievo di ogni luogo | il generatore (`generate_chunk`, `generate_relief`) | c'è; l'idrografia vera è `T698`, uno strato 2a suo ([`idrografia.md`](idrografia.md)) |
| 3 | **le reti del mondo** | il confine fra due luoghi, il nodo | i nodi delle contrade, il rilievo, i tipi di rete | quali confini portano quale sede, a che quota, con quali opere | a ogni luogo le fasce dei suoi quattro lati, ai lotti i fronti | — | **manca** (T679) |
| 4 | **il distretto** | il luogo | l'ambiente della contrada, le reti che la toccano, i pesi | la griglia delle vie di città, che cosa è ogni luogo (isolato, complesso, piazza, impianto), i blocchi | a ogni luogo il suo ruolo e le sue fasce | — | **manca**: un complesso si tira a caso (`complexDrawn`), un blocco lo prende chi pianifica per primo (`claimBlock`) |
| 5 | il luogo | la casella (18 × 18) | la bozza, le fasce, il blocco, l'ambiente | terreni, lotti, sentieri; cose e persone | i lotti, la rete del luogo (regola 10) | il programma dell'ambiente, `composePlace` | c'è; mancano le fasce e i fronti |
| 6 | il lotto: la massa | il vano (2 × 2 caselle), a piani | il lotto, le strade attorno, il quartiere | edifici, piani, nuclei delle scale, cortili | di ogni edificio l'impronta di ogni piano e la tipologia | il programma della massa (l'Architetto), il quartiere | c'è (ADR-0297, 0302) |
| 7 | **il piano: le unità** | il vano, un piano alla volta | l'impronta, il nucleo col pianerottolo, i lati (strada, cortile, cieco), la tipologia | le parti comuni, le unità col loro tipo, gli ingressi | di ogni unità i vani, il vano d'ingresso, i lati | — | **manca** (T680) |
| 8 | **l'unità: le stanze** | il vano (le zone a mezza casella) | l'unità, il suo tipo | le stanze con la funzione, entro i minimi | di ogni stanza i vani, le porte, i muri sull'aperto | — | **manca** (provato qui, § 4.4) |
| 9 | **i muri: le aperture** | il voxel di un foglio di muri | i lati della planimetria, la tipologia | finestre, porte col tipo, balconi | i vuoti, le ante, il passaggio | `dressFacades` per le finestre | **a metà**: le porte sono un vuoto solo |
| 10 | la stanza: l'arredo | la mezza casella | la stanza, la funzione, le porte da tenere libere | quali mobili, dove | i mobili (`fitted`), i contenitori | lo Scenografo, il kernel per funzione (ADR-0326, 0362) | c'è; la libreria non ha i mobili di tre stanze su otto |
| 11 | il mobile: gli oggetti | — | il mobile | il bottino | gli oggetti | i pacchetti | c'è |
| 12 | **la sede: i posti** | il posto lungo una fascia | la sede, i nodi, i passi carrai, i nomi delle linee | arredo, segnaletica, mezzi in sosta | le entità | — | **manca** (T679) |
| 13 | le persone | — | le abitazioni, le botteghe | chi abita dove | gli individui posati | la riserva dei nuclei (ADR-0348) | c'è per luogo, **non per unità** |

La catena ha due rami sotto il luogo: il lotto scende fino al mobile (6-11), la sede fino al cartello (12). Si incontrano sul **fronte**: il lato
di un lotto che dà su una sede è ciò che il piano di un edificio riceve come «strada», e lì stanno il portone, le vetrine, il passo carraio.

### 2.2 I buchi, misurati

| Dove | Che cosa manca | La misura |
|---|---|---|
| reti (3) | niente è più grande di un luogo | dall'85 al 93 % dei tratti di via sta in un luogo solo; nessuna coppia di complessi unita sotto terra (T679 § 3) |
| distretto (4) | nessuno decide che cosa è un luogo di una città | i cinque ambienti abitati di `neapolis`, stesi su 120 bozze del suo mondo, danno un lotto in 34 luoghi (il 28 %); in `orichalcum` 79 %, in `sidera` 83 %, in `aurora` 68 % (`catena-scale.ts --lotti`); nel `neapolis` della run 4: 11 lotti e 6 complessi in 243 luoghi |
| piano (7) | nessun passo sa che cos'è un appartamento | metà dei vani costruiti di `neapolis` sono celle di corridoio, un piano su cinque ha un'unità con un solo ingresso (T680 § 3) |
| stanze (8) | i minimi | con la regola di T680 ha cucina, bagno e camera il **9 %** delle abitazioni (245 su 2 812): in `aurora` l'1-3 %, nello steampunk nessuna, nei blocchi di `neapolis` il 29 % (§ 4.4) |
| aperture (9) | il pool | **0 modelli** di porta, portone, serranda o finestra in sei librerie; le parti del seme `part-door` e `part-window` sono pezzi per i programmi dello Scultore (`--libreria`) |
| arredo (10) | i mobili delle stanze nuove | bagno: 0 mobili in sei universi; salone: 0 in quattro, 1 in due; camerini e distributori: 0 (un distributore di tè in `sidera`); le casse: solo il «banco da lavoro» |
| posti (12) | l'arredo di una strada, i mezzi | da 0 a 3 moduli del catalogo sono cose di un marciapiede; in `sidera` 20 cose solide in carreggiata (T679); da 0 a 1 veicoli per universo, nessuno su rotaia |
| persone (13) | la casa | un nucleo è posato in un luogo, non in un'abitazione |
| terreno (2) | i fiumi veri | `T698` |

Una cosa i mondi la chiedono già da sé. I loro testi (bibbia, atlante, nomi, promesse, trame) nominano opere più grandi di un edificio, e
alcune sono già regioni dell'atlante: in `neapolis` il «Centro Commerciale Il Girasole», il «Cantiere di Piazza Garibaldi» (con la
metropolitana, 6 citazioni), il «Canale dei Lavandai»; in `orichalcum` «Il Viadotto delle Cento Arcate» e «Le Miniere di Brunasca»; in `sidera`
la «Stazione Sospesa di Quarto Ponte», i «Canali della Chiusa Grigia», le «Gallerie della Chiusa Vecchia»; in `aurora` il «Castello di Rocca
Bruna» e 15 citazioni di sotterranei. Nessuno nomina un aeroporto né un ippodromo: quelli arriveranno come richieste o promesse.

### 2.3 Le primitive comuni

Ogni strato usa le stesse dieci, a una scala diversa. Otto ci sono già nel kernel sotto altri nomi; due vanno scritte (il foglio come tipo
solo, i posti fuori dai complessi). Un'undicesima, piccola, nasce dalla terra vista: il rientro sicuro (§ 7.4).

1. **Il foglio.** Una griglia alla scala dello strato, che il kernel **prepara** con le lettere di ciò che è già deciso (i vincoli di sopra) e
   con le celle libere; il programma la riscrive; il kernel la legge. Oggi: la bozza di un luogo col bordo fermo e le caselle riservate
   (`layout`), la griglia della massa (`preparedGround`: l'anello `O`, la croce `S`, il libero `U`), quella del sottosuolo (`preparedUnder`),
   il foglio delle facciate. Nuovi: il foglio del distretto (una cella un luogo), del piano e dell'unità (una cella un vano), della sede (le
   fasce per la lunghezza).
2. **La partizione coi minimi.** Dividere il libero in parti, ognuna di un tipo, con la sua misura minima e ciò a cui deve stare accanto: il
   distretto in luoghi, il luogo in lotti, il lotto in edifici, il piano in unità, l'unità in stanze. Il programma dice chi sta dove; il kernel
   conta e rifiuta ciò che è sotto il minimo.
3. **Lo scheletro e le sue fasce.** A ogni scala c'è una parte che è di tutti e tiene insieme le altre: la maestra, la via, il vicolo,
   l'androne con la scala e il pianerottolo, il ballatoio, la stanza d'ingresso. Ha le sue fasce ai lati (il marciapiede; davanti a una porta
   il grembiule) dove non si costruisce. Uno scheletro c'è **intero o non c'è**; ogni parte gli si attacca **da un ingresso solo**.
4. **La porta.** Il passaggio fra una parte e lo scheletro: il varco e la sede fra due luoghi, il fronte e il passo carraio di un lotto, il
   portone di un edificio, la porta di casa, la porta di una stanza, l'anta di un mobile. Ha un posto su un lato, un tipo su un asse chiuso, un
   modello dal pool della libreria, uno stato, un grembiule.
5. **Il posto.** Dove il kernel posa una voce della libreria: il lotto per una struttura, il posto di un prop (ADR-0327), il vano di una porta
   per l'anta, il muro per un'insegna, il punto di una stanza per un mobile, il marciapiede per una cabina, il garage per un veicolo. Si tira
   per peso e per seme fra le voci **intere**, e «niente» è sempre fra le scelte.
6. **Il collaudo col cammino.** Il grafo dice dove si arriva, il corpo del kernel lo conferma: `walkBrick` per un tassello, `proveComplex` per
   un complesso, `placeNetwork` per un luogo, e da fare la tratta (un corpo da nodo a nodo) e la planimetria prima dei voxel (`checkPlan`).
   Dove grafo e cammino non concordano si passa al seme seguente.
7. **Il sorteggio col sale.** `pickWeighted` sulle voci in ordine di id, con `hash32(seme, luogo, sale)`: mai l'orologio, mai l'ordine in cui
   le cose si caricano.
8. **La firma.** Ciò che è stato composto si scrive (il piano del luogo, la chiave di una forma) e **vince sul calcolo**: la libreria cresce,
   il visto non cambia. Ogni strato nuovo aggiunge il suo segno al piano del luogo (§ 3.6).
9. **Le premesse e i minimi.** Ciò che l'autore fissa per un'ambientazione (`premises`), ciò che una voce promette, i tetti del kernel
   (`*_LIMITS`). Una voce fuori dalle premesse torna a chi l'ha scritta col motivo (regola 2).
10. **Il ripiego a scalini.** Un programma che non regge non toglie lo strato: il seme seguente, poi la voce seguente del pool, poi la regola
    del kernel, poi «niente» (il dettaglio non si genera) con la sua riga fra le mancanze (ADR-0130). Mai un mondo peggiore di prima.

### 2.4 Il passo della catena

In una riga: **prepara → esegui → leggi → controlla → collauda → consegna → firma.** È ciò che `buildComplex` fa già con la massa, ed è la
forma di ogni task della catena: chi scrive uno strato nuovo scrive il suo foglio, la sua lettura, i suoi minimi e il suo collaudo, e una
regola di ripiego; i programmi sono dati.

Due conseguenze, che valgono per tutti gli strati:

- **uno strato non legge mai lo strato sotto**, e non legge ciò che è caricato: riceve da sopra e dal seme. È ciò che rende il mondo uguale in
  ogni ordine di caricamento (i dieci fallimenti di T679 § 4 sono tutti violazioni di questa riga);
- **ciò che uno strato consegna è un contratto corto**: le lettere di un foglio. Per questo un programma scritto a metà partita dal Concilio
  può sostituirne uno del seme senza che gli altri strati lo sappiano.

## 3. Il programma di ogni strato

### 3.1 Il precedente: la massa

La massa di un complesso è già come l'autore vuole la planimetria (ADR-0297, ADR-0301, ADR-0302):

- è **una voce del modulo** dell'universo (`massings[]`: il nome, ciò che il mondo la chiama, il terreno, il programma in `massings/<nome>.xml`,
  il peso, ciò che promette);
- il kernel **prepara la griglia** (`preparedGround`) e la esegue col seme del luogo (`runMassing`);
- la **legge** (una lettera per vano fra quelle di `MASSING_ROLES`, un simbolo per edificio) e rifiuta ciò che lascia indeciso;
- la **prova** prima di accettarla (`proveMassing`: le premesse, sei semi, l'onda che si chiude, il cammino) e la rimanda all'Architetto col
  motivo;
- nel mondo, un seme che non regge passa al seguente (`nextComplexSeed`), e se nessuno regge il complesso non c'è e la mancanza è scritta;
- a mondo acceso l'Architetto ne scrive una nuova per il quartiere di una regione (`massing.write`), che vale per i luoghi nuovi.

Gli strati che mancano si fanno allo stesso modo. Cambiano il foglio, le lettere e i minimi.

### 3.2 Che cosa espone il kernel, strato per strato

| Strato | Il foglio che prepara | Ciò che il programma scrive | Ciò che il kernel legge e garantisce |
|---|---|---|---|
| la rete (3) | il reticolo dei confini di una contrada e delle vicine: un luogo una cella, fra due celle il confine, agli incroci i nodi; su ognuno ciò che il terreno dice (asciutto, acqua, dislivello) e ciò che è già deciso (una linea di rango più alto, la terra vista) | quali confini prende il tipo di rete | ogni tratta intera da nodo a nodo, la pendenza e le opere entro il tipo, una sede sola per confine in superficie; la tratta che non regge non c'è |
| il distretto (4) | i luoghi di una contrada coi loro confini già presi dalle reti maestre, il bioma, l'acqua | che cosa è ogni luogo (un isolato di case, un complesso, una piazza, un parco, un impianto), quali confini interni portano la via | ogni luogo abitato tocca una via; i blocchi non scavalcano una linea; le quote dei ruoli entro la distribuzione della regione |
| il luogo (5) | la bozza con le fasce delle sedi già scritte e ferme (come oggi l'orlo di un blocco), i varchi | i terreni, gli edifici, i sentieri | i lotti fuori dalle fasce, la rete del luogo unita alle sedi (regola 10) |
| la massa (6) | com'è (`preparedGround`), con l'anello che dice quali lati sono una sede e quali un vicolo | com'è | com'è, più: un edificio con le botteghe ha un lato su una sede |
| il piano (7) | i vani di un piano di un edificio: liberi, il pianerottolo, i vani dove può stare la porta di un'unità; attorno la strada, il cortile, il muro cieco, l'aria | l'unità di ogni vano e il suo tipo, le parti comuni | ogni unità ha il suo ingresso dal comune o dalla strada, uno solo; la misura minima del suo tipo; nessun vano senza via |
| l'unità (8) | i vani dell'unità, il vano d'ingresso; attorno ciò che sta oltre ogni lato (l'aperto, la strada, il cieco, il comune) | la stanza di ogni vano | i minimi del tipo; non si entra da un bagno; nessuna stanza si raggiunge solo attraverso un bagno o un ripostiglio; una porta per stanza, ad albero dall'ingresso |
| le aperture (9) | un foglio con una striscia per muro: il vuoto della porta o della finestra col suo tipo, ciò che ha davanti e dietro | la muratura attorno (cornice, vetrina, cassonetto) | il passaggio resta quello che il collaudo ha camminato; l'anta è un modello del pool nel suo posto |
| l'arredo (10) | la stanza a mezze caselle: i muri, le porte coi grembiuli, le finestre, le zone | i mobili per posto (contro un muro, sotto una finestra, al centro) | nessun mobile su un grembiule; la stanza resta percorsa (ADR-0359) |
| la sede (12) | le fasce per la lunghezza della tratta, i nodi, i passi carrai, gli sbocchi dei vicoli | che cosa in ogni posto | niente in carreggiata, sul binario, davanti a una porta o a uno sbocco; un corpo e mezzo di passaggio sul marciapiede |

Il motore è quello che c'è (`compileMjx`, `runOn` su una griglia preparata, dentro tetti di passi e di tempo): nessuna primitiva nuova di
MarkovJunior. Di nuovo c'è un tipo solo, il **foglio** (`sheet.ts`: le lettere preparate, l'anello di contesto, l'esecuzione col seme e coi
tetti, la lettura a parti di una lettera, i minimi, il ripiego), che gli strati nuovi condividono.

### 3.3 Che cosa scrive l'universo

Tutto è una voce di un modulo (regola 5), col suo peso e i suoi tag, scritta dall'IA alla Genesi o dall'arricchimento, o a mano nel seme:

| Voce | Dove | Chi la scrive |
|---|---|---|
| il tipo di rete, col suo tracciato | un modulo `net.<nome>`: `net` nel manifest, i programmi in `routes/`, i pezzi come modelli, il comportamento in `logic.lua` | il Cartografo (il tipo), il Capomastro e il Paesaggista (i pezzi), l'Ingegnere (ciò che vi accade) |
| il programma di un distretto | accanto ai quartieri del modulo dei complessi (`quarters[].district`), o di un ambiente | il Cartografo |
| la massa, la tipologia, il quartiere | come oggi | l'Architetto, l'Artista, il Cartografo |
| il programma di un piano | `plans/<nome>.xml`, nominato dalla tipologia per i suoi piani (`typology.plan`: a terra, sopra, l'ultimo) | l'Architetto |
| il tipo di unità | `units[]` nel modulo: il nome, il programma, le lettere e le loro funzioni, i minimi, la misura | l'Architetto |
| l'apertura (una porta, un portone, una serranda, una vetrina) | un modello della libreria con la classe e i tag di un'apertura | il Capomastro, il Mobiliere |
| l'interno per funzione o per unità | come oggi (`interior`), con le funzioni nuove | lo Scenografo |
| l'arredo di una strada | un modulo che dice per quale posto è fatto (`spot`) | il Mobiliere, l'Ingegnere |

### 3.4 MarkovJunior o Lua: dove gira che cosa

L'autore lascia aperta la lingua («Lua o MarkovJunior»). La scelta la fa **dove gira lo strato**:

- **dentro una forma** (la massa, il piano, l'unità, le aperture, l'arredo: gli strati 6-10) il programma è **MarkovJunior**. Le forme dei
  complessi si tessono in un worker e, in molti, in un processo spoglio accanto al mondo (regola 8g, ADR-0340): lì non c'è Lua e non deve
  esserci. MarkovJunior è puro, ha i suoi tetti, e il kernel lo collauda prima di accettarlo;
- **nel mondo** (le reti, il distretto: gli strati 3-4) il tracciato può essere **MarkovJunior** sul suo foglio o **Lua** sulle primitive basse
  (§ 6.3), perché lì gira il kernel con la sua sandbox; ciò che **accade** su una rete (un semaforo, un tubo che porta, un tram che ferma) è
  sempre **Lua** del modulo, come ogni comportamento.

Una planimetria in Lua resta possibile senza toccare la regola 8g: costa pochi millisecondi, quindi il kernel può calcolarla dove ha la sandbox
e passarla alla forma come dato, come fa coi modelli dei props. Non è nella catena: nessun caso finora lo chiede, e la prova del § 4.4 mostra che
MarkovJunior basta.

### 3.5 Il validatore e il collaudo

- **Regola 2**: una voce entra nella libreria solo provata. Per un programma di piano o di unità la prova (`provePlan`) lo esegue su fogli veri,
  quelli dei piani delle masse del suo modulo a più semi, e vuole: nessuna cella indecisa, i minimi a ogni seme, e su tre semi il complesso
  intero tessuto e camminato. Per un tipo di rete (`proveNet`): le sezioni entro i tetti, il tracciato su otto semi e due rilievi, una tratta
  percorsa. Ciò che non regge torna a chi l'ha scritto col motivo e con le misure, come una massa.
- **Regola 10**: ogni strato ha il suo collaudo col cammino (§ 2.3, punto 6) e il suo controllo sul grafo prima dei voxel. Le due garanzie
  nuove sono «ogni vano di ogni unità a ogni piano» (oggi il collaudo chiede solo le stanze dei pian terreni) e «ogni tratta da nodo a nodo».
- **Regola 7**: un programma che non finisce, lascia lettere sue o va oltre i tetti è un seme che non regge; il ripiego a scalini fa il resto.

### 3.6 Un programma nuovo a mondo acceso

Il Concilio scrive a metà partita una rete nuova (i tubi di `sidera`) o un tipo di edificio nuovo (un aeroporto). Che cosa garantisce che i
luoghi visti non cambino:

1. **La firma nel piano.** Il piano di un luogo composto dice già la sua struttura, il seme, il quartiere; la chiave di una forma tiene il
   programma della massa e l'impronta dei file del suo modulo. Con la catena il piano dice anche le sedi dei suoi quattro lati (`nets`) e,
   per un complesso, i programmi di piano e i tipi di unità con cui è stato fatto (i loro nomi e la loro impronta). Chi ricarica il luogo
   rifà la forma **con quelle voci**, anche se il pool nel frattempo è cresciuto.
2. **Una voce scritta non si riscrive**: come un quartiere o una distribuzione oggi. Una planimetria migliore è una voce nuova con un nome
   nuovo; la vecchia resta per i luoghi che la portano.
3. **Una voce nuova vale per la terra libera**: entra nei sorteggi dei luoghi che si compongono da quel momento. I pesi li tiene il quartiere
   o il distretto, quindi una voce nuova non sposta nessun sorteggio già fatto.
4. **Sulla terra vista** una rete nuova entra solo per la scala del § 7; un tipo di edificio nuovo solo come **promessa** (ADR-0351): sulla
   terra libera, o nel non visto.
5. **Il cambio di versione di uno strato** (`COMPLEX_VERSION`) è un'altra cosa: è il kernel che cambia come veste, e lì l'autore ha scelto che
   tutti i complessi passino sulla planimetria (D6 A di T680). Succede una volta, col rientro sicuro di § 7.4 per ciò che sta dentro.

### 3.7 Quanto il kernel aiuta senza limitare

Due livelli per ogni strato, e il programma sceglie:

- **aiutato**: il programma scrive solo le lettere che dicono *chi sta dove* (il tipo di ogni vano), e il kernel fa da sé ciò che è di tutti: i
  muri fra due lettere diverse, l'albero delle porte, l'ingresso dell'unità, le finestre sui muri che danno sull'aperto. È il livello della
  prova, ed è quello che costa meno all'IA;
- **pieno**: il programma scrive anche le lettere dei muri e delle porte (su un foglio a maglia doppia, dove fra due celle c'è la cella del
  loro lato). Il kernel allora legge e collauda soltanto. Qualunque pianta che regga ai minimi e al cammino è ammessa.

Per le reti i livelli sono tre, perché lì la richiesta dell'autore è esplicita (§ 6.3).

## 4. Le unità e le stanze

### 4.1 Che cosa cambia rispetto a T680

T680 ha provato la planimetria come una funzione del kernel (`planOf`) con otto tipi di unità e le stanze date dalla grandezza. L'autore:
«il risultato è molto più realistico di prima […] tuttavia possiamo fare un passo ulteriore». Tre cose:

- la planimetria è **un programma della libreria**, non una regola;
- il **pool** dei tipi di unità dipende dalla tipologia dell'edificio e dal piano;
- ogni tipo ha i suoi **minimi**.

La regola di T680 non si butta: diventa il ripiego del kernel, quello che vale quando nessun programma regge e nei mondi senza programmi.

### 4.2 Il tipo di unità

Un tipo di unità è una voce del modulo dei complessi:

```json
{ "id": "appartamento", "name": "un appartamento", "unit": "dwelling",
  "program": "plans/appartamento.xml",
  "letters": { "L": "living", "K": "kitchen", "W": "bathroom", "D": "bedroom", "d": "bedroom", "C": "storeroom" },
  "needs": { "kitchen": 1, "bathroom": 1, "bedroom": 1 },
  "bays": { "min": 3 }, "weight": 1, "tags": ["flats"] }
```

Il **programma del piano** dice quali tipi possono stare su un piano e come si divide; la **tipologia** dice quale programma vale a terra,
sopra e all'ultimo piano (`plan: { ground, upper, top }`) e come si abita (`flats`, a piani, o `house`, una casa intera: D2 B di T680). Il pool
del seme, per cominciare (le parole fra virgolette sono dell'autore):

| Dove | Tipi di unità | Stanze (minimi in grassetto) |
|---|---|---|
| abitazioni, ogni ambientazione | appartamento, casa intera | **cucina**, **bagno**, **camera**; salone, sgabuzzino, altre camere |
| taverna (`aurora`), ostello (`neapolis`), albergo | camera da affittare | **camera**; bagno «opzionale» |
| a terra, `neapolis` | «box auto», «negozi con vetrine», «spazio distributori automatici», basso, androne | il box: **il posto del mezzo**; il negozio secondo il suo tipo |
| a terra, `aurora` | bottega con banco, rimessa del carro, stalla | |
| a terra, steampunk | bottega con vetrina, officina, rimessa della carrozza | |
| negozio di vestiti | | **esposizione**, **camerini**; «area casse», bagno, magazzino |
| negozio qualunque | | **esposizione**; retro |
| locale (taverna, bar, ristorante) | sala | **sala**; cucina, dispensa, bagno |
| parti comuni | androne, ballatoio, lavatoio o deposito | |
| centro commerciale (§ 4.7) | galleria, negozi, sala, bagni | |

Le funzioni delle stanze sono un asse chiuso del kernel (`ROOM_USES`) che cresce di poco: `fitting` (i camerini), `garage`, `hall`
(l'androne), `vending` (lo spazio dei distributori). Le parole del mondo restano nei nomi delle voci.

### 4.3 I minimi, e chi li garantisce

- **Per unità** (`needs`): quante stanze di una funzione al minimo. Li controlla il kernel sulla lettura del foglio, dopo ogni esecuzione.
- **Per misura** (`bays`): i vani minimi del tipo. Un'abitazione col suo bagno, la sua cucina e la sua camera vuole **tre vani** (una stanza è
  almeno un vano, due caselle per due): è un numero che cambia la divisione dei piani, e la prova lo misura.
- **Per forma**: non si entra da un bagno; un bagno, un ripostiglio, i camerini sono foglie dell'albero delle porte; una camera e un salone
  hanno un muro sull'aperto dove il piano ne ha.
- **Che cosa succede sotto il minimo**: una parte di piano troppo piccola per un'abitazione non è un'abitazione. A terra è una bottega, un box
  o un ripostiglio secondo dove dà (la regola di T680, § 7). Sopra si unisce all'abitazione di sotto come secondo piano, se il set ha la scala
  interna (le case su due piani, P5 di T680); altrimenti è una parte comune dell'edificio (il lavatoio, il deposito). Mai un'abitazione senza
  bagno.

### 4.4 La prova

`lab/strutture-modulari/planimetria/programmi.ts` aggiunge al laboratorio di T680 i due strati come programmi, eseguiti dal motore del gioco
(`compileMjx`, `runOn`, semantica del contratto), e `lab/scripts/catena-unita.ts` li misura su 24 semi di ogni massa dei tre set del seme (192
planimetrie, 2 374 abitazioni).

**Il foglio dell'unità**: una cella un vano; `U` i vani dell'unità, `E` il vano dietro la sua porta; attorno, ciò che sta oltre ogni lato: `O`
l'aperto (dove può stare una finestra), `S` la strada, `X` un muro cieco (un'altra unità, un altro edificio), `N` la parte comune. Il programma
di un appartamento, per intero:

```xml
<sequence values="AUEOSXNWVeKLDdC" symmetry="(xy)">
  <union symbol="~" values="AOSXN"/><union symbol="?" values="UEVeWKLDdC"/>
  <!-- il bagno in fondo a un ramo dell'unità, mai all'ingresso -->
  <one steps="1" in="*~*/~U?/*~*" out="***/*W*/***"/>
  <!-- la voce che il bagno c'è corre per l'unità: così il secondo tentativo si fa solo dove il primo non ha trovato posto -->
  <all><rule in="WU" out="WV"/><rule in="WE" out="We"/><rule in="VU" out="VV"/><rule in="VE" out="Ve"/><rule in="eU" out="eV"/></all>
  <one steps="1" in="UU/U?" out="W*/**"/>
  <all><rule in="WU" out="WV"/><rule in="WE" out="We"/><rule in="VU" out="VV"/><rule in="VE" out="Ve"/><rule in="eU" out="eV"/></all>
  <all in="U" out="V"/>
  <all in="E" out="e"/>
  <!-- una camera, con un muro sull'aperto se può -->
  <one steps="1"><rule in="VO" out="D*"/><rule in="V" out="D"/></one>
  <!-- la cucina accanto all'ingresso, che allora è il salone; dove non resta un vano, l'ingresso è la cucina -->
  <one steps="1" in="eV" out="LK"/>
  <all in="e" out="K"/>
  <!-- uno sgabuzzino in fondo a un ramo cieco; il resto camere, due lettere perché due accanto siano due stanze -->
  <one steps="1" in="*X*/XV?/*X*" out="***/*C*/***"/>
  <all in="V" out="D"/>
  <all in="DD" out="Dd"/>
</sequence>
```

Gli altri tre della prova sono più corti: la **camera da affittare** (la camera, e un bagno dove l'unità ha un ramo in più), la **bottega**
(l'esposizione sulla strada, un retro cieco), il **negozio di vestiti** (i camerini in fondo a un ramo, un magazzino cieco, il resto
esposizione). Il **programma del piano** per le abitazioni a piani fa partire un'unità da ognuno dei vani dove può stare la sua porta (li segna
il kernel: davanti al pianerottolo, sui suoi fianchi, sull'androne) e le fa crescere un giro di vani alla volta, tutte insieme.

Il kernel **legge** (le stanze sono i vani di una lettera accanto; una lettera che il tipo non dice, un minimo che manca, un ingresso da un
bagno rimandano al seme seguente, fino a quattro, poi alla regola) e mette le porte ad albero. I risultati:

| ambientazione · massa | abitazioni, regola di T680 | con cucina, bagno e camera | abitazioni, coi programmi | con cucina, bagno e camera | parti troppo piccole (dei vani) | unità riuscite al primo seme | piani riusciti al primo seme |
|---|---|---|---|---|---|---|---|
| `aurora` · lotto di un luogo | 74 | 2 (3 %) | 65 | 65 (100 %) | 0 | 77 su 77 | 42 su 51 |
| `aurora` · blocco | 427 | 6 (1 %) | 384 | 384 (100 %) | 0 | 444 su 444 | 291 su 324 |
| `neapolis` · lotto di un luogo | 191 | 14 (7 %) | 126 | 126 (100 %) | 24 (5 %) | 148 su 148 | 104 su 107 |
| `neapolis` · villetta | 132 | 0 | 90 | 90 (100 %) | 16 (7 %) | 89 su 90 | 60 su 68 |
| `neapolis` · torre | 648 | 0 | 574 | 574 (100 %) | 0 | 574 su 574 | 159 su 216 |
| `neapolis` · blocco | 777 | 223 (29 %) | 592 | 592 (100 %) | 63 (2 %) | 704 su 708 | 409 su 432 |
| steampunk · lotto di un luogo | 134 | 0 | 126 | 126 (100 %) | 0 | 174 su 174 | 105 su 115 |
| steampunk · blocco | 429 | 0 | 417 | 417 (100 %) | 0 | 661 su 661 | 448 su 456 |
| **tutti** | **2 812** | **245 (9 %)** | **2 374** | **2 374 (100 %)** | **103 unità, 180 vani** | **2 871 su 2 876** | **1 618 su 1 769** |

- **Nessuna unità e nessun piano lasciati alla regola**: le 5 unità e i 151 piani non riusciti al primo seme sono riusciti a uno dei tre
  seguenti (per i piani, anche col programma di un'unità in meno).
- **Il tempo**: un millisecondo a unità, tre decimi a piano; una planimetria intera da 6 a 40 ms (il blocco di `neapolis`, 30 unità).
- **Le camere da affittare** col bagno: nessuna con la regola, 113 su 148 col programma (il bagno è facoltativo: c'è dove l'unità ha un ramo).
- **I negozi**: 354; quelli a cui la prova ha dato il programma del negozio di vestiti (uno su tre, dove hanno almeno due vani) hanno tutti i
  camerini: 110.
- **Le abitazioni sono il 16 % in meno**, perché ognuna vuole tre vani: in `neapolis` i piani che T680 divideva in due abitazioni di due vani
  ora ne hanno una di quattro. Le parti troppo piccole ci sono solo in `neapolis` (i «bassi» e i vani attorno alle scale).
- **Tessuti e camminati**: 18 complessi (tre semi per ogni massa di un lotto, uno per blocco) tessuti su queste planimetrie con l'onda del
  kernel e i passi di T680: 18 su 18 al primo tentativo, grafo e cammino concordi in tutti, nessun vano dove il corpo non arriva, 961 porte
  vestite (`--tessuti 3`; le piante in `lab/catena/foto/unita-…`).

![Un lotto di neapolis sulla planimetria dei programmi: in arancio le cucine, in celeste i bagni, in azzurro le camere, in giallo i saloni](../../lab/catena/foto/unita-neapolis-lot-1.png)

Che cosa ha insegnato:

1. **I minimi non si ottengono ritoccando la regola**: vogliono che la divisione del piano li conosca (tre vani) e che qualcuno li conti dopo.
   Con «conta il kernel, dispone il programma» i programmi restano corti (15 righe) e sbagliano poco.
2. **Un programma non sa contare**: MarkovJunior non sa «se non c'è ancora un bagno». Si fa con una voce che corre per l'unità (le righe con
   `V`), ed è la cosa da insegnare all'Architetto nella sua guida; oppure si lascia al kernel il rifiuto e si riprova.
3. **Gli ingressi vanno dati in ordine**: lasciato libero, il programma del piano faceva entrare un'abitazione dalla sola scala d'emergenza
   dello steampunk. Il kernel segna prima gli ingressi dalle parti comuni; gli altri solo dove non ce ne sono.
4. **Un vano è una stanza grande**: due caselle per due. Un bagno di quattro caselle e uno sgabuzzino di quattro sono generosi. Le **zone**
   (§ 4.6) sono la via per ciò che è più piccolo di un vano, senza toccare i tasselli.

### 4.5 Lo strato del piano

Ciò che il programma del piano decide, oltre alle abitazioni:

- **l'androne** a terra (dal portone alla scala) e, sopra una misura, il **ballatoio**: un corridoio comune dal pianerottolo, largo un vano,
  da cui entrano più di tre unità (T680 § 10, punto 8: senza, un piano largo dà abitazioni di 23 vani);
- **il pian terreno per tipologia**: botteghe sul fronte di una sede, una ogni due o tre vani, del tipo che il quartiere pesa; box dove una
  parte piccola dà su una sede e il distretto dà un passo carraio; lo spazio dei distributori; un basso;
- **l'ultimo piano**: l'attico (§ 4.8);
- **chi abita su due piani**: una casa intera è un'unità sola su tutti i piani del suo edificio, la scala è sua, e i suoi minimi si contano
  su tutti i piani insieme.

### 4.6 Le zone, l'arredo fisso, i mobili che mancano

Dentro una stanza ciò che è più piccolo di un vano è una **zona**: i camerini (due o tre cabine con la tenda), l'area delle casse (il banco
vicino alla porta), il distributore, l'angolo cottura di un salone, lo sgabuzzino a muro. Una zona è arredo, non muri: lo strato 10 la riceve
dal tipo di unità (`zones`: quale, quanto grande, contro quale lato) e vi posa i pezzi della libreria che dicono quel posto, come oggi le regole
dello Scenografo dicono `room` e `area`.

Qui c'è il buco più semplice da vedere (`--libreria`): nessuno dei sei universi ha un **mobile da bagno**, e il kernel oggi lascia il bagno
sgombro apposta («the bathroom has no piece of the library that would be one»); il **salone** ha un mobile in due universi e nessuno negli
altri quattro; i **camerini** nessuno; le **casse** hanno il banco da lavoro. Con «ogni abitazione ha un bagno» i bagni diventano un quarto
delle stanze: vuoti non possono restare. È una mancanza della libreria come le altre (ADR-0350): un genere in più del direttore, «una
funzione usata senza mobili», che chiede al Mobiliere il lavabo, la tinozza o la vasca, il divano, la cabina di un camerino, nella lingua del
mondo. T682 l'ha già detto dei tavoli e delle sedie di `neapolis`: oggi nessun comando aggiunge un mobile nuovo dopo la Genesi.

### 4.7 Gli edifici grandi e speciali

L'autore: «si possono fare centri commerciali […] un aeroporto in neapolis, un ippodromo in aurora». E la domanda del task: su più blocchi?
come una rete?

Né l'uno né l'altra: sono un **impianto**, cioè un pezzo di distretto con un programma suo. Un impianto è una voce della libreria che dice:

- la sua **impronta** in luoghi (da 1 × 1 a 4 × 4) e su che terreno sta;
- il suo **programma** sul foglio del distretto: quali luoghi sono che cosa, e le sue **sedi interne** (una pista, un anello, un piazzale),
  posate dalla stessa primitiva delle reti;
- i **lotti coi ruoli** che chiede, vestiti dalla libreria (una tipologia, una massa, una struttura);
- le sue **premesse** (la pista lunga almeno tre luoghi e in piano; le tribune lungo il rettilineo).

Si posa come una regione promessa (ADR-0351): sulla terra libera, riservata sull'atlante, scritta per prima dall'arricchimento. I tre esempi:

| | Che cos'è nella catena | Che cosa serve di nuovo |
|---|---|---|
| **centro commerciale** | un complesso di un blocco con una tipologia sua: la **galleria** è la parte comune (lo scheletro, coperto), i negozi sono unità lungo la galleria con la vetrina verso di lei, la sala dei tavoli, i bagni comuni; fuori, la sosta | un programma di piano e la tipologia; nessuno strato nuovo. `neapolis` ha già la regione |
| **ippodromo** | un blocco di 3 × 3 luoghi: una **sede ad anello** (la pista, una fascia di sabbia) con un servizio (i cavalli che corrono, come una linea a orario), le tribune e le scuderie come lotti coi ruoli | la sede ad anello e il tracciato dentro un blocco (il terzo livello del § 6.3); le scuderie come tipo di unità (i box) |
| **aeroporto** | un distretto di più luoghi: la pista è una sede larga e in piano lungo una fila di confini, il piazzale, l'aerostazione (un complesso di un blocco: sale, cancelli d'imbarco, negozi), le rimesse | il profilo in piano su una tratta lunga (le opere di T679); e una decisione: la regola 10 dice che ciò che sembra un veicolo si guida, e un aereo che non vola la contraddice. Finché il volo non c'è (è un altro mezzo, un altro studio) gli aerei stanno nelle rimesse come cose, non come mezzi |

### 4.8 Garage, attico, balconi, case

- **Il garage col veicolo**: un'unità di uno o due vani a terra su una sede, con la serranda dal pool e il **passo carraio** sul marciapiede
  (un posto dove niente si posa e il cordolo si abbassa, § 6.2). Dentro, il posto del mezzo: il kernel vi mette un veicolo della libreria che
  il luogo può muovere, se c'è. Oggi gli universi hanno da 0 a 1 veicoli: senza, il box è vuoto, ed è una mancanza per il Carrozziere.
- **L'attico** (D7 B): una premessa delle masse (l'ultimo piano più piccolo di quello sotto) e il terrazzo dell'unità con la sua portafinestra,
  che la planimetria sa già dare (T680 § 4.1).
- **I balconi praticabili** (D7 C): oggi un balcone è un disegno della facciata. Praticabile è un solaio profondo una casella fuori dal muro,
  con la ringhiera e una porta del tipo «terrazzo» nel vano dietro. Sta nei voxel del vano accanto (l'aria sopra la strada o sopra il
  cortile); il collaudo ci cammina sopra come su un terrazzo. Costa: un pavimento in più per ogni balcone da collaudare, e la guardia che
  niente di una sede (un lampione) gli salga contro.
- **Le case intere e a piani** (D2 B): un campo della tipologia. Nel seme: `neapolis` a piani, coi bassi a terra; le case di `aurora` e le
  case strette dello steampunk intere.

## 5. Le porte

### 5.1 Il pool, e che cosa c'è oggi

L'autore (D3 di T680): «estraiamo dal pool della libreria, ogni porta/portone/serranda/etc ha dei tag o una descrizione. Prima di sostituire le
porte viene estratto il pool dei modelli, se sei online, nuove porte possono essere introdotte nella libreria, magari creandole ad-hoc per lo
specifico caso».

La misura (`catena-scale.ts --libreria`): in `neapolis`, `orichalcum`, `sidera`, `aurora`, `thalassa` e `astra` i modelli che sono una porta,
un portone, una serranda, un cancello o una finestra sono **zero**. Ci sono le parti del seme (`part-door`, `part-leaf`, `part-window`), che
sono pezzi che lo Scultore importa nei suoi programmi, non modelli che si posano. Il pool va fatto nascere.

- **La voce**: un modello della libreria di una classe nuova, l'**apertura** (`opening`), con tag su assi chiusi e una riga nella lingua del
  mondo: il **tipo** (`main` il portone, `front` la porta di casa, `inner`, `shop`, `garage`, `terrace`: quelli di T680, più `gate` il
  cancello di un cortile), la **luce** che chiude (12, 14 o 20 voxel: i vuoti che il set e il passo delle porte fanno), come si apre
  (`swing` a battente, `fold` a due ante, `roll` la serranda che sale, `slide`), e di che cosa è fatta. Un programma per tipo, le istanze sono
  semi (regola 11): il colore lo prende dalla tavolozza dell'edificio, come oggi le persiane.
- **Il seme**: sei aperture scritte a mano per ognuna delle tre ambientazioni coi complessi (il portone di legno a due ante, la porta di
  casa, la porta fra due stanze, la porta a vetri di una bottega, la serranda, la portafinestra), dalla parte `part-leaf` che c'è. Sono il
  pavimento offline e l'esempio per lo Scultore.
- **L'estrazione**: la planimetria dice il tipo di ogni porta; il kernel tira dal pool, col seme e col lato, fra le aperture di quel tipo e
  di quella luce che stanno all'ambientazione, pesate dai tag della tipologia. «Niente» è fra le scelte: allora resta il vano nudo di oggi.
  Le porte di un edificio dello stesso tipo sono lo stesso modello (un palazzo ha i suoi portoncini), semi diversi.
- **La creazione per il caso**: una tipologia che chiede un tipo di apertura senza voci è una **mancanza della libreria** (un genere in più
  del direttore, ADR-0350), chiesta al Capomastro con la riga della tipologia («il portone di un palazzo di tufo»); e l'Architetto, quando
  scrive una tipologia nuova a mondo acceso, può dire le sue porte per descrizione. Entrano nei luoghi nuovi; nei complessi già fatti restano
  le porte con cui sono nati (§ 3.6).
- **Il costo**: un'apertura è una cosa semplice per lo Scultore (la classe delle cose semplici: circa 5 centesimi a modello nella prova
  delle specialità, D68). Sei tipi sono una trentina di centesimi a universo, una volta; il seme non costa niente.

### 5.2 Come si posa

Il passo delle porte di T680 (`DOORS_XML`) si divide in due:

- **la muratura resta del passo**: gli spigoli arrotondati e la cornice di un portone, la vetrina che cresce nel muro ai lati della porta di
  una bottega, il vano allargato e il cassonetto di un garage, la targa. È un programma sul foglio dei muri, come le facciate, e conviene che
  sia lo stesso foglio (T680 § 10, punto 11);
- **l'anta è un modello nel suo posto**: il vano della porta è un posto come quello di un prop (ADR-0327). Il kernel vi adatta il modello
  (la scala che regge, come `propFit`) e lo prova nei due stati: **chiusa** riempie il vano (nessun corpo passa), **aperta** lascia il
  passaggio che il collaudo ha camminato e non sta sul grembiule di un'altra porta (T680 § 10, punto 4). Un'apertura che non passa la prova
  in quel vano non si posa lì.

### 5.3 Le porte vere

Che cosa c'è già, guardato nel codice:

- una struttura scolpita apre e chiude la sua porta con le azioni del suo programma (`<action name="open">`); l'istanza tiene ciò che le è
  stato fatto (`FormComp.done`), la collisione si rifà da lì, il client sottile lo riceve con l'aspetto e lo prevede;
- quindi **una porta chiusa ferma già tutti**, il viandante e le persone;
- le **persone non aprono porte**: nessuna riga del loro codice lo fa. Davanti a una porta chiusa la loro via non c'è;
- un **complesso non ha azioni**: le sue porte sono vuoti (`Forms.compiled` non dà niente per un complesso).

Per un complesso le azioni di oggi non vanno bene: un'azione riscrive le lettere di **tutto** il modello, e un blocco è una griglia di 52
milioni di celle con duecento porte. La porta di un complesso è quindi **un pezzo**, come un mobile dell'interno:

| | Proposta |
|---|---|
| **lo stato** | sull'istanza del complesso, accanto ai pezzi presi (`FormComp.out`): l'elenco delle porte aperte, per chiave. Si salva con la forma, va ai client sullo stesso filo dell'aspetto. Aprire una porta sposta un pezzo, non rifà la forma |
| **chi apre** | il viandante con `E` sulla porta («Apri», «Chiudi»); in molti lo fa il server, col suo ritmo (regola 8e) |
| **le persone** | la loro via conta una porta chiusa come un passo che costa, e chi ci arriva la apre e la richiude dietro di sé. È del kernel, non di Lua, e vale anche per le case scolpite: oggi una persona non rientra in una casa a cui qualcuno ha chiuso la porta |
| **il collaudo** | `proveComplex` cammina a porte aperte, come fa `walkIn` coi modelli; in più ogni anta nei due stati, e che da dentro si esca sempre |
| **l'arredo** | la guardia di ADR-0359 tiene libera la casella della porta e quella davanti dai due lati; si aggiunge l'arco dell'anta |
| **il costo** | 28 porte a complesso in media nella prova di T680 (208 in un blocco di `neapolis`): pezzi dello stesso modello, disegnati a istanze; nella collisione un solido piccolo ciascuna |

Che cosa resta da decidere è quali porte stanno chiuse (la domanda D3): il consiglio è che di regola siano **chiuse le porte di casa e
quelle fra le stanze, aperti di giorno i portoni e le botteghe**, e che tutte si aprano senza chiave. Le serrature (bussare, la chiave di una
missione) sono un seguito che questo stato regge già.

## 6. Le reti con le risposte

Il modello resta quello di T679 (§ 5 di [`reti-su-piu-blocchi.md`](reti-su-piu-blocchi.md)): le reti sui confini, i lotti dentro, il grafo
dal seme, la sede con le fasce, il profilo, le opere, i posti. Qui ciò che le risposte cambiano.

### 6.1 Le strade doppie, e che cosa resta ai lotti

Le sezioni, raddoppiate come chiede l'autore («2 caselle per marciapiede»):

| Sede | Sezione, in caselle | Per parte |
|---|---|---|
| via di città | marciapiede 2 · carreggiata 4 · marciapiede 2 | 4 |
| via col tram | marciapiede 2 · carreggiata 1 · binario 2 · carreggiata 1 · marciapiede 2 | 4 |
| viale | marciapiede 2 · sosta 1 · carreggiata 6 · sosta 1 · marciapiede 2 | 6 |
| strada maestra di campagna | ciglio 1 · carreggiata 4 · ciglio 1 | 3 |
| sentiero | 2 al centro, il resto com'è | 1 |
| ferrovia | ciglio 1 · binario 2 · ciglio 1; in stazione banchina 2 · binario 2 · banchina 2 | 2, in stazione 3 |
| canale | banchina 2 · acqua 4 · banchina 2 | 4 |

Un luogo di 18 caselle con la via su tutti e quattro i lati tiene dentro **10 × 10**. La domanda del task: i complessi di un lotto vanno
rifatti? **No.** Misurato (`catena-scale.ts --masse`, 12 semi per massa):

- la massa di un lotto è 7 × 7 vani, e **nell'anello di bordo non c'è mai un vano costruito**: 0 su 288 in ogni massa di `neapolis`, di
  `aurora` e dello steampunk; 0 su 672 nei blocchi. È l'anello che il kernel prepara (`O`) e che ogni massa fa strada;
- quindi gli edifici stanno nei 5 × 5 vani di mezzo, **10 × 10 caselle a 4 dal bordo del luogo**: 2 dell'anello del blocco (`RING`) e 2 del
  vano di strada. Sono le 4 caselle della mezza via: 2 di carreggiata, 2 di marciapiede;
- per un blocco di 2 × 2 luoghi fra il bordo e il primo muro ci sono 5 caselle: la mezza via e una casella in più (un ciglio, la sosta).

Ciò che cambia in un complesso non è la massa ma il suo anello: dove un lato dà su una sede, i vani di strada che oggi l'onda tesse (col
lampione e la panchina del set) **non si disegnano**: lì c'è il marciapiede della sede, e i loro oggetti diventano posti (§ 6.2). Dove il lato
non ha una sede resta il vicolo di oggi.

Per un **viale** (6 per parte) serve un anello di vani in meno. Le masse del seme su 6 × 6 vani reggono tutte (12 su 12, tessute), con meno
edifici: il lotto di `neapolis` da 4,0 a 2,8 a massa (da 24 a 16 vani costruiti), la villetta da 3 a 1, la torre e le schiere dello steampunk
uguali. Su 5 × 5 no: la torre e le schiere non entrano (0 edifici). Un viale e un complesso di un lotto stanno insieme, due viali no.

Gli **ambienti** sono un'altra storia. I programmi degli ambienti abitati dei quattro universi di terra, stesi su bozze del loro mondo con la
fascia tenuta dal kernel (`--lotti`; nessun programma è fallito):

| luoghi con un lotto che regge una Grande | `neapolis` | `orichalcum` | `sidera` | `aurora` |
|---|---|---|---|---|
| oggi, senza fasce | 17 % | 79 % | 82 % | 43 % |
| fascia 2 sui quattro lati (la via di T679) | 17 % | 53 % | 82 % | 43 % |
| fascia 4 sui quattro lati (la via doppia) | 9 % | 34 % | 64 % | 28 % |
| fascia 4 su due lati (una via ogni due confini) | 17 % | 49 % | 78 % | 40 % |
| fascia 6 su due lati (un viale ogni due confini) | 13 % | 44 % | 68 % | 35 % |
| lotti a luogo: oggi → via doppia sui quattro lati | 0,42 → 0,21 | 1,00 → 0,41 | 1,21 → 0,69 | 1,63 → 0,88 |

- Con la via doppia su **tutti e quattro** i lati i programmi di oggi perdono da un terzo a metà dei lotti: sono scritti per un luogo di 18 con
  un bordo di una casella.
- Su **due lati** (un isolato di 2 × 2 luoghi, 28 caselle di lato dentro le vie) perdono poco, tranne `orichalcum`, i cui borghi costruiscono
  fino al bordo e soffrono già la via di T679.
- La griglia fitta, una via a ogni confine, è quindi dei **complessi** (che ci stanno esatti) e degli ambienti **scritti per l'isolato**
  (un compito nuovo del Cartografo, con la fascia fra le bozze di prova del validatore). Per gli altri abitati la griglia è rada; per un
  borgo medievale non c'è. Lo decide il distretto (§ 6.3), ed è la domanda D2.

### 6.2 I marciapiedi e i posti

Con due caselle di marciapiede la regola dei posti di T679 (§ 5.6) diventa semplice: **la casella verso la carreggiata è dell'arredo, quella
verso il muro è di chi cammina**. Sulla prima stanno, a passo fisso con lo scarto dal seme: il semaforo e il cartello negli angoli di un
nodo, l'idrante e la colonnina ogni tante caselle, la cabina, la panchina, il lampione, la pensilina a una fermata; sulla seconda niente, mai.
Davanti a una porta, a uno sbocco di vicolo e a un **passo carraio** (un garage della planimetria) la prima casella resta vuota e il cordolo
si abbassa. La **segnaletica** prende il testo dalla riserva dei nomi (due generi in più: la via, la linea) e si legge senza chiamate, come
oggi un'insegna. La **sosta** del viale è la fascia dove nascono i mezzi del luogo.

Il pool oggi è povero (§ 2.2: da 0 a 3 cose di un marciapiede a universo): la prima via di `neapolis` avrà la cabina, l'edicola e i lampioni
del seme, e il resto lo chiede l'arricchimento per i posti che una rete ha e che la libreria non veste.

### 6.3 La primitiva generica: tre livelli

L'autore (D5 di T679): la griglia in città «sarebbe da gestire sempre con una primitiva del kernel, con implementazione variabile gestita
tramite modulo indipendente dell'universo […] occorre porre attenzione, nella specifica, a non limitarlo in potenza. Alternativamente, ad
offrire altre primitive per consentirgli comunque qualunque implementazione di "rete su blocchi"».

Tre livelli, dal più aiutato al più libero. Il kernel garantisce le stesse cose in tutti e tre: una tratta intera o assente, la pendenza del
tipo, una sede di superficie per confine, niente sopra un lotto, la continuità in ogni ordine di caricamento.

**1. Il tipo di rete è un modulo** (dati). Un modulo `net.<nome>` dell'universo, col campo `net` nel manifest: il livello (`above`, `ground`,
`under`, `deep`), il rango, la sezione con le fasce, la pendenza, le opere che costruisce, i posti, i sostegni di una rete aerea, il servizio,
e il **tracciato** fra tre che il kernel sa fare da sé: `wards` (fra i nodi delle contrade: le maestre), `grid` (i confini di un distretto
abitato, con la densità che il distretto dice), `line` (file e colonne tirate dal seme: ferrovie, tralicci, acquedotti). Per una strada, un
tram, una fogna basta questo: il Concilio scrive dati, come oggi le premesse di un sottosuolo.

**2. Il tracciato è un programma.** Al posto di uno dei tre, `route: { program }`: un programma MarkovJunior sul **foglio del distretto**,
dove una cella è un luogo, fra due celle c'è il loro confine e agli incroci il nodo. Il kernel prepara ciò che sa (la terra, l'acqua, il
dislivello di ogni confine, i luoghi abitati, le linee di rango più alto, i confini che la terra vista non lascia liberi); il programma segna
i confini che prende; il kernel controlla e costruisce. Un anello attorno a un quartiere, una raggiera da una piazza, un albero di condotte
da una centrale: qualunque disegno su blocchi.

**3. Le primitive basse**, per un modulo che decide in Lua mentre il mondo gira (dietro `Host`, come ogni nome nuovo):

- `world.border(x, y, asse)`: un confine come copia: quanto è libero, il suo profilo, che cosa ci corre;
- `world.net_ask(tipo, da, a)`: chiede una tratta di un suo tipo fra due nodi. Il kernel la traccia coi vincoli del tipo, la posa (sulla terra
  vista con la scala del § 7) e risponde l'id o il motivo. Conta nei contenuti nuovi dell'ora;
- `world.net_at`, `net_near`, `net_route`, `net_spots`: le letture di T679 (§ 9.3);
- `world.net_ride(chi, via)`: porta un corpo lungo il percorso di una rete (è «portato da», ADR-0298, lungo una spezzata invece che fermo su
  un ponte): chi è portato può sempre scendere.

E sotto tutte, ciò su cui ogni rete è fatta e che un modulo può usare da solo: il **confine** come cosa che ha un nome, la **sede** riservata
su di lui, una **forma a cavallo** di un confine o di un nodo tessuta dal set dell'universo, il **percorso**.

**L'esempio dell'autore: i tubi pneumatici per persone in `sidera`, a metà partita.**

1. Il Concilio lo decide (una sessione, o il master col Referente). Il Cartografo scrive il modulo `net.tubi`: livello `above` a tre caselle
   da terra, sezione di una fascia (`tube`, una casella), i sostegni sul ciglio ogni sei caselle, le bocche negli angoli dei nodi, il
   tracciato `grid` nei distretti abitati, la velocità di chi vi è portato.
2. Il Capomastro scolpisce i pezzi: il tratto di tubo (un terreno allineato alzato, come i binari di ADR-0280), il sostegno, la bocca con il
   suo sportello.
3. L'Ingegnere scrive il Lua: «Entra» sulla bocca chiede dove (le bocche che `net_route` raggiunge) e chiama `net_ride`; all'arrivo si scende.
4. Il validatore: il tipo entro i tetti, il tracciato provato puro su otto semi, i pezzi coi loro controlli, il Lua con la sua API.
5. Il kernel: nei luoghi nuovi i tubi nascono col luogo. Sulla **terra vista** una rete aerea chiede solo le caselle dei sostegni, e la
   casella lungo il bordo di un luogo non è mai costruita (è la bozza, ferma): fuori dai blocchi i tubi passano dappertutto dove c'è terra, senza toccare niente.
6. I sostegni salgono in qualche giorno del mondo, poi i tubi (un cantiere, § 7.3).

Il kernel non ha mai saputo che cos'è un tubo pneumatico. E ciò che ha aiutato (il tracciato `grid`, i posti, il «portato da») il modulo
poteva rifarlo da sé coi livelli 2 e 3.

### 6.4 I tipi di rete a mondo acceso

T679 proponeva i tipi fissi dalla Genesi come la natura. Con D3 B sono un **elenco che cresce**: un tipo scritto non cambia, uno nuovo si
aggiunge. Lo scrive la Genesi (`genesis.nets`, entro le premesse per ambientazione) e poi l'arricchimento: un genere in più del direttore
(una rete che una regione chiede e il mondo non ha) e un incarico del Referente per il master. Vale subito per la terra libera; sulla terra
vista entra con la scala del § 7. `--rigenera reti` fa lo stesso su un universo di prima.

### 6.5 Treni, canali, miniere

- **Treni, tram, metropolitana** (D6 A): a orario dal kernel (una corsa è una funzione dell'ora del mondo) e guidabili da fermi o propri, come
  in T679 § 8. Una corsa di linea non si ruba.
- **L'acqua** (D7 A): i canali restano nella catena (una sede d'acqua al pelo della sua massa). L'idrografia vera è `T698`, e qui le si lascia
  il posto: un fiume è una rete il cui tracciato non segue i confini ma le valli. Il tipo di rete dice quindi il suo **appoggio** (`border`,
  quello di tutta questa catena, o `field`, un tracciato dato casella per casella dal terreno), e i luoghi leggono una sede allo stesso modo
  qualunque sia. Nessun task di questa catena fa l'appoggio `field`: lo studia `T698` ([`idrografia.md`](idrografia.md), la catena I1-I8).
- **Miniere e dungeon** (D8 A): un sottosuolo a blocco senza complesso sopra, più piani, la bocca in un lotto o nel fianco di un colle. Con la
  planimetria ogni piano di una miniera o di un dungeon è un piano come gli altri: le sue unità sono le sale, i suoi tipi (la sala delle
  vene, la cripta, la cella) sono tipi di unità dell'universo, e ciò che c'è dentro sono posti e Lua.

## 7. Le reti che incontrano la terra già vista

L'autore (D3 di T679): «in alcuni casi può anche essere adattata alla terra già vista. Il posto potrebbe essere casualmente libero. Come
possiamo fare per i posti in cui invece la rete si interromperebbe? io eviterei di mettere spezzoni di reti a caso, ma anche sovrascrivere non
è un'opzione facilmente praticabile. Nella "realtà" andrebbero sostituite, gradualmente, con una serie di cantieri. Il problema si pone quando
un giocatore in multiplayer fa il logout e torna con il terreno modificato sotto i piedi […] Parliamone, fai delle proposte, evidenzia i rischi».

### 7.1 Quanto è libero, oggi

`catena-scale.ts --bordi` posa ogni piano di un universo com'è e guarda ogni confine fra due luoghi: casella per casella lungo i suoi 18,
quante caselle libere ci sono di traverso prima di un muro, di un lotto o della scatola di una struttura, fino a 4 per parte. La **larghezza
libera** di un confine è il minimo. I confini la cui linea è acqua per metà o più sono contati a parte: lì non sta una via, al più un ponte.

| confini fra due luoghi già pianificati | `neapolis` | `orichalcum` | `sidera` | `aurora` |
|---|---|---|---|---|
| in tutto · all'asciutto | 451 · 320 | 199 · 170 | 191 · 153 | 215 · 176 |
| **piena**: 8 caselle, la via doppia intera | 88 % | 48 % | 37 % | 66 % |
| piena, contando come sede i vicoli di bordo dei complessi | 95 % | 58 % | 37 % | 74 % |
| media: 6-7 caselle | 8 % | 39 % | 20 % | 21 % |
| stretta: 4-5 caselle, la via di T679 | 3 % | 8 % | 29 % | 8 % |
| corsia: 2-3 caselle | 1 % | 1 % | 11 % | 1 % |
| **chiusa**: meno di 2 | 1 % | 5 % | 3 % | 5 % |
| con cose da spostare (una cabina, una botte) | 187 | 57 | 66 | 60 |
| con un ponte da fare | 105 | 60 | 54 | 65 |

E le **tratte** fra i nodi di due contrade vicine che toccano terra vista, lungo i confini:

| | `neapolis` | `orichalcum` | `sidera` | `aurora` |
|---|---|---|---|---|
| tratte | 34 | 18 | 18 | 19 |
| sul tracciato diritto: piena · media · stretta · corsia · chiusa · sull'acqua | 24 · 6 · 2 · 0 · 0 · 2 | 4 · 11 · 2 · 0 · 0 · 1 | 6 · 2 · 6 · 3 · 0 · 1 | 11 · 4 · 3 · 0 · 0 · 1 |
| col giro più largo entro tre luoghi | 28 · 6 · 0 · 0 · 0 · 0 | 9 · 9 · 0 · 0 · 0 · 0 | 6 · 6 · 6 · 0 · 0 · 0 | 13 · 6 · 0 · 0 · 0 · 0 |
| tratte che il giro allunga, e di quanti confini in media | 3, di 4,0 | 6, di 2,3 | 8, di 4,3 | 5, di 4,8 |

![I confini della terra vista di sidera per la larghezza che una sede vi trova oggi: in verde la via doppia intera, in verde chiaro 6-7 caselle, in giallo la via stretta, in arancio una corsia, in rosso chiuso; in grigio scuro i lotti e le strutture, i quadrati bianchi i nodi delle contrade](../../lab/catena/foto/bordi-sidera.png)

- **Non è un caso che il posto sia libero**: i programmi degli ambienti tengono il bordo, i complessi il loro anello. `neapolis` è quasi tutto
  libero perché è quasi tutto vuoto (§ 2.2); `sidera`, il più costruito (75 lotti in 107 luoghi), ha la via doppia intera su un confine su tre
  e almeno la via stretta su sei su sette.
- **Chiuso davvero è poco** (dall'1 al 5 %), e quasi sempre è l'interno di un blocco, dove una rete non deve passare comunque.
- **Nessuna tratta è chiusa**, in nessuno dei quattro; con un giro di al più tre luoghi tutte hanno almeno la via stretta, e quelle che sul
  tracciato diritto cadevano nell'acqua (una o due per universo) trovano terra.
- Nell'arcipelago di `thalassa` 216 confini su 245 sono acqua: le reti sono delle isole, come in T679. `astra`, nel vuoto, non è misurato.
- La misura non vede ciò che un viandante ha cambiato (uno scavo, un mobile spostato): in un mondo giocato a lungo i confini liberi saranno
  meno, e la scala qui sotto li tratta come occupati.

### 7.2 La scala delle cinque vie

Per ogni tratta di una rete nuova che tocca terra vista, il kernel prova in ordine. Una tratta resta **intera o assente**: ciò che si
stringe, gira o sale lo fa da nodo a nodo. Mai uno spezzone.

| | Via | Quando | Che cosa tocca | Rischio |
|---|---|---|---|---|
| 1 | **posare** | la larghezza libera regge la sezione | solo caselle libere: prato, sterrato, alberi (come oggi un sentiero scavato); le cose solide nella fascia vanno nei posti del marciapiede nuovo | basso: è ciò che il layout fa già per un blocco; da provare che niente di un viandante stia nella fascia |
| 2 | **stringere** | regge la sezione stretta del tipo (una via: 1 · 2 · 1; una maestra: 2), non quella intera | come 1, su meno caselle; la via si stringe per tutta la tratta | basso; una via stretta in mezzo a vie larghe si vede, ed è giusto: è la città vecchia |
| 3 | **girare** | il tracciato diritto è chiuso o sotto il minimo, e c'è un giro entro pochi luoghi | come 1, altrove | basso; la tratta è più lunga (da 2 a 5 confini in più nelle misure) |
| 4 | **sopra o sotto** | il tipo costruisce viadotti o gallerie (o è aereo, e allora è la prima via) | i sostegni o i portali su caselle libere; sotto, niente in superficie | medio: vuole le opere e lo scavo coperto (T679 § 6.2), che sono una tappa dopo |
| 5 | **capolinea** | nessuna delle altre | niente: la linea finisce al nodo prima, con uno slargo e il suo cartello; oltre resta il varco di oggi | nessuno; la rete è più corta, e si dice |

Fuori dalla scala, e solo se l'autore lo vuole (la domanda D1): **demolire**. La via che l'autore chiama «sostituire gradualmente» applicata
agli edifici. È praticabile con un confine preciso, quello che le promesse usano già (ADR-0351): un edificio **mai entrato**, con la porta mai
aperta, di nessuno (non una casa di un'impresa, non di una persona del registro, non una carta portata) può cedere il lotto a un cantiere; uno
visto dentro, mai. Il consiglio è di non farlo in automatico: lo chiede il master, lotto per lotto.

### 7.3 I cantieri

Il gioco ha già le **imprese** (ADR-0339): un'opera a fasi, ognuna coi suoi materiali, il suo lavoro e lo stadio a cui porta ciò che si vede;
avanzano anche dove nessuno guarda, e un luogo lasciato torna con gli edifici allo stadio raggiunto. Un cantiere di una rete è un'impresa
**del mondo** su una tratta:

1. **le transenne**: la fascia è recintata, coi varchi dove la rete del luogo passa (le porte, gli sbocchi, il varco): nessuno resta chiuso;
2. **il fondo**: la terra alla quota del profilo, i cordoli;
3. **la sede**: i terreni delle fasce;
4. **l'arredo**: i posti, uno alla volta.

Ogni fase dura giorni del mondo, non del giocatore, e chi passa la vede: è un fatto del mondo, non un cambio di scena. Che cosa si scrive:

- il piano di ogni luogo della tratta prende una **revisione** (`works`: la rete, i lati, lo stadio). Il luogo **non si ricompone**: il
  programma dell'ambiente non gira di nuovo, i lotti, le strutture, le cose e le modifiche restano; cambiano solo le caselle libere della
  fascia, e la rete del luogo (regola 10) si rifà con la sede fra i suoi bersagli;
- le tratte posate sulla terra vista stanno in un registro del mondo: è una decisione presa guardando che cosa c'era, quindi **si scrive e
  non si ricalcola** (la firma, § 2.3).

I rischi, uno per uno:

| Rischio | Che cosa lo tiene |
|---|---|
| **regola 6**, i piani già scritti | la revisione è un'aggiunta al piano, validata e provata (la rete del luogo connessa, ogni porta raggiunta) prima del commit; tutti i luoghi di una tratta in **un commit solo**, così `R` torna a prima della tratta intera; un luogo che non regge la prova fa rinunciare alla tratta |
| **regola 10** | la sede converte caselle libere in caselle che si camminano: non può staccare niente. La quota del profilo può fare un gradino ai suoi fianchi: lo pareggiano le rampe di sempre, o la tratta rinuncia |
| **regola 3**, ciò che un viandante ha fatto | uno scavo, l'acqua, un mobile spostato, una casa di un'impresa, una cosa posata che non si cammina: sono **occupato**, come un muro. La scala stringe o gira; il lavoro di un viandante non si tocca mai. Va scritto ciò che la misura di oggi non vede: quali caselle ha cambiato un viandante |
| **in molti** | le caselle di un luogo cambiano solo quando nessun viandante sta sulla fascia di quel luogo (la fase aspetta); ai client arriva il luogo come quando cambia una casella. Chi si era fermato lì ed è uscito: § 7.4 |
| **le persone** | nessuna casa cambia; le loro vie si rifanno sulla rete del luogo, come dopo ogni caricamento |
| **le carte** | un luogo composto non è una carta; un luogo del Cartografo di prima lo è, e la revisione è del kernel: la carta resta del suo titolare |
| **il costo** | nessuna chiamata; per luogo la fascia e la rete (decine di millisecondi); le forme non si rifanno |
| **l'ordine** | la decisione dipende da ciò che c'è quando si prende. È ammesso perché è presa una volta e scritta; va presa dal mondo (il server), mai da un client |

### 7.4 Chi torna su un terreno cambiato

Oggi la posizione salvata di un viandante si ripristina **senza nessun controllo**, e non c'è una funzione che riporti un corpo sul libero.
C'è però una rete di sicurezza: chi si trova dentro qualcosa può sempre camminarne fuori (`stepWanderer`: un corpo che non è libero si muove
senza collisione finché non lo è). Quindi oggi nessuno resta murato; ma si può comparire dentro una transenna o su un gradino.

Il **rientro sicuro** è una primitiva piccola, e serve in tre posti: qui, per i complessi che passano sulla planimetria (D6 A di T680: le cose
e le persone dentro) e per ciò che il mondo sposta da una fascia.

- All'ingresso e al caricamento: se il luogo ha una revisione più nuova del salvataggio del viandante, o il suo corpo non è libero dov'era,
  va sulla **casella più vicina della rete del luogo** (la rete della regola 10 è già calcolata per ogni luogo: è ciò che il mondo dà per
  raggiungibile), allo stesso piano; se non c'è, al varco più vicino; se nemmeno, all'origine.
- Mai più lontano del luogo dov'era, se il luogo ha una rete: «una posizione sicura vicina», come dice l'autore, e l'origine solo in fondo.
- Vale uguale per una cosa posata e per una persona: il pavimento libero più vicino dello stesso vano, poi della stessa unità.

### 7.5 La raccomandazione

**La scala, coi cantieri, senza demolizioni in automatico.** Le misure dicono che basta: sulla terra di oggi la via 1 da sola fa il 37-95 %
dei confini, la 1 e la 2 insieme l'87-98 %, e la 3 non lascia nessuna tratta chiusa. Il capolinea è ciò che T679 aveva per tutta la terra
vista: qui diventa l'ultimo scalino. La demolizione resta uno strumento del master. Il task che lo fa è uno, dopo la sede nei luoghi nuovi e
i tipi a mondo acceso; le vie 4 arrivano con le opere.

**Fatto** (T733, [ADR-0403](../adr/0403-le-reti-sulla-terra-gia-vista-la-scala-i-cantieri-il-rientro-sicuro.md)): il rilievo della terra vista scritto una volta, la scala nel grafo (posare, stringere, girare, capolinea), la sede posata sul suolo com'è, la revisione `works` nel piano e il cantiere a fasi, il rientro sicuro. Su una copia di `sidera`: 19 cantieri (15 stretti, 1 per un giro), 66 luoghi rivisti su 107, 75 strutture e nessuna toccata ([`lab/banco/terra-vista/`](../../lab/banco/terra-vista/README.md)). La quarta via resta spenta: uno scavo sotto un luogo visto ne appunterebbe il terreno.

## 8. La catena di task rivista

### 8.1 I criteri

Restano gli otto di T679 (§ 10.1: prima la geometria e poi il vestito, la prova di continuità in tre ordini di caricamento nella suite, un
numero da battere per task, una tratta intera o assente, niente deciso con l'orologio, il browser su un universo generato, dietro un segno, il
costo misurato). Se ne aggiungono cinque, per ciò che è nuovo:

9. **I minimi nella suite, per sempre**: su 24 semi di ogni massa del seme il 100 % delle abitazioni ha cucina, bagno e camera, ogni unità un
   ingresso solo, nessun vano senza via che non sia della massa. È la misura del § 4.4 fatta test.
10. **Ogni strato ha la sua regola di ripiego**, e un test che la esercita togliendo i programmi: un mondo senza voci per uno strato è più
    spoglio, mai rotto.
11. **Una voce nuova non cambia il composto**: un test compone un luogo, aggiunge alla libreria un programma di piano, un tipo di unità,
    un'apertura, un tipo di rete, e ricarica: la stessa forma, le stesse caselle.
12. **Due schede** per ogni task che cambia ciò che un altro vede muoversi (una porta, un cantiere), e l'uscita e il rientro su un luogo
    cambiato.
13. **Niente di un viandante si tocca**: un test posa uno scavo, un mobile e una cosa nella fascia di un confine e chiede una rete: la tratta
    stringe, gira o rinuncia.

### 8.2 I task

Le stime sono in percento di una settimana del provider; il provider è un consiglio (`fable` dove si riscrive il cuore del kernel). Chi li
scrive nel backlog è l'orchestratore. Fra parentesi da quale task dei due studi nasce.

| | Che cosa | Fatto quando | Dipende da | Browser | Stima |
|---|---|---|---|---|---|
| `T697` | **V1**: i vicoli e i props, il sottosuolo del blocco (pianificato) | com'è | — | sì | claude · high · 4 % |
| `T698` | **Lo studio dell'idrografia** (pianificato), come strato 2 della catena: i fiumi come reti con l'appoggio `field` (§ 6.5) | com'è | questo studio | no | claude · max · 6 % |
| | **Tappa 1 — il dentro degli edifici** | | | | **40 %** |
| C1 | **La planimetria nel kernel, a programmi** (P1): il foglio (`sheet.ts`), il foglio del piano e dell'unità, i programmi di piano e i tipi di unità nel modulo coi loro minimi, la lettura, `checkPlan`, il ripiego alla regola di T680 portata nel kernel; i tipi del seme per le tre ambientazioni (appartamento, casa intera, camera, botteghe, box, androne, ballatoio); le masse del seme riparate dove lasciano vani senza via; `provePlan`. Nessun voxel cambia | i criteri 9, 10, 11 verdi sui tre moduli; nessun universo cambia | — | no | fable · max · 6 % |
| C2 | **Il set veste la planimetria** (P2, P5): le stanze a pareti composte dal kernel, la tromba delle scale con le porte sui fianchi, le maschere dalla planimetria, le celle fuori dai complessi, il collaudo su ogni piano, le case intere e le abitazioni su due piani, le parti troppo piccole; `COMPLEX_VERSION` 9; i complessi già visti col rientro sicuro di ciò che sta dentro (§ 7.4) | nei tre universi: nessuna cella, ogni abitazione entrata da una porta sola e con le sue tre stanze, il corpo in ogni vano di ogni piano | C1, `T697` | sì (`neapolis`, `aurora`, `orichalcum`) | fable · max · 10 % |
| C3 | **Le aperture dal pool** (P3, D3 C): la classe `opening` coi suoi tag, le sei del seme per ambientazione, l'estrazione per tipo e per tipologia, il posto e la prova nei due stati, la muratura sul foglio delle facciate, le finestre dalla planimetria (la vetrina, il bagno, niente su box e ripostigli), la mancanza «un'apertura senza voci» | in un complesso ogni porta ha il suo tipo e il suo modello; il cammino passa come prima; offline le sei del seme | C2 | sì | claude · extra · 6 % |
| C4 | **Le porte vere** (D4 B): lo stato delle porte sull'istanza, `E`, le persone che aprono e richiudono (anche nelle case scolpite), il collaudo e l'arredo nei due stati, il filo e il ritmo | una persona entra ed esce da casa sua a porte chiuse; in due schede una porta aperta da uno si vede aperta dall'altro; nessuno resta chiuso | C3 | sì, e due schede | claude · max · 7 % |
| C5 | **L'arredo, le zone e la gente per unità** (P4): le regole per unità e per le funzioni nuove, le zone (camerini, casse, distributori), la guardia dalle porte della planimetria (al posto della lettura dei voxel di ADR-0359 e delle celle di ADR-0362), un nucleo della riserva in un'abitazione, il mezzo nel box; il genere «una funzione senza mobili» del direttore della libreria | un bagno, un salone e i camerini arredati in un universo arricchito; ogni nucleo ha la sua porta di casa | C2 | sì | claude · high · 5 % |
| C6 | **L'Architetto e la planimetria** (P6, D7 B e C): lo schema e la guida per i programmi di piano e i tipi di unità, le prove, il campione dei modelli locali; l'attico nelle masse del seme; i balconi praticabili | una tipologia scritta dal Concilio col suo piano regge alla prova; un attico e un balcone camminati | C1, C3 | sì | claude · extra · 6 %, più una prova pagata entro 1 $ |
| | **Tappa 2 — la città in superficie** | | | | **34 %** |
| C7 | **Il grafo, i confini e la primitiva di rete** (R1): i tipi di rete come moduli letti e controllati, i tre tracciati del kernel e il tracciato a programma sul foglio del distretto, nodi, tratte, linee, la sede di un confine con le sezioni doppie, il profilo, le opere, i rifiuti, l'appoggio detto; le carte del grafo. Puro | la prova di continuità e d'ordine su 8 semi e due rilievi; nessun universo cambia | — | no | fable · max · 7 % |
| C8 | **La sede nei luoghi nuovi, il distretto e i fronti** (R2): la fascia scritta prima del programma dell'ambiente, i nodi, il segno e la firma nel piano, la quota, i ponti bassi; il distretto (la densità della griglia per ambiente e per quartiere, che cosa è ogni luogo di una contrada abitata, i blocchi che non scavalcano una linea); l'anello dei complessi che diventa marciapiede; i lati di un lotto che danno su una sede; la fascia fra le bozze di prova di un ambiente | un universo nuovo: ogni casella di sede continua oltre il bordo, un corpo percorre ogni tratta, tre ordini lo stesso mondo; in città ogni luogo abitato tocca una via | C7 | sì, e due schede | fable · max · 9 % |
| C9 | **I posti, la segnaletica e la sosta** (R3): le regole dei posti sul marciapiede di due caselle, le tre garanzie, i nomi delle vie e delle linee dalla riserva, la sosta coi mezzi, i passi carrai | in `neapolis` nuovo niente in carreggiata, il marciapiede sempre percorso; i frame misurati | C8 | sì | claude · high · 5 % |
| C10 | **La Genesi delle reti e i tipi a mondo acceso** (R4, D3 B): `genesis.nets` entro le premesse, i tipi del seme per le tre ambientazioni, il genere del direttore e l'incarico del Referente, `--rigenera reti`, la manopola; le primitive basse per Lua | una Genesi offline scrive tipi che passano il validatore; un tipo aggiunto a mondo acceso vale per i luoghi nuovi e non cambia i vecchi | C8 | no | claude · high · 5 %, più una prova pagata entro 1 $ |
| C11 | **Le reti sulla terra vista** (D3): le caselle che un viandante ha cambiato, la scala (posare, stringere, girare, capolinea), il cantiere come impresa del mondo, la revisione del piano e il commit di una tratta, il rientro sicuro all'ingresso | su una copia di `sidera`: una via nuova attraversa la terra vista coi suoi cantieri, niente di costruito cambia; chi esce su una fascia e rientra è sulla rete del luogo; il criterio 13 | C8, C10 | sì, e due schede | fable · max · 8 % |
| | **Tappa 3 — sopra e sotto** | | | | **23 %** |
| C12 | **Le opere** (R5): i fianchi, il viadotto, la galleria con lo scavo coperto, il ponte alto; la quarta via della scala | i numeri di T679 § 6.3 sul Far West; un corpo passa ogni galleria e ogni viadotto | C8 | sì (rilievo vero) | claude · max · 7 % |
| C13 | **Il sottosuolo lungo i confini** (R6): fogne e metropolitana a tratti sotto le sedi, le stazioni sotto i nodi, i tombini come posti, l'allaccio dei complessi | la linea scavata nel 100 % dei luoghi di città che attraversa; da un complesso a una stazione a tre luoghi | C8, C10 | sì, e due schede | fable · max · 8 % |
| C14 | **Miniere e dungeon** (R11, D8 A): il sottosuolo a blocco senza complesso, più piani, le bocche, le sale come unità coi tipi dell'universo | in `aurora` un dungeon di due blocchi e tre piani percorso fino in fondo; in `orichalcum` una miniera | C1, C12, C13 | sì | claude · max · 8 % |
| | **Tappa 4 — le rotaie** | | | | **18 %** |
| C15 | **Il binario e il mezzo su rotaia** (R7) | un tram percorre una linea di 6 luoghi con una curva e uno scambio; in molti | C8 | sì, e due schede | fable · max · 7 % |
| C16 | **Il treno e il servizio** (R8, D6 A): la coda lungo il binario, le corse a orario, guidare un mezzo fermo o proprio | si sale a una fermata e si scende a un'altra; tre vagoni in curva | C15 | sì | claude · extra · 6 % |
| C17 | **Le stazioni e i fronti** (R9) | nessuna stazione lontana da un binario; ogni stazione ha la sua banchina | C9, C15 | sì | claude · high · 5 % |
| | **Tappa 5 — il resto del mondo** | | | | **20 %** |
| C18 | **Le reti aeree e la prova della primitiva** (R10): tralicci, i tubi di `orichalcum`, e i tubi pneumatici di `sidera` scritti come un modulo coi soli tre livelli del § 6.3 | una linea di tralicci su 8 luoghi; in `sidera` si entra in una bocca e si esce da un'altra, sulla terra vista | C9, C11 | sì | claude · high · 5 % |
| C19 | **I canali** (R12) | un canale di 4 luoghi dal mare, navigato, con due ponti | C12 | sì | claude · high · 5 % |
| C20 | **Gli impianti** (§ 4.7): la voce, il posto sulla terra libera come una promessa, il programma sul foglio del distretto, le sedi interne; il centro commerciale di `neapolis` nella sua regione, l'ippodromo di `aurora` | si entra nella galleria del Girasole e in tre suoi negozi; un giro di pista | C5, C8, C10 | sì | claude · max · 7 % |
| C21 | **La prova pagata** (R13): la Genesi di un `neapolis`, di un `orichalcum` e di un'`aurora` nuovi con tutta la catena, il giro del generatore, le misure con gli script di oggi | i numeri dei §§ 2.2 e 7.1 sugli universi nuovi | tutti | sì | claude · high · 3 %, più il tetto del generatore |

C21 è fatta (`T743`, 25/12/2026): i numeri di prima e dopo, i costi e i difetti trovati sono in [`docs/catture/T743/README.md`](../catture/T743/README.md).

In tutto circa il **135 %**, più `T697` e `T698` già pianificati: 55 % su `fable` (C1, C2, C7, C8, C11, C13, C15), l'80 % su `claude`. Era il 108 % prima delle risposte (l'81 % di T679 e il 27 % di T680): la differenza sono i programmi e i minimi, le aperture dal pool,
le porte vere, i balconi, i tipi a mondo acceso, la terra vista, gli impianti.

**I due fronti non si toccano.** La tappa 1 lavora in `complex.ts`, `brickfabric.ts`, `complexinterior.ts`, `forms.ts` e nei set; la tappa 2
in `layout.ts`, nella composizione dei luoghi e in file nuovi. C1 e C7 possono partire insieme; C2 e C8 anche. Si incontrano in C9 (i passi
carrai dei box) e in C20. Dentro ogni fronte, uno alla volta.

**Dove ci si può fermare.** Dopo la tappa 1 i complessi sono ciò che l'autore ha chiesto il 5/12 (porte con un senso e vere, case con le
loro stanze, niente celle). Dopo la tappa 2 `neapolis` ha strade, marciapiedi e arredo, anche sulla terra di oggi. Le tappe 3, 4 e 5 non
dipendono fra loro, tranne C14.

### 8.3 Il rapporto con i task aperti

| Task | Stato | Rapporto |
|---|---|---|
| `T697` (V1) | da fare | prima di C2: tocca il collaudo dei complessi, i props e il sottosuolo del blocco. La regola «una casella libera accanto a un modello» che scrive è la terza garanzia dei posti (C9) |
| `T681` (un mobile non chiude una porta) | fatto | legge le porte dai voxel (`keepDoors`). C5 le prende dalla planimetria (T727, ADR-0394), C4 aggiunge l'arco dell'anta |
| `T682` (più mobili nelle case dei complessi) | fatto | ha dato una funzione alle celle di corridoio dei piani senza stanze. Con C2 le celle non ci sono più: C5 toglie quel ripiego (fatto, T727). I tavoli e le sedie che mancano a `neapolis` sono il genere nuovo del direttore (C5) |
| `T683` (le cantine più grandi e arredate) | da fare | prima di C2, o subito dopo: tocca il nucleo che scende e l'arredo sotto terra. La cantina di un'abitazione diventa una stanza della sua unità in C5 |
| `T676` (i modelli alla loro scala) | in coda | indipendente; prima di C21, che rimisura sugli universi nuovi |
| `T698` (l'idrografia) | fatto (studio) | [`idrografia.md`](idrografia.md): la catena I1-I8; C7 lascia l'appoggio `field` a I1, C8 dopo I2 (i ponti sui fronti d'acqua), i canali (C19) partono dal pelo di un fiume con I7 |

## 9. I nomi proposti

Entrano nel glossario col task che li crea. Quelli di T679 (§ 11) e di T680 (§ 12) restano; qui i nuovi.

| Concetto | Italiano | Inglese nel codice | Note |
|---|---|---|---|
| gli strati dal mondo al mobile | catena delle scale, strato | — (`layer` è già dei terreni) | solo nei documenti |
| la griglia che il kernel prepara per un programma | foglio | `sheet` | per la massa è `preparedGround`, che resta |
| lo strato fra la carta e il luogo | distretto | `district` | la contrada è la sua cella sull'atlante (`ward`), il quartiere i suoi pesi (`quarter`) |
| un edificio grande o speciale, con le sue sedi | impianto | `precinct` | |
| il programma che divide un piano in unità | programma del piano | `plan` della tipologia, `plans/` | la planimetria (`ComplexPlan`) è ciò che ne esce |
| un'unità col suo programma e i suoi minimi | tipo di unità | `units[]`, `UnitType` | |
| ciò che un tipo deve avere | minimi | `needs`, `bays.min` | accanto alle premesse (`premises`) |
| ciò che è più piccolo di un vano | zona | `zone` | lo Scenografo dice già `area` |
| un modello che chiude un vano di porta | apertura | `opening` | l'anta è `leaf`, come la parte del seme |
| una tratta più stretta della sua sezione | strettoia | `narrowed` | |
| dove una linea finisce davanti alla terra vista | capolinea | `terminus` | |
| l'opera a fasi di una tratta | cantiere | `works` nel piano | le imprese sono `ventures`; `worksite` è già dei mestieri |
| la revisione di un piano già scritto | revisione | `revision` | |
| riportare un corpo sul libero più vicino | rientro sicuro | `safeReturn` | |
| su che cosa corre una rete | appoggio | `support` (`border`, `field`) | |
| portare un corpo lungo una rete | — | `world.net_ride` | |

## 10. Che cosa non è provato

- **Nel gioco e nel browser**: niente. Tutto ciò che è misurato qui è offline, nel laboratorio.
- **I programmi scritti dall'IA**: i sei della prova sono scritti a mano. Che l'Architetto ne scriva di buoni, e a che costo, lo dice la
  prova pagata di C6 (T728, ADR-0395: tre tipologie su tre al secondo tentativo, 0,55 $ su Opus 5.5; il primo tentativo non reggeva mai, e
  il motivo del kernel è bastato).
- **Il programma del piano oltre le abitazioni**: provato per dividere un piano in abitazioni. L'androne, il ballatoio, le botteghe sul
  fronte e i box restano nella prova quelli della regola di T680; come lettere di un programma non sono stati provati.
- **Il livello pieno** (§ 3.7), coi muri e le porte scritti dal programma su un foglio a maglia doppia: non provato.
- **Le zone e i mobili che mancano**: nessun arredo è stato posato sulle planimetrie dei programmi.
- **Le aperture come modelli**: nessuna anta è stata posata in un vano; la prova nei due stati è solo descritta.
- **Le porte vere**: niente. Che le persone aprano le porte tocca le loro vie, che oggi vanno solo sulla rete di un luogo.
- **Le case intere, l'attico, i balconi**: non provati; i balconi praticabili chiedono un pavimento fuori dalla griglia dei vani (T728,
  ADR-0395: l'attico come premessa delle masse applicata dal kernel dopo i piani, i balconi posati dopo l'onda e camminati dal collaudo).
- **La sede in un luogo**: come in T679. La misura dei lotti usa la fascia come oggi l'orlo di un blocco (caselle ferme che diventano via):
  dice quanti lotti restano, non com'è il luogo.
- **Il distretto**: nessun programma di distretto è stato scritto né eseguito; la densità della griglia è misurata coi programmi degli
  ambienti di oggi.
- **Il tracciato a programma e le primitive basse** (§ 6.3): descritti, non provati. I tubi di `sidera` sono un esempio sulla carta.
- **La scala sulla terra vista**: la misura dice dove una sede starebbe, non la posa. Non vede ciò che i viandanti hanno cambiato, e i sei
  universi sono stati giocati poco.
- **I cantieri**: le imprese di oggi costruiscono case su un lotto; un'opera lunga quattro luoghi è un'altra misura.
- **Il rientro sicuro**: non c'è; che oggi un corpo esca sempre da dove è murato è letto nel codice, non provato in due schede.
- **Gli impianti**: sulla carta. L'aeroporto ha il nodo della regola 10 (§ 4.7).
- **Le stime**: la catena è lunga, e i task che toccano il cuore del kernel (C2, C8, C11) sono quelli che nei due studi sono costati più del
  previsto.
