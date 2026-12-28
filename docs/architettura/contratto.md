# Il Contratto fra il kernel e gli universi

> **Livello 3** ([ADR-0266](../adr/0266-la-documentazione-a-livelli.md)). Che cosa un universo può usare del kernel, in quattro facce, scritto
> una volta sola nel registro `src/kernel/contract.ts` e nel censimento `CENSUS` di `src/kernel/coefficients.ts`
> ([ADR-0417](../adr/0417-il-contratto-vivente.md)). **Le tabelle fra i segni `<!-- contratto:… -->` non si scrivono a mano**: le fa
> `npm run contratto` dal registro, e `tests/contratto.test.ts` fallisce se questo file non è ciò che il comando scriverebbe. Il criterio
> per decidere che cosa sta nel kernel è in [`confine.md`](confine.md); lo studio da cui nasce è
> [`confine-kernel-universo.md`](../design/confine-kernel-universo.md) § 2.

## Che cos'è

Il Contratto è ciò che la `Y` della versione del kernel conta (`X.Y.Z`, ADR-0136): aggiungere una riga è un incremento di `Z`, toglierne
una o cambiarne il senso è un contratto nuovo. Ha quattro facce:

| | Faccia | Il registro | Che cosa se ne genera | Che cosa si controlla |
|---|---|---|---|---|
| 1 | API Lua, hook, eventi, registri letti, elementi dei pannelli, tetti, componenti, effetti | `LUA_PRIMITIVES`, `LUA_GLOBALS`, `LUA_HOOKS`, `LUA_EVENTS`, `LUA_REGISTRY_FIELDS`, `PANEL_ELEMENTS`, `LUA_LIMITS`, `LUA_COMPONENTS`, `EFFECTS` | `LUA_API` del validatore; il riferimento dell'API in coda al ruolo dell'Ingegnere; i componenti che `ecs.set` non sostituisce; gli eventi che un manifest può nominare (`eventErrors`) | la sandbox dà esattamente quelle funzioni; ogni hook chiamato è una riga, e viceversa; ogni effetto è validato e applicato |
| 2 | i campi di un manifest | `MANIFEST_FIELDS` | la tabella qui sotto | un campo di `Manifest` senza riga **non compila**; chi lo scrive è un compito, l'autore o il kernel |
| 3 | i tag di MarkovJunior | `MJ_TAGS` | la tabella qui sotto | ogni tag che il parser legge è insegnato da un prompt del seme o è riservato col motivo |
| 4 | i compiti del Concilio | `CENSUS`, con `shape` e `writes` | la tabella qui sotto | ogni compito chiesto dal codice è nel censimento col suo agente e la sua forma; ciò che scrive sta nei suoi `writes` |

**Il registro è una foglia**: importa solo tipi, quindi lo leggono il validatore, il Concilio e gli strumenti senza cicli. I documenti e i
prompt parlano la lingua di chi li legge: il registro è in inglese (è ciò che l'Ingegnere legge), questo file in italiano.

### Il riferimento dell'Ingegnere lo aggiunge il kernel

`prompts/agents/engineer.md` è un file dell'universo: segue il seme finché nessuno lo riscrive. L'elenco dell'API non ci sta più. Lo fa
`engineerReference()` dal registro e `Council.write` lo mette in coda al ruolo dell'Ingegnere a ogni chiamata (`ROLE_TAILS`): è lo
stesso testo ogni volta, quindi sta nella parte stabile che la cache serve, ed è giusto anche nell'universo che ha riscritto il suo
prompt e in quello di un anno fa. Nel file resta la prosa: come è fatto un modulo, l'esempio, le meccaniche coi pannelli. Per leggerlo:
`npm run contratto -- --riferimento`.

### I `writes`: un compito scrive solo nei suoi percorsi

Ogni riga del censimento dice `writes`: i **percorsi** dell'universo che il kernel scrive con la risposta di quel compito (`*` sta per
qualunque tratto dentro un segmento, un `**` finale per tutto ciò che sta sotto; `inLane` in `src/kernel/paths.ts`). È la regola 8f
più stretta: prima un commit del Concilio poteva toccare tutto ciò che `councilMayWrite` ammette, ora una scrittura che il kernel dice
di un compito (`Repo.write(percorso, testo, by)`, o `host.write` nei moduli delle persone) **non avviene** fuori dai suoi percorsi. Il
Concilio lo legge nel suo registro («non scrive qui»), il rapporto delle mancanze lo tiene (`npm run mancanze`, esito `invalid`), e il
mondo resta com'era: la Fucina, le meccaniche e i modelli dicono a chi ha chiesto che la richiesta non è riuscita.

Tre cose da sapere:

- **Il recinto è alla scrittura, non al commit.** Lo studio lo voleva in `commitContent`; misurato sulla suite, un commit porta quasi
  sempre anche ciò che altri hanno lasciato in sospeso: i registri che il kernel tiene da sé (persone, trame, regole, nomi, stato) e,
  alla Genesi, i file di tutti i suoi compiti, che viaggiano col primo commit che passa. Rifiutare al commit avrebbe cancellato dati o
  spezzato la Genesi. Alla scrittura, invece, ogni file è giudicato dal compito che l'ha scritto, senza toccare ciò che era in sospeso.
- **Un file fatto da più risposte nomina tutti i suoi compiti**, e ognuno deve poterci scrivere: il manifest di un modulo forgiato è di
  `forge.concept`, `forge.physics` e `forge.code`.
- **Un percorso è una famiglia, mai un id**: `modules/job.*` per i mestieri, `modules/npc.*`, `modules/item.*` e `modules/obj.*`
  per la Fucina. Ciò che protegge è la famiglia (un mestiere non riscrive mai un sistema del seme), e un file in più della stessa
  famiglia non deve essere rifiutato in un universo che nessun test ha visto.

Ciò che **non** è recintato, e perché: i registri che il kernel scrive da sé; ciò che scrive il master di sua mano (le direttive, il suo
atlante); `universe.json`, che resta al recinto di sempre (`fenceCouncil`: solo su comando); i commit del Concilio senza carte, che il
test tiene in un elenco che non cresce.

### Il test

`tests/contratto.test.ts` ha una regola per faccia (le dieci dello studio, § 2.4):

1. la sandbox dà le funzioni del registro e nessun'altra; il validatore ammette le stesse;
2. ogni primitiva per l'Ingegnere è nel riferimento generato, e né il riferimento né la prosa del seme nominano ciò che non esiste;
3. ogni hook che il kernel chiama è nel registro, con gli argomenti che il registro dice, e viceversa; ogni evento del registro il kernel lo
   dice (`happened`) e non ne dice altri, e il riferimento li insegna coi loro tetti; i componenti protetti;
4. ogni tipo di effetto è validato e applicato da chi la sua riga dice;
5. ogni campo di `Manifest` ha la sua riga (lo tiene il typecheck) e chi lo scrive è un compito, l'autore o il kernel; un campo che il
   seme usa e nessun compito scrive dice perché;
6. ogni tag di MarkovJunior è insegnato da un prompt, che lo contiene davvero, o è riservato;
7. ogni compito chiesto dal codice è nel censimento con il suo agente e la sua forma, ha la risposta dei modelli locali o il motivo,
   e ogni scrittura attribuita è di compiti che possono scrivere lì;
8. questo documento è aggiornato;
9. **il collaudo**: ogni primitiva per l'Ingegnere è chiamata da un modulo del seme o da un modulo di prova di `tests/contratto/`, che
   gira su un mondo vero;
10. **le parole**: le espressioni regolari di `src/kernel/` che riconoscono le cose di un mondo dal nome non crescono, file per file.

Il codice non si legge a occhio: `tools/contratto/codice.ts` lo legge dall'albero sintattico (gli hook chiamati, i compiti chiesti
seguendo le costanti e i parametri, le scritture attribuite, i commit). Le eccezioni stanno nel test, in `DECLARED`, ognuna col suo
motivo: una riga si può sempre togliere, aggiungerne una vuol dire scrivere perché.

### Come si aggiunge una riga

| Che cosa | Si scrive | Il resto viene da sé |
|---|---|---|
| una funzione per Lua | la riga in `LUA_PRIMITIVES`, la funzione nel preludio (`prelude.lua`) e nell'`Host` (`sandbox.ts`, `makeHost`, `emptyHost`, `fakeHost`) | il validatore, il riferimento dell'Ingegnere, la tabella; un modulo del seme che la usa, o una prova in `tests/contratto/` |
| un hook | la riga in `LUA_HOOKS` e la chiamata nel kernel | il riferimento, la tabella |
| un evento del kernel | la riga in `LUA_EVENTS` e la chiamata `happened(nome, dati, chi)` (o `did`) dove la cosa succede | il riferimento, la tabella; chi lo nomina in `events` lo sente |
| un tetto | la riga in `LUA_LIMITS`, il controllo nel kernel, il suo test in `tests/sicurezza/` | la tabella |
| un campo di un registro che Lua legge | la riga in `LUA_REGISTRY_FIELDS` e l'elenco di `tests/sicurezza/registri-lua.test.ts`: mai una parola di un viandante | la firma, il riferimento, la tabella, il filtro (`named`) |
| una chiave dell'atmosfera, un cielo, ciò che cade | la riga in `LUA_AMBIENT` (o in `LUA_SKIES`, `LUA_PRECIPS`), `ambientValue` e `Ambience.look`, il disegno in `src/render/ambience.ts` o `windbornestep.ts`, l'elenco di `tests/sicurezza/ambiente.test.ts` | la riga della primitiva, il riferimento |
| un effetto di `world.flash` | la riga in `LUA_FLASHES`, il disegno in `src/render/flashes.ts` (`LOOKS`), quanto conta come lampo (`strengthOf` in `cues.ts`), l'elenco di `tests/sicurezza/effetti.test.ts` | la riga della primitiva, il riferimento |
| un elemento di un pannello | il tipo in `UiElement`, la riga in `PANEL_ELEMENTS` (senza, non compila), `readElement` ed `elementError`, `panelUse` se vi si fa qualcosa, il disegno in `PanelBody`, lo schema in `mechanics.ts`, i casi di `tests/sicurezza/pannelli.test.ts` | il riferimento, la tabella, il validatore |
| un’azione della tastiera che Lua legge | il nome in `INPUT_ACTIONS`, il tasto in `HOLD` (`src/kernel/input.ts`), il pulsante in `src/ui/touch.ts`, la riga nell’aiuto (`index.html`) | `input.held`, `input.pressed`, i tasti di una griglia, ciò che il server ammette |
| un'area dei modelli che il kernel legge | la riga in `MODEL_AREAS`, chi la legge (`seats.ts`, `vehicle.ts`), la sezione dello Scultore che la insegna | la tabella; il test controlla che il prompt la nomini |
| un componente che solo il kernel scrive | la riga in `LUA_COMPONENTS` con `set: 'no'` | `ecs.set` lo rifiuta, l'Ingegnere lo sa |
| un effetto | il tipo in `Effect`, la riga in `EFFECTS`, il ramo in `validateEffects`, chi lo applica | la tabella |
| una funzione pura per tutti | la riga in `LUA_PRIMITIVES` con `host: []`, la funzione in `pure` di `prelude.lua` | la tabella; se serve a pochi è una libreria, un modulo `lib.<nome>` del seme |
| un campo del manifest | il campo in `Manifest`, la riga in `MANIFEST_FIELDS`, il controllo nel validatore | la tabella |
| un tag di MarkovJunior | il parser, la riga in `MJ_TAGS`, la sezione del prompt che lo insegna | la tabella |
| un compito del Concilio | la riga in `CENSUS` con manopola, `shape` e `writes`; lo schema; la risposta in `MockAiModels` | la tabella; ogni scrittura della sua risposta dice `by` |

Poi `npm run contratto`, e la suite.

## 1. L'API Lua

L'unica disponibile: il validatore rifiuta il resto nel codice generato. «Per» dice a chi è insegnata: una funzione per i moduli
`core.*` esiste e il validatore la ammette, ma il riferimento dell'Ingegnere non la nomina. «Da» è il contratto da cui esiste.

<!-- contratto:api -->
**Entità e componenti**

| Funzione | Torna | Per | Da | Tetti |
|---|---|---|---|---|
| `ecs.get(id, name)` | the component, a table you can change, or `nil` | Ingegnere | 0.1 | — |
| `ecs.set(id, name, table)` | `true`, or `false` when the kernel keeps that component | Ingegnere | 0.1 | — |
| `ecs.spawn(table_of_components)` | the id of the new entity, or `nil` | Ingegnere | 0.1 | 256 alive of a module, with those of `world.spawn` |
| `ecs.destroy(id)` | — | Ingegnere | 0.1 | — |
| `ecs.each("a, b", function(id, a, b) ... end)` | — | Ingegnere | 0.1 | — |
| `ecs.first(name)` | the id of the first entity with that component, or `nil` | Ingegnere | 0.1 | — |

**Il mondo attorno**

| Funzione | Torna | Per | Da | Tetti |
|---|---|---|---|---|
| `world.spawn(module, x, y)` | the id of the new entity, or `nil` | Ingegnere | 0.1 | 256 alive of a module, with those of `ecs.spawn` |
| `world.player()` | the id of the wanderer who acts now | Ingegnere | 0.1 | — |
| `world.player_pos()` | `{x=, y=}` | Ingegnere | 0.1 | — |
| `world.wanderers()` | a list of `{id=, chi=, x=, y=}` | Ingegnere | 0.1 | — |
| `world.nearest(x, y, radius, tag)` | the id of the nearest entity, or `nil` | Ingegnere | 0.1 | — |
| `world.has_tag(id, tag)` | `true` or `false` | Ingegnere | 0.1 | — |
| `world.break_entity(id)` | — | Ingegnere | 0.1 | — |
| `world.tile(x, y)` | the code of the terrain at that tile | Ingegnere | 0.1 | — |
| `world.speed_at(x, y)` | the pace of the terrain there (1 on plain ground) | Ingegnere | 0.1 | — |
| `world.free(x, y, r, z)` | `true` or `false` | Ingegnere | 0.1 | — |
| `world.free_real(x, y, r, z)` | `true` or `false` | moduli `core.*` | 0.1 | — |
| `world.set_tile(x, y, code)` | `true` or `false` | Ingegnere | 0.1 | — |
| `world.find_tile(code, x, y, radius)` | the centre `{x=, y=}` of the nearest tile with that code, or `nil` | Ingegnere | 0.1 | — |
| `world.path(x, y, tx, ty, r)` | the next point `{x=, y=}` of the way, or `nil` | Ingegnere | 0.1 | the searches of a tick share 1 500 tests of the ground: a long one goes on at the next ticks |
| `world.los(x0, y0, x1, y1, z0, z1)` | `true` or `false` | Ingegnere | 0.14 | 32 tiles; the lines of a module cross at most 1024 tiles a tick |
| `world.cast(x, y, dx, dy, max, {tag=, z=})` | `{x=, y=, z=, d=, hit=, id=}` or `nil` | Ingegnere | 0.14 | as `world.los` |
| `world.say(text)` | — | Ingegnere | 0.1 | 300 characters |
| `world.speak(id, text)` | — | Ingegnere | 0.1 | — |
| `world.sound(name, x, y)` | `true`, or `false, why` | Ingegnere | 0.14 | 4 a tick and 12 a second for a module |
| `world.flash(kind, x, y, {color=, size=, seconds=, z=})` | `true`, or `false, why` | Ingegnere | 0.14 | 4 a tick and 12 a second for a module, apart from its sounds |
| `world.draw(key, a, b)` | a number, 0 to 1 (1 never) | Ingegnere | 0.14 | — |
| `world.knob(name)` | a number, 0 to 1, or `nil` for a name that is no knob | Ingegnere | 0.14 | — |

**Contenitori, inventari, oggetti**

| Funzione | Torna | Per | Da | Tetti |
|---|---|---|---|---|
| `world.open(id)` | `true` or `false` | Ingegnere | 0.1 | — |
| `world.make_container(id, capacity, loot)` | `true` or `false` | Ingegnere | 0.1 | capacity 1-16 |
| `world.lock(id, shut)` | `true`, or `false` when it is no container, or another module's | Ingegnere | 0.14 | — |
| `world.locked(id)` | `true` or `false` | Ingegnere | 0.14 | — |
| `inventory.add(id, item, n)` | how many went in | Ingegnere | 0.1 | — |
| `inventory.remove(id, item, n)` | how many came out | Ingegnere | 0.1 | — |
| `inventory.count(id, item)` | how many there are | Ingegnere | 0.1 | — |
| `inventory.list(id)` | a list of `{slot=, item=, count=, data=, held=, bag=}` | Ingegnere | 0.14 | — |
| `inventory.data(id, slot)` | a table, or `nil` | Ingegnere | 0.14 | — |
| `inventory.set_data(id, slot, data, {bar=, word=})` | `true`, or `false, why` | Ingegnere | 0.14 | 256 characters written as JSON, 32 a tick for a module |
| `inventory.move(from, slot, to, n)` | how many moved | Ingegnere | 0.14 | — |
| `inventory.equipped(id)` | the id of the item held, or `nil` | Ingegnere | 0.1 | — |
| `items.find(name)` | the id of the item with that name, or `nil` | Ingegnere | 0.1 | — |
| `items.def(id)` | `{id=, name=, description=, glance=, category=, weight=, tags=, slot=, effects=}` or `nil` | Ingegnere | 0.1 | — |
| `items.currency()` | `{barter=, unit=, one=, coins={{item=, name=, value=}}}` or `nil` | Ingegnere | 0.14 | — |
| `items.pay(user, price, item, n)` | `true`, or `false, why` | Ingegnere | 0.14 | a price up to 1 000 000 units, at most 99 of a thing |

**Le cose che restano, e le loro forme**

| Funzione | Torna | Per | Da | Tetti |
|---|---|---|---|---|
| `world.place(module, x, y, {yaw=, state=})` | the id of the thing, or `nil, why` | Ingegnere | 0.14 | 8 asks a tick and 120 a minute of the world for a module, refused or not; 60 things an hour of the world for a module, 48 in a place, 4 000 in the world; `state` at most 1 KB |
| `world.unplace(id)` | `true`, or `false` when it is not one your module put there | Ingegnere | 0.14 | — |
| `world.origin(id)` | a text, or `nil` | Ingegnere | 0.14 | — |
| `world.form_do(id, action)` | `true`, or `false` when nothing changes | Ingegnere | 0.14 | 8 a tick for a module, 240 a minute of the world for all of them; a building counts for more |
| `world.form_actions(id)` | a list of names | Ingegnere | 0.14 | 16 a tick for a module; a building counts for more |
| `world.form_reset(id)` | `true`, or `false` when nothing changes | Ingegnere | 0.14 | as `world.form_do` |
| `world.form_show(id, actions)` | `true`, or `false` when nothing changes | Ingegnere | 0.14 | 64 a tick for a module |

**Ciò che dura**

| Funzione | Torna | Per | Da | Tetti |
|---|---|---|---|---|
| `world.store_get(key)` | the value kept, or `nil` | Ingegnere | 0.1 | — |
| `world.store_set(key, value)` | `false` if the key, the value or the room say no | Ingegnere | 0.1 | 64 KB and 256 keys a module, 1 MB a universe |

**La terra: natura, ora del giorno, regioni, strati, acque, copertura, campi, vento, atmosfera**

| Funzione | Torna | Per | Da | Tetti |
|---|---|---|---|---|
| `world.nature()` | `{geography=, sky=, day=, gravity=, oxygen=, theme=}` | Ingegnere | 0.10 | — |
| `world.day()` | `{day=, phase=, seconds=, length=}` | Ingegnere | 0.14 | — |
| `world.daylight(x, y)` | a number, 0 (deep night) to 1 (full day) | Ingegnere | 0.14 | — |
| `world.region_at(x, y)` | `{name=, description=, glance=, island=}` or `nil` | Ingegnere | 0.10 | — |
| `world.places(x, y, r)` | a list of `{key=, cx=, cy=, name=, region=, environment=, loaded=}` | Ingegnere | 0.14 | r at most 5 places, so 121 places; 8 readings of the registries a tick for a module |
| `world.precincts()` | a list of `{id=, name=, x=, y=, width=, height=, ring=, lane=, runs=, count=, speed=, laps=}` | Ingegnere | 0.14 | 8 readings of the registries a tick for a module |
| `world.rides()` | a list of `{id=, name=, medium=, kind=, length=, width=, speed=, line=}` | Ingegnere | 0.14 | 8 readings of the registries a tick for a module |
| `world.islands(x, y, r)` | a list of `{id=, name=, x=, y=, radius=, islet=, body=}` | Ingegnere | 0.10 | r at most 720 |
| `world.air_at(x, y)` | `true` or `false` | Ingegnere | 0.10 | — |
| `world.stratum_at(x, y, depth)` | `{code=, id=, name=, description=, color=}` or `nil` | Ingegnere | 0.10 | depth 0-5 |
| `world.hydro_at(x, y)` | `{kind=, level=, frozen=}` or `nil` | Ingegnere | 0.13 | — |
| `world.cover_at(x, y)` | a list of `{model=, n=, x=, y=}` | Ingegnere | 0.10 | — |
| `world.uncover(x, y, module, model, n)` | the id of a new entity, or `nil` | Ingegnere | 0.10 | 24 in a place |
| `world.field(id, x, y)` | a sample, or `nil` | Ingegnere | 0.10 | — |
| `world.field_add(id, x, y, amount, amount_y?)` | `true` or `false` | Ingegnere | 0.10 | bounded per call and per tick; `NaN` ignored |
| `world.wind(x, y)` | `{vx=, vy=, speed=}` or `nil` | Ingegnere | 0.10 | — |
| `world.ambient_set(key, value, {x=, y=, seconds=, amount=, tiles=})` | `true`, or `false, why` | Ingegnere | 0.14 | 8 asks a tick for a module; 24 standing for a module, 64 in the world; at most 7 days of the world |

**Le reti del mondo**

| Funzione | Torna | Per | Da | Tetti |
|---|---|---|---|---|
| `world.net_at(x, y)` | a list of `{net=, name=, strip=, level=, work=, node=, layer=, walk=}` | Ingegnere | 0.14 | — |
| `world.net_near(net, x, y, r)` | `{x=, y=, level=}` or `nil` | Ingegnere | 0.14 | r at most 24 |
| `world.net_route(net, x0, y0, x1, y1)` | a list of `{x=, y=}`, or `nil` | Ingegnere | 0.14 | — |
| `world.net_spots(x, y, r, spot)` | a list of `{x=, y=, spot=, name=, net=, facing=}` | Ingegnere | 0.14 | r at most 24 |
| `world.border(x, y, axis)` | `{x=, y=, axis=, size=, decided=, held=, free=, seats=}` or `nil` | Ingegnere | 0.14 | — |
| `world.net_ask(net, from, to)` | the id of the request, or `nil, why` | Ingegnere | 0.14 | 4 an hour of the world for a module; the nodes at most 16 places apart |
| `world.net_ride(who, via, {speed=, laps=, lane=})` | `true` or `false` | Ingegnere | 0.14 | speed up to 12 tiles a second, laps 1-12 (closed ways only beyond 1), lane within 3 tiles of the way, 32 riders at once |
| `world.net_roads(x, y, r)` | a list of `{id=, net=, points=, half=, verge=, wide=, laid=, served=, from=, to=}` | Ingegnere | 0.14 | r at most 54, 96 stretches |
| `world.net_drive(id, via, {speed=, lane=, after=, wait=, stand=, gate=, across=, near=, patience=, turn=, start=, driver=, service=})` | `true`, or `false, why` | Ingegnere | 0.14 | speed never over that of the vehicle, lane within 3 tiles, a way of at most 64 points and 256 tiles, 4 ways ahead, 16 vehicles at once |

**I veicoli**

| Funzione | Torna | Per | Da | Tetti |
|---|---|---|---|---|
| `world.vehicle(id)` | `{heading=, speed=, turn=, thrust=, steer=, power=, anchored=, bumped=, medium=, max=, hull=, helm=, aboard={...}}` or `nil` | Ingegnere | 0.10 | — |
| `world.vehicle_set(id, {power=, thrust=, steer=, anchored=, helm=})` | `false` if `id` is not a vehicle | Ingegnere | 0.10 | — |
| `world.vehicle_of(id)` | the vehicle a body or a thing stands on, or `nil` | Ingegnere | 0.10 | — |
| `world.vehicle_damage(id, amount)` | what is left of the hull (0-100), or `nil` when the blow is not taken | Ingegnere | 0.13 | amount up to 100 |

**Portato da**

| Funzione | Torna | Per | Da | Tetti |
|---|---|---|---|---|
| `world.carry(id, by, {lx=, ly=, lz=, yaw=, leave=, trail=})` | `false` when the kernel refuses | Ingegnere | 0.12 | within 4 tiles, 0-4 over the feet, a chain of 8 |
| `world.release(id)` | `false` if nothing carried it | Ingegnere | 0.12 | — |
| `world.carrier(id)` | `{by=, lx=, ly=, lz=, yaw=, leave=}` or `nil` | Ingegnere | 0.12 | — |
| `world.carrying(id)` | the ids `id` carries | Ingegnere | 0.12 | — |

**Le pose: sedersi, sdraiarsi, cavalcare**

| Funzione | Torna | Per | Da | Tetti |
|---|---|---|---|---|
| `world.posture(id, posture, {on=, seat=})` | `true`, or `false, why` | Ingegnere | 0.14 | 16 calls a tick for a module; a place within two tiles |
| `world.seats(id)` | a list of `{n=, posture=, x=, y=, z=, yaw=, taken=}` | Ingegnere | 0.14 | — |

**Le persone e il loro lavoro**

| Funzione | Torna | Per | Da | Tetti |
|---|---|---|---|---|
| `world.act(who, thing, action)` | the text, or `nil` | Ingegnere | 0.1 | within two and a half tiles |
| `world.venture(id)` | `{does="carry"\|"work"\|"gather", x=, y=, …}` or `nil` | Ingegnere | 0.5 | — |
| `world.venture_bring(id, item)` | how many were taken | Ingegnere | 0.5 | — |
| `world.people(place)` | a list of `{name=, kind=, job=, home=, stage=, alive=}` | Ingegnere | 0.14 | 64 individuals; 8 readings of the registries a tick for a module |
| `world.person(name)` | `{name=, kind=, job=, home=, stage=, alive=}` or `nil` | Ingegnere | 0.14 | 8 readings of the registries a tick for a module |
| `world.ventures(place)` | a list of `{id=, title=, type=, state=, place=, phase=, progress=, x=, y=}` | Ingegnere | 0.14 | 40 ventures; 8 readings of the registries a tick for a module |
| `world.chronicle(name, text)` | `true`, or `false, why` | Ingegnere | 0.14 | 4 lines an hour of the world for a module; 160 characters |
| `world.choose(offer, choice)` | `true`, or `false, why` | Ingegnere | 0.14 | 16 calls a tick for a module; only an open offer of an event the module listens to, and only choices valid for that offer |

**Tasti ed eventi**

| Funzione | Torna | Per | Da | Tetti |
|---|---|---|---|---|
| `input.held(action, id)` | `true` or `false` | Ingegnere | 0.1 | — |
| `input.pressed(action, id)` | `true` or `false` | Ingegnere | 0.14 | 4 presses of an action wait their tick |
| `input.aim(id)` | `{x=, y=, dx=, dy=}`, or `nil` when that is no wanderer | Ingegnere | 0.14 | 12 tiles from the body |
| `bus.emit(name, data)` | `true`, or `false` when the kernel does not take it | Ingegnere | 0.1 | 32 events said or caused by a module in a tick; `data` at most 2 KB and 4 tables deep, its numbers finite |
| `world.after(seconds, name, data)` | a ticket (a text), or `nil, why` | Ingegnere | 0.14 | 64 waiting for a module, 512 in the world; 8 asks a tick and 120 a minute of the world for a module; from one second (less is taken as that) to 7 days of the world; `data` at most 512 characters |
| `world.after_cancel(ticket)` | `true`, or `false` when it was heard already or is not yours | Ingegnere | 0.14 | — |

**Chiedere al Concilio**

| Funzione | Torna | Per | Da | Tetti |
|---|---|---|---|---|
| `council.ask(kind, data)` | a ticket (a text), or `nil, why` | Ingegnere | 0.14 | 2 tickets open and 6 questions an hour of the world for a module; `data` at most 1 KB; one question may follow an answer, none after it |

**Pannelli**

| Funzione | Torna | Per | Da | Tetti |
|---|---|---|---|---|
| `ui.slot(panel, slot)` | the item in that slot, or `nil` | Ingegnere | 0.1 | — |
| `ui.open(user, panel, {entity=})` | `true`, or `false, why` | Ingegnere | 0.14 | 6 a minute of the world to a wanderer outside their own action |
| `ui.close(user)` | `true`, or `false` when they have none of yours open | Ingegnere | 0.14 | — |
| `items.bonus(id, name)` | a number, 0 if none | Ingegnere | 0.1 | — |

**Le funzioni pure**

| Funzione | Torna | Per | Da | Tetti |
|---|---|---|---|---|
| `lib.clamp(v, lo, hi)` | `v`, never under `lo` nor over `hi` | Ingegnere | 0.14 | — |
| `lib.lerp(a, b, t)` | from `a` (t 0) to `b` (t 1) | Ingegnere | 0.14 | — |
| `lib.dist(x0, y0, x1, y1)` | the tiles between two points | Ingegnere | 0.14 | — |
| `lib.dir8(dx, dy)` | `"n"`, `"ne"`, `"e"`, `"se"`, `"s"`, `"sw"`, `"w"`, `"nw"`, or `nil` for 0, 0 | Ingegnere | 0.14 | — |
| `lib.pick(list, r)` | one of the list, `nil` when it is empty | Ingegnere | 0.14 | — |
| `lib.contents(bag)` | a list of `{item=, count=}` | Ingegnere | 0.14 | — |

114 funzioni in 9 tabelle, 113 per l'Ingegnere.
<!-- /contratto:api -->

### La moneta del mondo

`currency` (T855, [ADR-0463](../adr/0463-ogni-mondo-dice-qual-e-la-sua-moneta.md); `src/kernel/currency.ts`) dice con che cosa ci si paga in un universo: l'unità (`unit` dopo un
numero, `one` di una sola), gli oggetti che sono moneta e quante unità vale ognuno (`coins`), oppure `barter: true`. Sta nel modulo `world.currency`, che è dell'universo; dove non c'è
vale quella detta accanto agli oggetti di un pacchetto, com'è nel seme (`items.base`).

- **I valori sono interi e multipli del più piccolo**: il resto si può dare sempre. Contano solo le monete che sono oggetti di quel mondo e che non contengono niente
  (`readCurrency`); dove non ne resta una che regge, il mondo non dice la sua moneta.
- **`items.currency()`** dà una copia, le monete dalla più piccola; `nil` dove il mondo non la dice.
- **`items.pay(user, price, item, n)`** è una vendita intera: il prezzo, il resto e la cosa. Il kernel la fa su una copia della borsa (`pay`) e la tiene solo se ci sta tutto; `false` e il
  perché (`PAY_REASONS`) non hanno mosso niente. Prende anche dalle borse nella borsa; il resto e la cosa vanno in tasca. Senza `item` paga ciò che non è un oggetto: una corsa, un pasto.
- **Nessuna moneta nasce da un pagamento** (V-085): una moneta non si compra, e il prezzo non si arrotonda. Dove va il prezzo non lo dice nessuno: chi vende non ha una cassa.
- **Chi la scrive** → [`concilio.md`](concilio.md): il Narratore, con gli oggetti della Genesi o con `library.currency`; il master a mano, e allora il validatore vuole oggetti che esistono.

### Le librerie

`lib` (T789, [ADR-0457](../adr/0457-le-librerie-lib.md)) ha due cose, tutte e due senza il mondo.

- **Le funzioni pure** del preludio (`lib.clamp`, `lerp`, `dist`, `dir8`, `pick`, `contents`: la tabella qui sopra), in ogni modulo, nelle librerie e
  sul tappeto. Sono Lua del preludio, non attraversano mai: non hanno una funzione dell'`Host`. Nessuno le riscrive: `lib` è una tabella che
  non si scrive (`frozen`, `prelude.lua`), e un modulo non perde la sua nemmeno se una riga del tappeto dice `lib = nil`.
- **Le librerie**: moduli di tipo `library`, che si chiamano `lib.<nome>` (lettere minuscole e cifre), con un `logic.lua` che restituisce una tabella
  di funzioni e un manifest che le dice (`exports`: `name`, `args`, `returns`, `doc`). Chi ne usa una lo dice in `uses` (`["lib.text"]`, al più 8) e la
  chiama per nome intero: `lib.text.words(s)`.

Che cosa vale di una libreria:

- **Non vede il mondo.** Gira in un ambiente suo (`library_env`) con `math`, `string`, `table`, `utf8`, `hash` e le funzioni pure: niente `ecs`, `world`,
  `log` né gli altri. Il validatore rifiuta il codice che li nomina; se arrivasse lo stesso troverebbe `nil`. Riceve valori e ne restituisce, e un
  componente che un modulo le passa è un valore. Non usa un'altra libreria. `math.random` c'è, col seme della chiamata.
- **Ogni modulo ha la sua copia**: il codice della libreria si esegue di nuovo per ogni modulo che la usa, quando il modulo si carica. Ciò che
  una libreria tiene o restituisce non è mai ciò che vede un altro modulo. Una libreria cambiata ricarica a caldo chi la usa.
- **Non si scrive**: la tabella della libreria e le tabelle che ha dentro rifiutano la scrittura (`frozen`), ma si leggono, si scorrono con `pairs`, `next` e
  `ipairs` e si danno al kernel (`world.store_set`) come le altre: `Crossing` legge ciò che c'è dietro.
- **Una che manca o non si carica** è il guasto di chi la usa, `module:<id>:load`, che trattiene il commit come ogni codice che non si carica;
  se la libreria c'è ma è rotta ha anche il suo. Un errore dentro una libreria del Concilio lo ripara l'Ingegnere nella libreria, non in chi l'ha
  chiamata; le istruzioni contano nel budget di chi chiama.
- **Chi le scrive**: il seme e il master a mano, e il Concilio solo dentro un pacchetto (`library` di `mechanic.design`), al più una e mai con un nome
  che il mondo ha già. Quella di un pacchetto la usano solo i suoi moduli, e se ne va con lui. `uses` del codice del Concilio lo scrive il kernel
  (`librariesIn`), non il modello.
- **L'Ingegnere le legge** nella parte della richiesta che cambia col mondo (`engineerContext`, entro un quinto dei suoi 4 800 caratteri).
  A un client non arriva niente di una libreria (`src/session/files.ts`): nessun sistema che il client esegue ne usa una.
- Una versione nuova che rompe è **un nome nuovo**: gli universi tengono la copia che hanno.

Le librerie del seme:

<!-- contratto:libraries -->
| Funzione | Torna | Che cosa fa |
|---|---|---|
| `lib.line.due(x, y, way, now, line)` | seconds | until it leaves the stop at x, y that way ("e", "s", "w", "n"), from the hour now; line, the numbers of the line: every, between, first, back |
| `lib.line.said(seconds)` | a text | how somebody says when that is |
| `lib.line.toward(way)` | a text | how somebody says that way |
| `lib.text.fold(s)` | a text | in lower case and without accents, to compare what somebody wrote with a word («Però» and «pero» are the same) |
| `lib.text.words(s, skip)` | a list | its words, folded, letters only; skip (optional) a set of words to leave out, {the = true} |
| `lib.text.clean(s, max)` | a text | on one line, without angle brackets, at most max characters (90) |
<!-- /contratto:libraries -->

### Ciò che un modulo vede oltre le tabelle

<!-- contratto:globals -->
| Nome | Per | Che cos'è |
|---|---|---|
| `log` | Ingegnere | `log(...)` writes a line in the log of the kernel (`print` is the same). |
| `print` | Ingegnere | — |
| `hash` | Ingegnere | `hash(a, b, c, d)`: deterministic, 0..1. |
| `hash_str` | Ingegnere | `hash_str(text)`: a whole number from 0 to 4294967295, always the same for the same text and in every universe (`list[1 + hash_str(name) % #list]`); `world.draw` is the one that changes with the universe. |
| `time` | Ingegnere | The seconds of the world, a number (a symbol, not a function). |
| `math` | Ingegnere | `math.random` is fine: the kernel seeds it, the same in every kernel. |
| `string` | Ingegnere | — |
| `table` | Ingegnere | — |
| `utf8` | Ingegnere | — |
| `pairs` | Ingegnere | — |
| `ipairs` | Ingegnere | — |
| `next` | Ingegnere | — |
| `select` | Ingegnere | — |
| `type` | Ingegnere | — |
| `tostring` | Ingegnere | — |
| `tonumber` | Ingegnere | — |
| `pcall` | Ingegnere | — |
| `error` | Ingegnere | — |
| `assert` | Ingegnere | — |
| `unpack` | Ingegnere | — |
| `x` | rune | Where the wanderer is, a symbol of the lines written on the carpet. |
| `y` | rune | — |
| `speed` | rune | How fast the wanderer walks. |
| `carpet` | rune | The carpet: `strength`, `rate`, `active`. |

Mai nella sandbox (regola 1): `os`, `io`, `debug`, `package`, `require`, `load`, `loadstring`, `dofile`, `setfenv`, `getmetatable`.
<!-- /contratto:globals -->

**Le tabelle del kernel** ([ADR-0435](../adr/0435-cio-che-il-kernel-da-a-lua-e-una-tabella.md), → [`lua-sandbox.md`](lua-sandbox.md)): ciò che una funzione restituisce è una tabella del modulo, una copia che si cambia come si vuole
(quella di `world.store_get` si rimette con `store_set`); un componente di `ecs.get` è vivo, e ciò che vi si scrive è scritto nel mondo. Per `type`, `#`, `ipairs`, `pairs`, `next` e `table` sono la stessa cosa: una lista vuota è una
lista, un numero resta un numero anche nel magazzino, e `pairs` va nello stesso ordine a ogni apertura.

### Gli hook

Le funzioni di un modulo che il kernel chiama, se il modulo le ha.

<!-- contratto:hooks -->
| Hook | Per | Di chi | Da | Quando |
|---|---|---|---|---|
| `M.on_spawn(id)` | Ingegnere | ogni modulo | 0.1 | When the entity is born. |
| `M.on_act(id, user, action)` | Ingegnere | ogni modulo | 0.1 | When the wanderer chooses one of the "actions" of the thing from the menu (E): `action` is the id of the action. Return the text to show. Example: sleeping → `local n = ecs.get(user, "needs"); n.energy = 100`. |
| `M.on_interact(id, user)` | Ingegnere | ogni modulo | 0.1 | For things with a single interaction: return the text to show. |
| `M.on_use(user, item, slot)` | Ingegnere | ogni modulo | 0.1 | When the wanderer uses the tool from the inventory: return the text. `slot` is its place, for `inventory.data(user, slot)`. To consume it: `inventory.remove(user, item, 1)`. |
| `M.on_action(user, target, item, slot)` | Ingegnere | ogni modulo | 0.1 | When the tool is held and the wanderer presses F; `target` is the entity in front of them or `nil`, `slot` the place of the tool. Return the text. Where they point is `input.aim(user)`. |
| `M.on_slot(user, slot, item, panel)` | Ingegnere | a module with a panel | 0.1 | When an item goes into a slot of the module's panel, or out of it (`item` is nil then). |
| `M.on_ui(user, action, value, ctx)` | Ingegnere | a module with a panel | 0.1 | When the wanderer uses an element of a panel of the module: `action` is the id of the element, `value` what they chose or wrote (see the elements of a panel; nil for a button), `ctx` a table of its own, `{panel=, entity=, row=, col=, text=}`: the panel, the thing it was opened from, where the cell is, what the row says, each only where there is one. Return a text to say, or nothing. |
| `M.on_return(place, elapsed)` | Ingegnere | ogni modulo | 0.1 | When a place nobody was seeing is seen again, with the seconds passed (there, meanwhile, Lua was not running). |
| `M.on_event(name, data)` | Ingegnere | a module that says `events` | 0.14 | When something the module listens to happened: `name` is the event as its manifest names it, `data` a table of its own (a copy: read it, keep it, change it). It is called at the tick after, never while the thing happens; an event a wanderer caused is heard as that wanderer (`world.player()` is their body, `world.say` reaches them). Keep nothing in Lua variables between two events: what must last goes in a component or in the store. |
| `M.update(dt)` | Ingegnere | a system | 0.1 | At every tick, only for systems. |
| `M.generate_chunk(cx, cy, seed, size)` | generatore | the module of the terrain | 0.1 | The draft of a place: its rows of terrain codes. |
| `M.generate_relief(cx, cy, seed, size)` | generatore | the module of the terrain | 0.10 | The relief of a place where the world has a true one: its levels. |
| `M.sample_relief(x0, y0, packed, seed)` | generatore | the module of the terrain | 0.13 | A row of the relief sampled far apart, for the sheets of the hydrography: `packed` holds the step and how many. |
| `M.sample_climate(x0, y0, packed, seed)` | generatore | the module of the terrain | 0.13 | A row of the climate sampled far apart, for the sheets of the hydrography. |
| `M.apply(target, user, effect, x, y)` | moduli `core.*` | `core.effects` | 0.1 | Applies an effect of the closed set; `x`, `y` where it happens when there is no target. Returns a sentence, or nil. |
| `M.handles(type)` | moduli `core.*` | `core.effects` | 0.1 | Whether the module applies an effect of that type: the kernel asks before applying, and an effect nobody applies is a fault. |
| `M.use(user, item, slot)` | moduli `core.*` | `core.items` | 0.1 | The use of an item that has no code of its own: its effects as data. |

Un hook riceve al più 5 argomenti.
<!-- /contratto:hooks -->

### Le cose che restano, e le loro forme

Ciò che `world.spawn` crea non è di nessun luogo e non c'è più alla prossima apertura; ciò che `world.place` mette resta (T775,
[ADR-0428](../adr/0428-le-cose-che-restano-e-le-azioni-di-forma-da-lua.md); `src/kernel/placedthings.ts`, puro; il kernel in `placeThing`, `unplaceThing`, `formAsked`, `freeBodies`):

- **Sta nel piano del luogo** (`ChunkPlan.placed`): il numero, il modulo, il punto, il verso, `by` (il modulo che l'ha messa) e `who` (il viandante che agiva,
  quando era cosa di uno). Nasce col `chunk` e l'`origin` di ogni cosa del luogo, e da lì vale ciò che il kernel fa già per origine: va e torna, il
  contenitore, la forma, si prende, si rompe. Ai client arriva come ogni entità, e chi l'ha messa non esce (regola 8f).
- **La chiave è l'origine**: `world.origin(id)` è `"3,-2#p7"`, la stessa a ogni apertura, e il numero non si ridà mai. Vale per qualunque cosa che resta (`#o3`,
  un mobile spostato) e un magazzino la ammette come chiave. Lo `state` di `world.place` sta nel magazzino del modulo **della cosa**, che lo legge da
  `on_spawn` in poi, e se ne va con lei; ciò che ne sa chi l'ha messa sta nel suo, sotto la stessa chiave.
- **Dove sta lo decide il kernel** (`spotFailure`, lo stesso controllo di ciò che posa un viandante, ADR-0168): il suolo che regge, niente e nessuno lì,
  mai davanti a una porta né su un cantiere, e nessuna via chiusa (regola 10). Finché il modello non è pronto vale tutta la sua scatola. Se no, `nil` e un
  perché di `LUA_PLACE_REASONS`: chi scrive il modulo ha sempre qualcosa da dire al viandante.
- **La toglie solo chi l'ha messa** (`world.unplace`), e ciò che il contenitore teneva resta a terra. Presa da un viandante, è sua.
- **Le azioni di forma** sono quelle del menu: `world.form_actions(id)` dice quali cambierebbero la cosa adesso, `form_do` ne fa una, `form_reset` la rimette come
  il suo programma la fa. Durano se la cosa resta. Mai il corpo di un viandante, un pezzo d'interno, un treno in corsa.
- **Mostrare non è fare** (T835, ADR-0456): `world.form_show(id, azioni)` disegna una cosa con alcune azioni del suo programma fatte finché non se ne dicono altre (`FormComp.show`): niente si salva, il pavimento
  e ciò che blocca restano, il menu non le offre. È per ciò che cambia spesso e da sé (un segnale, una lampada, una tavola); al più 64 a tick per modulo, senza un tetto al minuto: la stessa forma si fa una volta. Il componente
  `status` dice a parole che cosa la cosa fa adesso, a chi la guarda.
- **Nessun corpo murato**: chi sta dove la forma diventa solida va sul pavimento libero più vicino (`freeBodies` → `safereturn.ts`), chiunque l'abbia cambiata: un
  modulo, il menu, «Altro…», una persona a una porta.
- **I tetti** in `LUA_LIMITS.things` e `LUA_LIMITS.forms` (V-070), compreso quello alle **entità vive** di `world.spawn` e `ecs.spawn`, 256 per modulo (`madeByLua`; non `core.*`). I
  guasti sono `module:<id>:place`, `:spawn`, `:form`, uno ciascuno, e passano dopo un secondo quieto. Una riga del tappeto non posa; uno specchio nemmeno.

### Gli eventi

Un modulo **ascolta** ciò che succede invece di cercarlo a ogni tick (la primitiva `E` dello studio, § 5.1;
[ADR-0421](../adr/0421-gli-eventi-in-ascolto-e-la-tabella-piana.md)): nomina gli eventi nel campo `events` del suo manifest e ha
`M.on_event(name, data)`. L'iscrizione sta nel manifest e non in una chiamata: la logica resta senza stato, il kernel sa chi chiamare senza
eseguire niente, il validatore la controlla (`eventErrors`) e questa tabella la mostra.

- **Gli eventi del kernel** sono un elenco chiuso (`from: 'kernel'`): il kernel li dice con `happened(nome, dati, chi)` nel punto in cui la
  cosa succede, e solo quelli si nominano nudi in `events`. In `data`, `who` è il corpo che ha agito, `chi` il viandante, `target` ciò su cui,
  `x` e `y` dove (caselle del mondo), `place` la chiave del luogo, `time` il secondo del mondo: ognuno solo dove si sa.
- **Gli eventi dei moduli**: ciò che un modulo dice con `bus.emit("alarm", dati)` un altro lo ascolta come `lua:alarm`. Il kernel sente
  subito, sul suo bus, quelli che conosce (`from: 'module'`: `death`); un modulo non può dire un evento del kernel al posto suo
  (`bus.emit("item:taken")` si sente come `lua:item:taken`).
- **Al tick dopo, in ordine, mai nella stessa chiamata**: ciò che è detto durante un tick si sente nel successivo, prima dei sistemi, nell'ordine
  in cui è stato detto; chi ascolta lo stesso evento lo sente nell'ordine dei sistemi (`order`, poi l'id). Niente rientro: un ciclo fra due
  moduli è tanti eventi a tick quanti la loro quota, non un blocco.
- **`data` è una tabella piana** (`flat`, → [`lua-sandbox.md`](lua-sandbox.md)): una copia per ogni ascoltatore, una tabella Lua vera che si
  legge, si scorre con `pairs` e si tiene senza altri attraversamenti, come tutto ciò che il kernel dà tranne un componente e il tappeto (ADR-0435). Ciò che un modulo dice è controllato prima di entrare in fila: solo
  dati (numeri finiti, testi, booleani, liste e tabelle), entro i tetti qui sotto.
- **Come il viandante che l'ha causato**: un evento nato dall'azione di un viandante (o da un sistema che gira per lui) si sente `as` lui:
  `world.player()` è il suo corpo, e `world.say` gli arriva come avviso anche fuori da un'azione (in molti, sul suo client e su nessun altro).
  Chi l'ha causato lo dice il kernel (`causerOf`: il `user` dell'hook quando è il corpo di un viandante), mai il modulo.
- **Niente si salva, niente esce**: gli eventi in attesa non sopravvivono a una chiusura né a un rollback (chi deve ricordare usa il
  magazzino); sono del server, uno specchio non ne dice e non ne sente; nessun campo nuovo arriva a un client (regola 8f).
- **`bus.emit` risponde**: `true` se l'evento è preso, `false` se no. I dati non validi e la quota superata sono un guasto del modulo che parla
  (`module:<id>:emit`, che l'Ingegnere ripara nei moduli generati); la fila piena è `events:flood`. I guasti passano dopo un secondo quieto.

<!-- contratto:events -->
| Evento | Lo dice | Lo sente | Con | Da | Che cosa succede |
|---|---|---|---|---|---|
| `death` | un modulo (`bus.emit`) | il kernel, subito; i moduli come `lua:death`, al tick dopo | `{hunger=, thirst=}` | 0.1 | The death of the wanderer: the kernel hears it and closes their life. `sys.needs` says it; `morte`, its name before the contract 0.5, is still heard. |
| `death` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{who=, chi=, cause=, x=, y=, time=}` | 0.14 | A wanderer died: `cause` is `"thirst"`, `"hunger"`, `"wounds"`, `"drowned"` or `"asphyxiated"`. They may come back to life in the same world. |
| `entity:broken` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{target=, module=, item=, name=, tags=, x=, y=, place=, who=, chi=, time=}` | 0.14 | A thing of the world was broken and is gone: `target` the id it had (no entity any more), `module` the module it was of (or `item`, for an item lying there), `name` its name, `tags` those of its manifest (a list); `who` and `chi` only when a wanderer did it. |
| `item:taken` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{who=, chi=, item=, count=, x=, y=, time=}` | 0.14 | A wanderer picked up an item, or lifted a thing of the world that can be carried (`item` is then `thing:<module>`). |
| `item:dropped` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{who=, chi=, item=, count=, target=, on=, x=, y=, time=}` | 0.14 | A wanderer put down an item, or a thing of the world they carried: `target` is the thing lying there now, `on` the furniture it was put on, when it was. |
| `item:used` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{who=, chi=, item=, time=}` | 0.14 | A wanderer used an item from the inventory. |
| `item:moved` | il kernel | il solo modulo per cui è, se lo nomina in `events`, al tick dopo | `{who=, chi=, item=, from=, to=, slot=, bag=, time=}` | 0.14 | A thing of the module with data of its own (`inventory.set_data`) went elsewhere: picked up, put down, given, stored, taken out. `from` and `to` are what had it and what has it now: a body, a container, the thing lying on the ground (then no `slot`); `inventory.data(data.to, data.slot)` reads it there. Inside a bag there is no `slot` but `bag`. A lit lantern takes its light from one to the other here. |
| `item:given` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{who=, chi=, target=, to=, item=, count=, time=}` | 0.14 | A wanderer gave an item to another: `target` is the body of who received it, `to` who they are. |
| `container:opened` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{who=, chi=, target=, x=, y=, time=}` | 0.14 | A wanderer opened a container (`target`). |
| `panel:opened` | il kernel | il solo modulo per cui è, se lo nomina in `events`, al tick dopo | `{who=, chi=, panel=, target=, time=}` | 0.14 | A wanderer has a panel of the module before them, from its tab or from `ui.open`: `panel` is its id, `target` the thing it was opened from. Write now what it shows in their components. |
| `panel:closed` | il kernel | il solo modulo per cui è, se lo nomina in `events`, al tick dopo | `{who=, chi=, panel=, target=, time=}` | 0.14 | That panel is before them no more: they closed it or went away, or another took its place. What moves by itself in it (a game) can stop. |
| `action:done` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{who=, chi=, target=, action=, x=, y=, time=}` | 0.14 | A wanderer did an action of the menu of a thing: `action` is its id, `target` the thing (gone already, if the action took it away). |
| `spell:cast` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{who=, chi=, name=, target=, x=, y=, time=}` | 0.14 | A wanderer cast a spell: `name` is its name in the world, `x`, `y` where it fell, `target` what stood there. |
| `place:loaded` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{place=, x=, y=, away=, time=}` | 0.14 | A place has its things and is seen: `place` is its key (as in `on_return`), `x`, `y` its middle tile, `away` the seconds nobody saw it (only when it had been left). |
| `place:left` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{place=, x=, y=, time=}` | 0.14 | A place nobody sees any more went away with its things: what stood there is no entity any more. |
| `day:phase` | il kernel | i moduli che lo nominano in `events`, uno a tick | `{phase=, day=, time=}` | 0.14 | The part of the day changed, or the world opened in it: `phase` is `"morning"`, `"day"`, `"evening"` or `"night"`, `day` counts the days of the world. |
| `wanderer:joined` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{who=, chi=, time=}` | 0.14 | A wanderer has a body in the world: at its opening, when they come in, when their body is made again (`who` is the new one). |
| `wanderer:left` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{chi=, time=}` | 0.14 | A wanderer left the world: their body is gone. |
| `vehicle:boarded` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{who=, chi=, target=, time=}` | 0.14 | A wanderer stepped on the deck of a vehicle (`target`): any of the world, not only yours. A thing that hears it commands only the vehicles of its own module from here: look at `ecs.get(data.target, "module").id` first. |
| `vehicle:left` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{who=, chi=, target=, time=}` | 0.14 | A wanderer stepped off the deck of a vehicle (`target`): any of the world, as `vehicle:boarded`. |
| `net:arrived` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{who=, chi=, x=, y=, on=, time=}` | 0.14 | A body carried along a net (`world.net_ride`) reached the end of its way; `chi` when it is a wanderer. Or a vehicle sent along a road (`world.net_drive`), said to the module that sent it: `on` when it goes on along another way it has. |
| `net:left` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{who=, chi=, x=, y=, why=, time=}` | 0.14 | A body carried along a net got off before the end; `chi` when it is a wanderer. Or a vehicle sent along a road cannot take a way, said to its module: `why` is `"way"` (it does not pass there: it goes to the end of the ways it had before, and stands) or `"taken"` (something or somebody stands where it would begin). |
| `net:near` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{who=, x=, y=, left=, time=}` | 0.14 | A vehicle sent along a road (`world.net_drive`) is as near the end of its way as its module asked to hear of (`near`): `left` tiles. Said to that module. |
| `net:held` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{who=, x=, y=, by=, still=, tied=, time=}` | 0.14 | A vehicle sent along a road has stood behind something for as long as its `patience` and found no way round it: `by` the body or the vehicle before it, when it is one, `still` the seconds it has stood, `tied` when it and those before it wait for each other. It goes on waiting, and says it again. Said to its module. |
| `life:day` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{offer=, day=, candidates=, default=, time=}` | 0.14 | The people's calendar computed the unwatched, valid candidates of `day`: `offer` is a single-use token for `world.choose(offer, id\|"none")`, `candidates` a list of `{id=, kind=, who=, to=, place=, chunk=, chance=, draw=, pass=}`, `default` the `id` the kernel would choose by itself (omitted when none passes). Leave it unanswered to keep the kernel's choice, or ask `council.ask("choose", …)` and answer when `"council:answer"` arrives. |
| `ventures:day` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{offer=, day=, candidates=, defaults=, time=}` | 0.14 | The venture rules computed the candidates of `day` on the loaded places: `offer` is a single-use token for `world.choose(offer, ids)`, `candidates` a list of `{id=, kind="house"\|"harvest", place=, name=, default=, …}` (`house`: `households`, `houses`, `excess`; `harvest`: `cells`, `season_day`, `year_days`, `in_season`), `defaults` the `id`s the kernel's rules would start. Leave it unanswered to start `defaults`. |
| `people:fork` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{offer=, who=, job=, kind=, item=, day=, phase=, step=, options=, traits=, draw=, time=}` | 0.14 | An individual hit a fork at work: `offer` is a single-use token for `world.choose(offer, option)`, `options` the feasible options here and now, `traits` their eight axes (`-1..1`), `draw` the kernel's deterministic number in `[0, 1)`. The chosen option runs when no model chooses, and is the floor of `npc.decide`/`npc.choose` when one does. Leave it unanswered to keep the kernel's seed choice. |
| `people:dress` | il kernel | i moduli che lo nominano in `events`, al tick dopo | `{offer=, who=, job=, wears=, zones=, time=}` | 0.14 | An individual is being dressed: `offer` is a single-use token for `world.choose(offer, outfit)` where `outfit` is `{head=, torso=, back=}` (or `{}`/`"none"`/`false`), `wears` the garment ids named by the Narrator's card, `zones` the world's garment ids by zone (`head`, `torso`, `back`; inspect each with `items.def(id)`). Every chosen id must be in `zones[zone]`. Leave it unanswered to keep the kernel's choice. |
| `timer` | il kernel | il solo modulo per cui è, se lo nomina in `events`, al tick dopo | `{ticket=, name=, data=, who=, chi=, time=}` | 0.14 | What the module asked with `world.after` is due: `name` and `data` are what it said there (so `data.data.thing` is the thing it spoke of, by the id it has now: absent when it is gone, or its place is not here, and then there is nothing to do for it). `who` and `chi` when it was asked for a wanderer who acted and is still here: `world.say` reaches them. |
| `council:answer` | il kernel | il solo modulo per cui è, se lo nomina in `events`, al tick dopo | `{ticket=, kind=, ok=, answer=, by=, why=, chi=, time=}` | 0.14 | The answer to a question the module asked with `council.ask`: `ticket` the one it was given, `kind` the kind of question. `ok` true: `answer` is there (see the kinds), and `by` says who gave it, `"council"` or `"rule"` (the rule of a `choose`). `ok` false: no answer, and `why` is `"off"` (the master turned the questions off), `"absent"` (no Council for it now), `"budget"` (the hour of who pays is spent), `"route"` (your free text could not leave: ask without `about`), `"guard"` (your free text was not of the world), `"wall"` (the answer was not of the world), `"failed"`, or `"lost"` (the world closed before the answer: it is never asked again by itself). `chi` when a wanderer pays. A ticket you do not know: ignore it. |

29 eventi del kernel, 1 che il kernel ascolta dai moduli.
<!-- /contratto:events -->

### I richiami a tempo

`world.after(seconds, name, data)` (T854, [ADR-0465](../adr/0465-un-modulo-si-fa-richiamare-piu-tardi.md); `src/kernel/timers.ts`, `Kernel.afterAsked`, `timersTick`): un modulo, di qualunque tipo, si fa richiamare fra tanti
secondi del mondo. Ha un biglietto (o `nil` e il perché, `AFTER_REASONS`), e alla scadenza sente `timer` una volta, lui solo: `name` e `data` sono i suoi. `world.after_cancel(biglietto)` lo toglie.

- **Dalla coda degli eventi**: suona nel tick in cui scade, si sente in quello dopo, al più 16 a tick e nell'ordine delle scadenze; quando la coda è mezza piena aspetta. Finché non è sentito è del
  modulo (`Timers.say`): si può annullare, e si salva.
- **Dura**: `world/state.json → timers`, letto senza fidarsi alla riapertura e a un ritorno (`readTimers`). Chi non ascolta in quel momento perché il suo codice è rotto lo trova dopo; il modulo tolto si
  porta via i suoi (`prune`, in `applyFiles`). A un client non arriva niente.
- **`thing`** nei dati è una cosa del mondo, o il corpo di un viandante: il kernel ne tiene l'origine (`timerThing`) e nell'evento mette l'id di adesso (`timerThingNow`). Se non c'è, il campo manca e basta.
- **Come chi**: si sente come il viandante che agiva quando è stato chiesto, se c'è ancora (`who`, `chi`). Un richiamo chiesto da un richiamo (`chain`, `Pending.alone`) si sente ancora come lui, ma ciò che
  il modulo chiede al Concilio lo paga il mondo; `hop` viaggia con lui.
- **I tetti** in `LUA_LIMITS.timers` (V-087). Le richieste oltre la quota e i dati che non reggono sono il guasto `module:<id>:after`; i posti finiti una mancanza.
- **Chi lo usa nel seme**: `sys.signals` (due richiami a giro, nessun `update`) e `sys.traffic` (l'ora in cui guardare di nuovo). Per il codice del Concilio `timer` in `events` lo scrive il kernel (`eventsOf`).

### I dati di una cosa portata

Un posto della borsa è `{item, count}`, e due lanterne erano la stessa. Una cosa sola che non si impila ha i suoi dati (T856, [ADR-0467](../adr/0467-una-cosa-portata-ha-i-suoi-dati.md); `src/kernel/itemdata.ts`,
`Kernel.writeData`): l'olio di questa lanterna, gli scatti di questa scheda. Li scrive il modulo di quella cosa con `inventory.set_data`, o un altro del suo pacchetto; tutti li leggono con `inventory.data`.

- **Dove stanno**: nel posto che tiene la cosa, o in `pickup` se è a terra, sotto la chiave `KEPT`, un simbolo. Lua non la vede: un campo `data` scritto in un posto non è il dato. Su disco è `data` accanto a
  `item` e `count`, scritto da `savedInventory` e riletto entro gli stessi tetti da `restoredInventory`. **`structuredClone` e JSON lo perdono**: una borsa si copia con `cloneInventory`.
- **Vanno con la cosa**: `isWhole` dice che una cosa va intera, in un posto suo (uno zaino con ciò che ha dentro, una cosa del mondo, una coi suoi dati), `wholeOf` che cosa la segue, `Kernel.receive` la consegna a
  chi agisce, `layDown` la posa. Un passaggio nuovo usa queste, e chiama `thingMoved`.
- **`item:moved`** lo sente solo chi può scriverli: `from`, `to` e il posto (`slot`, o `bag` in uno zaino). Da Lua si passa una cosa con `inventory.move`, mai con `add` e `remove`.
- **Ciò che si mostra** (`show`): `bar` e `word`, che il modulo dice a ogni scrittura. Nella barra rapida la barra, nella finestra della borsa anche la parola (`thingGauge`, `thingTitle` in `src/ui/hud.ts`). È testo di
  un modulo che può venire da un viandante: si scrive come testo, e nessun compito del Concilio lo legge.
- **I tetti** in `LUA_LIMITS.carried` (V-089); i dati che non reggono e le scritture oltre la quota sono il guasto `module:<id>:data`.
- **Chi lo usa**: nessun modulo del seme ha ancora una cosa coi suoi dati; la prova è `tests/contratto/prova.borsa`, e nei mondi la lanterna e la scheda riscritte (`lab/banco/cose-con-dati`).

### I contenitori da Lua

Le funzioni di `inventory` valgono per chi porta e per un contenitore (`Kernel.holdOf`), entro la sua capienza; leggerne uno mai aperto lo riempie come la prima apertura. `inventory.list(id)` dice posto per posto che cosa c'è.

**`world.lock(id)`** lo chiude (ADR-0467): lo dice il modulo della cosa, lo rispetta il kernel. `Kernel.locked` lo guardano il menu, `openContainer`, `takeFromContainer`, `putIntoContainer` e il server prima di rispondere; il segno
sta sotto `LOCKED`, un simbolo come i dati, e in `world/state.json → containers` è `locked`. A un client arriva solo che è chiuso: lo specchio dimentica ciò che aveva visto dentro, e la finestra aperta si chiude
(`ui:container:shut`). L'azione `open` del suo modello non si offre finché è chiuso. Il codice dei moduli lo legge e lo riempie lo stesso: è il mondo, non un viandante.

### I registri letti da Lua

Un modulo sa del mondo anche ciò che non è caricato (T785, [ADR-0422](../adr/0422-i-registri-del-mondo-letti-da-lua.md); `src/kernel/registries.ts`, il kernel in
`placesSeen`, `peopleSeen`, `personSeen`, `venturesSeen`):

- **Per elenchi di campi, mai i file**: escono i campi qui sotto e nessun altro, qualunque cosa il registro tenga; un campo nuovo resta a casa
  finché non lo si nomina in `LUA_REGISTRY_FIELDS`. Mai ricordi, schede, legami, cose dette: tengono parole dei viandanti (regola 9).
- **Di ciò che è scritto, mai di ciò che è caricato**: la risposta è la stessa chiunque guardi, salvo `loaded`. I luoghi scritti sono quelli che
  hanno un piano: le mappe dell'universo lette all'apertura e ogni piano salvato da allora (`WrittenPlaces`); finché le mappe non sono lette
  valgono i luoghi del grafo dell'ultimo commit. Il registro degli individui si legge una volta per ogni volta che è scritto (`PeopleSeen`).
- **Ciò che è ancora del master non esce**: il nome di una regione trattenuta, dove sarà un individuo dichiarato e atteso.
- **Gli impianti** (`world.precincts()`, T795, ADR-0454, `precinctsSeen`): dove sta ogni impianto del mondo, la rete del suo anello, che cosa vi corre e come. Un modulo che fa correre qualcosa li legge da lì, mai per nome
  (`world.precinct-service`, → [`impianti.md`](impianti.md)).
- **Una sola scrittura**, `world.chronicle(name, text)`: una riga pulita nella cronaca di un individuo vivo, col filtro locale della quarta parete,
  4 all'ora del mondo per modulo; solo da un modulo, mai da una riga del tappeto. Risponde `true`, o `false` e il perché.
- **I tetti**: 8 letture a tick per modulo in tutto (le righe del tappeto ne hanno una quota sola); oltre non torna niente e il guasto è
  `module:<id>:registries`, uno, che passa dopo un secondo quieto. Uno specchio non risponde.
- **Accanto**: `world.draw(key, a, b)`, il caso che è dell'universo (`steadyDraw`: dal seme, mai dal tick); `hash_str(text)`, l'`hashStr` del kernel sulle
  unità UTF-16; `world.knob(name)`, le manopole della lobby che `LUA_KNOBS` nomina.

<!-- contratto:registries -->
| Registro | Lo legge | Campo | Che cos'è |
|---|---|---|---|
| i luoghi scritti | `world.places` | `key` | the key of the place, `"cx,cy"`, as the events and `on_return` name it |
| i luoghi scritti | `world.places` | `cx` | the place counted from the first, eastward |
| i luoghi scritti | `world.places` | `cy` | the same, southward |
| i luoghi scritti | `world.places` | `name` | its name |
| i luoghi scritti | `world.places` | `region` | the name of the region of the atlas it is in, when it is in one |
| i luoghi scritti | `world.places` | `environment` | the id of its environment (`"village"`) |
| i luoghi scritti | `world.places` | `loaded` | whether it has its things now: only a loaded place has entities |
| gli individui | `world.people`, `world.person` | `name` | the name, which nobody else has |
| gli individui | `world.people`, `world.person` | `kind` | the module of their body |
| gli individui | `world.people`, `world.person` | `job` | the trade, in the words of the world |
| gli individui | `world.people`, `world.person` | `home` | the key of the place they belong to |
| gli individui | `world.people`, `world.person` | `stage` | `"child"`, `"adult"` or `"old"` |
| gli individui | `world.people`, `world.person` | `alive` | false for the dead, whom the registry keeps |
| gli impianti | `world.precincts` | `id` | its id, as the names of the nets of its way say it (`precinct.<id>.<n>`) |
| gli impianti | `world.precincts` | `name` | what the world calls it |
| gli impianti | `world.precincts` | `x` | its middle, a tile of the world |
| gli impianti | `world.precincts` | `y` | the same |
| gli impianti | `world.precincts` | `width` | how many places it takes, eastward |
| gli impianti | `world.precincts` | `height` | the same, southward |
| gli impianti | `world.precincts` | `ring` | the net of its way, when it is one closed ring one walks (`world.net_route`) |
| gli impianti | `world.precincts` | `lane` | how wide that way is, in tiles |
| gli impianti | `world.precincts` | `runs` | what is made to run on it, a module or the name of a spot, when something is |
| gli impianti | `world.precincts` | `count` | how many of them |
| gli impianti | `world.precincts` | `speed` | how fast, in tiles a second |
| gli impianti | `world.precincts` | `laps` | how many rounds |
| i mezzi | `world.rides` | `id` | its module, for `world.spawn` |
| i mezzi | `world.rides` | `name` | what the world calls it |
| i mezzi | `world.rides` | `medium` | `"land"`, `"water"`, `"void"` or `"rail"` |
| i mezzi | `world.rides` | `kind` | on land, which kind it is: `"bicycle"`, `"motorbike"`, `"handcart"`, `"cart"`, `"carriage"`, `"car"`, `"van"` or `"bus"` |
| i mezzi | `world.rides` | `length` | how long it is, in tiles |
| i mezzi | `world.rides` | `width` | how wide it is |
| i mezzi | `world.rides` | `speed` | how fast it goes at most, in tiles a second |
| i mezzi | `world.rides` | `line` | true for what carries people along the main roads of this world by the hour |
| le imprese | `world.ventures` | `id` | its id |
| le imprese | `world.ventures` | `title` | its title |
| le imprese | `world.ventures` | `type` | `"construction"`, `"harvest"`, `"feast"`, `"research"`, `"reclamation"`, `"journey"` or `"election"` |
| le imprese | `world.ventures` | `state` | `"active"`, `"waiting"` (something is missing), `"stopped"` or `"finished"` |
| le imprese | `world.ventures` | `place` | the key of its place |
| le imprese | `world.ventures` | `phase` | the name of the phase it is at, none when it is finished |
| le imprese | `world.ventures` | `progress` | how far along it is, 0 to 1 |
| le imprese | `world.ventures` | `x` | where one works at it, a tile of the world |
| le imprese | `world.ventures` | `y` | the same |
<!-- /contratto:registries -->

### Le domande al Concilio

Un modulo chiede al Concilio una scelta, una battuta o un testo (T786, [ADR-0426](../adr/0426-chiedere-al-concilio-da-lua.md); `src/kernel/asks.ts`,
`src/kernel/agents/asking.ts`, il kernel in `askCouncil`, `answerAsk`, `councilAnswers`). È la sola primitiva che spende senza che un viandante
abbia scritto niente, quindi tutto ciò che la limita è del kernel:

- **Non si aspetta mai**: `council.ask(kind, data)` dà subito un **biglietto** (o `nil` e il perché: `kind`, `data`, `listen`, `ref`, `open`,
  `hour`, `hop`), e la risposta arriva dopo come evento `council:answer`, **al solo modulo che ha chiesto** (`own` in `LUA_EVENTS`,
  `EventQueue.hearers`), che deve nominarlo nei suoi `events`.
- **Tre generi, un elenco chiuso** (`LUA_ASKS`, qui sotto): ognuno un compito del censimento col suo schema. Il prompt è del kernel; il modulo
  dà dati. Chiedere un modulo all'Ingegnere non c'è, per scelta.
- **Riferimenti e testo libero**: ciò che una domanda nomina per riferimento (`who`, `to`, `on`, `by`: l'id di un'entità, il nome di un
  individuo, l'id di un oggetto o di un modulo, la chiave di un luogo) lo cerca il kernel nel mondo e lo dice lui al Concilio (`askSubject`);
  di un viandante mai il nome. Ciò che il modulo scrive di suo (`question`, le opzioni, `about`) è **testo libero**: il kernel non sa se
  l'ha scritto un viandante, e lo tratta come suo (regola 9): passa dalla guardia (`text.guard`, porta `module`), va fra «» come dato e
  **parte solo su una via che non conserva niente** (→ [`gemini.md`](gemini.md)).
- **Chi paga** (regola 8i) lo decide il kernel quando la domanda è fatta e lo scrive nel biglietto (`askPayer`): dentro l'azione o l'evento
  di un viandante è lui, altrimenti `comune` (anche nel turno di un sistema). Lua non ha un parametro per dirlo; oltre l'attesa ogni chiamata
  porta il `chi` del biglietto, e chi è addebitato lo risolve `billedTo` (→ [`carte-crediti.md`](carte-crediti.md)).
- **La manopola** `scripts` («Richieste dei moduli», regola 8b-bis): 0 se l'universo non la dice (→ [`lobby.md`](lobby.md)).
- **Quando nessun modello risponde** l'evento arriva lo stesso: a un `choose` risponde la **regola** del modulo (`ok = true`, `by = "rule"`),
  agli altri due `ok = false` col perché. Il kernel non richiede mai da sé: un biglietto aperto quando il mondo si chiude (`world/state.json →
  asks`) torna `lost` alla riapertura.
- **Contro i cicli**: un salto solo (una domanda fatta mentre si sente una risposta, o ciò che ne è nato per eventi, e nessuna dopo:
  `Pending.hop`); la stessa domanda dello stesso modulo entro dieci minuti del mondo prende la risposta di prima, senza chiamata; i tetti
  dell'ora valgono comunque.
- **Ciò che torna** passa dalla quarta parete prima di arrivare al modulo (ciò che la rompe si ritira: `why = "wall"`), è ripulito e tagliato
  ai suoi caratteri. Niente è scritto nell'universo: i tre compiti hanno `writes` vuoto.

<!-- contratto:asks -->
| Genere | Compito | Torna in `answer` | Campo | Tipo | Che cos'è |
|---|---|---|---|---|---|
| `choose` | `lua.choose` | the key of one of the options | `question` | testo libero, al più 300 caratteri | what is to be decided, in a sentence |
| `choose` | `lua.choose` | the key of one of the options | `options` | opzioni | 2 to 6 options, each a short key (lower-case letters, digits, `_`) and what it means in a sentence: `{ sell = "…", keep = "…" }` |
| `choose` | `lua.choose` | the key of one of the options | `rule` | chiave di un’opzione | the key the module would choose by itself: it is the answer whenever no model is asked |
| `choose` | `lua.choose` | the key of one of the options | `about` (facoltativo) | testo libero, al più 400 caratteri | what the choice depends on, in a sentence or two of your own |
| `say` | `lua.say` | a line, at most 280 characters | `who` | riferimento | who speaks: an entity's id, or the whole name of an individual |
| `say` | `lua.say` | a line, at most 280 characters | `to` (facoltativo) | riferimento | whom they speak to: an entity's id, or the whole name of an individual (the body of a wanderer too) |
| `say` | `lua.say` | a line, at most 280 characters | `on` (facoltativo) | riferimento | what it is about: the id of an entity, the id of an item or of a module, the key of a place (`"3,-2"`), the name of an individual |
| `say` | `lua.say` | a line, at most 280 characters | `mood` (facoltativo) | elenco chiuso: `plain`, `glad`, `sad`, `angry`, `afraid`, `solemn`, `mocking`, `urgent` | the mood of it |
| `say` | `lua.say` | a line, at most 280 characters | `about` (facoltativo) | testo libero, al più 400 caratteri | what happened or what it is about, in a sentence of your own, in the language of the world: only for what the other fields cannot say |
| `write` | `lua.write` | `{title=, text=}`, at most 80 and 600 characters | `what` | elenco chiuso: `notice`, `letter`, `news`, `sign`, `tale` | what is written |
| `write` | `lua.write` | `{title=, text=}`, at most 80 and 600 characters | `by` (facoltativo) | riferimento | who writes it: an entity's id, or the whole name of an individual |
| `write` | `lua.write` | `{title=, text=}`, at most 80 and 600 characters | `to` (facoltativo) | riferimento | whom it is for: an entity's id, or the whole name of an individual |
| `write` | `lua.write` | `{title=, text=}`, at most 80 and 600 characters | `on` (facoltativo) | riferimento | what it is about: the id of an entity, the id of an item or of a module, the key of a place (`"3,-2"`), the name of an individual |
| `write` | `lua.write` | `{title=, text=}`, at most 80 and 600 characters | `mood` (facoltativo) | elenco chiuso: `plain`, `glad`, `sad`, `angry`, `afraid`, `solemn`, `mocking`, `urgent` | the mood of it |
| `write` | `lua.write` | `{title=, text=}`, at most 80 and 600 characters | `about` (facoltativo) | testo libero, al più 400 caratteri | what happened or what it is about, in a sentence of your own, in the language of the world: only for what the other fields cannot say |

3 generi, un elenco chiuso. Quando nessun modello risponde l'evento dice perché (`why`): `off`, `absent`, `budget`, `route`, `guard`, `wall`, `failed`, `lost`.
<!-- /contratto:asks -->

### L'atmosfera chiesta da un modulo

Un modulo sa che ora è e chiede come appare una regione (T774, [ADR-0427](../adr/0427-l-ora-la-luce-e-l-atmosfera-per-regione-da-lua.md); `src/kernel/ambient.ts`,
puro; il kernel in `hourNow`, `ambientAsked`, `ambientViewAt`, `ambientSeen`). «Atmosfera» e non «ambiente», che è il programma di un luogo:

- **L'ora**: `world.day()` dà una copia col giorno (`Kernel.day`), la fase della gente (`dayPhase`, quella dell'evento `day:phase`), i secondi dall'alba e la
  durata; `world.daylight(x, y)` la luce del sole in quel punto (un pianeta ha la sua), che né un tetto né una nuvola cambiano.
- **Che cosa si chiede**: le chiavi di `LUA_AMBIENT` e nessun'altra (`tint`, `fog`, `sky`, `precip`, `ground`), coi valori e la forza che ognuna ammette
  (`ambientValue`: una forza oltre il massimo è il massimo, ciò che non è un valore è rifiutato col perché). Solo aspetto: mai una casella, mai un passo più lento.
- **Dove**: la regione dell'atlante sotto il punto (`openRegionAt`); dove non ce n'è, tutta la terra fra le regioni della stessa fascia, primo luogo
  compreso; una regione trattenuta dal master è terra come quella attorno. Senza punto, il mondo intero, solo da un modulo `system`.
- **Chi vince**: la regione sul mondo, l'ultima chiesta su quella di prima (`Ambience.look`), mai la somma. Lo stesso modulo, la stessa chiave, la
  stessa terra e gli stessi `tiles` sono una voce sola: chiederla ancora la cambia, `nil` la toglie.
- **Fino a quando**: `world/state.json → ambient`, ogni voce col modulo (`by`) e la fine (`until`, secondi del mondo): un giorno del mondo se non è detto, al più
  sette. Una voce di un modulo che non c'è più non pesa e non si salva; un salvataggio scritto a mano passa dagli stessi controlli (`Ambience.read`).
- **Mai nella corona né nello studio** (regola 8): `ambientSeen`, ciò che il renderer legge, è vuota appena la corona si mostra.
- **In molti** chiede solo il server; ai client va `ambient` (`AmbientView`: `looks` e `at`), come appaiono i luoghi attorno e nient'altro (V-069).
- Il disegno, → [`cartone.md`](cartone.md). **Come si usa**: `on_event` di `day:phase` chiede ciò che la stagione vuole per poco più di una fase, e quando nessuno lo
  chiede più se ne va da sé (`tests/espressivita/moduli/mech.inverno`). Nel seme la usa [`sys.weather`](fisica.md#il-tempo-che-fa), il tempo di ogni regione (ADR-0455).
- **Chi abita lo sa** (ADR-0455): `Kernel.weatherAt` dice in poche parole ciò che sta in piedi su un punto, di qualunque modulo sia, e le battute della gente ne hanno una riga.

### Le politiche della gente

Il calendario delle vite, le regole giornaliere delle imprese (casa comune e raccolto), la scelta degli abiti per mestiere e la via del seme
dei bivi lasciano al seme la **scelta**, mentre il kernel tiene il calcolo dei candidati e delle opzioni fattibili, gli invarianti, la via dei
modelli e la scrittura dei registri (T792, [ADR-0429](../adr/0429-il-calendario-e-le-regole-del-giorno-come-politica.md); T791,
[ADR-0431](../adr/0431-abiti-e-via-del-seme-dei-bivi-in-lua.md); `universe/modules/world.calendar/`, `world.outfits/`, `world.forks/`,
`src/kernel/npc/life.ts`, `lifetimes.ts`, `worksites.ts`, `outfits.ts`, `people.ts`, `forks.ts`, `Kernel.chooseAsked`):

- **Quattro eventi**: `life:day` (`{ offer, day, candidates, default?, time }`), `ventures:day` (`{ offer, day, candidates, defaults, time }`),
  `people:fork` (`{ offer, who, job?, kind, item?, day, phase, step, options, traits, draw, time }`) e `people:dress` (`{ offer, who, job?,
  wears, zones: { head, torso, back }, time }`). Ogni offerta porta solo campi del contratto (mai ricordi, schede, famiglia o parole di
  viandanti), entro `LUA_LIMITS.offers.candidates` (10) o `LUA_LIMITS.offers.garments` (48) e il tetto di 1 900 byte; `people:dress` si
  consegna in modo sincrono (`deliverOfferNow`) e `world.outfits` legge nome, descrizione e tag dei capi da `items.def(id)`.
- **Una primitiva di ritorno**: `world.choose(offer, choice)` (allargata da `world.day_choose` di ADR-0429) risponde `true`, o `false` e il
  perché (`module`, `mirror`, `readonly`, `rate`, `offer`, `listen`, `choice`). `offer` è a uso singolo e vale solo per un modulo che ascolta
  quell'evento; una scelta fuori dalle opzioni o dai capi per zona dell'offerta (o con chiavi tagliate dal confine Lua→JS) è sempre rifiutata.
- **Ripiego e attesa**: chi non risponde, fallisce o non ascolta lascia valere il predefinito del kernel (`default` / `defaults`, `outfitOf`,
  `seedFork`); sui bivi la scelta del modulo fa da pavimento anche alla via dei modelli (`npc.decide`, `npc.choose`). Un ascoltatore di
  `life:day`, `ventures:day` o `people:fork` può chiedere `council.ask("choose", …)` e rispondere quando arriva `council:answer`: l'offerta
  resta aperta finché arriva quella risposta o scade `LUA_LIMITS.offers.timeout` (15 s del mondo), e all'esecuzione il kernel ricontrolla gli
  invarianti.

### I pannelli

Un modulo porta le sue interfacce nel campo `ui` del manifest e ne apre una davanti al viandante (T782, [ADR-0430](../adr/0430-i-pannelli-ricchi.md);
`src/kernel/modulepanel.ts`, puro; il kernel in `panelAsked`, `showPanel`, `usePanel`, `panelFields`; la pagina in `src/ui/modulepanel.ts`):

- **Di chi**: `ui` è un pannello o una lista (al più quattro), di un sistema, di una cosa o di un oggetto: un terminale ha il suo nel suo manifest. Quello di
  un sistema è una scheda dell'inventario, a meno che dica `"tab": false`; quello di una cosa si apre solo da lei.
- **Gli elementi** sono un elenco chiuso (`PANEL_ELEMENTS`, qui sotto). `panelsOf` legge ciò che un universo ha già, senza fidarsi e senza rifiutarlo;
  `panelErrors` tiene al Contratto ciò che il Concilio scrive adesso. Una griglia è uno schermo a caratteri, con due campi in più per i colori: basta a
  un terminale, a una scacchiera, a un gioco coi tasti. Solo testo e dati (regola 11).
- **Che cosa mostra**: campi dei componenti di **chi guarda**, mai di un'entità comune. Un terminale di molti scrive lo schermo di ognuno nel componente di
  ognuno; una scacchiera dà a ognuno la sua vista.
- **`ui.open(user, panel, {entity=})`** apre solo al viandante di cui il codice in corso è cosa: chi sta agendo, o chi ha causato l'evento che si ascolta
  (`doingOf`); mai nel turno di un sistema, mai a un altro. Se no, `false` e un perché di `PANEL_REASONS`.
- **Uno alla volta, di questa sessione**: niente si salva. Con `entity` si chiude quando la cosa non c'è più o il viandante è a più di sei caselle (non da ciò
  su cui sta o che lo porta). Il modulo lo sa da `panel:opened` e `panel:closed`, che sente solo lui.
- **Ciò che vi si fa** passa da una porta sola (`Kernel.usePanel`), per la pagina, per un client e per il banco: il pannello dev'essere quello aperto a quel
  viandante, l'elemento dev'esserci, la riga o la casella anche. Poi `M.on_ui(user, action, value, ctx)`, col testo di un `input` com'è stato scritto: una
  riga sola, senza caratteri invisibili, mai verso un modello se il modulo non lo passa a `council.ask`, che lo tratta come testo di un viandante.
- **Fuori da un'azione** (un evento) un modulo apre al più sei finestre al minuto a un viandante, contenitori compresi: `world.open` in un evento arriva ora
  anche in molti, al solo viandante che l'ha causato.
- **In molti** → [`multigiocatore.md`](multigiocatore.md); la sicurezza è V-072. **Come si usa**: `tests/espressivita/moduli/obj.terminal` e `obj.chessboard`.

<!-- contratto:panels -->
| Elemento | Deve avere | Può avere | Dà al modulo | Che cos'è |
|---|---|---|---|---|
| `slot` | `id` | `accepts` | — | one puts in it an item of the inventory whose place (`slot`: head, torso, legs, feet, hands, weapon, shield, ring, neck, back), category or tag is among those accepted; the kernel moves the item and calls `M.on_slot` |
| `bar` | `field` | `max` | — | a number of the wanderer as a bar, full at `max` (100 unsaid) |
| `text` | `field` | — | — | a value of the wanderer beside its label |
| `button` | `id` | — | `on_ui(user, "rest", nil, ctx)` | a button |
| `label` | `label` | — | — | a text that does not change |
| `list` | `field` | `id` | `on_ui(user, "goods", 3, ctx)`: the row counted from 1, `ctx.text` what it says | up to 32 rows of 120 characters; the field holds a list of texts. With an `id` a row can be chosen |
| `input` | `id` | `max` | `on_ui(user, "line", "their words", ctx)` | a line one writes, sent with Enter: a text of at most 80 characters (or `max`), as the wanderer wrote it |
| `grid` | `cols`, `rows`, `field` | `id`, `ink`, `paper`, `palette`, `tall`, `keys` | with an `id`, a cell pressed: `on_ui(user, "board", 12, ctx)`, counted from 1 row after row, with `ctx.row` and `ctx.col`; with `"keys": true`, a key: `on_ui(user, "key", "up", ctx)`, one of `"up"`, `"down"`, `"left"`, `"right"`, `"use"`, `"alt"`, said again while it is held, at most 10 times a second | a screen of characters, at most 32 `cols` by 24 `rows`: a board, a terminal, a small game. The field holds one text, a character a cell, row after row, or the rows parted by line breaks (what is missing is blank). `ink` and `paper` are two more fields laid out the same, the colour of each character and of each cell: a digit `0` to `f` of the `palette` (up to 16 `"#rrggbb"`; without one, the sixteen of the old terminals, `0` black, `f` white). Where they say nothing the paper is the first colour, and the ink black or white, whichever reads on it. `"tall": true`: cells taller than wide, for a text |

8 elementi, un elenco chiuso; `label` sta su ognuno. Quando non apre, `ui.open` dice perché: `user`, `panel`, `entity`, `often`.
<!-- /contratto:panels -->

### I tasti, la mira e la linea di vista

Che cosa preme chi gioca, dove punta, e che cosa c'è in mezzo (T783, [ADR-0433](../adr/0433-i-tasti-la-mira-e-la-linea-di-vista.md); `src/kernel/input.ts`, `aim.ts` e
`sight.ts`, puri; il kernel in `heldBy`, `pressTick`, `aiming`, `aimSeen`, `sees`, `castLine`):

- **Le azioni** sono sei (`INPUT_ACTIONS`), le stesse che dà una griglia: `up`, `down`, `left`, `right` nel verso del mondo, `use` (**F**) e `alt` (**B**). Nient'altro di una tastiera
  esce da un client. `F` chiama anche `M.on_action` dello strumento impugnato, anche con niente davanti (`target` è `nil`), da soli e in molti.
- **`input.pressed(action, id)`** è vero per un tick a pressione: si legge in `update`. Le pressioni aspettano il loro tick (al più quattro per azione), quindi una più breve di un
  fotogramma, o due che la rete porta insieme, non si perdono. Una direzione premuta è quella del mondo in cui porta il tasto da solo, con la camera com'è.
- **`input.aim(id)`** dà il punto sul terreno sotto il cursore e la direzione dal corpo. Vale solo mentre un modulo che dice **`aim`** nel manifest è in mano, ha un pannello aperto davanti a quel
  viandante o è il veicolo che guida: per gli altri, e senza cursore, è tre caselle dove si guarda. Il campo lo scrive il kernel quando il codice nomina `input.aim` (`readsAim`), e il validatore
  rifiuta un codice generato che la legge senza dirlo; si scrive a mano dove chi legge è un altro modulo. La stessa risposta da soli e in molti.
- **Non è una verità**: è ciò che dice chi gioca, entro 12 caselle dal corpo. Se in mezzo c'è un muro lo dice `world.los`.
- **`world.los(x0, y0, x1, y1, z0, z1)`** e **`world.cast(x, y, dx, dy, max, {tag=, z=})`** sono una linea sola, all'altezza degli occhi (0,6 caselle), dal terreno di un capo a quello dell'altro: la
  fermano un muro, un bosco, una roccia (alti due caselle), un dislivello, un impalcato, la terra attorno a una galleria e i voxel di ciò che è solido. Si vede oltre l'acqua, sopra una
  cassa, da una finestra, da una porta aperta. Ciò che sta esattamente a un capo non nasconde sé stesso.
- **I piani**: chi non dice `z` ha quello del viandante che sta alla partenza, se ce n'è uno, se no il terreno. `cast` ridà `z`: ciò che vola la ripassa alla chiamata dopo e resta sul suo piano.
- **Per ciò che vola**: una `cast` a tick, lunga quanto vola in quel tick, con il `tag` di chi si può colpire; si parte dal mezzo del corpo, perché un passo più in là può essere già oltre il muro.
  L'esempio è il fucile di T183 (`tests/espressivita/moduli/mech.fucile`); nel browser, `lab/banco/mira/`.
- **I tetti**: 32 caselle a linea, 1 024 caselle a tick per modulo (`sight.tiles`), poi non si vede niente e il modulo ha il guasto `module:<id>:sight`. Una linea costa 33-70 µs da Lua; la
  stessa camminata con `world.free` 200-680 (`lab/scripts/linea-di-vista.ts`).
- **In molti** → [`multigiocatore.md`](multigiocatore.md); la sicurezza è V-074.

### I suoni e gli effetti

Ciò che un modulo fa sentire e vedere per un momento (T784, [ADR-0439](../adr/0439-i-suoni-e-gli-effetti-da-lua.md); `src/kernel/cues.ts`, puro; il kernel in `soundAsked`,
`flashAsked`, `cueSaid`, `cueSeen`):

- **`world.sound(name, x, y)`** suona una volta un effetto della libreria attorno a un punto. Il nome è l'id senza `sound-effect-` (`worldSounds`); i nomi del mondo l'Ingegnere li
  ha nel suo contesto. Né un brano, né un preset del SoundLab, né i suoni del gioco (`fault`, `rollback`, `threshold`), né un programma che non ha passato il validatore
  (scritto a forza dal master, o una carta portata che non funziona).
- **`world.flash(kind, x, y, {color=, size=, seconds=, z=})`** mostra un effetto di `LUA_FLASHES` (`spark`, `smoke`, `dust`, `splash`, `glow`, `shake`); oltre il massimo è il massimo
  (`flashOf`). `z` è quella di `world.cast`: una scintilla dove il colpo si è fermato è `world.flash("spark", hit.x, hit.y, {z = hit.z})`.
- **La risposta** è `true`, o `false` e il perché (`CUE_REASONS`). Lontano da tutti (24 caselle) è `true` e non parte niente.
- **Che cosa succede**: il kernel dice `world:cue` sul suo bus; la pagina, da soli, e la sessione, in molti, lo sentono lì. Non resta in nessun file.
- **Che cosa si sente e si vede** lo decide `Kernel.cueSeen` per chi guarda: niente con la corona (regola 8), niente oltre 24 caselle, e in un secondo al più tre fra bagliori forti e
  scosse (`StrongLights`), qualunque cosa chieda un modulo o dica un server.
- Il suono, → [`suono.md`](suono.md); il disegno, → [`mondo3d.md`](mondo3d.md); in molti, → [`multigiocatore.md`](multigiocatore.md); la sicurezza è V-077. Nel browser, `lab/banco/effetti/`.

### Le pose e i posti

Come sta un corpo, e dove (T832, [ADR-0451](../adr/0451-le-pose-e-i-posti.md); il kernel in `postureAsked`, `seatsSeen`; il resto in [`pose.md`](pose.md)):

- **`world.posture(id, posture, {on=, seat=})`** mette un corpo in una posa (`"sit"`, `"lie"`, `"straddle"`, `"drive"`) sul posto libero più vicino di una cosa (`on`), o sul suo
  posto numero `seat`; senza `on`, per terra dov'è; `"stand"` lo alza. Dice `true`, o `false` e il perché, da un elenco chiuso (`POSTURE_REASONS`): `gone`, `none`, `taken`, `far`,
  `blocked`, `moving`, `busy`, `often`. Di un viandante, solo chi agisce, come `world.carry`: gli altri sono `busy`. Chi è già portato da qualcosa (una bestia) cambia solo come vi sta.
- **`world.seats(id)`** dà i posti di una cosa dove sono adesso, una copia, con chi c'è (`taken`).
- **`ecs.get(id, "posture")`** è una copia di come uno sta, niente per chi sta in piedi: `sys.needs` ne ricava quanto rende il riposo. `ecs.set` non la scrive.
- **L'effetto `posture`** (`{ "type": "posture", "posture": "sit" }`) vale nel manifest di un'azione e nel giudizio di «Altro…», senza una riga di Lua.
- **Un'azione col menu del kernel non si riscrive**: una sedia, una panca, un letto offrono già «Siediti» e «Sdraiati»; un'azione di modulo la cui prima parola lo dice («Siediti a tavola») fa
  prima sedere, poi la sua parte. Un posto che la forma non dice lo dice il modello con una lettera ([Le aree dei modelli](#le-aree-dei-modelli)).
- La sicurezza è V-081.

### I tetti

Una tabella sola (`LUA_LIMITS`, regola 8e): ogni primitiva nuova ci scrive i suoi, e ognuno ha il suo test in `tests/sicurezza/`. I tetti
delle funzioni di prima degli eventi stanno ancora, a parole, nella colonna «Tetti» della loro riga.

<!-- contratto:limits -->
| Tetto | Valore | Che cosa limita |
|---|---|---|
| `events.subscriptions` | 32 | the events a module listens to (`events` of its manifest) |
| `events.name` | 40 | the characters of the name of an event of a module, after `lua:` |
| `events.emits` | 32 | the events a module says or causes in a tick: beyond, they are dropped and the module has the fault `module:<id>:emit` |
| `events.pending` | 256 | the events waiting to be heard, in the whole universe: beyond, an event is dropped and the fault is `events:flood` |
| `events.fromModules` | 192 | of the events waiting, those the modules said: the rest of the room is kept for what the kernel says |
| `events.deliveries` | 64 | the deliveries of a tick (an event to a module): what is left waits for the next tick, in order |
| `events.dataSize` | 2048 | the characters of the `data` of an event written as JSON |
| `events.dataDepth` | 4 | how deep the tables of the `data` of an event go |
| `things.asks` | 8 | the `world.place` of a module in a tick, those refused too: beyond, `nil, "often"` and the module has the fault `module:<id>:place` |
| `things.minute` | 120 | the same in a minute of the world: to find that no way is closed is work also when the answer is no |
| `things.hour` | 60 | the things a module puts down with `world.place` in an hour of the world (3600 seconds) |
| `things.place` | 48 | the things the modules have put in one place |
| `things.universe` | 4000 | the things the modules have put in the whole universe |
| `things.state` | 1024 | the characters of the `state` of a thing written as JSON |
| `things.alive` | 256 | the entities a module has made with `world.spawn` and `ecs.spawn` and that are still there: beyond, nothing is made and the module has the fault `module:<id>:spawn` |
| `carried.size` | 256 | the characters of the data of one thing written as JSON: they go with it and are kept with the game |
| `carried.word` | 24 | the characters of the `word` the bag shows of it |
| `carried.writes` | 32 | the `inventory.set_data` of a module in a tick, those refused too: beyond, `false, "often"` and the module has the fault `module:<id>:data` |
| `forms.changes` | 8 | the `world.form_do` and `world.form_reset` of a module in a tick: beyond, nothing changes and the module has the fault `module:<id>:form` |
| `forms.reads` | 16 | the `world.form_actions` of a module in a tick |
| `forms.shows` | 64 | the `world.form_show` of a module in a tick |
| `forms.minute` | 240 | the changes of form the modules make in a minute of the world, in the whole universe |
| `forms.voxels` | 128000 | the voxels a change of form counts one for: a building, or a thing changed many times since it was made, counts for more (the first of a tick is always done) |
| `registries.reads` | 8 | the readings of the registries (`world.places`, `people`, `person`, `ventures`, `precincts`, `rides`) of a module in a tick: beyond, nothing comes back and the module has the fault `module:<id>:registries` |
| `registries.reach` | 5 | how far `world.places` looks from the place of its point, in places |
| `registries.places` | 121 | the places `world.places` gives |
| `registries.people` | 64 | the individuals `world.people` gives |
| `registries.ventures` | 40 | the ventures `world.ventures` gives |
| `registries.precincts` | 32 | the precincts `world.precincts` gives |
| `registries.rides` | 48 | the vehicles `world.rides` gives |
| `registries.lines` | 4 | the lines `world.chronicle` writes for a module in an hour of the world (3600 seconds) |
| `registries.text` | 160 | the characters of a line of `world.chronicle` |
| `council.open` | 2 | the tickets of a module still waiting for their answer: beyond, `council.ask` gives `nil, "open"` |
| `council.hourly` | 6 | the questions of a module in an hour of the world (3600 seconds): beyond, `nil, "hour"` |
| `council.hops` | 1 | the questions that may follow one another through their answers: one asked while an answer is heard, none from the answer of that one (`nil, "hop"`) |
| `council.payerHourly` | 12 | the questions a wanderer pays for in an hour of the world, whatever module asks them: beyond, no model is asked (`why = "budget"`) |
| `council.payerCents` | 5 | the cents of a dollar the questions a wanderer pays for may cost in an hour of the world: beyond, no model is asked |
| `council.running` | 2 | the questions of one payer the Council works at together: the others wait their turn |
| `council.waiting` | 8 | the questions of one payer waiting their turn: beyond, no model is asked |
| `council.dataSize` | 1024 | the characters of the `data` of a question written as JSON |
| `council.options` | 6 | the options of a `choose` (at least 2) |
| `council.key` | 24 | the characters of the key of an option |
| `council.option` | 120 | the characters of what an option means |
| `council.question` | 300 | the characters of the `question` of a `choose` |
| `council.about` | 400 | the characters of `about` |
| `council.line` | 280 | the characters of the line a `say` gives |
| `council.title` | 80 | the characters of the title a `write` gives |
| `council.text` | 600 | the characters of the text a `write` gives |
| `council.same` | 600 | the seconds of the world the same question of a module takes the answer it had before, without a call |
| `timers.asks` | 8 | the `world.after` of a module in a tick, those refused too: beyond, `nil, "often"` and the module has the fault `module:<id>:after` |
| `timers.minute` | 120 | the same in a minute of the world: one that asks for the next each time it is heard is no hidden `update` |
| `timers.open` | 64 | the timers of a module still waiting: beyond, `nil, "open"` |
| `timers.universe` | 512 | the timers waiting in the whole universe: beyond, `nil, "full"` |
| `timers.near` | 1 | the seconds of the world the nearest may be away: less is taken as this |
| `timers.days` | 7 | how far one may be at most, in days of the world: beyond, `nil, "seconds"` |
| `timers.dataSize` | 512 | the characters of the `data` of a timer written as JSON: they are kept with the game |
| `timers.rings` | 16 | the timers said in a tick, in the order they are due: the others at the next |
| `timers.back` | 10 | the seconds of the world a timer of before an opening waits for its `thing` to be back with its place |
| `ambient.asks` | 8 | the `world.ambient_set` of a module in a tick: beyond, they are refused and the module has the fault `module:<id>:ambient` |
| `ambient.entries` | 64 | what stands asked of the ambience in the whole universe, each a key of a region, of the land between them or of the world |
| `ambient.module` | 24 | of it, what one module may have standing |
| `ambient.days` | 7 | how long one stands at most, in days of the world: past them it is asked again |
| `ambient.tiles` | 16 | the codes of terrains in the `tiles` of a `"ground"` |
| `ambient.fade` | 2 | the seconds a change of the light or of the ground takes on screen, at least: no module makes a screen flash |
| `ambient.falling` | 1400 | the particles of what falls that a client draws at once |
| `offers.candidates` | 10 | the candidates carried in a `"life:day"` or `"ventures:day"` event (the kernel's default is always included) |
| `offers.garments` | 48 | the garment ids offered across the three zones in a `"people:dress"` event (card garments and trade matches are always included) |
| `offers.calls` | 16 | the `world.choose` calls of a module in a tick: beyond, they are refused and the module has the fault `module:<id>:choose` |
| `offers.timeout` | 15 | the seconds of the world an open offer waits for a pending `council.ask` before the kernel falls back to its default |
| `input.presses` | 4 | the presses of an action of a wanderer that wait to be heard, one a tick: those beyond are lost |
| `input.reach` | 12 | how far from their body a wanderer points, in tiles: the server cuts what is said farther |
| `input.ahead` | 3 | how far ahead of who has no cursor `input.aim` is, in tiles |
| `input.aims` | 10 | how often a second a client says where its wanderer points, and once more with each press; the server hears twice as many |
| `posture.calls` | 16 | the `world.posture` of a module in a tick: beyond, they are refused (`"often"`) and the module has the fault `module:<id>:posture` |
| `sight.reach` | 32 | how long a line of `world.los` and `world.cast` is at most, in tiles: farther, one does not see |
| `sight.tiles` | 1024 | the tiles the lines of a module cross in a tick: beyond, one sees nothing, a line stops where it starts and the module has the fault `module:<id>:sight` |
| `cues.asks` | 4 | the `world.sound` of a module in a tick, and as many `world.flash`: beyond, they are refused and the module has the fault `module:<id>:cue` |
| `cues.module` | 12 | the same in a second of the world, of those somebody is near enough to hear or see |
| `cues.universe` | 30 | the sounds of all the modules in a second of the world, and as many effects, of those somebody is near enough to hear or see |
| `cues.reach` | 24 | how far from a sound or an effect one hears or sees it, in tiles |
| `cues.update` | 16 | the sounds and the effects an update brings a client: those beyond are lost |
| `cues.voices` | 6 | the sounds of the modules a client plays at once, of the 8 it mixes: the others are the game's own |
| `cues.length` | 8 | the seconds a sound of a module is heard at most: past them it fades |
| `cues.strong` | 3 | the strong glows and the shakes a client is shown in a second, together: a glow under a tile counts for its size. The others are not shown: no module makes a screen flash |
| `cues.glows` | 6 | the glows a client draws at once |
| `cues.pieces` | 400 | the sparks, the puffs and the drops a client draws at once |
| `roads.vehicles` | 16 | the vehicles `world.net_drive` has on the roads at once, in the whole universe |
| `roads.ahead` | 4 | the ways a vehicle has ahead of it, the one it is on among them |
| `roads.points` | 64 | the points of the middle of a way of `world.net_drive` |
| `roads.way` | 256 | how long such a way is, in tiles |
| `roads.near` | 24 | how many tiles before the end of its way a vehicle is said to be near it |
| `roads.across` | 32 | how many tiles of a way, from its beginning, may be over a crossing |
| `roads.patience` | 60 | the seconds a vehicle may be asked to wait behind something |
| `roads.wait` | 900 | the seconds of the world a vehicle may be asked to wait before it takes a way |
| `roads.reach` | 54 | how far `world.net_roads` looks, in tiles |
| `roads.stretches` | 96 | the stretches of road `world.net_roads` gives |
| `libraries.uses` | 8 | the libraries a module uses (`uses` of its manifest) |
| `libraries.exports` | 24 | the functions a library gives (`exports`) |
| `libraries.doc` | 200 | the characters of what a library says of a function: `args`, `returns`, `doc`, each |
| `panels.panels` | 4 | the panels of a module |
| `panels.elements` | 24 | the elements of a panel |
| `panels.rows` | 32 | the rows of a `list` |
| `panels.row` | 120 | the characters of a row of a `list` |
| `panels.text` | 200 | the characters of a `label` and of what a `text` shows |
| `panels.line` | 80 | the characters of a line written in an `input` |
| `panels.cols` | 32 | the columns of a `grid` |
| `panels.lines` | 24 | the rows of a `grid` |
| `panels.palette` | 16 | the colours of a `grid` |
| `panels.fields` | 4096 | the characters, written as JSON, of all that the panel open to a wanderer shows: a field with no room left is not shown |
| `panels.reach` | 6 | how far from the thing a panel was opened from one may go, in tiles: beyond, it closes |
| `panels.unasked` | 6 | the panels and the containers opened to a wanderer outside their own action (in an event they caused, by a line on the carpet) in a minute of the world: beyond, they are refused |
| `panels.uses` | 10 | what a wanderer does on a panel in a second (a press, a row, a cell, a key): beyond, it goes no further than the server's door |
| `panels.written` | 4 | the lines a wanderer writes in an `input` in a second: the same |
<!-- /contratto:limits -->

### I componenti noti

Un modulo può avere componenti suoi; questi li conosce il kernel.

<!-- contratto:components -->
| Componente | Campi | Lo scrive | `ecs.set` | Che cos'è |
|---|---|---|---|---|
| `pos` | `{x, y, z}` | un modulo | mai | Where an entity is: change `x` and `y` to move a thing; `z`, the height of the feet, is the kernel's. A copy for a vehicle and for what is carried. |
| `body` | `{r}` | un modulo | sì | The half-size of a body. |
| `needs` | `{hunger, thirst, energy, health, mana, oxygen}` | un modulo | non su un viandante | From 0 to 100, changeable field by field (`ecs.get(user, "needs")`); `oxygen` only where the world counts the breath, and the kernel writes it. |
| `states` | `name → {speed, weight, light, climb, expires}` | un modulo | sì | The states of the wanderer (on horseback, with a backpack): the kernel applies speed and carrying weight; `climb` the levels a state lets one climb; `expires` 0 until taken off. |
| `light` | `{radius, lit, color, high, night}` | un modulo | sì | `high`, how many tiles over its floor it hangs (0.9 where it says none); `night: true`, the kernel writes `lit` by itself, at dusk and at dawn. |
| `fire` | `{radius}` | un modulo | sì | — |
| `ephemeral` | `{expires}` | un modulo | sì | The entity disappears at that time. |
| `shield` | `{expires, off}` | un modulo | sì | — |
| `goal` | `{x, y}` | un modulo | sì | Where an inhabitant goes. |
| `activity` | `{kind, still}` | un modulo | sì | What an inhabitant is doing. |
| `mind` | `{mode, mood}` | un modulo | sì | How an inhabitant moves (`"wander"`, `"follow"`, `"stay"`) and their mood. |
| `job` | `{id, phase, day, chunk, tasks, forks, home, square, work, venture, venture_spot, spot}` | un modulo | sì | The trade of an inhabitant, set by the kernel each phase for `sys.work`. |
| `work` | `{phase, day, venture, step, reason, fork}` | un modulo | sì | Where an inhabitant is in the day of their trade. |
| `load` | `item → count` | un modulo | sì | What an inhabitant carries for their work. |
| `structure` | `{concept, class, size, stage}` | un modulo | sì | A building as a thing of the world. |
| `player` | `{facing, load, step}` | solo il kernel | non su un viandante | A wanderer. |
| `hand` | — | solo il kernel | non su un viandante | What a wanderer holds. |
| `inventory` | `{slots, equipped}` | solo il kernel | non su un viandante | What somebody carries: read it with `lib.contents` (a place of `slots` is `{item, count}`, or `nil` when empty), change it with the functions of `inventory`. What one single thing knows of itself is not here: `inventory.data`. |
| `slots` | — | solo il kernel | non su un viandante | What sits in the panels of a wanderer: read with `ui.slot`. |
| `module` | `{id}` | solo il kernel | mai | The module an entity is of. |
| `chunk` | — | solo il kernel | mai | The place an entity belongs to. |
| `carpet` | `{strength, rate, active}` | solo il kernel | mai | The carpet. |
| `container` | `{inv, loot, filled}` | solo il kernel | mai | Made with `world.make_container` or by the `container` of the manifest, opened with `world.open`, shut with `world.lock`, read and filled with the functions of `inventory` (`inventory.list(id)`). |
| `vehicle` | `{heading, speed, turn, thrust, steer, power, anchored, helm, bumped}` | solo il kernel | mai | A copy: ask with `world.vehicle_set`. |
| `carrier` | `{by, lx, ly, lz, yaw, leave, trail, seat}` | solo il kernel | mai | What carries an entity and where on it; a copy: ask with `world.carry`. With `seat` it is on a place of `by` (a chair, a bed): `world.posture`. |
| `signal` | `{x, y, expires}` | un modulo | sì | A signal at a crossing, as `sys.signals` keeps it: what it says to who goes along `x` (east and west) and along `y` (north and south), `"go"`, `"wait"` (about to change) or `"stop"`, and `expires`, the second of the world it changes at. Who drives reads it on the nearest post: `world.net_spots(x, y, 9, "road.signal")`, `world.nearest(x, y, 9, "signal")`. |
| `spot` | `{name, about}` | solo il kernel | sì | A thing that stands along a street: its name and what one reads of it, as the list of the universe says. |
| `status` | `{text}` | un modulo | sì | What a thing is doing now, a short line under its name for who looks at it (at most 80 characters, in the language of the world): "green for who goes north", "open until evening". |
| `posture` | `{kind, up, long, yaw}` | solo il kernel | mai | How a body is when it does not just stand: `kind` is `"sit"`, `"straddle"`, `"drive"` or `"lie"`, `up` how high over the floor what it rests on is; a copy, none for who stands: ask with `world.posture`. |
| `fitted` | `{of, key, model, name, yaw, hx, hy, z, top}` | solo il kernel | mai | A piece of furniture of an interior. |
| `wreck` | `{of, vessel, water, sink, left}` | solo il kernel | mai | A wreck; a copy. |
| `climb` | — | solo il kernel | sì | A climb in progress. |
| `dive` | `{depth, up}` | solo il kernel | sì | A dive in progress. |
| `drift` | `{vx, vy}` | solo il kernel | sì | The way of a thing the wind carries. |
| `worksite` | `{title, phase, state, missing, team}` | solo il kernel | sì | The venture nearest to a wanderer, for the worksite panel. |

Il pavimento (regola 7) non lascia sostituire `pos`, `module`, `chunk`, `carpet`, `container`, `vehicle`, `carrier`, `posture`, `fitted`, `wreck`, e su un viandante `needs`, `player`, `hand`, `inventory`, `slots`.
<!-- /contratto:components -->

### Gli effetti

L'insieme chiuso da cui il Concilio sceglie per le azioni libere, le azioni imparate e gli incantesimi (`Effect`, `types.ts`).

<!-- contratto:effects -->
| Effetto | Lo applica | Che cosa fa |
|---|---|---|
| `message` | `core.effects` (Lua) | a sentence |
| `needs` | `core.effects` (Lua) | hunger, thirst, energy, health, oxygen of who acts |
| `create_item` | `core.effects` (Lua) | items appear |
| `consume` | `core.effects` (Lua) | items leave the bag |
| `destroy` | `core.effects` (Lua) | the target is gone |
| `open` | `core.effects` (Lua) | the container of the target opens |
| `container` | `core.effects` (Lua) | the target becomes a container |
| `terrain` | `core.effects` (Lua) | tiles change code |
| `relief` | il kernel | the ground is dug or raised |
| `fire` | `core.effects` (Lua) | a fire for a while |
| `light` | `core.effects` (Lua) | a light for a while |
| `shield` | `core.effects` (Lua) | a shield for a while |
| `push` | `core.effects` (Lua) | the target is pushed away |
| `summon` | `core.effects` (Lua) | an entity of a module appears |
| `bond` | il kernel | what someone becomes to the wanderer |
| `memory` | il kernel | what someone will remember |
| `birth` | il kernel | a birth |
| `state` | `core.effects` (Lua) | a state of the wanderer |
| `remove_state` | `core.effects` (Lua) | a state taken off |
| `carry` | il kernel | the wanderer goes with what they act on |
| `posture` | il kernel | the wanderer sits, lies, rides or gets up, on what they act on |
| `venture` | il kernel | a work of many starts, stops or resumes |
<!-- /contratto:effects -->

## 2. I campi del manifest

<!-- contratto:manifest -->
| Campo | Moduli | Lo controlla | Lo scrive | Che cos'è |
|---|---|---|---|---|
| `id` | tutti | `parseManifest` | kernel | The id of the module: its family, a dot, its name (`npc.fabbro`). The kernel makes it from the name a task gave. |
| `name` | tutti | `parseManifest` | `forge.concept`, `mechanic.design`, `genesis.nets`, `library.net`, `net.design`, kernel | Its name, in the language of the world. |
| `kind` | tutti | `parseManifest` | kernel | `system \| entity \| item \| player \| generator \| data \| library`; a `library` is Lua without the world, functions other modules call. |
| `version` | tutti | — | kernel | A text nobody reads yet. |
| `description` | tutti | — | `forge.concept`, `mechanic.design`, kernel | What it is, in the language of the world, for the Council: of a thing or somebody nobody reads it in the world (`glance`). |
| `glance` | entity, item, player | `glanceFault`, `mendGlance` | `forge.concept`, `mechanic.design`, `library.glance`, autore | What one sees of it in passing: one or two short sentences, at most 240 characters, the text of the label and of the bag. Not its past nor how it is used, no word of how it is drawn. Unsaid, the first sentence of the description. |
| `logic` | tutti | `validateForged` | kernel | The file of its Lua beside the manifest; the code itself is `forge.code`, `mechanic.design` or `forge.fix`. |
| `uses` | system, entity, item, player, generator, data | `usesErrors`, `validateForged` | kernel, autore | The libraries its code calls, at most 8 ids (`["lib.text"]`): each is `lib.<name>` in its code, read only and a copy of its own. The kernel writes it when the code of the Council calls one; a library that came in a bundle is for the modules of that bundle. |
| `exports` | library | `libraryErrors`, `validateForged` | `mechanic.design`, autore | The functions a library gives, at most 24: `name`, `args`, `returns`, `doc` (English), the same its code has; the Engineer reads them beside the request. |
| `order` | system | — | kernel, autore | Systems run in ascending order each tick. |
| `events` | system, entity, item, player, data | `eventErrors` | `forge.code`, `mechanic.design`, autore | The events its `on_event` listens to, at most 32: events of the kernel by their name, those of the modules as `lua:<name>`. |
| `appearance` | entity, item, player | `parseManifest` | `forge.concept`, `genesis.style`, kernel | `glyph`, `color`, `look`, `model`, `class` (including `railcar` on rails, `landcraft` on wheels), `size`. |
| `physics` | entity, item, player | `parseManifest` | `forge.physics`, kernel | `solid` (never of who walks by itself, a `persona` or a `wander`: it stops nobody, whatever it says), `radius` (of a person at most that of the wanderer), `pushable`, `mass`, `friction`, `speed`, `drift` (0-1, how the wind carries it). |
| `components` | entity, item, player, system | — | `forge.code`, kernel | The components an entity of the module is born with. |
| `singleton` | system | — | autore | The components of the one entity the kernel makes at boot (the carpet). |
| `persist` | system, player | — | autore | "component.field" entries kept across a rollback. |
| `interaction` | entity | `parseManifest` | `forge.concept` | `talk \| read \| lua`. |
| `spawn` | entity | `parseManifest` | `forge.concept` | Where and how often it appears in the places. |
| `unique` | entity | — | `forge.concept` | At most one in the loaded world. |
| `takeable` | entity | `parseManifest` | `forge.concept`, kernel | A thing one takes and puts down elsewhere. |
| `vehicle` | entity | `vehicleSpecErrors` | `forge.concept`, `forge.physics`, kernel | `medium` (`water \| land \| void \| rail`), `speed`, `accel`, `turn`, `draught`, `sail`, `toughness`, `sink`; on land `kind` (`bicycle \| motorbike \| handcart \| cart \| carriage \| car \| van \| bus`), which says how large it is and how who drives it is on it. |
| `ladder` | entity | `ladderErrors` | autore | A rung ladder: `true` or `{ reach }`. |
| `persona` | entity | `parseManifest` | `forge.concept` | The character sheet of an inhabitant. |
| `inventory` | entity | — | `forge.concept`, `content.define` | The ids of the items an inhabitant carries. |
| `item` | item | `parseManifest` | `forge.physics`, `forge.concept` | How it stands in a bag: `stackable`, `max_stack`, `weight`, `equippable`. |
| `context` | entity, item | — | `forge.concept` | Where and when it belongs in the world. |
| `lore` | entity, item | — | `forge.concept` | Its story. |
| `tags` | entity, item | — | `forge.concept` | Free tags. |
| `role` | entity | `voiceErrors` | kernel, autore | What the thing does, on a closed axis; with `weight`, how often the composer draws it. |
| `weight` | entity | `voiceErrors` | kernel, autore | Its weight among the things of its role (0-10). |
| `spot` | entity | `spotNamesErrors` | autore | The spots it is made for: of the nets (`road.lamp`), of the halls under the ground (`delve.torch`), of a race (`race.runner`). |
| `drops` | entity | — | autore | The items it leaves when an item action destroys it. |
| `origin` | tutti | — | kernel | Who made it: `genesi \| agente \| cartografo \| combinazione \| disco`, a task, `esempio` in the seed. |
| `bundle` | system, entity, item, data, library | `parseManifest` | kernel | The bundle it was written in (`mechanic.design`): the modules that say the same name entered in one commit and are withdrawn together. |
| `tiles` | generator | `parseManifest`, `terrainErrors` | `genesis.terrain`, `genesis.physics`, `genesis.cover`, `cartographer.environment`, `terrain.cover`, `physics.reshape`, `action.judge` | The terrains: code → `id`, `name`, `color`, `solid`, `layer`, `speed`, `cross`, `depth`, `cover`, `grain`, `inset`, `align`, `cut`, `windborne`, `actions`… |
| `strata` | generator | `strataErrors` | `genesis.strata` | The terrains under the ground. |
| `roof` | generator | — | `genesis.terrain` | The colour of the roofs. |
| `commonHouse` | generator | — | `genesis.style` | What the common houses of this world are like. |
| `coverByName` | generator | `parseManifest` | kernel, autore | The master's switch: no cover from the name of a terrain. |
| `fragments` | data | `parseManifest` | autore | The lines of runes found in the ground. |
| `items` | data | `validateItems` | `content.items`, `content.physics`, `content.define`, `library.renameItems`, kernel | A pack of items. |
| `currency` | data (`world.currency`, or a pack of items) | `currencyErrors` | `content.items`, `library.currency`, autore | The money of the universe, one for all of it: `unit` (its name after a number) and `one` (of a single one), `coins` (at most 8: `item` and how many units it is worth, `value`; every value a multiple of the smallest); or `barter: true` and nothing else. The Narrator writes it at the Genesis with the things of the world; the seed's stands beside its items. |
| `recipes` | data | — | `content.recipes`, `content.define`, `craft.free`, `craft.judge` | The recipes. |
| `loot` | data | — | `content.recipes`, `rune.invent` | The loot tables. |
| `layouts` | data | `validateEnvironment` | `genesis.layouts`, `genesis.strata`, `cartographer.environment`, `environment.recut` | The environments: each its program and, where it has them, `strata`, `street`, `biome`, `band`, `grid`, `air`, `role` (it is one great work, whole: `defense` a castle; the complexes build it once in its land, where a quarter has that role); in the seed `setting`, the settings it is for: a Genesis of another world does not take it. |
| `stamps` | data | `stampsErrors` | autore, `genesis.layouts`, `cartographer.environment` | The stamp shapes of the environments, a letter a role: fixed grids (`rows`), parametric houses (`house`), with the earlier generations (`at20`, `at16`) read from the bundled seed, or a drawing that follows the land of its place (`program`, the lines of a MarkovJunior program; `dug`, what one walks of it is dug in the rock; `least`, the box it has where the land is open). Of these the Cartographer writes `rows` only; a program is written by the author. |
| `themes` | data (`world.settings`) | `themesErrors` | autore | The themes of the Genesis by id: `name`, `text` (its lines), `nature`, `hydro`. The first is the seed's own. |
| `timeless` | data (`world.settings`) | `timelessErrors` | autore | The environments of the seed that belong to no age. |
| `rides` | data (`world.settings`) | `ridesErrors` | `genesis.style`, `library.props`, autore | What the people of a setting ride, by the id of its theme (`own`: a theme written by hand), the most common first: `key`, `medium`, `request` (what the Forge is asked), `words` (whole words and stems by language that recognise one by its name), `line` (`true` for the one that carries people along the main roads by the hour, at most one). The Artist writes those of its universe, whole. |
| `props` | data (`world.settings`) | `propsByThemeErrors` | autore | The outdoor things a universe's own list starts from, by the id of its theme (`own`: a theme written by hand). A thing, here as in `world/props.json`: `key`, `name` and `description` (the language of the world), `look` (the Sculptor's), `class`, `places` (`roof`, `yard`, `garden`, `lane`, `street`), `tiles` (`[width, depth, height]`, never made smaller), `weight` (1-5), `tall`, `light`. |
| `ornaments` | data (`world.settings`) | `ornamentsByThemeErrors` | autore | The signs of the houses a universe's own list starts from, by the id of its theme (`own`: a theme written by hand). A sign, here as in `world/ornaments.json`: `key`, `name` (the language of the world), `look` (the Sculptor's, with its size), `places` (`roof`, `front`, `wall`, `corner`, `foot`), `on` (`dwelling`, `public`), `weight` (1-5), `large` (only from the Large size up), `part` (the part of the library that makes it). |
| `landcraft` | data (`world.settings`) | `landcraftSaidErrors` | autore | The kinds of what goes by land (`vehicle.kind`): `words` (whole words and stems by language, by which the name of a vehicle says its kind) and `model`, the one of the library it wears until the Sculptor has made its own. |
| `furniture` | data (`world.settings`) | `furnitureErrors` | `genesis.style`, `library.props`, autore | The kinds of furniture by key, the most needed first: `uses`, `essential`, `home`, `used`, `once` (one of it in a room), `request` (without it, only recognised), `seat` (what a body does on it, what it is for first: `sit`, `lie`), `words`. The Artist writes those of its universe, whole. |
| `rooms` | data (`world.settings`) | `roomsErrors` | `genesis.style`, `library.props`, autore | What a function of a room (`use`) or a zone (`zone`) of a complex takes: `things` (kinds of `furniture`, or words; one said twice is drawn twice as often), `count`. It is what the kernel puts where the Scenografo has not (`interior.design`); the Artist writes those of its universe with its furniture, whole. |
| `whole` | data (`world.settings`) | `wholeErrors` | `genesis.style`, `library.props`, autore | Which of `rides`, `furniture`, `rooms` are this universe's own list, whole: nothing of the seed's is added to them, neither when they are read nor when the universe is opened. Without it a copy is read over the seed's, entry by entry. |
| `distributions` | data | `distributionsErrors` | `genesis.distributions`, `library.region` | The weights of the roles of a region. |
| `commons` | data | `distributionsErrors` | `genesis.distributions`, `library.region` | The commons: the free environments outside the regions. |
| `bricks` | data | `brickSetErrors` | autore, `set.brick` | A structural set: the bricks a complex is woven of, each its program in `bricks/`; its `roles` are letters of a massing: beside the rooms, the core and the open ground, a stair that winds in one bay (`i` on the ground, `I` above, `W` its top) and the passage of a gate through a building (`p`, `o` over it). |
| `under` | data | `underSetErrors` | autore | The structural set of the underground beside it; bricks with the tag `cell` (the cells of a dungeon) only under a typology whose `cellar` asks them. |
| `massings` | data | `complexErrors`, `proveMassing`, `proveWorkSteps` | autore, `genesis.massing`, `genesis.under`, `massing.write`, `genesis.works`, `library.work` | The massings of the complexes, each its program in `massings/`. Those of a great work also: `landmark` (what the houses of its universe are not: its own premises in place of those of the module), `typologies` (the ids its symbols name), `wings` (a typology → the one whose building it is a part of), `props` (`bare` the share of the places outdoors left empty, `most` how many of the same thing). |
| `typologies` | data | `complexErrors`, `proveTypology` | autore, `typology.forms`, `typology.palette`, `typology.plan`, `genesis.works`, `library.work` | What a building chooses once, before the wave: its forms, its palette, the functions and the `plan` of its storeys (`ground`, `first`, `upper`, `top`). For what encloses and defends, in a great work: `walk` (its terraces are one way, from stair to stair), `entry` (`court`: one enters from inside the gate), `parapet` (`merlons`), `relief` (voxels its walls stand out), `window` `slit`, `cellar` (the tag of the bricks under it). |
| `premises` | data | `complexErrors` | autore | What every massing of the module keeps. |
| `underPremises` | data | `complexErrors` | autore | The networks the undergrounds may dig. |
| `units` | data | `planErrors`, `delveModuleErrors` | autore, `typology.plan`, `genesis.delves`, `library.delve`, `genesis.works`, `library.work` | The kinds of unit of the plans. |
| `plans` | data | `planErrors`, `provePlan`, `judgeDelve`, `proveWorkSteps` | autore, `typology.plan`, `genesis.delves`, `library.delve`, `genesis.works`, `library.work` | The programs of the storeys, in `plans/`. |
| `quarters` | data | `quartersErrors`, `proveWorkSteps` | autore, `region.quarter`, `genesis.works`, `library.work` | The quarters of the regions: the weights of the massings, of the typologies and of the variants. One with a `role` is no quarter of houses: the great work of a land that asks that role (an environment that says it, a distribution led by it), once in it; `beside`, it stands beside what that land draws, not in its place; `land`, no promise of that role is one. |
| `workPremises` | data | `complexErrors` | autore | The roles a land of this setting may ask a great work of: `role`, `about` (what such a work is, for the Architect), `beside` and `land` as its quarter will say them. |
| `jobs` | data | `validateJobProgram` | autore, `job.program` | The trades: the program of a day, or another name of one. |
| `net` | data | `netErrors`, `proveNet` | `genesis.nets`, `library.net`, `net.design`, kernel | A kind of net of the world. `service`: the trains of a line of rails between the wards, on the ground or in the galleries under it (`under`, `deep`: there it says its `station` too): one every `every` seconds, `cars`, `stop`; `ride` names what runs there, `vehicle`/`coach` its modules. |
| `netPremises` | data | `netPremisesFieldErrors` | autore | What the nets of every setting keep. |
| `precincts` | data | `precinctErrors`, `provePrecinct`, `judgePrecinct` | `genesis.precincts`, `library.precinct`, autore | The precincts of the library: the large and special buildings of a setting. The Council's is a module `precinct.<name>` with one voice; `service` says what runs on a ring, for the module of the seed that runs it (`world.precincts`). |
| `precinctPremises` | data (`world.precincts`) | `precinctPremisesErrors` | autore | By setting, the kinds of precinct its worlds bear and how many of its own a world has (`own`): of a kind `key`, `names` (the words a region says it with), `about`, `like` (a voice of the seed), `service`. |
| `delves` | data | `delveModuleErrors`, `judgeDelve` | `genesis.delves`, `library.delve`, autore | The delves of the library: the mines and the dungeons of a setting. The Council's is a module `delve.<name>` with one voice, its kinds of unit and the program of its floors. |
| `delvePremises` | data (`world.delves`) | `delvePremisesErrors` | autore | By setting, the kinds of delve its worlds bear, as `precinctPremises`. |
| `society` | data | `societyErrors` | autore | The tables of the people of the world: words by language, life constants, house phases and roles, fork defaults and leanings, default routines. |
| `aim` | system, entity, item | `parseManifest` | kernel, autore | `true`: the module reads where a wanderer points (`input.aim`), who has it in hand, before one of its panels or at its helm says it to the server. The kernel writes it when the code reads it. |
| `ui` | system, entity, item | `cleanPanel`, `panelErrors` | `mechanic.design`, `forge.code`, autore | The panels of the module, one or a list of at most 4: `id`, `title`, `description`, `elements` (at most 24, of the kinds of the panels), `tab` (`false`: a system's that is no tab of the inventory). |
| `runes` | data | `validateNewRune` | `rune.invent` | The runes of magic, by token. |
| `spells` | data | `validateEffects` | `spell.name` | The incantations, by sequence of tokens. |
| `container` | entity | `parseManifest` | `forge.concept`, kernel | `size` and `loot`: filled the first time it is opened. |
| `actions` | entity | `parseManifest`, `validateEffects` | `forge.concept`, `action.judge` | What one can do to it from the menu: `id`, `label`, `requires`, `effects`. |
| `cases` | system | `cleanCases` | `mechanic.design` | The cases of a system: small scenes the bench runs with the real code. |

82 campi. Quelli che nessun compito del Concilio scrive, col motivo:

- `singleton`: only the modules the kernel calls by name have one
- `persist`: what lasts for a generated module is its store (`world.store_set`): the rollback of the seed's own state is not the Council's to say
- `ladder`: the kernel leans it on a face of the terrain: a thing of the seed, one kind is enough
- `spot`: the furniture of the nets is the seed's; a kind of net of the Council names the spots, not the things
- `drops`: a generated thing leaves what its code says
- `fragments`: the canon of the runes is the kernel's language: the Council invents runes of magic (`rune.invent`), not lines of code
- `themes`: the kernel reads them from the seed it is made of, before a universe exists; the theme of a world is its `prompts/theme.md`
- `timeless`: only a Genesis reads them, from the seed the kernel is made of
- `props`: a universe has its own list, `world/props.json`, which the Artist writes at the Genesis (`genesis.style`) and after (`library.props`); this is the example in the request, and what a world without one has
- `ornaments`: a universe has its own list, `world/ornaments.json`, which the Artist writes at the Genesis (`genesis.style`) and after (`library.props`); this is the example in the request, and what a world without one has
- `landcraft`: the kinds are measures of the kernel, a closed list; which words a world has for them is for its author to say, and a vehicle of the Council says its kind itself (`forge.concept`)
- `under`: the Architect writes the underground of a massing (`genesis.under`), inside the set the author gave
- `premises`: the premises are the author's: the Council writes within them (ADR-0301)
- `underPremises`: the premises are the author's: the Council writes within them (ADR-0317)
- `workPremises`: the premises are the author's: the Council writes within them (ADR-0462)
- `netPremises`: the premises are the author's: the Council writes within them (ADR-0398)
- `precinctPremises`: the premises are the author's: the Council writes within them (ADR-0454)
- `delvePremises`: the premises are the author's: the Council writes within them (ADR-0454)
- `society`: the base module of the seed gives the tables of the society per language (ADR-0425); the Council writes the people and their trades, not the tables
<!-- /contratto:manifest -->

### I testi, e chi li legge

Di una persona, di una cosa, di una regione il mondo ha più testi, e ognuno ha il suo lettore (ADR-0458). A schermo ci va solo **ciò che si vede**
(`glance`): una o due frasi, ciò che coglierebbe un passante, al più 240 caratteri, senza il passato, senza istruzioni, senza le parole di chi lo
disegna (stile, figura, modello, voxel). Lo scrive chi scrive il resto, nella stessa risposta: nessuna chiamata in più. Il controllo è
`glanceFault` (`src/kernel/glance.ts`): ciò che è lungo, che rompe la quarta parete o che parla il gergo della scultura (`craftBreak`,
`fourthwall.ts`) torna una volta a chi l'ha scritto col motivo; la seconda `mendGlance` ne tiene ciò che si può leggere. In una risposta che ne porta
molti (un pacchetto, i nuclei di una terra) torna solo insieme ad altro: una famiglia non si riscrive per una parola. **Chi non ce l'ha** (i mondi di
prima, il seme, un modulo scritto a mano) si legge con la regola locale (`glanceOf`): della descrizione la prima frase senza gergo; di un individuo
il suo `look`, che è suo e non quello per lo Scultore del suo tipo; di un luogo la riga della sua regione o del suo ambiente
(`Kernel.placeGlance`, mai scritta nel piano). Un giro li chiede una volta: `npm run genera -- <universo> --rigenera testi`. Da Lua sono in `items.def` e
`world.region_at`. A un client escono solo questi (`files.ts`, `ChunkView.glance`, `PersonShown`).

<!-- contratto:texts -->
| Testo | Chi lo legge | A schermo | Che cos'è |
|---|---|---|---|
| `look` | the Sculptor and the Artist | never | How it is made: shape, proportions, materials, colours. |
| `story` | whoever speaks, and «Esamina» | when one finds it out | What happened to it, what is told of it. |
| `description` | the Council | never | What it is and what it is for. |
| `glance` | whoever passes by | the label, the bag, the line under the name of a place | What the eye catches: one or two short sentences. |

| Di che cosa | File | `look` | `story` | `description` | `glance` | Chi scrive ciò che si vede |
|---|---|---|---|---|---|---|
| an individual | `world/people.json` | `look` | `story` | `persona` | `glance` | `npc.individuate`, `genesis.people`, `library.people`, `library.glance` |
| a kind of inhabitant | `modules/npc.*/manifest.json` | `appearance.look` | `lore` | `description` | `glance` | `forge.concept`, `library.glance`, autore |
| a thing | `modules/obj.*/manifest.json` | `appearance.look` | `lore` | `description` | `glance` | `forge.concept`, `mechanic.design`, `library.glance`, autore |
| an item | `modules/items.*/manifest.json` | `look` | — | `description` | `glance` | `content.items`, `content.define`, `library.renameItems`, `library.glance`, autore |
| a region | `world/atlas.json` | — | — | `description` | `glance` | `genesis.atlas`, `library.region`, `cartographer.environment`, `library.glance` |
| an environment | `modules/world.layouts/manifest.json` | — | — | `description` | `glance` | `genesis.layouts`, `cartographer.environment`, `library.glance` |
| an outdoor thing | `world/props.json` | `look` | — | — | `description` | `genesis.style`, `library.props`, autore |
<!-- /contratto:texts -->

## 3. I tag di MarkovJunior

I tag che il parser del gioco legge (`src/mj/model.ts`) e la sezione di prompt del seme che li insegna (sotto `prompts/agents/`).

<!-- contratto:mj -->
| Tag | Che cos'è | Lo insegna | Riservato perché |
|---|---|---|---|
| `<sequence>` | nodo | `sculptor.md`, `musician.md`, `sculptor/plan.md` | — |
| `<markov>` | nodo | `sculptor.md`, `musician.md` | — |
| `<one>` | nodo | `sculptor.md`, `musician.md`, `sculptor/plan.md` | — |
| `<all>` | nodo | `sculptor.md`, `musician.md`, `sculptor/plan.md` | — |
| `<prl>` | nodo | `sculptor.md`, `musician.md` | — |
| `<convolution>` | nodo | `sculptor.md` | — |
| `<path>` | nodo | `sculptor.md`, `sculptor/landscaper.md` | — |
| `<map>` | nodo | `sculptor.md`, `sculptor/architect.md` | — |
| `<wfc>` | nodo | `sculptor.md`, `sculptor/architect.md` | — |
| `<convchain>` | nodo | `sculptor.md`, `sculptor/architect.md` | — |
| `<pieces>` | nodo | `sculptor/architect.md` | — |
| `<import>` | nodo | `sculptor.md`, `sculptor/architect.md` | — |
| `<box>` | nodo | `sculptor.md` | — |
| `<ellipsoid>` | nodo | `sculptor.md`, `sculptor/landscaper.md` | — |
| `<cylinder>` | nodo | `sculptor.md` | — |
| `<cone>` | nodo | `sculptor.md`, `sculptor/landscaper.md` | — |
| `<line>` | nodo | `sculptor.md`, `musician.md` | — |
| `<rule>` | regola | `sculptor.md`, `musician.md`, `sculptor/plan.md` | — |
| `<in>` | regola | `sculptor.md` | — |
| `<out>` | regola | `sculptor.md` | — |
| `<field>` | regola | `sculptor.md`, `sculptor/architect.md` | — |
| `<observe>` | regola | `sculptor.md` | — |
| `<sample>` | regola | `sculptor/architect.md` | — |
| `<union>` | accanto al programma | `sculptor.md`, `sculptor/plan.md` | — |
| `<color>` | accanto al programma | `sculptor.md`, `musician.md` | — |
| `<animation>` | accanto al programma | `sculptor.md` | — |
| `<action>` | accanto al programma | `sculptor.md`, `sculptor/joiner.md` | — |
| `<worn>` | accanto al programma | `sculptor/tailor.md` | — |
| `<sound>` | suono | `musician.md` | — |
| `<tileset>` | tileset | — | the Council uses the tilesets of `models/` (`<wfc tileset>`), it writes none |
| `<tiles>` | tileset | — | the Council uses the tilesets of `models/` (`<wfc tileset>`), it writes none |
| `<tile>` | tileset | — | the Council uses the tilesets of `models/` (`<wfc tileset>`), it writes none |
| `<neighbors>` | tileset | — | the Council uses the tilesets of `models/` (`<wfc tileset>`), it writes none |
| `<neighbor>` | tileset | — | the Council uses the tilesets of `models/` (`<wfc tileset>`), it writes none |
<!-- /contratto:mj -->

### Le aree dei modelli

Una lettera della tavolozza di un modello può dire che cosa è quella parte (`<color symbol="Q" … area="seat"/>`). Le aree che il kernel legge
sono queste; ogni altro nome è dell'autore del modello (la stalla, la sala: i mobili e gli animali di un edificio ci vanno per nome). I posti
([ADR-0451](../adr/0451-le-pose-e-i-posti.md)) dove nessuna lettera li dice il kernel li ricava dalla forma (→ [`pose.md`](pose.md)).

<!-- contratto:areas -->
| Area | Di chi | Da | Che cos'è | Lo insegna |
|---|---|---|---|---|
| `area="helm"` | a vehicle | 0.10 | Where one stands to hold the helm: the wheel, the levers; on land the bar, the wheel or the reins of who drives, the handles of what one pushes. | `sculptor/coachbuilder.md` |
| `area="boarding"` | a vehicle | 0.10 | Where one climbs aboard: the ladder, the platform, the hatch. | `sculptor/coachbuilder.md` |
| `area="hold"` | a vehicle | 0.10 | Where what it carries is kept. | `sculptor/coachbuilder.md` |
| `area="seat"` | furniture, a vehicle, a thing | 0.14 | The cushion one sits on, one body for every two thirds of a tile of it; what rises behind it is its back. | `sculptor/joiner.md`, `sculptor/coachbuilder.md` |
| `area="bed"` | furniture, a vehicle, a thing | 0.14 | The mattress one lies on; the head is where it is lighter (the pillow) or where something rises (the headboard). | `sculptor/joiner.md`, `sculptor/coachbuilder.md` |
| `area="saddle"` | a vehicle, a thing | 0.14 | What one is astride of, looking at the bow. | `sculptor/coachbuilder.md` |
| `area="driver"` | a vehicle | 0.14 | The seat of who holds the controls, looking at the bow. | `sculptor/coachbuilder.md` |
<!-- /contratto:areas -->

## 4. I compiti del Concilio

«Forma» è come arriva la risposta: un JSON con uno schema in una chiamata, un testo suo (un programma MarkovJunior), una decisione
chiusa (ADR-0157). «Scrive» sono i suoi `writes`. Un compito che non scrive risponde a un client, alla memoria del kernel o dentro ciò
che scrive un altro (la revisione dell'Arbitro rimanda, non scrive).

<!-- contratto:council -->
| Compito | Agente | Manopola | Tetto | Token | Forma | Scrive |
|---|---|---|---|---|---|---|
| `genesis.bible` | Narratore | nessuna: la Genesi | — | 16000 | JSON | `world/bible.json` |
| `genesis.style` | Artista | nessuna: la Genesi | — | 16000 | JSON | `world/style.md`, `world/props.json`, `world/ornaments.json`, `modules/world.*/manifest.json`, `modules/core.player/manifest.json` |
| `genesis.terrain` | Cartografo | nessuna: la Genesi | — | 8192 | JSON | `modules/world.*/manifest.json` |
| `genesis.physics` | Fisico | nessuna: la Genesi | — | 8192 | JSON | `modules/world.*/manifest.json` |
| `genesis.cover` | Cartografo | nessuna: la Genesi | — | 8192 | JSON | `modules/world.*/manifest.json` |
| `genesis.review` | Arbitro | nessuna: la Genesi | — | 8192 | JSON | — |
| `genesis.massing` | Scultore | nessuna: la Genesi | — | 32000 | JSON | `modules/bricks.*/**` |
| `genesis.under` | Scultore | nessuna: la Genesi | — | 32000 | JSON | `modules/bricks.*/**` |
| `genesis.nets` | Cartografo | nessuna: la Genesi | — | 8192 | JSON | `modules/net.*/**` |
| `genesis.precincts` | Cartografo | nessuna: la Genesi | — | 16000 | JSON | `modules/precinct.*/**` |
| `genesis.delves` | Cartografo | nessuna: la Genesi | — | 16000 | JSON | `modules/delve.*/**` |
| `genesis.works` | Scultore | nessuna: la Genesi | — | 32000 | JSON | `modules/bricks.*/**` |
| `genesis.layouts` | Cartografo | nessuna: la Genesi | — | 64000 | JSON | `modules/world.*/manifest.json` |
| `genesis.strata` | Cartografo | nessuna: la Genesi | — | 32000 | JSON | `modules/world.*/manifest.json` |
| `genesis.atlas` | Cartografo | nessuna: la Genesi | — | 8192 | JSON | `world/atlas.json` |
| `genesis.distributions` | Cartografo | nessuna: la Genesi | — | 8192 | JSON | `modules/world.*/manifest.json`, `world/atlas.json` |
| `genesis.names` | Cartografo | nessuna: la Genesi | — | 64000 | JSON | `world/names.json` |
| `genesis.interiors` | Scenografo | nessuna: la Genesi | — | 8192 | JSON | `world/interiors.json` |
| `genesis.cast` | Narratore | nessuna: la Genesi | — | 8192 | JSON | — |
| `genesis.people` | Narratore | nessuna: la Genesi | — | 32000 | JSON | `world/people.json` |
| `library.region` | Cartografo | Luoghi nuovi (`chunks`) | `newContentsPerHour` | 8192 | JSON | `world/atlas.json`, `modules/world.*/manifest.json` |
| `library.names` | Cartografo | Luoghi nuovi (`chunks`) | `newContentsPerHour` | 16000 | JSON | `world/names.json` |
| `library.people` | Narratore | Luoghi nuovi (`chunks`) | `newContentsPerHour` | 16000 | JSON | `world/people.json` |
| `library.interiors` | Scenografo | Luoghi nuovi (`chunks`) | `newContentsPerHour` | 8192 | JSON | `world/interiors.json` |
| `library.props` | Artista | Luoghi nuovi (`chunks`) | `newContentsPerHour` | 16000 | JSON | `world/props.json`, `world/ornaments.json`, `modules/world.settings/manifest.json` |
| `library.structure` | Cartografo | Luoghi nuovi (`chunks`) | `newContentsPerHour` | 8192 | JSON | `models/index.json` |
| `library.net` | Cartografo | Luoghi nuovi (`chunks`) | `newContentsPerHour` | 8192 | JSON | `modules/net.*/**` |
| `library.precinct` | Cartografo | Luoghi nuovi (`chunks`) | `newContentsPerHour` | 16000 | JSON | `modules/precinct.*/**` |
| `library.delve` | Cartografo | Luoghi nuovi (`chunks`) | `newContentsPerHour` | 16000 | JSON | `modules/delve.*/**` |
| `library.work` | Scultore | Luoghi nuovi (`chunks`) | `newContentsPerHour` | 32000 | JSON | `modules/bricks.*/**` |
| `library.review` | Cartografo | Luoghi nuovi (`chunks`) | `newContentsPerHour` | 16000 | JSON | `models/index.json` |
| `library.repertoire` | Narratore | Luoghi nuovi (`chunks`) | `newContentsPerHour` | 16000 | JSON | `world/people.json` |
| `library.renameItems` | Narratore | Pacchetti di oggetti (`packs`) | — | 16000 | JSON | `modules/items.*/manifest.json`, `world/lexicon.json` |
| `library.glance` | Narratore | Pacchetti di oggetti (`packs`) | — | 8192 | JSON | `world/people.json`, `world/atlas.json`, `modules/items.*/manifest.json`, `modules/world.*/manifest.json`, `modules/npc.*/manifest.json`, `modules/item.*/manifest.json`, `modules/obj.*/manifest.json` |
| `library.currency` | Narratore | Pacchetti di oggetti (`packs`) | — | 8192 | JSON | `modules/world.currency/manifest.json`, `modules/items.*/manifest.json` |
| `cartographer.environment` | Cartografo | Richieste nello studio (`studio`) | — | 64000 | JSON | `modules/world.*/manifest.json`, `world/atlas.json` |
| `environment.recut` | Cartografo | Modelli nuovi (`models`) | — | 64000 | JSON | `modules/world.*/manifest.json` |
| `forge.concept` | Narratore | Cose nuove nei luoghi (`entities`) | — | 8192 | JSON | `modules/npc.*/**`, `modules/item.*/**`, `modules/obj.*/**`, `world/bible.json` |
| `forge.physics` | Fisico | Cose nuove nei luoghi (`entities`) | — | 8192 | JSON | `modules/npc.*/**`, `modules/item.*/**`, `modules/obj.*/**` |
| `forge.code` | Ingegnere | Cose nuove nei luoghi (`entities`) | — | 32000 | JSON | `modules/npc.*/**`, `modules/item.*/**`, `modules/obj.*/**` |
| `forge.review` | Arbitro | Cose nuove nei luoghi (`entities`) | — | 8192 | JSON | — |
| `forge.fix` | Ingegnere | Riparazioni del codice (`repairs`) | — | 32000 | JSON | `modules/*/*.lua`, `modules/*/manifest.json` |
| `craft.judge` | Narratore | «Altro…» e fabbricazioni libere (`actions`) | — | 8192 | JSON | `world/rules.json`, `modules/items.*/manifest.json` |
| `content.items` | Narratore | Pacchetti di oggetti (`packs`) | — | 32000 | JSON | `modules/items.*/manifest.json`, `world/lexicon.json`, `modules/world.currency/manifest.json` |
| `content.physics` | Fisico | Pacchetti di oggetti (`packs`) | — | 8192 | JSON | `modules/items.*/manifest.json` |
| `content.review` | Arbitro | Pacchetti di oggetti (`packs`) | — | 8192 | JSON | — |
| `content.recipes` | Narratore | Pacchetti di oggetti (`packs`) | — | 16000 | JSON | `modules/items.*/manifest.json` |
| `content.define` | Narratore | Cose nuove nei luoghi (`entities`) | — | 16000 | JSON | `modules/items.*/manifest.json`, `world/lexicon.json` |
| `npc.individuate` | Narratore | Individui per luogo (`people`) | — | 16000 | JSON | `world/people.json` |
| `npc.sheet` | Narratore | Individui per luogo (`people`) | — | 8192 | JSON | `world/people.json` |
| `action.judge` | Narratore | «Altro…» e fabbricazioni libere (`actions`) | — | 8192 | JSON | `world/rules.json`, `modules/*/manifest.json` |
| `craft.free` | Narratore | «Altro…» e fabbricazioni libere (`actions`) | — | 8192 | JSON | `world/rules.json`, `modules/items.*/manifest.json` |
| `spell.name` | Narratore | Incantesimi e rune nuove (`magic`) | — | 8192 | JSON | `modules/magic.*/manifest.json` |
| `rune.invent` | Narratore | Incantesimi e rune nuove (`magic`) | — | 8192 | JSON | `modules/magic.*/manifest.json`, `world/canon.md` |
| `council.session` | Arbitro | Sessioni del Concilio (`sessions`) | — | 8192 | JSON | — |
| `player.death` | Narratore | Racconto della morte (`death`) | — | 8192 | JSON | — |
| `npc.reply` | Narratore | Risposte degli individui (`words`) | — | 8192 | JSON | — |
| `npc.dialogue` | Narratore | Dialoghi tra individui (`dialogues`) | — | 8192 | JSON | — |
| `plot.weave` | Narratore | Trame (`plots`) | — | 8192 | JSON | `world/plots.json` |
| `job.program` | Narratore | Vite degli individui (`lives`) | — | 8192 | JSON | `modules/job.*/manifest.json` |
| `npc.decide` | Narratore | Vite degli individui (`lives`) | — | 8192 | JSON | — |
| `npc.choose` | Narratore | Vite degli individui (`lives`) | — | — | decisione chiusa | — |
| `npc.reflect` | Narratore | Vite degli individui (`lives`) | — | 8192 | JSON | `world/people.json` |
| `npc.life` | Narratore | Vite degli individui (`lives`) | — | 8192 | JSON | `world/people.json`, `world/life.json` |
| `venture.plan` | Narratore | Vite degli individui (`lives`) | — | 8192 | JSON | — |
| `text.examine` | Narratore | «Esamina» e «Leggi» (`looks`) | — | 8192 | JSON | `world/looks.json` |
| `text.read` | Narratore | «Esamina» e «Leggi» (`looks`) | — | 8192 | JSON | `world/looks.json` |
| `referente.coordinate` | Referente | Richieste nello studio (`studio`) | — | 8192 | JSON | `world/rules.json` |
| `agent.chat` | Referente | Richieste nello studio (`studio`) | — | 8192 | JSON | — |
| `model.sculpt` | Scultore | Modelli nuovi (`models`) | `newStructuresPerHour` | 64000 | testo | `models/*.xml`, `models/index.json` |
| `model.judge` | Artista | Revisioni dei modelli (`reviews`) | — | 8192 | JSON | — |
| `region.quarter` | Cartografo | Luoghi nuovi (`chunks`) | `newContentsPerHour` | 8192 | JSON | `modules/bricks.*/**`, `world/atlas.json` |
| `typology.forms` | Scultore | Modelli nuovi (`models`) | `newStructuresPerHour` | 32000 | JSON | `modules/bricks.*/**` |
| `typology.palette` | Artista | Modelli nuovi (`models`) | `newStructuresPerHour` | 32000 | JSON | `modules/bricks.*/**` |
| `typology.plan` | Scultore | Modelli nuovi (`models`) | `newStructuresPerHour` | 32000 | JSON | `modules/bricks.*/**` |
| `massing.write` | Scultore | Modelli nuovi (`models`) | `newStructuresPerHour` | 32000 | JSON | `modules/bricks.*/**` |
| `set.brick` | Scultore | Modelli nuovi (`models`) | `newStructuresPerHour` | 32000 | JSON | `modules/bricks.*/**` |
| `model.action` | Scultore | «Altro…» e fabbricazioni libere (`actions`) | — | 16000 | testo | `models/*.xml`, `models/index.json` |
| `model.part` | Scultore | Modelli nuovi (`models`) | — | 16000 | testo | `models/*.xml`, `models/index.json` |
| `physics.reshape` | Fisico | Richieste nello studio (`studio`) | — | 8192 | JSON | `modules/world.*/manifest.json` |
| `net.design` | Cartografo | Richieste nello studio (`studio`) | — | 8192 | JSON | `modules/net.*/**` |
| `terrain.cover` | Cartografo | Richieste nello studio (`studio`) | — | 8192 | JSON | `modules/world.*/manifest.json` |
| `physics.automaton` | Fisico | Richieste nello studio (`studio`) | — | 8192 | JSON | — |
| `mechanic.design` | Ingegnere | Richieste nello studio (`studio`) | — | 32000 | JSON, a turni dove il livello lo dice | `modules/mech.*/**`, `modules/lib.*/**`, `modules/item.*/**`, `modules/obj.*/**`, `modules/items.*/manifest.json` |
| `review.fourthwall` | Arbitro | Sessioni del Concilio (`sessions`) | — | 8192 | JSON | — |
| `sound.compose` | Musicista | Brani nuovi (`pieces`) | — | 16000 | JSON | `models/*.xml`, `models/index.json` |
| `interior.design` | Scenografo | Interni degli edifici (`interiors`) | — | 8192 | JSON | `models/index.json` |
| `model.reuse` | Scultore | Modelli nuovi (`models`) | — | — | decisione chiusa | `models/*.xml`, `models/index.json` |
| `text.fourthwall` | Arbitro | Sessioni del Concilio (`sessions`) | — | — | decisione chiusa | — |
| `text.guard` | Arbitro | Risposte degli individui (`words`) | — | — | decisione chiusa | — |
| `items.earthNames` | Arbitro | Pacchetti di oggetti (`packs`) | — | — | decisione chiusa | — |
| `lua.choose` | Narratore | Richieste dei moduli (`scripts`) | — | — | decisione chiusa | — |
| `lua.say` | Narratore | Richieste dei moduli (`scripts`) | — | 8192 | JSON | — |
| `lua.write` | Narratore | Richieste dei moduli (`scripts`) | — | 8192 | JSON | — |

94 compiti: 84 rispondono con un JSON, 3 con un testo loro, 6 sono decisioni chiuse, 1 lavora anche a turni; 73 scrivono nell'universo.
<!-- /contratto:council -->

## Gli scollamenti dello studio: che fine hanno fatto

Lo studio ne aveva contati 14 aperti e 8 dichiarati (§ 2.2). Costruendo il registro ne sono usciti altri sei.

| Scollamento | Fine |
|---|---|
| `world.free_real` fuori dal prompt dell'Ingegnere | **dichiarato nel registro**: è per i moduli `core.*` (`for: 'core'`). È il passo del viandante nello spazio vero, e solo `core.movement` lo chiama: ogni altro modulo chiede `world.free` |
| `precincts`, `delves` senza un compito che li scriva | **chiuso** (ADR-0454): `genesis.precincts`, `genesis.delves`, `library.precinct`, `library.delve`; dichiarate restano le premesse, dell'autore |
| `role` dei quartieri, `typologies`, `wings` e `props` delle masse, `walk`, `entry`, `parapet`, `relief`, `cellar` delle tipologie senza un compito (ADR-0452) | **chiuso** (ADR-0462): `genesis.works`, `library.work`; dichiarate restano le premesse, `workPremises` |
| `persist` senza un compito | **dichiarato**: ciò che dura per un modulo generato è il suo magazzino |
| `review.fourthwall` del Narratore nel censimento, chiesto dall'Arbitro | **chiuso**: nel censimento è dell'Arbitro |
| 4 hook e 5 campi mancanti nel nucleo | **chiusi**: le due sezioni non sono più nel nucleo, la tabella è generata |
| i 5 tag dei tileset senza prompt | **dichiarati** nel registro (`reserved`) |
| `underPremises`, `netPremises` senza un compito | **dichiarati** (`why`): le premesse sono dell'autore |
| `review.fourthwall` senza risposta dei modelli locali | **dichiarato** nel test |
| `jobs` e `quarters` scritti e letti, ma non in `Manifest` | **chiusi**: sono nel tipo e nel registro |
| `prompts` in `Manifest`, che nessuno legge né scrive | **chiuso**: tolto |
| un hook riceveva al più 4 argomenti, e `apply(target, user, effect, x, y)` ne passa 5: la `y` di un effetto su una casella si perdeva | **chiuso**: il preludio ne passa 5 (`HOOK_ARGS`), il test conta gli argomenti di ogni chiamata |
| i 5 tag delle forme (`<box>`, `<ellipsoid>`, `<cylinder>`, `<cone>`, `<line>`) fuori dalla matrice | **chiusi**: sono nel registro, insegnati |
| `items.citati` e `npc.birth` passati a `commitContent` senza essere compiti | **dichiarati** nel test: sono il nome con cui si firmano le carte |
| `agent.chat` del Referente nel censimento, chiesto con l'agente con cui il viandante parla | resta: l'agente lì è una variabile, il test confronta solo gli agenti scritti nel codice |

## Che cosa resta fuori

- **Che cosa un modulo ha fatto davvero** non lo dice nessuna riga: il collaudo prova che ogni funzione risponde entro la sua promessa
  su un mondo vero, non che ogni suo caso è coperto.
- **I campi annidati** (di `tiles`, di `vehicle`, di `layouts`) hanno una riga sola, quella del campo che li contiene: i loro
  controlli stanno nel validatore, i loro nomi qui sotto, a mano.
- **Il modello di ogni compito** (quale modello risponde) non è nel censimento: lo decidono `universe.json → ai` e la lobby.
- **I tetti delle funzioni di prima** stanno ancora nella riga della loro funzione, a parole: la tabella dei limiti (`LUA_LIMITS`) è nata con gli eventi, e ogni primitiva nuova ci scrive i suoi.

## Per esteso, a mano

Ciò che il nucleo diceva dei campi e dell'API prima del registro, tenuto qui per i rimandi agli ADR. **Fanno fede le tabelle**: questo
testo lo aggiorna chi tocca il campo, e nessun test lo tiene.

### I campi di un manifest

`id`, `name`, `kind` (`system | entity | item | player | generator | data`), `logic`, `order`, `events` (gli eventi che il suo `on_event` ascolta, al più 32: quelli del kernel col loro nome, quelli dei moduli come `lua:<nome>`, ADR-0421),
`appearance` (`glyph`, `color`, `look`, `model`, `class` — `railcar` su rotaia, ADR-0420, `landcraft` su terra, ADR-0453 —, `size`), `physics`
(`solid`, `radius`, `pushable`, `mass`, `friction`, `speed`, `drift` 0-1, la deriva al vento, ADR-0294), `components`, `singleton`, `persist`,
`interaction` (`talk | read | lua`), `actions` (`id`, `label`, `requires`, `effects`), `container` (`size`, `loot`),
`ui` (pannello: `title`, `elements`), `spawn`, `persona`, `unique`, `takeable` (si prende e si sposta, ADR-0168), `vehicle` (`medium` `water|land|void|rail`, `speed`, `accel`, `turn`, `draught` `shallow|deep`, ADR-0227; `sail` 0-1 sull'acqua, la spinta dal vento, ADR-0255; `toughness` 0,25-4 e `sink` 2-30 s, lo scafo e l'affondare, ADR-0333), `ladder` (`true` o `{ reach }`, ADR-0305), `net` (un tipo di rete, ADR-0390; `service.ride`, `service.vehicle`/`coach`, ADR-0420), `inventory` (id di oggetti), `item`, `context`, `lore`, `tags`, `role` e `weight` (il ruolo su un asse chiuso e il peso fra le cose del ruolo, anche nell'indice dei modelli, ADR-0345), `spot` (i posti, ADR-0399), `drops`,
`origin`; generatori: `tiles` (`id` interno dal contratto 0.2, `name` nella lingua del mondo, `color`, `solid`, `layer`, `indoor`, `speed`, `model`, `actions`, `ripens`; dal contratto 0.10 `cross` `walk|swim|none`, e dove si nuota `depth` `shallow|deep|reef` (la secca, ADR-0230) e `fatigue`; `air`, ADR-0224; `grain` (le macchie del suolo, ADR-0267), `cover` (la copertura, ADR-0269; solo aspetto, → `mondo3d.md`); `name` e `look` di un tipo ancora da scolpire, ADR-0275; `inset` (il rientro della cima, ADR-0271), `align` (i bracci verso i vicini, ADR-0280), solo aspetto; `cut` 1-2, i livelli che scende dove il layout lo scrive, un dislivello vero entro il gradino, solo il suolo che si cammina, mai `g`, nei piani col segno `cuts`, ADR-0284; `windborne`, ciò che il vento ne stacca, particelle o cose con la deriva, ADR-0294 → `automi.md`),
`roof`, `commonHouse`, `strata` (i terreni sotto il suolo, `layer: 'stratum'`, ADR-0091), `coverByName` (`false`: niente copertura dal nome per i terreni che non la dicono, l'interruttore del master, ADR-0275); dati: `items` (anche `model`, `look`, `container`, `actions`, `slot`, `bonus`, effetti `mana`, `decoration`, da tenere, ADR-0251), `recipes`, `loot`, `bricks` (il set strutturale: le lettere, i tasselli coi ruoli della massa, i `tags`, i `props` e il `program` in `bricks/<nome>.xml`, ADR-0295; `storey`, l'altezza dei piani dei suoi complessi, ADR-0297), `under` accanto (il set del sottosuolo, `layer: "under"`, i programmi in `under/`, ADR-0306; `underPremises`, le reti che i suoi sottosuoli scavano e la quota delle cantine, ADR-0317), `massings` e `typologies` accanto (le masse dei complessi coi programmi in `massings/`, ciò che un edificio sceglie, ADR-0297; `typologies[].massings`, le masse che una tipologia del Concilio veste; `massings[].landmark`, la torre a sé, ADR-0313; `premises.storeyShares`, le quote dei piani, `premises.attic`, gli attici (ADR-0395), e `typologies[].storeys`, ADR-0365; gli ornamenti e `palette.glass`, solo aspetto, ADR-0318), `units` e `plans` (tipi di unità coi minimi e programmi dei piani in `plans/`, `typologies[].plan`, ADR-0386), `quarters` (i quartieri delle regioni: i pesi delle masse, delle tipologie e delle varianti dei vani, `bricks[].variantOf`, ADR-0302), `layouts` (ognuno col suo `program` e, facoltativi, `strata`, il programma degli strati, ADR-0249, `street` `{ width, sidewalk }`, le strade larghe, ADR-0271, `biome`, i biomi della bozza su cui sta, ADR-0345, `band`, la fascia, ADR-0384, `grid`, le vie, ADR-0396), `distributions` e `commons` (i pesi dei ruoli di una regione, `region.distribution`, e le terre comuni a contrade, ADR-0345), `fragments`, `runes`, `spells`, `jobs` (ADR-0140), `precincts` (gli impianti, ADR-0402), `delves` (gli ipogei, coi loro `units` e `plans`, ADR-0406).

I cataloghi delle ambientazioni (`themes`, `timeless`, `rides`, `props`, `ornaments`, `furniture`, `rooms`, ADR-0443) stanno solo nel modulo dati `world.settings`: ovunque altrove il
validatore li rifiuta (→ [`concilio.md`](concilio.md)). `props` è solo il punto di partenza: l'elenco di un universo è `world/props.json`, una voce per arredo nella stessa forma,
scritto da `genesis.style` e `library.props` e controllato da `worldPropsFileErrors` (ADR-0450). Lo stesso `ornaments`: l'elenco di un universo è `world/ornaments.json`, scritto dagli stessi due compiti e controllato da
`worldOrnamentsFileErrors` (ADR-0459). `rides`, `furniture` e `rooms` invece un universo li ha lì, scritti dagli stessi due compiti: `whole` dice quali sono interi, e a quelli niente del seme si aggiunge (ADR-0460).

### L'API Lua

`ecs.each/get/set/spawn/destroy/first`; `world.free/free_real/tile/speed_at/spawn/player/player_pos/wanderers/path/find_tile/act/
nearest/has_tag/break_entity/say/speak/set_tile/open/make_container/store_get/store_set` (il magazzino del modulo, ADR-0138; ciò che dà è una copia, una lista vuota torna una lista, ADR-0435), `world.places/people/person/ventures` (i registri del mondo per elenchi di campi, anche dove nessuno è, copie), `world.chronicle(name, text)` (una riga di cronaca), `world.draw(key, a, b)` (il caso dell'universo), `world.knob(name)` (una manopola della lobby; ADR-0422), `world.nature()` (la natura del mondo, una copia, ADR-0224; `climates` dove il mondo ne restringe, ADR-0261), `world.region_at(x, y)` (la regione del luogo e l'isola sotto la casella) e `world.islands(x, y, r)` (le isole vicine col loro nome; ADR-0229, copie), `world.air_at(x, y)` (se vi si respira, ADR-0238), `world.stratum_at(x, y, depth)` (lo strato sotto la casella a `depth` caselle, una copia, ADR-0253), `world.border/net_at/net_near/net_route/net_spots` (le reti dei luoghi caricati, copie), `world.net_ask(net, da, a)` (una tratta chiesta, tenuta), `world.net_ride(id, via)` (portato lungo una via; ADR-0398), `world.hydro_at(x, y)` (l'idrografia della casella, copia `{kind, level}` o nil, ADR-0376), `world.cover_at(x, y)` (le istanze di copertura della casella, copie `{model, n, x, y}`, ADR-0269), `world.uncover(x, y, module, model?, n?)` (un'istanza di copertura diventa un'entità del modulo nel suo punto col suo aspetto, scritta nel piano, ADR-0269), `world.field(id, x, y)` (campione di un automa cellulare: copia di un vettore o numero, ADR-0254), `world.field_add(id, x, y, amount, amount_y?)` (sorgente o pozzo su eventi entro i tetti per chiamata e per tick, NaN ignorato, V-048, ADR-0254), `world.wind(x, y)` (il vento del mondo lì, una copia `{vx, vy, speed}` nelle unità del mondo, 1 il dominante più forte; nil senza vento, ADR-0255), `world.vehicle(id)` (un veicolo, una copia), `world.vehicle_set(id, {thrust, steer, power, anchored, helm})` (ciò che gli si chiede, entro i limiti, mai dove sta) `world.vehicle_of(id)` (il veicolo su cui sta un'entità; ADR-0227) e `world.vehicle_damage(id, amount)` (un colpo allo scafo, diviso per la robustezza; quanto resta, o nil; a 0 il relitto, ADR-0333), `world.carry(id, by, {lx, ly, lz, yaw, leave, trail})` (`id` portato da `by` nel punto del suo riferimento; il kernel controlla e porta; in molti solo il viandante che agisce), `world.release(id)`, `world.carrier(id)` (una copia) e `world.carrying(id)` (ADR-0298), `world.venture/venture_bring` (il passo dell'impresa e ciò che le si porta, ADR-0147; `impresa/impresa_porta` fino al contratto 0.4); `world.choose(offer, choice)` (risponde a un'offerta di `life:day`, `ventures:day`, `people:fork`, `people:dress`, ADR-0429, ADR-0431); `inventory.add/remove/count/equipped`; `items.find/def/bonus`; `ui.slot`;
`input.held(azione, id?)` (i tasti di ogni viandante, ADR-0139); `bus.emit(nome, dati)` (risponde `true` o `false`; chi ascolta `lua:<nome>` lo sente al tick dopo, ADR-0421); `log`; `hash`; `math string table utf8 pairs pcall…` (`math.random` seminato dal kernel, ADR-0055).
Hook: `update(dt)` (sistemi), `generate_chunk`, `on_spawn(id)`, `on_interact(id, user)`,
`on_act(id, user, action)`, `on_use(user, item)`, `on_action(user, target, item)`, `on_slot(user, slot, item, panel)`, `on_ui(user, azione)`, `on_return(luogo, trascorso)` (un luogo lasciato torna, ADR-0149), `on_event(name, data)` (un evento che il modulo ascolta, al tick dopo, con `data` tabella piana, ADR-0421); `core.items.use(user, item)`;
`core.effects.apply(target, user, effect, x, y)`. Componenti noti (in inglese dal contratto 0.5, ADR-0163; `fino` è `expires`, non `until`, parola riservata di Lua):
`light {radius, lit, color}`, `fire {radius}`, `ephemeral {expires}` (sparisce a tempo), `needs {hunger, thirst, energy, health, mana, oxygen}` (`oxygen` solo dove il mondo conta il respiro, scritto dal kernel, ADR-0238), `shield {expires, off}`, `goal {x, y}` (dove va un NPC),
`activity {kind, still}`, `states` (del viandante, ogni stato `{speed, weight, light, climb, expires}`; `climb` i livelli che lascia arrampicare, ADR-0252), `climb` (l'arrampicata in corso, solo il kernel), `dive {depth, up}` (l'immersione in corso, solo il kernel, ADR-0323), `job`, `work`, `load`, `structure {concept, class, size, stage}`, `vehicle {heading, speed, turn, thrust, steer, power, anchored, helm, bumped}` (solo il kernel lo scrive; Lua lo legge come copia, ADR-0227), `fitted {of, key, model, name, yaw, hx, hy, z, top}` (un mobile di un interno, la cosa accanto ai voxel dell'edificio; solo il kernel lo scrive, ADR-0272), `drift {vx, vy}` (la via di una cosa che il vento porta; solo il kernel lo scrive, ADR-0294), `wreck {of, vessel, water, sink, left}` (un relitto; solo il kernel, ADR-0333), `carrier {by, lx, ly, lz, yaw, leave, trail}` (ciò che porta un'entità e dove su di lui; solo il kernel lo scrive, Lua lo chiede con `world.carry`, ADR-0298).
`bus.emit("death", {hunger, thirst})` da `sys.needs` chiude la sessione.
