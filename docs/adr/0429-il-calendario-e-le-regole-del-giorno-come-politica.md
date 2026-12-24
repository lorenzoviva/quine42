# ADR-0429 — Il calendario delle vite e le regole delle imprese come politica del seme

Data: 2026-12-24 · Stato: accettato · Riferimenti: ADR-0147 (imprese), ADR-0166 (`src/kernel/npc/`), ADR-0343 (vite lunghe), ADR-0415 (prima nel seme, poi nel kernel), ADR-0417 (il Contratto vivente), ADR-0421 (eventi in ascolto), ADR-0422 (registri letti da Lua), ADR-0423 (moduli di base), ADR-0425 (`world.society`), ADR-0426 (`council.ask`), studio `docs/design/confine-kernel-universo.md` § 6.4 passo 3, T792

## Contesto

Dopo aver spostato le tabelle della società nei dati (`world.society`, ADR-0425), le **decisioni giornaliere** del calendario delle vite (quale evento fra fidanzamento, nozze, trasloco, nascita, mestiere, morte o amicizia/rivalità accade quel giorno) e delle regole delle imprese (se avviare una casa comune o un raccolto nei luoghi caricati) restavano cablate dentro `src/kernel/npc/lifetimes.ts` e `src/kernel/npc/worksites.ts`. Un universo diverso — per esempio una comunità di marinai senza nozze né traslochi, con più legami e scambi, case comuni al primo eccesso o raccolti fuori stagione — non poteva cambiare quelle regole senza toccare il kernel.

Allo stesso tempo, il **motore** che scrive `world/life.json`, `world/people.json` e `world/ventures.json`, toglie i corpi dei morti, aggiorna i piani, committa e chiede il racconto `npc.life` al Narratore deve restare nel kernel (K1 autorità e K3 budget): un modulo non deve poter inventare eventi o imprese fuori dai candidati validati dal kernel, né fermare il calendario se il Concilio non risponde.

## Decisione

1. **Due eventi del kernel nel Contratto (`LUA_EVENTS`)**:
   - `life:day`: emesso una volta al giorno del mondo con `{ offer, day, candidates, default?, time }`. I candidati sono calcolati da `calendarCandidates` (puro, in `src/kernel/npc/life.ts`), filtrati dagli invarianti (nessun visto, nessuno legato al viandante dove vietato, nessuno in trama aperta per morte/trasloco), ordinati con priorità e spread per genere fino a `LUA_LIMITS.calendar.candidates` (10) e adattati al tetto di `EventQueue` (1 900 byte). Ogni voce porta i soli campi del contratto (`id`, `kind`, `who`, `to`, `place`, `chunk`, `chance`, `draw`, `pass`) — mai parole di viandanti, ricordi o schede. `default` è l'id che il kernel sceglierebbe da sé (`calendarDay` è ora un involucro diretto su `calendarCandidates` + `describeLifeCandidate`, garantendo la parità bit-a-bit).
   - `ventures:day`: emesso una volta al giorno sui luoghi caricati con `{ offer, day, candidates, defaults, time }` per i candidati di `house` (luoghi con almeno una famiglia in eccesso e terreno libero valido) e `harvest` (luoghi con almeno una casella di coltura matura). La ricostruzione di un edificio crollato (`ventureOfRuin`) resta immediata, fuori dalla politica del giorno.
2. **Una primitiva generale di ritorno (`world.day_choose(offer, choice)`)**:
   - Registrata in `LUA_PRIMITIVES` (`section: 'people'`, `host: ['day_choose']`), esposta nel preludio (`prelude.lua`) e in `Host.day_choose` (`sandbox.ts`).
   - Per `life:day`, `choice` è l'`id` di un candidato dell'offerta oppure `"none"` (nessun evento oggi). Per `ventures:day`, `choice` è `"none"`, `false`, `{}` (nessuna impresa), un singolo `id` o una lista di `id` validi dell'offerta.
   - Rifiuta scelte fuori dai candidati (`choice`), token sconosciuti, chiusi o già usati (`offer`: offerta a uso singolo), moduli che non ascoltano quell'evento (`listen`), chiamate fuori da un modulo o da una riga del tappeto (`module`), specchi (`mirror`), universi in sola lettura o estranei (`readonly`) e raffiche oltre `LUA_LIMITS.calendar.calls` (8 a tick per modulo, `rate`, guasto `module:<id>:calendar` + `gap` nelle mancanze).
3. **Ripiego sicuro, attesa asincrona e invarianti**:
   - Se nessun modulo ascolta l'evento, se il modulo tace, fallisce o è rotto, o al ricaricamento a caldo (`applyFiles` → `settleOffers`), il kernel applica immediatamente la propria scelta (`default` / `defaults`) alla fine della consegna dell'evento (`hearNext`).
   - Se un ascoltatore chiede `council.ask("choose", …)` mentre gestisce `life:day` o `ventures:day`, il kernel registra il biglietto sull'offerta (`offerWait`) e la tiene aperta finché arriva `council:answer` (poi la chiude col predefinito se il modulo non ha risposto) o finché scade `LUA_LIMITS.calendar.timeout` (15 s del mondo).
   - All'esecuzione della scelta, il motore in `Lifetimes` e `Worksites` ricontrolla sul registro fresco che gli individui siano ancora vivi, non consumati e non visti da un viandante, e che l'area della casa o le caselle del raccolto siano ancora valide.
   - In `ageWorld` / `liveDays(true)`, il kernel drena in modo sincrono l'evento (`drainPolicyDay`) così i banchi e i test veloci vivono la politica del modulo giorno per giorno senza aspettare il tick.
4. **Modulo di base del seme `universe/modules/world.calendar/`**:
   - `kind: "data"`, `logic: "logic.lua"`, `order: 80`, `events: ["life:day", "ventures:day", "council:answer"]`, senza `origin` (modulo di base per ADR-0423; `MANIFEST_FIELDS.logic` e `MANIFEST_FIELDS.events` ammettono i moduli `data`).
   - Quando `world.knob("scripts") > 0` e almeno due candidati di `life:day` hanno `pass == true`, interroga il Concilio con `council.ask("choose", …)` (regola = `data.default`) e salva il biglietto in `world.store_set("life_pending", …)` per applicare la risposta su `council:answer`. A `scripts == 0` o su vie non-ZDR (chiave di Google, modelli offline), decide subito con la regola deterministica (`data.default` / `data.defaults`) senza nessuna chiamata.
   - `tests/contratto/prova.concilio/logic.lua` esce dal collaudo e `world.knob` da `prova.registri` perché ora `world.calendar` nel seme chiama direttamente `council.ask`, `world.knob` e `world.day_choose` (regola 9 del Contratto).

## Conseguenze

- `tests/vite-lunghe.test.ts`, `tests/imprese.test.ts` e `tests/stadi.test.ts` restano verdi senza modifiche; senza `world.calendar` (o con un modulo rotto o silenzioso) l'esito di 90 giorni è identico a quello del kernel.
- Un universo può riscrivere `modules/world.calendar/logic.lua` (o aggiungerne uno proprio con ordine più basso) per vivere con regole diverse — provato dal modulo `prova.marinai` in `tests/politica-giorno.test.ts` (90 giorni senza nozze né traslochi, con più legami e mestieri, casa comune al primo eccesso e raccolto fuori stagione).
- Nessun campo nuovo esce ai client (regola 8f); le contromisure di sicurezza sono chiuse alla nascita (`tests/sicurezza/politica-giorno.test.ts`).
- Confine: kernel (K1 autorità e K3 budget: il motore che scrive i registri, toglie i corpi, committa e verifica gli invarianti resta nel kernel) → esposto: `life:day`, `ventures:day`, `world.day_choose`, `LUA_LIMITS.calendar`; politica nel seme (`universe/modules/world.calendar/`). Il contratto non si rompe, sale la `Z` (`0.14.47`).

## Alternative scartate

- **Far scrivere `world/life.json` e `world/ventures.json` direttamente da Lua**: violerebbe K1 (autorità sui registri, rimozione corpi, commit e piani) e permetterebbe a un modulo di generare individui o imprese arbitrarie senza validazione.
- **Usare `kind: "system"` per `world.calendar`**: non ha `update(dt)` e aggiungerebbe un finto sistema alla catena e al banco di prova della Sala sistemi (`tests/chain.test.ts`, `tests/bench.test.ts`). Un modulo `data` con `logic` ed `events` gira solo quando il kernel emette l'evento, a costo zero negli altri tick.
