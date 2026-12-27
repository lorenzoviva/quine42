# Lua: confine e limiti

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **Lua 5.4 via wasmoon** (WebAssembly), sandbox gestita dal kernel. Il confine (ADR-0101, T122): il proxy di wasmoon è spento e tutto passa da `Crossing` (`sandbox.ts`): a Lua arriva una vista dei soli campi di dati propri di un oggetto (niente prototipi, metodi, chiamate), a JS solo dati (niente funzioni Lua, cicli, nomi di `Object.prototype`; al più 64 livelli). La prova di caricamento (`Sandbox.probe`) gira in una VM a parte con un `Host` vuoto. I limiti (ADR-0105, T126): 2 milioni di istruzioni per chiamata e 12 per tick (`tickBegin`, `tickEnd`: chi viene dopo salta il tick, il guasto è `tick:budget`, `core.*` gira comunque), il lavoro delle funzioni C addebitato, i pattern costosi nel matcher scritto in Lua del prelude, memoria (64 MB), stringhe (1 MiB) e byte allocati nell'allocatore (`Meter`), 2 s di rete per chiamata; i modelli del gioco con `FORM_LIMITS`, `MAX_FORM_TIME`, `MAX_FORM_XML` (`src/mj/run.ts`).
- **Ciò che Lua vede è il registro del Contratto** (T771, ADR-0417; → [`contratto.md`](contratto.md)): le funzioni delle tabelle, ciò che sta accanto (`log`, `hash`, `time`…), gli hook e i componenti che `ecs.set` non sostituisce sono righe di `src/kernel/contract.ts`; `LUA_API` del validatore ne è generato, e `tests/contratto.test.ts` chiede a una VM vera che la sandbox dia quelle funzioni e nessun'altra. Un hook riceve al più cinque argomenti (`HOOK_ARGS`): prima erano quattro, e la `y` di `core.effects.apply(target, user, effect, x, y)` si perdeva.
- **Ciò che il kernel dà è una tabella** (T804, [ADR-0435](../adr/0435-cio-che-il-kernel-da-a-lua-e-una-tabella.md), kernel 0.14.54), in due forme che per un modulo sono una cosa sola:
  - **la copia**, la tabella piana di T773 ([ADR-0421](../adr/0421-gli-eventi-in-ascolto-e-la-tabella-piana.md)): una tabella Lua vera con tabelle dentro, fatta una volta nell'attraversamento; Lua la legge, la
    scorre, la tiene e ci scrive senza altri attraversamenti, e ciò che ci scrive è suo. **Tutto ciò che una funzione dell'`Host` restituisce** attraversa così, senza che la funzione lo chieda (`hostFunctions`); un
    argomento di `Sandbox.run` e i dati di un evento quando il kernel li avvolge in `flat(valore)`. Solo dati: una funzione, un `null`, un ciclo non passano; oltre 17 livelli (quelli che un magazzino tiene) e 65 536 valori non
    c'è niente; un intero resta intero.
  - **la vista**, per le due cose che un modulo riscrive sul posto (`LIVE`): i componenti di `ecs.get` e il tappeto. È uno userdata i cui campi riattraversano a ogni lettura, ma `type` dice `"table"`, gli errori di Lua
    anche, e `#`, `ipairs`, `pairs`, `next`, `table.*` e `string.gsub` ci lavorano come su una tabella. Una lista cresce di un elemento alla volta (V-027) e si accorcia togliendo l'ultimo, tranne i posti di
    un inventario, che restano; un campo messo a `nil` è `null` per il kernel e non c'è per Lua. Ciò che solo il kernel scrive (`vehicle`, `carrier`, `wreck`) arriva come copia.
- **Una tabella di Lua in JS** (`src/kernel/luatable.ts`, ADR-0435): una lista è un array, il resto un oggetto. Un numero che non è di una lista si scrive `"[17]"`, come lo scrive Lua, anche nei file del magazzino: `t[17]` e
  `t["17"]` sono due campi. `{}` resta `{}`, e un oggetto coi numeri 1, 2, 3… è una lista per chi lo conta (`lengthOf`) o lo mostra (`listed`: un pannello). Fino a 0.14.53 un numero scritto attraverso una vista finiva sotto il
  testo del numero prima (`"16"` per 17): dove c'è quello e non quello di oggi risponde ancora quello, in un componente (`numberField`) e in una copia (`__old_numbers` del preludio).
- **L'ordine di `pairs`** è lo stesso a ogni apertura e in ogni kernel (ADR-0435): Lua mescola nell'impronta dei testi il secondo in cui nasce, e la VM nasce con l'orologio fermo (`outOfTime`).
- **Come attraversa in fretta**: la copia e la lettura di un campo di una vista (`Crossing.index`, una funzione C sola) chiamano la VM dalle esportazioni del modulo wasm (`RawLua`), non per nome come wasmoon (`ccall`). Ciò che le funzioni C
  di `table` leggono e scrivono su una vista pesa sul budget sedici volte un elemento di una tabella (`VIEW_WEIGHT`): il contatore non le vede.
- **Quanto costa, misurato** (`node node_modules/vite-node/dist/cli.mjs lab/scripts/letture-da-lua.ts`, 25/12/2026, quattro giri alternati col codice di prima, mediane in µs):

  | Che cosa | 0.14.53 | 0.14.54 |
  |---|---:|---:|
  | `ecs.get`, niente letto | 8,7 | 7,7 |
  | `ecs.get` e due campi letti (un sistema che muove qualcosa) | 30,7 | 14,7 |
  | un campo di un componente già avuto | 11,3 | 1,3 |
  | un campo scritto di un componente già avuto | 10,7 | 11,6 |
  | una lista di 16 numeri in un componente, con `#` e l'indice | 208 | 46,8 |
  | la stessa con `pairs` | 373 | 317 |
  | `type` | 0,25 | 0,38 |
  | `world.store_get` di 7 campi, letti tutti | 104 | 8,2 |
  | `world.store_get` di una lista di 50 righe, letta tutta | 1 560 | 76 |
  | `world.store_set` di 7 campi | 87 | 73 |
  | `world.wanderers`, letti tutti | 81 | 6,8 |
  | `world.player_pos`, coi due campi | 30 | 4,4 |
  | un tick del mondo del seme | 1 160 | 940 |

  Tre altri numeri, da `lab/scripts/confine-tabella-piana.ts` (T773): **una chiamata dal kernel a Lua costa 23-29 µs qualunque cosa faccia** (wasmoon apre un thread a ogni chiamata e spinge gli argomenti uno a uno); il ritorno, una
  tabella di Lua letta dal kernel (`Crossing.readTable`), passa ancora per `ccall`: `bus.emit(nome)` 5 µs, con una tabella di 7 campi 45; in un kernel intero una consegna di `on_event` 32-52 µs, dire un evento che qualcuno
  ascolta 4-7 µs, uno che nessuno ascolta 0,1 µs. I tempi sono di una macchina che intanto lavorava ad altro: contano i rapporti.
- **Il seme della chiamata nello stesso attraversamento** (T773): `runModule` faceva due chiamate dal kernel a Lua per ogni hook, una per seminare `math.random` (`K.seed`, ADR-0055) e una per l'hook; ora il seme entra con la chiamata (`Sandbox.runSeeded` → `K.run_seeded`, e il quarto argomento di `K.hear`). Le estrazioni sono le stesse; ogni hook e ogni `update` di un sistema costa 30 µs in meno. Le righe del tappeto e il generatore seminano ancora a parte.
- **Gli eventi in ascolto** (T773, ADR-0421; → [`contratto.md`](contratto.md#gli-eventi)): la coda sta in `src/kernel/eventqueue.ts` (`EventQueue`, pura), il kernel dice (`happened`, `did`, `emitted`) e consegna (`hearEvents`, dopo le righe del tappeto e prima dei sistemi). `Sandbox.hear(id, nome, dati, seme)` chiama `K.hear`, che è `K.run` per `on_event` con due differenze: i dati vanno come tabella piana, una copia per ascoltatore, e la risposta dice se la chiamata è avvenuta. **Non avviene se nel tick non resta il budget di una chiamata intera** (`TICK_BUDGET - BUDGET`): l'evento aspetta il tick dopo, così un ascoltatore non è troncato a metà da ciò che hanno speso gli altri. I tetti sono `LUA_LIMITS.events`; i guasti `module:<id>:emit` (dati non validi, più di 32 a tick), `events:flood` (la fila piena), `module:<id>:on_event` (l'ascoltatore che fallisce). `tests/eventi.test.ts`, `tests/sicurezza/eventi.test.ts`.
- **L'ora e l'atmosfera** (T774, [ADR-0427](../adr/0427-l-ora-la-luce-e-l-atmosfera-per-regione-da-lua.md); → [`contratto.md`](contratto.md#latmosfera-chiesta-da-un-modulo)): `world.day` 6 µs coi
  campi letti (una tabella piana), `world.daylight` 7, `world.ambient_set` 16.
- **I suoni e gli effetti** (T784, [ADR-0439](../adr/0439-i-suoni-e-gli-effetti-da-lua.md); → [`contratto.md`](contratto.md#i-suoni-e-gli-effetti)): `world.sound` 10 µs, `world.flash` 20, 24 con le opzioni; niente nel tick.
- **I registri del mondo** (T785, [ADR-0422](../adr/0422-i-registri-del-mondo-letti-da-lua.md); → [`contratto.md`](contratto.md#i-registri-letti-da-lua)): `world.places`, `people`, `person` e
  `ventures` tornano come tabelle piane. Misurati (la macchina di T773, un registro di 200 individui): un individuo 7 µs, coi sei campi letti lo
  stesso; gli individui di un luogo (5) 17, 64 individui 154; il luogo di un punto 12, 25 luoghi 87, 121 luoghi 410; un'impresa 11;
  `world.draw` 7, `world.knob` 13. Di 410 µs, 98 sono del kernel e il resto è la copia di 121 righe di sette campi. `hash_str` è scritto nel
  preludio e non attraversa: 2 µs per un nome, e un testo lungo lo conta il budget delle istruzioni.
- **Le domande al Concilio** (T786, [ADR-0426](../adr/0426-chiedere-al-concilio-da-lua.md); → [`contratto.md`](contratto.md#le-domande-al-concilio)): `council` è l'ottava tabella dell'API e ha
  una funzione sola. `council.ask(kind, data)` attraversa una volta (`Host.ask`): il preludio ferma ciò che non è un testo e una tabella, il
  kernel legge la domanda (`readAsk`), tiene i tetti e torna il biglietto o il perché; niente aspetta dentro Lua, e la risposta è una consegna
  di evento come le altre (`council:answer`, al solo modulo che ha chiesto). Una domanda che non è una domanda è il guasto `module:<id>:ask`
  (uno, che passa dopo un secondo quieto, come `emit` e `registries`); un tetto no: è una voce delle mancanze. Dal tappeto non si chiede
  (`luaModule` non c'è), da uno specchio nemmeno.
- **Le cose che restano e le forme** (T775, [ADR-0428](../adr/0428-le-cose-che-restano-e-le-azioni-di-forma-da-lua.md); → [`contratto.md`](contratto.md#le-cose-che-restano-e-le-loro-forme)): `world.place` 0,6 ms per ciò che non ferma nessuno, 8-9 per
  una cosa solida (la prova che nessuna via si chiude), `world.unplace` 0,2-0,5, `world.form_do` 5 ms su una cosa di 25 000 voxel e 15-25 su una casa, `world.form_actions` 0,2 su ciò
  che non è cambiato: sono da eventi e da azioni, non da `update`, e i tetti le tengono lì. Ciò che `world.spawn` e `ecs.spawn` creano è contato per modulo (`madeByLua`): 256 vive.
- **Le librerie** (T789, [ADR-0456](../adr/0456-le-librerie-lib.md); → [`contratto.md`](contratto.md#le-librerie)): `K.load_library` tiene il sorgente e lo prova una
  volta, `K.load_module(id, src, nome, uses)` ne esegue una copia per ogni modulo che la usa, nell'ambiente senza Host (`library_env`), ognuna col budget di una
  chiamata. `frozen` fa la tabella che non si scrive: vuota, con ciò che mostra nel campo `__data` della sua metatabella, dove lo trovano `next` e `Crossing` (`behind`)
  e mai un modulo (niente `getmetatable`, e `pairs` non la consegna). Misurato (`lab/scripts/librerie-costo.ts`): un modulo vuoto si carica in 74 µs, con `lib.text` in 317;
  `lib.clamp` 0,23 µs contro 0,17 di una funzione del modulo; `lib.contents` di 24 posti 0,2 ms.
- **Le chiamate annidate** (T439, ADR-0227): il kernel che chiama Lua, che chiama l'Host, che chiama di nuovo Lua, al più `MAX_NESTING` (32) aperte
  insieme (`Sandbox.enter`); oltre, la chiamata è un guasto e non entra. Prima un rientro senza fine finiva solo quando una pila traboccava, e un
  trabocco nel mezzo del codice C della VM (l'interning delle stringhe) la lasciava rotta: la chiamata dopo non tornava più. Dipendeva dalla
  disposizione della memoria (tre funzioni in più nell'Host dei test bastavano). `tests/sicurezza/uscita.test.ts`.
