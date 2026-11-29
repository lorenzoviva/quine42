# Il censimento dei sinonimi

Generato da `node tools/glossario/glossario.mjs` da [`glossario.md`](glossario.md): non si scrive a mano. Per ogni sinonimo
da non usare, le occorrenze e tra parentesi i file. Conta le **parole**: `playerFiles` conta come `player`, il plurale inglese è compreso.
Non distingue i significati: `player` è sinonimo di «Viandante» solo quando indica il personaggio, e il conto comprende il giocatore;
gli ADR restano come sono (sono storia). Per ciò che una rinomina tocca davvero vale la tabella «Le rinomine» del glossario.

| Voce | Sinonimo | codice | prompt | documenti | sito |
|---|---|---|---|---|---|
| Universo | `reame` | 0 (0) | 0 (0) | 23 (11) | 1 (1) |
| Universo | `realm` | 18 (6) | 0 (0) | 2 (2) | 0 (0) |
| Base di una scrittura | `radice` | 19 (11) | 0 (0) | 143 (37) | 0 (0) |
| Partita | `Partita` | 89 (23) | 0 (0) | 209 (69) | 8 (3) |
| Luogo | `place` | 2209 (163) | 36 (8) | 138 (47) | 55 (10) |
| Luogo | `chunk` | 1340 (80) | 0 (0) | 310 (60) | 5 (1) |
| Luogo | `Place` | 2209 (163) | 36 (8) | 138 (47) | 55 (10) |
| Piano del luogo | `mappa` | 3 (3) | 0 (0) | 38 (19) | 1 (1) |
| Piano del luogo | `piano` | 40 (16) | 0 (0) | 636 (122) | 4 (4) |
| Casella | `cell` | 2172 (95) | 60 (11) | 74 (21) | 98 (9) |
| Casella | `cella` | 20 (6) | 0 (0) | 158 (35) | 0 (0) |
| Terreno | `tile` | 2787 (124) | 58 (11) | 180 (50) | 34 (4) |
| Grana del suolo | `texture` | 57 (14) | 3 (2) | 26 (12) | 9 (5) |
| Grana del suolo | `copertura` | 26 (11) | 0 (0) | 123 (17) | 0 (0) |
| Grana del suolo | `rumore` | 4 (1) | 0 (0) | 27 (17) | 0 (0) |
| Copertura del terreno | `sottobosco` | 3 (2) | 0 (0) | 8 (2) | 0 (0) |
| Copertura del terreno | `vegetazione` | 0 (0) | 0 (0) | 22 (14) | 0 (0) |
| Copertura del terreno | `decorazione` | 0 (0) | 0 (0) | 7 (5) | 1 (1) |
| Copertura del terreno | `grana` | 0 (0) | 0 (0) | 36 (11) | 0 (0) |
| Copertura dal nome | `migrazione` | 9 (5) | 0 (0) | 144 (41) | 0 (0) |
| Riparazione dei terreni | `migrazione` | 9 (5) | 0 (0) | 144 (41) | 0 (0) |
| Istanza promossa | `raccolta` | 1 (1) | 0 (0) | 10 (6) | 0 (0) |
| Istanza promossa | `spawn` | 118 (22) | 3 (1) | 33 (14) | 0 (0) |
| Rientro | `scavo` | 0 (0) | 0 (0) | 46 (8) | 0 (0) |
| Rientro | `offset` | 144 (31) | 0 (0) | 13 (5) | 15 (5) |
| Rientro | `dislivello` | 0 (0) | 0 (0) | 24 (12) | 0 (0) |
| Strada larga | `sentiero` | 9 (6) | 0 (0) | 43 (21) | 5 (5) |
| Strada larga | `viale` | 7 (2) | 0 (0) | 17 (11) | 0 (0) |
| Modello allineato | `muro` | 19 (9) | 0 (0) | 115 (35) | 0 (0) |
| Braccio | `segmento` | 0 (0) | 0 (0) | 3 (2) | 0 (0) |
| Braccio | `tassello` | 7 (2) | 0 (0) | 11 (3) | 0 (0) |
| Modo di attraversare | `passabile` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Modo di attraversare | `invalicabile` | 2 (2) | 0 (0) | 14 (11) | 0 (0) |
| Modo di attraversare | `walkable` | 48 (14) | 1 (1) | 3 (2) | 0 (0) |
| Fisica del terreno | `velocità` | 5 (4) | 0 (0) | 11 (9) | 0 (0) |
| Fisica del terreno | `pescaggio` | 0 (0) | 0 (0) | 6 (5) | 0 (0) |
| Fisica del terreno | `stamina` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Nuotare | `guadare` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Nuotare | `galleggiare` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Scavo del layout | `scavo` | 0 (0) | 0 (0) | 46 (8) | 0 (0) |
| Scavo del layout | `rientro` | 2 (2) | 0 (0) | 38 (12) | 0 (0) |
| Scavo del layout | `fosso` | 0 (0) | 0 (0) | 17 (5) | 0 (0) |
| Scavo del layout | `trincea` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Deriva | `vel` | 18 (7) | 0 (0) | 3 (2) | 0 (0) |
| Annegare | `affogare` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Annegare | `affondare` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Segno del nuoto | `nuoto` | 3 (2) | 0 (0) | 60 (13) | 0 (0) |
| Segno del nuoto | `water` | 682 (54) | 13 (8) | 65 (15) | 0 (0) |
| Arcipelago | `reame` | 0 (0) | 0 (0) | 23 (11) | 1 (1) |
| Arcipelago | `oceano` | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| Isola | `continente` | 0 (0) | 0 (0) | 19 (7) | 0 (0) |
| Isola | `regione` | 46 (11) | 0 (0) | 120 (26) | 6 (1) |
| Vuoto | `spazio` | 25 (18) | 0 (0) | 125 (50) | 1 (1) |
| Vuoto | `abisso` | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| Vuoto | `baratro` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Stazione | `base` | 904 (83) | 5 (3) | 188 (52) | 18 (5) |
| Stazione | `astronave` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Asteroide | `pianeta` | 1 (1) | 0 (0) | 53 (9) | 0 (0) |
| Asteroide | `meteora` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Aria | `atmosfera` | 0 (0) | 0 (0) | 5 (4) | 0 (0) |
| Aria | `gas` | 1 (1) | 0 (0) | 3 (2) | 0 (0) |
| Aria | `pressione` | 1 (1) | 0 (0) | 1 (1) | 0 (0) |
| Ossigeno | `respiro` | 1 (1) | 0 (0) | 29 (11) | 0 (0) |
| Ossigeno | `aria` | 32 (14) | 1 (1) | 122 (25) | 110 (22) |
| Ossigeno | `fiato` | 3 (3) | 0 (0) | 5 (3) | 0 (0) |
| Asfissia | `soffocare` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Asfissia | `annegare` | 0 (0) | 0 (0) | 9 (7) | 0 (0) |
| Cielo di stelle | `spazio` | 25 (18) | 0 (0) | 125 (50) | 1 (1) |
| Cielo di stelle | `notte` | 8 (3) | 0 (0) | 27 (12) | 9 (7) |
| Isolotto | `scoglio` | 3 (2) | 0 (0) | 0 (0) | 0 (0) |
| Isolotto | `secca` | 8 (5) | 0 (0) | 32 (7) | 0 (0) |
| Stretto | `canale` | 0 (0) | 0 (0) | 43 (19) | 0 (0) |
| Stretto | `distanza` | 4 (3) | 0 (0) | 40 (24) | 0 (0) |
| Mare aperto | `oceano` | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| Porto | `darsena` | 2 (2) | 0 (0) | 3 (1) | 0 (0) |
| Porto | `approdo` | 2 (2) | 0 (0) | 48 (11) | 0 (0) |
| Porto | `scalo` | 1 (1) | 0 (0) | 1 (1) | 0 (0) |
| Molo | `pontile` | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| Molo | `banchina` | 0 (0) | 0 (0) | 2 (1) | 0 (0) |
| Molo | `ponte` | 16 (10) | 0 (0) | 195 (24) | 0 (0) |
| Secca | `scoglio` | 3 (2) | 0 (0) | 0 (0) | 0 (0) |
| Secca | `bassofondo` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Secca | `scogliera` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Chiglia | `pescaggio` | 0 (0) | 0 (0) | 6 (5) | 0 (0) |
| Veicolo | `mezzo` | 17 (9) | 0 (0) | 167 (50) | 0 (0) |
| Veicolo | `nave` | 16 (6) | 0 (0) | 26 (8) | 0 (0) |
| Veicolo | `barca` | 7 (4) | 0 (0) | 46 (12) | 0 (0) |
| Veicolo | `cavalcatura` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Ormeggio | `attracco` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Ormeggio | `banchina` | 0 (0) | 0 (0) | 2 (1) | 0 (0) |
| Capsula | `astronave` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Capsula | `navetta` | 1 (1) | 0 (0) | 2 (2) | 0 (0) |
| Capsula | `shuttle` | 4 (2) | 0 (0) | 0 (0) | 0 (0) |
| Capsula | `modulo` | 30 (15) | 0 (0) | 211 (64) | 0 (0) |
| Pianeta | `piano` | 40 (16) | 0 (0) | 636 (122) | 4 (4) |
| Pianeta | `livello` | 5 (4) | 0 (0) | 165 (45) | 1 (1) |
| Pianeta | `mondo` | 276 (63) | 0 (0) | 1639 (222) | 103 (17) |
| Pianeta | `dimensione` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Nome coniato | `censura` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Fascia | `zona` | 3 (1) | 0 (0) | 86 (20) | 0 (0) |
| Fascia | `regione` | 46 (11) | 0 (0) | 120 (26) | 6 (1) |
| Fascia | `piano` | 40 (16) | 0 (0) | 636 (122) | 4 (4) |
| Viaggio | `salto` | 9 (3) | 0 (0) | 140 (32) | 0 (0) |
| Viaggio | `teletrasporto` | 5 (3) | 0 (0) | 5 (3) | 0 (0) |
| Viaggio | `warp` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Viaggio | `iperspazio` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Spazioporto | `hangar` | 1 (1) | 0 (0) | 2 (1) | 0 (0) |
| Spazioporto | `aeroporto` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Spazioporto | `pista` | 1 (1) | 0 (0) | 3 (3) | 0 (0) |
| Livelli di dettaglio | `LOD` | 82 (3) | 0 (0) | 17 (5) | 0 (0) |
| Livelli di dettaglio | `mipmap` | 2 (1) | 0 (0) | 0 (0) | 0 (0) |
| Livelli di dettaglio | `risoluzione` | 0 (0) | 0 (0) | 14 (10) | 0 (0) |
| Approdo | `hangar` | 1 (1) | 0 (0) | 2 (1) | 0 (0) |
| Approdo | `molo` | 7 (5) | 0 (0) | 49 (8) | 0 (0) |
| Approdo | `porto` | 5 (2) | 0 (0) | 30 (9) | 0 (0) |
| Approdo | `attracco` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Nave | `ship` | 50 (11) | 1 (1) | 1 (1) | 0 (0) |
| Nave | `imbarcazione` | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| Nave | `natante` | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| A bordo | `sedile` | 0 (0) | 0 (0) | 3 (2) | 0 (0) |
| A bordo | `seduto` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| A bordo | `imbarcato` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Timone | `pilota` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Timone | `guidatore` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Timone | `volante` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Andare avanti nello specchio | `predire` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Andare avanti nello specchio | `interpolare` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Tuffarsi | `sbarcare` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Spinta dello scafo | `urto` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Spinta dello scafo | `speronare` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Ancora | `ormeggio` | 0 (0) | 0 (0) | 8 (4) | 0 (0) |
| Ancora | `parcheggio` | 0 (0) | 0 (0) | 4 (2) | 0 (0) |
| Portato da | `trasportato` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Portato da | `rimorchio` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Portato da | `traino` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Onda lunga | `marea` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Schiuma | `spuma` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Schiuma | `risacca` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Scia | `traccia` | 7 (2) | 0 (0) | 41 (17) | 0 (0) |
| Scia | `solco` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Rollio | `beccheggio` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Rollio | `oscillazione` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Linea di galleggiamento | `pescaggio` | 0 (0) | 0 (0) | 6 (5) | 0 (0) |
| Linea di galleggiamento | `chiglia` | 0 (0) | 0 (0) | 2 (1) | 0 (0) |
| Ambiente | `layout` | 458 (48) | 0 (0) | 165 (40) | 7 (3) |
| Ambiente | `bioma` | 0 (0) | 0 (0) | 8 (3) | 0 (0) |
| Lotto | `building` | 918 (65) | 33 (8) | 61 (22) | 0 (0) |
| Lotto | `Building` | 918 (65) | 33 (8) | 61 (22) | 0 (0) |
| Lotto | `buildings` | 154 (32) | 9 (5) | 3 (3) | 0 (0) |
| Blocco | `megachunk` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Blocco | `quadrante` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Corona | `crown` | 14 (9) | 7 (3) | 0 (0) | 0 (0) |
| Corona | `anello` | 4 (2) | 0 (0) | 102 (30) | 4 (1) |
| Edificio | `edificio` | 13 (8) | 0 (0) | 245 (51) | 0 (0) |
| Piano | `Floor` | 1493 (128) | 25 (6) | 63 (19) | 29 (17) |
| Piano | `floors` | 79 (22) | 4 (1) | 11 (5) | 0 (0) |
| Cantina della radice | `sotto` | 38 (19) | 0 (0) | 690 (148) | 21 (14) |
| Cantina della radice | `profondità` | 6 (5) | 0 (0) | 93 (29) | 0 (0) |
| Tassello | `modulo` | 30 (15) | 0 (0) | 211 (64) | 0 (0) |
| Tassello | `blocco` | 2 (2) | 0 (0) | 199 (51) | 1 (1) |
| Tassello | `pezzo` | 6 (4) | 0 (0) | 132 (31) | 3 (2) |
| Tassello | `parte` | 64 (19) | 0 (0) | 422 (140) | 9 (5) |
| Tassello | `tessera` | 14 (3) | 0 (0) | 5 (3) | 0 (0) |
| Sotto (dove di una cosa) | `sotto` | 38 (19) | 0 (0) | 690 (148) | 21 (14) |
| Strato | `sottosuolo` | 1 (1) | 0 (0) | 9 (5) | 0 (0) |
| Strato | `layer` | 629 (75) | 21 (6) | 19 (10) | 0 (0) |
| Programma degli strati | `sottosuolo` | 1 (1) | 0 (0) | 9 (5) | 0 (0) |
| Entità | `thing` | 1157 (101) | 62 (13) | 51 (14) | 0 (0) |
| Entità | `Things` | 349 (70) | 27 (12) | 11 (5) | 0 (0) |
| Entità | `cosa` | 61 (22) | 0 (0) | 500 (144) | 13 (4) |
| Modulo | `mod` | 111 (9) | 0 (0) | 0 (0) | 0 (0) |
| Magazzino | `store` | 395 (62) | 5 (1) | 98 (25) | 22 (9) |
| Magazzino | `deposito` | 12 (3) | 0 (0) | 39 (9) | 0 (0) |
| Struttura | `edificio` | 13 (8) | 0 (0) | 245 (51) | 0 (0) |
| Struttura | `building` | 918 (65) | 33 (8) | 61 (22) | 0 (0) |
| Modello | `modello` | 126 (43) | 0 (0) | 720 (145) | 20 (8) |
| Stella | `pozione` | 2 (1) | 0 (0) | 3 (3) | 0 (0) |
| Stella | `sacco` | 5 (3) | 0 (0) | 9 (6) | 0 (0) |
| Programma | `codice` | 54 (21) | 0 (0) | 269 (105) | 10 (3) |
| Programma | `xml` | 957 (60) | 23 (6) | 182 (53) | 6 (2) |
| Simbolo | `lettera` | 28 (15) | 0 (0) | 131 (52) | 0 (0) |
| Simbolo | `#12` | 296 (97) | 8 (4) | 240 (82) | 34 (14) |
| Simbolo | `codice` | 54 (21) | 0 (0) | 269 (105) | 10 (3) |
| Simbolo | `colore` | 23 (10) | 0 (0) | 99 (38) | 6 (3) |
| Programma incluso | `include` | 553 (121) | 2 (1) | 86 (16) | 11 (7) |
| Programma incluso | `sottoprogramma` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Programma incluso | `percorso` | 11 (4) | 0 (0) | 43 (27) | 0 (0) |
| Parte abitabile | `componente` | 10 (4) | 0 (0) | 101 (40) | 0 (0) |
| Parte abitabile | `blocco` | 2 (2) | 0 (0) | 199 (51) | 1 (1) |
| Parte abitabile | `modulo` | 30 (15) | 0 (0) | 211 (64) | 0 (0) |
| Area di un modello | `zona` | 3 (1) | 0 (0) | 86 (20) | 0 (0) |
| Area di un modello | `regione` | 46 (11) | 0 (0) | 120 (26) | 6 (1) |
| Semantica dell'originale | `modalità` | 6 (5) | 0 (0) | 36 (20) | 1 (1) |
| Semantica dell'originale | `flusso` | 3 (2) | 0 (0) | 24 (14) | 0 (0) |
| Lista dell'originale | `coda` | 49 (8) | 0 (0) | 241 (52) | 0 (0) |
| Registro compattato | `registro` | 12 (10) | 0 (0) | 313 (99) | 1 (1) |
| Porto dei programmi | `conversione` | 0 (0) | 0 (0) | 3 (3) | 0 (0) |
| Porto dei programmi | `traduzione` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Guardia della corsa che non finisce | `diagnosi` | 0 (0) | 0 (0) | 4 (4) | 0 (0) |
| Guardia della corsa che non finisce | `stallo` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Avviso dei cicli | `lint` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Varianza fra i semi | `varietà` | 2 (2) | 0 (0) | 13 (11) | 0 (0) |
| Pesi come copie | `duplicati` | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| Pesi come copie | `pesi` | 2 (2) | 0 (0) | 20 (10) | 0 (0) |
| Esportazione verso l'originale | `traduzione` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Esportazione verso l'originale | `conversione` | 0 (0) | 0 (0) | 3 (3) | 0 (0) |
| Campo di potenziale | `potenziale` | 4 (2) | 0 (0) | 7 (3) | 0 (0) |
| Osservazione | `vincolo` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Osservazione | `obiettivo` | 17 (6) | 0 (0) | 7 (4) | 0 (0) |
| Onda | `collasso` | 0 (0) | 0 (0) | 2 (1) | 0 (0) |
| Tileset | `tilemap` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Campione | `esempio` | 8 (4) | 0 (0) | 49 (29) | 1 (1) |
| Campione | `immagine` | 3 (3) | 0 (0) | 62 (19) | 2 (2) |
| Ciclo | `iterazione` | 2 (1) | 0 (0) | 2 (2) | 0 (0) |
| Griglia a pezzi | `chunk` | 1340 (80) | 0 (0) | 310 (60) | 5 (1) |
| Griglia a pezzi | `blocchi` | 0 (0) | 0 (0) | 122 (30) | 0 (0) |
| Griglia a pezzi | `tessere` | 11 (6) | 0 (0) | 35 (7) | 0 (0) |
| Griglia a pezzi | `finestre` | 3 (3) | 0 (0) | 69 (24) | 1 (1) |
| Programma sonoro | `preset` | 36 (7) | 0 (0) | 21 (9) | 2 (1) |
| Partitura | `spartito` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Direttore del suono | `jukebox` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Direttore del suono | `mixer` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Ritocco | `patch` | 26 (4) | 0 (0) | 4 (3) | 0 (0) |
| Ritocco | `correzione` | 1 (1) | 0 (0) | 33 (17) | 0 (0) |
| Inchiostro | `outline` | 30 (9) | 6 (3) | 0 (0) | 21 (4) |
| Inchiostro | `bordo` | 19 (9) | 0 (0) | 235 (51) | 2 (2) |
| Fondo di una mesh | `base` | 904 (83) | 5 (3) | 188 (52) | 18 (5) |
| Fondo di una mesh | `bottom` | 176 (38) | 16 (7) | 8 (6) | 91 (12) |
| Fondo di una mesh | `sotto` | 38 (19) | 0 (0) | 690 (148) | 21 (14) |
| Taglia | `size` | 1997 (156) | 32 (9) | 126 (36) | 177 (21) |
| Taglia | `Taglia` | 242 (19) | 0 (0) | 246 (55) | 0 (0) |
| Taglia | `TAGLIE` | 16 (7) | 0 (0) | 160 (38) | 0 (0) |
| Viandante | `player` | 556 (93) | 8 (5) | 75 (32) | 8 (5) |
| Viandante | `giocatore` | 12 (9) | 0 (0) | 204 (73) | 3 (2) |
| Viandante | `hero` | 0 (0) | 0 (0) | 40 (5) | 126 (12) |
| Giocatore | `player` | 556 (93) | 8 (5) | 75 (32) | 8 (5) |
| Giocatore | `utente` | 0 (0) | 0 (0) | 9 (7) | 0 (0) |
| Master | `dio` | 0 (0) | 0 (0) | 3 (2) | 0 (0) |
| Master | `admin` | 11 (5) | 0 (0) | 9 (5) | 0 (0) |
| Master | `DM` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| God mode | `dio` | 0 (0) | 0 (0) | 3 (2) | 0 (0) |
| Individuo | `npc` | 371 (46) | 0 (0) | 251 (44) | 0 (0) |
| Individuo | `persona` | 148 (23) | 0 (0) | 92 (42) | 6 (2) |
| Individuo | `person` | 122 (30) | 11 (6) | 11 (8) | 0 (0) |
| Individuo | `Person` | 122 (30) | 11 (6) | 11 (8) | 0 (0) |
| Programma di mestiere | `routine` | 83 (14) | 0 (0) | 30 (15) | 1 (1) |
| Programma di mestiere | `script` | 42 (19) | 0 (0) | 290 (97) | 85 (12) |
| Programma di mestiere | `job` | 323 (29) | 2 (2) | 44 (10) | 7 (2) |
| Comportamento | `azione` | 49 (16) | 0 (0) | 124 (46) | 1 (1) |
| Comportamento | `task` | 547 (45) | 0 (0) | 551 (233) | 0 (0) |
| Deposito del luogo | `magazzino` | 6 (3) | 0 (0) | 43 (13) | 0 (0) |
| Deposito del luogo | `granaio` | 0 (0) | 0 (0) | 3 (1) | 0 (0) |
| Deposito del luogo | `scorta` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Impresa | `progetto` | 0 (0) | 0 (0) | 51 (24) | 1 (1) |
| Impresa | `cantiere` | 13 (5) | 0 (0) | 57 (18) | 0 (0) |
| Impresa | `quest` | 162 (19) | 0 (0) | 11 (8) | 0 (0) |
| Impresa | `obiettivo` | 17 (6) | 0 (0) | 7 (4) | 0 (0) |
| Impresa | `job` | 323 (29) | 2 (2) | 44 (10) | 7 (2) |
| Squadra di un'impresa | `squadra` | 13 (5) | 0 (0) | 41 (13) | 1 (1) |
| Squadra di un'impresa | `team` | 113 (15) | 2 (1) | 9 (4) | 0 (0) |
| Squadra di un'impresa | `gruppo` | 0 (0) | 0 (0) | 29 (11) | 0 (0) |
| Squadra di un'impresa | `ciurma` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Stadio di un edificio | `fase` | 39 (10) | 0 (0) | 90 (49) | 0 (0) |
| Stadio di un edificio | `livello` | 5 (4) | 0 (0) | 165 (45) | 1 (1) |
| Stadio di un edificio | `step` | 1801 (126) | 125 (12) | 324 (109) | 84 (14) |
| Stadio di un edificio | `stage` | 227 (22) | 1 (1) | 22 (6) | 54 (11) |
| Impalcatura | `ponteggio` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Impalcatura | `scaffold` | 3 (1) | 0 (0) | 1 (1) | 0 (0) |
| Contabilità fuori vista | `simulazione` | 6 (5) | 0 (0) | 61 (26) | 1 (1) |
| Contabilità fuori vista | `offline` | 138 (30) | 0 (0) | 203 (73) | 1 (1) |
| Contabilità fuori vista | `background` | 183 (21) | 0 (0) | 4 (4) | 148 (10) |
| Ritorno | `reload` | 24 (15) | 0 (0) | 6 (5) | 2 (2) |
| Ritorno | `ricarica` | 25 (8) | 0 (0) | 62 (24) | 20 (6) |
| Cantiere | `impresa` | 27 (4) | 0 (0) | 56 (12) | 0 (0) |
| Cantiere | `sito` | 6 (5) | 0 (0) | 174 (46) | 23 (16) |
| Cantiere | `site` | 117 (44) | 0 (0) | 129 (20) | 92 (35) |
| Maturazione | `crescita` | 8 (5) | 0 (0) | 19 (10) | 0 (0) |
| Maturazione | `ripen` | 17 (9) | 0 (0) | 3 (2) | 0 (0) |
| Scheda | `Scheda` | 20 (11) | 0 (0) | 139 (39) | 7 (6) |
| Legame | `tipo` | 176 (27) | 0 (0) | 203 (76) | 9 (3) |
| Posto di una cosa | `posizione` | 3 (1) | 0 (0) | 53 (29) | 0 (0) |
| Posto di una cosa | `zona` | 3 (1) | 0 (0) | 86 (20) | 0 (0) |
| Trama | `storia` | 24 (14) | 0 (0) | 58 (33) | 8 (4) |
| Missione | `quest` | 162 (19) | 0 (0) | 11 (8) | 0 (0) |
| Oggetto | `cosa` | 61 (22) | 0 (0) | 500 (144) | 13 (4) |
| Tasca | `pocket` | 13 (6) | 1 (1) | 0 (0) | 0 (0) |
| Mobile | `arredo` | 2 (1) | 0 (0) | 16 (7) | 0 (0) |
| Mobile | `furniture` | 240 (36) | 9 (3) | 30 (12) | 0 (0) |
| Ripiano | `piano` | 40 (16) | 0 (0) | 636 (122) | 4 (4) |
| Ripiano | `superficie` | 2 (1) | 0 (0) | 129 (86) | 0 (0) |
| Impronta di un oggetto | `footprint` | 29 (9) | 1 (1) | 0 (0) | 0 (0) |
| Oggetto posato | `appoggiato` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Cosa che si prende | `raccoglibile` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Cosa che si prende | `prendibile` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Cosa spostata | `trasferita` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Oggetto impugnato | `equipaggiato` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Presa | `impugnatura` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Punto di aggancio | `attacco` | 1 (1) | 0 (0) | 3 (3) | 0 (0) |
| Capo indossato | `equipaggiato` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Capo indossato | `abito` | 1 (1) | 0 (0) | 2 (1) | 0 (0) |
| Capo indossato | `vestito` | 0 (0) | 0 (0) | 16 (6) | 0 (0) |
| Zona del corpo | `slot` | 783 (45) | 10 (1) | 117 (25) | 5 (2) |
| Zona del corpo | `parte` | 64 (19) | 0 (0) | 422 (140) | 9 (5) |
| Corpo vestito | `skin` | 86 (4) | 4 (3) | 63 (6) | 892 (34) |
| Ricetta | `crafting` | 5 (4) | 0 (0) | 3 (2) | 0 (0) |
| Uso di un oggetto | `funzione` | 2 (2) | 0 (0) | 74 (36) | 0 (0) |
| Uso di un oggetto | `utilità` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Da tenere | `soprammobile` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Da tenere | `inutile` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Stato | `status` | 508 (44) | 0 (0) | 17 (9) | 78 (12) |
| Stato | `buff` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Runa | `simbolo` | 19 (3) | 0 (0) | 43 (11) | 0 (0) |
| Runa | `glifo` | 1 (1) | 0 (0) | 18 (12) | 0 (0) |
| Frase | `hand` | 396 (66) | 8 (5) | 16 (8) | 3 (3) |
| Frase | `sentence` | 25 (10) | 3 (3) | 0 (0) | 1 (1) |
| Frase | `mano` | 34 (14) | 0 (0) | 352 (106) | 12 (8) |
| Incidere | `engrave` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Incidere | `scrivere` | 12 (6) | 0 (0) | 77 (52) | 1 (1) |
| Pronunciare | `lanciare` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Incantesimo | `magia` | 19 (7) | 0 (0) | 40 (16) | 6 (1) |
| Lessico | `glossario` | 1 (1) | 0 (0) | 48 (17) | 0 (0) |
| Esempio dello Scultore | `campione` | 18 (6) | 0 (0) | 48 (17) | 0 (0) |
| Esempi di mxgmn | `campione` | 18 (6) | 0 (0) | 48 (17) | 0 (0) |
| Specialità dello Scultore | `role` | 243 (34) | 4 (3) | 11 (5) | 23 (10) |
| Specialità dello Scultore | `classe` | 282 (40) | 10 (6) | 380 (76) | 8 (4) |
| Parte del mondo | `pezzo` | 6 (4) | 0 (0) | 132 (31) | 3 (2) |
| Parte del mondo | `modulo` | 30 (15) | 0 (0) | 211 (64) | 0 (0) |
| Parte del mondo | `sottoprogramma` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Musicista | `Compositore` | 0 (0) | 0 (0) | 2 (1) | 0 (0) |
| Mobile dell'interno | `furnishing` | 20 (8) | 0 (0) | 10 (5) | 0 (0) |
| Registro del Concilio | `registro` | 12 (10) | 0 (0) | 313 (99) | 1 (1) |
| Registro del Concilio | `log` | 383 (63) | 1 (1) | 50 (28) | 6 (5) |
| Sessione del Concilio | `sessione` | 45 (18) | 0 (0) | 170 (63) | 12 (1) |
| Generazione differita | `pregenerazione` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Rigenerazione dei modelli | `riscolpitura` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Natura del mondo | `reame` | 0 (0) | 0 (0) | 23 (11) | 1 (1) |
| Natura del mondo | `bioma` | 0 (0) | 0 (0) | 8 (3) | 0 (0) |
| Natura del mondo | `clima` | 0 (0) | 0 (0) | 7 (2) | 0 (0) |
| Clima della bozza | `bioma` | 0 (0) | 0 (0) | 8 (3) | 0 (0) |
| Clima della bozza | `stagione` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Gravità | `peso` | 22 (9) | 0 (0) | 42 (26) | 0 (0) |
| Modello di IA | `modello` | 126 (43) | 0 (0) | 720 (145) | 20 (8) |
| Modello di IA | `Models` | 1071 (132) | 11 (6) | 376 (95) | 6 (4) |
| Vite degli individui | `realismo` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Gioco al tocco | `joystick` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Gioco al tocco | `mobile` | 9 (5) | 0 (0) | 107 (24) | 2 (2) |
| Croce di una finestra | `X` | 6726 (180) | 76 (7) | 285 (81) | 212 (16) |
| Eredità | `Eredita` | 6 (2) | 0 (0) | 12 (7) | 5 (1) |
| Eredità | `EREDITA` | 6 (2) | 0 (0) | 12 (7) | 5 (1) |
| Eredità | `Origine` | 11 (4) | 0 (0) | 139 (46) | 2 (1) |
| Carta | `Carta` | 72 (17) | 0 (0) | 271 (43) | 17 (8) |
| Titolare | `owner` | 66 (13) | 0 (0) | 7 (3) | 2 (2) |
| Regione del master | `mare` | 14 (8) | 0 (0) | 139 (32) | 0 (0) |
| Commissione | `fee` | 97 (17) | 0 (0) | 23 (4) | 10 (2) |
| Tetto | `cap` | 445 (66) | 1 (1) | 29 (18) | 15 (3) |
| Riserva del file di spesa | `backup` | 2 (1) | 0 (0) | 15 (5) | 0 (0) |
| Riserva del file di spesa | `copia` | 5 (3) | 0 (0) | 136 (59) | 3 (3) |
| Guasto | `fault` | 272 (28) | 1 (1) | 25 (12) | 1 (1) |
| Guasto | `errore` | 96 (35) | 0 (0) | 77 (43) | 3 (1) |
| Versione del kernel | `release` | 64 (20) | 1 (1) | 21 (6) | 7 (2) |
| Versione del kernel | `edizione` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Intervallo dei kernel | `compatibilità` | 0 (0) | 0 (0) | 3 (3) | 0 (0) |
| Intervallo dei kernel | `range` | 164 (38) | 0 (0) | 12 (5) | 16 (5) |
| Migrazione | `conversione` | 0 (0) | 0 (0) | 3 (3) | 0 (0) |
| Migrazione | `upgrade` | 12 (6) | 0 (0) | 24 (18) | 0 (0) |
| Riparazione dei valori italiani | `traduzione` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Lingua del mondo | `locale` | 30 (17) | 0 (0) | 65 (30) | 12 (8) |
| Blocco «Lingua» | `traduzione` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Lingua interna | `i18n` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Fase | `milestone` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Step | `tappa` | 20 (6) | 0 (0) | 5 (4) | 0 (0) |
| Panoramica | `sommario` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Panoramica | `riassunto` | 0 (0) | 0 (0) | 12 (10) | 4 (3) |
| Scritta | `wordmark` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Veste | `tema` | 4 (1) | 0 (0) | 52 (20) | 0 (0) |
| Launcher | `pitch` | 66 (10) | 1 (1) | 14 (5) | 2 (2) |
| Launcher | `homepage` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
