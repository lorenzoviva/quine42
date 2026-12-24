# ADR-0421 — Gli eventi in ascolto da Lua e la tabella piana: `events`, `on_event`, la consegna al tick dopo, i tetti in una tabella sola

Data: 2026-12-24 · Stato: accettato · Applica: [ADR-0415](0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md) (una primitiva generale, K5), [ADR-0417](0417-il-contratto-vivente.md) (ogni faccia nel registro) · Tocca: [ADR-0101](0101-il-confine-tra-js-e-lua.md) (il confine: una copia accanto alla vista), [ADR-0105](0105-i-limiti-dentro-la-sandbox.md) (il budget del tick), [ADR-0055](0055-semi-condivisi.md) (il seme di una chiamata), [ADR-0107](0107-limiti-ai-messaggi.md) (regola 8e) · Riferimenti: lo studio [`docs/design/confine-kernel-universo.md`](../design/confine-kernel-universo.md) § 1.5, § 4 e § 5.1, i dettagli [`docs/architettura/contratto.md`](../architettura/contratto.md) e [`docs/architettura/lua-sandbox.md`](../architettura/lua-sandbox.md), la voce V-065 del [registro](../sicurezza/registro.md) (T773)

## Contesto

`bus.emit` esisteva dal primo contratto e non arrivava a nessun modulo: l'unico che ascoltava era il kernel, per `lua:death`. Un modulo che
doveva reagire a qualcosa lo cercava a ogni tick: la legge di T183 contava le cose protette a ogni giro e dava il reato a chi stava più
vicino, perché nessuno le diceva che cosa era stato rotto né da chi. Lo studio (T768) ha misurato che il costo di Lua è l'attraversamento,
non il linguaggio (4-14 µs a chiamata dell'Host, mille volte TypeScript), e ne ha tratto tre principi: una chiamata fa molto lavoro, un
modulo è chiamato quando succede qualcosa, e ciò che Lua legge più volte arriva come **copia** e non come vista. La copia però non era
misurata, e da lei dipendevano i costi stimati di tutte le primitive della catena.

## Decisione

1. **La tabella piana** (`flat`, `src/kernel/sandbox.ts`). Un oggetto del kernel attraversa come vista (una userdata i cui campi
   riattraversano a ogni lettura); avvolto in `flat(valore)` diventa una tabella Lua vera, con tabelle dentro, fatta una volta sola
   nell'attraversamento: Lua la legge, la scorre con `pairs`, la tiene e ci scrive senza toccare il kernel. Vale per gli argomenti di
   `Sandbox.run` e per ciò che una funzione dell'`Host` restituisce. Passano solo dati; un ciclo non si segue, oltre 16 livelli e 65 536
   valori non c'è niente. La copia si fa chiamando le funzioni C della VM dalle esportazioni del modulo wasm e non per nome come fa wasmoon
   (`ccall`), che costa sette volte tanto. **Misurato** (stessa macchina dello studio, le sue due misure di riferimento rifatte nella stessa
   corsa: 3,7 e 14,3 µs): una funzione dell'`Host` che torna sette campi costa 9,7 µs come vista e 11,5 come copia, ma coi sette campi
   letti una volta 116 contro 13 (9×); una via di 16 punti letta tutta 806 contro 38 (21×); 1,2 KB su quattro livelli 2 794 contro 111
   (25×). La copia conviene dal primo campo letto. Le viste restano dove Lua deve **scrivere** nello stato (`ecs.get`).

2. **L'iscrizione sta nel manifest.** Un modulo nomina in `events` (al più 24) ciò che ascolta e ha `M.on_event(name, data)`. Non c'è una
   `bus.on`: la logica resta senza stato, il kernel sa chi chiamare senza eseguire niente, il validatore controlla i nomi (`eventErrors`)
   e la Fucina tiene il manifest al codice (un `on_event` senza `events`, o il contrario, torna all'Ingegnere col motivo). L'Ingegnere
   dice gli eventi accanto al codice (`forge.code`, `mechanic.design`), il kernel assembla il manifest.

3. **Gli eventi del kernel sono un elenco chiuso** nel registro del Contratto (`LUA_EVENTS`, `from: 'kernel'`): `death`, `entity:broken`,
   `item:taken`, `item:dropped`, `item:used`, `item:given`, `container:opened`, `action:done`, `spell:cast`, `place:loaded`, `place:left`,
   `day:phase`, `wanderer:joined`, `wanderer:left`, `vehicle:boarded`, `vehicle:left`, `net:arrived`, `net:left`. Il kernel li dice con
   `happened(nome, dati, chi)` dove la cosa succede; il tipo `KernelEvent` non lascia dire un nome che il registro non ha, e il test del
   Contratto legge dal codice che ogni riga sia detta. In `data`: `who` il corpo che ha agito, `chi` il viandante, `target` ciò su cui, `x`
   e `y`, `place`, `time`. Il bus interno del kernel (`EventBus`: l'interfaccia, il Concilio, i crediti) **non** si ascolta da Lua.
   `council:answer` nasce con `R`.

4. **Gli eventi dei moduli**: `bus.emit("alarm", dati)` arriva a chi ascolta `lua:alarm`. Il kernel continua a sentire subito, sul suo
   bus, quelli che conosce. Un modulo non può dire un evento del kernel al posto suo: `bus.emit("item:taken")` si sente come
   `lua:item:taken`. `bus.emit` ora risponde `true` o `false`.

5. **Al tick dopo, in ordine, mai nella stessa chiamata.** Ciò che è detto durante un tick (o fra due tick, da un'azione) si sente nel
   tick successivo, dopo le righe del tappeto e prima dei sistemi, nell'ordine in cui è stato detto; chi ascolta lo stesso evento lo sente
   nell'ordine dei sistemi. Niente rientro, e `MAX_NESTING` non c'entra: un ciclo A → B → A è tanti eventi a tick quanti la quota, non un
   blocco. `day:phase` va a un modulo a tick (`spread`), perché la sera del mondo non sia uno scatto.

6. **Come il viandante che l'ha causato.** Il kernel tiene chi è la causa del Lua che gira (`causing`): il `user` di un hook quando è il
   corpo di un viandante, il viandante per cui gira un sistema di ognuno, chi ha causato l'evento che si sta sentendo. Un evento nato lì
   si consegna `as` lui: `world.player()` è il suo corpo, e `world.say` dentro `on_event` gli arriva come avviso (`tell`,
   `wanderer:told`) anche fuori da un'azione: in molti, sul suo client e su nessun altro. Ciò che fa il codice del mondo (un sistema di
   tutti, un luogo che si carica) non è di nessuno. Un modulo non può far girare un hook col corpo di un altro viandante (`actAs` lo
   rifiuta), quindi non può parlare né agire «come» lui.

7. **I tetti in una tabella sola** (`LUA_LIMITS` nel registro; regola 8e): 24 eventi ascoltati per modulo; 32 eventi detti **o causati**
   da un modulo in un tick (anche quelli che dice il kernel mentre il modulo gira: cento cose rotte sono trentadue eventi, e le cose sono
   rotte tutte); 256 in attesa in tutto l'universo, di cui al più 192 dei moduli (il resto è di ciò che dice il kernel); 64 consegne a
   tick; `data` entro 2 048 caratteri di JSON e 4 livelli, coi numeri finiti. Oltre, l'evento cade: i dati non validi e la quota superata
   sono un guasto del modulo che parla (`module:<id>:emit`, che l'Ingegnere ripara nei moduli generati come ogni altro guasto), la fila
   piena è `events:flood`. Un guasto solo, non uno a tick: passa dopo un secondo quieto.

8. **Dentro il budget del tick, senza perdere niente.** Le consegne stanno nel budget di istruzioni del tick (ADR-0105). Una consegna
   parte solo se nel tick resta il budget di una chiamata intera: altrimenti l'evento aspetta il tick dopo, in ordine. Così un ascoltatore
   non è mai troncato a metà da ciò che hanno speso gli altri (perderebbe l'evento senza colpa); chi non finisce nel budget della sua
   chiamata ha il suo guasto, e gli altri sentono lo stesso.

9. **Niente si salva, niente esce.** Gli eventi in attesa non sopravvivono a una chiusura né a un rollback (`applyFiles` con `reset` svuota
   la fila): chi deve ricordare usa il magazzino. Sono del server: uno specchio non ne dice e non ne sente. Nessun campo nuovo arriva a un
   client (regola 8f): l'unica cosa che esce sono le parole di `world.say`, per la strada degli avvisi che c'era.

10. **Il seme della chiamata viaggia con la chiamata.** La misura ha mostrato che una chiamata dal kernel a Lua costa circa 30 µs qualunque
    cosa faccia, e che `runModule` ne faceva due: una per seminare `math.random` (ADR-0055) e una per l'hook. Ora il seme entra nello
    stesso attraversamento (`K.run_seeded`, e il quarto argomento di `K.hear`): le estrazioni sono le stesse, ogni hook costa la metà del
    suo costo fisso.

## Conseguenze

- **Versione**: `Z` (0.14.37). Un campo nuovo del manifest, un hook, diciotto righe di eventi, una tabella di tetti; nessun formato su
  disco cambia e nessuna primitiva cambia senso. `bus.emit` restituiva niente e ora un booleano.
- **Costo**: finché nessuno ascolta, dire un evento costa 0,1 µs; con un ascoltatore 6,6 µs dirlo e **52 µs consegnarlo** (lo studio
  stimava 20-40: 30 sono il costo fisso della chiamata). Le 64 consegne di un tick al tetto sono 3,4 ms, il 20 % di un tick: è il caso
  dell'inondazione, non quello normale. `bus.emit` con una tabella di sette campi costa 81 µs: il ritorno (una tabella di Lua letta dal
  kernel) è rimasto com'era, 11 µs a campo, e non è di questa decisione.
- **Che cosa cambia per chi scrive moduli**: «leggi e fazioni» di T183 non conta più a ogni tick, e una statua che crolla da sé non è più
  un reato di chi le stava accanto. Il riferimento dell'Ingegnere insegna gli eventi coi loro dati e i tetti; `engineer.md` dice quando
  preferirli a `update`.
- **Sicurezza**: una superficie nuova, chiusa alla nascita (V-065): l'inondazione, il ciclo, i dati che attraversano, l'evento del kernel
  detto da un modulo, l'ascolto del bus interno. Ciò che il kernel lascia fare «a chi agisce» (essere portato, V-052) vale anche dentro un
  evento che quel viandante ha causato, un tick dopo: resta per fatto suo, e chi è portato scende sempre.
- **Che cosa resta**: il seme non usa ancora `on_event` (il primo sarà il pilota degli impianti, che aspetta anche il giorno e le cose
  posate); gli eventi sono provati dai moduli di `tests/eventi.ts` e dallo scenario di T183. `world.open` dentro un evento, in molti, non
  arriva al client (solo le parole). Le funzioni dell'`Host` che già restituiscono copie (`world.wanderers`, `world.net_route`,
  `world.islands`) le danno ancora come viste: portarle alla tabella piana cambia `type()` da `userdata` a `table`, ed è di chi le tocca.
  Il ritorno da Lua al kernel (`Crossing.readTable`) passa ancora per `ccall`.
