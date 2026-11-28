# La misura di A1-11 (T536): i modelli di mxgmn come esempi

Dal T536 lo Scultore ha una terza fonte di esempi, per mestiere, dopo la sua sezione e prima degli esempi della libreria
([`markov-allineamento.md`](../markov-allineamento.md) § 4 e § 8, riga A1-11; la risposta 7 dell'autore a T500; ADR-0281): file del seme in
`prompts/agents/sculptor/mxgmn/`, con l'attribuzione e la licenza MIT accanto. Al Paesaggista tre terreni del repository di mxgmn interi
(Hills, River, OpenCave3D), che nel nostro dialetto e con la semantica del contratto 0.11 crescono voxel per voxel come il C# dell'originale;
al Capomastro e all'Architetto un estratto commentato di SeaVilla e ModernHouse (i ponti che si provano e si disfano, la via che la meta
ferma, i corridoi fra le porte a coppie, il camminatore che apre le porte fra le stanze), mai il modello intero; agli altri mestieri niente
(l'originale non ha mobili, figure, capi né mezzi). Con `countTokens` (gratis), prima (la misura di A1-10) e dopo:

| | token | chi lo legge |
|---|---:|---|
| gli esempi di mxgmn del Paesaggista (`landscaper.md`, 2 650 caratteri) | 799 | ogni richiesta del Paesaggista |
| l'estratto di SeaVilla e ModernHouse (`buildings.md`, 5 200 caratteri) | 1 538 | ogni richiesta del Capomastro e dell'Architetto |

Il sistema del Paesaggista cresce di 799 token (la differenza di 1 014 nella tabella dello script conta anche i bracci delle linee di T549,
+215 alla sezione, arrivati dopo A1-10); quello del Capomastro e dell'Architetto di 1 538; gli altri mestieri e le azioni restano uguali.
L'estratto sta sotto i 2-3 mila token della risposta 7 e sotto `EXAMPLE_CHARS`; la parte è stabile (non cambia quando arriva un modello
migliore della libreria) e su OpenRouter ha il suo segno della cache: una richiesta del Capomastro va in quattro parti segnate
(`MAX_CACHE_MARKS`). Il rapporto intero, scritto dallo script, segue.

## Il prompt dello Scultore, richiesta per richiesta (T458, S1-S4)

Scritto da `npx vite-node lab/scripts/prompt-tokens.ts -- --scultore --conta --root ../../.. --prima docs/design/scultori-specializzati/misure-a1-10.json --json docs/design/scultori-specializzati/misure-a1-11.json --md docs/design/scultori-specializzati/misure-a1-11.md` il 2026-11-28, kernel 0.11.2: nessuna chiamata ai modelli (`countTokens` è gratis). Lo studio è [`../scultori-specializzati.md`](../scultori-specializzati.md).

Token: countTokens di Gemini (gemini-3.1-flash-lite). Risorse di models/ nella richiesta (tileset, campioni, regole da file): 0.

### Le richieste, una per tipo

| tipo | specialità | modello (Google, oggi) | sistema | di cui ruolo | di cui sezione | di cui esempi | principi, lingua, stile | richiesta | non serve | quota del totale | sistema prima | differenza | esempi della libreria |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| pebble | landscaper | gemini-3.1-flash-lite | 6577 | 3340 | 1094 | 637 | 708 | 47 | 293 | 4 % | 5563 | +1014 | pebble |
| rock | landscaper | gemini-3.1-flash-lite | 6658 | 3340 | 1094 | 718 | 708 | 56 | 293 | 4 % | 5644 | +1014 | rock |
| bush | landscaper | gemini-3.1-flash-lite | 6548 | 3340 | 1094 | 608 | 708 | 53 | 253 | 4 % | 5534 | +1014 | bush |
| tree | landscaper | gemini-3.1-flash-lite | 7324 | 3340 | 1094 | 1384 | 708 | 50 | 242 | 3 % | 6310 | +1014 | tree |
| object | joiner | gemini-3.1-flash-lite | 5017 | 3340 | 676 | 294 | 708 | 460 | 409 | 7 % | 5017 | 0 | forbici |
| object-tinted | joiner | gemini-3.1-flash-lite | 5017 | 3340 | 676 | 294 | 708 | 487 | 341 | 6 % | 5017 | 0 | forbici |
| object-worn | tailor | gemini-3.1-flash-lite | 5206 | 3340 | 865 | 294 | 708 | 72 | 67 | 1 % | 5206 | 0 | forbici |
| furniture | joiner | gemini-3.1-flash-lite | 5985 | 3340 | 676 | 1262 | 708 | 466 | 213 | 3 % | 5985 | 0 | furniture |
| person | figurist | gemini-3.8-flash | 5940 | 3340 | 571 | 1322 | 708 | 58 | 139 | 2 % | 5940 | 0 | person |
| animal | figurist | gemini-3.8-flash | 5876 | 3340 | 571 | 1258 | 708 | 47 | 179 | 3 % | 5876 | 0 | animal |
| beast | figurist | gemini-3.8-flash | 7391 | 3340 | 571 | 2773 | 708 | 50 | 105 | 1 % | 7391 | 0 | beast |
| monument | mason | gemini-4-argon | 7592 | 3340 | 732 | 1275 | 708 | 546 | 403 | 5 % | 6054 | +1538 | monument |
| building | mason | gemini-4-argon | 8561 | 3340 | 732 | 2244 | 708 | 546 | 202 | 2 % | 7023 | +1538 | building |
| structure-medium | mason | gemini-4-argon | 8561 | 3340 | 732 | 2244 | 708 | 568 | 129 | 1 % | 7023 | +1538 | building |
| structure-large | architect | gemini-4-argon | 8540 | 6295 | 0 | 0 | 708 | 1577 | 0 | 0 % | 7003 | +1537 | — |
| structure-fort | architect | gemini-4-argon | 8540 | 6295 | 0 | 0 | 708 | 1838 | 0 | 0 % | 7003 | +1537 | — |
| vessel | coachbuilder | gemini-4-argon | 5905 | 3340 | 787 | 1071 | 708 | 550 | 0 | 0 % | 5905 | 0 | vessel |
| action | actions | gemini-3.1-flash-lite | 3272 | 1889 | 676 | 0 | 708 | 1447 | 489 | 10 % | 3272 | 0 | — |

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
| sezione landscaper | class:arm | 61 | nessuno (su 4: pebble, rock, bush, tree) |
| sezione landscaper | class:rock | 43 | rock (su 4: pebble, rock, bush, tree) |
| sezione landscaper | class:bush | 39 | bush (su 4: pebble, rock, bush, tree) |
| sezione landscaper | class:tree | 50 | tree (su 4: pebble, rock, bush, tree) |
| sezione landscaper | trade:landscaper | 154 | tutti quelli che la leggono (4) |
| sezione landscaper | craft.wind | 44 | bush, tree (su 4: pebble, rock, bush, tree) |
| sezione landscaper | craft:landscaper | 295 | tutti quelli che la leggono (4) |
| sezione landscaper | other:Cover | 158 | tutti quelli che la leggono (4) |
| sezione landscaper | other:Arms | 154 | tutti quelli che la leggono (4) |
| esempi di mxgmn | mxgmn:landscaper | 799 | tutti quelli che la leggono (4) |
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
| esempi di mxgmn | mxgmn:buildings | 1538 | tutti quelli che la leggono (5) |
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
| **sezione landscaper** (Paesaggista) | | **1094** | |
| **sezione joiner** (Mobiliere) | | **676** | |
| **sezione tailor** (Sarto) | | **865** | |
| **sezione figurist** (Figurinista) | | **571** | |
| **sezione mason** (Capomastro) | | **732** | |
| **sezione coachbuilder** (Carrozziere) | | **787** | |
| **prompt dell’Architetto** | | **6295** | le strutture che crescono a regole |

Principi del Concilio 507, blocco «Lingua» 128, contesto dello Scultore (guida di stile della Genesi offline) 73 token.

### Il risparmio

Ripartizione del lavoro dello Scultore (modelli scolpiti negli universi veri, 21/11/2026): pebble 0, rock 2, bush 0, tree 7, object 3, object-tinted 84, object-worn 4, furniture 100, person 75, animal 1, beast 0, monument 27, building 71, structure-medium 5, structure-large 49, structure-fort 0, vessel 0; 1.91 chiamate a modello. Un'ora della lobby (HOUR, manopole a 1): 73 chiamate di «Modelli nuovi», 38.1 modelli. La Genesi offline chiede 12 modelli (object 1, furniture 1, object-tinted 4, person 1, tree 2, rock 2, cover 1). «Tolti rispetto a prima»: il sistema di ogni richiesta contro quello di `docs/design/scultori-specializzati/misure-a1-10.json`.

| via | ciò che non serve ancora, $ a chiamata (media pesata) | token che non servono ancora, a chiamata | token tolti rispetto a prima, a chiamata | $ tolti a chiamata | $ tolti per Genesi | $ tolti per ora di gioco | $ per ora di gioco di ciò che non serve | quota della spesa dello Scultore l’ora | gli esempi, $ l’ora | lo Scultore l’ora nella stima della lobby, $ |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Google, oggi | 0.0001 | 199 | -591 | -0.0011 | -0.0006 | -0.0786 | 0.0081 | 0 % | 0.062 | 1.160 |
| Google, dall’1/12 | 0.0002 | 199 | -591 | -0.0022 | -0.0006 | -0.1571 | 0.015 | 0 % | 0.114 | 1.786 |
| OpenRouter, dall’1/12 | 0.0001 | 199 | -591 | -0.0010 | -0.0006 | -0.0710 | 0.0074 | 0 % | 0.057 | 1.692 |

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
| landscaper (Paesaggista) | pebble, rock, bush, tree | 4434 | 293 | 4219 | +215 |
| joiner (Mobiliere) | object, object-tinted, furniture | 4016 | 409 | 4016 | 0 |
| tailor (Sarto) | object-worn | 4205 | 67 | 4205 | 0 |
| figurist (Figurinista) | person, animal, beast | 3911 | 179 | 3911 | 0 |
| mason (Capomastro) | monument, building, structure-medium | 4072 | 403 | 4072 | 0 |
| architect (Architetto) | structure-large, structure-fort | 6295 | 0 | 6295 | 0 |
| coachbuilder (Carrozziere) | vessel | 4127 | 0 | 4127 | 0 |
| actions (le azioni) | action | 2565 | 489 | 2565 | 0 |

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

Classi del gioco: pebble, cover, arm, rock, bush, tree, object, furniture, person, animal, beast, monument, building, structure, vessel.
