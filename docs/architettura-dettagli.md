# Architettura nel dettaglio — QUINE42

> **Indice del livello 3** ([ADR-0120](adr/0120-agents-nucleo-e-dettagli.md), [ADR-0266](adr/0266-la-documentazione-a-livelli.md), [ADR-0311](adr/0311-i-dettagli-in-un-file-per-sottosistema.md)): ogni sottosistema ha il suo file in `docs/architettura/<nome>.md`,
> da leggere quando un task tocca quell'area. Ogni ancora di prima (`#stack`, `#convalida-browser`, …) resta qui sulla sua riga e porta
> al suo file. Il quadro in due pagine è [`panoramica.md`](panoramica.md) (livello 1); il nucleo, con le **regole inviolabili**, è
> [`AGENTS.md`](../AGENTS.md) (livello 2), che vince in caso di dubbio. Di ogni regola il nucleo tiene la norma; il suo «come», con la
> regola per intero («La regola N per intero»), sta nel file del suo sottosistema ([ADR-0303](adr/0303-il-tetto-del-nucleo-e-le-regole-brevi.md)),
> come le righe intere del Concilio ([`concilio.md`](architettura/concilio.md)) e dello stack dell'IA ([`gemini.md`](architettura/gemini.md)).
> I percorsi nella colonna «File sorgente» sono relativi alla radice del repository.

## Indice

| Argomento | File sorgente |
|---|---|
| <a id="stack"></a>[Stack e persistenza](architettura/stack.md) | `package.json`, `server/universeStore.ts` |
| <a id="comandi"></a>[Comandi, script e variabili d'ambiente](architettura/comandi.md) | `package.json`, `lab/scripts/`, `tools/`, `.env.example` |
| <a id="struttura"></a>[Struttura del progetto](architettura/struttura.md) | `server/`, `src/`, `universe/`, `tools/`, `lab/`, `site/` |
| <a id="sito"></a>[Il sito e il tema](architettura/sito.md) | `site/`, `site/skins/`, `server/skins.ts`, `src/theme.css`, `docs/design/sito/` |
| <a id="lua-sandbox"></a>[Lua: confine e limiti](architettura/lua-sandbox.md) | `src/kernel/sandbox.ts`, `src/kernel/luatable.ts`, `src/kernel/prelude.lua`, `src/kernel/eventqueue.ts`, `src/mj/run.ts` |
| <a id="confine"></a>[Il confine del kernel](architettura/confine.md) | `src/kernel/universes.ts`, `lab/scripts/confine-censimento.mjs` |
| <a id="contratto"></a>[Il Contratto fra il kernel e gli universi](architettura/contratto.md) | `src/kernel/contract.ts`, `src/kernel/coefficients.ts`, `src/kernel/paths.ts`, `src/kernel/eventqueue.ts`, `src/kernel/asks.ts`, `src/kernel/timers.ts`, `src/kernel/itemdata.ts`, `src/kernel/agents/asking.ts`, `src/kernel/ambient.ts`, `src/kernel/cues.ts`, `src/kernel/placedthings.ts`, `tools/contratto/`, `tests/contratto.test.ts` |
| <a id="gemini"></a>[Gemini, l'Attore, i coefficienti di generazione](architettura/gemini.md) | `universe/universe.json`, `src/kernel/ai/`, `src/kernel/coefficients.ts` |
| <a id="lobby"></a>[La lobby multigiocatore](architettura/lobby.md) | `src/ui/lobby.ts`, `src/ui/creditdialog.ts` |
| <a id="abbonamenti"></a>[La coda della CLI degli abbonamenti](architettura/abbonamenti.md) | `src/kernel/ai/subscription.ts`, `server/subscriptionQueue.ts`, `tools/abbonamenti/servi.ts`, `src/kernel/deferred.ts`, `tools/generazione/genera.ts` |
| <a id="concilio"></a>[Il Concilio al lavoro: registro, Luogo, Fucina, Genesi](architettura/concilio.md) | `src/kernel/agents/`, `src/kernel/layout.ts`, `src/kernel/compose.ts`, `src/kernel/distributions.ts`, `src/kernel/names.ts`, `src/kernel/roleinteriors.ts`, `src/kernel/library.ts`, `src/kernel/promises.ts` |
| <a id="spazi-rune-magia"></a>[Spazi, rune, magia, borse](architettura/spazi-rune-magia.md) | `src/kernel/kernel.ts`, `src/kernel/runes.ts`, `src/kernel/magic.ts`, `src/kernel/inventory.ts` |
| <a id="lessico"></a>[Il lessico](architettura/lessico.md) | `world/lexicon.md`, `src/kernel/fourthwall.ts` |
| <a id="regole-effetti"></a>[Regole, effetti, stati, morte, menu, salto, contenuti](architettura/regole-effetti.md) | `src/kernel/kernel.ts`, `src/kernel/content.ts`, `src/kernel/validator.ts`, `src/kernel/placing.ts`, `universe/modules/` |
| <a id="societa"></a>[Società, NPC, personaggi](architettura/societa.md) | `src/kernel/npc/` (la facciata `index.ts`, la porta `host.ts`, i dati `model.ts`), `src/kernel/agents/minds.ts` |
| <a id="corona"></a>[La corona e gli interni dello studio](architettura/corona.md) | `src/kernel/corona.ts`, `src/kernel/archive.ts`, `src/kernel/bible.ts`, `src/kernel/situation.ts`, `src/kernel/screens.ts`, `src/render/corona3d.ts`, `src/render/screens.ts`, `src/ui/studio.ts`, `src/ui/graph.ts` |
| <a id="sala-sistemi"></a>[Meccaniche, casi dei sistemi, catena e banco di prova](architettura/sala-sistemi.md) | `src/kernel/agents/mechanics.ts`, `src/kernel/agents/panels.ts`, `src/kernel/modulepanel.ts`, `src/ui/modulepanel.ts`, `src/kernel/bench.ts`, `src/kernel/chain.ts`, `src/render/chain.ts`, `src/render/bench.ts` |
| <a id="geografia"></a>[Geografia](architettura/geografia.md) | `src/kernel/atlas.ts`, `src/kernel/stamps.ts`, `src/kernel/stampprogram.ts`, `universe/modules/world.stamps/`, `world/atlas.json` |
| <a id="partita-viandanti"></a>[La partita, i viandanti, le rune per ruolo](architettura/partita-viandanti.md) | `src/kernel/gameSetup.ts`, `src/kernel/wanderers.ts`, `src/kernel/runes.ts`, `src/kernel/safereturn.ts` |
| <a id="semi"></a>[Semi condivisi](architettura/semi.md) | `src/kernel/rng.ts`, `tests/determinism.test.ts` |
| <a id="carte-crediti"></a>[Chi paga, le carte, i crediti](architettura/carte-crediti.md) | `src/kernel/cards.ts`, `src/kernel/credits.ts`, `server/ledger.ts` |
| <a id="multigiocatore"></a>[Il multigiocatore: server, client, ramo del master, tra viandanti](architettura/multigiocatore.md) | `src/session/`, `server/session.ts`, `server/universeStore.ts`, `server/access.ts`, `src/master.ts` |
| <a id="account"></a>[L'account Firebase](architettura/account.md) | `src/session/account.ts`, `src/session/login.ts`, `server/account.ts` |
| <a id="self-hosting"></a>[Il self-hosting: l'immagine e la guida](architettura/self-hosting.md) | `Dockerfile`, `docker-compose.yml`, `.env.example`, `tools/produzione/immagine.mjs`, `docs/self-hosting.md` |
| <a id="stripe"></a>[I pagamenti con Stripe](architettura/stripe.md) | `server/stripe.ts`, `server/ledger.ts`, `site/pagamenti.ts` |
| <a id="clone-eredita"></a>[Il clone e l'eredità](architettura/clone-eredita.md) | `src/kernel/clone.ts`, `src/kernel/heritage.ts`, `server/universeStore.ts` |
| <a id="sotterranei"></a>[I sotterranei](architettura/sotterranei.md) | `src/kernel/forms.ts`, `src/kernel/strata.ts`, `src/mj/mesh.ts`, `src/render/terrain.ts` |
| <a id="cartone"></a>[La grafica a cartone](architettura/cartone.md) | `src/render/cartoon.ts`, `src/render/ambience.ts`, `src/render/materials.ts`, `src/render/bloom.ts` |
| <a id="mondo3d"></a>[Il mondo in 3D, bozze di prova, mappa, voxel luminosi](architettura/mondo3d.md) | `src/render/`, `src/kernel/layout.ts` |
| <a id="markovjunior-modelli"></a>[MarkovJunior, i modelli, la cache delle forme](architettura/markovjunior-modelli.md) | `src/mj/`, `src/kernel/forms.ts`, `src/kernel/modeldirector.ts`, `src/render/worker.ts`, `lab/` |
| <a id="suono"></a>[Il suono](architettura/suono.md) | `src/mj/sound.ts`, `src/mj/synth.ts`, `src/audio/`, `universe/models/suono-*.xml` |
| <a id="assistente"></a>[L'assistente dell'editor MarkovJunior](architettura/assistente.md) | `server/assistant.ts`, `server/assistantSeed.ts`, `src/mj/assistant.ts`, `src/mj/assistantAttachments.ts`, `lab/editor/attachworker.ts`, `lab/editor/assistantui.ts`, `lab/editor/assistantlogic.ts`, `lab/editor/assistantdiff.ts`, `universe/prompts/agents/sculptor/editor.md` |
| <a id="fisica"></a>[La fisica rimodellabile e la natura del mondo](architettura/fisica.md) | `src/kernel/nature.ts`, `src/kernel/agents/genesis.ts`, `src/kernel/migrations.ts` |
| <a id="veicoli"></a>[Il veicolo](architettura/veicoli.md) | `src/kernel/vehicle.ts`, `src/kernel/vehicleclaim.ts`, `src/mj/vessel.ts`, `src/kernel/kernel.ts` |
| <a id="portato"></a>[Portato da](architettura/portato.md) | `src/kernel/carrier.ts`, `src/kernel/kernel.ts`, `src/session/thin.ts`, `src/render/entities.ts` |
| <a id="pose"></a>[Le pose e i posti](architettura/pose.md) | `src/mj/posture.ts`, `src/kernel/seats.ts`, `src/kernel/posture.ts`, `src/kernel/npc/rests.ts`, `src/render/posed.ts` |
| <a id="pianeti"></a>[I pianeti e il viaggio](architettura/pianeti.md) | `src/kernel/planets.ts`, `src/render/planet.ts`, `src/kernel/relief.ts` |
| <a id="rilievo"></a>[Il rilievo](architettura/rilievo.md) | `src/kernel/relief.ts`, `src/kernel/dive.ts` |
| <a id="rete"></a>[La rete e le enclavi (la regola 10 dei gradini)](architettura/rete.md) | `src/kernel/network.ts`, `src/kernel/crossings.ts`, `src/kernel/kernel.ts`, `src/kernel/npc/places.ts` |
| <a id="idrografia"></a>[L'idrografia](architettura/idrografia.md) | `src/kernel/hydro.ts`, `src/kernel/hydrosample.ts`, `src/kernel/course.ts`, `src/kernel/hydroworld.ts`, `src/kernel/crossings.ts`, `src/kernel/relief.ts`, `universe/modules/world.terrain/logic.lua`, `lab/scripts/idrografia-foglio.ts` |
| <a id="reti-del-mondo"></a>[Le reti del mondo](architettura/reti-del-mondo.md) | `src/kernel/worldnet.ts`, `src/kernel/fieldway.ts`, `src/kernel/track.ts`, `src/kernel/trains.ts`, `src/kernel/districtsheet.ts`, `src/kernel/netseat.ts`, `src/kernel/netsign.ts`, `src/kernel/streetthings.ts`, `src/kernel/signposts.ts`, `src/kernel/district.ts`, `src/kernel/netspots.ts`, `src/kernel/netproof.ts`, `src/kernel/seatworks.ts`, `src/kernel/netsite.ts`, `src/kernel/netunder.ts`, `src/kernel/layout.ts`, `src/kernel/kernel.ts`, `src/render/terrainmesh.ts`, `lab/scripts/reti-grafo.ts`, `lab/scripts/reti-opere.ts`, `lab/scripts/reti-terra-vista.ts` |
| <a id="acqua"></a>[L'acqua che scorre](architettura/acqua.md) | `src/kernel/water.ts`, `src/kernel/currents.ts`, `src/kernel/automata.ts`, `src/render/sea.ts`, `src/render/ripples.ts`, `src/render/ripplefield.ts` |
| <a id="automi"></a>[Gli automi cellulari](architettura/automi.md) | `src/kernel/automata.ts`, `src/kernel/wind.ts`, `src/kernel/windborne.ts`, `src/kernel/agents/physicist.ts`, `src/kernel/nature.ts`, `src/render/smoke.ts`, `src/render/windborne.ts` |
| <a id="lotti"></a>[Lotti e strutture, scale e piani](architettura/lotti.md) | `src/kernel/layout.ts`, `src/kernel/forms.ts`, `src/kernel/ornaments.ts` |
| <a id="ipogei"></a>[Gli ipogei](architettura/ipogei.md) | `src/kernel/delve.ts`, `src/kernel/netunder.ts`, `src/kernel/seatworks.ts`, `src/kernel/kernel.ts`, `src/kernel/climb.ts`, `src/render/terrainmesh.ts`, `src/render/terrain.ts`, `universe/modules/world.delves/`, `universe/modules/object.sarcophagus/`, `universe/modules/object.wall-torch/`, `universe/modules/object.ore-vein/`, `universe/modules/object.mine-cart/`, `lab/banco/ipogei/` |
| <a id="impianti"></a>[Gli impianti](architettura/impianti.md) | `src/kernel/precinct.ts`, `src/kernel/kernel.ts`, `src/kernel/netseat.ts`, `src/kernel/layout.ts`, `src/kernel/universes.ts`, `src/render/entities.ts`, `src/session/protocol.ts`, `universe/modules/world.precincts/`, `lab/banco/impianti/` |
| <a id="strutture-modulari"></a>[Le strutture modulari: il set strutturale e il complesso](architettura/strutture-modulari.md) | `src/kernel/bricks.ts`, `src/kernel/brickfabric.ts`, `src/kernel/brickproof.ts`, `src/kernel/worldprops.ts`, `src/kernel/complex.ts`, `src/kernel/complexpasses.ts`, `src/kernel/battlements.ts`, `src/kernel/complexinterior.ts`, `src/kernel/complexprops.ts`, `src/kernel/complexunder.ts`, `src/kernel/undernet.ts`, `src/kernel/massing.ts`, `src/kernel/wavewhy.ts`, `src/kernel/sheet.ts`, `src/kernel/complexplan.ts`, `src/kernel/planproof.ts`, `src/kernel/planfabric.ts`, `src/kernel/openings.ts`, `src/kernel/doors.ts`, `src/render/leaves.ts`, `tools/bricks/` |
| <a id="taglie"></a>[Le taglie](architettura/taglie.md) | `src/mj/classes.ts` |
| <a id="grafo"></a>[Il grafo del mondo](architettura/grafo.md) | `src/kernel/graph.ts`, `world/graph.json` |
| <a id="convalida-browser"></a>[Convalida nel browser (senza tentativi)](architettura/convalida-browser.md) | `src/main.ts`, `src/kernel/corona.ts` |
| <a id="costi"></a>[Costi e prestazioni](architettura/costi.md) | `src/kernel/ai/usage.ts`, `src/kernel/ai/prices.ts` |
| <a id="stato"></a>[Stato e prossimi passi](architettura/stato.md) | `docs/pipeline/quadro.md`, `docs/fasi.md`, `docs/plans/backlog.md` |
