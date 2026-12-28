# ADR-0461 — Chi va da sé per le strade: il modulo dice dove, il kernel guida

Data: 2026-12-28 · Stato: accettato (task T839) · Riferimenti: ADR-0453 (i mezzi di terra), ADR-0411 (le corse di linea), ADR-0398 e ADR-0432 (le reti per Lua, il viaggio lungo una rete), ADR-0403 e
ADR-0412 (le vie del campo, le stazioni), ADR-0451 (le pose e i posti), ADR-0456 (l'arredo di strada, il segnale, i cartelli), ADR-0457 (le librerie), ADR-0458 (ciò che si legge), ADR-0460 (i mezzi di ogni
universo), ADR-0415 e ADR-0417 (il confine, il Contratto); note dell'autore sulla run 5 (`docs/userchats/to-do-2026-12-26.md`)

## Contesto

L'autore, dopo la run 5: per le strade di una città non passa nessuno. I mezzi ci sono, parcheggiati; li guida solo chi gioca. I treni corrono da sé, ma su un binario: chi va per strada tiene la destra,
rallenta in curva, sta dietro a chi è fermo, si ferma prima di chi attraversa, dà la precedenza, gira attorno a ciò che è lasciato lì. E l'autobus: una linea, le fermate, un orario, ci si sale e ci si siede.
Infine una cosa vista sui tram: chi cambia livello, una casella più su, a schermo fa uno scatto.

Le misure, prima di decidere, nelle tre copie di T743: una strada è larga quattro caselle (due corsie), un'auto 1,75, un autobus 2,75; i lampioni e i segnali stanno a trenta centesimi di casella dalla carreggiata,
le bici lasciate a cavallo del ciglio. Un autobus e un'auto si incrociano con un quarto di casella fra i due, dove non c'è niente; dove c'è, passa uno per volta.

## Decisione

1. **Una primitiva (K5): `world.net_drive(id, via, opzioni)`.** Un modulo dice **dove** (i punti del mezzo di una strada) a un mezzo che ha fatto lui; il kernel lo **guida** come chi ci sta seduto. Il modulo
   sente quando è vicino in fondo (`net:near`), in fondo (`net:arrived`), fermo da tanto (`net:held`), senza una via (`net:left`): tre o quattro parole per isolato, mai a ogni tick. Con lei
   `world.net_roads` (i tratti di strada attorno: il mezzo, la carreggiata, i capi) e `world.rides` (i mezzi della libreria).
2. **La traiettoria si fa una volta** (`wheelway.ts`, puro): dalla linea del mezzo della strada e dalla corsia, una via che le ruote prendono (`landStep`: l'asse dietro, il muso che esce), attorno a ciò che sta nella
   corsia, sul marciapiede solo dove il muso non ha altro modo; o indietro, in una curva o in tre. Una ricerca al meglio prima sugli scarti di lato, col muso girato come sarà (a metà dove comincia a scostarsi e
   dove smette: se no un autobus, accosto al ciglio, non ci tornerebbe più dopo un palo e andrebbe in mezzo fino in fondo); lisciata; poi provata posa per posa. Costa 2-9 ms (35 nei casi peggiori), fatti **a
   fette**: quarantotto pose alla volta, quattro fette a tick. Seguirla non costa quasi niente. Chi è stretto tiene il ciglio, e chi è largo gli passa accanto.
3. **Chi va guarda ciò che si muove** (`wheelrides.ts`), dieci volte al secondo, tanto avanti quanto gli serve a fermarsi: chi è a piedi (dove sarà fra due secondi), chi guida a mano, gli altri, i treni prima
   dei binari, ciò che prima non c'era. Il passo che lo porterebbe addosso a qualcuno non si fa: **mai**, qualunque cosa dica il modulo (K2). A chi resta lì gira
   attorno dopo cinque secondi, indietreggiando di poco se gli è proprio davanti.
4. **Due che si incrociano: una tabella, non una regola** (`Passing`). Di ogni coppia le due vie sono messe a confronto passo per passo: dove si toccherebbero, e, all'indietro dalla fine, dove **nessuno dei due
   potrebbe più andare avanti**. Finché nessuno entra in quelle, uno dei due può sempre passare. È la stessa cosa a un incrocio senza segnali, attorno a un'auto parcheggiata, in una strozzatura. Chi va per
   primo: quello che può, poi chi non aspetta solo l'altro, poi chi ci arriva prima. E **in un incrocio si entra solo se se ne esce** (`across`: quante caselle della via sono dell'incrocio, lo dice il modulo): chi non
   ne uscirebbe aspetta alla riga, non in mezzo alla via di tutti.
5. **Dove si resta fermi lo stesso** (una via nuova data a chi era già lì, tre che si aspettano in cerchio) si torna indietro: chi ha meno strada da fare, lungo ciò che ha fatto; chi gli è dietro fa posto
   anche lui; se nemmeno così ci si passa, uno cerca una via che lasci all'altro la sua; se si aspettano in cerchio, uno esce dalla via di chi lo aspetta e lo lascia andare per primo. Il modulo lo sente (`tied`), e dove
   nessuno guarda ne toglie uno. Chi arriva non parte finché non sa tutta la sua via, e non arriva affatto dove un altro non gli passerebbe più.
6. **Il traffico è del seme** (`sys.traffic`): quanti mezzi (per tema, per ora, per metri di strada), quali (per genere) e quanto vanno sono numeri del suo manifest. Entrano ed escono dove nessuno guarda, sulla
   strada, ognuno con qualcuno alla guida; agli incroci scelgono, dritto più spesso che no; al rosso aspettano. Dove la strada finisce tornano indietro; dove non si può restano lì, e gli altri girano attorno.
   Un modulo non ha un orologio suo (è T854): chi è per strada è la sveglia, e se non c'è nessuno si guarda subito, da più posti.
7. **La luce è un tempo della via** (`gate`): da quando, per quanto, ogni quanto si può prendere. Il segnale lo dice (`signal.open`, `signal.every`), il modulo lo passa, il kernel aspetta: chi arriva tardi
   aspetta il verde dopo, senza che nessuno conti. Dove non ci sono segnali (`orichalcum`, `aurora`) basta la tabella.
8. **La linea** è una voce `line` dei mezzi del tema (`world.settings → rides`, ADR-0460): diligenza, omnibus, autobus. La Genesi, l'arricchimento e il generatore la chiedono come gli altri
   (`ridesLacking`); finché manca va un generico del seme del suo tempo (`road.line`: una diligenza, un omnibus col suo cavallo, un autobus). Percorre le strade maestre, dritta o dove piegano. L'**orario è una somma** (`lib.line`): ogni contrada una corsa passa tanto dopo quella
   prima, in un verso e nell'altro; lo legge chi guida e chi guarda la palina, ed è lo stesso a una riapertura. Una palina sta dopo ogni nodo di contrada, a destra di chi se ne va; dove la linea finisce, di chi
   arriva; davanti alle case, se sono lungo tutta la strada; mai dove la linea non passa. I cartelli la dicono come le fermate dei treni. Una corsa che non è potuta entrare in tempo entra in ritardo di poco, non tre
   minuti dopo.
9. **Si sale quando le porte sono aperte**, e si va a sedere («Sali»): un mezzo di linea generico non ha un pavimento dove stare in piedi. In marcia non si scende; di un mezzo del mondo nessuno prende la guida, e
   chi va per i fatti suoi non prende a bordo. Il menu di un mezzo lungo si apre dovunque ci si clicchi, da accanto al suo fianco: dal marciapiede se ne vede quello lontano. E per chi aspetta alla palina `E` è
   di chi è arrivato, finché ha le porte aperte: la palina c'è sempre, lui riparte.
10. **Sulla strada maestra non si parcheggia** (K2): ci passa la linea, che riempie la sua corsia; i mezzi di un luogo si lasciano nelle altre vie, e a dodici caselle da un incrocio dove c'è posto (`CORNER`): alla sua
    bocca chi aspetta il verde aspetterebbe nella corsia di chi ne esce. I pali di un incrocio lasciano libero il ciglio della maestra (`offVerge`): ci passa l'autobus. Dove le banchine di una stazione attraversano la strada le ruote non passano: la strada finisce lì, da una parte e dall'altra.
11. **Chi sta fermo in mezzo alla strada si scansa** quando chi guida lo ha aspettato: sulle sue gambe (`sys.wander`), dal lato dove è. E **nessuno ha il suo posto in mezzo a una strada** (K2, `Places.placeFor`): a leggere, a
    parlare, a mangiare si va altrove, finché c'è un altrove; prima il capocantiere del quartiere leggeva sulla carreggiata, e ci restava. Chi gioca va dove vuole.
12. **Chi cambia livello non scatta**, solo a schermo (`rise`, `entities.ts`): un mezzo, un treno, chi è sopra e la camera ci arrivano in tre decimi di secondo, senza spigoli all'inizio né in fondo. Le quote del
    kernel restano quelle.

## Alternative scartate

- **Il modulo che guida, un passo per tick** (come `world.vehicle_set` con le spinte): sedici mezzi in Lua a ogni tick, e ognuno che si scrive da sé la precedenza, le ruote e chi attraversa.
- **`world.net_ride` coi mezzi** (ADR-0432): porta un corpo sui punti di una via, senza ruote, senza corsia vera, senza guardare nessuno.
- **Prenotare gli incroci** (una sezione per volta, o a fasce): funziona agli incroci e non dove una bici sul ciglio fa una strettoia a metà strada; la tabella è una sola.
- **La ricerca delle vie sull'intera rete** (chi va da casa al lavoro): chi guarda vede venti secondi di un mezzo. Le mete della gente sono di chi ne ha bisogno, e la primitiva basta.
- **Un tick lento del modulo** (`update` ogni tanti secondi): una chiamata a tick per non fare niente; quando i moduli avranno un orologio (T854) la sveglia sarà quella.
- **Fantasmi che si attraversano quando sono incastrati**: contro la regola 10, e chi guarda se ne accorge. Dove nessuno guarda, chi si aspetta a vicenda semplicemente non c'è più.
- **Un autobus che inverte in un incrocio in tante manovre**: provato, negli incroci veri coi lampioni agli angoli non ci sta. Al capolinea resta con le porte aperte finché qualcuno guarda.

## Conseguenze

- Nelle copie di T743 (`lab/banco/traffico/`), attorno a sei incroci di `neapolis` per settecento secondi ciascuno, da settanta a centoventi mezzi per volta: nessuno tocca nessuno, chi aspetta di più aspetta da venti a
  trenta secondi, che è un rosso. Nel gioco, dieci minuti a un incrocio: cinquantadue mezzi, nessun ingorgo ([`docs/catture/T839/`](../catture/T839/README.md)). Nei test una città per mille secondi, con chi gioca che
  attraversa. Al più dodici insieme (il manifest), sedici per tutto l'universo (il kernel).
- **La prova nel browser ha insegnato più del banco**: il banco guardava chi si ferma accanto a un incrocio solo, e per mille secondi non vedeva niente. Da lì vengono il ritorno in corsia, l'incrocio in cui non si aspetta, i
  parcheggi lontani dalle bocche, chi leggeva in mezzo alla strada, l'indietreggiare. Un banco del traffico guarda più posti, e dice quanto aspetta chi aspetta di più.
- Costa 0,4-0,75 ms a tick con sette-nove mezzi a macchina carica, Lua 0,08 (`costi.md`). In molti li muove il server; i client li vedono come ogni mezzo, con chi li guida seduto dentro.
- Confine: K5 (`world.net_roads`, `world.net_drive`, `world.rides`, `net:near`, `net:held`, `nature().theme`), K2 (addosso a nessuno, due che possono sempre passare, la strada maestra libera), K3 (le traiettorie a
  fette, i tetti `LUA_LIMITS.roads`), K4 (le strade di un luogo dalla sua firma, `roads.ts`; le paline). Il traffico, la linea, l'orario, la palina, i generici sono seme. Sicurezza: V-084.
- Kernel 0.14.82, il contratto non cambia. Un modulo del seme in più (`sys.traffic`) sposta gli id delle cose di un mondo nuovo.
- Il Concilio non scrive il traffico: i numeri sono del master. I modelli dei mezzi di linea li scolpiscono T840 e T841.
