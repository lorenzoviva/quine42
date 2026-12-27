# Ciò che si vede: il giro dei testi su neapolis (T838, ADR-0458)

La prova del punto 4 del task: `npm run genera -- neapolis --rigenera testi --via coda` su una copia di `neapolis` di T743 (kernel 0.14.58, nata coi modelli
veri), servita da `npm run abbonamento` (la CLI dell'abbonamento, nessuna chiave), il 27/12/2026. Il modello è quello del giro: Haiku 5.5 a sforzo `low`.

| | primo giro | giro definitivo |
|---|---|---|
| testi senza ciò che si vede | 205 (48 persone, 34 fra regioni e ambienti, 123 cose e oggetti) | 205 |
| scritti | 205 | 205 |
| chiamate | 13 (due lotti con un testo rimandato) | 11 (nessuno) |
| token: nuovi, dalla cache, risposta | 56 236 · 190 464 · 15 480 | 38 065 · 174 592 · 14 497 |
| al listino di Haiku 5.5 | 0,017 $ | 0,014 $ |
| tempo | 3 min 50 s | 3 min 30 s |
| settimana dell'abbonamento | 61 % → 61 % | 61 % |

**Che cosa ha insegnato il primo giro.** Il testo era già pulito, ma diceva il momento: «Non alza lo sguardo dal lavoro», «Ha le braccia incrociate», «i
pensionati fanno la fila alle scommesse». Ciò che si vede si legge a ogni ora, anche di notte e mentre uno dorme, e ciò che uno fa lo dice già
l'etichetta accanto (ADR-0449). L'istruzione (`GLANCE_ASK`) ora chiede ciò che è vero a ogni ora: niente gesti, folla né tempo che fa, e nel giro
nessun particolare che la descrizione non dica. È la stessa istruzione che leggono la Fucina, il Narratore e il Cartografo quando scrivono cose nuove.

**La regola locale da sola** (senza il giro) sugli stessi 205 testi: nessuno vuoto, nessuno col gergo. Alle persone basta; di una regione tiene anche ciò
che non si vede («dove il giovedì sera si riunisce il comitato degli inquilini»).

**Che cosa resta da guardare**: Haiku aggiunge ogni tanto un particolare suo a un luogo («un vecchio santuario bianco»), e di qualche persona dice dove
sta di solito («Dietro il banco di fiori»). A schermo li guarda T840.

## Venti testi, prima e dopo

Prima è il testo che il gioco mostrava: di una persona l'aspetto, di una cosa o di un luogo la descrizione.

| Di chi | Prima | Dopo |
|---|---|---|
| Il professor Aldo Restelli | Alto e curvo, barba bianca corta, occhiali tondi sulla punta del naso. | Un uomo alto e curvo, con la barba bianca corta e gli occhiali tondi sulla punta del naso. Porta una giacca di velluto e una borsa di cuoio piena di quaderni. |
| Dario Lombardi | Un uomo alto e largo di spalle, con le mani grosse, la barba di due giorni e un cerotto sempre su qualche dito | Un uomo alto e largo di spalle, con le mani grosse, la barba di due giorni e un cerotto su un dito. |
| Fagiolo | Un cane di taglia piccola, tozzo, color caffellatte con una macchia bianca a forma di fagiolo sul muso e la coda sempre in movimento. | Un cane tozzo di taglia piccola, color caffellatte, con una macchia bianca a forma di fagiolo sul muso e la coda sempre in movimento. |
| Lulù Vigevani | Piccola e svelta, con le trecce sfatte, una frangetta tagliata storta dalla sorella e le ginocchia piene di cerotti colorati. | Piccola e svelta, con le trecce sfatte, una frangetta tagliata storta dalla sorella e le ginocchia piene di cerotti colorati. |
| Adelina Rinaldi, fioraia di Piazza del Duomo | Una donna sui sessantacinque anni, minuta e svelta, col grembiule verde sopra il golfino color prugna e i capelli grigi raccolti in una crocchia infilzata da una matita. Sta dietro il suo banco di fiori sotto i portici, tra secchi di zinco pieni di garofani, gerbere e rose, e chiama i passanti per nome. | Una donna minuta e svelta, col grembiule verde e il golfino color prugna, i capelli grigi fermati da una matita. Dietro il banco di fiori, tra secchi di zinco pieni di garofani, gerbere e rose. |
| Tobia, cane di quartiere | Un grosso cane dal pelo fulvo, con un orecchio dritto e l'altro piegato in avanti, che sonnecchia sullo zerbino del bar Sport di Quartiere Gelsi. Ha un collare di cuoio consumato con una piastrina d'ottone. Quando passa un bambino con la cartella si alza, si stira e gli trotta accanto fino alla fermata del tram. | Un grosso cane dal pelo fulvo, con un orecchio dritto e l'altro piegato in avanti. Ha un collare di cuoio consumato con una piastrina d'ottone. |
| Cercapersone nero | Un cercapersone nero e liscio, da agganciare alla cintura con la sua clip di plastica. Quando qualcuno ti cerca vibra e fa bip bip, e sullo schermino verde compare il numero del telefono da cui richiamare: poi tocca trovare una cabina e un gettone. | Un cercapersone nero e liscio, con la clip di plastica sul retro e lo schermino verde spento. |
| Utilitaria parcheggiata lungo il marciapiede | Una piccola utilitaria bianca a tre porte, un po' impolverata, ferma con due ruote a filo del marciapiede. La chiave è nel quadro e sul sedile c'è una cartina della città spiegazzata. Si apre la portiera, si gira la chiave, si mette la prima e si va per i viali, giù fino al fiume o su fino alla tangenziale. | Una piccola utilitaria bianca a tre porte, un po' impolverata, ferma a filo del marciapiede. La chiave è nel quadro. |
| Vespa 125 sul cavalletto | Una Vespa 125 verde acqua, un po' ammaccata sul parafango, parcheggiata sul cavalletto lungo il marciapiede. La chiave è rimasta nel blocchetto. Ci si sale in sella, si dà un colpo di pedale e si corre per i viali tra i tram e le Fiat, col vento in faccia. | Una Vespa 125 verde acqua, un po' ammaccata sul parafango, sul cavalletto lungo il marciapiede. La chiave è nel blocchetto. |
| Cabina telefonica grigia a gettoni e a scheda | Una cabina telefonica di lamiera grigia e vetro, imbullonata al marciapiede. Dentro c'è un apparecchio con la cornetta nera appesa al gancio, la fessura per i gettoni e quella per la scheda, un elenco del telefono gonfio d'umidità legato a una catenella. I vetri sono pieni di messaggi a pennarello lasciati dai ragazzi: «Marco ti aspetto alle 5 sotto il Duomo», «Giuly + Davide», «chi ha preso il mio Ciao lo riporti», numeri di telefono e cuori trafitti. Con un gettone o una scheda si chiama chiunque in città, e se ci si sbriga si prende la linea di Radio Ciok Ciok per una dedica. | Una cabina di lamiera grigia e vetro, imbullonata al marciapiede. I vetri sono pieni di scritte a pennarello. |
| Motrice del regionale per il mare | La prima carrozza del treno regionale che porta al mare, grigia a strisce verdi, quella che tira le altre tre. Davanti c'è il posto del macchinista con le leve e il fischio, dietro i sedili in finta pelle e i maniglioni per chi sta in piedi. Si ferma accanto ai marciapiedi delle stazioni, le porte a soffietto si aprono da sole, si sale, e via verso la costa coi finestrini che non si chiudono e l'aria che entra. | Una motrice grigia a strisce verdi, col muso basso e le finestre del macchinista. |
| Sedia da cucina di formica e tubo cromato | Una sedia da cucina con le gambe di tubo cromato, la seduta imbottita di finta pelle rossa e lo schienale di formica azzurra. È leggera, un po' traballante su una gamba, e ci si siede a tavola per la cena o per giocare a carte la sera. | Una sedia con gambe di tubo cromato, seduta di finta pelle rossa e schienale azzurro. |
| Straccio sporco d'olio | Un vecchio straccio di cotone a quadretti, nero di grasso e di miscela, di quelli che Samira Haddad tiene infilati nella tasca della tuta. Arrotolato su un bastone e acceso, fa una fiamma lunga e fumosa. | Un vecchio straccio di cotone a quadretti, nero di grasso e di miscela. |
| Mazzo di carte da briscola consumate | Quaranta carte napoletane con gli angoli arrotondati e i dorsi ingialliti. Gino le ha consumate in trent'anni di partite al bar Sport. Il fante di spade è rattoppato con lo scotch. | Un mazzo di carte napoletane con gli angoli arrotondati e i dorsi ingialliti, il fante di spade rattoppato. |
| Caschetto giallo | Un elmetto da cantiere giallo, rigato dai sassi e macchiato di calce, con il nome «SANGALLI» scritto a pennarello sulla nuca. Dentro c'è la fascia di cuoio consumata dal sudore. Sotto le lamiere della Linea 2 nessuno entra senza. | Un elmetto da cantiere giallo, rigato dai sassi e macchiato di calce, con un nome sulla nuca. |
| Quartiere Gelsi | Casermoni di otto piani attorno ai cortili, coi portoni dipinti di mille colori, il campetto di cemento e il bar Sport di Nando, dove il giovedì sera si riunisce il comitato degli inquilini. | Casermoni di otto piani attorno a cortili, con portoni dipinti di mille colori. In mezzo c'è un campetto di cemento. |
| Santuario di San Vito | In cima al colle sopra il borgo, il vecchio santuario tra i cipressi col grande prato, dove d'estate i pagossi celebrano i loro riti e si racconta della sposa scappata col carrettiere. | Un vecchio santuario bianco in cima al colle, tra file di cipressi scuri, con un grande prato verde davanti. |
| Ippodromo delle Mimose | Oltre la tangenziale, la pista di sabbia con lo steccato bianco e le scuderie che odorano di fieno, dove la domenica i pensionati puntano mille lire sul cavallo giusto. | Una pista di sabbia con lo steccato bianco e scuderie di mattoni. Dal fienile si sente odore di paglia e di terra bagnata. |
| Radio Ciok Ciok | due stanze piene di dischi in cima a un palazzo di via Garibaldi, con l'antenna sul tetto. Da lì escono notizie, dediche, telefonate in diretta e risate. | Un palazzo alto in cima alla via, con un'antenna sottile sul tetto e le finestre dell'ultimo piano accese. |
| Serre dell'orto botanico | Le grandi serre tropicali dell'orto botanico, umide e calde. Ci sono palme, felci giganti, liane, vialetti lastricati tra il verde fitto, vasche con le ninfee e il padiglione di vetro delle orchidee, dove il custode annaffia con la canna. | Serre di vetro umide e calde, piene di palme e felci giganti. Vialetti di pietra tra il verde fitto e vasche con le ninfee. |
