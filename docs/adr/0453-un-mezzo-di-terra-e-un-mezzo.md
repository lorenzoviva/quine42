# ADR-0453 — Un mezzo di terra è un mezzo: la classe `landcraft`, il genere che ne dice la misura, le ruote, chi guida

Data: 2026-12-27 · Stato: accettato · Riferimenti: ADR-0227 (il veicolo), ADR-0228 (lo Scultore delle navi), ADR-0244 (ciò che sembra un veicolo si guida),
ADR-0290 (un veicolo si disegna come ciò che è), ADR-0300 (la sella), ADR-0357 (i tasti dicono dove andare), ADR-0364 (i parcheggiati), ADR-0377 (il metro),
ADR-0415 (il confine), ADR-0420 (la classe `railcar`), ADR-0443 (`world.settings`), ADR-0451 (i posti), note dell'autore sulla run 5 (26/12/2026), T833

## Contesto

Nella run 5 le auto, le bici e le carrozze del Concilio andavano all'indietro o di lato, la bici procedeva in direzione ortogonale a sé stessa, un'auto era più
piccola di una persona e chi la guidava usciva dal tettuccio. Su terra un veicolo era un mobile: la classe `furniture`, una scatola di una casella (due alla taglia
Grande), il fronte dove un armadio ha le ante. Lo Scultore non sapeva di scolpire un mezzo e il kernel non glielo controllava; le navi e le carrozze su
rotaia hanno da tempo classe, scatola, mestiere e controlli loro. E a misura vera il moto di prima, quello di una barca posata a terra, non passa nelle strade: in una di 2 · 4 · 2
caselle un'auto di 2 × 4 si ferma alla seconda svolta contro un lampione (`lab/banco/mezzi/guida.ts -- car --prima`).

## Decisione

1. **La classe `landcraft` e otto generi** (`LANDCRAFT` in `src/mj/classes.ts`), un elenco chiuso, perché un genere è una misura e un modo di starci: bici e moto 1 × 2
   caselle (a cavalcioni), carretto 1 × 2,5 (lo si spinge da dietro), carro 2 × 4,5 e carrozza 2 × 5 (a cassetta), auto 2 × 4, furgone 2,5 × 6 e autobus 3 × 8 (dentro). Dal metro,
   non dalle taglie di D&D: un mezzo di terra non ha taglia. Il muso è verso y grande. Il manifest dice `vehicle.kind`; chi non lo dice ha il genere delle parole del suo nome, che sono
   dati di ogni universo (`world.settings → landcraft`), se no è un carro.
2. **Il kernel misura e rifiuta** (`measureLandcraft`, `landcraftErrors` in `src/kernel/landcraft.ts`): di traverso, corto, stretto, senza posto di guida, con la testa nel tetto, senza spazio per le
   gambe, coi comandi dietro o lontani. Il motivo torna allo Scultore. I posti sono le lettere di ADR-0451: `driver`, `saddle`, `seat`, e `helm` per ciò che si ha in mano
   (il volante, il manubrio, le redini, le stanghe di un carretto).
3. **Un generico per genere**, scritto a mano (`tools/generici/mezzi.ts`), che ogni mezzo veste finché il suo modello non è della classe: un mondo già nato si guida bene alla prima apertura, senza
   chiamate, con la riparazione che dà classe e genere (`repairVehicleClaims`). È anche il primo esempio che lo Scultore riceve per quel genere; poi il generatore riscolpisce i suoi
   (`--rigenera modelli --tipi …`), nella scatola del genere.
4. **Su ruote, non su acqua** (`src/kernel/wheels.ts`): il mezzo gira attorno all'asse dietro, non più stretto di 0,6 volte la sua lunghezza e non più veloce di quanto le ruote tengano, rallenta per una curva,
   frena. Da fermo si gira sul posto, piano. Chi chiede la via alle sue spalle va in retromarcia per un quarto di giro e poi avanti; chi sta in sella o spinge si volta.
5. **Chi guida guarda avanti** (`drive`): i tasti dicono una di otto vie, una strada ha lampioni, svolte e auto in sosta. Chi guida tiene la linea in cui è, la sposta attorno a ciò che ha davanti, aspetta
   la svolta se non c'è ancora posto, e contro qualcosa con la via aperta accanto torna indietro quanto basta. Contro un muro resta: dove il tasto dice e non si passa, ci si ferma. Ciò che tocca di striscio
   lo scosta (`GRAZE`, al più 0,6 caselle). L'impronta resta quella vera, colonna per colonna.
6. **Si parcheggia a misura vera** (`vehicleSpot`): lungo la strada e accosto al marciapiede, con due ruote sopra dove la carreggiata è stretta, e sempre un passaggio di `PASSAGE` (2,5 caselle) accanto, per tutta la
   lunghezza; solo da dove si può uscire largo quanto si è. Dove non c'è, non nasce: un'auto in un vicolo no, una bicicletta sì. Nel box di un complesso (2 caselle) solo bici e moto.
7. **Si sale dal fianco**: a un passo e mezzo dallo scafo, dovunque lungo di esso, non dal suo centro (un autobus è lungo 8); così anche la portata del server.
8. **Chi sente che qualcuno sale su un mezzo comanda solo i suoi**: `vehicle:boarded` è di ogni veicolo del mondo, e il battello di `orichalcum`, che non guardava di chi fosse, tirava il
   freno a ogni carrozza. Da un evento `vehicle:…` il codice di una cosa non comanda i mezzi di un altro modulo; da un'azione, da un sistema, sì.

**Confine** (ADR-0415): nel kernel stanno la misura, il moto, l'urto e il posto dove nasce, perché sono autorità e regola 10 (K1, K2: ciò che sembra un veicolo si guida), e la classe, che è una
primitiva del Concilio (K5: il Carrozziere scolpisce ciò che va su ruote). Nel seme stanno i generici e le parole; lì un universo dice i suoi.

## Alternative scartate

- **Girare il modello all'uso** (il lato lungo verso la prua): raddrizza una bici, non dice dove sta chi guida né quanto è grande; e di un mobile quadrato non sa il verso.
- **Riscolpire tutto subito**: ogni mondo già nato avrebbe pagato, e fino ad allora si sarebbe guidato male.
- **La taglia di D&D come misura**: un'auto e un carro sono «Grandi» entrambi; un'auto è larga due metri e lunga quattro.
- **I tasti che girano le ruote** (sinistra e destra della prua): è ciò che ADR-0357 ha tolto; e in una strada chiede di raddrizzare a ogni svolta con quattro tasti.
- **Solo un moto più indulgente** (scivolare lungo tutto): un'auto passerebbe di lato fra due lampioni; e un muro non la fermerebbe più.

## Conseguenze

- In una strada di 2 · 4 · 2 coi lampioni bici, moto, carretto, carro, carrozza e auto girano l'isolato nei due versi, anche con le auto in sosta; il furgone senza auto in sosta; l'autobus è dei viali.
- Le ruote e le gambe del cavallo non girano: il modello è fermo.
- Un universo che scrive a mano i suoi veicoli tiene i suoi modelli (`COUNCIL_ORIGINS`), ma su terra anche loro vanno su ruote.
- Il chiarimento per l'Ingegnere sta nella riga dell'evento, nel registro del Contratto.
- Nessuna superficie nuova per la sicurezza: `kind` è un elenco chiuso e l'unico campo in più verso i client, la portata di un veicolo si allunga solo fino al suo scafo.
