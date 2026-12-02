# ADR-0331 — Lo spazio nel Concilio e le primitive fisiche fuori dai temi

Data: 2026-12-02 · Stato: accettato (task T450 del backlog, S6 di [`docs/design/acqua-spazio.md`](../design/acqua-spazio.md) § 2.9)
· Riferimenti: ADR-0224 (la fisica rimodellabile e il nuoto ovunque), ADR-0233 (il vuoto, il cielo, il giorno), ADR-0234 (le astronavi e le
capsule), ADR-0235 (il Fisico a mondo acceso), ADR-0236 (i pianeti e il viaggio), ADR-0238 (l'aria e l'ossigeno), ADR-0244 (i veicoli del
Concilio), ADR-0025 (la quarta parete), ADR-0136 (la versione del kernel)

## Contesto

I task S1–S5 (T445–T449) hanno aperto nel kernel il vuoto (`~`), il cielo di stelle, il giorno della natura, l'aria e l'ossigeno, la gravità,
le capsule del vuoto e i pianeti con il viaggio. Tuttavia l'ambientazione «Spazio» in `WORLD_THEMES` era rimasta la colonia a cielo terrestre di
T184, il Concilio non riceveva la natura del mondo nel contesto, i prompt del Fisico (`physicist.md`) e del Cartografo (`cartographer.md`) non
raccontavano le primitive di ADR-0224, `air` era chiuso nei soli mondi con `oxygen`, e un tema scritto a mano non poteva chiedere al Fisico
gravità, respiro, cielo o giorno diversi da quelli della terra.

## Decisione

1. **L'ambientazione «Spazio» (`WORLD_THEMES` `'space'`)** accende ciò che il kernel sa fare: `geography: 'void'`, `sky: 'stars'`, `day: 0`
   (luce artificiale ferma sulle stazioni, orologio della terra per le routine), `oxygen: true`, `relief: 'true'`, e tre pianeti con climi,
   gravità e giorni diversi (senza nome fisso, così li battezza il Cartografo alla Genesi). Il testo del tema descrive stazioni, asteroidi
   senz'aria, capsule agli approdi e pianeti, e insegna le parole concrete del mondo (`course`, `chart`, `screen`, `gauge`, `relay`, `beacon`,
   `transmission`, `radio`, `slate`, `register`, `hangar`, `docking bay`): **nessuna eccezione per natura** al filtro della quarta parete
   (`fourthwall.ts`), che indebolirebbe la regola 0.
2. **Il Concilio nello spazio**:
   - Alla Genesi `genesis.bible` porta `VOID_BIBLE`, `genesis.terrain` porta `VOID_TERRAINS` (mai il codice `~`, che aggiunge il kernel; lamiera,
     grate esterne, paratie, regolite, ghiaccio, vetro delle serre), `genesis.layouts` porta `VOID_ENVIRONMENTS` (moduli di stazione, hangar,
     serra idroponica, miniera d'asteroide con `air: false`, superfici dei pianeti), `genesis.cast` e `content.items` (`breath: true`) chiedono
     bombole (`effects.oxygen`) e tute (`bonus.breath`).
   - `genesis.atlas` (`drawAtlas`) battezza i pianeti del mondo (controllati con `cleanText` e `metaBreak`, scritti dal kernel in
     `universe.json → nature.planets` con `writeCommanded`).
   - `chunk.plan` (`PlanContext.planet`, `planetLine`) riceve nome, gravità, cielo, giorno e climi quando pianifica un luogo su un pianeta.
   - `sampleDrafts` nei mondi del vuoto campiona bozze reali di stazione, asteroide e pianeta (se presenti), evitando bozze di solo vuoto nella
     convalida di ambienti e strati; `runGenesis` preserva `vehicle.capsule` (`CAPSULE`) nei mondi del vuoto così `dockCapsules` attracca le
     capsule agli approdi di stazioni, asteroidi e spazioporti.
   - Nei modelli locali (`MockAiModels`) la Genesi del vuoto produce terreni (`e` grata senz'aria, paratia, vetro, piastra), ambienti, cast,
     nomi di pianeti, bombola e tuta, e luoghi sopra stazioni, asteroidi e pianeti con nomi coerenti anziché di Valmora.
3. **Le primitive di ADR-0224 anche fuori dai temi**:
   - `universe/prompts/agents/physicist.md` e `cartographer.md` documentano `cross`, passo a piedi/nuoto, `fatigue`, `depth` (incluse le secche
     `reef`), `air`, `gravity` e i veicoli (`water`/`land`/`void`, `sail`, `air`) come grandezze generali di ogni mondo.
   - `Council.context` porta `natureSummary` (vuoto sulla natura terrestre predefinita: zero token in più sui mondi comuni) a Narratore,
     Cartografo, Fisico, Ingegnere, Arbitro e Referente; `paletteSummary` mostra `void`, `swim` (`depth`, `fatigue`) e `no air`.
   - `air: false` è sempre negli schemi di `genesis.physics`, `genesis.layouts` e `cartographer.environment` (che legge anche la fisica dei nuovi
     terreni via `physicsOf`), non più chiuso ai soli mondi con `oxygen`.
   - Per un **tema scritto a mano** (fuori da `WORLD_THEMES`), `genesis.physics` (`PHYS_SCHEMA_CUSTOM`) permette al Fisico di proporre
     `gravity`, `oxygen`, `sky` e `day` entro `NATURE_ACCEPTS`, applicati dal kernel via `repairNature` (i temi dell'elenco tengono la propria
     natura).
   - `forge.physics` e `vehicleFor` aggiungono `vehicle_sail` (sull'acqua) e `vehicle_air` (cabina stagna); `vehicleclaim` riconosce anche
     `astronave`/`spaceship`/`starship`/`lander` sul vuoto; `EFFECTS_GUIDE` e `ACTION_FIELDS` includono `oxygen`.

## Conseguenze

- Kernel **0.13.15**, contratto invariato (aggiuntivo: gli universi esistenti restano compatibili).
- Il generatore può ora generare `astra` sull'ambientazione `space`.
- Sicurezza: nessuna superficie nuova (i nomi dei pianeti passano da `cleanText` e `metaBreak`, la natura del Fisico su temi su misura da
  `repairNature`, la quarta parete non ha eccezioni, il filo non cambia).
