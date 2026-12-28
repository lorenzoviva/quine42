// T768 (docs/design/confine-kernel-universo.md § 2): the census of `src/kernel/` against the boundary kernel / seed / Council. Read only.
//
// For every file its lines and its class, said by hand in the table below (a file read whole is marked `letto`, the others are classed from
// their header and their name: `intestazione`); `kernel.ts`, a class of 1 591 members, is classed member by member from its names. Beside the
// classes, two counts nobody chose by hand: the modules of the seed the kernel names (`'sys.work'`, `'npc.cavallo'`) and the regular
// expressions over the words of a world (`/\b(lett[oi]|bed|branda)/`): what the kernel knows of a world by its names.
//
//   node lab/scripts/confine-censimento.mjs            # the tables, in Markdown
//   node lab/scripts/confine-censimento.mjs --file     # every file with its class
//   node lab/scripts/confine-censimento.mjs --resto    # the members of kernel.ts no pattern classes
//   node lab/scripts/confine-censimento.mjs --json     # everything, for whoever reads it with a program
//
// The classes (the study, § 1):
//   P  pavimento  tick, ECS, sandbox and Host, validator and proofs, persistence, versions and migrations, authority, credits and cards,
//                 limits, the physics of bodies and rule 10, the runes and the carpet, the plumbing of the models
//   M  motore     general engines that make the world from the data of a universe within a budget: MarkovJunior, layouts, relief, waters,
//                 automata, nets, complexes, forms, the composer and its library
//   C  Concilio   the agents written in TypeScript (prompts, schemas, loops), their directors, the regeneration
//   S  studio     the corona and the studio: the kernel's own space, never generated
//   D  dominio    what the principle says belongs to the seed: catalogues, vocabularies, the behaviour of the people, a mechanic of one kind of world

import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const KERNEL = path.join(ROOT, 'src', 'kernel');
const args = new Set(process.argv.slice(2));

/** @typedef {'P'|'M'|'C'|'S'|'D'} Class */
const CLASS_NAMES = { P: 'pavimento', M: 'motore', C: 'Concilio', S: 'studio', D: 'dominio' };

// The class of every file of src/kernel/ but kernel.ts. A file that is of two classes says its lines of each (`{ D: 262, M: 384 }`: they
// must add up to its lines). `r`: read whole for this study.
const r = true;
/** @type {Record<string, [Class | Partial<Record<Class, number>>, string, boolean?]>} */
const FILES = {
  'aim.ts': ['P', 'dove punta un viandante: ciò che dice un client, letto e tagliato'],
  'air.ts': ['P', 'il respiro: fisica dei corpi'],
  'align.ts': ['M', 'bracci dei terreni allineati'],
  'ambient.ts': ['P', 'l’atmosfera chiesta dai moduli: elenchi chiusi, tetti e vista dei luoghi'],
  'cues.ts': ['P', 'i suoni e gli effetti chiesti dai moduli: elenchi chiusi, tetti, i lampi di un secondo'],
  'archive.ts': ['S', 'il Concilio in carne e ossa'],
  'asks.ts': ['P', 'le domande dei moduli al Concilio: biglietti, tetti e un salto solo'],
  'atlas.ts': ['M', 'la geografia del mondo'],
  'automata.ts': ['M', 'automi cellulari'],
  'balconies.ts': ['M', 'balconi dei complessi'],
  'battlements.ts': ['M', 'merli, feritoie e sbalzi delle mura dei complessi'],
  'bench.ts': ['P', 'il banco: collaudo dei sistemi'],
  'bible.ts': ['S', 'il leggio della Biblioteca'],
  'block.ts': ['M', 'il lotto di più luoghi'],
  'body.ts': ['P', 'il corpo che un modulo ha: chi cammina da sé non ferma nessuno'],
  'brickfabric.ts': ['M', 'maschere e funzioni delle stanze'],
  'brickproof.ts': ['P', 'la prova di un set a piedi'],
  'bricks.ts': ['M', 'il set strutturale'],
  'bring.ts': ['P', 'le carte portate'],
  'brokencards.ts': ['P', 'le carte guaste'],
  'bundle.ts': ['P', 'il seme impacchettato'],
  'campaign.ts': ['C', 'le direttive del master nei prompt'],
  'campaignEdit.ts': ['P', 'la campagna dal sito'],
  'cards.ts': ['P', 'le carte: chi ha scritto e chi paga'],
  'carrier.ts': ['P', '«portato da»: regola 10'],
  'seedthings.ts': ['P', 'che cosa del mondo d’esempio resta a un mondo che nasce (ADR-0448)'],
  'seats.ts': ['M', 'i posti di una cosa: dalle lettere del modello o dalla forma'],
  'posture.ts': ['P', 'come sta un corpo, chi dà noia a chi, dove ci si alza: regola 10'],
  'cellar.ts': ['M', 'le cantine'],
  'chain.ts': ['S', 'la catena della Sala sistemi'],
  'chunks.ts': ['P', 'i piani dei luoghi su disco'],
  'cleantext.ts': ['P', 'testo di un giocatore, pulito'],
  'climb.ts': ['P', 'l’arrampicata: regola 10'],
  'clone.ts': ['P', 'il clone di un universo'],
  'coefficients.ts': ['C', 'le manopole e il censimento dei compiti'],
  'contract.ts': ['P', 'il registro del Contratto: ciò che un universo può usare del kernel, scritto una volta'],
  'coherence.ts': ['M', 'la coerenza delle facciate in numeri'],
  'complex.ts': ['M', 'il complesso'],
  'complexinterior.ts': ['M', 'gli interni dei complessi'],
  'complexpasses.ts': ['M', 'facciate e tetti dei complessi'],
  'complexplan.ts': ['M', 'la planimetria dei complessi'],
  'complexprops.ts': ['M', 'i props dei complessi'],
  'complexunder.ts': ['M', 'il sottosuolo dei complessi'],
  'compose.ts': ['M', 'il compositore dei luoghi'],
  'content.ts': ['M', 'il registro dei contenuti'],
  'corona.ts': ['S', 'la corona come studio'],
  'course.ts': ['M', 'il corso delle acque in un luogo'],
  'cover.ts': ['M', 'la copertura dei terreni'],
  'credits.ts': ['P', 'i crediti'],
  'crossings.ts': ['M', 'guadi e passerelle'],
  'currents.ts': ['M', 'l’acqua che scorre'],
  'cut.ts': ['M', 'lo scavo del layout'],
  'timers.ts': ['P', 'i richiami a tempo dei moduli: chi aspetta, i tetti, il salvataggio'],
  'itemdata.ts': ['P', 'i dati di una cosa portata e ciò che la borsa ne mostra: come si leggono, i tetti'],
  'coderound.ts': ['P', 'il codice dei moduli di prima richiesto di nuovo all’Ingegnere'],
  'currency.ts': ['P', 'la moneta di un universo: il controllo del campo, ciò che se ne dice, il pagamento che non fa nascere monete (la moneta è dell’universo, la scrive il Narratore)'],
  'deferred.ts': ['C', 'la generazione differita'],
  'delve.ts': ['M', 'gli ipogei'],
  'delvegenesis.ts': ['C', 'un ipogeo scritto dal Concilio: il modulo e la prova'],
  'distributions.ts': ['M', 'i pesi della libreria'],
  'district.ts': ['M', 'il distretto'],
  'districtsheet.ts': ['M', 'il foglio del distretto'],
  'dive.ts': ['P', 'l’immersione: regola 10'],
  'doors.ts': ['P', 'le porte vere: regola 10'],
  'ecs.ts': ['P', 'ECS'],
  'eventqueue.ts': ['P', 'la coda degli eventi in ascolto dei moduli e i suoi tetti'],
  'events.ts': ['P', 'il bus degli eventi'],
  'faults.ts': ['P', 'il registro dei guasti'],
  'fieldway.ts': ['M', 'le vie del campo'],
  'fitted.ts': ['M', 'i mobili come cose del mondo'],
  'forms.ts': ['M', 'le forme dei modelli'],
  'fourthwall.ts': ['P', 'la quarta parete: regola 0'],
  'furnish.ts': ['M', 'l’arredo a regole'],
  'furniture.ts': ['M', 'i mobili per funzione: il catalogo è nel seme (world.settings, ADR-0443)', r],
  'gameSetup.ts': ['P', 'la partita scelta alla Genesi'],
  'glance.ts': ['P', 'ciò che si legge nel gioco: la regola locale e i suoi tetti (ADR-0458)'],
  'glanceround.ts': ['C', 'il giro dei testi di un universo di prima (ADR-0458)'],
  'grain.ts': ['M', 'la grana del suolo'],
  'graph.ts': ['M', 'il grafo del mondo'],
  'handmade.ts': ['P', 'le carte fatte a mano'],
  'heritage.ts': ['P', 'l’eredità dei cloni'],
  'homes.ts': ['M', 'case e garage dei complessi'],
  'hydro.ts': ['M', 'l’idrografia'],
  'hydrosample.ts': ['M', 'i campioni del foglio'],
  'hydroworld.ts': ['M', 'i fogli a mondo acceso'],
  'input.ts': ['P', 'i tasti come azioni'],
  'inset.ts': ['M', 'il rientro dei terreni'],
  'interior.ts': ['M', 'gli interni: misura e guardia'],
  'interiordirector.ts': ['C', 'il direttore degli interni'],
  'internalNames.ts': ['P', 'la tabella della lingua interna'],
  'inventory.ts': ['M', 'gli inventari'],
  'islands.ts': ['M', 'l’arcipelago'],
  'itemrename.ts': ['C', 'la rinomina degli oggetti'],
  'itemuse.ts': ['M', 'a che cosa serve una cosa'],
  'language.ts': ['P', 'la lingua del mondo'],
  'lathe.ts': ['S', 'il tornio della Galleria'],
  'layout.ts': ['M', 'dalla bozza al luogo'],
  'libraries.ts': ['P', 'le librerie: chi può esserlo, chi le usa, ciò che un codice ne chiama'],
  'luatable.ts': ['P', 'una tabella di Lua come la tiene JavaScript'],
  'library.ts': ['C', 'le mancanze della libreria'],
  'groundasks.ts': ['C', 'gli impianti e gli ipogei che un mondo chiede: le premesse dell’autore, chi li dice per nome'],
  'librarydirector.ts': ['C', 'il direttore della libreria'],
  'libraryround.ts': ['C', 'il giro della libreria'],
  'magic.ts': ['P', 'il validatore delle rune nuove'],
  'massing.ts': ['M', 'le masse dei complessi'],
  'migrations.ts': ['P', 'le migrazioni'],
  'lived.ts': ['P', 'se qualcuno ha già vissuto il mondo: quando si chiede la Genesi'],
  'mj.ts': ['M', 'il motore di riscrittura dei layout'],
  'modeldirector.ts': ['C', 'il direttore dei modelli'],
  'modulepanel.ts': ['P', 'i pannelli ricchi dei moduli: elementi chiusi, tetti e vista del client'],
  'moving.ts': ['P', 'prendere e posare: regola 10'],
  'names.ts': ['M', 'la riserva dei nomi'],
  'nature.ts': ['P', 'la natura del mondo e la sua fisica'],
  'netgenesis.ts': ['C', 'la Genesi delle reti'],
  'netlua.ts': ['M', 'le reti per Lua'],
  'netproof.ts': ['P', 'la prova di un tipo di rete'],
  'netseat.ts': ['M', 'la sede delle reti'],
  'netsign.ts': ['M', 'la firma delle reti'],
  'netsite.ts': ['M', 'i cantieri delle reti'],
  'netspots.ts': ['M', 'i posti delle reti'],
  'netunder.ts': ['M', 'le reti sotto terra'],
  'network.ts': ['P', 'la rete di un luogo: regola 10'],
  'openings.ts': ['M', 'le aperture dei complessi'],
  'ornaments.ts': ['P', 'gli ornamenti delle case di un universo: la voce, i tetti, l’estrazione (l’elenco è dell’universo, il punto di partenza del seme)'],
  'overhang.ts': ['M', 'l’ingombro oltre i lotti'],
  'paths.ts': ['P', 'i percorsi ammessi'],
  'placedthings.ts': ['P', 'le cose posate dai moduli che restano: voci dei piani, origini e quote'],
  'placing.ts': ['P', 'posare sui mobili: regola 10'],
  'planets.ts': ['M', 'i pianeti'],
  'planfabric.ts': ['M', 'il set veste la planimetria'],
  'planproof.ts': ['P', 'la prova delle planimetrie'],
  'precinctgenesis.ts': ['C', 'un impianto scritto dal Concilio: il modulo e la prova'],
  'precinct.ts': ['M', 'gli impianti: schema, foglio, sede interna, lotti e legame (il servizio è nel seme, ADR-0432)'],
  'prelude.lua': ['P', 'il preludio: limiti e API di Lua', r],
  'promises.ts': ['C', 'le promesse dei testi del Concilio'],
  'landcraft.ts': ['P', 'il mezzo di terra: ciò che un modello deve avere perché ci si guidi, i generi dalle parole del seme'],
  'wheels.ts': ['P', 'le ruote: come rotola un mezzo di terra e come lo porta chi guida, regola 10'],
  'wheelway.ts': ['P', 'la traiettoria di chi va da sé per un tratto di strada: curve che le ruote prendono, attorno a ciò che c’è, regola 10'],
  'wheelrides.ts': ['P', 'chi va da sé per le strade (world.net_drive): mai addosso a nessuno, due che si incrociano passano sempre'],
  'roads.ts': ['M', 'le strade di un luogo come le trovano le ruote, e le paline della linea'],
  'frame.ts': ['P', 'il riferimento di una forma girata: un punto del mondo in essa e ritorno'],
  'railcar.ts': ['P', 'la carrozza su rotaia: ciò che un modello deve avere per portare la gente di una linea'],
  'reach.ts': ['C', 'il raggio di ciò che costa'],
  'regenerate.ts': ['C', 'la rigenerazione dei modelli'],
  'registries.ts': ['P', 'i registri del mondo letti da Lua per elenchi di campi'],
  'relief.ts': ['M', 'il rilievo'],
  'repo.ts': ['P', 'il repository dell’universo'],
  'reshape.ts': ['C', 'il Fisico a mondo acceso'],
  'reuse.ts': ['C', 'il riuso delle strutture'],
  'rides.ts': ['M', 'i mezzi di un’ambientazione e ciò che corre sulle linee: il catalogo è nel seme (world.settings, ADR-0443)', r],
  'rng.ts': ['P', 'il caso deterministico'],
  'roleinteriors.ts': ['M', 'gli interni per ruolo'],
  'runes.ts': ['P', 'le rune sul tappeto'],
  'safereturn.ts': ['P', 'il rientro sicuro'],
  'sandbox.ts': ['P', 'la sandbox di Lua', r],
  'scoredirector.ts': ['C', 'il direttore dei brani'],
  'screens.ts': ['S', 'gli schermi della Direzione'],
  'seatworks.ts': ['M', 'le opere delle reti'],
  'seeddrift.ts': ['P', 'il seme che non segue più: impronte, riscritti, ripresa e moduli di base'],
  'sheet.ts': ['M', 'il foglio della catena delle scale'],
  'shortfalls.ts': ['C', 'le mancanze del Concilio'],
  'sight.ts': ['P', 'la linea di vista nel terreno e nei voxel'],
  'signposts.ts': ['M', 'i cartelli dei bivi: che cosa si nomina, da che parte e quanto lontano'],
  'situation.ts': ['S', 'il tavolo della Direzione'],
  'settingsdata.ts': ['P', 'lo schema, il validatore e la lettura dei cataloghi delle ambientazioni (world.settings)'],
  'societydata.ts': ['P', 'lo schema, il validatore e il ripiego sul seme di world.society'],
  'stampprogram.ts': [{ P: 78, M: 206 }, 'i timbri disegnati da un programma del seme (ADR-0446): la terra del luogo, l’esecuzione, la prova del disegno, lo schema', r],
  'stamps.ts': [{ P: 221, M: 640 }, 'timbri: le 12 forme sono nel seme (world.stamps, ADR-0441, ADR-0446); qui schema/validatore, posa, lotti, porto e le due procedure che ridisegnano i luoghi di prima', r],
  'stations.ts': ['M', 'le stazioni'],
  'steps.ts': ['P', 'il lavoro a passi'],
  'store.ts': ['P', 'il magazzino dei moduli'],
  'strata.ts': ['M', 'gli strati'],
  'streets.ts': ['M', 'le strade larghe'],
  'streetthings.ts': ['M', 'ciò che sta lungo le strade, dall’elenco del mondo ai posti delle reti'],
  'swim.ts': ['P', 'il nuoto: regola 10'],
  'teleport.ts': ['P', 'il teleport di sviluppo'],
  'terrainrepair.ts': ['C', 'la riparazione dei terreni'],
  'themes.ts': ['P', 'i temi della Genesi dal seme impacchettato (world.settings, ADR-0443), e a quale tema un universo appartiene', r],
  'track.ts': ['M', 'i binari'],
  'trains.ts': ['M', 'i treni e il servizio a orario'],
  'trial.ts': ['P', 'la prova di un pacchetto sul banco'],
  'types.ts': ['P', 'gli schemi dei manifest'],
  'underground.ts': ['M', 'vedere sotto terra'],
  'undernet.ts': ['M', 'le reti sotterranee del mondo'],
  'universe.ts': ['P', 'la scoperta dei moduli'],
  'universes.ts': ['P', 'i due repository e il seme'],
  'validator.ts': ['P', 'il validatore'],
  'vehicle.ts': ['P', 'il veicolo: regola 10'],
  'vehicleclaim.ts': ['D', 'vocabolario: le parole che dicono un veicolo'],
  'version.ts': ['P', 'la versione del kernel'],
  'wandererIds.ts': ['P', 'chi è un viandante'],
  'wanderers.ts': ['P', 'i viandanti'],
  'water.ts': ['M', 'l’automa dell’acqua'],
  'wavewhy.ts': ['M', 'perché l’onda non chiude'],
  'wearing.ts': ['M', 'ciò che si indossa'],
  'wind.ts': ['M', 'il vento'],
  'windborne.ts': ['M', 'ciò che il vento porta'],
  'wordlists.ts': ['P', 'le parole che riconoscono una cosa dal nome, come dati: mai un’espressione'],
  'worldPace.ts': ['P', 'il ritmo del mondo'],
  'worldprops.ts': ['P', 'gli arredi all’aperto di un universo: la voce, i tetti, chi vale (l’elenco è dell’universo, il punto di partenza del seme)'],
  'workgenesis.ts': ['C', 'la grande opera di una terra scritta dal Concilio: il modulo e la prova'],
  'worldlexicon.ts': ['D', 'vocabolario: i nomi terrestri fuori posto'],
  'worldnet.ts': ['M', 'le reti del mondo'],
  'worldparts.ts': ['C', 'le parti del mondo dello Scultore'],
  'wreck.ts': ['P', 'il relitto'],
  // The models: the plumbing is the floor's, the local models write the seed's world in TypeScript.
  'ai/anthropic.ts': ['P', 'la via diretta ad Anthropic'],
  'ai/cache.ts': ['P', 'le cache esplicite'],
  'ai/compatible.ts': ['P', 'l’endpoint compatibile'],
  'ai/decisions.ts': ['P', 'le decisioni chiuse'],
  'ai/gemini.ts': ['P', 'Gemini'],
  'ai/mock.ts': ['D', 'i modelli locali: il mondo del seme scritto in TypeScript'],
  'ai/mockStructure.ts': ['D', 'la struttura dei modelli locali'],
  'ai/mockVessel.ts': ['D', 'la barca dei modelli locali'],
  'ai/models.ts': ['P', 'lo strato dei modelli'],
  'ai/openrouter.ts': ['P', 'OpenRouter'],
  'ai/prices.ts': ['P', 'i prezzi'],
  'ai/subscription.ts': ['P', 'la coda degli abbonamenti'],
  'ai/usage.ts': ['P', 'i consumi'],
  // The people: the study classes them file by file in § 6.
  'npc/animals.ts': ['D', 'la specie di un animale e il modulo che le spetta'],
  'npc/away.ts': ['D', 'la contabilità del fuori vista'],
  'npc/bedding.ts': ['P', 'dove ci si sdraia: i punti di un pavimento lontani dalle porte'],
  'npc/doing.ts': ['P', 'che cosa uno sta facendo adesso'],
  'npc/forks.ts': ['D', 'i bivi'],
  'npc/host.ts': ['P', 'la porta di npc/', r],
  'npc/index.ts': ['D', 'la facciata e il battito delle routine', r],
  'npc/jobDirector.ts': ['C', 'il direttore dei mestieri'],
  'npc/jobs.ts': ['M', 'lo schema dei programmi dei mestieri'],
  'npc/life.ts': ['D', 'il calendario delle vite lunghe'],
  'npc/lifetimes.ts': ['D', 'le vite lunghe al lavoro'],
  'npc/model.ts': ['P', 'la faccia dei dati'],
  'npc/outfits.ts': ['D', 'gli abiti per mestiere'],
  'npc/people.ts': ['D', 'chi sono le persone'],
  'npc/houses.ts': ['M', 'dentro e fuori da una casa piccola, a un quarto di casella'],
  'npc/places.ts': ['D', 'dove vanno le persone'],
  'npc/plots.ts': ['D', 'le trame: il formato'],
  'npc/reserve.ts': ['M', 'la riserva degli individui'],
  'npc/rests.ts': ['D', 'chi si siede e chi si sdraia'],
  'npc/route.ts': ['M', 'A*: la via fra due caselle'],
  'npc/society.ts': ['D', 'la società: il formato e le regole'],
  'npc/speech.ts': ['D', 'le battute in fila'],
  'npc/stories.ts': ['D', 'le trame che accadono'],
  'npc/talk.ts': ['D', 'le persone parlano'],
  'npc/trades.ts': ['D', 'i mestieri e i depositi'],
  'npc/ventureplans.ts': ['C', 'le imprese che scrive il Narratore'],
  'npc/ventures.ts': ['D', 'le imprese: il formato e le regole'],
  'npc/walks.ts': ['M', 'il cammino di chi vive il giorno della sua scheda'],
  'npc/worksites.ts': ['D', 'i cantieri al lavoro'],
};
for (const f of fs.readdirSync(path.join(KERNEL, 'agents'))) FILES[`agents/${f}`] = ['C', 'un agente del Concilio'];
// The 23 files of npc/ were read whole, one by one, for the study (its § 6.4).
for (const f of Object.keys(FILES)) if (f.startsWith('npc/')) FILES[f][2] = true;

// kernel.ts: the members of the class Kernel by their names, the first pattern that holds. What no pattern holds is `?` (said apart).
/** @type {Array<[RegExp, Class, string]>} */
const MEMBERS = [
  // The domain wired in.
  [/^(npcHost|npc|settleDeclared|declareIndividual|speciesOf|individualOf)/, 'D', 'la colla verso npc/'],
  // The studio.
  [/^(interactStudio|listShowcase|placeCampus|campus|showcase|situation|screens|lathe|visit|studio|plastic|archive|corona|exit|transcend|keepGods|god|bibleP|gallery|direction|hall|chainOf|meter)/i, 'S', 'la corona e lo studio'],
  // The Council.
  [/^(enrich|library|review|forge|runGenesis|genesis|drawGenesis|draw[A-Z]|askLiaison|askAgent|ask[A-Z]|judge|invent|learn|council|sculpt|regenerate|rename|choose|grow|promise|promised|declare|bindPromise|naming|notable|repair|reshape|definePhysics|define|develop|pumpDevelopment|pump[A-Z]|request|design|weave|introduce|noteMentions|noteShortfall|shortfall|writeShortfalls|fenceCouncil|absent|councilAbsent|localModels|coefficient|knob|ration|pace|paused|generationHeld|working|feed|deferred|reach|inReach|composing|furnishing|enriching|sculpting|createEnvironment|recut|bible|writeBible|focus|expenses|estimate|opening|rhythm|lacking|written|kinds|earth|setting|rides|furniture)/, 'C', 'il Concilio al lavoro'],
  // The floor.
  [/^(boot|constructor|makeHost|runModule|runRunes|runTick|run[A-Z]|tick|mirrorTick|sanitize|rebuildSolids|settleHeights|settle|free|freeReal|jump|climb|dive|swim|breath|air|gravity|gait|body|bodies|fall|surface|ladder|manhole)/, 'P', 'tick, corpi e regola 10'],
  [/^(carry|carried|carrier|release|show[A-Z]|trail|without|vehicle|drive|board|deck|decks|helm|hull|wreck|damage|cargo|push|leave|saddle|reindex|over[A-Z]|rail|rails|track|train|couple|coupling|uncouple|car[A-Z]|lead|switch|throw|stop|runs|served|bring[A-Z]|dock|parking|park|capsule|travel|transit|berth|landing|destination|warm|seizes|let[A-Z]|near[A-Z]|at[A-Z])/, 'P', 'veicoli, rotaie, portato da'],
  [/^(door|doors|porter|put|place[A-Z]?|support|standing|rests|offers|take|moved|would|stands|fill|fresh|steps|spot[A-Z]|with[A-Z])/, 'P', 'porte, posare, prendere'],
  [/^(inscribe|rune|runes|syncRunes|sync[A-Z]|compose[A-Z]hrase|uncompose|phrase|grant|select|facing|missing|cast|spell|mana|magic|states|statesTick)/, 'P', 'rune e magia'],
  [/^(save|load|commit|rollback|publish|branch|restore|withheld|unsaved|readOnly|stamp|version|apply|ensure|reset|hot|reload|seed|write|read|stored|keep|record|file|files|working|repo|universe|kernel|migrate|foreign|local|lua|stores|log|message|say|speak|bubble|fault|faults|brokenness|glitch)/, 'P', 'file, commit, salvataggi'],
  [/^(card|cards|bring|brought|close|said|dress|add[A-Z]|use[A-Z]|uses|charge|credit|pay|payer|balance|heritage|clone|handmade|broke|isBrought|isCard|titolare|owner)/, 'P', 'carte e crediti'],
  [/^(wanderer|wanderers|as|players|player|connected|remote|join|admit|mirror|input|held|setHeld|heldKeys|heldBy|inWorld|profile|needs|mortal|death|die|respawn|wake|teleport|zone|update[A-Z]|corona[A-Z]|circle|carpet|off[A-Z])/, 'P', 'viandanti, tappeto, morte'],
  [/^(spawn|destroy|nearest|hasTag|has[A-Z]|break|built|unique|entity|entities|singleton|singletons|module|modules|systems|system|content|catalog|palette|item|items|inv|inventory|give|drop|pick|equip|wear|worn|hotbar|outfit|action|actions|use|open|container|craft|combine|recipe|loot|hint|bag|touch|interact|perform|list|tile|hover|mark|refused|feet|lying|across|on[A-Z]|is[A-Z]|in[A-Z]|of[A-Z]|key|chunkKey|describe|rng|last[A-Z]|bench|panel|slot|slots|ui|step[A-Z]?|time|day|phase|daylight|age)/, 'P', 'entità, inventario, interazione'],
  [/^(continueAfterDeath|safeReturn|moveCarried|removeCard|setAi|setExpenses|setSessionCap|setKeys|deductCredits|spentInSession|setProfile|removeWanderer|shiftWanderer|setTile|thingsAboard|standOnDeck|setSwitch|setDown|worldSignature|unloadChunk|wantChunks)/, 'P', 'viandanti, tappeto, morte'],
  [/^(clickStudio|exhibits)/, 'S', 'la corona e lo studio'],
  [/^(holdSession|talkToAgent|checkReshape|worldFacts|contextAt|setSetting|setInterior|setEnvironmentProgram)/, 'C', 'il Concilio al lavoro'],
  // The engines, and what no pattern above holds.
  [/./, 'M', 'i motori del mondo (luoghi, reti, acque, rilievo, complessi) e il resto'],
];

const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const count = (text) => (text.endsWith('\n') ? text.slice(0, -1) : text).split('\n').length;

function walk(dir, base = '') {
  const out = [];
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${d.name}` : d.name;
    if (d.isDirectory()) out.push(...walk(path.join(dir, d.name), rel));
    else if (/\.(ts|lua)$/.test(d.name)) out.push(rel);
  }
  return out.sort();
}

/** The members of the class Kernel: name, first line, lines. */
function kernelMembers(text) {
  const sf = ts.createSourceFile('kernel.ts', text, ts.ScriptTarget.Latest, true);
  const line = (pos) => sf.getLineAndCharacterOfPosition(pos).line + 1;
  const out = [];
  let span = [0, 0];
  sf.forEachChild((n) => {
    if (!ts.isClassDeclaration(n) || n.name?.text !== 'Kernel') return;
    span = [line(n.getStart()), line(n.getEnd())];
    for (const m of n.members) {
      const name = m.name ? m.name.getText() : 'constructor';
      const full = m.getFullText();
      const from = line(m.getFullStart() + (full.length - full.trimStart().length));
      out.push({ name: name.replace(/^#/, ''), from, lines: line(m.getEnd()) - from + 1 });
    }
  });
  return { members: out, span };
}

/** The regular expressions of a file that list words of a world: three or more branches of four letters or more, read from the syntax tree. */
function wordLists(text, file) {
  if (!file.endsWith('.ts')) return [];
  const out = [];
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const visit = (n) => {
    if (ts.isRegularExpressionLiteral(n)) {
      const src = n.getText(sf);
      const body = src.slice(1, src.lastIndexOf('/'));
      const words = body.split('|').filter((b) => /[a-zà-ù]{4,}/i.test(b.replace(/\\[a-zA-Z]/g, ''))).length;
      if (words >= 3) {
        out.push({
          line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1,
          words,
          src: src.length > 90 ? `${src.slice(0, 90)}…` : src,
        });
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

const seedIds = fs.readdirSync(path.join(ROOT, 'universe', 'modules')).filter((d) => fs.existsSync(path.join(ROOT, 'universe', 'modules', d, 'manifest.json')));
const named = seedIds.filter((id) => !id.startsWith('core.'));
/** The modules of the seed a file names in a string of its code, never in a comment (never `core.*`: the constants nobody generates). */
function seedNamed(text, file) {
  const out = new Map();
  if (!file.endsWith('.ts')) return out;
  const ids = new Set(named);
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, true, ts.LanguageVariant.Standard, text);
  for (let t = scanner.scan(); t !== ts.SyntaxKind.EndOfFileToken; t = scanner.scan()) {
    if (t !== ts.SyntaxKind.StringLiteral && t !== ts.SyntaxKind.NoSubstitutionTemplateLiteral) continue;
    const v = scanner.getTokenValue();
    if (ids.has(v)) out.set(v, (out.get(v) ?? 0) + 1);
  }
  return out;
}

const files = walk(KERNEL);
const missing = files.filter((f) => f !== 'kernel.ts' && !FILES[f]);
const gone = Object.keys(FILES).filter((f) => !files.includes(f));
if (missing.length || gone.length) {
  console.error(`censimento da aggiornare — senza classe: ${missing.join(', ') || '—'}; non più in src/kernel/: ${gone.join(', ') || '—'}`);
  process.exit(1);
}

const totals = { P: 0, M: 0, C: 0, S: 0, D: 0, '?': 0 };
const rows = [];
const lists = [];
const names = [];
let all = 0;
for (const f of files) {
  const text = read(path.join(KERNEL, f));
  const lines = count(text);
  all += lines;
  const wl = wordLists(text, f);
  if (wl.length) lists.push({ file: f, n: wl.length, words: wl.reduce((s, w) => s + w.words, 0), first: wl[0] });
  const sn = seedNamed(text, f);
  if (sn.size) names.push({ file: f, n: [...sn.values()].reduce((a, b) => a + b, 0), ids: [...sn.keys()] });
  if (f === 'kernel.ts') continue;
  const [cls, note, whole] = FILES[f];
  const split = typeof cls === 'string' ? { [cls]: lines } : cls;
  const sum = Object.values(split).reduce((a, b) => a + b, 0);
  if (sum !== lines) {
    console.error(`${f}: le righe delle sue classi fanno ${sum}, il file ne ha ${lines}`);
    process.exit(1);
  }
  for (const [c, n] of Object.entries(split)) totals[c] += n;
  rows.push({ file: f, lines, split, note, read: !!whole });
}

// kernel.ts
const ktext = read(path.join(KERNEL, 'kernel.ts'));
const klines = count(ktext);
const { members, span } = kernelMembers(ktext);
const ksplit = { P: 0, M: 0, C: 0, S: 0, D: 0 };
const topics = new Map();
const rest = [];
let inMembers = 0;
for (const m of members) {
  inMembers += m.lines;
  const hit = MEMBERS.find(([re]) => re.test(m.name));
  ksplit[hit[1]] += m.lines;
  const t = topics.get(hit[2]) ?? { cls: hit[1], lines: 0, n: 0 };
  t.lines += m.lines;
  t.n++;
  topics.set(hit[2], t);
  if (hit[2] === 'i motori del mondo (luoghi, reti, acque, rilievo, complessi) e il resto') rest.push(m);
}
// What is not a member (the imports, the types and the constants before the class, the blank lines and comments between members): the floor's.
ksplit.P += klines - inMembers;
for (const [c, n] of Object.entries(ksplit)) totals[c] += n;

const pct = (n, of = all) => `${((100 * n) / of).toFixed(1).replace('.', ',')} %`;
const seed = (() => {
  const dir = path.join(ROOT, 'universe');
  const fl = walk(dir).length;
  let lua = 0, luaFiles = 0, json = 0, xml = 0, xmlFiles = 0, md = 0, every = 0;
  const each = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) each(p);
      else {
        every++;
        const size = fs.statSync(p).size;
        if (e.name.endsWith('.lua')) (lua += count(read(p))), luaFiles++;
        else if (e.name.endsWith('.json')) json += size;
        else if (e.name.endsWith('.xml')) (xml += size), xmlFiles++;
        else if (e.name.endsWith('.md')) md += size;
      }
    }
  };
  each(dir);
  const kinds = {};
  for (const id of seedIds) {
    const k = JSON.parse(read(path.join(dir, 'modules', id, 'manifest.json'))).kind ?? '?';
    kinds[k] = (kinds[k] ?? 0) + 1;
  }
  return { files: every, tsOrLua: fl, lua, luaFiles, json, xml, xmlFiles, md, modules: seedIds.length, kinds };
})();

if (args.has('--json')) {
  console.log(JSON.stringify({ all, files: files.length, totals, kernel: { lines: klines, span, members: members.length, split: ksplit, topics: Object.fromEntries(topics) }, rows, lists, names, seed }, null, 1));
  process.exit(0);
}
if (args.has('--resto')) {
  for (const m of rest.sort((a, b) => b.lines - a.lines).slice(0, 400)) console.log(`${m.lines}\t${m.from}\t${m.name}`);
  process.exit(0);
}

console.log(`## Il censimento di \`src/kernel/\`\n`);
console.log(`${files.length} file, ${all} righe (TypeScript e il preludio Lua).\n`);
console.log('| Classe | Righe | Quota |\n|---|---:|---:|');
for (const c of ['P', 'M', 'C', 'S', 'D']) console.log(`| ${CLASS_NAMES[c]} | ${totals[c]} | ${pct(totals[c])} |`);
console.log(`\n### \`kernel.ts\`: ${klines} righe, la classe \`Kernel\` alle righe ${span[0]}-${span[1]}, ${members.length} membri\n`);
console.log('| Argomento (dai nomi dei membri) | Classe | Membri | Righe |\n|---|---|---:|---:|');
for (const [t, v] of [...topics].sort((a, b) => b[1].lines - a[1].lines)) console.log(`| ${t} | ${CLASS_NAMES[v.cls]} | ${v.n} | ${v.lines} |`);
console.log(`| fuori dai membri (import, tipi, costanti, righe fra i membri) | pavimento | — | ${klines - inMembers} |`);
console.log(`\nPer classe: ${['P', 'M', 'C', 'S', 'D'].map((c) => `${CLASS_NAMES[c]} ${ksplit[c]}`).join(', ')}.`);

const PEOPLE = 'la gente del mondo (`npc/`)';
const CATALOGUES = 'cataloghi e vocabolari';
const family = (f) => (f.startsWith('npc/') ? PEOPLE : f.startsWith('ai/mock') ? 'i modelli locali (il mondo del seme in TypeScript)' : CATALOGUES);
const families = new Map();
for (const row of rows) if (row.split.D) families.set(family(row.file), (families.get(family(row.file)) ?? 0) + row.split.D);
families.set(PEOPLE, (families.get(PEOPLE) ?? 0) + (topics.get('la colla verso npc/')?.lines ?? 0));
console.log('\n### Il dominio in tre famiglie\n');
console.log('| Famiglia | Righe | Quota di `src/kernel/` |\n|---|---:|---:|');
for (const [k, n] of [...families].sort((a, b) => b[1] - a[1])) console.log(`| ${k} | ${n} | ${pct(n)} |`);
console.log('\n### Il dominio, file per file\n');
console.log('| File | Righe di dominio | Su | Che cosa |\n|---|---:|---:|---|');
for (const row of rows.filter((x) => x.split.D).sort((a, b) => b.split.D - a.split.D)) console.log(`| \`${row.file}\` | ${row.split.D} | ${row.lines} | ${row.note}${row.read ? '' : ' *(dall’intestazione)*'} |`);
console.log(`| \`kernel.ts\` | ${ksplit.D} | ${klines} | la colla verso \`npc/\` |`);

console.log('\n### Le parole di un mondo nel kernel: espressioni regolari con tre o più parole\n');
const wl = lists.sort((a, b) => b.n - a.n);
const inEngines = wl.filter((x) => x.file === 'kernel.ts' || (rows.find((q) => q.file === x.file)?.split.M ?? 0) > 0).reduce((s, x) => s + x.n, 0);
console.log(`${wl.reduce((s, x) => s + x.n, 0)} espressioni in ${wl.length} file, ${wl.reduce((s, x) => s + x.words, 0)} rami con una parola; ${inEngines} stanno in file di classe motore.\n`);
console.log('| File | Espressioni | Rami con una parola | La prima |\n|---|---:|---:|---|');
for (const x of wl.slice(0, 25)) console.log(`| \`${x.file}\` | ${x.n} | ${x.words} | \`${x.first.src.replace(/\|/g, '\\|')}\` (riga ${x.first.line}) |`);

console.log('\n### I moduli del seme che il kernel nomina (mai `core.*`)\n');
const nm = names.sort((a, b) => b.n - a.n);
console.log(`${nm.reduce((s, x) => s + x.n, 0)} citazioni in ${nm.length} file, di ${new Set(nm.flatMap((x) => x.ids)).size} moduli su ${named.length}.\n`);
console.log('| File | Citazioni | Moduli |\n|---|---:|---|');
for (const x of nm) console.log(`| \`${x.file}\` | ${x.n} | ${x.ids.map((i) => `\`${i}\``).join(', ')} |`);

console.log('\n### Il seme, per confronto\n');
console.log(`${seed.files} file in \`universe/\`: ${seed.modules} moduli (${Object.entries(seed.kinds).map(([k, n]) => `${n} ${k}`).join(', ')}), ${seed.luaFiles} file Lua per ${seed.lua} righe, ${(seed.json / 1024).toFixed(0)} KiB di JSON, ${seed.xmlFiles} programmi XML per ${(seed.xml / 1024).toFixed(0)} KiB, ${(seed.md / 1024).toFixed(0)} KiB di testi.`);
console.log(`Il Lua del seme è ${pct(seed.lua, all)} delle righe di \`src/kernel/\`.`);

if (args.has('--file')) {
  console.log('\n### Ogni file\n');
  console.log('| File | Righe | Classe | Che cosa | Letto |\n|---|---:|---|---|---|');
  for (const row of rows) console.log(`| \`${row.file}\` | ${row.lines} | ${Object.entries(row.split).map(([c, n]) => (Object.keys(row.split).length > 1 ? `${CLASS_NAMES[c]} ${n}` : CLASS_NAMES[c])).join(', ')} | ${row.note} | ${row.read ? 'per intero' : 'intestazione'} |`);
}
