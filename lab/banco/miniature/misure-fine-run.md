# Le strutture dei sei universi alla fine della run 4 (T675)

Uscita di `npx vite-node lab/scripts/strutture-in-miniatura.ts -- $R4/{neapolis,orichalcum,sidera,astra,thalassa,aurora} --raggio 3 --foto lab/banco/miniature/foto --anche obj-torchio-da-stampa-di-ghi` (vedi `README.md`).

## neapolis

- universo: nome «aurora», setting neapolis, complessi accesi; il modulo dei complessi: neapolis; casa comune sua
- lotti entro 3 luoghi dal centro: 14; col generico del seme al posto del modello che manca: 0 (Casa a graticcio 0, Casetta 0); case comuni del seme: 0; complessi 4

| modello | voce (classe, taglia, vpt) | da dove | lotti | come si mostra (caselle) | piani raggiunti · soffitto · porta · file di finestre | perché |
|---|---|---|---|---|---|---|
| `casa-comune-structure-db3e2a36` «condomini di cinque-dieci piani in intonaco beige » | structure, large, 16 | Scultore (ModelDirector), 01/12 20:13 | 6 in 4 luoghi (-1,-1; -1,0; 0,-1; 0,0): 5×5 del Cartografo (quartiere-condomini) | 5,94 × 5,94 × 4,69 | 2 · 1.94 · 1.88 · 2 | oltre il lotto (5.94 su 5) |
| `struttura-il-forno-di-quartiere-d-medium` «il forno di quartiere di Ortensia, con la bottega » | structure, medium, 20 | Scultore (ModelDirector), 01/12 20:34 | 2 in 2 luoghi (0,-1; 0,0): 5×5 del Cartografo (quartiere-condomini) | 2,30 × 1,90 × 2,00 | 0 · 0 · 1.55 · 1 | piccola sul lotto (46 %) |
| `struttura-il-condominio-dal-porto-medium` «il condominio dal portone verde con la cantina com» | structure, medium, 20 | Scultore (ModelDirector), 01/12 20:58 | 1 in 1 luoghi (-1,-1): 5×5 del Cartografo (quartiere-condomini) | 2,25 × 1,85 × 2,00 | 0 · 0 · 1.5 · 2 | piccola sul lotto (45 %); piani in miniatura (2 file di finestre, 1 caselle l'una) |
| `struttura-la-palazzina-del-forno--medium` «la palazzina del forno di Ortensia, con la bottega» | structure, medium, 20 | Scultore (ModelDirector), 01/12 20:46 | 1 in 1 luoghi (-1,0): 5×5 del Cartografo (quartiere-condomini) | 2,25 × 1,75 × 2,00 | 0 · 0 · 1.55 · 1 | piccola sul lotto (45 %) |

| cosa | classe | modello disegnato | luoghi | come si mostra (caselle) |
|---|---|---|---|---|
| `obj.pupazzo-di-neve-con-la-s` | monument | `obj-pupazzo-di-neve-con-la-s` | 21 | 0,75 × 0,65 × 1,45 |
| `obj.cabina-telefonica-a-gett` | monument | `obj-cabina-telefonica-a-gett` | 8 | 0,75 × 0,75 × 2,30 |
| `obj.fontana-dei-platani` | monument | `obj-fontana-dei-platani` | 7 | 0,95 × 0,95 × 1,85 |
| `obj.edicola-di-lamiera-verde` | building | `obj-edicola-di-lamiera-verde` | 2 | 1,75 × 1,75 × 2,00 |

In tutta la libreria, gli edifici che si entrano sotto la Grande con i piani o la porta più bassi di una persona (seme 1): 1: `struttura-il-condominio-dal-porto-medium` (structure medium, Scultore 01/12 20:58: 2 file di finestre da 1)

Le cose nei piani di più luoghi (243 piani su disco, 216 composti dal kernel dopo il tag; le persone escluse):
- `obj.pupazzo-di-neve-con-la-s` «Pupazzo di neve con la sciarpa a righe»: 54 luoghi (22 %; 37 composti, 0 dentro), regola {"tiles":["n","g","p"],"chance":0.2,"max":1}, ruolo -, classe monument small
- `obj.bancarella-a-strisce-del` «Bancarella a strisce del mercato»: 42 luoghi (17 %; 41 composti, 0 dentro), regola {"tiles":["p","s","f"],"chance":0.25,"max":1}, ruolo -, classe furniture 
- `obj.stendibiancheria-di-ferr` «Stendibiancheria di ferro»: 41 luoghi (17 %; 39 composti, 0 dentro), regola {"tiles":["p","g","f"],"chance":0.5,"max":1}, ruolo -, classe object large
- `obj.botte-di-rosso-del-borgo` «Botte di rosso del Borgo»: 39 luoghi (16 %; 17 composti, 2 dentro), regola {"tiles":["p","s","f"],"chance":0.12,"max":1}, ruolo -, classe furniture 
- `obj.armadio-di-noce-a-foglie` «Armadio di noce a foglie di platano»: 35 luoghi (14 %; 16 composti, 19 dentro), regola {"tiles":["f","p"],"chance":0.15,"max":1}, ruolo -, classe furniture 
- `obj.barca-dei-lavandai-capov` «Barca dei lavandai capovolta, tirata in secco sulla neve»: 33 luoghi (14 %; 32 composti, 0 dentro), regola {"tiles":["n","p","s"],"chance":0.25,"max":1}, ruolo -, classe vessel 

Le strutture nei piani di più luoghi (composte dal kernel + del Cartografo): «il condominio dal portone verde con la cantina comune» 0 + 1; «il casotto degli attrezzi del Comune sulla riva» 0 + 1; «la palazzina del forno di Ortensia, con la bottega al piante» 0 + 1; «il forno di quartiere con la cantina delle botti» 0 + 1

Le voci della libreria per ruolo, fra cui il kernel compone (`Kernel.reusable`, i programmi del seme solo in un mondo della sua epoca):
- dwelling 1: un condominio dal portone verde con la cantina c (medium)
- craft 1: un forno di quartiere con la cantina delle botti (medium)
- storage 1: un magazzino all'ingrosso con la rampa di carico (large/huge/gargantuan)
- monument 1: un monumento ai caduti su un basamento di pietra (large/huge/gargantuan)
- ruin 1: una cascina abbandonata ai margini della città,  (large/huge/gargantuan)
- farm 1: una cascina con la stalla e il fienile sull'aia, (large/huge/gargantuan)
- civic 1: una delegazione di quartiere col salone delle as (large/huge/gargantuan)
- shop 1: una palazzina col forno, la bottega al pianterre (medium)
- harbour 1: una rimessa delle barche sul molo, con lo scivol (large/huge/gargantuan)
- nature 1: una serra comunale dei giardinieri del viale, co (large/huge/gargantuan)
- inn 1: una trattoria con le camere al piano di sopra e  (large/huge/gargantuan)

(211 s)

## orichalcum

- universo: nome «aurora», setting steampunk, complessi accesi; il modulo dei complessi: steampunk; casa comune sua
- lotti entro 3 luoghi dal centro: 42; col generico del seme al posto del modello che manca: 15 (Casa a graticcio 14, Casetta 1); case comuni del seme: 0; complessi 3

| modello | voce (classe, taglia, vpt) | da dove | lotti | come si mostra (caselle) | piani raggiunti · soffitto · porta · file di finestre | perché |
|---|---|---|---|---|---|---|
| `casa-comune-structure-fc3c5f5a` «Le case comuni sono file di case a schiera di matt» | structure, large, 16 | Scultore (ModelDirector), 02/12 05:35 | 4 in 2 luoghi (-1,0; 0,-1): 5×5 del Cartografo (brick-village) | 6,25 × 6,25 × 5,00 | 2 · 3.94 · 1.88 · 2 | oltre il lotto (6.25 su 5) |
| `structure` al posto di `struttura-il-capannone-della-pompa-a-vap` «Il capannone della pompa a vapore di riserva e del» | structure, large, 16 | manca: mai scolpito | 2 in 2 luoghi (-2,-1; -2,1): 7×7 del Cartografo (barracks) | 3,38 × 2,06 × 3,75 | 1 · 2.25 · 2.06 · 1 | generico del seme (manca struttura-il-capannone-della-pompa-a-vap); piccola sul lotto (48 %) |
| `building` al posto di `casa-comune-building-fc3c5f5a` «Le case comuni sono file di case a schiera di matt» | building, medium, 20 | manca: mai scolpito | 1 in 1 luoghi (-3,3): 4×3 composto (farmland) | 1,60 × 0,80 × 1,60 | 0 · 0 · - · 1 | generico del seme (manca casa-comune-building-fc3c5f5a) |
| `structure` al posto di `struttura-la-rimessa-delle-pompe-a-vapor` «La rimessa delle pompe a vapore, capannone di matt» | structure, large, 16 | manca: mai scolpito | 1 in 1 luoghi (-2,0): 7×7 del Cartografo (barracks) | 3,38 × 2,06 × 3,75 | 1 · 2.25 · 2.06 · 1 | generico del seme (manca struttura-la-rimessa-delle-pompe-a-vapor); piccola sul lotto (48 %) |
| `structure` al posto di `struttura-la-stalla-dei-cavalli-da-tiro-` «La stalla dei cavalli da tiro, con le mangiatoie d» | structure, large, 16 | manca: mai scolpito | 1 in 1 luoghi (-2,0): 7×7 del Cartografo (barracks) | 3,38 × 2,06 × 3,75 | 1 · 2.25 · 2.06 · 1 | generico del seme (manca struttura-la-stalla-dei-cavalli-da-tiro-); piccola sul lotto (48 %) |
| `structure` al posto di `struttura-le-stalle-d-inverno-dei-cavall` «le stalle d'inverno dei cavalli da tiro delle pomp» | structure, large, 16 | manca: mai scolpito | 1 in 1 luoghi (-2,1): 7×7 del Cartografo (barracks) | 3,38 × 2,06 × 3,75 | 1 · 2.25 · 2.06 · 1 | generico del seme (manca struttura-le-stalle-d-inverno-dei-cavall); piccola sul lotto (48 %) |
| `structure` al posto di `struttura-la-baracca-dei-carbonai-dove-s` «la baracca dei carbonai, dove si pesa e si benedic» | structure, large, 16 | manca: mai scolpito | 1 in 1 luoghi (-1,2): 10×10 del Cartografo (temple) | 3,38 × 2,06 × 3,75 | 1 · 2.25 · 2.06 · 1 | generico del seme (manca struttura-la-baracca-dei-carbonai-dove-s); piccola sul lotto (34 %) |
| `structure` al posto di `struttura-la-stalla-dei-carrettie-medium` «La stalla dei carrettieri di Brunasca, dove si cam» | structure, large, 16 | manca: mai scolpito | 1 in 1 luoghi (0,-1): 5×5 del Cartografo (brick-village) | 3,38 × 2,06 × 3,75 | 1 · 2.25 · 2.06 · 1 | generico del seme (manca struttura-la-stalla-dei-carrettie-medium) |
| `structure` al posto di `struttura-la-stazione-di-ferrolva-con-la` «la stazione di Ferrolva, con la pensilina di ferro» | structure, large, 16 | manca: errore dello Scultore ×1 (claude: errore CLI (claude): init della CLI), 2026-12-02 | 1 in 1 luoghi (0,0): 8×8 del Cartografo (tenements) | 3,38 × 2,06 × 3,75 | 1 · 2.25 · 2.06 · 1 | generico del seme (manca struttura-la-stazione-di-ferrolva-con-la); piccola sul lotto (42 %) |
| `structure` al posto di `struttura-la-sagrestia-del-braciere-dove` «la sagrestia del braciere, dove si tiene il carbon» | structure, large, 16 | manca: mai scolpito | 1 in 1 luoghi (0,2): 10×10 del Cartografo (temple) | 3,38 × 2,06 × 3,75 | 1 · 2.25 · 2.06 · 1 | generico del seme (manca struttura-la-sagrestia-del-braciere-dove); piccola sul lotto (34 %) |
| `structure` al posto di `struttura-una-casa-di-ringhiera-a-t-huge` «una casa di ringhiera a tre piani con il ballatoio» | structure, large, 16 | manca: mai scolpito | 1 in 1 luoghi (0,3): 10×10 composto (temple) | 3,38 × 2,06 × 3,75 | 1 · 2.25 · 2.06 · 1 | generico del seme (manca struttura-una-casa-di-ringhiera-a-t-huge); piccola sul lotto (34 %) |
| `structure` al posto di `struttura-la-canonica-di-madre-teodora-s` «la canonica di Madre Teodora sull'argine, con la s» | structure, large, 16 | manca: mai scolpito | 1 in 1 luoghi (1,2): 10×10 del Cartografo (temple) | 3,38 × 2,06 × 3,75 | 1 · 2.25 · 2.06 · 1 | generico del seme (manca struttura-la-canonica-di-madre-teodora-s); piccola sul lotto (34 %) |
| `structure` al posto di `struttura-il-casermone-della-ringhiera-l` «Il casermone della Ringhiera Lunga, con la portine» | structure, large, 16 | manca: mai scolpito | 1 in 1 luoghi (2,-1): 7×7 del Cartografo (tenements) | 3,38 × 2,06 × 3,75 | 1 · 2.25 · 2.06 · 1 | generico del seme (manca struttura-il-casermone-della-ringhiera-l); piccola sul lotto (48 %) |
| `structure` al posto di `struttura-il-lavatoio-coperto-del-lungog` «il lavatoio coperto del Lungogrigiolo, con le vasc» | structure, large, 16 | manca: mai scolpito | 1 in 1 luoghi (2,0): 7×7 del Cartografo (tenements) | 3,38 × 2,06 × 3,75 | 1 · 2.25 · 2.06 · 1 | generico del seme (manca struttura-il-lavatoio-coperto-del-lungog); piccola sul lotto (48 %) |
| `structure` al posto di `struttura-la-casa-del-barcaiolo-sull-arg` «la casa del barcaiolo sull'argine, con la cantina » | structure, large, 16 | manca: mai scolpito | 1 in 1 luoghi (2,1): 8×7 del Cartografo (tenements) | 3,38 × 2,06 × 3,75 | 1 · 2.25 · 2.06 · 1 | generico del seme (manca struttura-la-casa-del-barcaiolo-sull-arg); piccola sul lotto (48 %) |

| cosa | classe | modello disegnato | luoghi | come si mostra (caselle) |
|---|---|---|---|---|
| `obj.pompa-di-ghisa-con-abbev` | building | `obj-pompa-di-ghisa-con-abbev` | 21 | 2,35 × 2,35 × 1,75 |

In tutta la libreria, gli edifici che si entrano sotto la Grande con i piani o la porta più bassi di una persona (seme 1): 0

Le cose nei piani di più luoghi (111 piani su disco, 84 composti dal kernel dopo il tag; le persone escluse):
- `obj.mastello-di-legno-cerchi` «Mastello di legno cerchiato di ferro»: 30 luoghi (27 %; 17 composti, 0 dentro), regola {"tiles":["p","l","g"],"chance":0.25,"max":1}, ruolo -, classe object 
- `obj.letto-a-castello-delle-f` «Letto a castello delle filatrici»: 30 luoghi (27 %; 12 composti, 30 dentro), regola {"tiles":["u","f"],"chance":0.2,"max":1}, ruolo -, classe furniture 
- `obj.stufa-di-ghisa-panciuta` «Stufa di ghisa panciuta»: 26 luoghi (23 %; 6 composti, 26 dentro), regola {"tiles":["f","u"],"chance":0.12,"max":1}, ruolo -, classe furniture 
- `obj.pompa-di-ghisa-con-abbev` «Pompa di ghisa con abbeveratoio»: 23 luoghi (21 %; 6 composti, 0 dentro), regola {"tiles":["l","p"],"chance":0.12,"max":1}, ruolo -, classe building 
- `obj.cassapanca-da-fuochista` «Cassapanca da fuochista»: 18 luoghi (16 %; 1 composti, 15 dentro), regola {"tiles":["u","i","l"],"chance":0.12,"max":1}, ruolo -, classe furniture 
- `obj.cassetta-della-posta-di-` «Cassetta della posta di ghisa»: 11 luoghi (10 %; 11 composti, 2 dentro), regola {"tiles":["u","p","l"],"chance":0.3,"max":1}, ruolo -, classe object small

Le strutture nei piani di più luoghi (composte dal kernel + del Cartografo): «una casa di ringhiera a tre piani con il ballatoio sul corti» 18 + 0; «una caserma di mattoni con la torre d'avvistamento e la rime» 4 + 0; «una bottega di mattoni col forno a legna e la cantina delle » 2 + 0; «un forno di quartiere con la carbonaia in cantina» 2 + 0

Le voci della libreria per ruolo, fra cui il kernel compone (`Kernel.reusable`, i programmi del seme solo in un mondo della sua epoca):
- craft 3: un forno con la bocca di mattoni e la cantina de (large/huge/gargantuan); un forno di quartiere con la carbonaia in cantin (large/huge/gargantuan); una bottega di mattoni col forno a legna e la ca (large/huge/gargantuan)
- civic 2: un lavatoio coperto sull'argine, con le vasche d (large/huge/gargantuan); un lavatoio coperto sulla riva, con le vasche di (large/huge/gargantuan)
- senza ruolo 1: il casotto dei facchini della posta, con la stuf (large/huge/gargantuan)
- ruin 1: un castello di pozzo abbandonato, con la gabbia  (large/huge/gargantuan)
- harbour 1: un magazzino di banchina con la gru a vapore e l (large/huge/gargantuan)
- dwelling 1: una casa di ringhiera a tre piani con il ballato (large/huge/gargantuan)
- defense 1: una caserma di mattoni con la torre d'avvistamen (large/huge/gargantuan)
- nature 1: una cava di pietra sul fianco della collina, con (large/huge/gargantuan)
- monument 1: una torre dell'orologio civico in mattoni, con i (large/huge/gargantuan)

(224 s)

## sidera

- universo: nome «aurora», setting non detto, complessi spenti; il modulo dei complessi: aurora (dal nome «aurora»); casa comune sua
- lotti entro 3 luoghi dal centro: 48; col generico del seme al posto del modello che manca: 0 (Casa a graticcio 0, Casetta 0); case comuni del seme: 0; complessi 0

| modello | voce (classe, taglia, vpt) | da dove | lotti | come si mostra (caselle) | piani raggiunti · soffitto · porta · file di finestre | perché |
|---|---|---|---|---|---|---|
| `casa-comune-structure-2d3c935c` «Condomini bassi e tarchiati di cemento a fasce, co» | structure, large, 16 | Scultore (ModelDirector), 02/12 00:30 | 19 in 14 luoghi (-2,-1; -2,0; -1,-2; -1,-1…): 5×5 del Cartografo (rione-mattoni), 5×5 composto (rione-mattoni) | 6,25 × 5,38 × 4,94 | 2 · 2.31 · 1.88 · 3 | oltre il lotto (6.25 su 5) |
| `struttura-la-stamperia-del-cortil-medium` «la stamperia del cortile, con il torchio nel retro» | structure, medium, 20 | riuso della libreria (model.reuse) di `struttura-la-stamperia-dei-fogli--medium`, 05/12 21:19 (nella run) | 1 in 1 luoghi (-2,0): 5×5 del Cartografo (rione-mattoni) | 2,25 × 1,90 × 1,95 | 1 · 0 · 1.15 · 2 | piccola sul lotto (45 %); piani in miniatura (2 file di finestre, 0.98 caselle l'una); porta in miniatura (1.15 caselle) |
| `struttura-la-stamperia-dei-fogli--medium` «la stamperia dei fogli del rione, con la cantina d» | structure, medium, 20 | Scultore (ModelDirector), 05/12 21:19 (nella run) | 1 in 1 luoghi (0,-1): 5×5 del Cartografo (rione-mattoni) | 2,25 × 1,90 × 1,95 | 1 · 0 · 1.15 · 2 | piccola sul lotto (45 %); piani in miniatura (2 file di finestre, 0.98 caselle l'una); porta in miniatura (1.15 caselle) |

In tutta la libreria, gli edifici che si entrano sotto la Grande con i piani o la porta più bassi di una persona (seme 1): 2: `struttura-la-stamperia-dei-fogli--medium` (structure medium, Scultore 05/12 21:19: 2 file di finestre da 0.98, porta 1.15); `struttura-la-stamperia-del-cortil-medium` (structure medium, riuso della libreria 05/12 21:19: 2 file di finestre da 0.98, porta 1.15)

Le cose nei piani di più luoghi (107 piani su disco, 82 composti dal kernel dopo il tag; le persone escluse):
- `obj.distributore-di-te-all-a` «Distributore di tè all'angolo»: 32 luoghi (30 %; 14 composti, 0 dentro), regola {"tiles":["p","s"],"chance":0.12,"max":1}, ruolo -, classe furniture 
- `obj.pila-di-risme-nella-tela` «Pila di risme nella tela cerata»: 30 luoghi (28 %; 20 composti, 1 dentro), regola {"tiles":["u","s","f"],"chance":0.2,"max":1}, ruolo -, classe furniture 
- `obj.branda-di-ferro-con-la-c` «Branda di ferro con la coperta grigia»: 26 luoghi (24 %; 2 composti, 26 dentro), regola {"tiles":["f"],"chance":0.15,"max":1}, ruolo -, classe furniture 
- `obj.armadietto-di-lamiera-co` «Armadietto di lamiera col lucchetto»: 24 luoghi (22 %; 4 composti, 22 dentro), regola {"tiles":["u","i","f"],"chance":0.15,"max":1}, ruolo -, classe furniture 
- `obj.cassa-da-carico-del-port` «Cassa da carico del porto»: 24 luoghi (22 %; 14 composti, 0 dentro), regola {"tiles":["p","i","u","m"],"chance":0.2,"max":1}, ruolo -, classe furniture 
- `obj.torchio-da-stampa-di-ghi` «Torchio da stampa di ghisa»: 13 luoghi (12 %; 2 composti, 11 dentro), regola {"tiles":["f","l","s"],"chance":0.05,"max":1}, ruolo -, classe furniture large

Le strutture nei piani di più luoghi (composte dal kernel + del Cartografo): «una fontana pubblica coperta sotto una tettoia di lamiera, c» 8 + 0; «una casa-cisterna di mattoni con la terrazza e il serbatoio » 5 + 0; «una vecchia rimessa dei tram di mattoni rossi, con gli spogl» 4 + 0; «una pensione con stanze in affitto sopra una friggitoria» 2 + 0

Le voci della libreria per ruolo, fra cui il kernel compone (`Kernel.reusable`, i programmi del seme solo in un mondo della sua epoca):
- craft 4: una stamperia con l'insegna al neon verde e il m (large/huge/gargantuan); una stamperia di cortile, con il torchio a piant (large/huge/gargantuan); una stamperia di fogli delle notizie, con la can (large/huge/gargantuan); una stamperia di fogli di quartiere (large/huge/gargantuan)
- senza ruolo 2: la stamperia dei fogli del rione, con la cantina (medium); la stamperia del cortile, con il torchio nel ret (medium)
- nature 1: un giardino pensile di vetro con alberi da frutt (large/huge/gargantuan)
- defense 1: un posto di guardia di compagnia in cemento, con (large/huge/gargantuan)
- dwelling 1: una casa-cisterna di mattoni con la terrazza e i (large/huge/gargantuan)
- farm 1: una colombaia di lamiera su una terrazza con le  (large/huge/gargantuan)
- monument 1: una fontana monumentale di vetro e acciaio con l (large/huge/gargantuan)
- civic 1: una fontana pubblica coperta sotto una tettoia d (large/huge/gargantuan)
- shop 1: una friggitoria di mattoni sul canale, con l'ins (large/huge/gargantuan)
- inn 1: una pensione con stanze in affitto sopra una fri (large/huge/gargantuan)
- storage 1: una vecchia rimessa dei tram di mattoni rossi, c (large/huge/gargantuan)

(96 s)

## astra

- universo: nome «aurora», setting non detto, complessi spenti; il modulo dei complessi: aurora (dal nome «aurora»); casa comune sua
- lotti entro 3 luoghi dal centro: 12; col generico del seme al posto del modello che manca: 0 (Casa a graticcio 0, Casetta 0); case comuni del seme: 0; complessi 0

| modello | voce (classe, taglia, vpt) | da dove | lotti | come si mostra (caselle) | piani raggiunti · soffitto · porta · file di finestre | perché |
|---|---|---|---|---|---|---|

In tutta la libreria, gli edifici che si entrano sotto la Grande con i piani o la porta più bassi di una persona (seme 1): 0

Le cose nei piani di più luoghi (280 piani su disco, 255 composti dal kernel dopo il tag; le persone escluse):
- `obj.quadro-dei-rele-del-pass` «Quadro dei relè del passaggio»: 51 luoghi (18 %; 50 composti, 1 dentro), regola {"tiles":["p","f","i"],"chance":0.5,"max":1}, ruolo -, classe object 
- `obj.cuccetta-ripiegabile` «Cuccetta ripiegabile»: 38 luoghi (14 %; 17 composti, 23 dentro), regola {"tiles":["f","p"],"chance":0.15,"max":1}, ruolo -, classe furniture 
- `obj.tavolo-pieghevole-di-fam` «Tavolo pieghevole di famiglia»: 38 luoghi (14 %; 20 composti, 19 dentro), regola {"tiles":["p","f","i"],"chance":0.2,"max":1}, ruolo -, classe furniture 
- `obj.fornello-a-spirale-di-fa` «Fornello a spirale di famiglia»: 35 luoghi (13 %; 18 composti, 14 dentro), regola {"tiles":["p","f"],"chance":0.2,"max":1}, ruolo -, classe furniture 
- `obj.armadietto-stagno-da-mol` «Armadietto stagno da molo»: 32 luoghi (11 %; 29 composti, 3 dentro), regola {"tiles":["p","f","i"],"chance":0.25,"max":1}, ruolo -, classe furniture 
- `obj.cassetta-di-lamiera-dei-` «Cassetta di lamiera dei panni di ricambio»: 28 luoghi (10 %; 27 composti, 1 dentro), regola {"tiles":["p","f"],"chance":0.3,"max":1}, ruolo -, classe furniture 

Le strutture nei piani di più luoghi (composte dal kernel + del Cartografo): «una locanda di molo con il bancone di zinco, la radio di bor» 2 + 0; «La bottega dei relè, officina di riparatori di automi con il» 0 + 1; «la sala comune delle famiglie, con la grande cucina a spiral» 0 + 1; «la bottega di riparazione automi, con ingranaggi appesi alla» 0 + 1

Le voci della libreria per ruolo, fra cui il kernel compone (`Kernel.reusable`, i programmi del seme solo in un mondo della sua epoca):
- dwelling 1: un blocco di cabine di famiglia con i portelli d (large/huge/gargantuan)
- shop 1: un emporio di bordo con gli scaffali di bombole, (large/huge/gargantuan)
- monument 1: un memoriale dei minatori con la vecchia trivell (large/huge/gargantuan)
- harbour 1: un molo di pesca sulla vasca grande con le barch (large/huge/gargantuan)
- nature 1: un vivaio di serra con le vasche delle carpe, i  (large/huge/gargantuan)
- craft 1: un'officina di scafo con la saldatrice ad arco e (large/huge/gargantuan)
- worship 1: una cappella di lamiera dei commiati, con le pan (large/huge/gargantuan)
- defense 1: una casamatta di guardia con il faro di rotta e  (large/huge/gargantuan)
- farm 1: una fattoria idroponica di stazione con le vasch (large/huge/gargantuan)
- inn 1: una locanda di molo con il bancone di zinco, la  (large/huge/gargantuan)
- civic 1: una sala comune d'equipaggio con la cisterna del (large/huge/gargantuan)
- storage 1: una stiva di deposito pressurizzata con le casse (large/huge/gargantuan)

(22 s)

## thalassa

- universo: nome «aurora», setting non detto, complessi spenti; il modulo dei complessi: aurora (dal nome «aurora»); casa comune sua
- lotti entro 3 luoghi dal centro: 40; col generico del seme al posto del modello che manca: 0 (Casa a graticcio 0, Casetta 0); case comuni del seme: 0; complessi 0

| modello | voce (classe, taglia, vpt) | da dove | lotti | come si mostra (caselle) | piani raggiunti · soffitto · porta · file di finestre | perché |
|---|---|---|---|---|---|---|
| `struttura-la-casetta-del-fattore--medium` «una casetta di fattore di pietra di corallo imbian» | building, medium, 20 | Scultore (ModelDirector), 03/12 02:13 | 3 in 3 luoghi (-3,-1; -2,-2; -2,1): 4×3 composto (sugar-plantation), 4×3 del Cartografo (sugar-plantation) | 2,40 × 1,75 × 2,45 | 0 · 0 · 1.6 · 2 | piani in miniatura (2 file di finestre, 1.23 caselle l'una) |
| `struttura-la-vecchia-fornace-da-c-medium` «la vecchia fornace da calce sulla riva, dove si cu» | building, medium, 20 | Scultore (ModelDirector), 03/12 01:48 | 1 in 1 luoghi (1,1): 4×4 del Cartografo (coral-town) | 2,50 × 2,45 × 2,45 | 0 · 0 · 1.1 · 0 | porta in miniatura (1.1 caselle) |

| cosa | classe | modello disegnato | luoghi | come si mostra (caselle) |
|---|---|---|---|---|
| `obj.forno-a-legna-del-cortil` | building | `obj-forno-a-legna-del-cortil` | 14 | 1,65 × 1,85 × 1,40 |
| `obj.fornace-da-calce` | building | `obj-fornace-da-calce` | 6 | 2,35 × 1,95 × 1,60 |

In tutta la libreria, gli edifici che si entrano sotto la Grande con i piani o la porta più bassi di una persona (seme 1): 2: `struttura-la-casetta-del-fattore--medium` (building medium, Scultore 03/12 02:13: 2 file di finestre da 1.23); `struttura-la-vecchia-fornace-da-c-medium` (building medium, Scultore 03/12 01:48: porta 1.1)

Le cose nei piani di più luoghi (135 piani su disco, 110 composti dal kernel dopo il tag; le persone escluse):
- `obj.botte-di-salamoia` «Botte di salamoia»: 17 luoghi (13 %; 0 composti, 15 dentro), regola {"tiles":["s","i","p"],"chance":0.15,"max":1}, ruolo -, classe furniture 
- `obj.forno-a-legna-del-cortil` «Forno a legna del cortile»: 14 luoghi (10 %; 1 composti, 0 dentro), regola {"tiles":["l","p","g"],"chance":0.12,"max":1}, ruolo -, classe building small
- `obj.mucchio-di-corallo-da-cu` «Mucchio di corallo da cuocere»: 12 luoghi (9 %; 0 composti, 0 dentro), regola {"tiles":["n","g","s"],"chance":0.08,"max":1}, ruolo -, classe rock 
- `obj.rastrelliera-delle-reti` «Rastrelliera delle reti»: 12 luoghi (9 %; 0 composti, 8 dentro), regola {"tiles":["s","i","p","g"],"chance":0.12,"max":1}, ruolo -, classe furniture 
- `obj.barchino-della-riva` «Barchino della riva»: 11 luoghi (8 %; 0 composti, 0 dentro), regola {"tiles":["g","n","i"],"chance":0.08,"max":1}, ruolo -, classe vessel small
- `obj.ancora-rugginosa-nel-fan` «Ancora rugginosa nel fango»: 9 luoghi (7 %; 0 composti, 0 dentro), regola {"tiles":["n","g"],"chance":0.05,"max":1}, ruolo -, classe object medium

Le strutture nei piani di più luoghi (composte dal kernel + del Cartografo): «la sala del mercato della calce, con le arcate di corallo e » 0 + 1; «il magazzino della calce, dove si spegne la calce viva nelle» 0 + 1; «Il magazzino della calce, dove si pesano e si vendono i sacc» 0 + 1; «La casa del mastro calcinaio, con il magazzino dei sacchi di» 0 + 1

Le voci della libreria per ruolo, fra cui il kernel compone (`Kernel.reusable`, i programmi del seme solo in un mondo della sua epoca):
- craft 3: un magazzino della calce con le vasche per spegn (medium); una fornace da calce dove si cuoce il corallo ra (large/huge/gargantuan); una fornace da calce sulla riva, dove si cuoce i (medium)
- shop 3: un magazzino della calce dove si pesano e si ven (large/huge/gargantuan); una sala del mercato con le arcate di corallo e  (large/huge/gargantuan); una sala del mercato di quartiere con le bancare (medium)
- dwelling 3: una casa di calcinaio con il magazzino dei sacch (large/huge/gargantuan); una casa di calcinaio con la bottega delle botti (large/huge/gargantuan); una casa di capomastro della calce con il cortil (medium)
- farm 2: una casetta di fattore di pietra di corallo imbi (medium); una casetta di sorvegliante dei filari (medium)
- harbour 1: un capanno del molo per le barche dei pescatori, (large/huge/gargantuan)
- worship 1: una cappella di marinai in pietra di corallo, co (large/huge/gargantuan)
- civic 1: una cisterna comune coperta, con la vasca di rac (large/huge/gargantuan)
- monument 1: una colonna votiva di corallo sul capo, con la l (large/huge/gargantuan)
- inn 1: una locanda di marinai con la sala delle botti d (large/huge/gargantuan)
- defense 1: una torre di guardia di pietra di corallo con la (large/huge/gargantuan)
- nature 1: una voliera di pellicani e fregate sulla scoglie (large/huge/gargantuan)

(46 s)

## aurora

- universo: nome «aurora», setting aurora, complessi accesi; il modulo dei complessi: aurora; casa comune nessuna: i generici del seme
- lotti entro 3 luoghi dal centro: 23; col generico del seme al posto del modello che manca: 0 (Casa a graticcio 0, Casetta 0); case comuni del seme: 13; complessi 3

| modello | voce (classe, taglia, vpt) | da dove | lotti | come si mostra (caselle) | piani raggiunti · soffitto · porta · file di finestre | perché |
|---|---|---|---|---|---|---|
| `building` «una casetta» | building, medium, 20 | seme, 30/11 23:22 | 11 in 7 luoghi (-1,-1; -1,0; 0,-1; 0,0…): 4×4 del Cartografo (stone-village), 4×3 composto (stables) | 1,60 × 0,80 × 1,60 | 0 · 0 · - · 1 | casa comune del seme |
| `structure` «una casa» | structure, large, 16 | seme, 30/11 23:22 | 2 in 1 luoghi (-3,1): 5×5 composto (inn), 4×5 composto (inn) | 3,38 × 2,06 × 3,75 | 1 · 2.25 · 2.06 · 1 | casa comune del seme |
| `struttura-locanda-del-cinghiale-c-medium` «Locanda del Cinghiale, con la cantina delle botti» | building, medium, 20 | Scultore (ModelDirector), 02/12 19:22 | 2 in 2 luoghi (-1,-1; -1,0): 4×4 del Cartografo (stone-village) | 2,35 × 1,95 × 2,45 | 0 · 0 · 0.65 · 2 | piani in miniatura (2 file di finestre, 1.23 caselle l'una); porta in miniatura (0.65 caselle) |
| `struttura-casa-del-borgomastro-a--medium` «Casa del borgomastro, a due piani» | building, medium, 20 | Scultore (ModelDirector), 02/12 19:13 | 2 in 2 luoghi (0,-1; 0,0): 4×4 del Cartografo (stone-village) | 2,35 × 2,05 × 2,50 | 0 · 0 · 0.65 · 2 | piani in miniatura (2 file di finestre, 1.25 caselle l'una); porta in miniatura (0.65 caselle) |

| cosa | classe | modello disegnato | luoghi | come si mostra (caselle) |
|---|---|---|---|---|
| `obj.pietra-miliare-della-gil` | monument | `obj-pietra-miliare-della-gil` | 1 | 0,85 × 0,85 × 2,20 |

In tutta la libreria, gli edifici che si entrano sotto la Grande con i piani o la porta più bassi di una persona (seme 1): 3: `struttura-casa-del-borgomastro-a--medium` (building medium, Scultore 02/12 19:13: 2 file di finestre da 1.25, porta 0.65); `struttura-locanda-del-cinghiale-c-medium` (building medium, Scultore 02/12 19:22: 2 file di finestre da 1.23, porta 0.65); `struttura-una-locanda-con-la-cant-medium` (building medium, riuso della libreria 05/12 22:03: 2 file di finestre da 1.23, porta 0.65)

Le cose nei piani di più luoghi (119 piani su disco, 90 composti dal kernel dopo il tag; le persone escluse):
- `obj.madia-di-castagno` «Madia di castagno»: 31 luoghi (26 %; 8 composti, 31 dentro), regola {"tiles":["f","l"],"chance":0.2,"max":1}, ruolo -, classe furniture 
- `obj.botte-del-sidro` «Botte del sidro»: 25 luoghi (21 %; 7 composti, 14 dentro), regola {"tiles":["l","f","p"],"chance":0.12,"max":1}, ruolo -, classe furniture medium
- `obj.forno-comune` «Forno comune»: 24 luoghi (20 %; 10 composti, 0 dentro), regola {"tiles":["g","p"],"chance":0.12,"max":1}, ruolo -, classe furniture large
- `obj.tenaglia-da-ghiaccio` «Tenaglia da ghiaccio»: 15 luoghi (13 %; 9 composti, 2 dentro), regola {"tiles":["n","s","g"],"chance":0.12,"max":1}, ruolo -, classe object 
- `obj.pietra-miliare-della-gil` «Pietra miliare della gilda»: 15 luoghi (13 %; 14 composti, 0 dentro), regola {"tiles":["g","p","f","n"],"chance":0.3,"max":1}, ruolo -, classe monument 
- `obj.telaio-a-pedali` «Telaio a pedali»: 13 luoghi (11 %; 2 composti, 13 dentro), regola {"tiles":["f"],"chance":0.08,"max":1}, ruolo -, classe furniture medium

Le strutture nei piani di più luoghi (composte dal kernel + del Cartografo): «una torre del mago con il sotterraneo» 7 + 0; «una fucina del fabbro, con la carbonaia sotto terra» 6 + 0; «Locanda del Cinghiale, con la cantina delle botti» 0 + 3; «una casa del borgomastro, a due piani» 3 + 0

Le voci della libreria per ruolo, fra cui il kernel compone (`Kernel.reusable`, i programmi del seme solo in un mondo della sua epoca):
- defense 3: un forte di frontiera con le torri (large/huge/gargantuan); un fortino di confine (large/huge/gargantuan); una torre di guardia del passo, con la segreta (large/huge/gargantuan)
- civic 3: una casa del borgomastro, a due piani (large/huge/gargantuan); una casa del borgomastro, a due piani (medium); una residenza del borgomastro a due piani (large/huge/gargantuan)
- inn 3: una locanda con la cantina (large/huge/gargantuan); una locanda con la cantina delle botti (large/huge/gargantuan); una locanda con la cantina delle botti (medium)
- worship 2: Santuario della Luna d'Argento (large/huge/gargantuan); un tempio della luna a gradoni (large/huge/gargantuan)
- craft 2: una fucina con la cantina (large/huge/gargantuan); una fucina del fabbro, con la carbonaia sotto te (large/huge/gargantuan)
- ruin 1: un mulino a vento in rovina, con la macina spezz (large/huge/gargantuan)
- farm 1: un ovile grande con il fienile e la stalla delle (large/huge/gargantuan)
- shop 1: una bottega del mercante di stoffe e granaglie,  (large/huge/gargantuan)
- dwelling 1: una torre del mago con il sotterraneo (large/huge/gargantuan)

(124 s)

Una persona è alta 1.5 caselle; un piano vuole 1.88 caselle di soffitto, una porta 1.88 (ADR-0179).
