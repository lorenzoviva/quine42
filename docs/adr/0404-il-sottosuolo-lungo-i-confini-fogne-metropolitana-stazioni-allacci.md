# ADR-0404 — Il sottosuolo lungo i confini: le fogne e la metropolitana sotto le sedi, le stazioni sotto i nodi, i tombini, l'allaccio dei complessi

Data: 2026-12-22 · Stato: accettato (task T735 del backlog, tappa C13 della catena delle scale) · Completa: ADR-0390 (le reti sui confini:
i livelli `under` e `deep`), ADR-0396 (la sede nei luoghi: la firma), ADR-0400 (le opere: lo scavo coperto), ADR-0399 (i posti),
ADR-0398 (i tipi del seme), ADR-0250 (regola 10) · Supera, nei luoghi nuovi di un mondo con le reti sotto il suolo: ADR-0316 (le linee
per file e colonne di luoghi) e ADR-0321 (il passante a mondo acceso), che restano per i complessi già visti

## Contesto

Lo studio di T679 ([`docs/design/reti-su-piu-blocchi.md`](../design/reti-su-piu-blocchi.md) §§ 3.2, 5.5, 7.4, 7.5) ha misurato che il
sottosuolo viveva solo dentro i complessi: le dorsali delle fogne e le linee della metropolitana del seme (ADR-0316) attraversavano
45-184 luoghi ma erano scavate nel **3-8 %** di essi, sotto un complesso; in sei universi **nessuna coppia di complessi era unita sotto
terra**, e l'unica stazione aveva dodici vani di galleria che finivano nella terra. La causa: la rete era dentro una forma (il
complesso), si univa solo fra forme caricate e pronte (`knitUnderground`, ADR-0321), e un difetto di una forma toglieva tutto. Il modello
dello studio: **le reti stanno sui confini**, sopra e sotto; fogne a −1 e metropolitana a −2 **sotto le sedi**, le stazioni sotto i
nodi, i tombini come posti, e l'**allaccio** corto dalla cucitura di un complesso alla linea sotto la strada. La riga C13 della catena
([`docs/design/catena-delle-scale.md`](../design/catena-delle-scale.md) § 8.2) chiede: la linea scavata nel 100 % dei luoghi di città
che attraversa, e un corpo che va da un complesso a una stazione a tre luoghi di distanza.

Il grafo (ADR-0390) sapeva già tracciare le reti `under` e `deep` (una sede per confine a ogni livello, a un passo fisso dal suolo), e
la firma dei piani le portava già; non erano niente nel mondo. ADR-0400 ha dato la primitiva che serviva: lo **scavo coperto**, una
galleria a caselle sotto un terreno che resta intatto.

## Decisione

1. **Le gallerie sono scavi coperti del kernel, non forme.** Il criterio 5 dello studio («nessuna geometria dipende da quanto tempo ha
   avuto una forma per tessersi») e il criterio 4 («un pezzo che manca ha il suo ripiego») valgono qui più che altrove: una linea è
   geometria, e si ricava dalla firma del piano come la sede di superficie. Il vestito del set dell'universo viene dopo, come per le
   opere (ADR-0400).
2. **Un'opera in più, `gallery`** (l'undicesimo valore di `WORKS`): una rete sotto il suolo abbastanza profonda per un corpo
   (`offset` ≤ −`BURIED_COVER`, 6 livelli: la volta di cinque e un livello di terra) è una galleria; una più vicina al suolo resta
   `buried` (un tubo: dato, non scavato). Si scavano le caselle delle fasce **che si camminano** (`STRIP_TRAITS.walk`): un `conduit`
   non è una galleria. Due sezioni per nome: `sewer` (un camminamento di 2) e `subway` (un binario di 2); le stazioni hanno `station`.
3. **Una rete sotto il suolo misura la sua profondità da ciò che ha sopra** (`surfaceOn`, `surfaceAt`): la sede di superficie del
   confine dove ce n'è una (una fogna corre a una quota sotto la via che segue, casella per casella), il pavimento di una galleria di un
   tipo a terra, il **letto** di un'acqua (`NetSource.bed`), altrimenti il suolo. Il suo profilo non si avvicina mai a ciò che ha sopra
   più della sua copertura (`cap`); una rete `deep` passa anche sotto le gallerie dello strato `under` (`galleryOn`: la fogna passa
   sopra la metropolitana), lungo il suo confine e, per quanto arriva il quadrato dei suoi nodi, sotto quelle dei confini che la
   incrociano; dove ha le banchine la copertura conta il loro rialzo (`PLATFORM_RISE`). I tipi a terra non leggono mai uno sotto il
   suolo, e quelli `under` mai uno `deep`: nessuno aspetta l'altro. **Niente si scava sotto la terra già vista**: una linea sotto il suolo
   finisce al confine prima. Un tipo sotto il suolo dal **tracciato cercato** (`line`, `wards`) **misura da solo** (`TypeState.alone`):
   dal suolo, dai letti e dai tipi di un distretto (`grid`, un programma: le vie), mai da un tipo dal tracciato cercato come lui (la
   strada maestra, la ferrovia). Chiederlo a ogni confine di ogni tracciato provato faceva tracciare le loro tratte tutt'attorno:
   **783** luoghi di suolo letti invece di 398 per comporre i sedici luoghi attorno a chi arriva in un mondo `moderno`, e 1168 tick
   invece di 236 (il suolo delle reti si legge un luogo ogni due tick, ADR-0396); misurando da solo sono 400 luoghi e 146 tick. Dove
   una sede di superficie scava sopra una galleria (una trincea profonda, lo scavo di un tunnel) **la galleria cede** su quel luogo
   (`placeUnder`): un tratto murato, mai due scavi nella stessa colonna.
4. **Le gallerie di un luogo** (`src/kernel/netunder.ts`, `PlaceUnder`, da `Kernel.underOf` come la sede da `seatOf`): due strati di
   scavi per casella, **sopra** (le fogne, le scale, i passaggi, gli allacci) e **sotto** (i binari e le banchine), ognuno col suo
   pavimento e che cosa è (`UNDER_KINDS`). Il terreno sopra resta e si cammina come prima (appuntato alla quota del rilievo, mai sotto la
   copertura; nessun edificio vi sorge: `LayoutOptions.kept`). Niente sotto il lotto di un blocco (il sottosuolo di un complesso è suo) né
   sotto il vuoto. Due scavi vicini entro un gradino sono una stanza, oltre un muro; un corpo vi sta come in una galleria (`workFloor`
   con `under`, `worksBox`).
5. **La stazione** è la sede di una linea accanto al nodo di una contrada, dove la sezione ha le banchine (un livello sopra i binari).
   La sua **bocca**: una scala dalla strada alla banchina, in due dei quattro luoghi attorno al nodo (una diagonale, dal seme). Le prime
   due caselle sono **pozzi** a cielo aperto (il terreno stesso posato più in basso, sulla fila del marciapiede verso la carreggiata),
   poi scavi sotto il marciapiede, un gradino a casella, fino alla banchina. Dove una fogna corre sopra la linea un **passaggio** la
   unisce alla scala alla sua quota: la scala è anche la sua scala di servizio. Dove due linee si incrociano i binari si incrociano nel
   quadrato del nodo e le banchine stanno nei quattro angoli: lo scambio.
6. **I tombini sono posti** (`spot: 'manhole'` sull'asse chiuso; `sewer.manhole` ogni 9 caselle fra le regole del kernel): sopra una
   galleria dello strato di sopra, al passo della regola sulla coordinata del mondo, sulla fila del luogo che dà il nome al confine,
   mai in un nodo, su un ponte o dove la scala a pioli supererebbe ciò che si arrampica. Si salgono e si scendono come i tombini dei
   complessi (`manholesAround`, «Apri il tombino e scendi»): il coperchio è del terreno, non una cosa.
7. **L'allaccio dei complessi.** In un piano che scava (segno `nets.v` ≥ `UNDER_MARK`, 2) il pezzo di un complesso non viene più dalle
   linee per file e colonne di luoghi (ADR-0316) ma dai suoi confini (`borderPiece`): le cuciture della fogna sui lati accanto a cui
   corre una galleria (`BlockMark.under`, scritto quando il blocco è preso, come `open`), **ognuna alimentata** (`fed` è un dato del
   confine: la linea ha i suoi tombini e le scale delle stazioni, quindi è sempre raggiunta, qualunque cosa sia caricata); niente
   metropolitana (le stazioni sono del mondo). Quando la forma è pronta il kernel posa l'**allaccio** (`laySpurs`, `spurOf`): le
   caselle fra il lotto e la galleria, alla quota del pavimento della cucitura; non si salva (la forma è del seme). Dove la galleria sta
   oltre un gradino dalla cucitura non c'è allaccio, e il kernel lo dice. `knitUnderground` non tocca questi complessi: nessun passante,
   nessuna forma rifatta a mondo acceso.
8. **La soletta sopra la cucitura** (`openRing`, `COMPLEX_VERSION` 18): dove il bordo di un complesso dà su una via l'anello non si
   disegna (ADR-0396), ma sopra una colonna scavata resta il suo voxel più basso: chi cammina il marciapiede sopra la cucitura cammina
   su quella soletta, non cade nella fogna e non trova un muro.
9. **Ai client sottili** le gallerie vanno col luogo (`ChunkView.under`, `UnderView`), lette senza fidarsi (`readUnder`); i pozzi
   delle bocche stanno fra le quote del luogo. **Chi sta sotto il suolo si vede alla sua quota**: di un altro viandante il filo portava
   solo `x` e `y`, e lo specchio lo disegnava in strada sopra la galleria (la prova su due schede lo ha mostrato); ora il server dice
   anche l'altezza dei suoi piedi quando non stanno sul suolo della loro casella (`OtherView.z`, a sedicesimi di casella: in una
   galleria, in una cantina, a un piano, su un impalcato), lo specchio la legge senza fidarsi (`readFeet`, entro `FEET_LIMIT`) e lo
   tiene sul pavimento più vicino; quando il server non la dice più torna sul suolo.
10. **Come si vedono** (`drawUnder` nel terreno del luogo, coi colori del kernel): il camminamento e la cunetta di una fogna, le
    traversine e la rotaia di una galleria, la banchina con la riga gialla verso il binario, le pedate di una scala, le pareti dove la
    casella accanto non ha un pavimento entro un gradino, la volta; il parapetto attorno a un pozzo, l'architrave dove la scala entra
    sotto il marciapiede; il coperchio di un tombino nella strada e i pioli fino al camminamento. Chi sta in uno scavo ha il taglio del
    sotterraneo, che apre lo scavo in cui sta (`boreAt`).
11. **I tipi del seme** (`world.nets`): `neapolis` e lo steampunk hanno le fogne (`under`, `grid`, `sewer`, −7) e la metropolitana o la
    sotterranea (`deep`, `line`, `subway` con `station`, −14) fra i tipi che la Genesi scrive; le premesse ammettono `deep`; la Genesi
    chiede fino a sei tipi (`GENESIS_NETS`) e il Cartografo può dire `offset`. Le quote: −7 è il camminamento delle fogne dei complessi
    del seme (un livello e tre quarti sotto la strada), −14 lascia fra le due volte un livello di terra.

## Conseguenze

- **`KERNEL_VERSION` 0.14.26**: il contratto non cambia. Campi nuovi e facoltativi: `nets.v` 2 nei piani composti da qui in poi,
  `block.under`, il valore `gallery` nei testi delle firme, `ChunkView.under`, `net.offset` nella risposta del Cartografo. Un piano
  col segno 1 è com'era: niente scavato lungo i suoi confini, i suoi complessi col pezzo di ADR-0316.
- **Nessun universo sul disco cambia**: nessuno ha tipi di rete sotto il suolo. Li riceve chi nasce da una Genesi di oggi, o un universo
  di prima con `--rigenera reti` (nei luoghi nuovi: sotto la terra vista non si scava).
- **Regola 10**: una galleria si raggiunge dalle sue bocche e dai suoi tombini, e una stazione dalla sua scala: i test lo percorrono.
- **Misure** (`tests/reti-sottosuolo-mondo.test.ts`, una città di 5 × 5 luoghi nelle colline del seme 42): la linea scavata in **tutti**
  i luoghi che attraversa (lo studio misurava il 3-8 %), ogni casella di bordo che continua nel luogo accanto, due ordini di caricamento
  le stesse gallerie. Su un `neapolis` nuovo dal disco (`lab/scripts/reti-sottosuolo.ts`, 49 luoghi attorno a una città): le fogne
  scavate in 49 luoghi su 49, la metropolitana in 31 su 31, 150 tombini, dieci complessi su dieci con la cucitura accanto a una galleria,
  da un complesso a una banchina a tre luoghi in 80 caselle per sei luoghi.
- **La prova su due schede** ([`lab/banco/sottosuolo-confini/`](../../lab/banco/sottosuolo-confini/README.md)): il master scende dal
  tombino di un complesso, passa l'allaccio, percorre la fogna per tre luoghi e arriva alla banchina; l'ospite scende da un tombino
  della via e lo raggiunge; le due schede hanno gli stessi scavi e ognuno vede l'altro alla sua quota.
- **Non fatto**: il vestito del set dell'universo (gli scavi li disegna il kernel); una linea dal tracciato cercato sotto una trincea
  profonda o un tunnel di superficie (lì la galleria cede: un tratto murato, non un passaggio più in basso); la pendenza «sempre in
  discesa» delle fogne; le
  persone nelle gallerie (la rete di un luogo vede il terreno); i treni (C15-C16) e i nomi delle stazioni; le luci; l'allaccio delle
  cantine delle case; il sottosuolo sotto la terra già vista; le miniere e i dungeon (C14).
