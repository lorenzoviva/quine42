# ADR-0433 — I tasti, la mira e la linea di vista: `input.pressed`, `input.aim`, `world.los`, `world.cast`, il campo `aim`, `F` senza bersaglio

Data: 2026-12-24 · Stato: accettato · Applica: [ADR-0415](0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md) (K5 primitiva: quattro direzioni sole, il cursore non lasciava il client; K3 budget: la linea in Lua costa sei-quattordici volte tanto), [ADR-0417](0417-il-contratto-vivente.md) (ogni faccia nel registro) · Estende: [ADR-0139](0139-i-pannelli-e-i-tasti-di-ogni-viandante.md) (`keys`, `input.held`), [ADR-0430](0430-i-pannelli-ricchi.md) (gli stessi sei tasti di una griglia) · Tocca: [ADR-0250](0250-la-regola-10-della-rete-e-delle-enclavi.md) (ciò che ferma un corpo ferma anche la vista, con la sua altezza) · Riferimenti: lo studio [`docs/design/confine-kernel-universo.md`](../design/confine-kernel-universo.md) § 5.7 e § 5.11, i dettagli [`docs/architettura/contratto.md`](../architettura/contratto.md#i-tasti-la-mira-e-la-linea-di-vista), la voce V-074 del [registro](../sicurezza/registro.md) (T783)

## Contesto

Sono le primitive `I` e `N` di T183. Lua vedeva quattro direzioni tenute (`input.held`), mai un tasto premuto né `F`; il fucile di T183 sparava nelle quattro
direzioni di `facing`, perché dove sta il cursore non usciva dalla pagina. Il kernel non aveva una linea di vista nemmeno per sé: un modulo la camminava con
`world.free` un quarto di casella alla volta. In molti `F` senza niente davanti non partiva: il client diceva «Non c'è niente davanti a te» da sé.

Scrivendo la prova è venuto fuori che `F` senza bersaglio era rotto anche da soli: il kernel passava `null` a `on_action`, `null` non attraversa la sandbox, e
lo strumento prendeva un guasto (le forbici del seme non hanno mai detto «Tagli l'aria»).

## Decisione

1. **Sei azioni**, un elenco solo (`INPUT_ACTIONS`): le quattro direzioni del mondo, `use` (il tasto **F**) e `alt` (il tasto **B**), quelle che una griglia dava già. `F` resta anche
   ciò che era: chiama `on_action` dello strumento impugnato. `alt` è una lettera e non il tasto Alt o Maiusc: Alt con Spazio (il salto) apre il menu della finestra, cinque
   Maiusc di fila quello dei tasti permanenti, `X` nel mondo posa le rune.

2. **`input.pressed(action, id)`** è vero per **un tick a pressione**, per quanto breve. La tastiera tiene le pressioni da quando gliele si chiede l'ultima volta (`Input.takePresses`), il messaggio
   `keys` le porta (`pressed`), il kernel ne consegna una per azione a tick (`pressTick`): due colpi che la rete porta insieme restano due. Ne aspettano al più 4.

3. **`input.aim(id)`** dà `{x, y, dx, dy}`: il punto sul terreno sotto il cursore e la direzione dal corpo, lunga una casella. Senza cursore, tre caselle dove si guarda. Il client lo
   dice come **vettore dal corpo**, in quarti di casella (`src/kernel/aim.ts`): chi cammina con la mano ferma non dice niente di nuovo, e una bugia non sposta nessuno. Si taglia a 12
   caselle, sul client e sul server.

4. **Il campo `aim` del manifest** dice che un modulo legge la mira. Il client la dice, e il kernel la tiene, **solo** mentre quel modulo è in mano, ha un pannello aperto davanti a quel
   viandante o è il veicolo di cui regge il timone (`Kernel.aiming`); per ogni altro modulo `input.aim` dà la direzione in cui si guarda, da soli come in molti, così ciò che funziona da
   soli funziona anche in molti. Il campo lo scrive **il kernel** quando il codice nomina `input.aim` (`readsAim`): l'Ingegnere non ha un campo in più da ricordare; a mano si
   scrive dove legge la mira un modulo diverso da quello impugnato.

5. **La cadenza**: al più dieci volte al secondo e solo se cambia, e una volta in più con una pressione: il colpo va dove si punta in quel momento. Il server ne sente il doppio, poi lascia
   cadere la mira e mai i tasti (`LIMITS.aimRate`).

6. **`world.los`** e **`world.cast`** sono una linea sola (`src/kernel/sight.ts`, puro), all'altezza degli occhi (0,6 caselle sui piedi), dal terreno di un capo a quello dell'altro. La fermano un terreno
   solido (due caselle di altezza: da più in su si vede oltre), un dislivello, la soletta e i pilastri di un'opera, la terra sotto il suolo fuori da una galleria, e i **voxel** di ciò che è
   solido: si vede da una finestra, sopra una cassa, da una porta aperta. Acqua, lava e vuoto si vedono oltre. Ciò che sta esattamente a un capo non nasconde sé stesso.
   `cast` dice dove si ferma (`x`, `y`, `z`, `d`) e contro che cosa (`hit`, `id`); con `tag` si ferma anche al primo che lo ha, solido o no.

7. **I tetti**: una linea è lunga al più 32 caselle, e quelle di un modulo ne attraversano al più 1 024 a tick; oltre non si vede niente e il modulo ha il guasto `module:<id>:sight`.

8. **`F` senza bersaglio arriva al server**: `action` con `strumento` può non avere una cosa; il server chiama l'`on_action` di ciò che il viandante ha in mano, con ciò che trova davanti lui, o `nil`.

9. **Il banco dei casi** ha due passi nuovi, `press` (`use` o `alt`, per quanto) e `aim` (un punto dal viandante): una meccanica che spara si può mostrare.

## Conseguenze

- **Versione**: `Z` (0.14.51). Quattro funzioni, un campo del manifest, sei tetti, due azioni; il messaggio `keys` cresce e l'`entity` di `action` è facoltativa (client e server sono della
  stessa build). Per un universo di prima non cambia niente, e gli strumenti usati nel vuoto smettono di guastarsi.
- **Il costo** (`lab/scripts/linea-di-vista.ts`, 24/12/2026): una linea di 4-24 caselle 15-25 µs nel kernel, 33-50 da Lua, 45-70 con un `tag`; la stessa camminata con `world.free` 200-680 µs. La
  mira non costa niente se nessuno la legge.
- **L'Ingegnere** riceve circa 680 token in più, nella parte che la cache serve.
- **Il fucile di T183** mira dove si punta, anche con `F`, e chiede una linea a tick invece di dieci caselle.
- **Sicurezza**: V-074, chiusa.
- **Che cosa resta**: nessun modulo del seme spara ancora (le provano `tests/contratto/prova.mira`, il fucile di T183 e il banco `lab/banco/mira/`); un recinto è una casella solida come un muro, e ferma
  la linea; la linea non conosce i viandanti (un modulo li ha da `world.wanderers()`); col dito si mira dove si è toccato l'ultima volta, per due secondi e mezzo, poi dove si guarda.

## Alternative scartate

- **La mira come punto del mondo**: cambierebbe a ogni passo con la mano ferma, e direbbe al server un posto da controllare.
- **Mandarla sempre**: dieci messaggi al secondo a viandante per niente, e il cursore di ognuno sul server.
- **Un campo `aim` nelle risposte dell'Ingegnere**, come `events`: il kernel lo sa dal codice, e chi lo dimenticasse avrebbe un fucile che spara dove si guarda.
- **Il clic sinistro come `use`**: nel mondo non fa niente e sarebbe comodo, ma nello studio e al tocco è già un'altra cosa; si può aggiungere quando un gioco lo chiede.
- **`cast` sempre orizzontale**: su un pendio finirebbe contro la salita dopo due caselle.
- **Contare le chiamate e non le caselle**: un proiettile che chiede un terzo di casella pagherebbe quanto una guardia che guarda per trenta.
