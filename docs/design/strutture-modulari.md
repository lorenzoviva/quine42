# Le strutture modulari e «seamless»: tasselli tessuti a WFC sopra i luoghi, sostituzione e sovraimpressione, i pianeti (T522)

Data: 2026-11-27 · Richiesta: l'autore, 26/11 ([`docs/userchats/to-do-2026-11-26.md`](../userchats/to-do-2026-11-26.md), «Le strutture
seamless»: le villette di `neapolis`, parallelepipedi con note brutaliste, piccole e singole; comporle in strutture più grandi e complesse,
applicate all'universo come sostituzioni o in sovraimpressione; [marian42](https://marian42.de/article/infinite-wfc/) e i pianeti a WFC) ·
Nasce da T458 (le parti del mondo, [`scultori-specializzati.md`](scultori-specializzati.md) § 4), T472 (ADR-0243), ADR-0206 e ADR-0208 (il lotto
di più luoghi), ADR-0174 e ADR-0176 (`wfc` nel motore e nel mondo), T500 ([`markov-allineamento.md`](markov-allineamento.md): la `wfc` che
diverge apposta) · Prototipo: [`lab/strutture-modulari/`](../../lab/strutture-modulari/README.md), `npx vite-node lab/scripts/strutture-modulari.ts` ·
**Seconda prova (T543, 27/11)**: [`lab/strutture-modulari/grande/`](../../lab/strutture-modulari/grande/README.md),
`npx vite-node lab/scripts/strutture-modulari-grandi.ts`; il riquadro qui sotto, il § 10.2 e la catena nuova nel § 11. **Terza prova (T557,
27/11)**: [`lab/strutture-modulari/estratti/`](../../lab/strutture-modulari/estratti/README.md), `npx vite-node lab/scripts/strutture-modulari-estratte.ts`;
il secondo riquadro, il § 12 e la catena ripianificata nel § 11. **Quarta prova (T559, 28/11)**:
[`lab/strutture-modulari/conferma/`](../../lab/strutture-modulari/conferma/README.md), `npx vite-node lab/scripts/strutture-modulari-conferma.ts`; il
riquadro «Dopo la quarta prova» e il § 13. **Quinta prova (T568, 29/11)**: [`lab/strutture-modulari/coerenti/`](../../lab/strutture-modulari/coerenti/README.md),
`npx vite-node lab/scripts/strutture-modulari-coerenti.ts`; il primo riquadro, il § 14 e la catena ripianificata nel § 11.

Niente codice del gioco: lo studio dice che cosa servirebbe, perché, quanto costa e in che ordine; ogni fatto sul kernel di oggi (0.10.x) è
letto nel codice, col file. Il codice nuovo sta solo in `lab/`: un set di tasselli nello stile delle palazzine di `neapolis`, la lettura delle
loro facce dai voxel, il tessuto a WFC sopra 3 × 3 luoghi e le sue misure. **Nessun modello è stato chiamato** e nessun file del gioco è
cambiato.

**I nomi** (ADR-0117: «modulo», «blocco», «pezzo», «composizione», «cella» e «prefabbricato» sono già presi): un **tassello** è il mattone del
tessuto, un programma della grandezza di uno o più **vani** (il vano: 2 × 2 caselle e un piano); il **set di tasselli** è ciò che lo Scultore
scrive una volta per stile; il **tessuto** è ciò che il kernel compone coi tasselli sopra i luoghi; la **massa** è lo scheletro che lo precede
(quanti piani ha ogni colonna, dove salgono le scale); il **tessuto di base** è la massa vestita senza onda, valido per costruzione. In inglese
nel codice: `Brick`, `BrickSet`, `Bay`, `Fabric`, `Massing`, `baseFabric` (§ 15).

## Dopo la quinta prova (T568, 29/11)

L'autore ha risposto a T559 il 28/11: i set estratti dai modelli del banco sono pieni di dettagli ma **incoerenti, strani, irrealistici**, il tetto
della locanda diventa una terrazza piatta; **i quartieri di T543 restano il riferimento**. La causa: tasselli di modelli diversi mescolati dalla `wfc`
vano per vano, senza nessuna scelta che valga per l'edificio intero. E **la massa dipende dall'universo**: in `neapolis` quella di T543 più le
villette e qualche grattacielo, brutalisti; in `aurora` mai oltre tre piani, case piccole staccate da una strada o da un vialetto, coi giardinetti;
lo steampunk in mezzo. La quinta prova (§ 14, [`lab/strutture-modulari/coerenti/`](../../lab/strutture-modulari/coerenti/README.md)) riparte dal set
e dalla via A di T543, senza chiamate. In breve:

1. **La `wfc` decide solo la struttura**: i tasselli di T543 senza finestre né decori (un **set strutturale** per ambientazione, 45-51 tasselli);
   stanze, porte, corridoi, scale, nuclei, portici, cortili, giardini, terrazze.
2. **Ogni edificio sceglie una volta, prima dell'onda**: la massa scrive in un **livello degli edifici** un simbolo per edificio, la sua
   **tipologia** (stile, tavolozza, finestre, ritmo delle campate, balconi, cornici, zoccolo, pian terreno, tetto), tirata a sorte una volta
   da una regola MarkovJunior della massa stessa; il kernel ne fa le **maschere** dell'onda: **mai un passaggio fra due edifici** (il muro di
   confine), una porta su ogni vano di una bottega sulla strada, la porta in cima alla scala esterna, il recinto del giardino sulla strada.
3. **Il dettaglio è un passo di vestizione sopra la massa**: il kernel impagina ogni facciata dalla tipologia (gli stessi assi a ogni piano) e **un
   programma MarkovJunior** solo la disegna (cornici, persiane, davanzali, timpani, archi, oblò, balconi con la ringhiera, marcapiani, cornicioni,
   bugnato, pluviali, insegne, il graticcio con le saette, le lame di una torre).
4. **Il tetto è un passo suo**: un programma MarkovJunior lo alza livello per livello sul contorno della massa (a padiglione o a falde, due
   pendenze, comignoli, abbaini); **una terrazza resta solo dove una scala arriva**, mai per caso.
5. **Le masse per ambientazione** misurate contro le premesse: `aurora` 0 % di case che si toccano, mai oltre tre piani, 69 % di verde;
   `neapolis` la massa di T543 (84 % dei palazzi accostati) coi «bassi» spezzati in edifici loro, la villetta e la torre di dieci piani sui loro lotti.
6. **La coerenza in numeri, accanto a T543 e T559**: finestre una sopra l'altra 92-100 % (T543 45-57 %, T559 0-39 %), campate a ritmo 62-86 %
   (T543 4-7 %, T559 0 %), campate con un'apertura 89-100 % (T543 47-50 %), una forma di finestra e un colore per edificio; il dettaglio raddoppiato
   dalla vestizione (bordi di materiale 20-36 % contro il 13 % di T543).
7. **La regola 10** dopo la ricucitura: pian terreno 99-100 %, piani alti 97-100 %, scale 100 %; **il cammino del kernel concorda col grafo in tutti
   gli otto terreni**, dopo aver trovato tre tasselli di T543 che chiudevano una porta senza che le facce lo dicessero. **Nei tetti del mondo**: il
   motore riscrive l'onda uguale in tutti i terreni, un blocco intero in meno di 5 s.
8. **La catena** (§ 11) è ripianificata sul set strutturale, le tipologie e i due passi (M1-M7, circa il 38 % più la prova pagata); le domande, comprese
   quelle di T543 e T559 che valgono ancora, in un file solo: [`docs/pipeline/domande/T568.md`](../pipeline/domande/T568.md).

## Dopo la quarta prova (T559, 28/11)

L'autore ha chiarito il 27/11 che i modelli «statici» da cui estrarre i tasselli sono quelli ricchi del giro di conferma del banco
(`lab/banco/conferma/`, T173), non le strutture povere di `neapolis` e `mesa`; ha scelto **`moderna`**, **`steampunk`** e **`locanda`**; i quartieri
di T543 restano validi e il **metro è il loro dettaglio**. La quarta prova (§ 13, [`lab/strutture-modulari/conferma/`](../../lab/strutture-modulari/conferma/README.md))
lo fa, senza chiamate. In breve:

1. **Tre set** da due modelli ciascuno: `moderna` **52 tasselli**, `steampunk` **65**, `locanda` **46**. L'estrattore di T557 è affinato per i
   modelli ricchi: i piani portati sui vani (34-36 voxel a 20 per casella → 32 a 16), **i mobili e le scale riconosciuti per forma** e non per nome
   (la scala di `moderna/1` è «legno» come i mobili), le scale rese rampa (un gradino di 4 voxel a 20 è più del passo a 16).
2. **Tre programmi completi** (18,5-20,3 mila caratteri, 127-148 simboli): le masse `ville` (ville sole nei giardini, uno-due piani),
   `officine` (due-tre piani), `locande` (2 × 2, da uno a tre piani, rade sulla strada maestra); l'onda; la ricucitura in MarkovJunior; la
   vestizione; i voxel. Nei tetti del mondo, sul lotto e sul blocco, in 0,36-0,53 s.
3. **La massa è un inviluppo** (`MassingSpec.roles`): l'orlo di un'impronta può essere porticato, un piano sopra terrazza; con la massa rigida di
   T557 l'onda rifiutava ogni blocco di `moderna` e `steampunk`. **Le impronte che un set regge si misurano** in pochi secondi (D4 di T557) e le
   masse le usano: **48 semi su 48** accettati.
4. **La regola 10**: la ricucitura MJ porta i piani alti dallo 0-23 % al **64-92 %**, il pian terreno al 90-100 %; quella del kernel di T543 non
   apre niente. Il cammino del kernel conferma `steampunk` (nessuna differenza), in `moderna` e `locanda` 10-12 vani a blocco solo sul grafo.
5. **Il dettaglio**: per superficie i set estratti superano T543 (bordi di materiale 27-34 % contro 13 %, rilievo 17-21 % contro 12-13 %); per
   quartiere no: T543 è pieno, coi giardini e i tetti arredati, i quartieri di T559 sono radi sul selciato, e `moderna` ha ancora qualche lama di
   vetro. Le domande, quelle di T557 aggiornate e le nuove, in un file solo: [`docs/pipeline/domande/T559.md`](../pipeline/domande/T559.md).

## Dopo la terza prova (T557, 27/11)

L'autore ha risposto a D/T543 il 27/11 (A a D1, D2, D4, D5; D3 così; D6 A senza la «serie»; D7 A, ma i set crescono a mondo acceso e un pianeta
ha più tipi di edificio) correggendo la seconda prova in sei punti: un set è **un modello, un programma MarkovJunior**; **solo la parte
edilizia**; **una cinquantina di tasselli per edificio**; i tasselli **si estraggono dai modelli statici** che il Concilio ha scritto usando
MarkovJunior come un CAD; **la massa è parte del modello**; **la ricucitura è in MarkovJunior**, nel modello, e cambia col seme; e in posti come
`mesa` **taverne di al più tre piani**, con una massa e un set loro. La terza prova (§ 12, [`lab/strutture-modulari/estratti/`](../../lab/strutture-modulari/estratti/README.md))
fa tutto questo, senza chiamate. In breve:

1. **Due set estratti** da due modelli statici sul disco: la «Palazzina di tufo (grande)» di `neapolis` (Opus 5.5, 4 semi) dà **49 tasselli**, la
   «Locanda del Cinghiale» di `mesa` (la taverna che il Far West indossa, 3 semi) **65**. L'estrattore taglia il modello nei vani di T522/T543
   (32 voxel, il solaio in fondo a ogni vano), toglie antenne, panni, botti, panche e comignoli, legge le facce dai voxel e unisce in un tassello
   di più vani ciò che una scala attraversa.
2. **Ogni set è un programma solo** (`programmi/neapolis.xml`, 19 mila caratteri; `programmi/mesa.xml`, 25 mila): la **massa** (palazzine sole di
   2 × 2 a 4 × 4 vani, da uno a tre piani; per `mesa` piccoli edifici sul fronte della strada maestra, uno-due piani e a volte tre, lotti vuoti),
   l'**onda** sulle firme del set, la **ricucitura scritta in MarkovJunior** (porte, rampe interne e **scale esterne** aperte una alla volta a caso,
   finché niente si raggiunge più), la **vestizione** (una `map`) e i **voxel**. Gira sul motore del gioco **dentro i tetti del mondo**, su un lotto
   e sul lotto di un blocco (480 voxel di lato) in **0,35-0,7 s**, la ricucitura in 2-6 ms.
3. **La regola 10**: la ricucitura MJ porta il **pian terreno al 100 %** (l'onda sola 45-82 %) e i **piani alti all'85-93 %** (l'onda sola 0-13 %);
   quella del kernel di T543 sulla stessa onda non apre quasi niente (con i tasselli estratti non c'è un vano diverso con un passaggio in più:
   ricucire vuol dire scolpire). Il **cammino del kernel** sui voxel conferma il grafo in `neapolis` (142 vani su 143); in `mesa` 8 vani su 76
   sono raggiunti solo sul grafo, oltre una rampa interna.
4. **Quello che costa**: il taglio a vani regolari attraversa i ritmi della sorgente (le finestre ogni 10 voxel, i vani ogni 32), quindi le facce
   reggono solo come pieno o vuoto in blocchi di 8 voxel (qualche finestra tagliata a metà); una scala in un angolo rende unica la facciata che
   tocca (serve la copia della sorgente senza scale); 255 simboli in un programma bastano solo senza le quattro rotazioni; la locanda (pianta a
   L, falde a più altezze) si ricompone meno della palazzina e 3 semi su 8 del suo blocco l'onda li rifiuta (da collaudare).
5. **La catena** (§ 11) è ripianificata: l'estrattore nel kernel, il complesso dell'Architetto con la ricucitura MJ generata dal set, i set che
   crescono a mondo acceso (uno all'arrivo su un pianeta, poi altri, più tipi di edificio per pianeta), le masse per ambientazione, niente serie
   allo stesso seme; le domande in [`docs/pipeline/domande/T557.md`](../pipeline/domande/T557.md).

## Dopo la seconda prova (T543, 27/11)

L'autore ha risposto a D/T522 il 27/11 (la via A attesa migliore, stanze più grandi, la massa dell'Architetto, i tetti raggiungibili, tanti set
per universo e per pianeta) e ha chiesto una seconda prova con un set grande prima di implementare. La prova è nel § 10.2, la catena nuova nel
§ 11, le domande in [`docs/pipeline/domande/T543.md`](../pipeline/domande/T543.md). In breve:

1. **Un set grande**: 151 tasselli in tre stili di `neapolis` (palazzina, case popolari, villa), 274-287 motivi per stile con le simmetrie; la
   massa come **programma MarkovJunior dell'Architetto**, eseguito dal motore del gioco (D3 B).
2. **La via A funziona oggi nel motore e nei tetti del mondo**, su un lotto e sul lotto di un blocco di luoghi (480 voxel di lato): l'onda del
   blocco in circa un secondo, poche contraddizioni (1-4 tentativi), quasi tutto il set usato (circa 5 bit contro i 3,7 di T522). Il quartiere di
   3 × 3 luoghi no: la via A è un complesso per lotto o per blocco.
3. **Stanze di almeno 2 × 2 vani (4 × 4 caselle) per costruzione**, da una regola delle facce (un pavimento dentro incontra solo un pavimento
   dentro o una porta; una porta solo una porta o l'esterno) e porte sempre allineate (la faccia dice dove sta il varco).
4. **Il WFC da solo non fa la regola 10 nemmeno con il set grande** (i piani alti al 66-75 %), ma **la ricucitura dopo l'onda sì**: il kernel
   trasforma un muro in porta dove una stanza non si raggiunge, rivestendo i due vani con motivi che incontrano ancora i vicini; pian terreno e scale al 100 %, piani alti
   al 98-100 %, tetti al 90-95 %, in pochi millisecondi.
5. **La via B** (il tessitore sopra i luoghi) è senza cuciture e uguale in ogni ordine, ma il suo collaudo per regione è ottimista (piani alti
   74-81 %) e costa 6-22 s ogni 3 × 3 luoghi; con la ricucitura sul quartiere intero arriva dove la A ricucita (100 % dei piani alti, 91 % dei
   tetti), ma non è più uguale in ogni ordine.
6. **La via raccomandata è la A** (gira oggi, costa un quinto a luogo, la stessa varietà e, ricucita, la stessa regola 10 della B, il modello «un
   set, un modello, tante strutture»), con
   tre cose del kernel: il set di tasselli-programmi con le facce lette dal kernel (il tileset di
   MarkovJunior scritto a mano sarebbe 2,6 milioni di caratteri per stile), la ricucitura dopo l'onda, i semi collaudati. La B è rimandata a
   quando serviranno quartieri senza cuciture o la sovraimpressione. La catena scende dal 46 % al 34 % (§ 11).

Il testo dal § 1 al § 9 è quello di T522 (la via B), con le note della seconda prova dove cambia qualcosa.

## In breve (la prima prova, T522)

1. **Si può fare, e il risolutore c'è già.** Quello della `wfc` di MarkovJunior (`WfcSolver` in `src/mj/wfc.ts`, ADR-0174) prende così com'è un
   set di tasselli: i motivi (ogni vano di un tassello con le sue rotazioni), i pesi, il propagatore, i divieti iniziali, i tentativi da un
   seme. Il prototipo tesse 3 × 3 luoghi di `neapolis` (27 × 27 vani, 5 piani) in circa 3 s in Node (15 s col collaudo della regola 10), **senza
   mai un bordo che non combacia fra due luoghi e con lo stesso risultato in qualunque ordine i luoghi entrino nel mondo** (su ogni seme).
2. **Le facce non si dichiarano: il kernel le legge dai voxel.** Una faccia di un vano è aria, muro, parapetto, passaggio (alla sua quota) o
   porta; due vani possono stare accanto secondo una tabella del kernel che è la regola 10 in piccolo (una porta non dà mai sul vuoto né su un
   muro, un pavimento non finisce nell'aria). Le facce interne di un tassello di più vani (una scala, un nucleo) incontrano solo la loro
   compagna. È ciò che marian42 scrive a mano coi suoi connettori, fatto dal kernel: lo Scultore non può dichiarare una porta che non c'è.
3. **Il WFC da solo non rispetta la regola 10.** Senza uno scheletro, le stanze ai piani alti raggiunte da una strada sono l'**1-2 %**: il WFC
   vede solo coppie di vani, la raggiungibilità è globale. È il limite noto (ModernHouse di MarkovJunior rimedia con `path` dopo la sua
   `wfc`; marian42 lo dà come il motivo per cui il suo WFC infinito di allora «non è adatto a un gioco commerciale»).
4. **La ricetta che regge** (misurata): (a) **la massa prima** — quanti piani ha ogni colonna, i cortili, i nuclei scala, i ponti: deterministici
   dal seme, mai lasciati al WFC; (b) **un tessuto di base** valido ovunque, la massa vestita senza onda dal kernel; (c) **il WFC a pezzi come
   modifica del tessuto di base** — angoli, poi bordi, poi interni dei luoghi, ognuno coi margini fissati al tessuto di base e accettato solo se
   tutte le sue stanze restano raggiungibili, altrimenti resta il tessuto di base. È il metodo di Boris the Brave («modifying in blocks») e di
   marian42 2023, posato sulla griglia dei luoghi come oggi i varchi. Risultato: **0 coppie di vani incompatibili, 0 regioni perse, stesso
   risultato in ogni ordine; stanze raggiunte il 92 % a terra e l'83 % in alto** (il tessuto di base da solo il 99 %).
5. **Le trappole trovate**: un tassello con due capi che vogliono un seguito (il ponte) fa catene senza fine su una fila di vani bassi — il
   «tunnel infinito» di marian42: i ponti li deve dichiarare la massa; due bordi che immaginano in due modi lo stesso vano dell'interno rompono
   l'interno (coi margini liberi il 14 % delle regioni resta senza soluzione e un quartiere ha centinaia di coppie incompatibili): i margini
   vanno fissati al tessuto di base; una porta d'angolo è chirale (le sole rotazioni non bastano); una scala si prova col cammino del kernel,
   non con le facce (la chiocciola in 2 × 2 caselle non si sale; il pianerottolo dev'essere più profondo dell'impronta del corpo; sotto la prima
   rampa ci vuole pieno).
6. **Il costo in chiamate è quello di un set, una volta**: uno Scultore che scrive 15-25 tasselli piccoli costa quanto una o due strutture di
   oggi (0,3-1,5 $), poi **zero** per ogni luogo tessuto: il tessuto è del kernel, dal seme. In memoria un luogo tessuto è un indice di motivo
   per vano (810 byte), a schermo una mesh per motivo ripetuta a istanze, come i modelli dei terreni (`InstancedMesh` in `src/render/terrain.ts`).
7. **Sostituzione e sovraimpressione sono la stessa macchina** con vincoli diversi: sostituzione = il tessuto prende i lotti (o il lotto di un
   blocco di luoghi, ADR-0206/0208) al posto delle strutture di oggi; sovraimpressione = le case che ci sono restano vani fissi e il tessuto
   cresce attorno e sopra (sopraelevazioni, portici sulle strade, ponti), con le strade che a terra restano strade. Il prototipo fa le due.
8. **I pianeti**: nel nostro gioco un pianeta è una fascia dello stesso piano (ADR-0236), quindi il tessuto vale lì com'è; servono set per
   pianeta (colonie, stazioni del vuoto) e, per il globo da lontano, la massa (funzione pura del seme) dipinta nei livelli di dettaglio. Il
   terreno dei pianeti a WFC non lo consiglio ora: il rilievo vero e la rete della regola 10 (ADR-0250, ADR-0256) fanno già quel lavoro.
9. **Otto task** (§ 11, M1-M8, circa il 46 % della scala più una prova pagata), da approvare; **sette domande** in
   [`docs/pipeline/domande/T522.md`](../pipeline/domande/T522.md), ognuna col consiglio.

## 1. Che cosa chiede l'autore, nel gioco

Le «villette» di `neapolis` sono le case comuni del mondo (`commonHouse` del manifest di `world.terrain`: «una palazzina di tufo intonacata di
ocra, con balconi di ferro, persiane verdi e tetto piano con le antenne»): due voci della libreria, `casa-comune-structure-f2e1f8de` (la Grande,
riscolpita da Opus 5.5, 100 × 100 × 80 voxel a 16 per casella, 6,25 caselle di lato) e `casa-comune-building-…` (la piccola, 25 × 25 × 24 a 8).
Ogni lotto senza una struttura chiesta veste la casa comune della sua classe a un seme suo (`lotsOf` in `src/kernel/kernel.ts`): da qui la
città di parallelepipedi singoli. La Grande (seme 1, viste in testo): un corpo di circa 84 × 82 voxel, due piani e il parapetto, finestre con le
persiane, balconi, il portone in mezzo al fronte, le antenne sul tetto.

Comporre questi blocchi è, in architettura, ciò che il brutalismo ha fatto con le cellule prefabbricate: Habitat 67 (354 cellule uguali
impilate sfalsate, i tetti di sotto come terrazze di sopra), le Vele di Scampia (a Napoli: corpi a gradoni coi ballatoi), il Corviale. Nel gioco
vuol dire due cose, che l'autore nomina:

- **sostituzione**: dove oggi ci sarebbero più villette singole (più lotti, o i luoghi di un blocco), c'è un complesso unico di tasselli;
- **sovraimpressione**: le villette restano, e sopra e attorno a loro cresce il tessuto: piani aggiunti (le sopraelevazioni, molto
  napoletane), portici sulle strade, ponti e ballatoi fra una casa e l'altra.

E «seamless» vuol dire che il tessuto non si ferma al bordo di un luogo: continua nel luogo accanto senza cuciture, in qualunque ordine i luoghi
entrino nel mondo.

## 2. Che cosa insegnano i riferimenti

Letti per questo studio (26-27/11); il post di r/Unity3D non si è potuto leggere (Reddit rifiuta i lettori automatici).

| | che cosa fa | che cosa prendiamo |
|---|---|---|
| marian42, [2019](https://marian42.de/article/wfc/) (la demo [su itch](https://marian42.itch.io/wfc), sorgente MIT) | ~100 moduli fatti a mano; ogni faccia ha un connettore (un numero, più «girato / non girato / simmetrico» sui lati, l'indice di rotazione o «invariante» sopra e sotto); i vicini si ricavano dai connettori, più regole di esclusione; aria in cima, pieno in fondo; il mondo cresce attorno al giocatore con un **backtracking** che a volte torna molto indietro e rigenera anche dove sta il giocatore; **il risultato dipende dall'ordine in cui si esplora**; avverte del «tunnel infinito» (un pezzo dritto senza un pezzo che lo chiuda) | le facce come connettori ricavati, non come elenchi di vicini; aria e pieno ai bordi verticali; la trappola delle catene |
| marian42, [2023](https://marian42.de/article/infinite-wfc/) | rinuncia al backtracking: una mappa periodica 8 × 8 × 8 fatta prima, delle «toppe» fatte prima per i bordi, poi ogni pezzo del mondo rigenerato sfasato di 4 blocchi a partire dalle toppe che tocca, **scelte a caso ma in modo deterministico**: ogni pezzo si genera da solo, in parallelo, sempre uguale; **se fallisce resta la toppa**; i biomi variando i pesi dei moduli per regione; il terreno come mappa di altezze a gradini di ±1 con toppe per forma | l'indipendenza dall'ordine, il «resta la toppa» (il nostro tessuto di base), i pesi per regione |
| Boris the Brave, [Infinite Modifying in Blocks](https://www.boristhebrave.com/2021/11/08/infinite-modifying-in-blocks/) | da una soluzione di sfondo, strati di blocchi sfalsati del 50 %: ogni blocco dipende da due dello strato prima, 12 in tutto, quindi **una funzione pura del seme e della posizione**; circa 4 volte il lavoro; un blocco che fallisce lascia lo strato di prima; ciò che è più grande di un blocco non si rappresenta | il principio: sempre una soluzione valida, modificata a pezzi in un ordine fisso di strati |
| MarkovJunior: Apartemazements, ModernHouse, SeaVilla (nel laboratorio, ADR-0174) | la `wfc` a tessere su una griglia grossa che le regole hanno disegnato (la massa), poi altre regole sul risultato; ModernHouse dopo la sua seconda `wfc` ricollega con `path` «le porte che possono essere state chiuse» | la massa prima e il dettaglio dopo; la connessione è un passo a sé |
| [PlanetSmith](https://planetsmith.world/) | un gioco (sandbox su pianeti sferici interi, «costruzioni a blocchi esagonali»); la pagina non dice come genera, né se usa il WFC | niente di tecnico |
| [r/Unity3D, pianeti esplorabili](https://www.reddit.com/r/Unity3D/comments/1w1kgup/im_trying_to_generate_entire_explorable_planets/) | non letto (Reddit rifiuta) | — |

## 3. Che cosa c'è già nel gioco

- **La `wfc` nel motore e nel mondo** (ADR-0174, ADR-0176): tessere da un tileset di `models/` (`<tileset>` con `<tiles>` e `<neighbors>`), le
  rotazioni, il propagatore, l'onda, fino a `tries` tentativi da un seme; nel mondo dentro tetti stretti (`WORLD_NODE_LIMITS` in
  `src/kernel/validator.ts`: 32 768 celle d'onda, 1 024 motivi, 100 tentativi scritti, 32 MB) e un tileset si valida da solo (`tilesetErrors`,
  al più `MAX_RULE_FILE` 100 000 caratteri). Un programma dello Scultore può già usare un tileset di `models/` (`libraryResources` lo elenca
  nella richiesta), ma nessun universo ne ha. L'allineamento A1 (T500, T525-T539) porta la `wfc` all'originale (A1-5) e i suoi modelli come
  esempi (A1-11, T536).
- **Le parti del mondo** (ADR-0239 punto 9, ADR-0241, ADR-0243): programmi `models/part-*.xml` di un mestiere, con un contratto e un nome dal
  testo, verificati dal kernel (la stessa griglia su ogni seme), una carta ciascuna, che viaggiano con chi le include. Un set di tasselli è una
  parte del mondo di un tipo nuovo: non si include con `<import>`, si tesse.
- **Il lotto di più luoghi** (ADR-0206, ADR-0208): un blocco di 2 × 2 o 3 × 3 luoghi con un lotto nel mezzo, gli altri luoghi col piano del
  kernel senza chiamate, caricati insieme, la regola 10 sull'anello. È il posto naturale della prima sostituzione.
- **I bordi fra luoghi si decidono prima, da un hash** (`src/kernel/layout.ts`: «deterministic gates on every edge … both sides agree: same edge,
  same hash», l'anello di bordo congelato; `blockGates`, `gateEdgeLevel`): lo stesso principio del tessuto a pezzi.
- **Le strutture del mondo riusate a un seme nuovo** (ADR-0247): un concetto, molti edifici. Il tessuto è il passo dopo: molti tasselli, un
  complesso.
- **Le forme condivise e le istanze**: due entità con la stessa forma hanno la stessa mesh (la chiave della forma, ADR-0108,
  `src/render/forms.ts`); i modelli dei terreni di un luogo sono già `InstancedMesh`, uno per geometria (`chunkView` in `src/render/terrain.ts`).
- **La regola 10 dentro le strutture** si misura col cammino del corpo sui voxel (`walkIn`, `reachableStoreys` in `src/kernel/forms.ts`,
  `roomsReached` in `src/kernel/interior.ts`): lo stesso che il prototipo usa per controllare il grafo dei tasselli.

## 4. I tasselli come parti del mondo

### 4.1 Il tassello e il vano

**Il vano** è 2 × 2 caselle e un piano: 32 × 32 × 32 voxel a 16 per casella (`STRUCTURE_VPT`), il solaio a z 0-1, i muri di 2 dentro il vano,
un piano di 32 da pavimento a pavimento (le `PARTS` dell'Architetto: porta 11 × 30, piano 30 di luce). Un luogo di 18 caselle è 9 × 9 vani; la
villetta Grande (6,25 caselle) ne occupa circa 3 × 3. Più piccolo (1 casella) vorrebbe quattro volte i vani e tasselli che non contengono una
stanza (1,75 caselle di lato al minimo); più grande (3 × 3 caselle) farebbe un vano per stanza, ma la massa a gradini di sei caselle.

**Un tassello** è uno o più vani (una stanza d'angolo è 1 × 1 × 1, la scala dritta 1 × 2 × 2, il nucleo 1 × 2 × h). Nel gioco ogni tassello è
un programma MarkovJunior (regola 11) con la scatola dei suoi vani; il set dice il peso di ognuno e se la sua cima vuole un soffitto (una
stanza) o resta aperta (un tetto, una strada). Il kernel taglia un tassello di più vani e dà alle sue facce interne un'etichetta che incontra
solo la compagna (marian42: «tagliare il blocco grande in blocchi di 1 × 1 × 1 con connettori che non si usano altrove»).

**Le varianti per seme**: un tassello può variare col seme (le finestre, le antenne, i panni stesi) solo se le sue facce restano le stesse su
ogni seme che il mondo gli dà, controllate come le parti del mondo controllano la stessa griglia (`sameGridErrors`, ADR-0243): è il «modelli
variabili, riutilizzati cambiando il seme» del to-do dello stesso giorno.

### 4.2 Le facce lette dai voxel

(La seconda prova ha aggiunto quattro regole a questa tabella: dentro e fuori, il pavimento dentro che incontra solo un pavimento dentro o una
porta, la porta che incontra solo una porta o l'esterno, dove sta il varco lungo il lato; § 10.2.)

Il prototipo (`lab/strutture-modulari/facce.ts`) legge ogni faccia laterale sulla fascia dei due strati esterni del vano più il primo dentro:

| classe | quando | si accosta a |
|---|---|---|
| **A** aria | niente di pieno nella fascia | A, W, R |
| **W** muro | niente passaggio, pieno sopra 10 voxel | A, W, R, P (un muro chiude il pavimento accanto) |
| **R** parapetto | niente passaggio, niente di pieno sopra 10 voxel (un parapetto, una ringhiera, la loggia) | A, W, R, P |
| **P**(h) passaggio | una fila di almeno 11 colonne (la porta) col pavimento entro un gradino (3) dentro il vano e 26 voxel liberi sopra (il corpo è alto 24) | W, R, P e D entro un gradino |
| **D**(h) porta | un passaggio con un muro attorno (più del 30 % della fascia sopra il pavimento) | P e D entro un gradino |
| **L** etichetta | faccia interna di un tassello di più vani | la stessa etichetta |

Sopra e sotto: il fondo è un solaio (F) o aperto (O); la cima di una stanza vuole un solaio sopra, quella di un tetto o della strada no. La
tabella è la regola 10 in piccolo: una porta non dà mai sull'aria, su un muro o su un parapetto; un pavimento non finisce nell'aria; due
passaggi si incontrano solo entro un gradino (`STEP`, ADR-0250). **Il primo strato dentro** serve a non leggere un parapetto o una ringhiera
come un pavimento rialzato: è stato il primo errore del prototipo.

Le facce dei tasselli del prototipo, come il kernel le legge (+x +y −x −y, sopra, sotto):

```
strada             P1 P1 P1 P1 open F        tetto              P2 P2 P2 P2 open F
aria               A A A A open O            tetto-bordo        P2 P2 P2 R open F
portico            P1 P1 P1 P1 needs F       tetto-angolo       R P2 P2 R open F
sala               P2 P2 P2 P2 needs F       ponte              P2 R P2 R open F
stanza-muro        P2 P2 P2 W needs F        tetto-testa        R R P2 R open F
stanza-angolo      W P2 P2 W needs F         scala 0,0,0        W L W P3 L F   (si entra da −y)
stanza-corridoio   P2 W P2 W needs F         scala 0,1,0        W W W L L F
stanza-testa       W W P2 W needs F          scala 0,0,1        W L W W needs L
porta-muro         P2 P2 P2 D2 needs F       scala 0,1,1        W P2 W L needs L   (si esce a +y, un piano sopra)
porta-angolo       W P2 P2 D2 needs F        nucleo-2 0,0,0     D2 L W W L O   (la porta sul pianerottolo)
porta-angolo-sp.   P2 P2 W D2 needs F        nucleo-2 0,1,0     W W W L L O
porta-testa        W W P2 D2 needs F         nucleo-2 0,0,1     D2 L W W needs L
villetta           W W W D2 needs F          nucleo-2 0,1,1     W W W L needs L
loggia             P2 P2 P2 R needs F        (nucleo-3 e nucleo-4 uguali, con un piano o due in più)
cemento-muro       P2 P2 P2 W needs F        tetto-isola        R R R R open F
```

### 4.3 I controlli di un set

Ciò che il kernel chiede a un set prima di prenderlo (nel prototipo i primi tre nel codice, il quarto e il quinto nelle misure):

1. **ogni motivo ha un vicino in ogni direzione** (altrimenti non si posa mai);
2. **ogni passaggio si chiude** con un vano solo che chiude il resto (un passaggio senza una «testa» è il tunnel infinito);
3. **le chiralità**: il kernel gira i tasselli e non li specchia (i tasselli di più vani non lo permettono); un tassello chirale (una porta
   d'angolo) vuole la sua immagine allo specchio nel set, o il kernel la genera (MarkovJunior genera le otto simmetrie di una tessera,
   `squareSymmetries`); il prototipo ha dovuto aggiungere `porta-angolo-specchio`;
4. **il tessuto di base esiste**: per una massa di prova il kernel sa vestirla senza onda (§ 5.2); se il set non ha i vani che servono (una
   stanza con un muro, con due, la porta su una strada…) non passa; nel prototipo l'ha trovato la sovraimpressione: una villetta in piedi in un
   cortile alza da sola la sua colonna, e il suo tetto vuole il parapetto su quattro lati (`tetto-isola`, aggiunto);
5. **le scale si salgono col cammino del kernel** (`walkIn`), da sole e nel tessuto: le facce dicono dove si entra, non se si sale. Il prototipo
   ha trovato tre modi di sbagliare una scala che le facce non vedono (§ 7.3).

### 4.4 Chi lo scrive, la carta, il viaggio

Lo Scultore, una volta per set: un mestiere suo o una sezione dell'Architetto (D6), che riceve il concetto e lo stile del mondo, il vano, la
tabella delle facce, le misure del corpo e una massa di prova, e risponde coi programmi dei tasselli; il kernel legge le facce, fa i controlli
del § 4.3, tesse una massa di prova e la cammina; ciò che non passa torna col motivo (come oggi `checkProgram`). Il set è una carta del mondo
(come una parte, ADR-0243), del pagante della chiamata; i luoghi tessuti sono i suoi utilizzi; viaggia con le carte portate tutto intero o per
niente. Un set per stile e per epoca: `neapolis` ne avrebbe uno brutalista e uno di tufo, un mondo romano alla marian42 il suo.

## 5. Il tessuto

### 5.1 La massa prima

Il WFC vede coppie di vani; la raggiungibilità, i ponti, le scale, i cortili sono globali. La massa li decide prima, deterministica dal seme e
dalla posizione, e il WFC la veste:

- **le altezze**: quanti piani di stanze ha ogni colonna (0 una strada o un cortile), a blocchi di 2 × 2 vani nel prototipo (4 × 4 caselle);
- **i nuclei**: una torre scala (1 × 2 vani, due rampe a piano) in ogni blocco di due piani o più, con i suoi due vani detti dalla massa
  (lasciati al WFC, due metà di due nuclei si accoppiavano attraverso i blocchi, e un bordo poi non si chiudeva più);
- **i ponti, i portici, le strade**: dove la massa li vuole (nel prototipo le strade sono la croce di mezzo di ogni luogo, sui varchi; i ponti
  lasciati al WFC sono stati tolti, § 7.2).

Chi decide la massa era una domanda (D3): il kernel dal seme coi parametri che il Cartografo sceglie per il quartiere, un programma MarkovJunior
della massa (la «composizione» dell'Architetto, a scala di quartiere), o il master con una sua regione. L'autore ha scelto il programma
(27/11); la seconda prova ne ha scritto uno che il motore esegue (§ 10.2).

### 5.2 Il tessuto di base

La massa vestita senza onda (`baseFabric` in `lab/strutture-modulari/tessuto.ts`): in ogni colonna le stanze proseguono nel vicino che ha una
stanza a quel piano (un edificio solo per tutto il lotto) e hanno la facciata verso chi è più basso; al piano terra la porta sul primo lato che
dà su una strada o un cortile; il nucleo con la porta verso il suo blocco; il tetto prosegue nei tetti della sua altezza, col parapetto verso il
resto; sopra, il cielo. È valido per costruzione (0 coppie incompatibili) e raggiunge il 99 % delle stanze e dei nuclei. È monotono (sempre le
stesse stanze d'angolo), ma è la rete di sicurezza.

### 5.3 Il WFC a pezzi

Ogni luogo è 9 × 9 vani; le regioni, ognuna funzione pura del seme del mondo, della sua posizione e delle regioni da cui dipende:

1. **gli angoli**: i 2 × 2 vani attorno al punto dove si toccano quattro luoghi;
2. **i bordi**: le due file di vani lungo il lato fra due luoghi, fra due angoli (fissi ai capi);
3. **l'interno di un luogo**: 7 × 7 vani col suo anello di bordi e angoli fisso.

Angoli e bordi guardano un vano dentro i luoghi attorno (il **margine**), **fissato al tessuto di base**: ciò che scrivono incontra sempre ciò che
ci sarà se le regioni dopo falliscono. Ogni regione è un'onda del `WfcSolver` coi divieti della massa e dell'anello, provata da un seme suo
(`hash32(seme, tipo, i, j, tentativo)`, fino a 9 semi di 50 tentativi); se non trova una soluzione, o se la soluzione lascia una stanza della
regione irraggiungibile nella sua finestra (dalle strade o dal bordo della finestra), **resta il tessuto di base**. Così:

- il risultato non dipende dall'ordine in cui i luoghi entrano nel mondo (un luogo chiede i suoi angoli e i suoi bordi, ognuno una volta);
- due luoghi accanto combaciano per costruzione (il bordo è uno solo);
- l'insieme è sempre valido: il tessuto di base lo è, e ogni modifica lo resta.

È «modifying in blocks» di Boris the Brave con tre strati (angoli, bordi, interni) invece di quattro, sulla griglia dei luoghi come i varchi. Il
prezzo: le regioni sono più vincolate (il margine è il tessuto di base) e il collaudo della regola 10 scarta molti semi.

### 5.4 Dove gira e che cosa si salva

Nel kernel che pianifica il luogo (il server in molti), quando il luogo entra in raggio (ADR-0245), come oggi il layout: angoli e bordi si
calcolano una volta e si tengono finché un luogo che li usa è caricato. Il risultato è una funzione pura e non va salvato, come le rampe
(`Chunk.ramps`); conviene però scrivere nel piano l'indice dei motivi (810 byte a luogo), perché un kernel nuovo non cambi un luogo già visto
(come `PlanStructure.seed`, ADR-0247). Ai client sottili va il piano coi motivi, non le forme: ogni client fa le mesh dei tasselli una volta.

## 6. Sostituzione e sovraimpressione

| | sostituzione | sovraimpressione |
|---|---|---|
| che cosa resta | niente di ciò che c'era: il tessuto prende i lotti (o il lotto di un blocco di luoghi) | le strutture che ci sono, come vani fissi |
| i vincoli | la massa, le strade e i varchi del luogo | in più le case in piedi (vani fissi coi loro muri e il tetto), le loro porte mai chiuse, le strade a terra solo strada o portico |
| che cosa aggiunge | un complesso al posto delle villette | piani sopra (le sopraelevazioni), portici e ponti sulle strade, logge, terrazze |
| nel prototipo | i 3 × 3 luoghi con la massa | sulla massa, col tessuto di base e il collaudo: 37 villette in piedi (una ogni tanto sui lotti lungo le strade), tenute tutte, 21 con una stanza sopra; stanze raggiunte il 92 % a terra e il 75 % in alto (seme 1) |
| dove prima | sul lotto di un blocco di luoghi (ADR-0206/0208): luoghi ancora bozze, il piano del kernel, niente da rompere | su luoghi già pianificati, dopo la sostituzione |

**Le tre scale del tessuto** (la stessa macchina):

1. **un lotto**: un complesso al posto di una struttura, nelle sue 7-10 caselle. Lo può già fare l'Architetto dentro un suo programma, con una
   `wfc` su un tileset grosso (la via di Apartemazements), e gli esempi di MarkovJunior di A1-11 (T536) gliela insegnano: **non serve un task a
   sé**; dopo la seconda prova è la via raccomandata, col set di tasselli-programmi, la ricucitura e i semi collaudati (§ 10.2, § 11);
2. **un blocco di luoghi** (2 × 2, 3 × 3): il lotto grande di ADR-0206/0208 tessuto invece di scolpito: il primo passo della via del kernel;
3. **un quartiere** (una regione dell'atlante, del Cartografo o del master): il tessuto «infinito» a pezzi, attraverso i luoghi.

**I tasselli nel mondo**: un vano tessuto non è un'entità per vano (405 a luogo): il kernel tiene per ogni luogo l'indice dei motivi e risponde
alle domande dello spazio (`free`, `floorAt`, `structureAt`, il passo del server) guardando la forma del tassello in quel vano, già nella cache
delle forme (una per motivo e per seme). Il renderer disegna una `InstancedMesh` per motivo, come i modelli dei terreni.

## 7. La regola 10 e le porte

### 7.1 Che cosa ha misurato il prototipo

Sul quartiere di 3 × 3 luoghi (27 × 27 vani, 5 piani, 6 semi, i 25 tasselli del prototipo), i vani «coperti» (stanze, scale, nuclei) raggiunti dalle strade sul grafo dei
tasselli:

| | stanze a terra | stanze sopra | scale e nuclei | regioni senza soluzione | coppie incompatibili | s per 3 × 3 luoghi |
|---|---|---|---|---|---|---|
| WFC libero | 84 % | 1 % | 24 % | 0 su 294 | 0 | 2,9 |
| massa e nuclei, margini liberi | 71 % | 68 % | 80 % | 40 su 294 | 3 102 | 8,8 |
| massa, nuclei e tessuto di base | 59 % | 42 % | 53 % | 0 su 294 | 0 | 2,8 |
| **massa, nuclei, tessuto di base e collaudo della regola 10** | **92 %** | **83 %** | **86 %** | 74 su 294 (resta la base) | **0** | 15,5 |
| il tessuto di base da solo (seme 1) | 99 % | 99 % | 99 % | — | 0 | — |

(I numeri di ogni seme nel [README del prototipo](../../lab/strutture-modulari/README.md); i tempi sono di una macchina carica di altri agenti.)
Ciò che resta irraggiungibile col collaudo viene dalla finestra: una regione accetta una stanza che raggiunge il bordo della sua finestra, e il
bordo non sempre porta fuori.

**Il grafo dei tasselli contro il cammino del kernel** (`walkIn` sui voxel del luogo di mezzo e di un vano attorno, 352 × 352 × 160 voxel, 1-3
s): sul tessuto col collaudo i due concordano su 139 vani, il grafo ne dà 15 in più e il cammino 5. Le differenze stanno sul bordo della finestra
del cammino (vie che passano fuori dalla finestra, che il grafo vede e il cammino no; la terra fuori dalla finestra, che il cammino prende per
aperta e da cui entra in un nucleo che nel quartiere dà su un cortile chiuso) e nel vano in cima alla tromba di un nucleo, che a quel piano non
ha pavimento. Il grafo è il controllo veloce, il cammino quello vero, come oggi nei controlli dello Scultore: nel gioco il cammino girerebbe sul
luogo intero coi vicini caricati.

### 7.2 Le porte e le catene

- **Le porte** sono facce D: la tabella vieta una porta sull'aria, su un muro, su un parapetto. Una porta a terra dà su una strada o un cortile
  (P1, un voxel sotto il pavimento della stanza, P2).
- **I ponti** (`ponte`: un tetto coi parapetti sui fianchi e i capi aperti): un ponte sopra un vano basso vuole un passaggio a tutti e due i
  capi, e su una fila di vani bassi diventa una catena che nessuna regione chiude. È il tunnel infinito di marian42; la cura è la sua (nessun
  tassello che obblighi a continuare senza uno che chiuda) più la nostra: i ponti li dichiara la massa.
- **Le strade restano strade**: sui vani di strada al piano terra solo `strada` o `portico` (il portico ha un soffitto: chi sta sopra lo copre);
  sopra una strada il cielo, o un ponte dichiarato.

### 7.3 Le scale (che cosa le facce non vedono)

Tre modi in cui una scala sbaglia per il cammino del kernel e non per le facce, trovati nel prototipo:

1. **la chiocciola in 2 × 2 caselle** (un giro a piano attorno a un pilastro): sotto l'impronta del corpo (9 colonne, `BODY_R` 0,22) la rampa
   sale più di un gradino e `rampBlocks` la ferma; la scala dritta (1 × 2 vani, un voxel ogni due) si sale;
2. **il pianerottolo di mezzo profondo 8**: l'impronta è di 9 voxel, il corpo non gira attorno al muro fra le rampe; a 12 sì;
3. **la prima rampa sospesa sul terreno**: sotto resta un «pavimento» con pochi voxel di luce, e `levelAt` a parità di distanza sceglie quello;
   piena sotto, si sale.

Il nucleo buono (due rampe a piano, la porta sul pianerottolo) si sale fino all'ultimo piano col cammino del kernel. Lo Scultore dei tasselli
avrà bisogno di questi tre fatti nel suo prompt, e il kernel del controllo del § 4.3, punto 5.

## 8. Il costo

**Le chiamate**: una volta per set. Un set di 15-25 tasselli piccoli (32 × 32 × 32 voxel l'uno, poche decine di righe di programma) costa allo
Scultore quanto una o due strutture di oggi: Argon 0,27-0,35 $ a chiamata (ADR-0247), Opus 5.5 circa 0,75 $ a struttura riuscita (T392), con una
revisione; stima **0,3-1,5 $ a set**, una volta per stile. Poi **zero**: ogni luogo tessuto è il kernel che gira. Rispetto a oggi è un
risparmio: un quartiere di villette singole chiede al Cartografo una struttura per lotto e allo Scultore un concetto nuovo ogni tanto (2 l'ora,
ADR-0247); un quartiere tessuto, nessuno.

**Il calcolatore** (prototipo, Node, una macchina carica):

| | tempo | note |
|---|---|---|
| leggere le facce di 25 tasselli (153 motivi, 76 118 coppie nel propagatore) | 0,2-0,3 s | una volta per set |
| un angolo / un bordo / un interno | 3 / 15 / 70 ms col WFC libero; 30 / 160-250 / 1 150 ms con la massa e il collaudo | un luogo = un interno, più metà dei suoi bordi e un quarto dei suoi angoli |
| 3 × 3 luoghi col tessuto di base | 2,8-4,6 s | 49 regioni |
| 3 × 3 luoghi col collaudo della regola 10 | 15-23 s (secondo il carico) | il collaudo scarta semi: da ridurre (M2) |
| il cammino del kernel su un luogo e un vano attorno (20 milioni di voxel) | 1-3 s | il controllo finale |

Un luogo tessuto costa quindi 0,3-3 s di kernel quando entra in raggio, a turni nel ciclo come oggi i programmi delle forme (`TurnRunner`) o in
un worker. Il collaudo del prototipo è ingenuo (rifà l'onda intera a ogni seme scartato): un'onda che conosce i passaggi (il vincolo di
connessione di DeBroglie, o il `path` di ModernHouse dopo l'onda) lo porterebbe vicino al tempo senza collaudo.

**La memoria e lo schermo**: un luogo tessuto è 405 indici (810 byte); 220-395 vani non vuoti di 48-83 motivi diversi (col collaudo, seme 1: 221 di 61 motivi di 19 tasselli). Le forme sono una per
motivo (32 768 celle, qualche decina di millisecondi), nella cache; a schermo una `InstancedMesh` per motivo: decine di draw call per luogo
invece di una mesh di 13 milioni di voxel.

## 9. I pianeti

Un pianeta, nel nostro gioco, è una fascia lontana dello stesso piano (ADR-0236): la sua terra è del generatore attorno al suo centro, il suo
rilievo è `BandedRelief`, e da lontano il globo è disegnato a sedici livelli di dettaglio precalcolati (`PlanetLod`, la proiezione azimutale).
Quindi:

- **il tessuto vale sui pianeti com'è**: niente sfera da cucire, niente esagoni; i luoghi di un pianeta sono luoghi;
- **i set per pianeta**: una colonia, una stazione del vuoto (ADR-0233: oggi una superellisse di pavimento) tessute di tasselli (corridoi,
  cupole, moli d'attracco: la stazione è il caso più naturale di un set);
- **da lontano**: la massa è una funzione pura del seme e della posizione, quindi i livelli grossi del globo possono dipingerla (le celle alte
  dove ci sono i complessi) senza tessere niente;
- **il terreno dei pianeti a WFC** (tasselli di terreno alla marian42 2023, a gradini di ±1): non lo consiglio ora. Il rilievo vero (ADR-0256),
  la rete della regola 10 coi gradini (ADR-0250) e i livelli di dettaglio fanno già quel lavoro, e un terreno a tasselli dovrebbe accordarsi con
  tutti e tre a ogni livello.

PlanetSmith dice «blocchi esagonali» e il post di r/Unity3D non si è letto: nessuno dei due cambia questa conclusione.

## 10. I prototipi

### 10.1 La prima prova (T522)

[`lab/strutture-modulari/`](../../lab/strutture-modulari/README.md): `tasselli.ts` (il set, scritto a mano come lo scriverebbe lo Scultore, coi
colori della palazzina di tufo e un cemento a vista), `facce.ts` (la lettura delle facce, i motivi, il propagatore per `WfcSolver`, i controlli
del set), `tessuto.ts` (la massa, il tessuto di base, le regioni, il collaudo, il grafo della regola 10, i voxel); lo script
`lab/scripts/strutture-modulari.ts` fa le misure e le foto (`--foto`, in `lab/strutture-modulari/foto/`). I tasselli sono funzioni TypeScript, non
programmi MarkovJunior: il prototipo misura il tessuto, non il disegno. Nessun modello è stato chiamato.

### 10.2 La seconda prova (T543): il set grande, la via A contro la B

Le risposte del 27/11 a D/T522 chiedevano di rifare la prova con un set grande (marian42 ne ha circa 144), di mettere la via A (il complesso in un
programma MarkovJunior dell'Architetto, come Apartemazements) contro la via B (il tessitore di T522), con stanze più grandi di 2 × 2 caselle, la
massa scritta dall'Architetto come programma (D3 B) e i tetti che si possono raggiungere. Il laboratorio è
[`lab/strutture-modulari/grande/`](../../lab/strutture-modulari/grande/README.md), lo script `lab/scripts/strutture-modulari-grandi.ts`; le misure
qui sono la corsa di 6 semi in `misure.json`. Nessun modello è stato chiamato e nessun file del gioco è cambiato.

**Che cosa c'è.**

- **Il set grande**: 151 tasselli, 50 in ognuno di tre stili di `neapolis` (la palazzina di tufo intonacato, le case popolari di cemento a vista
  tutte uguali, la villa bianca col cotto e le pergole) più l'aria: per stile 9 del suolo (strade, cortili, giardini, portici), 18 di stanza (le
  nove fette di una stanza con finestre, balconi, logge, nicchie, porte, il portone), 6 di corridoio, la scala interna e quella esterna, il nucleo
  scala in tre segmenti (il pianterreno, un piano, il **torrino** che esce sul tetto: si impilano a qualunque altezza), 11 tetti (il parapetto su
  qualunque lato, antenne, panni, cisterne, lucernari, pergole, comignoli), il ponte. Con le otto simmetrie sono **274-287 motivi per stile**,
  **835 nell'unione** dei tre (il mondo ne prende al più 1 024). Il vano resta quello di T522 (D2: 2 × 2 caselle e un piano).
- **Le facce, con quattro regole nuove** (ognuna trovata dalle misure; il § 4.2 resta la lettura di T522): un passaggio dice se il suo vano è
  dentro o fuori, e dentro e fuori si incontrano solo per una porta; **un pavimento aperto dentro incontra solo un pavimento aperto dentro o una
  porta, una porta solo una porta o l'esterno, un pavimento fuori finisce solo su un muro**; un passaggio dice dove sta lungo il lato, e due
  passaggi si incontrano solo dove si sovrappongono per una porta; un pavimento è qualcosa di pieno sotto i piedi. Con la seconda regola **una stanza
  è chiusa dai suoi muri e dalle sue porte, quindi è di almeno 2 × 2 vani (4 × 4 caselle)**: è la risposta 2 dell'autore resa una proprietà della
  tabella, senza contare le stanze. Con la terza la prima versione del nucleo, porta sul fianco del pianerottolo, è risultata un muro per il
  cammino del kernel e una porta per le classi di T522: ora la classe lo sa.
  La tabella della seconda prova (`lab/strutture-modulari/grande/facce.ts`, `sidesMeet` e `stacks`):

  | classe | si accosta a |
  |---|---|
  | **A** aria | A, W, R |
  | **W** muro | A, W, R, P fuori (una strada o un terrazzo finisce su una facciata) |
  | **R** parapetto | A, W, R (verso l'aria; mai in mezzo a un tetto) |
  | **P** dentro (quota, varco) | P dentro e D, entro un gradino e coi varchi sovrapposti per una porta |
  | **P** fuori (quota, varco) | P fuori, D e W, entro un gradino e coi varchi sovrapposti |
  | **D** porta (quota, varco) | D e P fuori, entro un gradino e coi varchi sovrapposti |
  | **L** etichetta | la stessa etichetta (le facce interne di un tassello; il «fusto» di un nucleo, che solo il fusto dello stesso nucleo incontra) |

  Sopra e sotto: una cima che vuole il solaio (una stanza, un portico) vuole sopra un fondo pieno; sopra una cima aperta (un tetto, una strada,
  un cortile) solo un fondo aperto, l'aria, o un solaio che scavalca (un ponte).
- **La massa come programma dell'Architetto** (D3 B): una sessantina di righe di MarkovJunior (`lab/strutture-modulari/grande/massa.ts`), compilate
  ed eseguite dal motore del gioco su una griglia di vani che il kernel prepara con le strade dei varchi: isolati a corte coi palazzi di uno-quattro
  piani lungo le strade, un nucleo per palazzo lungo l'anello, l'androne, portici, ponti sulle strade e fra i tetti. Serve alle due vie.
- **La via A**: dopo la massa una `wfc` a tessere, un'onda sola, fino a 100 tentativi (il tetto del mondo). Il nodo è quello del gioco (`WfcNode`,
  `WfcRunner`), costruito dal set come lo farebbe il compilatore da un set di tasselli-programmi.
- **La via B**: il tessitore di T522 (angoli, bordi e interni dei luoghi, margini sul tessuto di base, collaudo della regola 10 nella finestra
  di ogni regione) con un tessuto di base nuovo (stanze dove ci stanno, corridoi dove servono, i nuclei girati verso il piano, il torrino verso il
  tetto: valido e raggiunto per costruzione).
- **La ricucitura dopo l'onda** (`ricucitura.ts`): dove un vano da raggiungere non si raggiunge e uno raggiunto gli sta accanto, il kernel
  riveste i due vani con motivi che la loro lettera della massa ammette, della stessa famiglia, che incontrano ancora tutti i vicini, non perdono
  nessun passaggio e hanno lì un varco (un angolo con la finestra diventa lo stesso angolo con la porta, un tetto perde un parapetto). È la
  «connessione dopo l'onda» di ModernHouse fatta sui vani: il tessuto resta valido e ciò che era raggiunto resta raggiunto.

**Le misure** (6 semi; la via A sui tre stili, 18 corse per riga; la via B sul quartiere; «sopra» sono le stanze e i corridoi dei piani alti,
«scale» i nuclei, i torrini e le scale; raggiunti sul grafo dei tasselli, che sul luogo di mezzo concorda col cammino del kernel):

| via | terreno | s | contraddizioni | pian terreno | piani alti | scale e nuclei | tetti | stanze con 2 × 2 vani | tasselli usati | bit |
|---|---|---|---|---|---|---|---|---|---|---|
| A | lotto | 0,2 | 1 tentativo | 85 % | 75 % | 94 % | 66 % | 100 % | 30 di 50 | 4,1 |
| **A + ricucitura** | lotto | 0,2 | 1 tentativo | **100 %** | **100 %** | **100 %** | **91 %** | 100 % | 30 di 50 | 4,1 |
| A | lotto di un blocco | 0,9-1,2 | 1-4 tentativi | 97 % | 66 % | 94 % | 54 % | 99,7 % | 46 di 50 | 4,8 |
| **A + ricucitura** | lotto di un blocco | 0,9-1,2 | 1-4 tentativi | **100 %** | **99 %** | **100 %** | **95 %** | 99,7 % | 46 di 50 | 4,8 |
| A | 3 × 3 luoghi | 4,8-6,9 | 2-45 tentativi | 97 % | 68 % | 97 % | 47 % | 99,5 % | 50 di 50 | 5,1 |
| **A + ricucitura** | 3 × 3 luoghi | 4,8-6,9 | 2-45 tentativi | **100 %** | **98 %** | **100 %** | **90 %** | 99,5 % | 49 di 50 | 5,1 |
| B, tessuto di base | 3 × 3 luoghi | 0,02 | — | 100 % | 100 % | 100 % | 89 % | 100 % | 22 di 50 | 3,7 |
| B, regioni senza collaudo | 3 × 3 luoghi | 6,3-8,8 | 0 regioni alla base | 99 % | 74 % | 100 % | 56 % | 100 % | 49 di 50 | 5,1 |
| B, collaudo delle stanze | 3 × 3 luoghi | 9,8-14,9 | 3/294 regioni alla base | 100 % | 74 % | 100 % | 59 % | 100 % | 49 di 50 | 5,1 |
| B, collaudo coi tetti | 3 × 3 luoghi | 19-22 | 51/882 regioni alla base | 98 % | 77 % | 98 % | 65 % | 100 % | 48 di 50 | 5,1 |
| B, collaudo coi tetti, poi ricucitura sul quartiere | 3 × 3 luoghi | 19-22 | 51/882 | 100 % | 100 % | 100 % | 91 % | 100 % | 48 di 50 | 5,0 |

(Le righe della via A sono 18 corse, 6 semi per 3 stili; la B 6 corse della palazzina, 18 dove i tre stili ci sono tutti. I tempi sono di due
corse, la seconda con la suite dei test in parallelo; i raggiunti sono uguali nelle due, tranne la ricucitura, corretta fra le due (il README dice
come). Nessuna corsa ha una coppia di vani incompatibili; la via B col collaudo è uguale nell'altro ordine dei luoghi in 6 su 6. Le stanze senza un quadrato di 2 × 2 vani
sono uno o due vani aperti sull'imbocco di una scala interna. Ogni numero, e ogni stile, nel
[README](../../lab/strutture-modulari/grande/README.md); T522, sullo stesso quartiere col suo collaudo, usava 23 dei suoi 25 tasselli, 3,7 bit.)

**Nei tetti del mondo.** Il motore del gioco esegue la via A dentro `WORLD_NODE_LIMITS` e `FORM_LIMITS` e scrive la griglia che il laboratorio ha
trovato (controllata su un campione di voxel di ogni vano: la diagonale e due facce):

| set | terreno | voxel di lato | motivi | tetti | esito |
|---|---|---|---|---|---|
| un set (palazzina) | lotto | 224 | 274 | del mondo | fatto in 1,2-2,1 s, 8 milioni di voxel |
| un set (ognuno dei tre) | lotto di un blocco | 480 | 274-287 | del mondo | fatto in 1,9-3,8 s, 36,9 milioni di voxel |
| l'unione dei tre | lotto di un blocco | 480 | 835 | del mondo | nella prima corsa fatto in 12 s (l'onda 30,5 MB su 32, 8 s, 3 tentativi); nella seconda, su una macchina più carica, l'onda passa i 10 s di un nodo e il motore la ferma |
| un set | 3 × 3 luoghi | 928 | 274 | del mondo | rifiutato: «la griglia nuova (928×928×160) supera i limiti» |
| un set | 3 × 3 luoghi | 928 | 274 | del laboratorio | fatto in 4,7-7,9 s, 138 milioni di voxel |

**Che cosa servirebbe allargare per la via A**:

1. **Il formato del set** (l'unico tetto che la via A rompe davvero): scritto come tileset di MarkovJunior (le tessere come testo, un carattere a
   voxel, e i vicini una riga per coppia) un set di uno stile è **2,6 milioni di caratteri** (60 tessere da 33 000 e circa 12 000 righe di vicini),
   l'unione 11,3 milioni, contro i 100 000 di un file di `models/` (`MAX_RULE_FILE`) e i 200 000 che un programma può leggere
   (`WORLD_NODE_LIMITS.fileChars`); e un vicino scritto a mano può mentire, una faccia letta dal kernel no. Il set va scritto **coi tasselli come
   programmi e le facce lette dal kernel** (D2): il file del set è una riga per tassello e il propagatore si costruisce dalle chiavi delle facce in
   0,3-0,4 s per stile (1 s per l'unione). Quanto il compilatore di oggi impiegherebbe a leggere un tileset così, con le sue righe di vicini, non
   è misurato.
2. **I motivi e l'onda**: un set per modello sta largo (280 motivi su 1 024, 10-12 MB d'onda su 32); l'unione dei tre set sul lotto di un blocco
   sta al limite (835 motivi, 30,5 MB) e passa a 5 piani: un modello di più set o di più piani vorrebbe `waveBytes` più grande (D5).
3. **Il tempo**: un set sul lotto di un blocco fa l'onda in circa un secondo, il motore la scrive in due-quattro; l'unione in 8-13 s, oltre gli
   8 s del validatore (serve il `tempo` della voce, fino a 30 s) e proprio sui 10 s che `WFC_LIMITS.ms` dà a un nodo: su una macchina carica
   li passa e il motore la ferma.
4. **La griglia**: il lotto di un blocco coi suoi 5 piani è 480 × 480 × 160 = 36,9 milioni di voxel, sotto i 40 di `FORM_LIMITS` ma di poco; un
   sesto piano non ci sta. Il quartiere di 3 × 3 luoghi (928 voxel di lato) il motore lo rifiuta: la via A è un complesso per lotto o per blocco.
5. **I vani del motore**: la ricucitura e il rendering a istanze vogliono sapere quale motivo sta in ogni vano; oggi la `wfc` scrive i voxel e
   basta: il motore deve consegnare i motivi accanto alla griglia (M2).

**La varianza** (in `misure.json → variance`): fra due semi dello stesso set (la massa cambia col seme) l'uso dei tipi di tassello dista 0,10 e i colori 0,02-0,04 (da 0,
uguali, a 1, niente in comune); fra i tre set sulla stessa massa i tipi 0,10 e i colori 0,90-0,92; la sola onda, a massa fissa, cambia il
tassello o la simmetria dell'85 % dei vani nella via A, del 69 % nella B. Un seme cambia la pianta e il dettaglio, un set l'aspetto: ma qui i tre
set hanno la stessa massa, e la pianta resta. **Ogni set vorrà la sua massa** (le case popolari a stecche, la villa nel giardino): è ciò che
rende diverso un quartiere da un altro oltre ai colori.

**Le contraddizioni.** L'onda unica non torna indietro: dopo una contraddizione ricomincia da capo (i «tentativi»). Sul lotto mai (un tentativo
in ognuna delle 18 corse), sul lotto di un blocco 1-4, sul quartiere 2-45 (la villa la più difficile): la via A sta sotto i 100 tentativi del mondo, e il lotto di un
blocco è la sua misura. La via B non ne ha bisogno: una regione che non trova una soluzione in 50 tentativi passa a un altro seme, poi alla base.

**Il cammino del kernel** contro il grafo, sul luogo di mezzo e un vano attorno (352 × 352 × 160 voxel, il grafo con le sorgenti che il cammino
ha, i bordi a terra della finestra): la via A 78 vani raggiunti dai due e 1 solo dal grafo (la cima di una scala esterna), la via A ricucita
104 e lo stesso 1, la via B col collaudo 103 e nessuna differenza; un cammino 1-1,3 s. Il grafo è il controllo veloce, il cammino quello vero, e qui dicono la stessa cosa.

**La via B, il suo collaudo e la ricucitura.** Il collaudo di una regione guarda la sua finestra e conta raggiunto il bordo della finestra: una
stanza che tocca il bordo passa anche se dal bordo non si va da nessuna parte (lo diceva già il § 14 di T522). Il collaudo delle sole stanze non
alza i piani alti sopra la WFC libera (74 % e 74 %); con i tetti nel collaudo si arriva al 77 % (81 % la palazzina), scartando più semi e
lasciando più regioni alla base. La ricucitura dentro la finestra di ogni regione non serve, per la stessa ragione. Data sul quartiere intero
porta la via B al 100 % dei piani alti e al 91 % dei tetti, **quanto la via A ricucita** (98 % e 90 % sugli stessi luoghi). Ma allora il risultato
dipende da quali luoghi sono caricati insieme e non è più uguale in ogni ordine, e la via B costa quattro volte il tempo. Il tessuto di base da solo raggiunge tutto, ma usa
22 tasselli su 50.

**La via raccomandata: la A, con tre cose del kernel.** La via A è quella che l'autore si aspettava, e la prova la sostiene per quattro ragioni
(sulla regola 10, dopo la ricucitura, le due vie si equivalgono): **gira oggi** nel motore e nei tetti del mondo per un lotto
o il lotto di un blocco, senza la macchina nuova del tessitore (regioni, tessuto di base, margini); **costa meno**: l'onda del lotto di un blocco,
circa due luoghi, in un secondo, contro i due secondi e più a luogo della B col collaudo; ha **la stessa varietà** (46-50 tasselli su 50, circa
5 bit, la B 48 e 5); e **il modello è quello delle risposte**: un set dà un modello, un modello dà tante strutture (un seme ciascuna), e il
Cartografo le mette nel mondo con le sue concentrazioni. Con la ricucitura la regola 10 dentro un complesso è al 100 % per il pian terreno e le
scale, al 98-100 % per i piani alti, al 90-95 % per i tetti: fuori restano soprattutto i tetti dei palazzi di un piano, che non hanno nucleo (il
22 % di quelli al primo piano, l'1-7 % più in alto: `lab/strutture-modulari/grande/tetti-fuori.ts`). Le tre cose che la prova ha trovato e che
sono del kernel:

1. **il set di tasselli-programmi con le facce lette dal kernel**, con la tabella della seconda prova (D2): niente elenchi di vicini, le stanze
   di almeno 2 × 2 vani e le porte allineate per costruzione;
2. **la ricucitura dopo l'onda**: la regola 10 dentro il complesso (il pian terreno e le scale sempre, i piani alti al 98-100 %, i tetti al
   90-95 %);
3. **i semi collaudati** come oggi le strutture (la regola 10 col cammino del kernel sui semi che il mondo usa, i tetti misurati).

La via B resta per ciò che la A non fa: un tessuto senza cuciture attraverso i luoghi e la sovraimpressione sulle case che ci sono. La catena
(§ 11) la rimanda.

**Le foto** (`lab/strutture-modulari/grande/foto/`): `accanto-a-t522.png` (il quartiere di T522 col collaudo, la via A, la via B col collaudo,
lo stesso seme, a metà dei voxel), `via-a-quartiere.png` e `via-a-ricucita-quartiere.png`, `via-b-quartiere.png`, `tessuto-di-base.png`,
`via-a-blocco.png` (il lotto di un blocco a tutti i voxel, da due lati), `via-b-luogo-di-mezzo.png`, `via-a-popolare-villa.png` e
`via-b-popolare-villa.png` (gli altri due stili), `catalogo-<stile>.png` (i 50 tasselli di ogni stile).

## 11. La catena dei task (ripianificata dopo T568, da approvare)

La catena di T557 (l'estrattore nel kernel, il complesso con la ricucitura in MarkovJunior, le masse per ambientazione, i set che crescono, la prova
pagata, i pianeti, la via B rimandata) era scritta per **set estratti dai modelli statici**: un set per modello, l'aspetto nei tasselli. La risposta
dell'autore a T559 la cambia (i set estratti sono incoerenti; i quartieri di T543 restano il riferimento; la massa dipende dall'universo) e la quinta
prova (§ 14) mostra che la coerenza viene da altro: un **set strutturale** (la `wfc` decide solo la struttura), una **tipologia per edificio** scelta
dalla massa prima dell'onda e **due passi** sopra la massa, le facciate e i tetti. L'estrattore di T557 e T559 esce dalla catena (domanda D1). La
sostituisce questa:

| | task | provider · sforzo · stima | dipende da |
|---|---|---|---|
| M1 | **Il set strutturale e le maschere nel kernel** (fatto, T591, ADR-0295: il set come modulo `data` `bricks.<ambientazione>` coi programmi in `bricks/`, i tag, i props e le funzioni delle stanze, il soppalco e la scala d'emergenza; `src/kernel/bricks.ts`, `brickproof.ts`, `brickfabric.ts`; il seme da `tools/bricks/`): `src/kernel/bricks.ts` dal laboratorio (`coerenti/tasselli.ts`, `grande/facce.ts`): i tasselli strutturali come programmi MarkovJunior del seme (le stanze in nove fette con porte e portone, i corridoi, il nucleo in segmenti con la cima e il torrino, le scale, i portici, cortili e giardini col recinto, le terrazze e le loro cose), le facce lette dal kernel (le tabelle di T543), le maschere dalla massa (i muri di confine, le botteghe, la porta della scala esterna, i recinti, i bordi della griglia); il **collaudo di un set**: le facce, e il cammino del kernel su ogni tassello e su una massa di prova (niente davanti al mezzo di un lato, D8); il glossario (§ 15); test offline | claude · high · 6% | D1, D8 |
| M2 | **Il complesso nel gioco** (fatto, T592, ADR-0297: le masse e le tipologie del seme nel modulo accanto al set, `massings`, `typologies`, `bricks.storey`; `src/kernel/complex.ts` e `complexpasses.ts`; il complesso come forma del gioco, `complex-<ambientazione>-<massa>`; sul lotto di un luogo, un blocco di 1 × 1, o di un blocco di 2 × 2, in un mondo che lo dice, `universe.json → complexes`, finché il Cartografo non li sceglie, M5; l'altezza dei piani per universo, D3 A, lo steampunk a 34; la torre sul lotto di un luogo, D4 A; le funzioni delle stanze allo Scenografo e all'arredo per edificio): la massa (un programma dell'Architetto col livello degli edifici e la scelta), l'onda nel motore (la `wfc` del set con la `map` composta dalle maschere), la ricucitura, i voxel nella tavolozza di ogni edificio, i due passi (il foglio delle facciate, i tetti) come programmi del kernel, il complesso su un lotto e sul lotto di un blocco (ADR-0206/0208), il cammino del kernel come collaudo del seme (un seme che fallisce passa al seguente), la cache delle forme del complesso, la verifica nel browser (entrare in una bottega, salire il nucleo fino al terrazzo, salire un profferlo) | claude · max · 8% | M1 |
| M3 | **Le tipologie come dato** (fatto, T593, ADR-0299: le tipologie restano dati del modulo, D9, coi controlli del kernel, `typologyErrors` e la prova misurata `proveTypology` con `facadeCoherence`; i campi `stairwell`, `plinth: brick`, `mezzanine`, `rooms`; il seme con le note dell'autore del 29/11; la scrittura del Concilio passa a M5, quando una regione chiede una tipologia; foto in `lab/strutture-modulari/tipologie/`): `models/<tipologia>.json` (stile, tavolozza dalla guida di stile dell'Artista, finestre, ritmo, balconi, cornici, zoccolo, pian terreno, tetto, graticcio, grana) coi controlli del kernel (le misure della coerenza come soglie: finestre allineate, una forma e un colore per edificio); le tipologie del seme per ambientazione (quelle di questa prova, D9); chi le scrive nel Concilio (D2) | claude · high · 5% | M2 |
| M4 | **Le masse per ambientazione** (fatto, T594, ADR-0301: le premesse dell'autore come dati del modulo, `premises` e `massings[].premises`, misurate sulle lettere della massa, `src/kernel/massing.ts`; l'Architetto scrive alla Genesi la massa del lotto di un luogo per il suo universo, `genesis.massing`, la scelta delle tipologie del kernel, collaudata con l'onda e il cammino; le scale esterne di `aurora` e dello steampunk solo dove la massa le posa; i pianeti a M7, le masse di un blocco e a mondo acceso a M5): l'Architetto scrive la massa del suo universo o del suo pianeta col livello degli edifici, con le premesse dell'autore come controlli (i piani, gli edifici staccati o accostati, il verde, l'impronta); le tre di questa prova nel seme; la torre sul lotto di un luogo (D4); i bassi (D6) | claude · high · 5% | M2 |
| M5 | **Le tipologie e le masse che crescono a mondo acceso, le concentrazioni** (fatto, T595, ADR-0302: il quartiere come dato del modulo, `quarters`, scelto dal Cartografo per una regione la prima volta, `region.quarter`, `Region.quarter`; ogni edificio come si vede la sua tipologia coi pesi del quartiere, mai quella di un vicino; il seme di un complesso fra 2²⁴; dentro le strutture nuove dell'ora una tipologia, le forme dall'Architetto e la tavolozza dall'Artista, una massa e una **variante di un vano**, `variantOf`, con le facce del suo tassello, che solo i complessi del quartiere indossano dopo l'onda; i **props dai tag** coi modelli della libreria approvati dall'Artista o scolpiti, una variante per posto, la transenna di `neapolis` sul terrazzo coi panni o il lavatoio; misure e foto in `lab/strutture-modulari/quartieri/`): il Cartografo sceglie per regione la massa e i pesi delle tipologie (D10); una tipologia nuova quando una regione la chiede, dentro le strutture nuove all'ora (ADR-0247), scritta dal Concilio (D2 A: l'Architetto le forme, l'Artista la tavolozza dalla sua guida) e tenuta dal kernel coi controlli di M3 (`typologyErrors`, `proveTypology`); mai lo stesso edificio due volte (ognuno la sua tipologia e il suo seme) | claude · xhigh · 6% | M3, M4 |
| M6 | **La prova pagata**: l'Architetto e l'Artista scrivono masse e tipologie per due o tre universi (`neapolis`, `aurora`, `orichalcum`); i complessi misurati e fotografati come qui, il voto dell'Artista, il costo | claude · high · 3% (più la prova pagata) | M5 |
| M7 | **I pianeti e le stazioni** (fatto, T597, ADR-0304: i quartieri di una fascia, `QuarterSpec.band`, il primo di un pianeta dal Cartografo o dalla regola del kernel, `bandQuarterRule`, il set condiviso; la sala della stazione come complesso, la massa `station` con `body: station`, la sala con la cupola, i moduli dello scafo e le passerelle su un luogo tutto di pavimento; la cupola come tetto, `roof: dome`; i complessi dipinti nel globo dal tiro del seme, `complexDrawn`, `planetComplexAt`; misure e foto in `lab/strutture-modulari/stazione/`): masse e tipologie per fascia (ADR-0236, D11), la stazione del vuoto come complesso (corridoi, cupole, moli d'attracco), i complessi nel globo da lontano (la massa dipinta nei livelli grossi) | claude · high · 5% | M5 |
| M8 | **(Da una risposta) Ciò che questa prova non ha fatto**: l'altezza dei piani per edificio (D3), le facciate a densità doppia (D5); la via B del tessitore resta rimandata (§ 10.2) | — | D3, D5 |

**Il sottosuolo** (T598, la proposta dell'autore a D6): la massa anche sotto i complessi (cantine, fogne, metropolitana, una lettera per vano), lo
studio a parte in [`sottosuolo-a-blocchi.md`](sottosuolo-a-blocchi.md) con la sua catena (U1-U4, circa il 22 %, da approvare: `domande/T598.md`).

L'ordine: M1 → M2 → M3 e M4 → M5 → M6; M7 dopo M5. In tutto M1-M7 circa il **38 %** della scala più la prova pagata (la catena di T557 era il 33 %:
le tipologie sono un passo in più, l'estrattore un passo in meno). **L'ADR** (da scrivere con M1): il complesso come set strutturale, tipologie per
edificio scelte dalla massa prima dell'onda, muri di confine, vestizione delle facciate e passo dei tetti come programmi MarkovJunior del kernel; la
ricucitura e il cammino del kernel come garanzia della regola 10, il cammino anche come collaudo del set.

## 12. La terza prova (T557): i tasselli estratti dai modelli statici, la ricucitura in MarkovJunior

Il laboratorio è [`lab/strutture-modulari/estratti/`](../../lab/strutture-modulari/estratti/README.md), lo script
`lab/scripts/strutture-modulari-estratte.ts`; le misure sono la corsa di 8 semi in `misure.json`. Nessun modello è stato chiamato e nessun file del
gioco è cambiato.

### 12.1 L'estrattore

- **La sorgente** è un modello statico di un universo sul disco eseguito come lo esegue il gioco (`Forms.request`, `runForm`, senza interno), a più
  semi: la «Palazzina di tufo (grande)» di `neapolis` (Opus 5.5, voto 6, semi 1-4) e la «Locanda del Cinghiale» di `mesa` (dal seme: la taverna che
  il Far West indossa; un saloon suo `mesa` non l'ha avuto, semi 1-3). Resta la parte edilizia: ciò che la tavolozza chiama mobile o prop (antenne,
  panni, botti, panche, comignoli, insegne, alberi) e le lettere nascoste diventano aria; le ante delle porte restano, e il cammino le legge aperte
  (le lettere che l'azione `open` del modello cambia).
- **I vani** sono quelli di T522/T543: 32 × 32 × 32 voxel a 16 per casella. Il modello si posa sui vani col solaio di ogni piano in fondo al suo
  vano (le due sorgenti hanno 32 voxel da solaio a solaio) e coi muri dentro i vani, una striscia di terra attorno; la griglia si sposta perché la
  scala tagli meno lati; attorno un anello di strada e sopra uno strato d'aria: il modello come sta in un lotto. Tutte e due stanno in 3 × 3 vani e
  tre strati (due piani e il tetto).
- **La copia senza scale**: la stessa sorgente con la scala tolta sopra ogni solaio e il solaio richiuso. Senza, la scala della palazzina
  nell'angolo nord-ovest rendeva unica la sua fila di vani («scala, scala, angolo») e nessun palazzo passava i tre vani di larghezza.
- **I tasselli**: il cammino del corpo nella sorgente (l'impronta di 7 × 7 voxel liscia come la vuole `rampBlocks`, un gradino di 3); i vani che
  attraversa lontano dal pavimento (una scala da un piano all'altro) sono un tassello di più vani: la palazzina ne ha di 2 × 1 × 2, la locanda di
  1 × 1 × 2. **49 tasselli** dalla palazzina (35 di stanza, 10 di tetto, 4 scale), **65** dalla locanda (31 di stanza, 27 di tetto, 4 di cortile,
  3 scale): le falde di una pianta a L a più altezze sono molte.
- **Le facce lette dai voxel**: un lato è il suo strato di voxel in blocchi di 8 × 8, pieno o no, col pavimento che lo tocca dentro (coperto) o
  fuori; sopra e sotto in blocchi di 4 × 4, e la faccia di sopra di una stanza dice che vuole qualcosa sopra. **Due facce si incontrano dove la
  sorgente le mostra insieme** (le coppie osservate, in qualunque vano con la stessa faccia; nella palazzina 21 coppie lungo x, 7 lungo y, 31
  in verticale), mai per classi transitive.
- **Le firme**: vani con facce che incontrano le stesse facce, gli stessi passaggi e le stesse lettere della massa sono una firma (56 nella
  palazzina, 71 nella locanda); l'onda va sulle firme e la scelta del vano dentro la firma viene dopo: è la stessa onda, perché le facce decidono
  chi incontra chi.
- **Le copie per la ricucitura**: la porta nel mezzo di ogni lato che un vano non passa (con la soglia dove fuori non c'è pavimento: un
  ballatoio), la rampa interna dal pavimento al piano di sopra col foro nel solaio di sopra, la scala esterna in un vano di strada che sale contro
  la facciata accanto (37 copie nella palazzina, 103 nella locanda). La faccia di una copia resta quella del suo vano: la porta non cambia chi
  incontra chi.

### 12.2 Il programma

Un `<sequence>` solo, eseguito una volta: la **massa**; l'**onda sul set** (`<wfc set stage="sig" tries="100">`, una cella a vano, il motivo è la
firma e, sopra, lo stato da cui parte la ricucitura: la griglia diventa due strati a piano); la **ricucitura in MarkovJunior** (un `<markov>`: un
`<all>` di 73 regole sparge il raggiunto per i passaggi, le porte e le scale aperte; un `<one>` di 16 apre una porta a caso fra un vano raggiunto
e uno da raggiungere; un `<one>` di 5 mette una scala, la rampa interna o la scala esterna; da capo, finché niente si raggiunge più); la
**vestizione** (una `<map scale="1 1 1/2">` che dalla firma e dallo stato scrive la lettera del vano: com'è, con la porta, con la rampa, col foro,
con la scala esterna); i **voxel** (`<wfc set stage="voxels" tries="1">`, ogni vano della sua lettera scelto a peso). La vestizione riusa i
simboli delle firme (scrive una griglia nuova): il programma sta nei 255 simboli del motore con 123 (`neapolis`) e 208 (`mesa`). I testi sono in
`programmi/` (19 e 26 mila caratteri). Le due `wfc` sono l'estensione D2 A; il resto compila col compilatore del gioco ed esegue nei tetti del
mondo (`worldNodeErrors` non dice niente; `FORM_LIMITS` e `WORLD_NODE_LIMITS` nella corsa).

### 12.3 Le misure (8 semi)

«Senza» è l'onda sola, «MJ» la ricucitura del programma, «T543» la ricucitura del kernel della seconda prova fatta sulla stessa onda (rivestire due
vani con firme della stessa famiglia che incontrano ancora i vicini e passano: nessuna porta scolpita). Sul grafo dei vani, dall'anello di
strada; «sopra» sono le stanze dei piani alti.

| set | terreno | semi fatti | ms (massa · onda · ricucitura · voxel) | pian terreno senza / MJ / T543 | piani alti senza / MJ / T543 | scale | tetti MJ | porte, scale dentro, fuori | tasselli usati, bit |
|---|---|---|---|---|---|---|---|---|---|
| neapolis | lotto | 8/8 | 345 (1 · 6 · 2 · 337) | 56 / **100** / 56 % | 13 / **93** / 13 % | 100 % | 66 % | 3, 0,5, 0,9 | 21 di 49, 4,2 |
| neapolis | blocco | 8/8 | 424 (3 · 17 · 6 · 399) | 45 / **100** / 45 % | 12 / **85** / 12 % | 100 % | 41 % | 20, 1,6, 8,9 | 41 di 49, 5,0 |
| mesa | lotto | 8/8 | 596 (1 · 10 · 3 · 582) | 70 / **100** / 87 % | 0 / **85** / 0 % | 100 % | — | 2,3, 0,1, 0,4 | 11 di 65, 1,6 |
| mesa | blocco | 5/8 | 681 (4 · 47 · 5 · 624) | 82 / **100** / 92 % | 1 / **86** / 3 % | 100 % | — | 13, 1,8, 1,8 | 28 di 65, 2,8 |

Accanto a T543 (la via A ricucita nel kernel, sul lotto di un blocco: pian terreno 100 %, piani alti 99 %, tetti 95 %, 46 tasselli su 50, 4,8 bit):
la ricucitura in MarkovJunior porta il pian terreno allo stesso 100 % e i piani alti all'85-93 % con tasselli che non hanno nuclei scala né torrini
(le scale vengono dal tassello della scala dove sta, dalla rampa interna e soprattutto dalla scala esterna); la ricucitura del kernel di T543 sulla
stessa onda non apre quasi niente (0-1,2 vani rivestiti a corsa). I tetti: la palazzina non ha accesso al tetto, quelli raggiunti (41-66 %) lo sono
per le porte fra un tetto e una stanza più alta accanto; le falde della locanda non si camminano. Le stanze: 24 per blocco nella palazzina (la più
grande di 16 vani), 30 nella locanda (6 vani). **Il cammino del kernel** (`walkIn`, le ante aperte) sui voxel accanto al grafo: `neapolis` 32 vani
sul lotto e 142 sul blocco raggiunti dai due, 1 solo dal grafo; `mesa` 68 sul blocco e 8 solo dal grafo, oltre una rampa interna. **I semi da
collaudare**: 3 semi su 8 del blocco di `mesa` l'onda li rifiuta subito (la massa chiede vani che il set non ha accanto a quelli che ha);
`neapolis` li prende tutti.

### 12.4 La varianza

Fra due semi la massa cambia il 29 % dei vani in `neapolis` e il 20 % in `mesa` (la disposizione cambia col seme: la correzione 4); a massa ferma
l'onda cambia la firma del 13 % dei vani in `neapolis` e del 38 % in `mesa`; l'uso dei tasselli fra due semi dista 0,18-0,21 (da 0, uguali, a 1), i
colori 0,03-0,06 (lo stesso set ha lo stesso aspetto); fra i due set i colori distano 0,87. Un set è un aspetto, la massa e l'onda sono le
disposizioni: dove T543 concludeva che «ogni set vorrà la sua massa», qui ogni set ce l'ha.

### 12.5 Le foto

In `lab/strutture-modulari/estratti/foto/`: `sorgenti.png` (i modelli statici ai semi usati, allineati ai vani), `catalogo-<set>.png` (i
tasselli), `<set>-lotto.png` e `<set>-blocco.png` (tre semi), `<set>-blocco-due-lati.png`, e `accanto-a-t543.png`: il lotto di un blocco della via A
di T543, poi `neapolis` e `mesa` di questa prova. Le palazzine estratte hanno le facciate della sorgente (il tufo, le persiane, i balconi, il
portone) su impronte e altezze che la sorgente non ha, con le scale esterne contro le facciate; le taverne di `mesa` il pianterreno di pietra, il
piano d'intonaco e le falde di coppi della locanda, più frammentate (qualche pilastro del cortile della locanda resta solo in una strada).

### 12.6 Che cosa ha insegnato

1. **Il taglio a vani regolari attraversa i ritmi della sorgente** (le finestre della palazzina ogni 10 voxel, i vani ogni 32): con le facce lette
   lettera per lettera un palazzo può essere solo largo quanto la sorgente; reggono le facce pieno o vuoto in blocchi di 8 voxel, e qualche
   finestra resta tagliata a metà. Un modello statico fatto per essere tagliato (muri sui lati dei vani, il passo delle finestre sul vano, scale
   in un vano loro) si ricomporrebbe meglio: è la richiesta della prova pagata (M5).
2. **Le coppie osservate, non le classi**: le classi transitive fanno incontrare una stanza col vuoto attraverso un muro.
3. **Una scala nell'angolo rende unica la facciata che tocca**: si toglie dalla sorgente (la copia senza scale) e si rimette dal tassello della
   scala dove sta, o dalla ricucitura.
4. **Una stanza vuole qualcosa sopra**: va detto nella faccia di sopra, o l'onda lascia stanze senza tetto.
5. **255 simboli bastano senza le quattro rotazioni** (277 firme con le rotazioni): la sorgente ha già le facciate nelle quattro direzioni.
6. **Ricucire vuol dire scolpire**: la ricucitura del kernel di T543 (scegliere un altro vano che incontra i vicini) coi tasselli estratti non trova
   quasi mai un vano adatto; la ricucitura in MarkovJunior scolpisce porte, soglie e scale, e cambia col seme (la porta che apre è scelta a caso
   fra quelle che servono).
7. **La scala esterna è la ricucitura verticale che regge**: la rampa interna entra solo nei vani senza muri vicini e, nei vani della locanda, il
   cammino del kernel non sempre la sale; la scala esterna sta in una strada, sale contro la facciata, e il kernel la sale. Nel Far West è anche la
   scala dei saloon.
8. **Una sorgente semplice si ricompone meglio**: la palazzina (un parallelepipedo) regge tutte le masse provate; la locanda (pianta a L, falde a
   più altezze) dà 27 tasselli di tetto, la sua massa sta su impronte di 2 × 2 e 3 × 2 vani e 3 semi su 8 del suo blocco l'onda li rifiuta.

## 13. La quarta prova (T559): i set estratti dai modelli ricchi del banco

Il laboratorio è [`lab/strutture-modulari/conferma/`](../../lab/strutture-modulari/conferma/README.md), lo script
`lab/scripts/strutture-modulari-conferma.ts`; le misure sono la corsa di 8 semi in `misure.json`, le foto in `foto/`. Nessun modello è stato
chiamato e nessun file del gioco è cambiato. Il chiarimento dell'autore (27/11): le sorgenti sono i modelli ricchi del giro di conferma del banco
(`lab/banco/conferma/`, T173), la terna `moderna` (`/1`, `/2`), `steampunk` (`/1`, `/2`), `locanda` (`/2`, `/1/seconda`); i quartieri di T543
(`palazzina`, `popolare`, `villa`) restano validi, l'autore li preferisce alle foto di T557, e il loro dettaglio è il metro.

### 13.1 L'estrattore, affinato per i modelli ricchi

L'estrattore, il set e il programma sono quelli di T557 (§ 12), presi così come sono; cambia la **sorgente** (`caricatore.ts`), perché i modelli
del banco sono disegnati in un altro modo:

- **i piani**: sono a 20 voxel per casella con 34-36 voxel da solaio a solaio (il pian terreno della locanda sopra la sua cantina di una casella).
  I solai si leggono dai voxel (uno strato che copre buona parte dell'edificio e molto più di due voxel sotto) e ogni piano va su un vano suo,
  il solaio in fondo, stirato o premuto a 32; la pianta va a 16 per casella come in T557;
- **i mobili per forma**: lo Scultore del banco disegna mobili, scale e rivestimenti nello stesso «legno», e i nomi della tavolozza non bastano più.
  Un voxel la cui colonna arriva al soffitto è muro, pilastro, architrave o vetro; il resto si taglia in pezzi, e un pezzo resta se è sottile (tre
  voxel o meno: ringhiere, parapetti, davanzali), largo (una galleria, un tetto), una scala (a gradini dal pavimento verso il solaio) o, sul tetto,
  alto (un volume); il resto, tozzo e basso sotto un soffitto, è un mobile e va. Tolti 5-22 mila voxel per modello, oltre ai 0,9-9 mila tolti per
  nome (piante, tessuti, acqua, vapore, luci, fuoco, botti);
- **le scale per forma e fatte rampa**: un gradino di 4 voxel a 20 è di 3,75 a 16, più del passo del cammino (3). Le colonne della scala si alzano
  fino a un passo da quella accanto, il primo gradino si abbassa a un passo dal pavimento (250-3 400 voxel di rampa per modello). Il tassello della
  scala ora si trova (2-3 per set; T557 lo trovava solo nella palazzina, dove la scala si chiamava scala).

| | `moderna` | `steampunk` | `locanda` |
|---|---|---|---|
| vani delle due sorgenti | 3 × 3 × 3, 3 × 2 × 3 | 3 × 3 × 3, 3 × 2 × 3 | 3 × 2 × 3, 2 × 2 × 3 |
| **tasselli** (stanza, tetto, cortile, scala) | **52** (29, 19, 2, 2) | **65** (32, 28, 3, 2) | **46** (24, 18, 1, 3) |
| vani, copie per la ricucitura | 56, 48 | 70, 44 | 62, 44 |
| firme, lettere vestite, simboli del programma | 56, 104, 137 | 70, 114, 148 | 55, 92, 127 |
| il programma | 19 272 caratteri | 20 321 | 18 575 |

I modelli del banco sono **uguali a ogni seme**: i tasselli vengono da due modelli dello stesso bersaglio, non da più semi di uno.

### 13.2 Le masse: tre ambientazioni, l'inviluppo, le impronte misurate

Tre masse (`conferma/masse.ts`), con le lettere di quelle di T557: **`ville`** (ville sole nei giardini, 3 × 3, 3 × 2 e a volte 2 × 2, un
quarto dei lotti lasciato a giardino, uno o due piani), **`officine`** (3 × 2 fino a 4 × 4, un cortile stretto, due o tre piani), **`locande`**
(2 × 2 sul fronte della strada maestra e qualcuno arretrato, da uno a tre piani, un quinto dei lotti vuoti: la massa bassa e rada).

Con la massa di T557 (ogni vano di un'impronta una stanza, ogni piano tutto stanze) l'onda rifiuta **ogni** seme del blocco di `moderna` e di
`steampunk`: i modelli ricchi hanno porticati, terrazze e volumi sfalsati sull'orlo. La massa diventa un **inviluppo** (`MassingSpec.roles`, un
campo facoltativo della massa di T557, i cui valori restano quelli di prima): l'orlo di un'impronta a terra (`Y`, che la massa scrive per ultimo)
può essere stanza o porticato, l'interno è stanza, un piano sopra stanza o terrazza, il tetto è tetto, la strada è strada. Due trappole trovate e
chiuse: col porticato ovunque nell'impronta, o con l'aria al posto del tetto (il vano d'aria di un set pesa cento volte un tetto), l'onda riempie
impronte intere di vani d'orlo della sorgente, una lama di vetro o un paletto; coi cortili sulle strade sparge per le strade i pezzi di muro che i
cortili della sorgente portano.

**Le impronte che un set regge** (`impronte.ts`, la D4 di T557) si misurano con la prima onda su un lotto con un edificio solo di ogni impronta e
altezza, e su un blocco con due edifici oltre un cortile: `moderna` regge tutto fino a 5 × 5 e tre piani; `steampunk` tutto, ma da 3 × 3 in su solo
con un piano sopra la sala; `locanda` il 2 × 2 a ogni altezza e il 3 × 2 solo di due piani e solo accanto a un altro sul lato corto. Le masse sono
scritte su queste misure: **48 semi su 48** accettati sul lotto e sul blocco (in T557, 3 su 8 del blocco di `mesa` rifiutati).

### 13.3 Le misure (8 semi)

| set | terreno | ms (onda · ricucitura · voxel) | pian terreno senza / MJ / T543 | piani alti senza / MJ / T543 | tetti MJ | porte, scale dentro, fuori | stanze (la più grande) | tasselli usati, bit |
|---|---|---|---|---|---|---|---|---|
| moderna | lotto | 363 (7 · 3 · 353) | 88 / **90** / 95 % | 0 / **64** / 0 % | 69 % | 1,5, 0,1, 0,9 | 2,8 (5) | 11 di 52, 2,9 |
| moderna | blocco | 428 (30 · 21 · 375) | 95 / **96** / 97 % | 0 / **82** / 0 % | 36 % | 7,6, 0,4, 6,1 | 17,5 (6) | 31 di 52, 4,1 |
| steampunk | lotto | 428 (9 · 15 · 404) | 100 / **100** / 100 % | 9 / **77** / 9 % | 15 % | 2,3, 0, 2,3 | 2,5 (6) | 24 di 65, 3,8 |
| steampunk | blocco | 527 (36 · 5 · 484) | 86 / **100** / 86 % | 23 / **92** / 23 % | 8 % | 6,8, 0, 6 | 13,9 (6) | 50 di 65, 4,8 |
| locanda | lotto | 364 (8 · 2 · 353) | 100 / **100** / 100 % | 0 / **89** / 0 % | 57 % | 2,3, 0,3, 2 | 3,4 (4) | 11 di 46, 3,2 |
| locanda | blocco | 467 (37 · 8 · 419) | 100 / **100** / 100 % | 0 / **81** / 0 % | 64 % | 14, 3,3, 12,8 | 23,9 (4) | 17 di 46, 3,9 |

- **Nei tetti del mondo** (`worldNodeErrors` muto, `FORM_LIMITS` e `WORLD_NODE_LIMITS` nella corsa), il blocco in 0,43-0,53 s (al più 0,77).
- **La ricucitura in MarkovJunior** porta i piani alti al 64-92 % (l'onda sola 0-23 %); quella del kernel di T543 non apre niente, come in T557.
  La **scala esterna** fa quasi tutto il lavoro verticale (6-13 a blocco), la rampa interna 0-3,3.
- **Il cammino del kernel** sui voxel (il primo seme con un edificio): `steampunk` blocco 58 vani e nessuna differenza dal grafo; `moderna` 60 e
  10 solo dal grafo; `locanda` 74 e 12 solo dal grafo (oltre porte aperte nei vani di tetto a falde e nei porticati di vetro). Le rampe nate dai
  gradini della sorgente reggono.
- **La varianza**: la massa cambia il 20-27 % dei vani fra due semi; a massa ferma l'onda cambia il 33 % delle firme in `moderna`, il 26 % in
  `steampunk` (T557: 13 % e 38 %) e il 6 % nella locanda (le sue impronte di 2 × 2 hanno poche soluzioni: la sua varietà è la massa); l'uso dei
  tasselli dista 0,06-0,32, i colori fra i set 0,47-0,76.

### 13.4 Il dettaglio, accanto a T543

Il metro dell'autore è il dettaglio di T543. Le foto lo dicono meglio (`foto/moderna-accanto-a-villa-t543.png`: la `villa` di T543 accanto a
`moderna`, dal davanti e dal retro; `foto/accanto-a-t543.png`: `palazzina` e `popolare` accanto a `steampunk` e `locanda`); i numeri di
`dettaglio.ts` lo dicono allo stesso modo per ogni griglia:

| griglia (blocco, primo seme) | materiali | bordi di materiale | rilievo | superficie/volume |
|---|---|---|---|---|
| T543 `villa`, `palazzina`, `popolare` | 6, 8, 6 | 13 %, 13 %, 13 % | 13 %, 12 %, 12 % | 0,55, 0,60, 0,57 |
| T559 `moderna`, `steampunk`, `locanda` | 9, 11, 7 | **34 %, 27 %**, 12 % | 17 %, **21 %**, 17 % | 0,81, 0,62, 0,60 |
| i sei modelli statici d'origine | 6-10 | 16-42 % | 12-25 % | 0,49-0,65 |

**Per superficie** i set estratti dai modelli ricchi superano T543 (il doppio dei bordi di materiale in `moderna` e `steampunk`, più rilievo in
tutti e tre) e tengono il dettaglio dei loro modelli: è ciò che T557, da sorgenti povere, non poteva avere. **Per quartiere** T543 resta più
ricco: ogni vano costruito, giardini, tetti a terrazza arredati, scale bianche e recinti, mentre i quartieri di T559 sono radi, edifici su lotti
di selciato; e `moderna` mostra ancora qualche lama di vetro (la facciata continua della villa che il vano taglia e che l'onda lascia in piedi
accanto a un porticato). **`moderna` contro la `villa` di T543**: la villa di T543 è un quartiere fitto di case a falde con tetti a terrazza,
giardini e scale, uniforme nello stile; `moderna` sono ville sole, più varie (vetrate, legno scuro, terrazze, scale esterne nere), più dettagliate
nella facciata, meno nel lotto (niente giardino, niente recinto). Il dettaglio di T543 è anche densità e terreno, che una massa rada sul selciato
della sorgente non dà.

### 13.5 Che cosa ha insegnato

1. **I modelli ricchi si estraggono, ma per forma e non per nome**: mobili e scale si riconoscono dalla geometria (la colonna che arriva al
   soffitto, il pezzo tozzo e basso, il pezzo a gradini). Restano le cose sottili, larghe o alte che non sono edilizia.
2. **Un passo di piano diverso dal vano si porta, un gradino no**: i piani si stirano su un vano, i gradini vanno resi rampa.
3. **La massa è un inviluppo**, con l'orlo distinto dall'interno, la terrazza sì e l'aria al posto del tetto no.
4. **Le impronte si misurano una volta per set** in pochi secondi, e la massa scritta su di esse non perde semi.
5. **La strada è solo strada**: i cortili della sorgente portano pezzi di muro.
6. **Due modelli valgono più di quattro semi**: i modelli del banco sono uguali a ogni seme, e due modelli danno più firme e più varianza.
7. **Il dettaglio per superficie c'è, quello del quartiere no**: la densità, i giardini e i tetti arredati di T543 vengono dalla massa e dal terreno,
   non dai tasselli. Una massa più piena e i lotti vestiti (giardini, recinti) sono la parte che manca, e non chiede modelli nuovi.

### 13.6 La catena

La catena del § 11 resta, con queste aggiunte se l'autore dice sì alle domande (`docs/pipeline/domande/T559.md`): **M1** prende la sorgente di
T559 (i piani dai solai, i mobili e le scale per forma, le scale fatte rampa) e le impronte misurate col set; **M3** scrive le masse come
inviluppi (l'orlo, la terrazza) e sulle impronte misurate, e veste i lotti (giardini, cortili, recinti: il dettaglio del quartiere di T543);
i set del seme per ambientazione (D10) vanno in M4. Le stime non cambiano più di un punto ciascuna.

## 14. La quinta prova (T568): le scelte per edificio, la vestizione delle facciate, i tetti

Il laboratorio è [`lab/strutture-modulari/coerenti/`](../../lab/strutture-modulari/coerenti/README.md), lo script
`lab/scripts/strutture-modulari-coerenti.ts`; le misure sono la corsa di 4 semi in `misure.json`, le foto in `foto/`, i programmi in `programmi/`.
Nessun modello è stato chiamato e nessun file del gioco è cambiato.

### 14.1 Che cosa chiedeva l'autore, e la diagnosi

La risposta a T559 (28/11, chat): i set estratti da `lab/banco/conferma/` non piacciono (pieni di dettagli ma incoerenti, strani, irrealistici; il
tetto della locanda diventa una terrazza piatta); i quartieri di T543 restano il riferimento. La diagnosi, che la prova conferma: nei set estratti
l'aspetto sta nei tasselli e i tasselli vengono da modelli diversi, quindi la `wfc` mescola facciate diverse vano per vano e **nessuna scelta vale per
l'edificio intero**. T543 era coerente nello stile perché aveva un set, quindi un aspetto, per quartiere; ma anche lì ogni vano sceglieva da sé
finestra, balcone, loggia, muro cieco o nicchia: misurate, le file di campate che si ripetono sono il 4-7 %. Il task chiede sei cose (le scelte una
volta per edificio; il dettaglio come passo di vestizione; il tetto come passo suo; le misure di T543 più la coerenza e il dettaglio; le foto accanto
a T543 e T559; lo studio e la catena) e una premessa che vale più del resto: **la massa va ragionata per universo** (`neapolis` la massa di T543 più
villette e grattacieli brutalisti; `aurora` mai oltre tre piani, case staccate coi giardinetti; lo steampunk in mezzo).

### 14.2 Che cosa c'è

- **Il set strutturale** (`tasselli.ts`): i tasselli di T543 senza finestre, balconi, logge, nicchie e marcapiani; le pareti sono muri, porte o il
  portone; le lettere dell'edificio sono neutre (muro, solaio, cornice, telaio, gradino, pilastro, lastrico), scritte poi nella tavolozza
  dell'edificio. **Un set per ambientazione** (45-51 tasselli, 232-265 motivi), non uno per stile. In più: la **cima del nucleo** senza torrino (per
  un tetto a falde), i **giardini** col recinto e il cancello, la **scala esterna** che porta a una porta (il profferlo). Le facce e le loro tabelle
  sono quelle di T543 (`grande/facce.ts`), lette dal kernel.
- **La scelta per edificio** (`masse.ts`, `edifici.ts`): ogni massa ha in cima il **livello degli edifici**: ogni colonna di un edificio tiene il
  simbolo dell'edificio (`#100` e seguenti), e la **scelta** è un nodo MarkovJunior della massa stessa (un `one` tira per peso la tipologia di un
  edificio non ancora scelto, un `all` la spande sulle sue colonne). La **tipologia** è ciò che l'edificio sceglie una volta: lo stile, la tavolozza
  (muro, zoccolo, cornice, telaio, persiane, tegole in due toni, lastrico, scala, accento, insegna), le finestre (persiane, incorniciate, nastro,
  vetrata, piccola, bifora, ad arco, oblò) col davanzale, l'altezza e la larghezza, il **ritmo delle campate** (una finestra a campata, due, una ogni
  due), i piani dei balconi (nessuno, il piano nobile, tutti, l'ultimo), i marcapiani, la cornice (cornicione, semplice, gronda, nessuna), lo zoccolo
  (piperno, bugnato, pietra), il pian terreno (botteghe, abitazione, pilotis), il tetto (falde o padiglione, la pendenza, abbaini, comignoli), il
  graticcio, la grana del muro, le insegne. Sette tipologie in `neapolis` (quattro palazzine, la casa popolare, la villetta, la torre), quattro in
  `aurora`, tre nello steampunk.
- **Le maschere dell'onda** (`cellMasks`, la `map` dalla massa): oltre alla lettera, ciò che l'edificio chiede ai suoi vani: **mai un passaggio verso
  un vano di un altro edificio** (il muro di confine: un edificio è uno solo, e si raggiunge da sé), una porta su ogni vano del pian terreno di una
  bottega sulla strada, la porta in cima alla scala esterna, il recinto del giardino sulla strada e solo lì, nessun tassello di più vani fuori dalla
  griglia. Nel motore la `map` è per lettera: il kernel scrive una **lettera composta** per maschera distinta (19-61 per complesso).
- **L'onda e la ricucitura** (`onda.ts`): la via A di T543 con le maschere; la ricucitura di T543 con le maschere (non apre mai fra due edifici).
- **La vestizione delle facciate** (`facciate.ts`): il kernel impagina ogni facciata (i lati dei vani di un edificio sul fuori: una strada, un cortile,
  l'aria sopra un vicino più basso; mai un muro di confine) dalla tipologia: gli assi delle finestre dal ritmo, **gli stessi a ogni piano**; la
  portafinestra e la lastra del balcone ai piani dei balconi; le righe dei marcapiani, della cornice, dello zoccolo; i pluviali ai capi; le insegne
  accanto a una porta di bottega; i montanti e le travi del graticcio coi semi delle saette; le lame di una torre; i pannelli sotto i nastri. **Un
  programma MarkovJunior** (`FACADE_XML`, 5 500 caratteri, uno per tutte le facciate di ogni ambientazione) disegna su un foglio con tutte le facciate
  del complesso: i telai, le persiane larghe quattro voxel, davanzali e architravi, il timpano della finestra incorniciata, l'arco e l'oblò
  arrotondando gli angoli, la lastra del balcone e la ringhiera sul suo orlo, marcapiani e cornicioni sporgenti di uno, due, tre voxel, il bugnato coi
  giunti, le saette del graticcio cresciute in diagonale finché incontrano una trave o una finestra, le lame, i pluviali, le insegne, e per ultima
  la grana (pietra, mattone, cemento). Il kernel rimette ogni facciata al suo posto nella tavolozza del suo edificio.
- **I tetti** (`tetti.ts`): per ogni edificio le cime delle sue colonne, unite per lato alla stessa quota; **una terrazza resta solo dove una scala
  arriva** (un vano di terrazza raggiunto dopo la ricucitura: un torrino, una porta, una scala esterna), le altre cime sono tetti: a falde sull'asse
  lungo di un rettangolo, a padiglione su ogni altro contorno o dove la tipologia lo dice. **Un programma MarkovJunior** per tipo e pendenza
  (`roofXml`, 1 100-1 400 caratteri) gira su un ritaglio attorno al tetto: un voxel di tetto dove tutto sotto e attorno è tetto o pieno (a 45° o a 27°,
  i filari di tegole in due toni, i timpani di muro, la gronda di due voxel sul fuori), gli abbaini (una scatola dal solaio, la finestra davanti, il
  tettuccio dalla stessa regola), i comignoli attraverso il tetto e sopra, col cappello.

### 14.3 Le masse per ambientazione

| ambientazione | la massa | edifici a blocco | piani (il più alto, in media) | edifici che ne toccano un altro | distanza dal più vicino (vani) | verde della terra libera |
|---|---|---|---|---|---|---|
| T543 (il riferimento) | insulae a corte | 7 | 4, 2,1 | 57 % | 0,4 | 2-9 % |
| `neapolis` | la massa di T543 (le sue regole, il palazzo nel livello degli edifici), i palazzi di un piano spezzati in «bassi»; la villetta e la torre di dieci piani sui loro lotti | 8 | 3,75, 1,75 | 84 % | 0,16 | 0 % |
| `aurora` | case di 2 × 2 - 3 × 3 vani, un'impronta solo dove il bordo è libero, uno-tre piani, il nucleo o il profferlo, giardini | 5,5 | **2,5 (mai oltre 3)**, 1,8 | **0 %** | **1,1** | **69 %** |
| steampunk | 3 × 3 e 3 × 4 vani staccati da vicoli e cortili, due-quattro piani, il torrino su poco meno della metà | 3,5 | 4, 3,1 | 0 % | 3,1 | 0 % |

La torre sta sul lotto di un luogo (224 × 224 × 352 voxel, 17,7 milioni di celle): il lotto di un blocco ha 480 × 480 voxel e i 40 milioni di celle
di `FORM_LIMITS` gli danno al più cinque strati di 32 voxel (D4).

### 14.4 Le misure (4 semi)

| ambientazione | terreno | pian terreno prima / dopo la ricucitura | piani alti prima / dopo | scale | tetti (terrazze, falde o padiglione) | ms in tutto |
|---|---|---|---|---|---|---|
| `neapolis` | lotto | 90 / **100 %** | 42 / **97 %** | 100 % | 5, 6 | 1 240 |
| `neapolis` | blocco | 91 / **99 %** | 70 / **99 %** | 100 % | 19, 33 | 4 990 |
| `neapolis` | villetta | 96 / **100 %** | 39 / **100 %** | 100 % | 4, 0 | 360 |
| `neapolis` | torre | — | 72 / **100 %** | 100 % | 4, 0 | 1 370 |
| `aurora` | lotto | 100 / **100 %** | 100 / **100 %** | — | 0, 6 | 820 |
| `aurora` | blocco | 100 / **100 %** | 83 / **100 %** | 100 % | 0, 34 | 4 000 |
| steampunk | lotto | 88 / **100 %** | 71 / **100 %** | 100 % | 1, 3 | 800 |
| steampunk | blocco | 92 / **100 %** | 47 / **100 %** | 100 % | 7, 9 | 2 830 |

- **Nessun seme rifiutato** in 32 corse (1-9 tentativi dell'onda); **il cammino del kernel** sui voxel finali, coi tetti e le facciate, sull'intero
  lotto o l'intero blocco, concorda col grafo in tutti gli otto terreni (nessun vano raggiunto da uno solo dei due; 0,5-4 s a cammino).
- **Nei tetti del mondo**: il nodo `wfc` nel motore con `WORLD_NODE_LIMITS` e `FORM_LIMITS` scrive la griglia del laboratorio in tutti gli otto terreni
  (1,2-2,1 s; l'onda del blocco 8,5-9,7 MB, 1 125 celle, 232-265 motivi); il foglio delle facciate di un blocco 2-6 milioni di celle, il tetto più grande
  1,9 milioni; `worldNodeErrors` muto su tutti i quindici programmi. Un blocco intero (massa, maschere, onda, ricucitura, voxel, facciate, tetti) in
  2,8-5 s: i tetti sono la parte lunga (0,9-2,1 s), poi le facciate e i voxel.
- **La varianza**: fra due semi la massa cambia il 19-27 % dei vani, le tipologie in gioco distano 0,23-0,56, i colori 0,42-0,56; a massa ferma
  l'onda cambia il 60-77 % dei vani; **fra gli edifici di un blocco** i colori distano 0,61-0,88 (T543 0,03-0,09).

### 14.5 La coerenza e il dettaglio, accanto a T543 e T559

Il primo blocco di ogni prova, misurato allo stesso modo (`coerenza.ts`: le facciate sui lati aperti, le finestre come macchie di vetro, le porte
come vuoti dal pavimento; `conferma/dettaglio.ts` per il dettaglio):

| | finestre una sopra l'altra | campate a ritmo | campate con un'apertura | forme di finestra per edificio | colori per edificio | bordi di materiale | rilievo |
|---|---|---|---|---|---|---|---|
| T543 `palazzina`, `popolare`, `villa` | 57, 56, 45 % | 4, 7, 4 % | 48, 47, 50 % | 1,5, 2,3, 2,3 | 1 | 13 % | 12-13 % |
| T559 `moderna`, `steampunk`, `locanda` | 39, 39, 0 % | 0, 0, — | 19, 14, 15 % | 2,5, 5, 1 | 1 | 34, 27, 12 % | 17, 21, 17 % |
| **T568 `neapolis`, `aurora`, steampunk** | **94, 100, 92 %** | **62, 75, 86 %** | **89, 100, 98 %** | **1,5, 1, 1** | 1,75, 1,8, 1 | **20, 36, 31 %** | **16, 17, 13 %** |
| T568 senza vestizione né tetti | — | 0-2 % | 9-27 % | — | 1 | 9-11 % | 10-11 % |

La vestizione porta le finestre una sopra l'altra dal 45-57 % di T543 al 92-100 %, le campate a ritmo dal 4-7 % al 62-86 % (ciò che resta fuori: il
nucleo con le sue feritoie, una porta aperta dalla ricucitura, una scala esterna davanti a una campata), le campate con un'apertura dalla metà a
quasi tutte; ogni edificio ha una forma di finestra (due dove ha i balconi: la finestra e la portafinestra) e un colore (con lo zoccolo o il
bugnato dove passa il 15 %). Il dettaglio raddoppia (i bordi di materiale dal 9-11 % della struttura nuda al 20-36 %): `neapolis` sopra T543, `aurora` e
lo steampunk al livello di T559, ma coerenti. I tetti: in `aurora` tutti a falde o a padiglione, nello steampunk metà, in `neapolis` i bassi e i tetti
senza scala (i palazzi col torrino tengono il terrazzo di T543); nessuna terrazza per caso.

### 14.6 Le foto

In `lab/strutture-modulari/coerenti/foto/`: **`accanto-a-t543-e-t559.png`** (il blocco del primo seme di T543, T559 e T568 alla stessa vista e
larghezza della foto di confronto di T559), **`prima-e-dopo-la-vestizione.png`** (`neapolis` e `aurora` coi soli tasselli strutturali e poi vestiti),
`<ambientazione>-blocco.png` (dal davanti e dal retro, come `via-a-blocco.png` di T543), `neapolis-insula-villetta-torre.png`,
`<ambientazione>-blocchi-semi.png` e `-lotti.png` (tre semi), **`edifici-da-vicino.png`** (tre edifici per ambientazione a tre pixel per voxel).

### 14.7 Che cosa ha insegnato

1. **La coerenza viene da una scelta per edificio e da due passi che la leggono**, non dal set: lo stesso set strutturale dà palazzine, case
   popolari, case a graticcio, di pietra e di mattoni. Il set di T559 non poteva: le facciate stavano nei tasselli.
2. **Un edificio è uno solo se niente passa al vicino**: il muro di confine nelle maschere; ogni edificio si raggiunge da sé.
3. **Il cammino del kernel vede ciò che le facce non vedono**: tre tasselli di T543 (i pali dei panni davanti al mezzo di un lato, la chioma di un
   albero ad altezza d'uomo, una panchina davanti a una porta) chiudevano una porta, e un voxel di zoccolo chiudeva il varco rimasto. Va nel collaudo
   di un set (D8).
4. **Le scale esterne vogliono l'accesso e la porta**: la regola che posa una casa tiene libera la casella davanti al piede del profferlo; le maschere
   chiedono la porta in cima. Il nucleo si posa col pianerottolo verso l'interno.
5. **Le facciate si impaginano nel kernel e si disegnano in MarkovJunior**: gli assi, i piani, le porte e i confini sono del kernel; un programma
   solo, a regole locali, fa il resto; lo zoccolo va dopo le finestre.
6. **Il tetto a padiglione è una regola sola** (un voxel dove tutto sotto è tetto o pieno): il padiglione su un rettangolo, le converse su una L,
   l'appoggio a un muro più alto, il tettuccio di un abbaino; lungo un asse solo, la falda coi timpani.
7. **La massa per universo si misura**: piani, contatti, distanze e verde dicono subito se una massa rispetta la premessa.

## 15. I nomi proposti

Verificati liberi nel glossario (ADR-0117) e nel codice; entrano nel glossario con M1, quando esistono in `src/` (il test del glossario vuole
che i nomi inglesi ci siano):

| nome | inglese | che cosa | perché non un altro |
|---|---|---|---|
| tassello | `Brick` | un programma di uno o più vani con le facce lette dal kernel | «modulo» è il modulo dell'universo, «blocco» il lotto di più luoghi, «pezzo» `<pieces>`, «parte» le parti del mondo, «prefabbricato» è vietato (è il timbro), «tessera» è del tileset |
| set di tasselli | `BrickSet` | i tasselli di uno stile, coi pesi | — |
| vano | `Bay` | un posto del tessuto: 2 × 2 caselle e un piano | «cella» è il posto della griglia di un programma |
| tessuto | `Fabric` | ciò che il kernel tesse coi tasselli sopra i luoghi | «composizione» è ciò che una struttura contiene (ADR-0179) |
| massa | `Massing` | lo scheletro: le altezze, i nuclei, i ponti | — |
| tessuto di base | `baseFabric` | la massa vestita senza onda, valida per costruzione | «sfondo» è già di altro (la corona) |
| complesso | `Complex` | (T543) il modello della via A: la massa e una `wfc` su un set, un complesso per lotto o per blocco, un seme per edificio | «struttura» è la classe, «edificio» ciò che il mondo indossa |
| ricucitura | `stitch` | (T543) ciò che il kernel fa dopo l'onda: un muro che diventa porta dove un vano non si raggiunge, coi vani rivestiti di motivi che incontrano ancora i vicini | «riparazione» è dell'Ingegnere (il codice che fallisce) |
| concentrazione | `concentration` | (T543) quali complessi il Cartografo mette in una regione e con che peso (la «serie», lo stesso complesso allo stesso seme ripetuto, è caduta con la risposta D6 a T543) | — |
| estrattore | `extractBricks` | (T557) ciò che taglia un modello statico della libreria in tasselli: la sorgente sui vani, la parte edilizia, il cammino, le facce, le coppie | «scultore» è l'agente che scrive i modelli |
| sorgente | `BrickSource` | (T557) il modello statico a un seme da cui un set è estratto, posato sui vani | «origine» è dell'eredità delle carte |
| firma | `Signature` | (T557) i vani le cui facce incontrano le stesse facce, con gli stessi passaggi e le stesse lettere della massa: il motivo della prima onda | «chiave» è la faccia sola |
| vestizione | `dress` | (T557) la `map` del complesso che dalla firma e dallo stato scrive la lettera del vano da mettere (com'è, con la porta, con la scala) | «veste» è del sito |
| scala esterna | `outdoorStair` | (T557) la scala della ricucitura in un vano di strada, che sale contro la facciata alla porta del piano di sopra | — |
| inviluppo | `envelope` | (T559) la massa letta come il volume massimo: l'orlo di un'impronta a terra può essere stanza o porticato, un piano sopra stanza o terrazza (`MassingSpec.roles`) | «sagoma» è della misura dello Scultore |
| impronte rette | `heldFootprints` | (T559) le impronte e le altezze che l'onda di un set risolve, misurate una volta per set (`impronte.ts`) | «impronta» da sola è quella di una forma (`forms.ts`) |
| set strutturale | `StructuralSet` | (T568) il set di tasselli che dice solo la struttura (stanze, porte, corridoi, scale, nuclei, portici, cortili, giardini, terrazze), un set per ambientazione; l'aspetto lo danno la tipologia e i due passi | «set» da solo è quello dei tasselli che portano l'aspetto (T543, T559) |
| tipologia | `Typology` | (T568) ciò che un edificio sceglie una volta, prima dell'onda: stile, tavolozza, finestre, ritmo delle campate, balconi, cornici, zoccolo, pian terreno, tetto | «archetipo» è del personaggio senza individuo (ADR-0222), «stile» è della guida dell'Artista, «tipo» è troppo largo |
| livello degli edifici | `buildingLayer` | (T568) lo strato in cima alla griglia della massa, dove ogni colonna di un edificio tiene il simbolo dell'edificio (la sua tipologia) | «strato» è del sottosuolo (ADR-0249) |
| scelta | `choice` | (T568) il nodo della massa che dà a ogni edificio la sua tipologia, una volta, per peso | — |
| muro di confine | `partyWall` | (T568) la regola delle maschere: nessun passaggio fra due vani di due edifici | — |
| maschera | `cellMask` | (T568) i motivi che un vano può tenere: la lettera della massa e ciò che l'edificio chiede ai suoi lati; nel motore una lettera composta della `map` | — |
| vestizione delle facciate | `dressFacades` | (T568) il passo che impagina e disegna le facciate di un complesso (il kernel gli assi, un programma MarkovJunior il resto) | «vestizione» da sola è la `map` di T557 (`dress`) |
| foglio delle facciate | `facadeSheet` | (T568) la griglia con tutte le facciate di un complesso in strisce, su cui gira il programma delle facciate | — |
| passo dei tetti | `roofPass` | (T568) il programma che alza un tetto sul contorno della massa, a padiglione o a falde, coi comignoli e gli abbaini | — |
| cima del nucleo | `coreTop` | (T568) l'ultimo segmento del nucleo, sotto un tetto a falde, senza torrino | «torrino» è la cima che esce sul tetto |

## 16. Le domande per l'autore

Dopo la quinta prova (T568) le domande sono **in un file solo**, [`docs/pipeline/domande/T568.md`](../pipeline/domande/T568.md), raccolte alla fine
come l'autore ha chiesto: le nuove di T568 e quelle di T543 e T559 che valgono ancora (dette superate o riprese, col consiglio rivisto), ognuna
con le opzioni e il consiglio. D/T559 è chiusa (D1-D11 superate dalla risposta del 28/11).

Prima, dopo la quarta prova:

Dopo la quarta prova (T559) le domande sono **in un file solo**, [`docs/pipeline/domande/T559.md`](../pipeline/domande/T559.md): le sette di
T557, riportate per intero e aggiornate coi nuovi estratti (il consiglio rivisto), e le nuove di T559, ognuna con le opzioni e il consiglio, così
che l'autore decida una volta sola con tutti i risultati davanti. `docs/pipeline/domande/T557.md` resta com'era, rimandata a T559.md.

Prima, dopo la terza prova:

Le sette di T543 hanno avuto risposta il 27/11 ([`docs/pipeline/domande/T543.md`](../pipeline/domande/T543.md), chiusa): la terza prova le ha
usate tutte (§ 12). Le domande nuove sono in [`docs/pipeline/domande/T557.md`](../pipeline/domande/T557.md), ognuna col consiglio: (D1) il set nel
kernel estratto dai modelli statici della libreria; (D2) chi scrive il programma (l'Architetto la massa, il kernel la ricucitura dal set); (D3) la
scala esterna e la rampa interna; (D4) i semi rifiutati; (D5) i modelli statici fatti per essere tagliati; (D6) la parte edilizia detta dalla
tavolozza; (D7) le masse per ambientazione e i set che crescono a mondo acceso.

Prima: le sette di T522 hanno avuto risposta il 27/11 ([`docs/pipeline/domande/T522.md`](../pipeline/domande/T522.md), chiusa): la seconda prova le ha
usate tutte (§ 10.2). Le domande nuove sono in [`docs/pipeline/domande/T543.md`](../pipeline/domande/T543.md), ognuna col consiglio: (D1) la via:
la A con le tre cose del kernel, la B rimandata; (D2) il formato del set: tasselli che sono programmi e facce lette dal kernel, non il tileset di
MarkovJunior con le sue righe di vicini; (D3) la stanza più piccola: 2 × 2 vani, 4 × 4 caselle; (D4) i tetti: misurati e ricuciti, non
obbligatori; (D5) un set per modello; (D6) le concentrazioni del Cartografo; (D7) i set per pianeta.

## 17. Che cosa non è provato

- **Dopo M2 (T592)**: le masse e le tipologie del seme sono quelle della quinta prova, scritte a mano (le scrive il Concilio con M3 e M4); il
  Cartografo non sceglie i complessi (lo fa il kernel, a caso dal seme, negli abitati dei mondi che lo dicono: M5 per regione); i props dei
  tasselli restano i loro (M5); l'arredo di un complesso costa qualche secondo per edificio e si ferma a sei edifici; la massa di `neapolis` gira
  ancora col flusso di prima (`flow: "ours"`); l'altezza dei piani è per universo (D3 A), un blocco di cinque strati al più a 34 voxel; il
  rilievo vero sotto un complesso è il lotto piano di un blocco; nei mondi di molti un blocco si fa in 7-11 s nel processo del mondo (sotto il
  guardiano di 45 s, mai provato con molti complessi caricati insieme).
- **Dopo M4 (T594)**: l'Architetto vero non è stato chiamato (i test vanno coi modelli locali, che scrivono il campione: case di due piani
  staccate); scrive solo la massa del lotto di un luogo (il collaudo di un blocco tesserebbe 480 × 480 voxel), una volta alla Genesi; le
  premesse si misurano sulle lettere della massa, non sui voxel (il verde è la quota di vani `G`, non dell'erba); le scale esterne di
  `aurora` e dello steampunk ora solo sul piede e la testa della massa, non viste nel browser.
- **Visto nel browser (T592)**: nello steampunk l'onda posa le scale d'emergenza anche nei cortili e sui terrazzi (i ruoli `YRx` della scala
  esterna, dal set di T543), spesso due a due testa contro testa e senza una porta in cima: un cavalcavia di ferro più che una scala
  d'emergenza. È il «troppe scale esterne» dell'autore del 29/11: da decidere con M4 (la scala esterna solo dove la massa la posa, `x` e
  `u`, con la porta in cima chiesta dalle maschere).

- **Dopo la quinta prova (T568)**: l'altezza dei piani per edificio (la griglia dei vani ha piani di 32 voxel per tutti: D3) e le facciate a
  densità più alta (D5) non ci sono; le tipologie sono scritte a mano nel laboratorio, non dal Concilio (D2); i tasselli non variano per seme; le
  maschere, la ricucitura e i due passi sono del laboratorio, il motore ha eseguito l'onda nei tetti del mondo e scritto la stessa griglia, i due
  programmi della vestizione girano nel motore sui loro fogli; i grattacieli stanno solo sul lotto di un luogo (D4); la massa di `neapolis` gira
  sotto il flusso di prima (le regole di T543), le altre e i due passi sotto la semantica del contratto; il terreno in piano; niente nel kernel, nel
  renderer o sul filo.
- **Dopo M7 (T597)**: il Cartografo vero non ha scelto il quartiere di un pianeta (i test vanno coi modelli locali, la regola del kernel); i
  moli d'attracco del § 9 sono le passerelle fino al bordo del lotto, gli approdi delle capsule restano del kernel sul bordo della stazione; il
  globo dipinge una stima delle città (`GLOBE_SETTLED`: da lontano non si sa quali luoghi saranno abitati), non visto nel browser; la cupola è
  a gradini di un voxel, senza lanterna.
- **L'Architetto vero**: che sappia scrivere un set e la sua massa con le facce giuste (le legge il kernel, ma un set che non si chiude torna
  indietro, e quante volte non si sa): M5.
- **La bellezza**: i tasselli delle due prove sono scatole con finestre in tre tavolozze; le foto mostrano la massa e il tessuto, non ciò che
  l'Architetto farebbe; nessun tassello varia per seme.
- **Il gioco**: niente è nel kernel. Il motore ha eseguito la via A nei tetti del mondo (lotto e lotto di un blocco) e scritto la stessa griglia
  del laboratorio; la ricucitura, i motivi consegnati dal motore, il rendering a istanze, il passo del server, il client sottile e i tetti
  raggiunti nel gioco sono stimati, non provati. I tempi sono di una macchina carica di altri agenti.
- **Il formato del set come programmi**: il laboratorio costruisce il nodo `wfc` dal set; il formato coi tasselli che sono programmi (D2) è
  descritto, non scritto.
- **Il rilievo**: le due prove sono in piano; col rilievo vero (ADR-0256) un complesso sta su una terrazza (`onTerrace`) come le strutture di oggi.
- **La regola 10 dopo la ricucitura**: ciò che resta fuori sono soprattutto i tetti dei palazzi di un piano (nessun nucleo, nessuna porta che
  li veda) e qualche vano accanto al muro di un nucleo o di una scala (la ricucitura non riveste i tasselli di più vani); il cammino del kernel concorda col grafo sul luogo di mezzo, non su un complesso
  intero nel gioco.
- **La via B**: il suo collaudo guarda la finestra della regione e la conta raggiunta (ottimista); la ricucitura sul quartiere intero non è più
  uguale in ogni ordine; il tessuto di base nuovo (stanze e corridoi) è valido sui semi provati, non dimostrato su ogni massa.
- **Le carte**: il set come carta, il viaggio con le carte portate, il clone: descritti, non fatti.
- **I riferimenti**: il post di r/Unity3D non letto; PlanetSmith non dice come genera.
- **Dopo la terza prova (T557)**: l'estrattore e il set sono nel laboratorio; le due `wfc` del set le costruisce il laboratorio (il formato del set,
  una riga a tassello in `insiemi/*.json`, non lo legge nessuno); i tasselli non variano per seme (vengono da semi diversi della sorgente); la massa
  non sa quali impronte il set regge e l'onda rifiuta i semi che non regge (3 su 8 nel blocco di `mesa`); la rampa interna nei vani della locanda
  non sempre la sale il cammino del kernel (8 vani su 76 del blocco raggiunti solo sul grafo); i tetti della palazzina si raggiungono solo per
  caso; due sorgenti sole, a 16 voxel per casella e con 32 voxel da solaio a solaio (una sorgente con un altro passo andrebbe scalata in altezza,
  non provato); il terreno in piano; niente è nel kernel, nel renderer o sul filo.
- **Dopo la quarta prova (T559)**: i modelli del banco sono uguali a ogni seme (i tasselli vengono da due modelli, non da semi); i mobili per
  forma lasciano le cose sottili, larghe o alte che non sono edilizia (la caldaia grande di `steampunk/1`); le lame di vetro di `moderna` dove un
  porticato tocca una facciata continua; il cammino del kernel misurato sul primo seme con un edificio (10-12 vani a blocco solo sul grafo in
  `moderna` e `locanda`, nessuno in `steampunk`); il dettaglio misurato per superficie, non la densità né il terreno del quartiere; il terreno
  in piano e la strada col selciato della sorgente; niente nel kernel, nel renderer o sul filo.
