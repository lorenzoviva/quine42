# ADR-0431 — Gli abiti e la via del seme dei bivi in Lua

Data: 2026-12-24 · Stato: accettato · Riferimenti: ADR-0140 (mestieri), ADR-0166 (`src/kernel/npc/`), ADR-0181 (abiti degli individui), ADR-0341 (bivi e tratti), ADR-0415 (prima nel seme, poi nel kernel), ADR-0417 (il Contratto vivente), ADR-0421 (eventi in ascolto), ADR-0423 (moduli di base), ADR-0425 (`world.society`), ADR-0429 (politica del giorno), studio `docs/design/confine-kernel-universo.md` § 6.4 passo 2, T791

## Contesto

Dopo aver portato le tabelle della società nei dati (`world.society`, ADR-0425) e la politica giornaliera di calendario e imprese nel seme (`world.calendar`, ADR-0429), restavano in TypeScript due scelte puramente di politica della gente:

1. **Gli abiti per mestiere** (`src/kernel/npc/outfits.ts`): quale capo del mondo veste testa, busto e schiena di un individuo per il suo mestiere quando la scheda di `npc.individuate` lascia scoperte le zone.
2. **La via del seme dei bivi** (`src/kernel/npc/forks.ts`, `seedFork` e le inclinazioni sui tratti): quale opzione fattibile prende un individuo quando un compito fallisce per mancanza di un oggetto, via chiusa o deposito pieno, sia quando il mondo decide senza modelli (`lives: 0`, lontano dai viandanti, offline, oltre il ritmo) sia come pavimento della via dei modelli (`npc.decide`, `npc.choose`).

Inoltre `forkKind` (la traduzione dell'esito `failed:*` di `sys.work` nel tipo di bivio `missing:<oggetto>` / `blocked` / `full`) era duplicato fra `src/kernel/npc/jobs.ts` e `universe/modules/sys.work/logic.lua`.

Allo stesso tempo, il calcolo delle opzioni fattibili e dei capi ammessi per zona, la validazione di ogni scelta, l'applicazione dell'inventario (`dressInventory`) e dei compiti (`forkTasks`), la via dei modelli (`npc.decide` e `npc.choose`) e il ripiego sicuro restano del kernel (K1 autorità e K5 primitiva).

## Decisione

1. **Allargamento della primitiva di ritorno da `world.day_choose` a `world.choose(offer, choice)` (in continuità con ADR-0429, che resta invariato come storia)**:
   - Un'unica primitiva nel registro (`LUA_PRIMITIVES`, `section: 'people'`, `host: ['choose']`), nel preludio (`prelude.lua`), in `Host.choose` (`sandbox.ts`) e nel kernel (`Kernel.chooseAsked` → `Npc.chooseOffer`), che risponde a tutti e quattro gli eventi di politica della gente: `life:day`, `ventures:day`, `people:fork` e `people:dress`.
   - `LUA_LIMITS.calendar` si allarga a `LUA_LIMITS.offers` (`candidates: 10`, `garments: 48`, `calls: 16`, `timeout: 15`), e il guasto di raffica diventa `module:<id>:choose` (con voce `gap` su `world.choose`). Portando gli eventi del kernel a 25, `LUA_LIMITS.events.subscriptions` sale da 24 a 32 (entro il tetto di V-065).
   - Nel preludio `world.choose` conta le chiavi di una tabella Lua prima del passaggio in `Crossing` (che taglia le chiavi di `Object.prototype` come `__proto__` e `constructor`), così `Kernel.chooseAsked` rifiuta come `'choice'` ogni tabella a cui il confine ha tagliato chiavi (anche mista o con sole chiavi prototipo, invece di scambiarla per `{}` vuoto).
2. **Due eventi nuovi del kernel (`LUA_EVENTS`) e `description` in `items.def(id)`**:
   - `people:dress`: emesso in modo sincrono (`EventQueue.takeOffer` + `Kernel.deliverOfferNow`) quando `People.chooseOutfitFor` veste un individuo, con `{ offer, who, job?, wears, zones: { head, torso, back }, time }`. `fitDressPayload` (puro, in `npc/outfits.ts`) seleziona fino a `LUA_LIMITS.offers.garments` (48) capi entro 1 900 byte dando precedenza ai `wears` e ai capi del mestiere. Per restare sotto il tetto di 2 048 byte di `EventQueue` senza rinunciare al confronto su nome, descrizione e tag, `items.def(id)` espone `description` nella tabella piana. Il kernel accetta solo capi appartenenti all'insieme `allowed[zone]` dell'offerta su zone valide (`head`, `torso`, `back`).
   - `people:fork`: emesso da `Forks.decide` dopo aver calcolato le sole opzioni fattibili e `draw = hashStr(...) / 0x100000000`, con `{ offer, who, job?, kind, item?, day, phase, step, options, traits, draw, time }` — mai ricordi, schede, `persona`, famiglia o parole di viandanti. Accetta solo un'opzione appartenente a `options` dell'offerta; supporta anche `council.ask("choose", …)` con scadenza a `LUA_LIMITS.offers.timeout` (15 s del mondo).
3. **Due moduli di base del seme (`kind: "data"`, senza `origin`, ordine 80)**:
   - `universe/modules/world.outfits/`: ascolta `people:dress`, legge nome, descrizione e tag dei capi via `items.def(id)`, ripiega gli accenti latini UTF-8, estrae le radici del mestiere (`tradeStems`) e sceglie con `hash_str(who .. "|" .. zone)` come `outfitOf`.
   - `universe/modules/world.forks/`: ascolta `people:fork`, pesa ogni opzione offerta con i tratti (`LEANING`, `MIN_WEIGHT = 0.05`) ed estrae su `data.draw * total` come `seedFork`.
   - Se uno dei due moduli manca, tace, fallisce o è rotto, vale immediatamente il ripiego del kernel (`outfitOf` / `seedFork`) e `seedFaults` segnala `seed:world.outfits` / `seed:world.forks`. Un modulo dell'universo con ordine più basso (es. `order: 20`) può sostituire abiti e regole dei bivi senza toccare il kernel.
4. **`forkKind` unico e via dei modelli preservata**:
   - `forkKind` vive una sola volta in `src/kernel/npc/jobs.ts` (idempotente su `blocked` e `full`). `universe/modules/sys.work/logic.lua` non duplica più `bivio()`/`ha_bivio()`: su qualunque fallimento `failed:*` di un programma con bivi si ferma in `work.fork`, e `Forks.decide` avanza subito il passo (`passNonFork`) senza contare un bivio quando `forkKind` o `forkFor` non trovano corrispondenza.
   - La via dei modelli (`npc.decide` di Attore/Narratore e `npc.choose` di Jev) resta nel kernel (`Forks.finishFork`) e usa la scelta del modulo Lua come proprio pavimento (o `seedFork` se il modulo non ha risposto).

## Misure e parità

- **Parità a 0 differenze sulle sei copie** (`astra`, `aurora`, `neapolis`, `orichalcum`, `sidera`, `thalassa`, registrate prima delle modifiche con `lab/scripts/societa-registra.ts`): 0 differenze su 245 abiti, 126 individui × 4 scenari di bivio, calendari a 90 giorni, imprese, fuori vista e sonda sulla giornata da 900 s.
- **Costo a bivio** (misurato in `tests/abiti-bivi-lua.test.ts` su 200 bivi dopo warmup, `people:fork → world.forks → world.choose`): ~147 µs/bivio (lo studio stimava 20–40 µs per un attraversamento semplice; la differenza è data dal doppio attraversamento WASM con tabella piana dei tratti e dalla copia/controllo `eventData` di `EventQueue`). Con il ritmo globale di al più 1 bivio ogni 20 s (`FORK_EVERY_WORLD`), il peso medio sul frame è inferiore allo 0,001%.

## Conseguenze

- `tests/vestire-individui.test.ts`, `tests/bivi-npc.test.ts`, `tests/mestieri.test.ts` e `tests/npc-talk.test.ts` restano verdi senza essere modificati.
- Un universo può vestire e far scegliere i propri abitanti con regole diverse — provato dal modulo `prova.gilda` in `tests/abiti-bivi-lua.test.ts`.
- Nessun campo nuovo esce ai client (regola 8f); le contromisure sono chiuse alla nascita come voce **V-073** (`tests/sicurezza/abiti-bivi.test.ts`).
- Confine: kernel (K1 autorità e K5 primitiva: calcolo e validazione di opzioni e capi, consegna sincrona e asincrona delle offerte, via dei modelli e ripiego sicuro) → esposto: `world.choose`, `people:fork`, `people:dress`, `LUA_LIMITS.offers`, `items.def → description`; politica nel seme (`universe/modules/world.outfits/`, `universe/modules/world.forks/`). Il contratto non si rompe, sale la `Z` (`0.14.49`).

## Alternative scartate

- **Includere descrizione e tag di tutti i capi nel payload di `people:dress`**: su universi con 15–25 capi superava il tetto di 2 048 byte di `EventQueue` (4,6–7,7 KB su `orichalcum`). Passare i soli id per zona e aggiungere `description` a `items.def(id)` resta sotto i 900 byte e lascia a Lua la lettura dei soli capi candidati.
- **Lasciare `world.day_choose` separato e aggiungere `world.fork_choose` / `world.dress_choose`**: tre primitive quasi identiche per lo stesso schema offerta-scelta; una sola `world.choose(offer, choice)` mantiene il Contratto snello e riusa un unico cancello di sicurezza.
