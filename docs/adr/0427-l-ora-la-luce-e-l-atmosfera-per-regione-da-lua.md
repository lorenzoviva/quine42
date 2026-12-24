# ADR-0427 — L'ora, la luce e l'atmosfera per regione da Lua: `world.day`, `world.daylight`, `world.ambient_set`

Data: 2026-12-24 · Stato: accettato · Applica: [ADR-0415](0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md) (K5 primitiva), [ADR-0417](0417-il-contratto-vivente.md) (ogni faccia nel registro), [ADR-0009](0009-corona-nascosta.md) e [ADR-0124](0124-la-corona-si-disegna-solo-fuori-dal-cerchio.md) (la regola 8), [ADR-0109](0109-cio-che-esce-e-cio-che-il-concilio-scrive.md) (ciò che esce è un elenco) · Tocca: [ADR-0421](0421-gli-eventi-in-ascolto-e-la-tabella-piana.md) (`day:phase`, la tabella piana, i tetti in `LUA_LIMITS`), [ADR-0093](0093-la-grafica-a-cartone.md) (la luce), [ADR-0294](0294-cio-che-il-vento-porta.md) (le particelle), [ADR-0267](0267-la-grana-del-suolo.md) (il materiale del suolo) · Riferimenti: lo studio [`docs/design/confine-kernel-universo.md`](../design/confine-kernel-universo.md) § 5.8, i dettagli [`docs/architettura/contratto.md`](../architettura/contratto.md#latmosfera-chiesta-da-un-modulo), la voce V-069 del [registro](../sicurezza/registro.md) (T774)

## Contesto

È la primitiva `A` di T183. Due cose mancavano a chi scrive un modulo:

- **sapere che ora è**: il codice del Concilio ricostruiva il giorno a mano da `time` e da `world.nature().day` in 34 moduli su 148, ognuno col
  suo sfasamento, e la luce non la poteva leggere nessuno;
- **cambiare come appare una regione**: l'inverno di `mech.stagioni` metteva la neve casella per casella con `world.set_tile`, e ogni casella
  toccata restava per sempre in `plan.edits`. Una tempesta, una nebbia, un cielo rosso non si potevano proprio dire.

## Decisione

1. **L'ora si legge.** `world.day()` → `{ day, phase, seconds, length }`, una copia: il giorno che il kernel conta (`Kernel.day`), la fase su cui
   vive la gente (`dayPhase`, quella di `day:phase`), i secondi dall'alba, quanto dura. `world.daylight(x, y)` → 0-1, la luce dell'ora in un punto
   (un pianeta ha la sua), quella del mondo senza punto. Un tetto o una nuvola non la cambiano: è il sole, non ciò che si vede.

2. **L'atmosfera si chiede, non si scrive.** `world.ambient_set(key, value, { x, y, seconds, amount, tiles })`, con le chiavi in un elenco chiuso
   (`LUA_AMBIENT`): `tint` (un colore sulla luce, sul cielo e sull'aria, al più 0,5), `fog` (0-1), `sky` (`clear`, `overcast`, `storm`, `dusk`), `precip`
   (`none`, `rain`, `snow`, `ash`, `dust`, quanta), `ground` (un colore che si posa sul suolo di certi terreni, o di tutta la terra). Risponde
   `true`, o `false` e il perché. `nil` al posto del valore toglie ciò che lo stesso modulo aveva chiesto lì. **È solo aspetto**: nessuna casella
   cambia e nessuno rallenta, che è la fisica del terreno.

3. **Dove vale**: tutta la **regione dell'atlante** sotto il punto. Dove l'atlante non ne ha una, **tutta la terra fra le regioni** (della stessa
   fascia di pianeti), che si tratta come una regione sola: lo studio non lo diceva, e nel seme è il caso più comune, a cominciare dal primo
   luogo. Una regione che il master trattiene per il mondo non c'è ancora, quindi è terra come quella attorno. Senza punto vale per **tutto il
   mondo**, e lo chiede solo un modulo di sistema.

4. **Chi vince**: la regione sul mondo, l'ultimo chiesto su quello di prima, mai una somma. `clear` e `none` servono a questo: un'oasi asciutta
   sotto la pioggia del mondo.

5. **Dura, e finisce da sé.** Ogni voce sta in `world/state.json → ambient` con la sua fine in secondi del mondo e il modulo che l'ha chiesta:
   un giorno del mondo se non lo dice, al più sette. Chi la vuole ancora la chiede ancora. Un modulo tolto smette di pesare subito; uno che c'è e
   non si carica tace finché non è riparato. Una Genesi le toglie tutte.

6. **Mai nella corona né nello studio** (regola 8), e lo dice il kernel: `Kernel.ambientSeen()`, l'unica cosa che il renderer legge, non dà niente
   appena la corona si mostra, da soli e in uno specchio; il renderer allora non ne tiene niente, nemmeno le gocce in aria.

7. **In molti**: il campo nominato `ambient` di `welcome` e di `update`, al passo del vento (al più due volte al secondo del mondo, solo quando
   cambia): come appaiono i luoghi attorno (`{ looks, at }`, ogni aspetto una volta e quale ha ogni luogo). Mai chi l'ha chiesto, fino a quando, né
   il nome o il bordo di una regione trattenuta. Un client lo legge senza fidarsi, con gli stessi controlli di ciò che chiede un modulo.

8. **Il disegno** (`src/render/ambience.ts`):
   - la luce e l'aria sono del luogo in cui si è, e **ogni cambio dura almeno due secondi** (`Fade`, anche se un modulo chiede un colore diverso a
     ogni tick): uno schermo che lampeggia fa male a qualcuno;
   - il colore del suolo è una trama di un texel a casella che il materiale del suolo legge (`U.tintTex`), a granelli di un voxel che si infittiscono: la
     mesh di un luogo non si rifà quando arriva la neve, e il bordo della regione si vede da fuori;
   - ciò che cade sono le particelle di ciò che il vento porta, con un tetto loro (1 400) e nate solo sui luoghi che le hanno; cadono anche in un
     mondo senza vento, mai sui pavimenti dell'edificio in cui si è né sotto terra.

9. **I tetti** in `LUA_LIMITS.ambient`: 8 richieste a tick per modulo (oltre, il guasto `module:<id>:ambient`, uno, che passa dopo un secondo quieto),
   24 in piedi per modulo, 64 nel mondo, 7 giorni, 16 terreni. Una richiesta piena torna `false` col perché e finisce fra le mancanze di primitive.

10. **Solo un modulo**, mai una riga del tappeto: in molti sarebbe il tempo di un viandante sopra tutti gli altri (come la cronaca, ADR-0422).

**Il nome.** Nel codice e nella primitiva è `ambient`; in italiano è **atmosfera**, perché «ambiente» è già il programma che dà forma a un luogo.

## Conseguenze

- **Versione**: `Z` (0.14.45). Tre funzioni, sette tetti, un campo nuovo e facoltativo nello stato e nel protocollo; nessun senso cambiato.
- **Costo, misurato**: `world.day` 6 µs coi due campi letti, `world.daylight` 7, `world.ambient_set` 16 (`world.nature`, una vista, 23). Nel tick niente; la
  vista dei luoghi attorno 25 µs con 34 richieste in piedi e 16 luoghi, al più due volte al secondo, e niente finché nessuno chiede. A schermo il passo di
  1 000 gocce 1,1-1,5 ms, a 60 fotogrammi al secondo.
- **Il suolo ha un materiale suo** anche senza grana (`MAT.land`, prima era quello del mondo): un programma GPU in più, gli stessi triangoli.
- **Le stagioni non gonfiano più i luoghi**: `mech.inverno` (`tests/espressivita/moduli/`) fa ciò che faceva `mech.stagioni` con zero caselle in
  `plan.edits`, e in primavera non resta niente da disfare.
- **Sicurezza**: V-069, chiusa alla nascita.
- **Che cosa resta**: nessun modulo del seme chiede ancora un tempo (la provano `tests/contratto/prova.ambiente` e i test); nessun suono della pioggia
  (`X`, § 5.5); ciuffi, alberi e tetti non si imbiancano, solo il suolo; la neve non rallenta e la siccità non secca, che sono del modulo o del Fisico; il
  Concilio e la gente non sanno che tempo fa. Se l'Ingegnere la usi bene coi modelli veri non è provato.
