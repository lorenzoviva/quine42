# La misura di A1-10 (T535): il prompt dello Scultore con la semantica dell'originale

Il nucleo (`prompts/agents/sculptor.md`) e l'Architetto (`prompts/agents/sculptor/architect.md`) insegnano dal T535 ciò che il motore fa dal
contratto 0.11 (ADR-0278, [`markov-allineamento.md`](../markov-allineamento.md) § 8, riga A1-10): una `sequence` o un `markov` dentro un nodo è
un ciclo; `p` è la moneta della sola `prl`; `path` rifà finché una partenza raggiunge una meta; i nodi di una `map` sono i suoi figli e chiudono
la corsa; le forme come ancore e la crescita che varia; all'Architetto lo scheletro senza sequenze annidate, i piani a moneta su una cella
sola, le vie fra le porte con `path`. Prima e dopo con `countTokens` (gratis), la misura di prima nella stessa sessione sul kernel 0.11.0:

| | prima | dopo | differenza |
|---|---:|---:|---:|
| il nucleo (ogni mestiere) | 3 025 | 3 340 | +315 |
| di cui i nodi | 895 | 1 111 | +216 |
| di cui «How to sculpt well» | 532 | 600 | +68 |
| di cui le trappole | 96 | 127 | +31 |
| il nucleo delle azioni | 1 642 | 1 889 | +247 |
| la sezione del Paesaggista (il ramo che piega a moneta) | 863 | 879 | +16 |
| il prompt dell'Architetto | 6 048 | 6 295 | +247 |

Il sistema di ogni richiesta cresce di 315-331 token (247 l'Architetto e le azioni); i tetti dei test (`tests/sculptor-trades.test.ts`,
`tests/sculptor-structures.test.ts`) salgono di tanto, apposta. Il rapporto intero, scritto dallo script, segue.

## Il prompt dello Scultore, richiesta per richiesta (T458, S1-S4)

Scritto da `npx vite-node lab/scripts/prompt-tokens.ts -- --scultore --conta --prima <la --json di prima> --json docs/design/scultori-specializzati/misure-a1-10.json --md docs/design/scultori-specializzati/misure-a1-10.md` il 2026-11-28, kernel 0.11.0: nessuna chiamata ai modelli (`countTokens` è gratis). Lo studio è [`../scultori-specializzati.md`](../scultori-specializzati.md).

Token: countTokens di Gemini (gemini-3.1-flash-lite). Risorse di models/ nella richiesta (tileset, campioni, regole da file): 0.

### Le richieste, una per tipo

| tipo | specialità | modello (Google, oggi) | sistema | di cui ruolo | di cui sezione | di cui esempi | principi, lingua, stile | richiesta | non serve | quota del totale | sistema prima | differenza | esempi della libreria |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| pebble | landscaper | gemini-3.1-flash-lite | 5563 | 3340 | 879 | 637 | 708 | 47 | 232 | 4 % | 5232 | +331 | pebble |
| rock | landscaper | gemini-3.1-flash-lite | 5644 | 3340 | 879 | 718 | 708 | 56 | 232 | 4 % | 5313 | +331 | rock |
| bush | landscaper | gemini-3.1-flash-lite | 5534 | 3340 | 879 | 608 | 708 | 53 | 192 | 3 % | 5203 | +331 | bush |
| tree | landscaper | gemini-3.1-flash-lite | 6310 | 3340 | 879 | 1384 | 708 | 50 | 181 | 3 % | 5979 | +331 | tree |
| object | joiner | gemini-3.1-flash-lite | 5017 | 3340 | 676 | 294 | 708 | 460 | 409 | 7 % | 4702 | +315 | forbici |
| object-tinted | joiner | gemini-3.1-flash-lite | 5017 | 3340 | 676 | 294 | 708 | 487 | 341 | 6 % | 4702 | +315 | forbici |
| object-worn | tailor | gemini-3.1-flash-lite | 5206 | 3340 | 865 | 294 | 708 | 72 | 67 | 1 % | 4891 | +315 | forbici |
| furniture | joiner | gemini-3.1-flash-lite | 5985 | 3340 | 676 | 1262 | 708 | 466 | 213 | 3 % | 5670 | +315 | furniture |
| person | figurist | gemini-3.8-flash | 5940 | 3340 | 571 | 1322 | 708 | 58 | 139 | 2 % | 5625 | +315 | person |
| animal | figurist | gemini-3.8-flash | 5876 | 3340 | 571 | 1258 | 708 | 47 | 179 | 3 % | 5561 | +315 | animal |
| beast | figurist | gemini-3.8-flash | 7391 | 3340 | 571 | 2773 | 708 | 50 | 105 | 1 % | 7076 | +315 | beast |
| monument | mason | gemini-4-argon | 6054 | 3340 | 732 | 1275 | 708 | 546 | 403 | 6 % | 5739 | +315 | monument |
| building | mason | gemini-4-argon | 7023 | 3340 | 732 | 2244 | 708 | 546 | 202 | 3 % | 6708 | +315 | building |
| structure-medium | mason | gemini-4-argon | 7023 | 3340 | 732 | 2244 | 708 | 568 | 129 | 2 % | 6708 | +315 | building |
| structure-large | architect | gemini-4-argon | 7003 | 6295 | 0 | 0 | 708 | 1577 | 0 | 0 % | 6756 | +247 | — |
| structure-fort | architect | gemini-4-argon | 7003 | 6295 | 0 | 0 | 708 | 1838 | 0 | 0 % | 6756 | +247 | — |
| vessel | coachbuilder | gemini-4-argon | 5905 | 3340 | 787 | 1071 | 708 | 550 | 0 | 0 % | 5590 | +315 | vessel |
| action | actions | gemini-3.1-flash-lite | 3272 | 1889 | 676 | 0 | 708 | 1447 | 489 | 10 % | 3025 | +247 | — |

### Le parti del nucleo, delle sezioni e del prompt dell’Architetto

| dove | parte | token | chi la legge e la usa |
|---|---|---:|---|
| nucleo | intro | 153 | tutti quelli che la leggono (15) |
| nucleo | coordinates | 189 | tutti quelli che la leggono (15) |
| nucleo | program | 94 | tutti quelli che la leggono (15) |
| nucleo | palette | 411 | tutti quelli che la leggono (15) |
| nucleo | palette.colours | 168 | tutti quelli che la leggono (15) |
| nucleo | patterns | 220 | tutti quelli che la leggono (15) |
| nucleo | nodes | 1111 | tutti quelli che la leggono (15) |
| nucleo | look.field | 42 | tutti quelli che la leggono (15) |
| nucleo | look.observe | 38 | tutti quelli che la leggono (15) |
| nucleo | look.children | 195 | tutti quelli che la leggono (15) |
| nucleo | sculpt | 600 | tutti quelli che la leggono (15) |
| nucleo | traps | 127 | tutti quelli che la leggono (15) |
| sezione landscaper | class:pebble | 43 | pebble (su 4: pebble, rock, bush, tree) |
| sezione landscaper | class:cover | 56 | nessuno (su 4: pebble, rock, bush, tree) |
| sezione landscaper | class:rock | 43 | rock (su 4: pebble, rock, bush, tree) |
| sezione landscaper | class:bush | 39 | bush (su 4: pebble, rock, bush, tree) |
| sezione landscaper | class:tree | 50 | tree (su 4: pebble, rock, bush, tree) |
| sezione landscaper | trade:landscaper | 154 | tutti quelli che la leggono (4) |
| sezione landscaper | craft.wind | 44 | bush, tree (su 4: pebble, rock, bush, tree) |
| sezione landscaper | craft:landscaper | 295 | tutti quelli che la leggono (4) |
| sezione landscaper | other:Cover | 157 | tutti quelli che la leggono (4) |
| sezione joiner | class:object | 41 | object, object-tinted (su 4: object, object-tinted, furniture, action) |
| sezione joiner | class:furniture | 38 | furniture (su 4: object, object-tinted, furniture, action) |
| sezione joiner | trade:joiner | 27 | object, object-tinted, furniture (su 4: object, object-tinted, furniture, action) |
| sezione joiner | colour | 68 | object-tinted (su 4: object, object-tinted, furniture, action) |
| sezione joiner | other:Glass and water | 90 | object, object-tinted, furniture (su 4: object, object-tinted, furniture, action) |
| sezione joiner | craft.opening | 191 | furniture, action (su 4: object, object-tinted, furniture, action) |
| sezione joiner | craft.shelves | 72 | furniture (su 4: object, object-tinted, furniture, action) |
| sezione joiner | craft.carrying | 40 | furniture (su 4: object, object-tinted, furniture, action) |
| sezione joiner | craft.holding | 104 | object, object-tinted (su 4: object, object-tinted, furniture, action) |
| sezione joiner | craft:joiner | 9 | object, object-tinted, furniture (su 4: object, object-tinted, furniture, action) |
| sezione tailor | class:object | 41 | tutti quelli che la leggono (1) |
| sezione tailor | trade:tailor | 37 | tutti quelli che la leggono (1) |
| sezione tailor | worn | 503 | tutti quelli che la leggono (1) |
| sezione tailor | craft:tailor | 220 | tutti quelli che la leggono (1) |
| sezione tailor | colour | 67 | nessuno (su 1: object-worn) |
| sezione figurist | class:person | 52 | person (su 3: person, animal, beast) |
| sezione figurist | class:animal | 53 | animal (su 3: person, animal, beast) |
| sezione figurist | class:beast | 47 | beast (su 3: person, animal, beast) |
| sezione figurist | program.limbs | 61 | tutti quelli che la leggono (3) |
| sezione figurist | sculpt.people | 28 | tutti quelli che la leggono (3) |
| sezione figurist | trade:figurist | 24 | tutti quelli che la leggono (3) |
| sezione figurist | craft.fours | 39 | animal, beast (su 3: person, animal, beast) |
| sezione figurist | craft.hand | 80 | person, beast (su 3: person, animal, beast) |
| sezione figurist | craft:figurist | 189 | tutti quelli che la leggono (3) |
| sezione mason | class:monument | 42 | monument (su 3: monument, building, structure-medium) |
| sezione mason | class:building | 46 | building (su 3: monument, building, structure-medium) |
| sezione mason | class:structure | 58 | structure-medium (su 3: monument, building, structure-medium) |
| sezione mason | sizes | 61 | structure-medium (su 3: monument, building, structure-medium) |
| sezione mason | trade:mason | 107 | tutti quelli che la leggono (3) |
| sezione mason | craft.door | 122 | building, structure-medium (su 3: monument, building, structure-medium) |
| sezione mason | craft.windows | 49 | building, structure-medium (su 3: monument, building, structure-medium) |
| sezione mason | craft.roofs | 67 | building, structure-medium (su 3: monument, building, structure-medium) |
| sezione mason | craft.monument | 41 | monument (su 3: monument, building, structure-medium) |
| sezione mason | craft:mason | 141 | tutti quelli che la leggono (3) |
| architect | intro | 140 | tutti quelli che la leggono (2) |
| architect | What matters most: the composition comes from the concept | 239 | tutti quelli che la leggono (2) |
| architect | The measure of «done well»: the reference fort | 288 | tutti quelli che la leggono (2) |
| architect | The method: three levels, one program | 612 | tutti quelli che la leggono (2) |
| architect | A. The composition (the plan, a cell a third of a tile) | 1285 | tutti quelli che la leggono (2) |
| architect | Loops: grow until a mark stops it | 617 | tutti quelli che la leggono (2) |
| architect | Textures: `<convchain>` on the plan | 230 | tutti quelli che la leggono (2) |
| architect | What fits: the size decides what is built, not how big | 665 | tutti quelli che la leggono (2) |
| architect | B. The heights: columns by steps | 526 | tutti quelli che la leggono (2) |
| architect | C. The full scale: the doors, the parts, the facades | 828 | tutti quelli che la leggono (2) |
| architect | Under the ground: a cellar | 141 | tutti quelli che la leggono (2) |
| architect | A Gargantuan's full scale in pieces | 343 | tutti quelli che la leggono (2) |
| architect | What the game checks on every seed, at both sizes | 182 | tutti quelli che la leggono (2) |
| architect | How to answer, block by block | 212 | tutti quelli che la leggono (2) |
| sezione coachbuilder | class:vessel | 69 | tutti quelli che la leggono (1) |
| sezione coachbuilder | trade:coachbuilder | 25 | tutti quelli che la leggono (1) |
| sezione coachbuilder | vessels | 459 | tutti quelli che la leggono (1) |
| sezione coachbuilder | craft:coachbuilder | 236 | tutti quelli che la leggono (1) |
| nucleo delle azioni | intro | 153 | tutti quelli che la leggono (1) |
| nucleo delle azioni | coordinates | 189 | tutti quelli che la leggono (1) |
| nucleo delle azioni | program | 94 | tutti quelli che la leggono (1) |
| nucleo delle azioni | patterns | 220 | tutti quelli che la leggono (1) |
| nucleo delle azioni | nodes | 1111 | tutti quelli che la leggono (1) |
| nucleo delle azioni | traps | 127 | tutti quelli che la leggono (1) |
| **nucleo** | | **3340** | ogni mestiere tranne l’Architetto |
| **nucleo delle azioni** | | **1889** | le azioni |
| **sezione landscaper** (Paesaggista) | | **879** | |
| **sezione joiner** (Mobiliere) | | **676** | |
| **sezione tailor** (Sarto) | | **865** | |
| **sezione figurist** (Figurinista) | | **571** | |
| **sezione mason** (Capomastro) | | **732** | |
| **sezione coachbuilder** (Carrozziere) | | **787** | |
| **prompt dell’Architetto** | | **6295** | le strutture che crescono a regole |

Principi del Concilio 507, blocco «Lingua» 128, contesto dello Scultore (guida di stile della Genesi offline) 73 token.

### Il risparmio

Ripartizione del lavoro dello Scultore (modelli scolpiti negli universi veri, 21/11/2026): pebble 0, rock 2, bush 0, tree 7, object 3, object-tinted 84, object-worn 4, furniture 100, person 75, animal 1, beast 0, monument 27, building 71, structure-medium 5, structure-large 49, structure-fort 0, vessel 0; 1.91 chiamate a modello. Un'ora della lobby (HOUR, manopole a 1): 73 chiamate di «Modelli nuovi», 38.1 modelli. La Genesi offline chiede 12 modelli (object 1, furniture 1, object-tinted 4, person 1, tree 2, rock 2, cover 1). «Tolti rispetto a prima»: il sistema di ogni richiesta contro quello di `.tmp/prima.json`.

| via | ciò che non serve ancora, $ a chiamata (media pesata) | token che non servono ancora, a chiamata | token tolti rispetto a prima, a chiamata | $ tolti a chiamata | $ tolti per Genesi | $ tolti per ora di gioco | $ per ora di gioco di ciò che non serve | quota della spesa dello Scultore l’ora | gli esempi, $ l’ora | lo Scultore l’ora nella stima della lobby, $ |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Google, oggi | 0.0001 | 197 | -303 | -0.0002 | -0.0007 | -0.0170 | 0.0081 | 0 % | 0.062 | 1.160 |
| Google, dall’1/12 | 0.0002 | 197 | -303 | -0.0004 | -0.0007 | -0.0314 | 0.015 | 0 % | 0.114 | 1.786 |
| OpenRouter, dall’1/12 | 0.0001 | 197 | -303 | -0.0002 | -0.0007 | -0.0156 | 0.0074 | 0 % | 0.057 | 1.692 |

### Gli esempi di ogni richiesta, nel seme e negli universi veri (T467)

Prima: i primi due programmi della famiglia, quelli a mano davanti. Dopo (`examplesFor`): un modello a mano del seme della classe (il generico per primo, nella scatola della richiesta) e, se c’è, il migliore dell’universo della stessa classe, taglia e densità con voto ≥ 6 (il voto fra parentesi). Ogni cella: gli esempi, poi i token della loro sezione.

| tipo | seme, prima | seme, dopo |
|---|---|---|
| pebble | pebble + rock: 1346 | pebble: 637 |
| rock | rock + masso-muschioso: 1376 | rock: 718 |
| bush | bush + cespuglio-con-bacche: 1226 | bush: 608 |
| tree | tree + quercia: 3157 | tree: 1384 |
| object | object + forbici: 933 | forbici: 294 |
| object-tinted | object + forbici: 933 | forbici: 294 |
| object-worn | object + forbici: 933 | forbici: 294 |
| furniture | barile + falo: 2338 | furniture: 1262 |
| person | viandante + contadina: 5295 | person: 1322 |
| animal | animal + viandante: 3659 | animal: 1258 |
| beast | beast + animal: 4022 | beast: 2773 |
| monument | monument + corona-totem: 7104 | monument: 1275 |
| building | pozzo + building: 4513 | building: 2244 |
| structure-medium | structure + fattoria: 6367 | building: 2244 |
| structure-large | — | — |
| structure-fort | — | — |
| vessel | vessel + capsule: 2014 | vessel: 1071 |

| via | seme, prima | seme, dopo |
|---|---:|---:|
| Google, oggi, gli esempi in $ l’ora | 0.174 | 0.062 |
| Google, dall’1/12, gli esempi in $ l’ora | 0.312 | 0.114 |
| OpenRouter, dall’1/12, gli esempi in $ l’ora | 0.160 | 0.057 |
| token di esempi a chiamata (media pesata) | 2580 | 964 |

### Le specialità: ciò che leggono

| specialità | richieste | ruolo e sezione | di cui non serve (la richiesta che ne usa meno) | ruolo e sezione di prima | differenza |
|---|---|---:|---:|---:|---:|
| landscaper (Paesaggista) | pebble, rock, bush, tree | 4219 | 232 | 3888 | +331 |
| joiner (Mobiliere) | object, object-tinted, furniture | 4016 | 409 | 3701 | +315 |
| tailor (Sarto) | object-worn | 4205 | 67 | 3890 | +315 |
| figurist (Figurinista) | person, animal, beast | 3911 | 179 | 3596 | +315 |
| mason (Capomastro) | monument, building, structure-medium | 4072 | 403 | 3757 | +315 |
| architect (Architetto) | structure-large, structure-fort | 6295 | 0 | 6048 | +247 |
| coachbuilder (Carrozziere) | vessel | 4127 | 0 | 3812 | +315 |
| actions (le azioni) | action | 2565 | 489 | 2318 | +247 |

### I candidati del few-shot

| esempio | caratteri | token |
|---|---:|---:|
| il forte dell’autore, intero (forte-handmade.xml) | 25.949 | 10.354 |
| il forte: il ciclo che allarga il mastio (<markov> con l’uscita z) | 329 | 131 |
| il forte: il cortile a bracci che si fermano a caso (il primo <markov>) | 352 | 118 |
| il forte: i piani del mastio, uno dopo l’altro finché il 50 % lo ferma | 2865 | 1125 |
| il forte: le viste in testo (forte-v1-viste.txt) | 14.445 | 2894 |
| riferimento del banco: forte.xml | 24.819 | 9685 |
| riferimento del banco: palazzina.xml | 25.884 | 10.331 |
| riferimento del banco: tempio.xml | 14.389 | 6453 |
| riferimento del banco: cantiere.xml | 9076 | 3758 |
| riferimento del banco: cantina.xml | 10.876 | 4503 |
| la villetta offline (MOCK_STRUCTURE_PROGRAM) | 12.892 | 4616 |
| parte del seme: part-battlements.xml | 1991 | 743 |
| parte del seme: part-cellar.xml | 8651 | 4408 |
| parte del seme: part-door.xml | 1989 | 707 |
| parte del seme: part-leaf.xml | 3555 | 1317 |
| parte del seme: part-slits.xml | 2096 | 817 |
| parte del seme: part-stair.xml | 6228 | 2797 |
| parte del seme: part-wheel.xml | 12.484 | 5743 |
| parte del seme: part-window.xml | 5022 | 2148 |

Classi del gioco: pebble, cover, rock, bush, tree, object, furniture, person, animal, beast, monument, building, structure, vessel.
