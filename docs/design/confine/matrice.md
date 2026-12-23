# La matrice del Contratto, letta dal codice (23/12/2026)

> Fotografia dello studio [`confine-kernel-universo.md`](../confine-kernel-universo.md) (T768, § 2.2). Si rifà con
> `npx vite-node lab/scripts/contratto-matrice.ts -- --matrice --universi <cartella di universi>`; gli «usi negli universi» sono dei 148
> moduli che il Concilio ha scritto nelle sei copie della run 4 della beta (kernel 0.13.39). ● sì, ○ no.

## I numeri

- **API Lua**: 65 funzioni nella sandbox in 7 tabelle; 64 nel prompt dell'Ingegnere; 35 usate dal seme (20 logic.lua); 46 usate dal codice che il Concilio ha scritto negli universi dati (148 logic.lua).
- **Host**: 72 funzioni dichiarate, 72 date dal kernel, 72 nell'Host vuoto.
- **Hook**: 16 chiamati dal kernel, 9 nel prompt dell'Ingegnere.
- **Effetti**: 21 tipi; 15 applicati da `core.effects` (Lua), 6 solo dal kernel.
- **Manifest**: 60 campi; 54 nominati da un agente o da un prompt.
- **MarkovJunior**: 29 tag letti dal parser; 24 insegnati da un prompt.
- **Concilio**: 82 compiti nel censimento (5 decisioni chiuse); 46 chiesti in una chiamata che si legge, 36 solo nominati.

## Gli scollamenti: 14 aperti, 8 dichiarati

| Faccia | Aperti | Dichiarati |
|---|---:|---:|
| API Lua | 1 | 0 |
| Hook | 4 | 0 |
| Manifest | 8 | 2 |
| MarkovJunior | 0 | 5 |
| Concilio | 1 | 1 |

### API Lua

- world.free_real non è nel prompt dell'Ingegnere: il Concilio non può usarla — `universe/prompts/agents/engineer.md`

### Hook

- generate_relief è chiamato dal kernel ma non è nel nucleo — `AGENTS.md § API Lua`
- handles è chiamato dal kernel ma non è nel nucleo — `AGENTS.md § API Lua`
- sample_climate è chiamato dal kernel ma non è nel nucleo — `AGENTS.md § API Lua`
- sample_relief è chiamato dal kernel ma non è nel nucleo — `AGENTS.md § API Lua`

### Manifest

- il campo version non è nel nucleo — `AGENTS.md § Manifest`
- il campo description non è nel nucleo — `AGENTS.md § Manifest`
- il campo persist lo usa il seme (2 moduli) ma nessun agente né prompt lo nomina: il Concilio non lo scrive — `src/kernel/agents/, universe/prompts/`
- il campo prompts non è nel nucleo — `AGENTS.md § Manifest`
- il campo netPremises non è nel nucleo — `AGENTS.md § Manifest`
- il campo precincts lo usa il seme (1 moduli) ma nessun agente né prompt lo nomina: il Concilio non lo scrive — `src/kernel/agents/, universe/prompts/`
- il campo delves lo usa il seme (1 moduli) ma nessun agente né prompt lo nomina: il Concilio non lo scrive — `src/kernel/agents/, universe/prompts/`
- il campo cases non è nel nucleo — `AGENTS.md § Manifest`

### Concilio

- il compito review.fourthwall è di narrator nel censimento ma lo chiede arbiter — `kernel.ts:25578`

### Dichiarati, col motivo

- il campo underPremises lo usa il seme (3 moduli) ma nessun agente né prompt lo nomina: il Concilio non lo scrive — per scelta: le premesse sono dell’autore, il Concilio scrive entro di esse (ADR-0317, ADR-0398)
- il campo netPremises lo usa il seme (1 moduli) ma nessun agente né prompt lo nomina: il Concilio non lo scrive — per scelta: le premesse sono dell’autore, il Concilio scrive entro di esse (ADR-0317, ADR-0398)
- <neighbor> lo legge il parser e nessun prompt lo insegna — per scelta, da confermare: il Concilio usa i tileset di `models/` (`<wfc tileset>`), non ne scrive
- <neighbors> lo legge il parser e nessun prompt lo insegna — per scelta, da confermare: il Concilio usa i tileset di `models/` (`<wfc tileset>`), non ne scrive
- <tile> lo legge il parser e nessun prompt lo insegna — per scelta, da confermare: il Concilio usa i tileset di `models/` (`<wfc tileset>`), non ne scrive
- <tiles> lo legge il parser e nessun prompt lo insegna — per scelta, da confermare: il Concilio usa i tileset di `models/` (`<wfc tileset>`), non ne scrive
- <tileset> lo legge il parser e nessun prompt lo insegna — per scelta, da confermare: il Concilio usa i tileset di `models/` (`<wfc tileset>`), non ne scrive
- il compito review.fourthwall non ha una risposta dei modelli locali — per scelta: offline il kernel ritira da sé e non chiede (`reviewFourthWall`, kernel.ts)

## 1. L’API Lua

| Funzione | Sandbox | Validatore | Ingegnere | Nucleo | Usi nel seme | Usi negli universi |
|---|:-:|:-:|:-:|:-:|---:|---:|
| `ecs.destroy` | ● | ● | ● | ● | 1 | 3 |
| `ecs.each` | ● | ● | ● | ● | 8 | 5 |
| `ecs.first` | ● | ● | ● | ● | 0 | 0 |
| `ecs.get` | ● | ● | ● | ● | 34 | 386 |
| `ecs.set` | ● | ● | ● | ● | 18 | 209 |
| `ecs.spawn` | ● | ● | ● | ● | 2 | 5 |
| `world.act` | ● | ● | ● | ● | 1 | 0 |
| `world.air_at` | ● | ● | ● | ● | 0 | 6 |
| `world.border` | ● | ● | ● | ● | 0 | 0 |
| `world.break_entity` | ● | ● | ● | ● | 3 | 6 |
| `world.carrier` | ● | ● | ● | ● | 0 | 5 |
| `world.carry` | ● | ● | ● | ● | 0 | 8 |
| `world.carrying` | ● | ● | ● | ● | 0 | 2 |
| `world.cover_at` | ● | ● | ● | ● | 0 | 0 |
| `world.field` | ● | ● | ● | ● | 0 | 0 |
| `world.field_add` | ● | ● | ● | ● | 0 | 0 |
| `world.find_tile` | ● | ● | ● | ● | 2 | 3 |
| `world.free` | ● | ● | ● | ● | 12 | 4 |
| `world.free_real` | ● | ● | ○ | ● | 3 | 0 |
| `world.has_tag` | ● | ● | ● | ● | 1 | 21 |
| `world.hydro_at` | ● | ● | ● | ● | 1 | 0 |
| `world.islands` | ● | ● | ● | ● | 0 | 1 |
| `world.make_container` | ● | ● | ● | ● | 1 | 18 |
| `world.nature` | ● | ● | ● | ● | 2 | 27 |
| `world.nearest` | ● | ● | ● | ● | 2 | 10 |
| `world.net_ask` | ● | ● | ● | ● | 0 | 0 |
| `world.net_at` | ● | ● | ● | ● | 0 | 0 |
| `world.net_near` | ● | ● | ● | ● | 0 | 0 |
| `world.net_ride` | ● | ● | ● | ● | 0 | 0 |
| `world.net_route` | ● | ● | ● | ● | 0 | 0 |
| `world.net_spots` | ● | ● | ● | ● | 0 | 0 |
| `world.open` | ● | ● | ● | ● | 1 | 29 |
| `world.path` | ● | ● | ● | ● | 1 | 1 |
| `world.player` | ● | ● | ● | ● | 1 | 2 |
| `world.player_pos` | ● | ● | ● | ● | 6 | 17 |
| `world.region_at` | ● | ● | ● | ● | 0 | 1 |
| `world.release` | ● | ● | ● | ● | 0 | 5 |
| `world.say` | ● | ● | ● | ● | 0 | 6 |
| `world.set_tile` | ● | ● | ● | ● | 2 | 4 |
| `world.spawn` | ● | ● | ● | ● | 2 | 1 |
| `world.speak` | ● | ● | ● | ● | 1 | 163 |
| `world.speed_at` | ● | ● | ● | ● | 4 | 0 |
| `world.store_get` | ● | ● | ● | ● | 2 | 23 |
| `world.store_set` | ● | ● | ● | ● | 2 | 24 |
| `world.stratum_at` | ● | ● | ● | ● | 0 | 1 |
| `world.tile` | ● | ● | ● | ● | 2 | 20 |
| `world.uncover` | ● | ● | ● | ● | 0 | 0 |
| `world.vehicle` | ● | ● | ● | ● | 0 | 10 |
| `world.vehicle_damage` | ● | ● | ● | ● | 0 | 2 |
| `world.vehicle_of` | ● | ● | ● | ● | 0 | 2 |
| `world.vehicle_set` | ● | ● | ● | ● | 0 | 15 |
| `world.venture` | ● | ● | ● | ● | 1 | 0 |
| `world.venture_bring` | ● | ● | ● | ● | 2 | 0 |
| `world.wanderers` | ● | ● | ● | ● | 0 | 13 |
| `world.wind` | ● | ● | ● | ● | 1 | 6 |
| `inventory.add` | ● | ● | ● | ● | 5 | 68 |
| `inventory.count` | ● | ● | ● | ● | 0 | 95 |
| `inventory.equipped` | ● | ● | ● | ● | 0 | 8 |
| `inventory.remove` | ● | ● | ● | ● | 3 | 78 |
| `items.bonus` | ● | ● | ● | ● | 0 | 22 |
| `items.def` | ● | ● | ● | ● | 2 | 19 |
| `items.find` | ● | ● | ● | ● | 5 | 121 |
| `input.held` | ● | ● | ● | ● | 8 | 16 |
| `bus.emit` | ● | ● | ● | ● | 1 | 0 |
| `ui.slot` | ● | ● | ● | ● | 0 | 8 |

### Gli hook

| Hook | Chiamato dal kernel | Ingegnere | Nucleo | Moduli del seme che lo hanno |
|---|---|:-:|:-:|---|
| `apply` | kernel.ts:24379 | ○ | ● | core.effects |
| `generate_chunk` | kernel.ts:2704, kernel.ts:2825 | ○ | ● | world.terrain |
| `generate_relief` | kernel.ts:2734, kernel.ts:2742 | ○ | ○ | world.terrain |
| `handles` | kernel.ts:24397, kernel.ts:24398 | ○ | ○ | core.effects |
| `on_act` | kernel.ts:20610, npc/trades.ts:78 | ● | ● | obj.bed, object.bush, object.ore-vein, object.sarcophagus, object.wall-torch, object.well |
| `on_action` | kernel.ts:15398, kernel.ts:15399 | ● | ● | item.scissors |
| `on_interact` | kernel.ts:20539 | ● | ● | — |
| `on_return` | npc/away.ts:121, npc/away.ts:122 | ● | ● | — |
| `on_slot` | kernel.ts:23730, kernel.ts:23731 | ● | ● | — |
| `on_spawn` | kernel.ts:13706, kernel.ts:13706 | ● | ● | npc.villager |
| `on_ui` | kernel.ts:23738, kernel.ts:23739 | ● | ● | sys.work |
| `on_use` | kernel.ts:15300, kernel.ts:15304 | ● | ● | — |
| `sample_climate` | kernel.ts:2967 | ○ | ○ | world.terrain |
| `sample_relief` | kernel.ts:2959 | ○ | ○ | world.terrain |
| `update` | kernel.ts:26606, kernel.ts:26607 | ● | ● | core.carpet, core.movement, sys.fire, sys.follow, sys.needs, sys.physics, sys.wander, sys.work |
| `use` | kernel.ts:15304 | ○ | ● | core.items |

### Gli effetti

| Effetto | Validato | Lo applica |
|---|:-:|---|
| `message` | ● | `core.effects` (Lua) |
| `needs` | ● | `core.effects` (Lua) |
| `create_item` | ● | `core.effects` (Lua) |
| `consume` | ● | `core.effects` (Lua) |
| `destroy` | ● | `core.effects` (Lua) |
| `open` | ● | `core.effects` (Lua) |
| `container` | ● | `core.effects` (Lua) |
| `terrain` | ● | `core.effects` (Lua) |
| `relief` | ● | il kernel |
| `fire` | ● | `core.effects` (Lua) |
| `light` | ● | `core.effects` (Lua) |
| `shield` | ● | `core.effects` (Lua) |
| `push` | ● | `core.effects` (Lua) |
| `summon` | ● | `core.effects` (Lua) |
| `bond` | ● | il kernel |
| `memory` | ● | il kernel |
| `birth` | ● | il kernel |
| `state` | ● | `core.effects` (Lua) |
| `remove_state` | ● | `core.effects` (Lua) |
| `carry` | ● | il kernel |
| `venture` | ● | il kernel |

## 2. I campi del manifest

| Campo | Validatore | Nucleo | Agenti che lo nominano | Prompt | Moduli del seme |
|---|:-:|:-:|---|---|---:|
| `id` | ● | ● | architect, cartography, composer, content, council, cover, forge, genesis, mechanics, minds, nets, parts, physicist, plans, quarters, scenographer, sculptor | 4 | 56 |
| `name` | ● | ● | architect, cartography, composer, content, council, cover, effects, forge, genesis, mechanics, minds, nets, parts, physicist, plans, quarters, scenographer, sculptor, undermassing | 12 | 56 |
| `kind` | ● | ● | architect, cartography, content, council, cover, effects, forge, minds, nets, parts, plans, quarters, scenographer, sculptor, undermassing | 11 | 56 |
| `version` | ○ | ○ | forge | — | 56 |
| `description` | ● | ○ | architect, cartography, composer, content, council, cover, effects, forge, genesis, mechanics, minds, nets, physicist, plans, quarters, scenographer, sculptor, undermassing | 1 | 56 |
| `logic` | ● | ● | forge, mechanics | 1 | 20 |
| `order` | ○ | ● | effects, mechanics, parts | 12 | 8 |
| `appearance` | ● | ● | content, forge | — | 23 |
| `physics` | ● | ● | cartography, content, effects, forge, genesis, minds, physicist | 4 | 23 |
| `components` | ● | ● | forge, mechanics | 1 | 5 |
| `singleton` | ○ | ● | — | 1 | 1 |
| `persist` | ○ | ● | — | — | 2 |
| `interaction` | ● | ● | forge | 1 | 4 |
| `spawn` | ● | ● | forge | 1 | 11 |
| `unique` | ● | ● | cartography, forge | 1 | 0 |
| `takeable` | ● | ● | cartography, forge | — | 5 |
| `vehicle` | ● | ● | forge, nets | 2 | 1 |
| `ladder` | ● | ● | sculptor | 1 | 1 |
| `persona` | ● | ● | content, forge, minds | — | 2 |
| `inventory` | ● | ● | forge, mechanics | 1 | 2 |
| `item` | ● | ● | composer, content, effects, forge, genesis, mechanics, minds, scenographer | 1 | 1 |
| `context` | ○ | ● | content, council, forge | — | 22 |
| `lore` | ○ | ● | forge, minds | — | 4 |
| `tags` | ● | ● | content, effects, forge, mechanics, minds, plans, quarters | 1 | 14 |
| `role` | ● | ● | cartography, composer, content, council, forge, genesis, mechanics, minds, parts, scenographer, sculptor | 2 | 0 |
| `weight` | ● | ● | architect, cartography, content, effects, forge, mechanics, minds, physicist, quarters | 4 | 0 |
| `spot` | ● | ● | — | 2 | 6 |
| `drops` | ○ | ● | — | 1 | 1 |
| `origin` | ○ | ● | cartography, forge | 2 | 29 |
| `prompts` | ● | ○ | architect, composer, council, genesis, plans, sculptor, undermassing | 1 | 0 |
| `tiles` | ● | ● | architect, cartography, content, council, cover, effects, forge, genesis, minds, nets, physicist, plans, scenographer, sculptor | 11 | 1 |
| `strata` | ● | ● | cartography, council, genesis, scenographer, sculptor | 2 | 1 |
| `roof` | ○ | ● | architect, genesis, parts, quarters, sculptor | 6 | 1 |
| `commonHouse` | ○ | ● | genesis | — | 0 |
| `coverByName` | ● | ● | — | — | 0 |
| `fragments` | ● | ● | — | 1 | 1 |
| `items` | ● | ● | architect, cartography, composer, content, council, cover, effects, forge, genesis, mechanics, minds, nets, physicist, plans, quarters, scenographer, sculptor | 1 | 5 |
| `recipes` | ○ | ● | content | — | 2 |
| `loot` | ● | ● | content, effects, forge | 1 | 3 |
| `layouts` | ● | ● | cartography, genesis | — | 1 |
| `distributions` | ● | ● | cartography, scenographer | — | 0 |
| `commons` | ● | ● | cartography, content | — | 0 |
| `bricks` | ● | ● | architect, quarters, undermassing | 2 | 3 |
| `under` | ● | ● | architect, cartography, council, effects, genesis, minds, nets, physicist, quarters, scenographer, sculptor, undermassing | 14 | 3 |
| `massings` | ● | ● | architect, plans, quarters, undermassing | — | 3 |
| `typologies` | ● | ● | architect, plans, quarters | 2 | 3 |
| `premises` | ● | ● | architect, nets, undermassing | 1 | 3 |
| `underPremises` | ● | ● | — | — | 3 |
| `units` | ● | ● | content, forge, plans, quarters | 2 | 4 |
| `plans` | ● | ● | minds, plans, quarters, sculptor | 2 | 4 |
| `net` | ● | ● | minds, nets | 1 | 0 |
| `netPremises` | ● | ○ | — | — | 1 |
| `precincts` | ● | ● | — | — | 1 |
| `delves` | ● | ● | — | — | 1 |
| `ui` | ● | ● | mechanics | 1 | 1 |
| `runes` | ● | ● | cartography, council, effects, genesis, minds | 7 | 1 |
| `spells` | ○ | ● | council | — | 1 |
| `container` | ● | ● | content, effects, forge | 3 | 6 |
| `actions` | ● | ● | content, effects, forge, parts, sculptor | 3 | 6 |
| `cases` | ● | ○ | mechanics | 1 | 6 |

## 3. I tag di MarkovJunior

| Tag | Prompt che lo insegnano |
|---|---|
| `<action>` | sculptor.md, sculptor/architect.md, sculptor/coachbuilder.md, sculptor/joiner.md, sculptor/mason.md |
| `<all>` | musician.md, sculptor.md, sculptor/architect.md, sculptor/joiner.md, sculptor/mxgmn/landscaper.md, sculptor/plan.md, sculptor/tailor.md |
| `<animation>` | sculptor.md |
| `<color>` | musician.md, sculptor.md, sculptor/architect.md, sculptor/coachbuilder.md, sculptor/figurist.md, sculptor/joiner.md, sculptor/mason.md |
| `<convchain>` | sculptor.md, sculptor/architect.md |
| `<convolution>` | sculptor.md, sculptor/mxgmn/landscaper.md |
| `<field>` | sculptor.md, sculptor/architect.md |
| `<import>` | sculptor.md, sculptor/architect.md |
| `<in>` | sculptor.md |
| `<map>` | sculptor.md, sculptor/architect.md |
| `<markov>` | musician.md, sculptor.md, sculptor/architect.md, sculptor/landscaper.md, sculptor/mxgmn/buildings.md |
| `<neighbor>` | — |
| `<neighbors>` | — |
| `<observe>` | sculptor.md |
| `<one>` | musician.md, sculptor.md, sculptor/architect.md, sculptor/landscaper.md, sculptor/mxgmn/buildings.md, sculptor/mxgmn/landscaper.md, sculptor/plan.md |
| `<out>` | sculptor.md |
| `<path>` | sculptor.md, sculptor/architect.md, sculptor/landscaper.md, sculptor/mxgmn/buildings.md |
| `<pieces>` | sculptor/architect.md |
| `<prl>` | musician.md, sculptor.md, sculptor/architect.md, sculptor/mxgmn/buildings.md, sculptor/mxgmn/landscaper.md |
| `<rule>` | musician.md, sculptor.md, sculptor/architect.md, sculptor/joiner.md, sculptor/mxgmn/buildings.md, sculptor/mxgmn/landscaper.md, sculptor/plan.md, sculptor/tailor.md |
| `<sample>` | sculptor/architect.md |
| `<sequence>` | musician.md, sculptor.md, sculptor/architect.md, sculptor/mxgmn/landscaper.md, sculptor/plan.md |
| `<sound>` | musician.md |
| `<tile>` | — |
| `<tiles>` | — |
| `<tileset>` | — |
| `<union>` | sculptor.md, sculptor/architect.md, sculptor/plan.md |
| `<wfc>` | sculptor.md, sculptor/architect.md |
| `<worn>` | sculptor/tailor.md |

## 4. I compiti del Concilio

| Compito | Agente | Manopola | Tetto | Forma | Chiesto in | Modelli locali |
|---|---|---|---|---|---|:-:|
| `genesis.bible` | narrator | — | — | JSON | agents/genesis.ts:476 | ● |
| `genesis.style` | artist | — | — | JSON | agents/genesis.ts:484 | ● |
| `genesis.terrain` | cartographer | — | — | JSON | agents/genesis.ts:492 | ● |
| `genesis.physics` | physicist | — | — | JSON | agents/genesis.ts:533 | ● |
| `genesis.cover` | cartographer | — | — | JSON | (agents/cover.ts) | ● |
| `genesis.review` | arbiter | — | — | JSON | agents/genesis.ts:586 | ● |
| `genesis.massing` | sculptor | — | — | JSON | (agents/architect.ts) | ● |
| `genesis.under` | sculptor | — | — | JSON | (agents/undermassing.ts) | ● |
| `genesis.nets` | cartographer | — | — | JSON | (agents/nets.ts) | ● |
| `genesis.layouts` | cartographer | — | — | JSON | agents/cartography.ts:351 | ● |
| `genesis.strata` | cartographer | — | — | JSON | agents/genesis.ts:789 | ● |
| `genesis.atlas` | cartographer | — | — | JSON | agents/cartography.ts:456 | ● |
| `genesis.distributions` | cartographer | — | — | JSON | (agents/cartography.ts) | ● |
| `genesis.names` | cartographer | — | — | JSON | (agents/cartography.ts) | ● |
| `genesis.interiors` | scenographer | — | — | JSON | (agents/scenographer.ts) | ● |
| `genesis.cast` | narrator | — | — | JSON | agents/genesis.ts:640 | ● |
| `genesis.people` | narrator | — | — | JSON | (agents/content.ts) | ● |
| `library.region` | cartographer | chunks | newContentsPerHour | JSON | (agents/cartography.ts) | ● |
| `library.names` | cartographer | chunks | newContentsPerHour | JSON | (agents/cartography.ts) | ● |
| `library.people` | narrator | chunks | newContentsPerHour | JSON | (agents/content.ts) | ● |
| `library.interiors` | scenographer | chunks | newContentsPerHour | JSON | (agents/scenographer.ts) | ● |
| `library.structure` | cartographer | chunks | newContentsPerHour | JSON | (agents/cartography.ts) | ● |
| `library.net` | cartographer | chunks | newContentsPerHour | JSON | (agents/nets.ts) | ● |
| `library.review` | cartographer | chunks | newContentsPerHour | JSON | (agents/cartography.ts) | ● |
| `library.repertoire` | narrator | chunks | newContentsPerHour | JSON | (agents/content.ts) | ● |
| `library.renameItems` | narrator | packs | — | JSON | (agents/content.ts) | ● |
| `cartographer.environment` | cartographer | studio | — | JSON | agents/cartography.ts:1031 | ● |
| `environment.recut` | cartographer | models | — | JSON | (agents/cartography.ts) | ● |
| `forge.concept` | narrator | entities | — | JSON | agents/forge.ts:433 | ● |
| `forge.physics` | physicist | entities | — | JSON | agents/forge.ts:457 | ● |
| `forge.code` | engineer | entities | — | JSON | agents/forge.ts:472 | ● |
| `forge.review` | arbiter | entities | — | JSON | agents/forge.ts:535 | ● |
| `forge.fix` | engineer | repairs | — | JSON | agents/forge.ts:591 | ● |
| `craft.judge` | narrator | actions | — | JSON | agents/forge.ts:638 | ● |
| `content.items` | narrator | packs | — | JSON | agents/content.ts:226 | ● |
| `content.physics` | physicist | packs | — | JSON | agents/content.ts:255 | ● |
| `content.review` | arbiter | packs | — | JSON | agents/content.ts:280 | ● |
| `content.recipes` | narrator | packs | — | JSON | agents/content.ts:305 | ● |
| `content.define` | narrator | entities | — | JSON | agents/content.ts:364 | ● |
| `npc.individuate` | narrator | people | — | JSON | (agents/content.ts) | ● |
| `npc.sheet` | narrator | people | — | JSON | agents/minds.ts:169 | ● |
| `action.judge` | narrator | actions | — | JSON | agents/effects.ts:145 | ● |
| `craft.free` | narrator | actions | — | JSON | agents/effects.ts:308 | ● |
| `spell.name` | narrator | magic | — | JSON | agents/effects.ts:218 | ● |
| `rune.invent` | narrator | magic | — | JSON | agents/effects.ts:265 | ● |
| `council.session` | arbiter | sessions | — | JSON | agents/effects.ts:344 | ● |
| `player.death` | narrator | death | — | JSON | agents/effects.ts:395 | ● |
| `npc.reply` | narrator | words | — | JSON | (agents/minds.ts) | ● |
| `npc.dialogue` | narrator | dialogues | — | JSON | (agents/minds.ts) | ● |
| `plot.weave` | narrator | plots | — | JSON | agents/minds.ts:383 | ● |
| `job.program` | narrator | lives | — | JSON | agents/minds.ts:461 | ● |
| `npc.decide` | narrator | lives | — | JSON | (agents/minds.ts) | ● |
| `npc.choose` | narrator | lives | — | decisione chiusa | npc/forks.ts:204 | ○ |
| `npc.reflect` | narrator | lives | — | JSON | agents/minds.ts:664 | ● |
| `npc.life` | narrator | lives | — | JSON | agents/minds.ts:696 | ● |
| `venture.plan` | narrator | lives | — | JSON | agents/minds.ts:537 | ● |
| `text.examine` | narrator | looks | — | JSON | agents/minds.ts:188 | ● |
| `text.read` | narrator | looks | — | JSON | agents/minds.ts:202 | ● |
| `referente.coordinate` | liaison | studio | — | JSON | agents/minds.ts:240 | ● |
| `agent.chat` | liaison | studio | — | JSON | (agents/minds.ts) | ● |
| `model.sculpt` | sculptor | models | newStructuresPerHour | testo | agents/sculptor.ts:1451 | ● |
| `model.judge` | artist | reviews | — | JSON | agents/sculptor.ts:1396 | ● |
| `region.quarter` | cartographer | chunks | newContentsPerHour | JSON | (agents/quarters.ts) | ● |
| `typology.forms` | sculptor | models | newStructuresPerHour | JSON | (agents/quarters.ts) | ● |
| `typology.palette` | artist | models | newStructuresPerHour | JSON | (agents/quarters.ts) | ● |
| `typology.plan` | sculptor | models | newStructuresPerHour | JSON | (agents/plans.ts) | ● |
| `massing.write` | sculptor | models | newStructuresPerHour | JSON | (agents/quarters.ts) | ● |
| `set.brick` | sculptor | models | newStructuresPerHour | JSON | (agents/quarters.ts) | ● |
| `model.action` | sculptor | actions | — | testo | agents/sculptor.ts:1656 | ● |
| `model.part` | sculptor | models | — | JSON | (agents/parts.ts) | ● |
| `physics.reshape` | physicist | studio | — | JSON | (agents/physicist.ts) | ● |
| `net.design` | cartographer | studio | — | JSON | (agents/nets.ts) | ● |
| `terrain.cover` | cartographer | studio | — | JSON | (agents/cover.ts) | ● |
| `physics.automaton` | physicist | studio | — | JSON | (agents/physicist.ts) | ● |
| `mechanic.design` | engineer | studio | — | JSON | agents/mechanics.ts:82 | ● |
| `review.fourthwall` | narrator | sessions | — | JSON | kernel.ts:25578 | ○ |
| `sound.compose` | musician | pieces | — | JSON | (agents/composer.ts) | ● |
| `interior.design` | scenographer | interiors | — | JSON | (agents/scenographer.ts) | ● |
| `model.reuse` | sculptor | models | — | decisione chiusa | modeldirector.ts:363 | ○ |
| `text.fourthwall` | arbiter | sessions | — | decisione chiusa | agents/council.ts:595 | ○ |
| `text.guard` | arbiter | words | — | decisione chiusa | agents/council.ts:575 | ○ |
| `items.earthNames` | arbiter | packs | — | decisione chiusa | agents/council.ts:619 | ○ |
