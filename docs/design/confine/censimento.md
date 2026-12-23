# Il censimento di `src/kernel/`, file per file (23/12/2026)

> Fotografia dello studio [`confine-kernel-universo.md`](../confine-kernel-universo.md) (T768, § 1.3). Si rifà con
> `node lab/scripts/confine-censimento.mjs --file`: le classi sono date a mano nella tabella dello script, e lì si correggono.

## I numeri

216 file, 117251 righe (TypeScript e il preludio Lua).

| Classe | Righe | Quota |
|---|---:|---:|
| pavimento | 33387 | 28,5 % |
| motore | 52312 | 44,6 % |
| Concilio | 19949 | 17,0 % |
| studio | 2376 | 2,0 % |
| dominio | 9227 | 7,9 % |

### `kernel.ts`: 26901 righe, la classe `Kernel` alle righe 865-26861, 1591 membri

| Argomento (dai nomi dei membri) | Classe | Membri | Righe |
|---|---|---:|---:|
| i motori del mondo (luoghi, reti, acque, rilievo, complessi) e il resto | motore | 703 | 8669 |
| il Concilio al lavoro | Concilio | 148 | 4118 |
| veicoli, rotaie, portato da | pavimento | 138 | 2220 |
| entità, inventario, interazione | pavimento | 168 | 2118 |
| tick, corpi e regola 10 | pavimento | 75 | 1756 |
| file, commit, salvataggi | pavimento | 107 | 1747 |
| porte, posare, prendere | pavimento | 82 | 1470 |
| viandanti, tappeto, morte | pavimento | 76 | 968 |
| carte e crediti | pavimento | 35 | 535 |
| la corona e lo studio | studio | 28 | 480 |
| rune e magia | pavimento | 22 | 326 |
| la colla verso npc/ | dominio | 6 | 194 |
| il servizio degli impianti (i cavalli) | dominio | 3 | 64 |
| fuori dai membri (import, tipi, costanti, righe fra i membri) | pavimento | — | 2236 |

Per classe: pavimento 13376, motore 8669, Concilio 4118, studio 480, dominio 258.

### Il dominio in tre famiglie

| Famiglia | Righe | Quota di `src/kernel/` |
|---|---:|---:|
| la gente del mondo (`npc/`) | 5559 | 4,7 % |
| cataloghi e vocabolari | 1861 | 1,6 % |
| i modelli locali (il mondo del seme in TypeScript) | 1807 | 1,5 % |

### Il dominio, file per file

| File | Righe di dominio | Su | Che cosa |
|---|---:|---:|---|
| `ai/mock.ts` | 1480 | 1480 | i modelli locali: il mondo del seme scritto in TypeScript *(dall’intestazione)* |
| `npc/society.ts` | 940 | 940 | la società: il formato e le regole |
| `npc/life.ts` | 587 | 587 | il calendario delle vite lunghe |
| `worldlexicon.ts` | 559 | 559 | vocabolario: i nomi terrestri fuori posto *(dall’intestazione)* |
| `npc/worksites.ts` | 521 | 521 | i cantieri al lavoro |
| `npc/people.ts` | 508 | 508 | chi sono le persone |
| `npc/ventures.ts` | 506 | 506 | le imprese: il formato e le regole |
| `vehicleclaim.ts` | 461 | 461 | vocabolario: le parole che dicono un veicolo *(dall’intestazione)* |
| `npc/index.ts` | 414 | 414 | la facciata e il battito delle routine |
| `npc/forks.ts` | 305 | 305 | i bivi |
| `npc/lifetimes.ts` | 304 | 304 | le vite lunghe al lavoro |
| `npc/plots.ts` | 300 | 300 | le trame: il formato |
| `stamps.ts` | 262 | 646 | timbri: le forme e i nomi dei ruoli sono dominio, la posa, i lotti e il porto motore |
| `npc/places.ts` | 240 | 240 | dove vanno le persone |
| `ai/mockStructure.ts` | 226 | 226 | la struttura dei modelli locali *(dall’intestazione)* |
| `npc/talk.ts` | 214 | 214 | le persone parlano |
| `themes.ts` | 209 | 209 | catalogo: i sette temi della Genesi |
| `npc/stories.ts` | 195 | 195 | le trame che accadono |
| `furniture.ts` | 136 | 136 | catalogo: i mobili per funzione, a parole |
| `npc/away.ts` | 125 | 125 | la contabilità del fuori vista |
| `rides.ts` | 122 | 122 | catalogo: i mezzi di ogni ambientazione, a parole |
| `npc/trades.ts` | 119 | 119 | i mestieri e i depositi |
| `ai/mockVessel.ts` | 101 | 101 | la barca dei modelli locali *(dall’intestazione)* |
| `npc/outfits.ts` | 65 | 65 | gli abiti per mestiere |
| `precinct.ts` | 48 | 843 | gli impianti; il servizio (i corridori, le tinte) è dominio *(dall’intestazione)* |
| `npc/speech.ts` | 22 | 22 | le battute in fila |
| `kernel.ts` | 258 | 26901 | il servizio degli impianti e la colla verso `npc/` |

### Le parole di un mondo nel kernel: espressioni regolari con tre o più parole

111 espressioni in 26 file, 884 rami con una parola; 51 stanno in file di classe motore.

| File | Espressioni | Rami con una parola | La prima |
|---|---:|---:|---|
| `rides.ts` | 21 | 98 | `/\b(?:barc(?:a\|he\|hetta\|hette\|one\|oni)\|gozz[oi]\|sandol[oi]\|boats?\|rowboats?\|skiffs?\|dinghy…` (riga 30) |
| `furniture.ts` | 13 | 71 | `/\b(lett[oi]\|bed\|branda\|giaciglio\|culla\|cuccett)/` (riga 36) |
| `npc/society.ts` | 12 | 57 | `/dorm\|riposa\|letto\|sonn/` (riga 31) |
| `cellar.ts` | 11 | 66 | `/\b(botte\|botti\|barile\|barili\|barrel\|barrels\|cask\|casks\|tino\|tini)\b/` (riga 214) |
| `align.ts` | 6 | 45 | `/\bbinar[io]\|ferrovi\|\brotai[ae]\|tranviar\|railway\|railroad\|\brails?\b\|tramway\|tram ?lines?…` (riga 34) |
| `stations.ts` | 6 | 127 | `/^(stazion(?:e\|i\|cina)\|fermat[ae]\|banchin[ae]\|pensilin[ae]\|scal[oi]\|capolinea\|caselli?\|cas…` (riga 44) |
| `ai/mock.ts` | 5 | 16 | `/leggera\|bassa\|meno/i` (riga 356) |
| `cover.ts` | 5 | 59 | `/\bgran[oi]\b\|frument\|\bspig\|\bmess[ei]\b\|\borz[oi]\b\|\bsegale\|\bwheat\|\bcornfield\|\bbarle…` (riga 174) |
| `stamps.ts` | 5 | 28 | `/ponte\|levatoi\|bridge/i` (riga 46) |
| `complex.ts` | 4 | 78 | `/\b(casa\|case\|casette\|borgo\|borghi\|villaggio\|villaggi\|paese\|paesi\|quartiere\|quartieri\|isol…` (riga 755) |
| `grain.ts` | 3 | 25 | `/massicciat\|\bbinar\|ferrovi\|\brotai\|ballast\|railway\|railroad\|\brails?\b\|\btracks?\b/` (riga 55) |
| `inset.ts` | 3 | 33 | `/massicciat\|\bbinar\|ferrovi\|\brotai\|ballast\|railway\|railroad\|\brails?\b\|\btracks?\b/` (riga 39) |
| `wearing.ts` | 3 | 43 | `/\b(?:elm[oi]\|elmett[oi]\|cappell[oi]\|cappucc(?:io\|i)\|berrett[oi]\|cuffi[ae]\|copricap[oi]\|tu…` (riga 39) |
| `vehicleclaim.ts` | 2 | 41 | `/relitt\|rottam\|carcass\|arenat\|affondat\|naufragat\|sfasciat\|\brott[oaei]\b\|in secca\|in botti…` (riga 46) |
| `ai/subscription.ts` | 1 | 3 | `/^model\.(sculpt\|resculpt\|part)$/` (riga 42) |
| `cards.ts` | 1 | 15 | `/^(genesis\.\|library\.\|council\.\|plot\.\|review\.\|npc\.dialogue$\|forge\.fix$\|model\.(sculpt…` (riga 142) |
| `coherence.ts` | 1 | 6 | `/vetr\|glass\|finestr\|window\|oblò\|lucernar/i` (riga 25) |
| `interior.ts` | 1 | 15 | `/pasture\|paddock\|pen\|fold\|barn\|stable\|stall\|byre\|coop\|sty\|corral\|meadow\|pascol\|recint\|ovil…` (riga 115) |
| `kernel.ts` | 1 | 3 | `/liquid\|wall\|door/` (riga 4793) |
| `npc/jobs.ts` | 1 | 6 | `/^(home\|work\|square\|venture)$\|^(tile\|entity):(.+)$/` (riga 75) |
| `npc/places.ts` | 1 | 5 | `/letto\|giaciglio\|branda\|pagliericcio\|amaca/i` (riga 69) |
| `npc/plots.ts` | 1 | 16 | `/(?<![\p{L}])(?:scriv\|legg\|tess\|cuc\|cucin\|compr\|vend\|firm\|macin\|forgi\|cont\|preg\|parl\|dic\|r…` (riga 149) |
| `npc/worksites.ts` | 1 | 4 | `/bambin\|neonat\|infan\|piccol/i` (riga 87) |
| `screens.ts` | 1 | 10 | `/^(trama\|trame\|persone\|società\|contenuti\|nascita\|incantesimo\|ricetta scoperta\|azione impar…` (riga 53) |
| `streets.ts` | 1 | 6 | `/marciapied\|\bsidewalks?\b\|\bpavements?\b\|footpath\|\bkerb\|\bcurbs?\b/` (riga 54) |

### I moduli del seme che il kernel nomina (mai `core.*`)

25 citazioni in 7 file, di 24 moduli su 51.

| File | Citazioni | Moduli |
|---|---:|---|
| `internalNames.ts` | 18 | `sys.work`, `job.woodcutter`, `job.farmer`, `job.cook`, `job.smith`, `job.guard`, `job.clerk`, `job.merchant`, `job.innkeeper`, `job.shepherd`, `job.fisher`, `job.priest`, `job.scribe`, `item.scissors`, `obj.counter`, `obj.chest`, `obj.cupboard`, `obj.bed` |
| `stations.ts` | 2 | `object.timetable`, `object.shelter` |
| `kernel.ts` | 1 | `vehicle.capsule` |
| `netgenesis.ts` | 1 | `world.nets` |
| `npc/jobs.ts` | 1 | `sys.work` |
| `validator.ts` | 1 | `npc.villager` |
| `wreck.ts` | 1 | `object.wreck` |

### Il seme, per confronto

590 file in `universe/`: 56 moduli (24 data, 8 system, 1 player, 1 item, 21 entity, 1 generator), 20 file Lua per 1320 righe, 331 KiB di JSON, 481 programmi XML per 2467 KiB, 132 KiB di testi.
Il Lua del seme è 1,1 % delle righe di `src/kernel/`.

### Ogni file

| File | Righe | Classe | Che cosa | Letto |
|---|---:|---|---|---|
| `agents/architect.ts` | 247 | Concilio | un agente del Concilio | intestazione |
| `agents/cartography.ts` | 1186 | Concilio | un agente del Concilio | intestazione |
| `agents/composer.ts` | 181 | Concilio | un agente del Concilio | intestazione |
| `agents/content.ts` | 800 | Concilio | un agente del Concilio | intestazione |
| `agents/council.ts` | 750 | Concilio | un agente del Concilio | intestazione |
| `agents/cover.ts` | 225 | Concilio | un agente del Concilio | intestazione |
| `agents/effects.ts` | 406 | Concilio | un agente del Concilio | intestazione |
| `agents/forge.ts` | 649 | Concilio | un agente del Concilio | intestazione |
| `agents/genesis.ts` | 838 | Concilio | un agente del Concilio | intestazione |
| `agents/mechanics.ts` | 144 | Concilio | un agente del Concilio | intestazione |
| `agents/minds.ts` | 698 | Concilio | un agente del Concilio | intestazione |
| `agents/nets.ts` | 174 | Concilio | un agente del Concilio | intestazione |
| `agents/parts.ts` | 170 | Concilio | un agente del Concilio | intestazione |
| `agents/physicist.ts` | 262 | Concilio | un agente del Concilio | intestazione |
| `agents/plans.ts` | 347 | Concilio | un agente del Concilio | intestazione |
| `agents/quarters.ts` | 549 | Concilio | un agente del Concilio | intestazione |
| `agents/scenographer.ts` | 246 | Concilio | un agente del Concilio | intestazione |
| `agents/sculptor.ts` | 1664 | Concilio | un agente del Concilio | intestazione |
| `agents/undermassing.ts` | 158 | Concilio | un agente del Concilio | intestazione |
| `ai/anthropic.ts` | 403 | pavimento | la via diretta ad Anthropic | intestazione |
| `ai/cache.ts` | 123 | pavimento | le cache esplicite | intestazione |
| `ai/compatible.ts` | 88 | pavimento | l’endpoint compatibile | intestazione |
| `ai/decisions.ts` | 228 | pavimento | le decisioni chiuse | intestazione |
| `ai/gemini.ts` | 211 | pavimento | Gemini | intestazione |
| `ai/mock.ts` | 1480 | dominio | i modelli locali: il mondo del seme scritto in TypeScript | intestazione |
| `ai/mockStructure.ts` | 226 | dominio | la struttura dei modelli locali | intestazione |
| `ai/mockVessel.ts` | 101 | dominio | la barca dei modelli locali | intestazione |
| `ai/models.ts` | 124 | pavimento | lo strato dei modelli | intestazione |
| `ai/openrouter.ts` | 528 | pavimento | OpenRouter | intestazione |
| `ai/prices.ts` | 202 | pavimento | i prezzi | intestazione |
| `ai/subscription.ts` | 401 | pavimento | la coda degli abbonamenti | intestazione |
| `ai/usage.ts` | 313 | pavimento | i consumi | intestazione |
| `air.ts` | 91 | pavimento | il respiro: fisica dei corpi | intestazione |
| `align.ts` | 181 | motore | bracci dei terreni allineati | intestazione |
| `archive.ts` | 230 | studio | il Concilio in carne e ossa | intestazione |
| `atlas.ts` | 478 | motore | la geografia del mondo | intestazione |
| `automata.ts` | 2383 | motore | automi cellulari | intestazione |
| `balconies.ts` | 186 | motore | balconi dei complessi | intestazione |
| `bench.ts` | 391 | pavimento | il banco: collaudo dei sistemi | intestazione |
| `bible.ts` | 165 | studio | il leggio della Biblioteca | intestazione |
| `block.ts` | 265 | motore | il lotto di più luoghi | intestazione |
| `brickfabric.ts` | 362 | motore | maschere e funzioni delle stanze | intestazione |
| `brickproof.ts` | 367 | pavimento | la prova di un set a piedi | intestazione |
| `bricks.ts` | 802 | motore | il set strutturale | intestazione |
| `bring.ts` | 298 | pavimento | le carte portate | intestazione |
| `brokencards.ts` | 168 | pavimento | le carte guaste | intestazione |
| `bundle.ts` | 8 | pavimento | il seme impacchettato | intestazione |
| `campaign.ts` | 245 | Concilio | le direttive del master nei prompt | intestazione |
| `campaignEdit.ts` | 118 | pavimento | la campagna dal sito | intestazione |
| `cards.ts` | 477 | pavimento | le carte: chi ha scritto e chi paga | intestazione |
| `carrier.ts` | 217 | pavimento | «portato da»: regola 10 | intestazione |
| `cellar.ts` | 260 | motore | le cantine | intestazione |
| `chain.ts` | 107 | studio | la catena della Sala sistemi | intestazione |
| `chunks.ts` | 100 | pavimento | i piani dei luoghi su disco | intestazione |
| `cleantext.ts` | 17 | pavimento | testo di un giocatore, pulito | intestazione |
| `climb.ts` | 298 | pavimento | l’arrampicata: regola 10 | intestazione |
| `clone.ts` | 120 | pavimento | il clone di un universo | intestazione |
| `coefficients.ts` | 745 | Concilio | le manopole e il censimento dei compiti | intestazione |
| `coherence.ts` | 208 | motore | la coerenza delle facciate in numeri | intestazione |
| `complex.ts` | 3195 | motore | il complesso | intestazione |
| `complexinterior.ts` | 600 | motore | gli interni dei complessi | intestazione |
| `complexpasses.ts` | 1067 | motore | facciate e tetti dei complessi | intestazione |
| `complexplan.ts` | 1920 | motore | la planimetria dei complessi | intestazione |
| `complexprops.ts` | 571 | motore | i props dei complessi | intestazione |
| `complexunder.ts` | 1005 | motore | il sottosuolo dei complessi | intestazione |
| `compose.ts` | 345 | motore | il compositore dei luoghi | intestazione |
| `content.ts` | 191 | motore | il registro dei contenuti | intestazione |
| `corona.ts` | 901 | studio | la corona come studio | intestazione |
| `course.ts` | 553 | motore | il corso delle acque in un luogo | intestazione |
| `cover.ts` | 335 | motore | la copertura dei terreni | intestazione |
| `credits.ts` | 208 | pavimento | i crediti | intestazione |
| `crossings.ts` | 281 | motore | guadi e passerelle | intestazione |
| `currents.ts` | 76 | motore | l’acqua che scorre | intestazione |
| `cut.ts` | 51 | motore | lo scavo del layout | intestazione |
| `deferred.ts` | 456 | Concilio | la generazione differita | intestazione |
| `delve.ts` | 1372 | motore | gli ipogei | intestazione |
| `distributions.ts` | 464 | motore | i pesi della libreria | intestazione |
| `district.ts` | 79 | motore | il distretto | intestazione |
| `districtsheet.ts` | 101 | motore | il foglio del distretto | intestazione |
| `dive.ts` | 95 | pavimento | l’immersione: regola 10 | intestazione |
| `doors.ts` | 476 | pavimento | le porte vere: regola 10 | intestazione |
| `ecs.ts` | 66 | pavimento | ECS | intestazione |
| `events.ts` | 17 | pavimento | il bus degli eventi | intestazione |
| `faults.ts` | 60 | pavimento | il registro dei guasti | intestazione |
| `fieldway.ts` | 532 | motore | le vie del campo | intestazione |
| `fitted.ts` | 207 | motore | i mobili come cose del mondo | intestazione |
| `forms.ts` | 2298 | motore | le forme dei modelli | intestazione |
| `fourthwall.ts` | 397 | pavimento | la quarta parete: regola 0 | intestazione |
| `furnish.ts` | 981 | motore | l’arredo a regole | intestazione |
| `furniture.ts` | 136 | dominio | catalogo: i mobili per funzione, a parole | per intero |
| `gameSetup.ts` | 85 | pavimento | la partita scelta alla Genesi | intestazione |
| `grain.ts` | 110 | motore | la grana del suolo | intestazione |
| `graph.ts` | 744 | motore | il grafo del mondo | intestazione |
| `handmade.ts` | 372 | pavimento | le carte fatte a mano | intestazione |
| `heritage.ts` | 118 | pavimento | l’eredità dei cloni | intestazione |
| `homes.ts` | 114 | motore | case e garage dei complessi | intestazione |
| `hydro.ts` | 1940 | motore | l’idrografia | intestazione |
| `hydrosample.ts` | 231 | motore | i campioni del foglio | intestazione |
| `hydroworld.ts` | 143 | motore | i fogli a mondo acceso | intestazione |
| `input.ts` | 156 | pavimento | i tasti come azioni | intestazione |
| `inset.ts` | 93 | motore | il rientro dei terreni | intestazione |
| `interior.ts` | 838 | motore | gli interni: misura e guardia | intestazione |
| `interiordirector.ts` | 185 | Concilio | il direttore degli interni | intestazione |
| `internalNames.ts` | 1707 | pavimento | la tabella della lingua interna | intestazione |
| `inventory.ts` | 214 | motore | gli inventari | intestazione |
| `islands.ts` | 459 | motore | l’arcipelago | intestazione |
| `itemrename.ts` | 41 | Concilio | la rinomina degli oggetti | intestazione |
| `itemuse.ts` | 367 | motore | a che cosa serve una cosa | intestazione |
| `language.ts` | 76 | pavimento | la lingua del mondo | intestazione |
| `lathe.ts` | 142 | studio | il tornio della Galleria | intestazione |
| `layout.ts` | 444 | motore | dalla bozza al luogo | intestazione |
| `library.ts` | 308 | Concilio | le mancanze della libreria | intestazione |
| `librarydirector.ts` | 128 | Concilio | il direttore della libreria | intestazione |
| `libraryround.ts` | 79 | Concilio | il giro della libreria | intestazione |
| `magic.ts` | 108 | pavimento | il validatore delle rune nuove | intestazione |
| `massing.ts` | 601 | motore | le masse dei complessi | intestazione |
| `migrations.ts` | 1648 | pavimento | le migrazioni | intestazione |
| `mj.ts` | 451 | motore | il motore di riscrittura dei layout | intestazione |
| `modeldirector.ts` | 519 | Concilio | il direttore dei modelli | intestazione |
| `moving.ts` | 282 | pavimento | prendere e posare: regola 10 | intestazione |
| `names.ts` | 367 | motore | la riserva dei nomi | intestazione |
| `nature.ts` | 425 | pavimento | la natura del mondo e la sua fisica | intestazione |
| `netgenesis.ts` | 260 | Concilio | la Genesi delle reti | intestazione |
| `netlua.ts` | 191 | motore | le reti per Lua | intestazione |
| `netproof.ts` | 181 | pavimento | la prova di un tipo di rete | intestazione |
| `netseat.ts` | 932 | motore | la sede delle reti | intestazione |
| `netsign.ts` | 437 | motore | la firma delle reti | intestazione |
| `netsite.ts` | 402 | motore | i cantieri delle reti | intestazione |
| `netspots.ts` | 375 | motore | i posti delle reti | intestazione |
| `netunder.ts` | 527 | motore | le reti sotto terra | intestazione |
| `network.ts` | 603 | pavimento | la rete di un luogo: regola 10 | intestazione |
| `npc/away.ts` | 125 | dominio | la contabilità del fuori vista | per intero |
| `npc/forks.ts` | 305 | dominio | i bivi | per intero |
| `npc/host.ts` | 182 | pavimento | la porta di npc/ | per intero |
| `npc/index.ts` | 414 | dominio | la facciata e il battito delle routine | per intero |
| `npc/jobDirector.ts` | 161 | Concilio | il direttore dei mestieri | per intero |
| `npc/jobs.ts` | 367 | motore | lo schema dei programmi dei mestieri | per intero |
| `npc/life.ts` | 587 | dominio | il calendario delle vite lunghe | per intero |
| `npc/lifetimes.ts` | 304 | dominio | le vite lunghe al lavoro | per intero |
| `npc/model.ts` | 22 | pavimento | la faccia dei dati | per intero |
| `npc/outfits.ts` | 65 | dominio | gli abiti per mestiere | per intero |
| `npc/people.ts` | 508 | dominio | chi sono le persone | per intero |
| `npc/places.ts` | 240 | dominio | dove vanno le persone | per intero |
| `npc/plots.ts` | 300 | dominio | le trame: il formato | per intero |
| `npc/reserve.ts` | 247 | motore | la riserva degli individui | per intero |
| `npc/route.ts` | 260 | motore | A*: la via fra due caselle | per intero |
| `npc/society.ts` | 940 | dominio | la società: il formato e le regole | per intero |
| `npc/speech.ts` | 22 | dominio | le battute in fila | per intero |
| `npc/stories.ts` | 195 | dominio | le trame che accadono | per intero |
| `npc/talk.ts` | 214 | dominio | le persone parlano | per intero |
| `npc/trades.ts` | 119 | dominio | i mestieri e i depositi | per intero |
| `npc/ventureplans.ts` | 210 | Concilio | le imprese che scrive il Narratore | per intero |
| `npc/ventures.ts` | 506 | dominio | le imprese: il formato e le regole | per intero |
| `npc/worksites.ts` | 521 | dominio | i cantieri al lavoro | per intero |
| `openings.ts` | 677 | motore | le aperture dei complessi | intestazione |
| `overhang.ts` | 41 | motore | l’ingombro oltre i lotti | intestazione |
| `paths.ts` | 40 | pavimento | i percorsi ammessi | intestazione |
| `placing.ts` | 303 | pavimento | posare sui mobili: regola 10 | intestazione |
| `planets.ts` | 357 | motore | i pianeti | intestazione |
| `planfabric.ts` | 455 | motore | il set veste la planimetria | intestazione |
| `planproof.ts` | 242 | pavimento | la prova delle planimetrie | intestazione |
| `precinct.ts` | 843 | motore 795, dominio 48 | gli impianti; il servizio (i corridori, le tinte) è dominio | intestazione |
| `prelude.lua` | 1154 | pavimento | il preludio: limiti e API di Lua | per intero |
| `promises.ts` | 767 | Concilio | le promesse dei testi del Concilio | intestazione |
| `reach.ts` | 108 | Concilio | il raggio di ciò che costa | intestazione |
| `regenerate.ts` | 789 | Concilio | la rigenerazione dei modelli | intestazione |
| `relief.ts` | 1351 | motore | il rilievo | intestazione |
| `repo.ts` | 276 | pavimento | il repository dell’universo | intestazione |
| `reshape.ts` | 139 | Concilio | il Fisico a mondo acceso | intestazione |
| `reuse.ts` | 217 | Concilio | il riuso delle strutture | intestazione |
| `rides.ts` | 122 | dominio | catalogo: i mezzi di ogni ambientazione, a parole | per intero |
| `rng.ts` | 68 | pavimento | il caso deterministico | intestazione |
| `roleinteriors.ts` | 135 | motore | gli interni per ruolo | intestazione |
| `runes.ts` | 130 | pavimento | le rune sul tappeto | intestazione |
| `safereturn.ts` | 91 | pavimento | il rientro sicuro | intestazione |
| `sandbox.ts` | 663 | pavimento | la sandbox di Lua | per intero |
| `scoredirector.ts` | 109 | Concilio | il direttore dei brani | intestazione |
| `screens.ts` | 220 | studio | gli schermi della Direzione | intestazione |
| `seatworks.ts` | 242 | motore | le opere delle reti | intestazione |
| `sheet.ts` | 227 | motore | il foglio della catena delle scale | intestazione |
| `shortfalls.ts` | 148 | Concilio | le mancanze del Concilio | intestazione |
| `situation.ts` | 131 | studio | il tavolo della Direzione | intestazione |
| `stamps.ts` | 646 | dominio 262, motore 384 | timbri: le forme e i nomi dei ruoli sono dominio, la posa, i lotti e il porto motore | per intero |
| `stations.ts` | 304 | motore | le stazioni | intestazione |
| `steps.ts` | 14 | pavimento | il lavoro a passi | intestazione |
| `store.ts` | 98 | pavimento | il magazzino dei moduli | intestazione |
| `strata.ts` | 552 | motore | gli strati | intestazione |
| `streets.ts` | 162 | motore | le strade larghe | intestazione |
| `swim.ts` | 63 | pavimento | il nuoto: regola 10 | intestazione |
| `teleport.ts` | 27 | pavimento | il teleport di sviluppo | intestazione |
| `terrainrepair.ts` | 185 | Concilio | la riparazione dei terreni | intestazione |
| `themes.ts` | 209 | dominio | catalogo: i sette temi della Genesi | per intero |
| `track.ts` | 831 | motore | i binari | intestazione |
| `trains.ts` | 413 | motore | i treni e il servizio a orario | intestazione |
| `types.ts` | 691 | pavimento | gli schemi dei manifest | intestazione |
| `underground.ts` | 158 | motore | vedere sotto terra | intestazione |
| `undernet.ts` | 262 | motore | le reti sotterranee del mondo | intestazione |
| `universe.ts` | 232 | pavimento | la scoperta dei moduli | intestazione |
| `universes.ts` | 908 | pavimento | i due repository e il seme | intestazione |
| `validator.ts` | 1156 | pavimento | il validatore | intestazione |
| `vehicle.ts` | 666 | pavimento | il veicolo: regola 10 | intestazione |
| `vehicleclaim.ts` | 461 | dominio | vocabolario: le parole che dicono un veicolo | intestazione |
| `version.ts` | 185 | pavimento | la versione del kernel | intestazione |
| `wandererIds.ts` | 49 | pavimento | chi è un viandante | intestazione |
| `wanderers.ts` | 219 | pavimento | i viandanti | intestazione |
| `water.ts` | 255 | motore | l’automa dell’acqua | intestazione |
| `wavewhy.ts` | 325 | motore | perché l’onda non chiude | intestazione |
| `wearing.ts` | 133 | motore | ciò che si indossa | intestazione |
| `wind.ts` | 221 | motore | il vento | intestazione |
| `windborne.ts` | 312 | motore | ciò che il vento porta | intestazione |
| `worldPace.ts` | 53 | pavimento | il ritmo del mondo | intestazione |
| `worldlexicon.ts` | 559 | dominio | vocabolario: i nomi terrestri fuori posto | intestazione |
| `worldnet.ts` | 2848 | motore | le reti del mondo | intestazione |
| `worldparts.ts` | 338 | Concilio | le parti del mondo dello Scultore | intestazione |
| `wreck.ts` | 108 | pavimento | il relitto | intestazione |
