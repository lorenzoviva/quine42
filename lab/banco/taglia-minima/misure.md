
| scatola di prova | pavimento dalla porta (caselle²) | largo dentro | quadrato | in piedi | verdetto |
|---|---|---|---|---|---|
| un monolocale di 3 × 3 caselle dentro (48 voxel a 16) | 9,09 | 3,00 | 3,00 | 3,00 | no |
| la Media proposta, 4 × 4 caselle a 16 (60 voxel dentro) | 14,16 | 3,75 | 3,75 | 3,75 | no |
| la Media di oggi, 2,5 caselle a 20 (46 voxel dentro) | 5,35 | 2,30 | 2,30 | 0,00 | **sotto la soglia** |
| un corridoio di 2 × 6 caselle dentro a 16 | 12,09 | 2,00 | 2,00 | 2,00 | **sotto la soglia** |
| un monolocale di 3 × 3 dentro a 20 (60 voxel) | 9,06 | 3,00 | 3,00 | 3,00 | no |

## neapolis

- casa comune: «condomini di cinque-dieci piani in intonaco beige o cemento grigio, co»; complessi: neapolis (accesi); lotti entro 3 luoghi: 14
- lotti per lato (corto×lungo, muri compresi): 5×5 10 (structure)

| lotto | origine | voce (classe, taglia, vpt) | lotti | scatola visibile | piani · porta | pavimento dalla porta · stanza più grande (caselle²) | largo dentro · quadrato dalla porta · in piedi (caselle) | sotto la soglia | ponte gratuito (densità) |
|---|---|---|---|---|---|---|---|---|---|
| structure 5×5 | Scultore | `struttura-il-condominio-dal-porto-medium` «il condominio dal portone verde con la canti» (structure, medium, 20) | 1 in 1 luoghi | 2,25 × 1,85 × 2,00 | 0 · 1,50 | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | a vpt 10: 4,50 × 3,70, 10,71 caselle², porta 3,00 |
| structure 5×5 | Scultore | `struttura-il-forno-di-quartiere-d-medium` «il forno di quartiere di Ortensia, con la bo» (structure, medium, 20) | 2 in 2 luoghi | 2,30 × 1,90 × 2,00 | 0 · 1,55 | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | a vpt 9: 5,11 × 4,22, 8,72 caselle², porta 3,44 |
| structure 5×5 | Scultore | `struttura-la-palazzina-del-forno--medium` «la palazzina del forno di Ortensia, con la b» (structure, medium, 20) | 1 in 1 luoghi | 2,25 × 1,75 × 2,00 | 0 · 1,55 | 1,03 · 0,00 | 0,60 · 0,60 · 0,00 | **sotto la soglia** | a vpt 8: 5,63 × 4,38 (non sta nel lotto), 9,27 caselle², porta 3,88 |
| structure 5×5 | casa comune | `casa-comune-structure-db3e2a36` «condomini di cinque-dieci piani in intonaco » (structure, large, 16) | 6 in 4 luoghi | 5,94 × 5,94 × 4,69 | 2 · 1,88 | 20,37 · 9,60 | 5,81 · 1,88 · 1,88 | nessuna sala 3 × 3 |  |
| structure blocco | complesso | `complex-neapolis-lot.centro~usam-` «un isolato di palazzine» (structure, huge, -) | 1 in 1 luoghi | - | - | - | - | vedi i complessi |  |
| structure blocco | complesso | `complex-neapolis-lot.centro~usfm-` «un isolato di palazzine» (structure, huge, -) | 1 in 1 luoghi | - | - | - | - | vedi i complessi |  |
| structure blocco | complesso | `complex-neapolis-block~usfm0@13r` «un quartiere di palazzine» (structure, gargantuan, -) | 1 in 1 luoghi | - | - | - | - | vedi i complessi |  |
| structure blocco | complesso | `complex-neapolis-lot.borgo-popolare~us5m-` «un isolato di palazzine» (structure, huge, -) | 1 in 1 luoghi | - | - | - | - | vedi i complessi |  |

Lotti con un edificio che si entra: 10; sotto la soglia (9 caselle² di pavimento dalla porta, 3 di larghezza dentro i muri): 4; sopra la soglia ma senza una sala di 3 × 3: 6. Per origine (soglia + sala / lotti): complesso 0+0/4; Scultore 4+0/4; casa comune 0+6/6.
Per classe e taglia (soglia + sala / lotti): structure su lotto, voce structure medium 4+0/4; structure su lotto, voce structure large 0+6/6.

La libreria (classi structure e building, seme 1):

| voce | che cos'è | classe · taglia · vpt | da dove | lotti nel raggio | scatola visibile | piani · porta | pavimento · stanza più grande (caselle²) | largo dentro · quadrato · in piedi (caselle) | sotto la soglia | ponte gratuito (densità) |
|---|---|---|---|---|---|---|---|---|---|---|
| `building` «Casetta» | abitazione | building · medium · 20 | seme | 0 | 1,60 × 0,80 × 1,60 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | nessuna fino a 8: si riscolpisce |
| `fantasy-fontana-antica` «Fontana antica» | paesaggio costruito | building · medium · 20 | seme | 0 | 2,15 × 2,05 × 2,45 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** (non si entra) |  |
| `obj-edicola-di-lamiera-verde` «Edicola di lamiera verde» | paesaggio costruito | building · medium · 20 | Scultore | 0 | 1,75 × 1,75 × 2,00 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** (non si entra) |  |
| `struttura-il-condominio-dal-porto-medium` «un condominio dal portone verde con la c» | abitazione | structure · medium · 20 | Scultore | 1 | 2,25 × 1,85 × 2,00 | 0 · 1,50 | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | a vpt 10: 4,50 × 3,70, 10,71 caselle², porta 3,00 |
| `struttura-il-forno-di-quartiere-d-medium` «un forno di quartiere con la cantina del» | edificio | structure · medium · 20 | Scultore | 2 | 2,30 × 1,90 × 2,00 | 0 · 1,55 | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | a vpt 9: 5,11 × 4,22, 8,72 caselle², porta 3,44 |
| `pozzo` «Pozzo» | paesaggio costruito | building · medium · 20 | seme | 0 | 1,65 × 1,35 × 2,40 | 0 · - | 0,98 · 0,00 | 0,40 · 0,45 · 0,00 | **sotto la soglia** (non si entra) |  |
| `struttura-la-palazzina-del-forno--medium` «una palazzina col forno, la bottega al p» | abitazione | structure · medium · 20 | Scultore | 1 | 2,25 × 1,75 × 2,00 | 0 · 1,55 | 1,03 · 0,00 | 0,60 · 0,60 · 0,00 | **sotto la soglia** | a vpt 8: 5,63 × 4,38 (non sta nel lotto), 9,27 caselle², porta 3,88 |
| `structure` «Casa a graticcio» | abitazione | structure · large · 16 | seme | 0 | 3,38 × 2,06 × 3,75 | 1 · 2,06 | 3,77 · 3,77 | 1,31 · 1,31 · 1,31 | **sotto la soglia** |  |
| `fattoria` «Fattoria» | abitazione | structure · large · 16 | seme | 0 | 4,56 × 5,06 × 3,31 | 1 · 2,00 | 4,07 · 4,07 | 1,56 · 1,56 · 1,56 | **sotto la soglia** |  |
| `struttura-una-rimessa-delle-barche-sul-m` «una rimessa delle barche sul molo, con l» | edificio | structure · large · 16 | Scultore | 0 | 6,25 × 6,25 × 4,69 | 2 · 1,88 | 7,73 · 7,15 | 2,50 · 1,88 · 1,88 | **sotto la soglia** |  |
| `struttura-una-delegazione-di-quartiere-c` «una delegazione di quartiere col salone » | edificio | structure · large · 16 | Scultore | 0 | 4,06 × 5,00 × 5,00 | 2 · 1,88 | 8,03 · 8,03 | 2,81 · 2,19 · 2,19 | **sotto la soglia** |  |
| `struttura-locanda-del-cinghiale` «Locanda del cinghiale (locanda con la ca» | abitazione | structure · huge · 16 | seme | 0 | 6,81 × 5,25 × 5,69 | 2 · 1,88 | 9,93 · 5,79 | 1,81 · 1,81 · 1,81 | **sotto la soglia** |  |
| `struttura-torre-del-mago` «Torre del mago (torre con il sotterraneo» | edificio | structure · large · 16 | seme | 0 | 5,81 × 4,63 × 5,75 | 2 · 1,88 | 9,93 · 6,77 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fucina-nanica` «Fucina nanica (fucina con la cantina)» | edificio | structure · large · 16 | seme | 0 | 5,81 × 4,63 × 5,75 | 2 · 1,88 | 9,94 · 6,79 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-un-monumento-ai-caduti-su-un-b` «un monumento ai caduti su un basamento d» | paesaggio costruito | structure · large · 16 | Scultore | 0 | 5,63 × 5,94 × 5,00 | 2 · 1,88 | 10,61 · 10,61 | 2,81 · 2,81 · 2,81 | **sotto la soglia** (non si entra) |  |
| `struttura-una-serra-comunale-dei-giardin` «una serra comunale dei giardinieri del v» | edificio | structure · large · 16 | Scultore | 0 | 5,63 × 5,31 × 4,69 | 2 · 1,88 | 12,41 · 12,41 | 2,81 · 2,75 · 2,75 | **sotto la soglia** |  |
| `struttura-un-magazzino-all-ingrosso-con-` «un magazzino all'ingrosso con la rampa d» | edificio | structure · large · 16 | Scultore | 0 | 6,25 × 6,25 × 4,63 | 2 · 1,88 | 15,78 · 14,08 | 4,06 · 2,81 · 2,81 | nessuna sala 3 × 3 |  |
| `struttura-forte-di-frontiera` «Forte di frontiera (forte con le torri)» | edificio | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 4,63 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-residenza-del-borgomastro` «Residenza del borgomastro (residenza a d» | abitazione | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 5,00 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-tempio-della-luna` «Tempio della luna (tempio a gradoni)» | edificio | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 5,00 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fucina` «Fucina del fabbro, con la carbonaia sott» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-locanda` «Locanda del Cinghiale, con la cantina de» | abitazione | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-torre-di-guardia` «Torre di guardia del passo, con la segre» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-una-trattoria-con-le-camere-al` «una trattoria con le camere al piano di » | edificio | structure · large · 16 | Scultore | 0 | 4,81 × 5,06 × 6,25 | 2 · 1,88 | 17,69 · 10,49 | 4,63 · 2,06 · 2,06 | nessuna sala 3 × 3 |  |
| `struttura-casa-del-borgomastro` «Casa del borgomastro, a due piani» | abitazione | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fortino` «Fortino di confine» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-santuario` «Santuario della Luna d'Argento» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `casa-comune-structure-db3e2a36` «condomini di cinque-dieci piani in inton» | abitazione | structure · large · 16 | Scultore | 6 | 5,94 × 5,94 × 4,69 | 2 · 1,88 | 20,37 · 9,60 | 5,81 · 1,88 · 1,88 | nessuna sala 3 × 3 |  |
| `struttura-una-cascina-con-la-stalla-e-il` «una cascina con la stalla e il fienile s» | abitazione | structure · large · 16 | Scultore | 0 | 6,25 × 6,25 × 4,69 | 2 · 1,88 | 21,12 · 9,26 | 4,69 · 1,88 · 1,88 | nessuna sala 3 × 3 |  |
| `struttura-una-cascina-abbandonata-ai-mar` «una cascina abbandonata ai margini della» | abitazione | structure · large · 16 | Scultore | 0 | 5,94 × 6,00 × 5,00 | 2 · 1,88 | 23,39 · 9,73 | 5,38 · 1,88 · 1,88 | nessuna sala 3 × 3 |  |

Nella libreria (sotto la soglia + senza sala 3 × 3 / voci): abitazioni 6+6/12, altri edifici che si entrano 4+10/14, paesaggio costruito 4+0/4; Medie e building 7+0/7, dalla Grande in su 7+16/23.

I complessi (neapolis), per massa, 6 semi: lot: 19 edifici, 6 senza un quadrato di 2 × 2 vani di stanze a terra, il più piccolo 1 vani; villa: 12 edifici, 6 senza un quadrato di 2 × 2 vani di stanze a terra, il più piccolo 4 vani; tower: 6 edifici, 0 senza un quadrato di 2 × 2 vani di stanze a terra, il più piccolo 16 vani; block: 55 edifici, 13 senza un quadrato di 2 × 2 vani di stanze a terra, il più piccolo 2 vani; station: 12 edifici, 6 senza un quadrato di 2 × 2 vani di stanze a terra, il più piccolo 3 vani; palazzo-e-casette-nel-verde: 16 edifici, 10 senza un quadrato di 2 × 2 vani di stanze a terra, il più piccolo 2 vani

(187 s)
foto: 8 edifici e il confronto (struttura-il-condominio-dal-porto-medium, -, casa-comune-structure-db3e2a36, -)

## orichalcum

- casa comune: «Le case comuni sono file di case a schiera di mattoni rosso scuro, a u»; complessi: steampunk (accesi); lotti entro 3 luoghi: 42
- lotti per lato (corto×lungo, muri compresi): 7×7 20 (structure), 10×10 6 (structure), 7×8 6 (structure), 5×5 5 (structure), 3×4 1 (building), 8×8 1 (structure)

| lotto | origine | voce (classe, taglia, vpt) | lotti | scatola visibile | piani · porta | pavimento dalla porta · stanza più grande (caselle²) | largo dentro · quadrato dalla porta · in piedi (caselle) | sotto la soglia | ponte gratuito (densità) |
|---|---|---|---|---|---|---|---|---|---|
| structure 7×7 | Scultore | `struttura-il-casotto-dei-facchini-della-` «il casotto dei facchini della posta, con la » (structure, large, 16) | 1 in 1 luoghi | 5,31 × 5,00 × 4,81 | 2 · 1,88 | 7,92 · 7,92 | 2,81 · 2,19 · 2,19 | **sotto la soglia** |  |
| structure 7×8 | Scultore | `struttura-il-forno-di-quartiere-con-la-c` «il forno di quartiere, con la carbonaia in c» (structure, large, 16) | 1 in 1 luoghi | 6,25 × 6,25 × 6,25 | 2 · 1,88 | 11,88 · 3,42 | 3,44 · 1,19 · 1,19 | nessuna sala 3 × 3 |  |
| structure 7×8, 8×7 | Scultore | `struttura-il-lavatoio-coperto-sulla-riva` «il lavatoio coperto sulla riva del Grigiolo,» (structure, large, 16) | 2 in 2 luoghi | 6,25 × 6,25 × 4,94 | 2 · 1,88 | 10,88-11,96 · 8,03-8,91 | 3,38-3,69 · 2,19-2,50 · 2,19 | nessuna sala 3 × 3 (non si entra) |  |
| structure 7×7 | Scultore | `struttura-una-caserma-di-mattoni-con-la-` «una caserma di mattoni con la torre d'avvist» (structure, large, 16) | 2 in 2 luoghi | 5,75 × 5,06 × 6,25 | 2 · 1,88 | 13,96-14,25 · 7,14-8,21 | 4,38 · 1,56 · 1,56 | nessuna sala 3 × 3 |  |
| structure 7×7 | Scultore | `struttura-il-forno-di-mastro-abbondio-bo` «il forno di mastro Abbondio, bottega di matt» (structure, large, 16) | 1 in 1 luoghi | 5,63 × 5,94 × 6,19 | 2 · 1,88 | 14,93 · 3,59 | 4,56 · 1,44 · 1,44 | nessuna sala 3 × 3 |  |
| structure 7×8 | Scultore | `struttura-il-lavatoio-coperto-sull-argin` «Il lavatoio coperto sull'argine del Grigiolo» (structure, large, 16) | 2 in 2 luoghi | 6,25 × 6,25 × 5,00 | 2 · 1,88 | 15,45-17,20 · 8,03-11,66 | 4,69 · 2,19 · 2,19 | nessuna sala 3 × 3 (non si entra) |  |
| structure 7×7 | Scultore | `struttura-il-forno-del-fornaio-dell-alba` «il forno del fornaio dell'alba, con la bocca» (structure, large, 16) | 1 in 1 luoghi | 4,81 × 6,25 × 6,25 | 2 · 1,88 | 17,34 · 14,77 | 4,31 · 1,69 · 1,69 | nessuna sala 3 × 3 |  |
| structure 7×7, 5×5, 10×10 | casa comune | `casa-comune-structure-fc3c5f5a` «Le case comuni sono file di case a schiera d» (structure, large, 16) | 10 in 7 luoghi | 6,25 × 6,25 × 5,00 | 2 · 1,88 | 19,32-21,89 · 11,25-13,44 | 4,38-4,69 · 2,19-2,50 · 2,19 | nessuna sala 3 × 3 |  |
| structure 7×7, 10×10 | Scultore | `struttura-una-casa-di-ringhiera-a-tre-pi` «una casa di ringhiera a tre piani con il bal» (structure, large, 16) | 4 in 4 luoghi | 6,25 × 6,25 × 5,00 | 2 · 1,88 | 23,59-25,25 · 12,03-13,69 | 4,69-5,00 · 2,19-2,50 · 2,19 | nessuna sala 3 × 3 |  |
| building 4×3 | fantasma | `ghost-16-12-10` «Le case comuni sono file di case a schiera d» (building, medium, -) | 1 in 1 luoghi | - | - | - | - | aspetta casa-comune-building-fc3c5f5a |  |
| structure 7×7 | fantasma | `ghost-28-28-20` «Il capannone della pompa a vapore di riserva» (building, medium, -) | 7 in 5 luoghi | - | - | - | - | aspetta struttura-il-capannone-della-pompa-a-vap |  |
| structure blocco | complesso | `complex-steampunk-block~usfm1@13` «un isolato di case a schiera» (structure, gargantuan, -) | 1 in 1 luoghi | - | - | - | - | vedi i complessi |  |
| structure 10×10 | fantasma | `ghost-40-40-20` «la baracca dei carbonai, dove si pesa e si b» (building, medium, -) | 3 in 3 luoghi | - | - | - | - | aspetta struttura-la-baracca-dei-carbonai-dove-s |  |
| structure 5×5 | fantasma | `ghost-20-20-8` «La stalla dei carrettieri di Brunasca, dove » (building, medium, -) | 1 in 1 luoghi | - | - | - | - | aspetta struttura-la-stalla-dei-carrettie-medium |  |
| structure 8×8 | fantasma | `ghost-32-32-20` «la stazione di Ferrolva, con la pensilina di» (building, medium, -) | 1 in 1 luoghi | - | - | - | - | aspetta struttura-la-stazione-di-ferrolva-con-la |  |
| structure 10×10 | fantasma | `ghost-40-40-30` «una casa di ringhiera a tre piani con il bal» (building, medium, -) | 1 in 1 luoghi | - | - | - | - | aspetta struttura-una-casa-di-ringhiera-a-t-huge |  |
| structure blocco | complesso | `complex-steampunk-lot~us0m-` «una schiera di case col cortile» (structure, huge, -) | 1 in 1 luoghi | - | - | - | - | vedi i complessi |  |
| structure 8×7 | fantasma | `ghost-32-28-20` «la casa del barcaiolo sull'argine, con la ca» (building, medium, -) | 1 in 1 luoghi | - | - | - | - | aspetta struttura-la-casa-del-barcaiolo-sull-arg |  |
| structure blocco | complesso | `complex-steampunk-lot.viali~us5m-` «una schiera di case col cortile» (structure, huge, -) | 1 in 1 luoghi | - | - | - | - | vedi i complessi |  |

Lotti con un edificio che si entra: 20; sotto la soglia (9 caselle² di pavimento dalla porta, 3 di larghezza dentro i muri): 1; sopra la soglia ma senza una sala di 3 × 3: 19. Per origine (soglia + sala / lotti): Scultore 1+9/14; casa comune 0+10/10; fantasma 0+0/15; complesso 0+0/3.
Per classe e taglia (soglia + sala / lotti): structure su lotto, voce structure large 1+19/20.

La libreria (classi structure e building, seme 1):

| voce | che cos'è | classe · taglia · vpt | da dove | lotti nel raggio | scatola visibile | piani · porta | pavimento · stanza più grande (caselle²) | largo dentro · quadrato · in piedi (caselle) | sotto la soglia | ponte gratuito (densità) |
|---|---|---|---|---|---|---|---|---|---|---|
| `building` «Casetta» | abitazione | building · medium · 20 | seme | 0 | 1,60 × 0,80 × 1,60 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | nessuna fino a 8: si riscolpisce |
| `fantasy-fontana-antica` «Fontana antica» | paesaggio costruito | building · medium · 20 | seme | 0 | 2,15 × 2,05 × 2,45 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** (non si entra) |  |
| `obj-pompa-di-ghisa-con-abbev` «Pompa di ghisa con abbeveratoio» | edificio | building · medium · 20 | Scultore | 0 | 2,35 × 2,35 × 1,75 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | nessuna fino a 8: si riscolpisce |
| `pozzo` «Pozzo» | paesaggio costruito | building · medium · 20 | seme | 0 | 1,65 × 1,35 × 2,40 | 0 · - | 0,98 · 0,00 | 0,40 · 0,45 · 0,00 | **sotto la soglia** (non si entra) |  |
| `structure` «Casa a graticcio» | abitazione | structure · large · 16 | seme | 0 | 3,38 × 2,06 × 3,75 | 1 · 2,06 | 3,77 · 3,77 | 1,31 · 1,31 · 1,31 | **sotto la soglia** |  |
| `fattoria` «Fattoria» | abitazione | structure · large · 16 | seme | 0 | 4,56 × 5,06 × 3,31 | 1 · 2,00 | 4,07 · 4,07 | 1,56 · 1,56 · 1,56 | **sotto la soglia** |  |
| `struttura-il-casotto-dei-facchini-della-` «il casotto dei facchini della posta, con» | edificio | structure · large · 16 | Scultore | 1 | 5,31 × 5,00 × 5,00 | 2 · 1,88 | 7,92 · 7,36 | 2,81 · 2,19 · 2,19 | **sotto la soglia** |  |
| `struttura-una-cava-di-pietra-sul-fianco-` «una cava di pietra sul fianco della coll» | edificio | structure · large · 16 | Scultore | 0 | 6,25 × 6,25 × 4,81 | 2 · 1,88 | 8,03 · 8,03 | 2,81 · 2,19 · 2,19 | **sotto la soglia** |  |
| `struttura-un-castello-di-pozzo-abbandona` «un castello di pozzo abbandonato, con la» | edificio | structure · large · 16 | Scultore | 0 | 5,94 × 6,25 × 4,81 | 2 · 1,88 | 9,13 · 8,65 | 2,50 · 1,88 · 1,88 | **sotto la soglia** |  |
| `struttura-locanda-del-cinghiale` «Locanda del cinghiale (locanda con la ca» | abitazione | structure · huge · 16 | seme | 0 | 6,81 × 5,25 × 5,69 | 2 · 1,88 | 9,93 · 5,79 | 1,81 · 1,81 · 1,81 | **sotto la soglia** |  |
| `struttura-torre-del-mago` «Torre del mago (torre con il sotterraneo» | edificio | structure · large · 16 | seme | 0 | 5,81 × 4,63 × 5,75 | 2 · 1,88 | 9,93 · 6,77 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fucina-nanica` «Fucina nanica (fucina con la cantina)» | edificio | structure · large · 16 | seme | 0 | 5,81 × 4,63 × 5,75 | 2 · 1,88 | 9,94 · 6,79 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-una-torre-dell-orologio-civico` «una torre dell'orologio civico in matton» | edificio | structure · large · 16 | Scultore | 0 | 6,25 × 6,25 × 4,69 | 2 · 1,88 | 10,12 · 10,12 | 2,81 · 2,50 · 2,50 | **sotto la soglia** |  |
| `struttura-il-lavatoio-coperto-sulla-riva` «un lavatoio coperto sulla riva, con le v» | paesaggio costruito | structure · large · 16 | Scultore | 2 | 6,25 × 6,25 × 4,94 | 2 · 1,88 | 10,88 · 8,03 | 3,38 · 2,19 · 2,19 | nessuna sala 3 × 3 (non si entra) |  |
| `struttura-il-forno-di-quartiere-con-la-c` «un forno di quartiere con la carbonaia i» | edificio | structure · large · 16 | Scultore | 1 | 6,25 × 6,25 × 6,25 | 2 · 1,88 | 11,85 · 3,42 | 3,44 · 1,19 · 1,19 | nessuna sala 3 × 3 |  |
| `struttura-un-magazzino-di-banchina-con-l` «un magazzino di banchina con la gru a va» | edificio | structure · large · 16 | Scultore | 0 | 6,25 × 6,25 × 4,75 | 2 · 1,88 | 12,25 · 11,74 | 2,19 · 2,19 · 2,19 | **sotto la soglia** |  |
| `struttura-il-forno-di-mastro-abbondio-bo` «una bottega di mattoni col forno a legna» | edificio | structure · large · 16 | Scultore | 1 | 5,63 × 5,94 × 6,19 | 2 · 1,88 | 13,46 · 5,85 | 4,06 · 1,44 · 1,44 | nessuna sala 3 × 3 |  |
| `struttura-una-caserma-di-mattoni-con-la-` «una caserma di mattoni con la torre d'av» | edificio | structure · large · 16 | Scultore | 2 | 4,81 × 5,06 × 6,25 | 2 · 1,88 | 13,96 · 8,21 | 4,38 · 1,56 · 1,56 | nessuna sala 3 × 3 |  |
| `struttura-il-lavatoio-coperto-sull-argin` «un lavatoio coperto sull'argine, con le » | paesaggio costruito | structure · large · 16 | Scultore | 2 | 6,25 × 6,25 × 5,00 | 2 · 1,88 | 16,22 · 10,69 | 4,38 · 1,88 · 1,88 | nessuna sala 3 × 3 (non si entra) |  |
| `struttura-forte-di-frontiera` «Forte di frontiera (forte con le torri)» | edificio | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 4,63 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-residenza-del-borgomastro` «Residenza del borgomastro (residenza a d» | abitazione | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 5,00 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-tempio-della-luna` «Tempio della luna (tempio a gradoni)» | edificio | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 5,00 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fucina` «Fucina del fabbro, con la carbonaia sott» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-locanda` «Locanda del Cinghiale, con la cantina de» | abitazione | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-torre-di-guardia` «Torre di guardia del passo, con la segre» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-il-forno-del-fornaio-dell-alba` «un forno con la bocca di mattoni e la ca» | edificio | structure · large · 16 | Scultore | 1 | 4,81 × 6,25 × 6,25 | 2 · 1,88 | 17,34 · 14,77 | 4,31 · 1,69 · 1,69 | nessuna sala 3 × 3 |  |
| `struttura-casa-del-borgomastro` «Casa del borgomastro, a due piani» | abitazione | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fortino` «Fortino di confine» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-santuario` «Santuario della Luna d'Argento» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `casa-comune-structure-fc3c5f5a` «Le case comuni sono file di case a schie» | abitazione | structure · large · 16 | Scultore | 10 | 6,25 × 6,25 × 5,00 | 2 · 1,88 | 21,66 · 12,62 | 4,38 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| `struttura-una-casa-di-ringhiera-a-tre-pi` «una casa di ringhiera a tre piani con il» | abitazione | structure · large · 16 | Scultore | 4 | 6,25 × 6,25 × 5,00 | 2 · 1,88 | 23,59 · 12,03 | 4,69 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |

Nella libreria (sotto la soglia + senza sala 3 × 3 / voci): abitazioni 4+5/9, altri edifici che si entrano 6+12/18, paesaggio costruito 2+2/4; Medie e building 4+0/4, dalla Grande in su 8+19/27.

I complessi (steampunk), per massa, 6 semi: lot: 11 edifici, 0 senza un quadrato di 2 × 2 vani di stanze a terra, il più piccolo 6 vani; block: 41 edifici, 0 senza un quadrato di 2 × 2 vani di stanze a terra, il più piccolo 6 vani; station: 6 edifici, 0 senza un quadrato di 2 × 2 vani di stanze a terra, il più piccolo 9 vani; officine-e-vicoli: 16 edifici, 4 senza un quadrato di 2 × 2 vani di stanze a terra, il più piccolo 5 vani

(117 s)
foto: 6 edifici e il confronto (-, -, casa-comune-structure-fc3c5f5a, struttura-una-casa-di-ringhiera-a-tre-pi)

## sidera

- casa comune: «Condomini bassi e tarchiati di cemento a fasce, con balconi sporgenti »; complessi: aurora (spenti); lotti entro 3 luoghi: 48
- lotti per lato (corto×lungo, muri compresi): 7×7 25 (structure), 5×5 21 (structure), 7×8 2 (structure)

| lotto | origine | voce (classe, taglia, vpt) | lotti | scatola visibile | piani · porta | pavimento dalla porta · stanza più grande (caselle²) | largo dentro · quadrato dalla porta · in piedi (caselle) | sotto la soglia | ponte gratuito (densità) |
|---|---|---|---|---|---|---|---|---|---|
| structure 5×5 | riuso della libreria | `struttura-la-stamperia-del-cortil-medium` «la stamperia del cortile, con il torchio nel» (structure, medium, 20) | 1 in 1 luoghi | 2,25 × 1,90 × 1,95 | 1 · 1,15 | 2,90 · 2,90 | 1,45 · 1,45 · 0,00 | **sotto la soglia** | a vpt 11: 4,09 × 3,45, 10,36 caselle², porta 2,09 |
| structure 5×5 | Scultore | `struttura-la-stamperia-dei-fogli--medium` «la stamperia dei fogli del rione, con la can» (structure, medium, 20) | 1 in 1 luoghi | 2,25 × 1,90 × 1,95 | 1 · 1,15 | 2,90 · 2,90 | 1,45 · 1,45 · 0,00 | **sotto la soglia** | a vpt 11: 4,09 × 3,45, 10,36 caselle², porta 2,09 |
| structure 7×7 | Scultore | `struttura-la-colombaia-di-lamiera-sulla-` «la colombaia di lamiera sulla terrazza delle» (structure, large, 16) | 1 in 1 luoghi | 4,69 × 4,69 × 4,69 | 2 · 1,88 | 10,26 · 7,07 | 3,13 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| structure 7×7 | Scultore | `struttura-la-stamperia-del-cortile-con-i` «la stamperia del cortile, con il torchio di » (structure, large, 16) | 2 in 2 luoghi | 5,31 × 5,00 × 4,94 | 2 · 1,88 | 11,37-12,32 · 8,91-9,79 | 3,13-3,50 · 2,50-2,81 · 2,50 | nessuna sala 3 × 3 |  |
| structure 7×7 | Scultore | `struttura-la-vecchia-rimessa-dei-tram-di` «la vecchia rimessa dei tram di mattoni rossi» (structure, large, 16) | 2 in 2 luoghi | 4,50 × 6,25 × 4,88 | 2 · 1,88 | 11,43-11,45 · 5,72 | 3,50 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| structure 7×7, 7×8 | Scultore | `struttura-una-fontana-pubblica-coperta-s` «una fontana pubblica coperta sotto una tetto» (structure, large, 16) | 3 in 3 luoghi | 4,19 × 4,75 × 4,25 | 2 · 1,88 | 11,70-12,77 · 9,71-10,78 | 3,56 · 1,88-2,19 · 1,88 | nessuna sala 3 × 3 (non si entra) |  |
| structure 7×7 | Scultore | `struttura-la-stamperia-dei-fogli-del-rio` «la stamperia dei fogli del rione» (structure, large, 16) | 2 in 2 luoghi | 4,44 × 5,63 × 6,06 | 2 · 1,88 | 12,61-14,63 · 5,85-11,35 | 3,44 · 1,44-1,81 · 1,44 | nessuna sala 3 × 3 |  |
| structure 7×7 | Scultore | `struttura-la-stamperia-dei-fogli-del-mat` «la stamperia dei fogli del mattino, con la c» (structure, large, 16) | 1 in 1 luoghi | 5,63 × 6,25 × 5,94 | 2 · 1,88 | 15,95 · 8,66 | 4,81 · 1,44 · 1,44 | nessuna sala 3 × 3 |  |
| structure 8×7, 7×7 | Scultore | `struttura-la-pensione-delle-grondaie-sta` «una pensione con stanze in affitto sopra una» (structure, large, 16) | 2 in 2 luoghi | 4,81 × 5,06 × 6,13 | 2 · 1,88 | 16,75-17,00 · 10,61-12,25 | 4,25-4,56 · 1,75-2,38 · 2,38 | nessuna sala 3 × 3 |  |
| structure 7×7 | Scultore | `struttura-la-stamperia-della-corte-con-l` «la stamperia della Corte, con l'insegna al n» (structure, large, 16) | 1 in 1 luoghi | 5,44 × 5,63 × 4,75 | 2 · 1,88 | 18,21 · 15,29 | 4,69 · 3,06 · 3,06 | no |  |
| structure 7×7 | Scultore | `struttura-la-casa-cisterna-di-mattoni-co` «una casa-cisterna di mattoni con la terrazza» (structure, large, 16) | 3 in 3 luoghi | 5,69 × 5,69 × 4,94 | 2 · 1,88 | 18,85-20,22 · 9,55-10,33 | 4,69 · 2,50 · 2,50 | nessuna sala 3 × 3 |  |
| structure 7×7 | Scultore | `struttura-la-friggitoria-di-mattoni-sul-` «la friggitoria di mattoni sul canale, con l'» (structure, large, 16) | 1 in 1 luoghi | 6,25 × 5,88 × 5,00 | 2 · 1,88 | 19,87 · 9,61 | 5,44 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| structure 7×7, 5×5 | casa comune | `casa-comune-structure-2d3c935c` «Condomini bassi e tarchiati di cemento a fas» (structure, large, 16) | 28 in 17 luoghi | 6,25 × 5,38 × 4,94 | 2 · 1,88 | 21,52-21,73 · 9,09-9,16 | 4,94 · 1,88 · 1,88 | nessuna sala 3 × 3 |  |

Lotti con un edificio che si entra: 45; sotto la soglia (9 caselle² di pavimento dalla porta, 3 di larghezza dentro i muri): 2; sopra la soglia ma senza una sala di 3 × 3: 42. Per origine (soglia + sala / lotti): Scultore 1+14/19; casa comune 0+28/28; riuso della libreria 1+0/1.
Per classe e taglia (soglia + sala / lotti): structure su lotto, voce structure large 0+42/43; structure su lotto, voce structure medium 2+0/2.

La libreria (classi structure e building, seme 1):

| voce | che cos'è | classe · taglia · vpt | da dove | lotti nel raggio | scatola visibile | piani · porta | pavimento · stanza più grande (caselle²) | largo dentro · quadrato · in piedi (caselle) | sotto la soglia | ponte gratuito (densità) |
|---|---|---|---|---|---|---|---|---|---|---|
| `building` «Casetta» | abitazione | building · medium · 20 | seme | 0 | 1,60 × 0,80 × 1,60 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | nessuna fino a 8: si riscolpisce |
| `fantasy-fontana-antica` «Fontana antica» | paesaggio costruito | building · medium · 20 | seme | 0 | 2,15 × 2,05 × 2,45 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** (non si entra) |  |
| `pozzo` «Pozzo» | paesaggio costruito | building · medium · 20 | seme | 0 | 1,65 × 1,35 × 2,40 | 0 · - | 0,98 · 0,00 | 0,40 · 0,45 · 0,00 | **sotto la soglia** (non si entra) |  |
| `struttura-la-stamperia-dei-fogli--medium` «la stamperia dei fogli del rione, con la» | edificio | structure · medium · 20 | Scultore | 1 | 2,25 × 1,90 × 1,95 | 1 · 1,15 | 2,90 · 2,90 | 1,45 · 1,45 · 0,00 | **sotto la soglia** | a vpt 11: 4,09 × 3,45, 10,36 caselle², porta 2,09 |
| `struttura-la-stamperia-del-cortil-medium` «la stamperia del cortile, con il torchio» | edificio | structure · medium · 20 | riuso della libreria | 1 | 2,25 × 1,90 × 1,95 | 1 · 1,15 | 2,90 · 2,90 | 1,45 · 1,45 · 0,00 | **sotto la soglia** | a vpt 11: 4,09 × 3,45, 10,36 caselle², porta 2,09 |
| `structure` «Casa a graticcio» | abitazione | structure · large · 16 | seme | 0 | 3,38 × 2,06 × 3,75 | 1 · 2,06 | 3,77 · 3,77 | 1,31 · 1,31 · 1,31 | **sotto la soglia** |  |
| `fattoria` «Fattoria» | abitazione | structure · large · 16 | seme | 0 | 4,56 × 5,06 × 3,31 | 1 · 2,00 | 4,07 · 4,07 | 1,56 · 1,56 · 1,56 | **sotto la soglia** |  |
| `struttura-una-fontana-monumentale-di-vet` «una fontana monumentale di vetro e accia» | paesaggio costruito | structure · large · 16 | Scultore | 0 | 6,25 × 6,25 × 4,31 | 2 · 1,88 | 8,81 · 7,35 | 2,81 · 2,19 · 2,19 | **sotto la soglia** (non si entra) |  |
| `struttura-la-colombaia-di-lamiera-sulla-` «una colombaia di lamiera su una terrazza» | edificio | structure · large · 16 | Scultore | 1 | 4,69 × 4,69 × 4,69 | 2 · 1,88 | 9,54 · 6,57 | 2,81 · 2,19 · 2,19 | **sotto la soglia** |  |
| `struttura-locanda-del-cinghiale` «Locanda del cinghiale (locanda con la ca» | abitazione | structure · huge · 16 | seme | 0 | 6,81 × 5,25 × 5,69 | 2 · 1,88 | 9,93 · 5,79 | 1,81 · 1,81 · 1,81 | **sotto la soglia** |  |
| `struttura-torre-del-mago` «Torre del mago (torre con il sotterraneo» | edificio | structure · large · 16 | seme | 0 | 5,81 × 4,63 × 5,75 | 2 · 1,88 | 9,93 · 6,77 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fucina-nanica` «Fucina nanica (fucina con la cantina)» | edificio | structure · large · 16 | seme | 0 | 5,81 × 4,63 × 5,75 | 2 · 1,88 | 9,94 · 6,79 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-un-posto-di-guardia-di-compagn` «un posto di guardia di compagnia in ceme» | edificio | structure · large · 16 | Scultore | 0 | 4,69 × 4,69 × 5,00 | 2 · 1,88 | 11,24 · 11,24 | 3,13 · 2,50 · 2,50 | nessuna sala 3 × 3 |  |
| `struttura-la-vecchia-rimessa-dei-tram-di` «una vecchia rimessa dei tram di mattoni » | edificio | structure · large · 16 | Scultore | 2 | 4,50 × 6,25 × 4,88 | 2 · 1,88 | 11,43 · 5,72 | 3,50 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| `struttura-la-stamperia-del-cortile-con-i` «una stamperia di cortile, con il torchio» | edificio | structure · large · 16 | Scultore | 2 | 5,31 × 5,00 × 4,94 | 2 · 1,88 | 12,25 · 9,79 | 3,44 · 2,81 · 2,81 | nessuna sala 3 × 3 |  |
| `struttura-una-fontana-pubblica-coperta-s` «una fontana pubblica coperta sotto una t» | paesaggio costruito | structure · large · 16 | Scultore | 3 | 4,19 × 4,75 × 4,25 | 2 · 1,88 | 12,77 · 10,78 | 3,56 · 2,19 · 2,19 | nessuna sala 3 × 3 (non si entra) |  |
| `struttura-un-giardino-pensile-di-vetro-c` «un giardino pensile di vetro con alberi » | edificio | structure · large · 16 | Scultore | 0 | 5,06 × 5,31 × 4,69 | 2 · 1,88 | 13,25 · 10,80 | 4,38 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| `struttura-la-stamperia-dei-fogli-del-rio` «una stamperia di fogli di quartiere» | edificio | structure · large · 16 | Scultore | 2 | 4,44 × 5,63 × 6,06 | 2 · 1,88 | 13,61 · 6,50 | 3,44 · 1,75 · 1,75 | nessuna sala 3 × 3 |  |
| `struttura-la-stamperia-dei-fogli-del-mat` «una stamperia di fogli delle notizie, co» | edificio | structure · large · 16 | Scultore | 1 | 5,63 × 6,25 × 5,94 | 2 · 1,88 | 15,95 · 8,66 | 4,81 · 1,44 · 1,44 | nessuna sala 3 × 3 |  |
| `struttura-forte-di-frontiera` «Forte di frontiera (forte con le torri)» | edificio | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 4,63 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-residenza-del-borgomastro` «Residenza del borgomastro (residenza a d» | abitazione | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 5,00 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-tempio-della-luna` «Tempio della luna (tempio a gradoni)» | edificio | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 5,00 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fucina` «Fucina del fabbro, con la carbonaia sott» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-locanda` «Locanda del Cinghiale, con la cantina de» | abitazione | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-torre-di-guardia` «Torre di guardia del passo, con la segre» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-la-pensione-delle-grondaie-sta` «una pensione con stanze in affitto sopra» | edificio | structure · large · 16 | Scultore | 2 | 4,50 × 5,38 × 6,13 | 2 · 1,88 | 17,00 · 12,25 | 4,25 · 1,50 · 1,50 | nessuna sala 3 × 3 |  |
| `struttura-la-stamperia-della-corte-con-l` «una stamperia con l'insegna al neon verd» | edificio | structure · large · 16 | Scultore | 1 | 5,44 × 5,63 × 4,75 | 2 · 1,88 | 17,10 · 14,19 | 4,69 · 2,81 · 2,81 | nessuna sala 3 × 3 |  |
| `struttura-la-friggitoria-di-mattoni-sul-` «una friggitoria di mattoni sul canale, c» | edificio | structure · large · 16 | Scultore | 1 | 6,25 × 5,38 × 5,00 | 2 · 1,88 | 17,23 · 9,61 | 4,63 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| `struttura-casa-del-borgomastro` «Casa del borgomastro, a due piani» | abitazione | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fortino` «Fortino di confine» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-santuario` «Santuario della Luna d'Argento» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-la-casa-cisterna-di-mattoni-co` «una casa-cisterna di mattoni con la terr» | abitazione | structure · large · 16 | Scultore | 3 | 5,69 × 6,00 × 4,94 | 2 · 1,88 | 20,22 · 10,16 | 4,69 · 2,50 · 2,50 | nessuna sala 3 × 3 |  |
| `casa-comune-structure-2d3c935c` «Condomini bassi e tarchiati di cemento a» | abitazione | structure · large · 16 | Scultore | 28 | 6,25 × 5,38 × 4,94 | 2 · 1,88 | 21,59 · 9,16 | 4,94 · 1,88 · 1,88 | nessuna sala 3 × 3 |  |

Nella libreria (sotto la soglia + senza sala 3 × 3 / voci): abitazioni 4+5/9, altri edifici che si entrano 3+17/20, paesaggio costruito 3+1/4; Medie e building 5+0/5, dalla Grande in su 5+23/28.

(63 s)
foto: 7 edifici e il confronto (struttura-la-stamperia-del-cortil-medium, -, casa-comune-structure-2d3c935c, struttura-la-stamperia-del-cortile-con-i)

## astra

- casa comune: «Le case comuni sono moduli abitativi di lamiera rivettata a botte, bas»; complessi: aurora (spenti); lotti entro 3 luoghi: 12
- lotti per lato (corto×lungo, muri compresi): 4×4 12 (building)

| lotto | origine | voce (classe, taglia, vpt) | lotti | scatola visibile | piani · porta | pavimento dalla porta · stanza più grande (caselle²) | largo dentro · quadrato dalla porta · in piedi (caselle) | sotto la soglia | ponte gratuito (densità) |
|---|---|---|---|---|---|---|---|---|---|
| building 4×4 | casa comune | `casa-comune-building-30aa5bf7` «Le case comuni sono moduli abitativi di lami» (building, medium, 14) | 12 in 3 luoghi | 3,50 × 3,36 × 2,71 | 1 · - | 8,51 · 8,51 | 2,64 · 2,64 · 2,64 | **sotto la soglia** | nessuna fino a 8: si riscolpisce |

Lotti con un edificio che si entra: 12; sotto la soglia (9 caselle² di pavimento dalla porta, 3 di larghezza dentro i muri): 12; sopra la soglia ma senza una sala di 3 × 3: 0. Per origine (soglia + sala / lotti): casa comune 12+0/12.
Per classe e taglia (soglia + sala / lotti): building su lotto, voce building medium 12+0/12.

La libreria (classi structure e building, seme 1):

| voce | che cos'è | classe · taglia · vpt | da dove | lotti nel raggio | scatola visibile | piani · porta | pavimento · stanza più grande (caselle²) | largo dentro · quadrato · in piedi (caselle) | sotto la soglia | ponte gratuito (densità) |
|---|---|---|---|---|---|---|---|---|---|---|
| `building` «Casetta» | abitazione | building · medium · 20 | seme | 0 | 1,60 × 0,80 × 1,60 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | nessuna fino a 8: si riscolpisce |
| `fantasy-fontana-antica` «Fontana antica» | paesaggio costruito | building · medium · 20 | seme | 0 | 2,15 × 2,05 × 2,45 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** (non si entra) |  |
| `pozzo` «Pozzo» | paesaggio costruito | building · medium · 20 | seme | 0 | 1,65 × 1,35 × 2,40 | 0 · - | 0,98 · 0,00 | 0,40 · 0,45 · 0,00 | **sotto la soglia** (non si entra) |  |
| `structure` «Casa a graticcio» | abitazione | structure · large · 16 | seme | 0 | 3,38 × 2,06 × 3,75 | 1 · 2,06 | 3,77 · 3,77 | 1,31 · 1,31 · 1,31 | **sotto la soglia** |  |
| `fattoria` «Fattoria» | abitazione | structure · large · 16 | seme | 0 | 4,56 × 5,06 × 3,31 | 1 · 2,00 | 4,07 · 4,07 | 1,56 · 1,56 · 1,56 | **sotto la soglia** |  |
| `struttura-un-memoriale-dei-minatori-con-` «un memoriale dei minatori con la vecchia» | edificio | structure · large · 16 | Scultore | 0 | 5,06 × 5,31 × 4,69 | 2 · 1,88 | 7,97 · 7,97 | 2,81 · 2,19 · 2,19 | **sotto la soglia** |  |
| `struttura-un-officina-di-scafo-con-la-sa` «un'officina di scafo con la saldatrice a» | edificio | structure · large · 16 | Scultore | 0 | 4,75 × 4,69 × 4,75 | 2 · 1,88 | 7,97 · 7,97 | 2,81 · 2,19 · 2,19 | **sotto la soglia** |  |
| `struttura-un-vivaio-di-serra-con-le-vasc` «un vivaio di serra con le vasche delle c» | edificio | structure · large · 16 | Scultore | 0 | 5,31 × 5,31 × 4,69 | 2 · 1,88 | 8,03 · 8,03 | 2,81 · 2,19 · 2,19 | **sotto la soglia** |  |
| `casa-comune-building-30aa5bf7` «Le case comuni sono moduli abitativi di » | abitazione | building · medium · 14 | altro: T685: la casa comune dei lotti piccoli s | 12 | 3,50 × 3,36 × 2,71 | 1 · - | 8,51 · 8,51 | 2,64 · 2,64 · 2,64 | **sotto la soglia** | nessuna fino a 8: si riscolpisce |
| `struttura-una-casamatta-di-guardia-con-i` «una casamatta di guardia con il faro di » | edificio | structure · large · 16 | Scultore | 0 | 5,31 × 5,31 × 4,63 | 2 · 1,88 | 9,79 · 9,79 | 2,81 · 2,19 · 2,19 | **sotto la soglia** |  |
| `struttura-locanda-del-cinghiale` «Locanda del cinghiale (locanda con la ca» | abitazione | structure · huge · 16 | seme | 0 | 6,81 × 5,25 × 5,69 | 2 · 1,88 | 9,93 · 5,79 | 1,81 · 1,81 · 1,81 | **sotto la soglia** |  |
| `struttura-torre-del-mago` «Torre del mago (torre con il sotterraneo» | edificio | structure · large · 16 | seme | 0 | 5,81 × 4,63 × 5,75 | 2 · 1,88 | 9,93 · 6,77 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fucina-nanica` «Fucina nanica (fucina con la cantina)» | edificio | structure · large · 16 | seme | 0 | 5,81 × 4,63 × 5,75 | 2 · 1,88 | 9,94 · 6,79 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-una-sala-comune-d-equipaggio-c` «una sala comune d'equipaggio con la cist» | edificio | structure · large · 16 | Scultore | 0 | 5,38 × 5,63 × 4,50 | 2 · 1,88 | 11,54 · 11,54 | 2,81 · 2,44 · 2,44 | **sotto la soglia** |  |
| `struttura-una-stiva-di-deposito-pressuri` «una stiva di deposito pressurizzata con » | edificio | structure · large · 16 | Scultore | 0 | 5,63 × 5,00 × 4,56 | 2 · 1,88 | 12,07 · 11,48 | 2,81 · 2,44 · 2,44 | **sotto la soglia** |  |
| `struttura-un-molo-di-pesca-sulla-vasca-g` «un molo di pesca sulla vasca grande con » | edificio | structure · large · 16 | Scultore | 0 | 6,25 × 6,25 × 5,00 | 2 · 1,88 | 13,95 · 8,91 | 4,00 · 2,13 · 2,13 | nessuna sala 3 × 3 |  |
| `struttura-un-emporio-di-bordo-con-gli-sc` «un emporio di bordo con gli scaffali di » | edificio | structure · large · 16 | Scultore | 0 | 5,06 × 4,75 × 4,75 | 2 · 1,88 | 15,76 · 9,79 | 4,38 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| `struttura-una-cappella-di-lamiera-dei-co` «una cappella di lamiera dei commiati, co» | edificio | structure · large · 16 | Scultore | 0 | 6,19 × 5,88 × 4,69 | 2 · 1,88 | 16,16 · 16,16 | 3,44 · 3,06 · 3,06 | no |  |
| `struttura-forte-di-frontiera` «Forte di frontiera (forte con le torri)» | edificio | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 4,63 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-residenza-del-borgomastro` «Residenza del borgomastro (residenza a d» | abitazione | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 5,00 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-tempio-della-luna` «Tempio della luna (tempio a gradoni)» | edificio | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 5,00 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fucina` «Fucina del fabbro, con la carbonaia sott» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-locanda` «Locanda del Cinghiale, con la cantina de» | abitazione | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-torre-di-guardia` «Torre di guardia del passo, con la segre» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `casa-comune-structure-30aa5bf7` «Le case comuni sono moduli abitativi di » | abitazione | structure · large · 16 | riuso della libreria | 0 | 5,44 × 5,69 × 4,31 | 2 · 1,88 | 19,45 · 10,66 | 4,38 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| `struttura-un-blocco-di-cabine-di-famigli` «un blocco di cabine di famiglia con i po» | abitazione | structure · large · 16 | Scultore | 0 | 5,44 × 5,69 × 4,31 | 2 · 1,88 | 19,45 · 10,66 | 4,38 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| `struttura-casa-del-borgomastro` «Casa del borgomastro, a due piani» | abitazione | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fortino` «Fortino di confine» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-santuario` «Santuario della Luna d'Argento» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-una-fattoria-idroponica-di-sta` «una fattoria idroponica di stazione con » | abitazione | structure · large · 16 | Scultore | 0 | 6,00 × 6,25 × 4,44 | 2 · 1,88 | 20,33 · 10,43 | 4,06 · 1,88 · 1,88 | nessuna sala 3 × 3 |  |
| `struttura-una-locanda-di-molo-con-il-ban` «una locanda di molo con il bancone di zi» | abitazione | structure · large · 16 | Scultore | 0 | 6,00 × 6,00 × 6,06 | 2 · 1,88 | 24,53 · 14,27 | 5,00 · 2,50 · 2,50 | nessuna sala 3 × 3 |  |

Nella libreria (sotto la soglia + senza sala 3 × 3 / voci): abitazioni 5+7/12, altri edifici che si entrano 6+10/17, paesaggio costruito 2+0/2; Medie e building 4+0/4, dalla Grande in su 9+17/27.

(14 s)
foto: 5 edifici e il confronto (-, casa-comune-building-30aa5bf7, -, -)

## thalassa

- casa comune: «Le case comuni sono basse e larghe, di pietra di corallo imbiancata a »; complessi: aurora (spenti); lotti entro 3 luoghi: 40
- lotti per lato (corto×lungo, muri compresi): 4×4 28 (building), 3×4 6 (building), 7×7 6 (structure)

| lotto | origine | voce (classe, taglia, vpt) | lotti | scatola visibile | piani · porta | pavimento dalla porta · stanza più grande (caselle²) | largo dentro · quadrato dalla porta · in piedi (caselle) | sotto la soglia | ponte gratuito (densità) |
|---|---|---|---|---|---|---|---|---|---|
| building 4×4 | Scultore | `struttura-la-vecchia-fornace-da-c-medium` «la vecchia fornace da calce sulla riva, dove» (building, medium, 20) | 1 in 1 luoghi | 2,50 × 2,45 × 2,45 | 0 · 1,10 | 1,02 · 0,00 | 0,00 · 0,75 · 0,00 | **sotto la soglia** | nessuna fino a 8: si riscolpisce |
| building 4×3, 4×4 | Scultore | `struttura-la-casa-del-capomastro--medium` «una casa di capomastro della calce con il co» (building, medium, 20) | 2 in 2 luoghi | 2,45 × 1,80 × 2,40 | 0 · 1,55 | 1,77 · 1,77 | 1,15 · 1,15 · 0,00 | **sotto la soglia** | a vpt 9: 5,44 × 4,00 (non sta nel lotto), 10,07 caselle², porta 3,44 |
| building 4×3 | Scultore | `struttura-la-casetta-del-fattore--medium` «una casetta di fattore di pietra di corallo » (building, medium, 20) | 3 in 3 luoghi | 2,40 × 1,75 × 2,45 | 0 · 1,60 | 1,87 · 1,87 | 1,25 · 1,25 · 0,00 | **sotto la soglia** | a vpt 8: 6,00 × 4,38 (non sta nel lotto), 11,39 caselle², porta 4,00 |
| building 4×4 | Scultore | `struttura-il-magazzino-della-calc-medium` «il magazzino della calce, dove si spegne la » (building, medium, 20) | 1 in 1 luoghi | 2,35 × 2,35 × 2,30 | 0 · 1,65 | 1,99 · 1,99 | 1,15 · 1,15 · 0,00 | **sotto la soglia** | a vpt 9: 5,22 × 5,22 (non sta nel lotto), 9,41 caselle², porta 3,67 |
| building 4×4 | Scultore | `struttura-la-sala-del-mercato-del-medium` «la sala del mercato della contrada, con le b» (building, medium, 20) | 1 in 1 luoghi | 2,35 × 2,30 × 2,40 | 0 · 1,55 | 2,72 · 0,00 | 0,95 · 0,95 · 0,95 | **sotto la soglia** | a vpt 11: 4,27 × 4,18, 8,48 caselle², porta 2,82 |
| building 4×4 | Scultore | `struttura-la-casetta-del-sorvegli-medium` «la casetta del sorvegliante dei filari di le» (building, medium, 20) | 1 in 1 luoghi | 2,35 × 2,10 × 2,50 | 1 · 1,55 | 2,81 · 2,81 | 1,35 · 1,35 · 0,00 | **sotto la soglia** | a vpt 9: 5,22 × 4,67 (non sta nel lotto), 13,67 caselle², porta 3,44 |
| building 4×3, 4×4 | casa comune | `casa-comune-building-46b6acf9` «Le case comuni sono basse e larghe, di pietr» (building, medium, 20) | 25 in 11 luoghi | 2,35 × 2,25 × 2,40 | 1 · 1,55 | 3,23 · 3,23 | 1,35 · 1,35 · 0,00 | **sotto la soglia** | a vpt 13: 3,62 × 3,46 (non sta nel lotto), 8,63 caselle², porta 2,38 |
| structure 7×7 | Scultore | `struttura-la-fornace-della-calce-dove-si` «la fornace della calce, dove si cuoce il cor» (structure, large, 16) | 1 in 1 luoghi | 5,63 × 4,44 × 4,94 | 2 · 1,88 | 11,19 · 6,27 | 3,44 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| structure 7×7 | Scultore | `struttura-la-sala-del-mercato-della-calc` «la sala del mercato della calce, con le arca» (structure, large, 16) | 1 in 1 luoghi | 6,25 × 6,25 × 4,69 | 2 · 1,88 | 14,38 · 5,72 | 3,63 · 1,88 · 1,88 | nessuna sala 3 × 3 |  |
| structure 7×7 | Scultore | `struttura-la-casa-del-mastro-calcinaio-c` «La casa del mastro calcinaio, con il magazzi» (structure, large, 16) | 1 in 1 luoghi | 6,25 × 6,25 × 5,00 | 2 · 1,88 | 19,55 · 10,04 | 4,38 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| structure 7×7 | Scultore | `struttura-la-casa-del-calcinaio-con-la-b` «La casa del calcinaio, con la bottega delle » (structure, large, 16) | 1 in 1 luoghi | 6,06 × 6,06 × 4,88 | 2 · 1,88 | 22,86 · 10,36 | 5,31 · 2,50 · 2,50 | nessuna sala 3 × 3 |  |
| structure 7×7 | Scultore | `struttura-il-magazzino-della-calce-dove-` «il magazzino della calce, dove si spegne la » (structure, large, 16) | 2 in 2 luoghi | 5,94 × 5,94 × 4,81 | 2 · 1,88 | 24,72-24,95 · 12,76-13,22 | 5,88-6,13 · 1,88 · 1,88 | nessuna sala 3 × 3 |  |

Lotti con un edificio che si entra: 40; sotto la soglia (9 caselle² di pavimento dalla porta, 3 di larghezza dentro i muri): 34; sopra la soglia ma senza una sala di 3 × 3: 6. Per origine (soglia + sala / lotti): Scultore 9+6/15; casa comune 25+0/25.
Per classe e taglia (soglia + sala / lotti): building su lotto, voce building medium 34+0/34; structure su lotto, voce structure large 0+6/6.

La libreria (classi structure e building, seme 1):

| voce | che cos'è | classe · taglia · vpt | da dove | lotti nel raggio | scatola visibile | piani · porta | pavimento · stanza più grande (caselle²) | largo dentro · quadrato · in piedi (caselle) | sotto la soglia | ponte gratuito (densità) |
|---|---|---|---|---|---|---|---|---|---|---|
| `building` «Casetta» | abitazione | building · medium · 20 | seme | 0 | 1,60 × 0,80 × 1,60 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | nessuna fino a 8: si riscolpisce |
| `fantasy-fontana-antica` «Fontana antica» | paesaggio costruito | building · medium · 20 | seme | 0 | 2,15 × 2,05 × 2,45 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** (non si entra) |  |
| `obj-fornace-da-calce` «Fornace da calce» | edificio | building · medium · 20 | Scultore | 0 | 2,35 × 1,95 × 1,60 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | nessuna fino a 8: si riscolpisce |
| `obj-forno-a-legna-del-cortil` «Forno a legna del cortile» | edificio | building · small · 20 | Scultore | 0 | 1,65 × 1,85 × 1,40 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | nessuna fino a 8: si riscolpisce |
| `pozzo` «Pozzo» | paesaggio costruito | building · medium · 20 | seme | 0 | 1,65 × 1,35 × 2,40 | 0 · - | 0,98 · 0,00 | 0,40 · 0,45 · 0,00 | **sotto la soglia** (non si entra) |  |
| `struttura-la-vecchia-fornace-da-c-medium` «una fornace da calce sulla riva, dove si» | edificio | building · medium · 20 | Scultore | 1 | 2,50 × 2,45 × 2,45 | 0 · 1,10 | 1,02 · 0,00 | 0,00 · 0,75 · 0,00 | **sotto la soglia** | nessuna fino a 8: si riscolpisce |
| `struttura-la-casa-del-capomastro--medium` «una casa di capomastro della calce con i» | abitazione | building · medium · 20 | Scultore | 2 | 2,45 × 1,80 × 2,40 | 0 · 1,55 | 1,77 · 1,77 | 1,15 · 1,15 · 0,00 | **sotto la soglia** | a vpt 9: 5,44 × 4,00 (non sta nel lotto), 10,07 caselle², porta 3,44 |
| `struttura-la-casetta-del-fattore--medium` «una casetta di fattore di pietra di cora» | abitazione | building · medium · 20 | Scultore | 3 | 2,40 × 1,75 × 2,45 | 0 · 1,60 | 1,87 · 1,87 | 1,25 · 1,25 · 0,00 | **sotto la soglia** | a vpt 8: 6,00 × 4,38 (non sta nel lotto), 11,39 caselle², porta 4,00 |
| `struttura-il-magazzino-della-calc-medium` «un magazzino della calce con le vasche p» | edificio | building · medium · 20 | Scultore | 1 | 2,35 × 2,35 × 2,30 | 0 · 1,65 | 1,99 · 1,99 | 1,15 · 1,15 · 0,00 | **sotto la soglia** | a vpt 9: 5,22 × 5,22 (non sta nel lotto), 9,41 caselle², porta 3,67 |
| `struttura-la-sala-del-mercato-del-medium` «una sala del mercato di quartiere con le» | edificio | building · medium · 20 | Scultore | 1 | 2,35 × 2,30 × 2,40 | 0 · 1,55 | 2,72 · 0,00 | 0,95 · 0,95 · 0,95 | **sotto la soglia** | a vpt 11: 4,27 × 4,18, 8,48 caselle², porta 2,82 |
| `struttura-la-casetta-del-sorvegli-medium` «una casetta di sorvegliante dei filari» | abitazione | building · medium · 20 | Scultore | 1 | 2,35 × 2,10 × 2,50 | 1 · 1,55 | 2,81 · 2,81 | 1,35 · 1,35 · 0,00 | **sotto la soglia** | a vpt 9: 5,22 × 4,67 (non sta nel lotto), 13,67 caselle², porta 3,44 |
| `casa-comune-building-46b6acf9` «Le case comuni sono basse e larghe, di p» | abitazione | building · medium · 20 | Scultore | 25 | 2,35 × 2,25 × 2,40 | 1 · 1,55 | 3,23 · 3,23 | 1,35 · 1,35 · 0,00 | **sotto la soglia** | a vpt 13: 3,62 × 3,46 (non sta nel lotto), 8,63 caselle², porta 2,38 |
| `structure` «Casa a graticcio» | abitazione | structure · large · 16 | seme | 0 | 3,38 × 2,06 × 3,75 | 1 · 2,06 | 3,77 · 3,77 | 1,31 · 1,31 · 1,31 | **sotto la soglia** |  |
| `fattoria` «Fattoria» | abitazione | structure · large · 16 | seme | 0 | 4,56 × 5,06 × 3,31 | 1 · 2,00 | 4,07 · 4,07 | 1,56 · 1,56 · 1,56 | **sotto la soglia** |  |
| `struttura-una-colonna-votiva-di-corallo-` «una colonna votiva di corallo sul capo, » | paesaggio costruito | structure · large · 16 | Scultore | 0 | 4,06 × 5,31 × 4,63 | 2 · 1,88 | 5,59 · 5,59 | 2,19 · 1,88 · 1,88 | **sotto la soglia** (non si entra) |  |
| `struttura-un-capanno-del-molo-per-le-bar` «un capanno del molo per le barche dei pe» | edificio | structure · large · 16 | Scultore | 0 | 6,25 × 6,25 × 4,75 | 2 · 1,88 | 7,11 · 6,53 | 2,56 · 2,19 · 2,19 | **sotto la soglia** |  |
| `struttura-una-cappella-di-marinai-in-pie` «una cappella di marinai in pietra di cor» | edificio | structure · large · 16 | Scultore | 0 | 4,75 × 4,75 × 5,00 | 2 · 1,88 | 8,14 · 7,97 | 2,81 · 2,19 · 2,19 | **sotto la soglia** |  |
| `struttura-una-voliera-di-pellicani-e-fre` «una voliera di pellicani e fregate sulla» | edificio | structure · large · 16 | Scultore | 0 | 6,25 × 6,25 × 4,44 | 2 · 1,88 | 9,43 · 8,91 | 2,81 · 2,50 · 2,50 | **sotto la soglia** |  |
| `struttura-una-cisterna-comune-coperta-co` «una cisterna comune coperta, con la vasc» | paesaggio costruito | structure · large · 16 | Scultore | 0 | 5,63 × 5,00 × 4,31 | 2 · 1,88 | 9,71 · 9,71 | 2,81 · 2,19 · 2,19 | **sotto la soglia** (non si entra) |  |
| `struttura-una-torre-di-guardia-di-pietra` «una torre di guardia di pietra di corall» | edificio | structure · large · 16 | Scultore | 0 | 5,06 × 5,69 × 4,44 | 2 · 1,88 | 9,73 · 9,73 | 2,81 · 2,19 · 2,19 | **sotto la soglia** |  |
| `struttura-locanda-del-cinghiale` «Locanda del cinghiale (locanda con la ca» | abitazione | structure · huge · 16 | seme | 0 | 6,81 × 5,25 × 5,69 | 2 · 1,88 | 9,93 · 5,79 | 1,81 · 1,81 · 1,81 | **sotto la soglia** |  |
| `struttura-torre-del-mago` «Torre del mago (torre con il sotterraneo» | edificio | structure · large · 16 | seme | 0 | 5,81 × 4,63 × 5,75 | 2 · 1,88 | 9,93 · 6,77 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fucina-nanica` «Fucina nanica (fucina con la cantina)» | edificio | structure · large · 16 | seme | 0 | 5,81 × 4,63 × 5,75 | 2 · 1,88 | 9,94 · 6,79 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-la-fornace-della-calce-dove-si` «una fornace da calce dove si cuoce il co» | edificio | structure · large · 16 | Scultore | 1 | 5,63 × 4,44 × 4,94 | 2 · 1,88 | 11,19 · 6,27 | 3,44 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| `struttura-forte-di-frontiera` «Forte di frontiera (forte con le torri)» | edificio | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 4,63 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-residenza-del-borgomastro` «Residenza del borgomastro (residenza a d» | abitazione | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 5,00 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-tempio-della-luna` «Tempio della luna (tempio a gradoni)» | edificio | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 5,00 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fucina` «Fucina del fabbro, con la carbonaia sott» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-locanda` «Locanda del Cinghiale, con la cantina de» | abitazione | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-torre-di-guardia` «Torre di guardia del passo, con la segre» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-la-sala-del-mercato-della-calc` «una sala del mercato con le arcate di co» | edificio | structure · large · 16 | Scultore | 1 | 6,25 × 5,94 × 4,69 | 2 · 1,88 | 16,70 · 6,95 | 3,94 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| `struttura-la-casa-del-mastro-calcinaio-c` «una casa di calcinaio con il magazzino d» | abitazione | structure · large · 16 | Scultore | 1 | 6,25 × 6,25 × 4,75 | 2 · 1,88 | 18,18 · 9,98 | 4,38 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| `struttura-casa-del-borgomastro` «Casa del borgomastro, a due piani» | abitazione | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fortino` «Fortino di confine» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-santuario` «Santuario della Luna d'Argento» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-la-casa-del-calcinaio-con-la-b` «una casa di calcinaio con la bottega del» | abitazione | structure · large · 16 | Scultore | 1 | 6,06 × 6,06 × 4,88 | 2 · 1,88 | 22,86 · 10,36 | 5,31 · 2,50 · 2,50 | nessuna sala 3 × 3 |  |
| `struttura-una-locanda-di-marinai-con-la-` «una locanda di marinai con la sala delle» | abitazione | structure · large · 16 | Scultore | 0 | 5,56 × 6,06 × 5,63 | 2 · 1,88 | 23,86 · 4,79 | 5,63 · 1,88 · 1,88 | nessuna sala 3 × 3 |  |
| `struttura-il-magazzino-della-calce-dove-` «un magazzino della calce dove si pesano » | edificio | structure · large · 16 | Scultore | 2 | 6,25 × 5,94 × 4,81 | 2 · 1,88 | 24,72 · 12,76 | 5,88 · 1,88 · 1,88 | nessuna sala 3 × 3 |  |

Nella libreria (sotto la soglia + senza sala 3 × 3 / voci): abitazioni 8+6/14, altri edifici che si entrano 9+11/20, paesaggio costruito 4+0/4; Medie e building 12+0/12, dalla Grande in su 9+17/26.

(25 s)
foto: 12 edifici e il confronto (struttura-la-vecchia-fornace-da-c-medium, casa-comune-building-46b6acf9, -, struttura-il-magazzino-della-calce-dove-)

## aurora

- casa comune: nessuna: i generici del seme; complessi: aurora (accesi); lotti entro 3 luoghi: 23
- lotti per lato (corto×lungo, muri compresi): 4×4 12 (building), 3×4 3 (building), 7×7 2 (structure), 7×8 1 (structure), 5×5 1 (structure), 4×5 1 (structure)

| lotto | origine | voce (classe, taglia, vpt) | lotti | scatola visibile | piani · porta | pavimento dalla porta · stanza più grande (caselle²) | largo dentro · quadrato dalla porta · in piedi (caselle) | sotto la soglia | ponte gratuito (densità) |
|---|---|---|---|---|---|---|---|---|---|
| building 4×4 | Scultore | `struttura-locanda-del-cinghiale-c-medium` «Locanda del Cinghiale, con la cantina delle » (building, medium, 20) | 2 in 2 luoghi | 2,35 × 1,95 × 2,45 | 0 · 0,65 | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | nessuna (porta 1,63 a vpt 8): si riscolpisce |
| building 4×4, 4×3 | casa comune del seme | `building` «una casetta» (building, medium, 20) | 11 in 7 luoghi | 1,60 × 0,80 × 1,60 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | nessuna fino a 8: si riscolpisce |
| building 4×4 | Scultore | `struttura-casa-del-borgomastro-a--medium` «Casa del borgomastro, a due piani» (building, medium, 20) | 2 in 2 luoghi | 2,35 × 2,05 × 2,50 | 0 · 0,65 | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | nessuna (porta 1,63 a vpt 8): si riscolpisce |
| structure 5×5, 4×5 | casa comune del seme | `structure` «una casa» (structure, large, 16) | 2 in 1 luoghi | 3,38 × 2,06 × 3,75 | 1 · 2,06 | 3,77 · 3,77 | 1,31 · 1,31 · 1,31 | **sotto la soglia** |  |
| structure 8×7 | Scultore | `struttura-un-ovile-grande-con-il-fienile` «un ovile grande con il fienile e la stalla d» (structure, large, 16) | 1 in 1 luoghi | 5,38 × 4,44 × 4,56 | 2 · 1,88 | 7,64 · 7,64 | 2,19 · 1,81 · 1,81 | **sotto la soglia** |  |
| structure 7×7 | seme | `struttura-torre-del-mago` «una torre del mago con il sotterraneo» (structure, large, 16) | 1 in 1 luoghi | 5,81 × 4,63 × 5,75 | 2 · 1,88 | 9,93 · 6,77 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| structure 7×7 | seme | `struttura-fucina` «una fucina del fabbro, con la carbonaia sott» (structure, large, 16) | 1 in 1 luoghi | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| structure blocco | complesso | `complex-aurora-block~us0m-` «un borgo di case con i giardini» (structure, gargantuan, -) | 1 in 1 luoghi | - | - | - | - | vedi i complessi |  |
| structure blocco | complesso | `complex-aurora-block.borgo-dei-cavatori~us0m-` «un borgo di case con i giardini» (structure, gargantuan, -) | 1 in 1 luoghi | - | - | - | - | vedi i complessi |  |
| structure blocco | complesso | `complex-aurora-lot~us0m-` «un gruppo di case con i giardini» (structure, huge, -) | 1 in 1 luoghi | - | - | - | - | vedi i complessi |  |

Lotti con un edificio che si entra: 20; sotto la soglia (9 caselle² di pavimento dalla porta, 3 di larghezza dentro i muri): 18; sopra la soglia ma senza una sala di 3 × 3: 2. Per origine (soglia + sala / lotti): Scultore 5+0/5; casa comune del seme 13+0/13; complesso 0+0/3; seme 0+2/2.
Per classe e taglia (soglia + sala / lotti): structure su lotto, voce structure large 3+2/5; building su lotto, voce building medium 15+0/15.

La libreria (classi structure e building, seme 1):

| voce | che cos'è | classe · taglia · vpt | da dove | lotti nel raggio | scatola visibile | piani · porta | pavimento · stanza più grande (caselle²) | largo dentro · quadrato · in piedi (caselle) | sotto la soglia | ponte gratuito (densità) |
|---|---|---|---|---|---|---|---|---|---|---|
| `building` «Casetta» | abitazione | building · medium · 20 | seme | 11 | 1,60 × 0,80 × 1,60 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | nessuna fino a 8: si riscolpisce |
| `fantasy-fontana-antica` «Fontana antica» | paesaggio costruito | building · medium · 20 | seme | 0 | 2,15 × 2,05 × 2,45 | 0 · - | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** (non si entra) |  |
| `struttura-casa-del-borgomastro-a--medium` «una casa del borgomastro, a due piani» | abitazione | building · medium · 20 | Scultore | 2 | 2,35 × 2,05 × 2,50 | 0 · 0,65 | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | a vpt 0:  (non sta nel lotto), 0,00 caselle², porta - |
| `struttura-locanda-del-cinghiale-c-medium` «una locanda con la cantina delle botti» | abitazione | building · medium · 20 | Scultore | 2 | 2,35 × 1,95 × 2,45 | 0 · 0,65 | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | a vpt 0:  (non sta nel lotto), 0,00 caselle², porta - |
| `struttura-una-locanda-con-la-cant-medium` «una locanda con la cantina delle botti» | abitazione | building · medium · 20 | riuso della libreria | 0 | 2,35 × 1,95 × 2,45 | 0 · 0,65 | 0,00 · 0,00 | 0,00 · 0,00 · 0,00 | **sotto la soglia** | nessuna (porta 1,63 a vpt 8): si riscolpisce |
| `pozzo` «Pozzo» | paesaggio costruito | building · medium · 20 | seme | 0 | 1,65 × 1,35 × 2,40 | 0 · - | 0,98 · 0,00 | 0,40 · 0,45 · 0,00 | **sotto la soglia** (non si entra) |  |
| `structure` «Casa a graticcio» | abitazione | structure · large · 16 | seme | 2 | 3,38 × 2,06 × 3,75 | 1 · 2,06 | 3,77 · 3,77 | 1,31 · 1,31 · 1,31 | **sotto la soglia** |  |
| `fattoria` «Fattoria» | abitazione | structure · large · 16 | seme | 0 | 4,56 × 5,06 × 3,31 | 1 · 2,00 | 4,07 · 4,07 | 1,56 · 1,56 · 1,56 | **sotto la soglia** |  |
| `struttura-un-ovile-grande-con-il-fienile` «un ovile grande con il fienile e la stal» | edificio | structure · large · 16 | Scultore | 1 | 5,31 × 4,75 × 4,56 | 2 · 1,88 | 7,64 · 7,64 | 2,19 · 1,81 · 1,81 | **sotto la soglia** |  |
| `struttura-un-mulino-a-vento-in-rovina-co` «un mulino a vento in rovina, con la maci» | edificio | structure · large · 16 | Scultore | 0 | 5,81 × 6,19 × 4,44 | 2 · 1,88 | 7,97 · 7,97 | 2,81 · 2,19 · 2,19 | **sotto la soglia** |  |
| `struttura-locanda-del-cinghiale` «una locanda con la cantina» | abitazione | structure · huge · 16 | seme | 0 | 6,81 × 5,25 × 5,69 | 2 · 1,88 | 9,93 · 5,79 | 1,81 · 1,81 · 1,81 | **sotto la soglia** |  |
| `struttura-torre-del-mago` «una torre del mago con il sotterraneo» | abitazione | structure · large · 16 | seme | 1 | 5,81 × 4,63 × 5,75 | 2 · 1,88 | 9,93 · 6,77 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fucina-nanica` «una fucina con la cantina» | edificio | structure · large · 16 | seme | 0 | 5,81 × 4,63 × 5,75 | 2 · 1,88 | 9,94 · 6,79 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-una-locanda-con-la-cantina` «una locanda con la cantina» | abitazione | structure · large · 16 | programma di un'altra taglia | 0 | 5,81 × 4,63 × 5,94 | 2 · 1,88 | 9,94 · 6,79 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-forte-di-frontiera` «un forte di frontiera con le torri» | edificio | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 4,63 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-residenza-del-borgomastro` «una residenza del borgomastro a due pian» | abitazione | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 5,00 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-tempio-della-luna` «un tempio della luna a gradoni» | edificio | structure · large · 16 | seme | 0 | 4,50 × 6,06 × 5,00 | 2 · 1,88 | 16,30 · 5,61 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-una-bottega-del-mercante-di-st` «una bottega del mercante di stoffe e gra» | edificio | structure · large · 16 | Scultore | 0 | 5,94 × 5,00 × 6,25 | 2 · 1,88 | 16,43 · 11,16 | 4,06 · 2,19 · 2,19 | nessuna sala 3 × 3 |  |
| `struttura-fucina` «una fucina del fabbro, con la carbonaia » | edificio | structure · large · 16 | seme | 1 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-locanda` «una locanda con la cantina delle botti» | abitazione | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-torre-di-guardia` «una torre di guardia del passo, con la s» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 6,25 | 2 · 1,88 | 16,54 · 6,29 | 3,69 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-casa-del-borgomastro` «una casa del borgomastro, a due piani» | abitazione | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-fortino` «un fortino di confine» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |
| `struttura-santuario` «Santuario della Luna d'Argento» | edificio | structure · large · 16 | seme | 0 | 5,94 × 6,06 × 5,00 | 2 · 1,88 | 19,64 · 6,48 | 5,56 · 1,81 · 1,81 | nessuna sala 3 × 3 |  |

Nella libreria (sotto la soglia + senza sala 3 × 3 / voci): abitazioni 7+5/12, altri edifici che si entrano 2+8/10, paesaggio costruito 2+0/2; Medie e building 6+0/6, dalla Grande in su 5+13/18.

I complessi (aurora), per massa, 6 semi: lot: 9 edifici, 0 senza un quadrato di 2 × 2 vani di stanze a terra, il più piccolo 4 vani; block: 38 edifici, 0 senza un quadrato di 2 × 2 vani di stanze a terra, il più piccolo 4 vani; station: 12 edifici, 6 senza un quadrato di 2 × 2 vani di stanze a terra, il più piccolo 3 vani; podere-sparso: 19 edifici, 13 senza un quadrato di 2 × 2 vani di stanze a terra, il più piccolo 1 vani

(114 s)
foto: 8 edifici e il confronto (struttura-locanda-del-cinghiale-c-medium, building, structure, struttura-un-ovile-grande-con-il-fienile)

| universo | lotti con un edificio che si entra | sotto la soglia + senza sala 3 × 3 | per origine (soglia + sala / lotti) | abitazioni della libreria | altri edifici della libreria | Medie e building della libreria | Grandi e oltre della libreria | edifici dei complessi senza 2 × 2 vani |
|---|---|---|---|---|---|---|---|---|
| neapolis | 10 | 4 + 6 | complesso 0+0/4; Scultore 4+0/4; casa comune 0+6/6 | 6+6/12 | 4+10/14 | 7+0/7 | 7+16/23 | 41/120 |
| orichalcum | 20 | 1 + 19 | Scultore 1+9/14; casa comune 0+10/10; fantasma 0+0/15; complesso 0+0/3 | 4+5/9 | 6+12/18 | 4+0/4 | 8+19/27 | 4/74 |
| sidera | 45 | 2 + 42 | Scultore 1+14/19; casa comune 0+28/28; riuso della libreria 1+0/1 | 4+5/9 | 3+17/20 | 5+0/5 | 5+23/28 | 0/0 |
| astra | 12 | 12 + 0 | casa comune 12+0/12 | 5+7/12 | 6+10/17 | 4+0/4 | 9+17/27 | 0/0 |
| thalassa | 40 | 34 + 6 | Scultore 9+6/15; casa comune 25+0/25 | 8+6/14 | 9+11/20 | 12+0/12 | 9+17/26 | 0/0 |
| aurora | 20 | 18 + 2 | Scultore 5+0/5; casa comune del seme 13+0/13; complesso 0+0/3; seme 0+2/2 | 7+5/12 | 2+8/10 | 6+0/6 | 5+13/18 | 19/78 |

Soglia: al piano terra, raggiunte a piedi dalla porta, almeno 9 caselle² di pavimento coperto dove un corpo cammina, larghe almeno 3 caselle (il lato corto del riquadro di quel pavimento: tramezzi, una scala o un camino in mezzo non lo stringono, la via della porta non lo allarga); «sala»: senza un quadrato di 3 × 3 nelle stanze come sono divise. Un voxel di tolleranza.
