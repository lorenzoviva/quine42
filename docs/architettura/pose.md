# Le pose e i posti

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **Cinque pose, un elenco chiuso** (ADR-0451, T832; nella run 5 chi chiedeva di sedersi in una carrozza finiva in piedi sul tetto, e al volante si stava
  col busto fuori dal tettuccio): `POSTURES` in `src/mj/posture.ts`: in piedi (`stand`), seduto (`sit`), a cavalcioni (`straddle`), alla guida (`drive`),
  sdraiato (`lie`). **Lo scheletro** le fa coi numeri dei voxel, come la presa di ciò che si impugna: `statureOf` legge di una figura l'anca (dove le gambe
  dichiarate, o indovinate dal rig, si attaccano), lo spessore delle gambe, l'altezza, quanto sporge la schiena; `posed`, pura, dice quanto in alto si
  disegna il corpo sopra ciò su cui poggia, il giro di ogni arto attorno alla sua articolazione e, sdraiati, dove stanno i piedi. Seduti le gambe vanno
  avanti e la coscia poggia sul sedile, le braccia sulle cosce; a cavalcioni pendono ai lati, le mani al manubrio; alla guida le mani ai comandi, e senza un
  sedile (il timone di una nave) in piedi; sdraiati si è supini. Chi ha le gambe sotto una veste, o non ne ha, non si piega: si abbassa fino a dove sarebbe
  l'anca. Un **animale** (o ciò che sta su tre gambe o più) si accuccia, le zampe sotto di sé. Un letto più corto del corpo lo prende con le gambe sotto la coperta,
  un poco più piccolo (al meno `BED_SCALE`, tre quarti), affondato nel materasso (`BED_SINK`). Ciò che si indossa e si impugna sta sugli stessi arti: segue.
- **A schermo** (`src/render/posed.ts`): `drawPosture` e `drawStanding` posano le persone, gli animali, gli altri viandanti e il proprio con la stessa
  funzione, passando da una posa all'altra in un terzo di secondo dal punto in cui il corpo era disegnato. La camera segue i piedi. Il corpo inclinato di chi
  dormiva (`root.rotation.z`) non c'è più.
- **I posti di una cosa** (`src/kernel/seats.ts`, funzioni pure su una griglia, in voxel): `seatsOf(griglia, tavolozza, vpt, base, ciò che se ne sa)` dà ogni
  posto con la posa di chi ci sta, dove poggia, quanto in alto, dove guarda (sdraiati: dove vanno i piedi), quanto è lungo il letto.
  - **Con le lettere del modello** (`SEAT_AREAS`; le aree che il kernel legge sono in `MODEL_AREAS`, [Contratto](contratto.md)): `area="seat"` ci si siede,
    `"bed"` ci si sdraia, `"saddle"` a cavalcioni, `"driver"` alla guida. Un modello che ne dice una dice tutti i suoi posti. Le insegnano le sezioni `joiner` e
    `coachbuilder` dello Scultore, per ciò che la forma non dice (un mucchio di sacchi, un masso).
  - **Dalla forma**, per ogni modello di prima: il piano libero più largo (`SEAT_LIMITS`: all'altezza di un sedile o di un materasso, con aria sopra, i buchi
    fra le doghe chiusi), il pavimento più basso davanti, lo schienale dietro; uno ogni 0,65 caselle di una panca, due affiancati in un letto largo 0,9, uno per
    materasso di un letto a castello (al più 24 per cosa). Il cuscino, più chiaro, dice la testa del letto. **Che cosa ci si fa** lo dice il mondo: il campo `seat`
    dei generi di `world.settings` (`sit`, `lie`, prima ciò a cui serve; un genere senza il campo, il tavolo, niente): in un letto ci si sdraia anche se è corto, su un divano o una
    panca solo se è lungo almeno 0,7 caselle, e sulla sponda di un letto ci si siede se non è quella di sopra. Una cosa che nessun genere nomina ha un posto solo se la forma
    non lascia dubbi (schienale, davanti libero, quasi tutta sedile), e un contenitore mai.
  - **Di un veicolo**: le panche sul ponte (`sitting` con `deck`: i piedi sul pavimento del mezzo) e chi lo guida (`controls`): a cassetta di una carrozza, a
    cavalcioni di ciò che in cima è stretto, se no dentro, le spalle al tetto. Dove il ponte tiene un corpo (`deckHolds`) chi guida sta al timone in piedi, se il modello non dice altro. Chi spinge un carretto (il genere `handcart` dei
    [mezzi di terra](veicoli.md#mezzi-di-terra), `pushing`) sta in piedi fra le stanghe che il modello segna con `area="helm"`, alla guida e senza sedile (`seated: false`).
  - I pezzi degli interni (`fitted`) si leggono nei voxel del loro edificio (`pieceGrid`); quelli coi posti a lettere dal loro modello, girato com'è il pezzo (`pieceThere`).
- **Chi sta su un posto** è *portato* dalla cosa (`carrier`, [`portato.md`](portato.md), col segno `seat`): il punto è della cosa, l'altezza è del pavimento
  davanti al posto (`seatFrame`), e `carryTick` lo tiene lì (`keepSeat`) finché la cosa c'è, è dov'era ed è com'era. Il componente `posture` (solo del kernel) dice il
  resto: `{ kind, up, long }`, quanto in alto è ciò su cui poggia. `pos.z` resta quella dei piedi: chi guarda dove uno è non cambia. **Un posto è di uno**: due
  corpi si danno noia se i loro punti (dalla testa ai piedi, dal sedile alle ginocchia) sono a meno di un terzo di casella (`clash`); lo dice chi c'è, non un registro. **Per
  terra** c'è la sola posa, coi piedi dove si è e il giro che ha spazio (`roomToLie`), e finisce quando ci si muove (`downTick`); sul ponte di un mezzo lo tiene il ponte.
- **Dove si arriva** (regola 10; `takeSeat`, `besideSeat`, `atHand`, `walksFrom`): un posto è a 2,2 caselle al più, sullo stesso piano (o il letto di sopra), con la
  vista libera sopra gli schienali; e davanti, accanto o dietro alla cosa c'è un punto dove il corpo sta, da cui la cosa è a portata senza niente in mezzo, e a cui si
  cammina da dove si è: diritti, o girando attorno a ciò che c'è (una ricerca nelle 2,75 caselle attorno, al più `LOOKS_AROUND` al secondo per corpo).
  Una siepe, una finestra, un bancone, una rete si vedono oltre e non si passano. **Alzarsi** (`offSeat`) porta a uno di quei punti, di quelli a cui si sarebbe arrivati da dove si era venuti;
  se no da dove si era venuti; se no al rientro sicuro. Ci si alza sempre.
- **La gente** (`src/kernel/npc/rests.ts`, uno sguardo al secondo): chi dorme sta sul materasso del suo letto (`Places.bedOf`; senza letto per terra), chi
  mangia, legge o chiacchiera si siede su un posto libero a portata (`SEATED`); a casa ci va (`bySeat`: a ognuno il suo, da un tavolo solo, mai quello sotto le
  ginocchia di un altro né quello che nessuno raggiunge, nel punto da cui ci si siede: `standBy`). Chi cambia faccenda si
  alza prima. Un letto a castello è di due, un letto matrimoniale di una coppia. → [`societa.md`](societa.md)
- **Il viandante**: «Siediti» e «Sdraiati» nel menu delle cose che hanno un posto (`restActions`: prima ciò a cui la cosa serve, dopo il «Siediti» del suo modulo dove ne ha uno; il
  perché di no in `POSTURE_SAYS`) e di una casella libera, «Alzati» in cima finché è giù; una direzione premuta lo rialza (`upByKeys`), non chi guida. «Altro…» ha l'effetto `posture` (`KERNEL_EFFECTS`): su una
  cosa senza posti (un masso) ci si siede in cima, a un tavolo su una sedia accanto, su una bestia a cavalcioni, su una persona no. **Un'azione scritta prima delle pose** («Siediti a
  tavola», «Dormi nel letto di sotto») fa sedere o sdraiare prima di farsi: la riconosce la sua prima parola, con quelle che la lingua del mondo ha in `world.society → postures`.
  Il riposo rende energia secondo il seme (`sys.needs`): per terra e su una sedia poca, in un letto di più.
- **Nei mezzi** ([`veicoli.md`](veicoli.md)): dove il ponte tiene un corpo si sta dentro, sul posto più vicino o sul pianale, mai sul tetto; con «Altro…» il tetto lo dà solo `top`, chiesto in chiaro.
  Dove non lo tiene (una moto, un calesse, un'auto) chi sale prende il posto di guida. Chi è già seduto resta seduto quando il mezzo parte; chi rema dalla sua panca ha le mani ai remi.
- **In molti**: `carrier` (con `seat`) e `posture` escono insieme (`postureSeen`, `MOVE_FIELDS`), si leggono senza fidarsi (`sanePosture`, `readCarrierView`); lo specchio
  ricava i posti dalle stesse forme e mostra. Un viandante si siede solo con una sua azione. → [`multigiocatore.md`](multigiocatore.md)
- **Da Lua** (→ [`contratto.md`](contratto.md)): `world.posture(id, posa, { on, seat })` → `true`, o `false` e perché (`POSTURE_REASONS`), al più 16 in un tick per modulo;
  `world.seats(id)`; `ecs.get(id, "posture")` in lettura. Nel seme: `obj.bed`, `sys.needs`. L'effetto `posture` vale anche nel manifest di un'azione.
- **Prove**: `tests/pose.test.ts` (ogni posa, figure con e senza gambe, vestite, con qualcosa in mano), `tests/posti.test.ts` (i posti dei modelli del seme e dei tre mondi di T743, in
  `tests/fixtures/posti/`), `tests/sedersi.test.ts`, `tests/sedersi-molti.test.ts`, `tests/sicurezza/pose.test.ts` (V-081). I banchi: `lab/banco/pose/` (le foto delle pose sui modelli di un universo, la giornata della gente di una copia).
