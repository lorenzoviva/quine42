# ADR-0432 — Il servizio degli impianti nel seme (il pilota)

Data: 2026-12-24 · Stato: accettato · Riferimenti: ADR-0398 (primitive reti per Lua), ADR-0402 (gli impianti), ADR-0415 (prima nel seme, poi nel kernel), ADR-0417 (il Contratto vivente), ADR-0421 (eventi in ascolto), ADR-0422 (registri e sorteggi da Lua), ADR-0423 (moduli di base), ADR-0427 (`world.day`), studio `docs/design/confine-kernel-universo.md` § 3.3 e § 6, T781

## Contesto

`serviceTick` in `src/kernel/kernel.ts` (insieme a `precinctPath`, `pathsRead`, `servicePoints` e `SERVICE_TINTS` in `src/kernel/precinct.ts` e al componente `service` in `ENTITY_PARTS` e `src/render/entities.ts`) era l'esempio negativo citato in ADR-0415: logica di dominio di un singolo impianto (i cavalli che corrono in pista nell'ippodromo di `aurora`, le loro corsie, i giri, le tinte e il ritmo delle corse) cablata nel kernel. Un universo che volesse corse diverse, un'altra pista o altri corridori non poteva cambiare quel servizio senza toccare il kernel; inoltre `serviceTick` girava a ogni tick anche fra una corsa e l'altra (82 µs/tick a vuoto, 138 µs/tick in corsa).

Spostarlo nel seme come pilota della norma (ADR-0415) ha collaudato le primitive reali delle reti (`world.net_at`, `world.net_near`, `world.net_route`, `world.net_ride`), gli eventi (`place:loaded`, `place:left`, `day:phase`, `net:arrived`, `net:left`) e i moduli di base (`upgradeFromSeed`, `seedDrift`) su un meccanismo vero, da soli, in multigiocatore e su una copia di un universo già nato (`aurora`).

## Decisione

1. **Le sedi interne degli impianti nelle primitive delle reti (`src/kernel/kernel.ts`, `src/kernel/netlua.ts`)**:
   - `placeSeatOf(ch)` ora include `ch.plan.precinct` (`markField`, usando `NO_SIGN` se il luogo non ha `plan.nets`) ed è messo in cache per `ChunkPlan` prima di leggere il piano; `netWayAt` legge direttamente i layer della sede senza allocare copie per casella. Così `world.net_at`, `world.net_near`, `world.net_route` e `world.net_ride` vedono le sedi interne degli impianti (`precinct.<id>.<anello>`) anche in universi senza tipi di rete.
   - `routeOn` (`src/kernel/netlua.ts`) centra i gomiti a 90° di una via trovata su fasce larghe (`centerRoute`), mantenendo lunghezza minima, estremi, 4-connessione e gradino `STEP` senza costi sulle ricerche fallite.
2. **Estensione generale di `world.net_ride(who, via, opts?)` (K5 primitiva)**:
   - Terzo parametro facoltativo `{ speed, laps, lane }` senza nomi di dominio, validato da `readRideOptions` in `src/kernel/netlua.ts` entro nuovi tetti in `NET_LUA`: `speed` in `(0, maxSpeed = 12]` caselle/s (predefinito `NET_LUA.speed = 6`), `laps` intero in `[1, maxLaps = 12]` (solo su vie chiuse `isClosedWay`, con il ricongiungimento controllato entro `STEP`), `lane` in `[-maxLane, maxLane]` con `maxLane = 3` caselle (offset lungo la normale liscia `rideTarget`; ogni punto spostato deve cadere su una casella camminabile della rete entro `STEP`, verificato sia all'avvio in `netRide` sia a ogni passo in `rideTick`). Chiavi sconosciute e tipi errati vengono rifiutati; i valori finiti oltre i tetti scrivono un `gap` in `world/shortfalls.json`.
   - `applyFiles(..., { reset: true })` svuota `rides`. La riga di `world.net_ride` è aggiornata nel Contratto (`src/kernel/contract.ts`), in `Host` (`src/kernel/sandbox.ts`), in `prelude.lua` e nella superficie V-060 (`docs/sicurezza/registro.md`, `tests/sicurezza/reti-lua.test.ts`).
3. **Modulo di base del seme `universe/modules/world.precinct-service/`**:
   - `kind: "data"`, `logic: "logic.lua"`, `order: 85`, `events: ["place:loaded", "place:left", "day:phase", "net:arrived", "net:left"]`, senza `origin` (modulo di base per ADR-0423: arriva agli universi esistenti tramite `upgradeFromSeed` anche se hanno riscritto `world.precincts/manifest.json`, e se manca produce il guasto `seed:world.precinct-service`).
   - **Zero lavoro Lua a tick**: nessun `update(dt)`. Su `place:loaded` scopre l'anello chiuso di `precinct.ippodromo.1` con `world.net_near`, `world.net_at` e 4 chiamate `world.net_route` (`S → W → N → E → S`), sceglie per ciascuno dei 4 corridori (`npc.cavallo`) il passo con `world.draw`, la corsia verificata sulla fascia di sabbia, la tinta e il punto della corsa dall'ora della fase corrente (`world.day()`), poi li lancia con `world.net_ride(id, pts, { speed, laps, lane })`. Su una ricarica a metà corsa riprende dal punto dell'ora e completa i giri restanti al primo `net:arrived`; al cambio di fase (`day:phase`) rilancia la corsa; su `place:left` rimuove i corridori quando l'anello non è più tutto caricato (`world.release` + `ecs.destroy`).
   - Tutto lo stato vive nel componente privato `track_runner` (regola 4, mai esposto in `ENTITY_PARTS`); l'animazione delle zampe in `src/render/entities.ts` usa `activity.kind === 'run'` (già in `ENTITY_PARTS`), senza bisogno di un componente `service`.
4. **Rimozione del dominio dal kernel e compatibilità sul disco**:
   - Rimossi da `src/kernel/kernel.ts` `serviceTick`, `precinctPath` e `pathsRead`; rimossi da `src/kernel/precinct.ts` `SERVICE_TINTS`, `servicePoints` e `PRECINCT_SALTS.service`; rimosso `service` da `ENTITY_PARTS` (`src/session/protocol.ts`), da `src/render/entities.ts` e dalla voce `ippodromo` di `universe/modules/world.precincts/manifest.json`.
   - `PrecinctSpec.service` e il suo validatore (`precinctErrors`) restano letti in `src/kernel/precinct.ts` per compatibilità con gli universi già nati che avevano salvato o riscritto quella voce sul disco.

## Conseguenze

- **Prestazioni**: il costo della corsa scende da `serviceTick` **137,9 µs/tick** a `rideTick` **87,9 µs/tick** (tick intero ~2,89 → ~2,19 ms) con **0 µs/tick** in Lua; fra due corse scende da **82,1 µs/tick** a **0,12 µs/tick** (tick intero ~2,72 → ~1,91 ms).
- **Multigiocatore**: il server muove i corridori con `rideTick` e gli specchi ricevono `pos`, `form` e `activity: run`; nessun componente privato esce ai client, nessun doppione con due viandanti o al ricaricamento del luogo.
- **Universi già nati**: provato su una copia di `aurora` (`0.13.39` migrata a `0.14`) e su un universo con `world.precincts/manifest.json` riscritto con la vecchia voce `service`: i 4 corridori compiono 2 giri completi attraverso tutti gli 8 luoghi della pista senza mai uscire dalla sabbia (`offSand = 0`, 0 guasti).
- **Contratto**: le 7 primitive ora chiamate dal seme (`world.net_at`, `net_near`, `net_route`, `net_ride`, `world.day`, `world.draw`, `world.release`) escono dalle prove fittizie in `tests/contratto/` (regola 9).
- **Confine**: `kernel (K5 primitiva: world.net_route non leggeva le sedi d'impianto e world.net_ride mancava di velocità, giri e corsia) → esposto: world.net_ride (speed, laps, lane), world.net_route (sedi d'impianto); servizio nel seme (world.precinct-service)`. Il contratto non si rompe, sale la `Z` (`0.14.50`).

## Alternative scartate

- **Un sistema Lua con `update(dt)`**: avrebbe pagato attraversamenti Lua→kernel a ogni tick per 4 corridori (contro il modello a eventi di ADR-0421) e aggiunto un sistema alla catena della Sala sistemi.
- **Passare la pista pronta dal kernel via nuovo evento o primitiva dedicata agli impianti**: avrebbe introdotto una primitiva di dominio invece di far funzionare le primitive generali `world.net_*` sulle sedi interne già presenti nei piani.
