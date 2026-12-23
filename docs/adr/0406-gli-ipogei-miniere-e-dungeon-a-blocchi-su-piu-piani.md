# ADR-0406 — Gli ipogei: miniere e dungeon come sottosuolo a blocchi su più piani, con le sale come tipi di unità

Data: 2026-12-23 · Stato: accettato (task T736 del backlog, tappa C14 della catena delle scale) · Completa: ADR-0386 (la planimetria a
programmi: i tipi di unità e i programmi di piano), ADR-0400 (le opere: lo scavo coperto), ADR-0404 (il sottosuolo lungo i confini: gli
scavi del kernel a strati), ADR-0402 (gli impianti: la voce legata a una regione), ADR-0399 (i posti), ADR-0305 (la scala a pioli),
ADR-0091 (i sotterranei: mai un mondo a parte), ADR-0250 (regola 10)

## Contesto

L'autore (D8 A di [`domande/T679.md`](../pipeline/domande/T679.md)) vuole **miniere e dungeon come sottosuolo a blocco**: niente complesso
sopra, più piani, la bocca in un lotto o nel fianco di un colle. Lo studio di T679 ([`reti-su-piu-blocchi.md`](../design/reti-su-piu-blocchi.md)
§§ 5.5, 7.5) li mette «profondo fuori città», sotto un blocco loro, i piani uniti da scale e da pozzi con la scala a pioli, due blocchi vicini
uniti da gallerie sotto i confini; quello della catena ([`catena-delle-scale.md`](../design/catena-delle-scale.md) § 6.5, riga C14 del § 8.2)
aggiunge che con la planimetria ogni piano di una miniera o di un dungeon è **un piano come gli altri**: le sue unità sono le sale, i suoi tipi
(la sala delle vene, la cripta, la cella) sono tipi di unità dell'universo, e ciò che c'è dentro sono posti e Lua. I mondi li chiedono già:
`orichalcum` ha «Le Miniere di Brunasca», `aurora` il «Castello di Rocca Bruna» e quindici citazioni di sotterranei; il seme stesso ha una
regione «castello».

Lo studio di T679 immaginava la macchina di `complexunder.ts` (una massa, un set, l'onda). Le due tappe prima di questa (C12, C13) hanno
scelto altro per le gallerie: **scavi coperti del kernel** ricavati dalla firma del piano, mai una forma che può mancare, il vestito del set
dopo. Il sottosuolo dei complessi ha tre strati fissi e un'onda da 14-16 secondi a blocco; un ipogeo ne ha di più, e non ha un complesso.

## Decisione

1. **Un ipogeo è fatto di scavi coperti del kernel, a strati.** I piani di un ipogeo sono strati in più delle gallerie sotto il suolo di
   un luogo (`PlaceUnder.more`, `netunder.ts`): uno per i gradini della bocca e uno per piano, ogni casella il suo pavimento e che cosa è.
   I tipi nuovi sono in coda all'asse (`UNDER_KINDS`: la sala e il corridoio di un dungeon `hall` e `way`, la camera e la galleria di una
   miniera `stope` e `adit`, il piede del pozzo `shaft`; le scale sono `stair`): ciò che già c'era vale per loro senza un ramo nuovo. Il
   corpo sta sul pavimento più vicino ai piedi (`workFloor` con gli strati), due pavimenti vicini oltre il gradino sono una parete
   (`worksBox`), il salto atterra da dove parte, nessuno scava nella volta (`Kernel.dig`), il taglio di chi sta sotto apre lo scavo in cui
   sta (`boreUnder`), ai client va col luogo (`ChunkView.under`: `d` gli strati, `c` i pozzi, letti senza fidarsi). Non è un mondo a parte
   (ADR-0091): sta davvero sotto i luoghi.
2. **La voce** (`DelveSpec`, il campo `delves` di un modulo dati; `delve.ts`): ciò che il mondo lo chiama e la sua regione sulla carta, che
   cosa è (`mine`, `dungeon`), l'ambientazione, le parole con cui una regione dell'atlante lo dice, i blocchi in luoghi (fino a 3 × 3), i
   piani (2-5), i programmi dei suoi piani per nome (`plans` del modulo), i tipi di unità delle sale per la regola del kernel (`halls`, coi
   pesi) e quello dei corridoi (`way`, una parte comune), la bocca (`lot`, `hill`) col modello che le sta accanto (`head`), un pozzo accanto
   a ogni scala (`shafts`), le sale di un piano almeno (`least`). **Le sale sono tipi di unità** della planimetria (`units`, la stessa
   forma di ADR-0386, con i loro **posti**: `spots`, `{ at: wall|middle, name, most }`), **i piani programmi di piano** (`plans`, sul foglio
   di un piano, `STOREY_SHEET`). Il validatore li prova (`delveModuleErrors`; `units` e `plans` stanno accanto a `delves` come accanto
   alle masse); i campi non escono ai client (non sono fra quelli nominati, regola 8f).
3. **La griglia di un piano**: una cella è un vano di 2 × 2 caselle con un muro di una casella fra due celle, cinque celle per lato di un
   luogo (le caselle 2-15) e fra due luoghi dell'ipogeo la cella del confine (le caselle 17 e 0 dei due luoghi): una griglia sola per tutti i
   suoi blocchi, così una galleria sotto un confine è una cella come le altre.
4. **I piani e il loro collegamento.** Il primo piano sta **diciotto livelli sotto il suolo più basso** dei suoi luoghi (sotto la cantina
   più profonda di un modello, tre caselle, e la sua copertura: nessun lotto sopra lo tocca), gli altri **otto livelli** più giù l'uno
   dall'altro. Fra due piani una **scala di quattro gradini** su quattro celle in fila di un blocco (il davanti della testa, la testa col
   pianerottolo e il primo gradino, il muro col gradino di mezzo, il piede col suo ultimo gradino e il pianerottolo, il davanti del piede):
   il pianerottolo si apre per intero sul davanti e di una porta sui fianchi. In una miniera anche un **pozzo**: il buco nel piano di
   sopra, il piede coi pioli in quello di sotto, otto livelli entro la scalata (regola 10); si sale e si scende come un tombino
   (`manholesAround`, `climbOffer`, «Scendi nel pozzo con la scala a pioli», `Kernel.SHAFT`). Su ogni confine fra due blocchi, a ogni
   piano, una **galleria**.
5. **La bocca**: una scala da una casella del suolo al primo piano, lungo una fila di celle, fino a tredici gradini dentro un luogo; i
   gradini scoperti dal suolo sono **pozzi** a cielo aperto (il terreno posato più in basso, come la bocca di una stazione, ADR-0404), il
   primo sempre (la soglia), gli altri **scavi coperti** (ADR-0400): il terreno sopra intatto. Su un **lotto** la si cerca dove il suolo è
   piano e basso, col modello della voce accanto alla casella prima della bocca (le cripte del seme: la colonna); nel **fianco di un
   colle** dove il suolo sale di più dentro il pendio (almeno quattro livelli in due gradini): un pozzo solo, la soglia, e lo scavo coperto
   subito dopo, il portale con l'architrave. Le caselle della bocca e la casella prima sono tenute: nessun lotto.
6. **Ciò che è di tutti lo disegna il kernel, il programma dice chi sta dove** (§ 3.7 dello studio, il livello «aiutato»). Lo
   **scheletro** di un piano sono i corridoi dal suo ingresso (il piede della bocca, il piede della scala da sopra) a ogni pianerottolo, pozzo
   e galleria, il più vicino per primo, sulle celle libere. Il **programma del piano** gira sul foglio di un piano: `T` i pianerottoli e i
   pozzi, `S` le gallerie, `O` lo scheletro, `e` una cella libera accanto dove può stare la porta di una sala, `U` le altre, `X` la roccia;
   ogni parte di una sua lettera è un'unità del tipo che la lettera tira, `O` è altro corridoio, ciò che lascia libero è roccia. **La
   lettura**: una sala oltre i vani del suo tipo si divide in sale del suo tipo, una sotto i suoi vani è roccia; ogni sala **una porta**,
   su un corridoio prima, poi un pianerottolo, poi una galleria; ogni cella scavata raggiunta dall'ingresso del piano; le sale di un piano
   almeno quante dice la voce. Un programma che non regge passa al seme seguente, al programma seguente, poi alla **regola del kernel**
   (lo scheletro e sale cresciute dalle celle accanto, dei tipi della voce): un mondo senza programmi è più spoglio, mai rotto.
7. **I posti delle sale.** Un tipo di unità dice i suoi posti: contro la roccia o nel mezzo, il nome del posto, quanti. Il kernel posa una
   cosa della libreria fatta per quel posto (`spot` nel manifest), «niente» su una quota fissa, mai dove taglierebbe la sala in due; la
   cosa ha la sua origine (`#d<n>`: presa o rotta resta presa o rotta), sta sul pavimento della sua sala (`pos.z`, `below` per uno
   specchio) e guarda lontano dalla roccia. Ciò che vi accade è Lua del modulo della cosa.
8. **Il legame, la composizione, la firma.** Una volta a sessione, prima del primo luogo composto (come gli impianti, ADR-0402): ogni voce
   dell'ambientazione detta dall'universo non ancora legata va sotto una regione dell'atlante che la dice (non del master, non un'isola), con
   l'impronta mai vista (nessun luogo pianificato né caricato), fuori città dove il mondo ha le reti, mai sotto un impianto o un altro
   ipogeo; se no sotto la terra libera, con una regione sua (`delve-<id>`, l'ambiente a cui il suo centro era destinato). Si **compone
   lì e allora** (`composeDelve`, pura: la voce, il seme, il rilievo; un'impronta che non regge passa alla seguente) e il registro
   `world/delves.json` (scritto e committato solo dal kernel, mai ai client) tiene la **firma** di ogni suo luogo (`PlanDelve`: gli strati
   a un carattere per casella, i livelli dei gradini, i pozzi a cielo aperto, le caselle tenute, i pozzi, le cose, ciò che sta alla bocca);
   ogni luogo la copia nel suo piano quando è composto (`ChunkPlan.delve`) ed è posato di nuovo da lì, qualunque cosa la libreria dica
   dopo. Un luogo di un ipogeo non ha un complesso né è un blocco. Una casella di un ipogeo entro la copertura di una galleria delle reti
   cede (le reti tengono il loro posto) e il kernel lo dice.
9. **Il seme**: `world.delves` con **le cripte** di `aurora` (2 × 1 blocchi, tre piani, la bocca su un lotto con la colonna; cripte coi
   sarcofagi e le torce, ossari, celle, i corridoi) e **la miniera** dello steampunk (un blocco, tre livelli, la bocca nel fianco di un colle,
   i pozzi; le sale delle vene coi filoni e le torce, i depositi coi carrelli, le gallerie armate), i programmi `piano-cripte` e
   `piano-miniera` (reggono al primo programma su ogni piano di 24 semi), il minerale grezzo e i bottini del sepolcro e del carrello; le
   cose dei posti `delve.tomb`, `delve.torch`, `delve.vein`, `delve.cart`: `object.sarcophagus` (il sarcofago: contenitore, l'iscrizione in
   Lua), `object.wall-torch` (la luce, accesa e spenta in Lua), `object.ore-vein` (la vena: tre pezzi di minerale e poi esausta, lo stato nel
   suo componente), `object.mine-cart` (il carrello: contenitore); una ricetta dà al minerale il suo uso (i chiodi); i modelli `sarcofago`,
   `torcia`, `vena`, `carrello`.
10. `KERNEL_VERSION` 0.14.28: niente cambia per gli universi della stessa `X.Y` (campi e file nuovi facoltativi, tipi in coda all'asse).

## Conseguenze

- Il disegno è del kernel (`drawUnder`: le lastre del dungeon, la roccia della miniera con le armature ogni due caselle, il pozzo coi suoi
  pioli e il parapetto attorno al buco): il set dell'universo li vestirà dopo, come le opere e le gallerie.
- Non fatto: le bestie e le persone degli ipogei, le trappole, i carrelli sui binari, il Concilio che scrive un ipogeo (alla Genesi e a
  mondo acceso), un ipogeo sotto la terra già vista, la bocca dentro una struttura (il modello sta accanto, non attorno), l'aria e la luce
  del sotterraneo oltre il taglio di sempre.
- Le misure e le prove: `tests/ipogei.test.ts` (le voci, la composizione pura su 24 semi, la regola senza programmi, la voce nuova che non
  cambia il composto, le cripte di aurora percorse dalla bocca al fondo dal corpo del kernel con ogni sala raggiunta, due ordini, il filo,
  la miniera coi pozzi e la vena), la prova nel browser in [`lab/banco/ipogei/`](../../lab/banco/ipogei/README.md).
