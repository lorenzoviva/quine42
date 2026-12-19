# ADR-0396 — La sede delle reti nei luoghi nuovi: la firma `nets` nel piano, la quota dal profilo, i ponti bassi, il distretto (densità, ruoli, blocchi), il bordo dei complessi, i fronti

Data: 2026-12-19 · Stato: accettato (task T730 del backlog, tappa C8 della catena delle scale) · Completa: ADR-0390 (le reti del mondo sui
confini, il grafo puro), ADR-0376 (il corso dell'idrografia nel luogo), ADR-0377 (la Media dal metro), ADR-0297 e ADR-0302 (i complessi e i
quartieri), ADR-0206 (i blocchi) · Nei luoghi nuovi di un mondo con le reti prende il posto di: le strade larghe come unica via di città
(ADR-0271, che resta per le vie dentro il luogo), il blocco preso da chi pianifica per primo (`claimBlock`, per i complessi)

## Contesto

Il grafo delle reti (ADR-0390, C7) dice che cosa porta ogni confine fra due luoghi, a che quota e con quali opere, ma nessun luogo lo
sapeva: restava da **posare la sede nei luoghi** e da scrivere lo strato sopra di loro, il **distretto** (lo studio di T696,
[`docs/design/catena-delle-scale.md`](../design/catena-delle-scale.md), §§ 2.1, 3.2, 6.1, 8.2 riga C8; lo studio di T679,
[`docs/design/reti-su-piu-blocchi.md`](../design/reti-su-piu-blocchi.md), § 5.4). L'autore ha deciso (15/12, D2 A di T696) che la densità
della griglia in città la dice il distretto, **per ambiente**: una via a ogni confine dove ci sono complessi o ambienti scritti per
l'isolato, una ogni due confini per gli altri abitati, nessuna nel borgo medievale. L'idrografia nei luoghi (I2, ADR-0376) e la Media dal
metro (TM2, ADR-0377) sono venute prima apposta: le strade nascono sapendo dove sono i fiumi, e la fascia di prova di un ambiente rispetta
il lotto di 4 × 4.

Tre vincoli hanno deciso la forma: (1) **uno strato non legge lo strato sotto né ciò che è caricato** (il mondo è lo stesso in ogni ordine
di caricamento); (2) **ciò che è scritto vince sul calcolo** (§ 2.3 punto 8 e § 3.6 dello studio: i tipi di rete, la libreria e l'atlante
cambiano a mondo acceso, e un luogo visto non cambia, né una cucitura si spezza); (3) **il costo del grafo è la lettura del suolo** (un
luogo a freddo vuole da 200 a 380 bozze del generatore, 3-8 secondi): non può pagarlo chi riapre un mondo, né fermare chi cammina.

## Decisione

1. **La firma `nets` nel piano** (`src/kernel/netsign.ts`, `ChunkPlan.nets`, `PlanNets`). Ogni piano che il kernel fa in un mondo con
   tipi di rete (sulla fascia di casa) porta i **testi** dei suoi quattro lati (le sedi di ogni confine, intere: rete, sezione coi
   terreni, quote e opere casella per casella) e dei suoi quattro angoli (il nodo: quota, quadrato, curve, capolinea, e di ogni braccio le
   caselle accanto al nodo), più il **ruolo** che il distretto gli ha dato. Un testo è una funzione del confine o dell'angolo: uguale per
   chiunque lo scriva. **Un luogo si posa dalla sua firma, mai dal grafo** (`SignedNets`: ciò che `placeSeat` legge di un luogo scritto):
   riaperto fra un mese con altri tipi di rete, un atlante cresciuto o nessuna rete, è il luogo che è stato visto, e non costa una lettura
   del suolo. **Chi compone accanto a un luogo scritto ne prende il lato e gli angoli che dividono** (`adopt`), qualunque cosa dica il grafo
   adesso: una cucitura non si spezza mai. La firma si legge senza fidarsi (regola 7, `readPlanNets`, entro `SIGN_LIMITS`): un testo che
   non regge si legge come niente, e il luogo ha una sede in meno, mai una rotta. Un piano senza il segno è di prima.
2. **La sede sulle caselle** (`seatGround` in `netseat.ts`, `LayoutOptions.seat` in `layout.ts`). Le caselle di una sede di superficie
   sono **del kernel**: scritte prima che giri il programma dell'ambiente e ferme per lui come il bordo (anche l'**angolo che una curva di
   raggio almeno 6 taglia**: il luogo dentro la svolta lo riserva prima), nessun lotto le prende, niente vi si posa (lo faranno i posti),
   nessuna rampa le muove, le strade larghe non le allargano. Ogni fascia che si cammina scrive il terreno che dice il suo tipo di rete
   (`tiles`, un codice della tavolozza che sia suolo aperto) o quello del mondo: la carreggiata il codice dei sentieri, il marciapiede il
   marciapiede della tavolozza se c'è, il ciglio il suolo che trova. Su un lato che porta una sede **il varco è sulla sede**, a metà lato,
   uguale per i due luoghi. Mai sul vuoto.
3. **La quota dal profilo, appuntata** (`Chunk.pins`, `chunkLevels(…, pinned)` in `relief.ts`). Ogni casella di sede sta alla quota del
   profilo della sua tratta, **assoluta** (non terra mossa relativa a un campo che cambia con ciò che è caricato), sul bordo come dentro:
   i due luoghi di un confine hanno la stessa quota per costruzione. La terra accanto piega verso la sede come attorno a un lotto (due
   livelli a casella); i lotti si adattano alle sedi, non il contrario. Col rilievo vero i dirupi restano e ciò che separa è un fianco.
   Ai client sottili le quote arrivano col luogo (`ChunkView.pins`, lette senza fidarsi con `readPins`).
4. **I ponti bassi.** Dove il profilo chiede un ponte (l'acqua della bozza, i fiumi dell'idrografia posati), e dove una fascia che si
   cammina passa sopra l'acqua della bozza (un fiume che corre lungo il confine, dentro la fascia: senza, l'asfalto lo copriva e il fiume
   spariva per un luogo; trovato nella prova nel browser), le caselle delle fasce che si camminano sono il **terreno ponte** del mondo, mai
   sotto il pelo dell'acqua che passano; il kernel fa prima i fogli dell'idrografia
   da cui un luogo si posa (`hydroReady`), così il suolo che le reti leggono ha già i suoi fiumi. Finché le opere non sono forme (C12) una
   tratta che chiederebbe un **viadotto o una galleria non c'è** (il ripiego «solo terra e ponti bassi» dello studio): mai una diga di
   terra alta dieci livelli.
5. **Il grafo nel mondo** (`Kernel.worldNets`). I tipi del mondo (`netKinds`), il suolo come lo ha un luogo nuovo (`netSource`, le bozze
   lette una volta e tenute), la densità del distretto di ogni luogo, i confini che il mondo tiene già. **I luoghi pianificati prima delle
   reti** stanno in `world/nets.json` (scritto una volta, la prima volta che un kernel trova tipi di rete nell'universo, legato al mondo
   della sua bibbia): su di loro e sui loro confini non si posa niente, e le linee girano o si fermano prima. **Il suolo si legge nelle
   pause** (`pumpNets`): il kernel chiede al grafo i luoghi davanti ai viandanti con un tetto di letture per tick, e la lettura che ne
   vuole di più si ferma e riprende alla pausa dopo con ciò che ha letto; un luogo aspetta le sue reti come aspetta i fogli
   dell'idrografia, tranne quello sotto i piedi di un viandante e chi genera a mondo spento, che leggono subito.
6. **Il distretto** (`src/kernel/district.ts`, strato 4 della catena). Tre cose, funzioni della carta del mondo e del seme:
   - **la densità della griglia** (`grid`: `every`, `sparse`, `none`) è un dato dell'ambiente (`EnvironmentDef.grid`) o del quartiere
     della regione (`QuarterSpec.grid`, che vince); un abitato che non dice niente ha una via ogni due confini, ciò che non è un abitato
     nessuna. `Kernel.districtAt` la dà dall'ambiente a cui un luogo è destinato: quello della sua regione dell'atlante, o fuori dalle
     regioni quello della sua contrada, tirato come lo tira il compositore (`wardEnvironment`);
   - **il ruolo di ogni luogo** di una città con la griglia (`drawnRole`, scritto nella firma): un isolato di case, una **piazza** (dove
     si incontrano almeno due vie: lastricata, senza edifici) o un **parco** (la terra com'è). **Un luogo che nessuna via tocca non è mai
     abitato**: così in città ogni luogo abitato tocca una via per costruzione. Un complesso è un isolato che il kernel tesse intero;
   - **i blocchi** di più luoghi (`blockCell`, `blockDrawn`, `Kernel.districtBlock`): una cella di 2 × 2 luoghi fra le linee della
     griglia rada, tirata dal seme, **mai a cavallo di un confine che porta una sede** (di nessun livello), sulla terra, di una regione
     sola. I suoi quattro piani si scrivono insieme dal suo primo luogo, chiunque dei quattro sia chiesto per primo: non decide più chi
     pianifica per primo. Anche una struttura Gargantuesca non prende più un blocco attraverso una sede (`blockFree`).
7. **Il bordo dei complessi e la quota del lotto** (`openMask`, `openRing`, `BlockMark.level`, `BlockMark.open`, `OPEN_MARK`). Dove il
   lotto di un complesso dà su una sede i vani del suo anello **non si disegnano**: lì c'è il marciapiede della sede (il lotto riservato
   lascia le caselle della sede, la forma porta nell'id i lati aperti, girati come guarda). Il lotto sta **alla quota delle sedi** su cui
   dà (la mediana delle loro caselle), non a quella del rilievo. La massa non cambia: gli edifici stavano già nei dieci per dieci di mezzo.
8. **I fronti dei lotti** (`lotFronts`, `Kernel.lotFrontsOf`): i lati di un lotto che danno su una via entro tre caselle, ciò che un
   edificio riceve come «la strada». In questo task sono calcolati e dati; chi li usa (le botteghe sul fronte, i passi carrai, le
   stazioni) viene dopo.
9. **Il validatore degli ambienti** (`validateEnvironment`, `TRIAL_STRIP`): `grid` è uno dei tre; un ambiente che lo dice è provato anche
   con la **fascia delle vie fra le bozze di prova**, posata come il kernel posa una sede (quattro caselle, ferme): sui quattro lati per
   `every`, su due per `sparse`. I suoi edifici reggono la Media anche lì (mai più stretti di 4 × 4), e un ambiente che dice `every` deve
   lasciare un edificio nell'isolato di 10 × 10.
10. **Compatibilità e versione.** Un universo senza tipi di rete è com'era (il seme non ne ha: li scriverà la Genesi delle reti); un
    piano senza il segno resta com'è; campi nuovi e facoltativi, nessuna migrazione: `KERNEL_VERSION` 0.14.18 (`Z`).

## Conseguenze

- **Lo stesso mondo in ogni ordine**: provato su colline e Far West in tre ordini di caricamento (caselle, quote, firme, lotti, blocchi),
  con le sedi continue oltre ogni bordo e un corpo che percorre ogni tratta, anche sui binari, sugli archi e sui ponti
  (`tests/reti-luoghi.test.ts`, `tests/reti-distretto.test.ts`).
- **Il costo**: il primo luogo di un mondo legge a freddo da 200 a 380 bozze (3,5 s con due tipi di rete nelle colline, 7,7 s con tre); i
  seguenti da 0 a 55 (20-660 ms); un luogo già scritto niente. Nelle pause una lettura ogni due tick.
- **Le firme pesano**: da 90 a 330 caratteri a lato o a nodo nel piano di un luogo di città.
- **Sul filo** un campo nuovo dal server ai client (`pins`); niente di nuovo dai client al server.
- **I blocchi sono più rari dove passa una maestra**: circa metà delle celle di una città di prova hanno una linea dentro, e non sono un
  blocco; per questo una cella su tre è tirata (`DISTRICT_SHARES`, da misurare nel gioco).

## Che cosa resta ai task dopo

I tipi di rete degli universi, del seme e a mondo acceso, e il Cartografo che dice `grid` (C10); i posti, la segnaletica e la sosta sul
marciapiede (C9); le reti sulla terra vista coi cantieri (C11: qui un luogo di prima ferma la rete); le opere come forme, i fianchi (C12);
ciò che non sta a terra (le sedi `above`, `under`, `deep` sono nella firma e non sulle caselle: C13, C18); i binari coi mezzi (C15); un
distretto a programma (il foglio c'è, ADR-0390) e gli impianti (C20); le porte dei lotti girate verso il fronte.
