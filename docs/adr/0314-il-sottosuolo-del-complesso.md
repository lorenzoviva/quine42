# ADR-0314 — Il sottosuolo del complesso nel gioco: la massa del sottosuolo come programma, i giunti, la terra per colonna, il tombino

- **Stato**: accettato
- **Data**: 2026-11-30
- **Task**: T612 (U2 della catena dello studio [`docs/design/sottosuolo-a-blocchi.md`](../design/sottosuolo-a-blocchi.md), § 7; D1-D6 di T598
  chiuse dall'autore tutte **A**, D3 con la scala a pioli di T610)
- **Estende**: ADR-0306 (il set del sottosuolo), ADR-0297 (il complesso), ADR-0305 (la scala a pioli), ADR-0091 (le cantine dei modelli)

## Contesto

T611 ha messo nel kernel il set del sottosuolo (`under` accanto a `bricks`, le lettere `UNDER_ROLES`, il collaudo dei tasselli) ma il
complesso non lo tesseva: la massa del sottosuolo era il piano in TypeScript del laboratorio di T598 (`lab/strutture-modulari/sottosuolo/`),
i giunti col complesso e la prova sui voxel uniti erano del laboratorio, la forma stava sul suolo. L'autore ha chiesto (D5 A) che la massa del
sottosuolo sia un programma MarkovJunior del modulo come quella di sopra, e (D2) ogni blocco autosufficiente come primo passo; (D3) il tombino
si sale per una scala a pioli, senza mezzo, e si apre con un'azione. ADR-0305 lasciava a T612 l'arrampicata sui piani di una forma.

## Decisione

1. **Il programma del sottosuolo di una massa** (`massings[].under`, un percorso `massings/<nome>.xml` del modulo, mai quello della massa, mai su
   una stazione del vuoto; il validatore vuole accanto il set del sottosuolo). Gira sulla griglia che il kernel prepara (`preparedUnder`, in
   `src/kernel/complexunder.ts`): X × Y vani del complesso e tre strati, z 0 il −2 (la metropolitana), z 1 il −1 (subito sotto la strada), z 2
   la **proiezione** del complesso (`UNDER_INPUT`: il vicolo, le strade, gli altri vani aperti, con o senza bocca possibile; gli edifici; il
   pianerottolo e le rampe dei nuclei del pian terreno con un piano sopra); sul −1 i **candidati delle fogne** sotto le strade e le cuciture al
   mezzo dei lati dove arriva una strada (su un lotto senza strade il vicolo del primo lato), e il **colore di ogni edificio** (mai uno uguale a
   un vicino: sei bastano, il più piccolo per ultimo), così una cantina cresce sotto il suo edificio soltanto. La terra è la cella vuota della
   griglia, il primo valore del programma. Il seme (`tools/bricks/undermassing.ts`, `under-block` e `under-lot` di `bricks.neapolis`): prima le
   bocche, per tutte le reti (la scala di servizio sul vicolo accanto a una cucitura, poi la stazione con la banchina e la scala fino a due
   bocche, una sola volta ciascuna), poi le reti cresciute dalle loro scale (la linea lungo la sua fila; le fogne dai candidati che la scala
   raggiunge, il resto torna terra), i tombini sui tratti dritti sotto la strada, le cantine per ultime (sotto tre nuclei su quattro, dalla porta
   del piede sotto lo stesso edificio, al più due vani più in là). **Ciò che nessuna scala raggiunge non si scava**: ogni blocco basta a sé
   (D2 B); le cuciture restano aperte sulla terra del luogo per le reti fra blocchi (U3).
2. **La lettura** (`readUnder`): le lettere dei due strati devono essere del sottosuolo; ogni pianerottolo ha le sue rampe accanto, il segmento
   della metropolitana sta sopra il suo piede, il piede della cantina sotto un nucleo e girato come lui; le uscite verso le cuciture. Poi le
   **maschere** (`underMasks`, come `cellMasks`: aperto, chiuso, la porta del piede, i due vani di una scala dentro la griglia), l'**onda** del
   set del sottosuolo (`weave`, il seme e due suoi) e il **grafo** dalle cime delle scale, che deve arrivare in ogni vano dove un corpo sta
   (`underCut`, `weaveUnderground`). Ciò che non regge lascia il complesso sul suolo e lo dice (`ComplexInfo.underProblem`): la regola 7.
3. **I giunti come passo del kernel** (`joinUnder`, sui voxel del complesso prima dello stiramento), gli unici voxel del complesso che
   cambiano: il nucleo che scende (sui suoi due vani dove il segmento del pian terreno differisce da quello sopra, quello sopra nei colori del
   suo edificio: le rampe continuano sotto il pian terreno, mai sui muri esterni); la **bocca** sopra le rampe di una scala che sale (la lastra
   aperta, ciò che stava sulla lastra dei due vani via con lei, mai mezzo albero, la ringhiera; i vani di una bocca non vestono varianti, la
   distinta perde i loro props); il coperchio di ferro del **tombino**. Ciò che cambiano si tiene, per rimetterlo (`undoJoints`).
4. **La terra per colonna** (`stackUnder`): sotto il complesso stirato i due strati, scritti **solo nelle colonne di vani dove qualcosa è
   scavato** (la loro terra con loro: sotto una cantina, sopra la metropolitana); dove niente è scavato la terra è quella del luogo, coi suoi
   strati, come la disegna il terreno. La forma ha la sua `base` (`UNDER_BASE`, 64 voxel: i due strati al piano dei tasselli, mai stirati),
   più in basso di tanto (`Form.base` da `ComplexInfo.under.base`; la scatola della voce resta quella di sopra, `complexBox`, come la voce di
   un modello con la cantina: la griglia della forma scende di `base`), e il **buco** sulle sole colonne scavate (`groundOfForm`, `holesOf`): il
   terreno si apre lì e solo lì, e il resto delle cantine dei modelli vale com'è (il taglio per chi sta sotto, il sole attenuato, `floorAt`).
   Una griglia unita oltre la forma più grande del mondo (`FORM_PIECES`, 64 milioni di celle) non ha il sottosuolo: un blocco ne ha 52.
   Le colonne scavate sono anche sul vicolo e al bordo del blocco, dove si cammina: `floorAt` su una colonna della cantina senza un pavimento
   sotto i piedi (i piedi nella lastra, venendo da un terreno più basso del bordo) dà il pavimento più vicino sopra di essi, come il terreno
   altrove, e mai nessun pavimento (prima −∞: un corpo che cade nel nulla, contro la regola 7).
5. **Il collaudo del seme sui voxel uniti** (`proveComplex` col sottosuolo): un cammino solo, dalla strada, con la regola delle cantine del
   mondo (il terreno di `groundOfForm` con la base, passato a `walkIn`) e ogni vano del sottosuolo dove un corpo sta raggiunto dal corpo. Un
   sottosuolo che non regge **si toglie** (i giunti rimessi, la forma sul suolo come prima, il motivo detto): non fa mai cercare un altro seme
   e un complesso non è mai peggiore senza di lui; la superficie misurata col sottosuolo regge senza, perché i giunti aprono soltanto.
6. **Il tombino per la sua scala**: la scala a pioli di T610 portata sui voxel di una forma. La forma dice per ogni tombino la faccia dei pioli,
   il camminamento ai piedi, la strada in cima e dove si scende (`ManholeClimb`); il kernel la porta nello spazio del tappeto
   (`manholesAround`) e `climbOffer` la offre per prima, come mezzo del luogo: dal camminamento ai piedi «Sali la scala e apri il tombino», dalla
   strada sopra il coperchio «Apri il tombino e scendi» (`MANHOLE_WORDS`, `manholeWay`), con la portata di una scala, metà della fatica, i rifiuti
   dell'arrampicata (le mani impegnate, la stanchezza, nessun posto dove finisce). L'azione è l'arrampicata stessa, che apre il coperchio e lo
   richiude: nessun voxel cambia. In molti il server la rifà sul suo mondo (`_climb`, V-047), che tesse lo stesso complesso; lo specchio legge i tombini della sua forma
   come il server, anche per una forma col giro 0 (il server non manda un `yaw` nullo: le forme solide prendono 0 dove manca, prima NaN in
   ogni pavimento, muro e buco di quella forma nello specchio).
7. **Ai client** (regola 8f, `src/session/files.ts`): `under` del manifest e i programmi in `under/` (i programmi del sottosuolo delle masse
   stanno in `massings/`, che già arrivava): il client tesse il sottosuolo del complesso che disegna e lo cammina.
8. Il costruttore sale a `COMPLEX_VERSION` 4: le forme dei complessi tenute si rifanno. Le funzioni delle stanze contano i piani dal suolo
   (`roomUseAt` con la base); l'arredo di un complesso cammina dalla base e non arreda le cantine (chi abita sotto viene dopo). Kernel
   **0.12.21** nel suo ramo, **0.13.2** quando entra dopo l'ambientazione (ADR-0310) e il lotto come quartiere (ADR-0313): un campo
   facoltativo nuovo che arriva dal seme coi moduli `bricks.*`, nessun passo di migrazione; gli universi del contratto 0.13 restano buoni.
   `COMPLEX_VERSION` 4 rifà anche le forme tessute prima del `cellMasks` di ADR-0313.

## Conseguenze

- `neapolis` ha il sottosuolo nei suoi complessi: sui sei semi del blocco le fogne con la scala di servizio e quattro tombini in sei, la
  metropolitana con la stazione in cinque, tre-cinque cantine; i lotti la fogna sotto il vicolo e le cantine dove capita. Ogni vano sotto terra
  è raggiunto a piedi dalla strada e regge la regola delle cantine. Il sottosuolo costa 0,3-0,4 s di massa e onda, il collaudo sui voxel
  uniti un paio di secondi più di quello del complesso da solo: un blocco 14-16 s, un lotto 3-4 s; la griglia del blocco 49 MB (+14).
- `aurora` e lo steampunk non hanno il programma (U4); le reti fra blocchi (U3) cuciranno le cuciture; le persone non scendono (la rete dei
  gradini non conta le scale né il sottosuolo); lo Scenografo non arreda ancora le cantine; il colore della terra scritta nelle colonne
  scavate è quello del set, non degli strati del luogo.
- Sicurezza: nessuna superficie nuova (un campo di manifest con la forma controllata, un programma MarkovJunior nei tetti del motore, niente a
  Lua; ai client vanno il set e i programmi del sottosuolo, che sono aspetto come i modelli).
- I test: `tests/sottosuolo-complesso.test.ts`.
