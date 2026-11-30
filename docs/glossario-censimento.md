# Il censimento dei sinonimi

Generato da `node tools/glossario/glossario.mjs` da [`glossario.md`](glossario.md): non si scrive a mano. Per ogni sinonimo
da non usare, le occorrenze e tra parentesi i file. Conta le **parole**: `playerFiles` conta come `player`, il plurale inglese è compreso.
Non distingue i significati: `player` è sinonimo di «Viandante» solo quando indica il personaggio, e il conto comprende il giocatore;
gli ADR restano come sono (sono storia). Per ciò che una rinomina tocca davvero vale la tabella «Le rinomine» del glossario.

| Voce | Sinonimo | codice | prompt | documenti | sito |
|---|---|---|---|---|---|
| Universo | `reame` | 0 (0) | 0 (0) | 21 (12) | 1 (1) |
| Universo | `realm` | 18 (6) | 0 (0) | 2 (2) | 0 (0) |
| Base di una scrittura | `radice` | 19 (11) | 0 (0) | 139 (53) | 0 (0) |
| Partita | `Partita` | 90 (23) | 0 (0) | 198 (78) | 8 (3) |
| Luogo | `place` | 2370 (173) | 40 (10) | 131 (64) | 55 (10) |
| Luogo | `chunk` | 1349 (80) | 0 (0) | 287 (79) | 5 (1) |
| Luogo | `Place` | 2370 (173) | 40 (10) | 131 (64) | 55 (10) |
| Piano del luogo | `mappa` | 3 (3) | 0 (0) | 43 (27) | 1 (1) |
| Piano del luogo | `piano` | 44 (17) | 0 (0) | 643 (161) | 4 (4) |
| Casella | `cell` | 2300 (100) | 60 (11) | 73 (29) | 98 (9) |
| Casella | `cella` | 20 (6) | 0 (0) | 155 (49) | 0 (0) |
| Terreno | `tile` | 2839 (127) | 58 (11) | 170 (67) | 34 (4) |
| Grana del suolo | `texture` | 62 (15) | 3 (2) | 25 (14) | 9 (5) |
| Grana del suolo | `copertura` | 26 (11) | 0 (0) | 124 (24) | 0 (0) |
| Grana del suolo | `rumore` | 4 (1) | 0 (0) | 28 (19) | 0 (0) |
| Copertura del terreno | `sottobosco` | 3 (2) | 0 (0) | 8 (4) | 0 (0) |
| Copertura del terreno | `vegetazione` | 0 (0) | 0 (0) | 23 (17) | 0 (0) |
| Copertura del terreno | `decorazione` | 0 (0) | 0 (0) | 7 (5) | 1 (1) |
| Copertura del terreno | `grana` | 0 (0) | 0 (0) | 35 (12) | 0 (0) |
| Copertura dal nome | `migrazione` | 10 (5) | 0 (0) | 135 (49) | 0 (0) |
| Riparazione dei terreni | `migrazione` | 10 (5) | 0 (0) | 135 (49) | 0 (0) |
| Istanza promossa | `raccolta` | 1 (1) | 0 (0) | 10 (6) | 0 (0) |
| Istanza promossa | `spawn` | 119 (22) | 3 (1) | 38 (23) | 0 (0) |
| Rientro | `scavo` | 0 (0) | 0 (0) | 45 (11) | 0 (0) |
| Rientro | `offset` | 148 (33) | 0 (0) | 13 (8) | 15 (5) |
| Rientro | `dislivello` | 0 (0) | 0 (0) | 26 (15) | 0 (0) |
| Strada larga | `sentiero` | 9 (6) | 0 (0) | 43 (24) | 5 (5) |
| Strada larga | `viale` | 7 (2) | 0 (0) | 15 (12) | 0 (0) |
| Modello allineato | `muro` | 22 (11) | 0 (0) | 129 (51) | 0 (0) |
| Braccio | `segmento` | 0 (0) | 0 (0) | 16 (7) | 0 (0) |
| Braccio | `tassello` | 16 (5) | 0 (0) | 41 (12) | 0 (0) |
| Modo di attraversare | `passabile` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Modo di attraversare | `invalicabile` | 2 (2) | 0 (0) | 15 (12) | 0 (0) |
| Modo di attraversare | `walkable` | 52 (15) | 1 (1) | 3 (2) | 0 (0) |
| Fisica del terreno | `velocità` | 5 (4) | 0 (0) | 15 (11) | 0 (0) |
| Fisica del terreno | `pescaggio` | 0 (0) | 0 (0) | 6 (5) | 0 (0) |
| Fisica del terreno | `stamina` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Nuotare | `guadare` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Nuotare | `galleggiare` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Scala a pioli | `stair` | 250 (29) | 42 (7) | 20 (14) | 0 (0) |
| Scavo del layout | `scavo` | 0 (0) | 0 (0) | 45 (11) | 0 (0) |
| Scavo del layout | `rientro` | 2 (2) | 0 (0) | 37 (15) | 0 (0) |
| Scavo del layout | `fosso` | 0 (0) | 0 (0) | 15 (5) | 0 (0) |
| Scavo del layout | `trincea` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Deriva | `vel` | 18 (7) | 0 (0) | 3 (3) | 0 (0) |
| Annegare | `affogare` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Annegare | `affondare` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Segno del nuoto | `nuoto` | 3 (2) | 0 (0) | 60 (16) | 0 (0) |
| Segno del nuoto | `water` | 685 (57) | 13 (8) | 59 (21) | 0 (0) |
| Arcipelago | `reame` | 0 (0) | 0 (0) | 21 (12) | 1 (1) |
| Arcipelago | `oceano` | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| Isola | `continente` | 0 (0) | 0 (0) | 17 (7) | 0 (0) |
| Isola | `regione` | 51 (12) | 0 (0) | 148 (39) | 6 (1) |
| Vuoto | `spazio` | 25 (18) | 0 (0) | 125 (66) | 1 (1) |
| Vuoto | `abisso` | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| Vuoto | `baratro` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Stazione | `base` | 1034 (90) | 5 (3) | 195 (73) | 18 (5) |
| Stazione | `astronave` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Asteroide | `pianeta` | 3 (3) | 0 (0) | 82 (15) | 0 (0) |
| Asteroide | `meteora` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Aria | `atmosfera` | 0 (0) | 0 (0) | 5 (4) | 0 (0) |
| Aria | `gas` | 1 (1) | 0 (0) | 4 (3) | 0 (0) |
| Aria | `pressione` | 1 (1) | 0 (0) | 1 (1) | 0 (0) |
| Ossigeno | `respiro` | 1 (1) | 0 (0) | 28 (12) | 0 (0) |
| Ossigeno | `aria` | 33 (15) | 1 (1) | 121 (36) | 110 (22) |
| Ossigeno | `fiato` | 3 (3) | 0 (0) | 5 (3) | 0 (0) |
| Asfissia | `soffocare` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Asfissia | `annegare` | 0 (0) | 0 (0) | 8 (7) | 0 (0) |
| Cielo di stelle | `spazio` | 25 (18) | 0 (0) | 125 (66) | 1 (1) |
| Cielo di stelle | `notte` | 8 (3) | 0 (0) | 25 (14) | 9 (7) |
| Isolotto | `scoglio` | 3 (2) | 0 (0) | 0 (0) | 0 (0) |
| Isolotto | `secca` | 8 (5) | 0 (0) | 29 (8) | 0 (0) |
| Stretto | `canale` | 0 (0) | 0 (0) | 43 (23) | 0 (0) |
| Stretto | `distanza` | 5 (4) | 0 (0) | 44 (33) | 0 (0) |
| Mare aperto | `oceano` | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| Porto | `darsena` | 2 (2) | 0 (0) | 3 (1) | 0 (0) |
| Porto | `approdo` | 2 (2) | 0 (0) | 47 (15) | 0 (0) |
| Porto | `scalo` | 1 (1) | 0 (0) | 1 (1) | 0 (0) |
| Molo | `pontile` | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| Molo | `banchina` | 1 (1) | 0 (0) | 14 (5) | 0 (0) |
| Molo | `ponte` | 16 (10) | 0 (0) | 196 (39) | 0 (0) |
| Secca | `scoglio` | 3 (2) | 0 (0) | 0 (0) | 0 (0) |
| Secca | `bassofondo` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Secca | `scogliera` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Chiglia | `pescaggio` | 0 (0) | 0 (0) | 6 (5) | 0 (0) |
| Veicolo | `mezzo` | 18 (10) | 0 (0) | 194 (78) | 0 (0) |
| Veicolo | `nave` | 16 (6) | 0 (0) | 23 (10) | 0 (0) |
| Veicolo | `barca` | 7 (4) | 0 (0) | 45 (16) | 0 (0) |
| Veicolo | `cavalcatura` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Ormeggio | `attracco` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Ormeggio | `banchina` | 1 (1) | 0 (0) | 14 (5) | 0 (0) |
| Capsula | `astronave` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Capsula | `navetta` | 1 (1) | 0 (0) | 2 (2) | 0 (0) |
| Capsula | `shuttle` | 4 (2) | 0 (0) | 0 (0) | 0 (0) |
| Capsula | `modulo` | 40 (16) | 0 (0) | 282 (93) | 0 (0) |
| Pianeta | `piano` | 44 (17) | 0 (0) | 643 (161) | 4 (4) |
| Pianeta | `livello` | 6 (5) | 0 (0) | 219 (92) | 1 (1) |
| Pianeta | `mondo` | 286 (64) | 0 (0) | 1665 (269) | 103 (17) |
| Pianeta | `dimensione` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Nome coniato | `censura` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Fascia | `zona` | 3 (1) | 0 (0) | 80 (28) | 0 (0) |
| Fascia | `regione` | 51 (12) | 0 (0) | 148 (39) | 6 (1) |
| Fascia | `piano` | 44 (17) | 0 (0) | 643 (161) | 4 (4) |
| Viaggio | `salto` | 9 (3) | 0 (0) | 132 (44) | 0 (0) |
| Viaggio | `teletrasporto` | 5 (3) | 0 (0) | 5 (3) | 0 (0) |
| Viaggio | `warp` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Viaggio | `iperspazio` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Spazioporto | `hangar` | 1 (1) | 0 (0) | 2 (1) | 0 (0) |
| Spazioporto | `aeroporto` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Spazioporto | `pista` | 1 (1) | 0 (0) | 3 (3) | 0 (0) |
| Livelli di dettaglio | `LOD` | 82 (3) | 0 (0) | 17 (6) | 0 (0) |
| Livelli di dettaglio | `mipmap` | 2 (1) | 0 (0) | 0 (0) | 0 (0) |
| Livelli di dettaglio | `risoluzione` | 0 (0) | 0 (0) | 15 (11) | 0 (0) |
| Approdo | `hangar` | 1 (1) | 0 (0) | 2 (1) | 0 (0) |
| Approdo | `molo` | 7 (5) | 0 (0) | 45 (10) | 0 (0) |
| Approdo | `porto` | 5 (2) | 0 (0) | 27 (13) | 0 (0) |
| Approdo | `attracco` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Nave | `ship` | 50 (11) | 1 (1) | 1 (1) | 0 (0) |
| Nave | `imbarcazione` | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| Nave | `natante` | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| A bordo | `sedile` | 0 (0) | 0 (0) | 3 (2) | 0 (0) |
| A bordo | `seduto` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| A bordo | `imbarcato` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Sella | `groppa` | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| Sella | `sellino` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Timone | `pilota` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Timone | `guidatore` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Timone | `volante` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Andare avanti nello specchio | `predire` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Andare avanti nello specchio | `interpolare` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Tuffarsi | `sbarcare` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Spinta dello scafo | `urto` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Spinta dello scafo | `speronare` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Ancora | `ormeggio` | 0 (0) | 0 (0) | 7 (4) | 0 (0) |
| Ancora | `parcheggio` | 0 (0) | 0 (0) | 4 (2) | 0 (0) |
| Portato da | `trasportato` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Portato da | `rimorchio` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Portato da | `traino` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Onda lunga | `marea` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Schiuma | `spuma` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Schiuma | `risacca` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Scia | `traccia` | 7 (2) | 0 (0) | 43 (22) | 0 (0) |
| Scia | `solco` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Rollio | `beccheggio` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Rollio | `oscillazione` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Linea di galleggiamento | `pescaggio` | 0 (0) | 0 (0) | 6 (5) | 0 (0) |
| Linea di galleggiamento | `chiglia` | 0 (0) | 0 (0) | 2 (1) | 0 (0) |
| Ambiente | `layout` | 464 (49) | 0 (0) | 159 (54) | 7 (3) |
| Ambiente | `bioma` | 0 (0) | 0 (0) | 8 (4) | 0 (0) |
| Lotto | `building` | 1197 (73) | 50 (10) | 66 (33) | 0 (0) |
| Lotto | `Building` | 1197 (73) | 50 (10) | 66 (33) | 0 (0) |
| Lotto | `buildings` | 266 (38) | 18 (7) | 9 (5) | 0 (0) |
| Blocco | `megachunk` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Blocco | `quadrante` | 2 (1) | 0 (0) | 3 (2) | 0 (0) |
| Corona | `crown` | 31 (11) | 7 (3) | 2 (2) | 0 (0) |
| Corona | `anello` | 4 (2) | 0 (0) | 106 (44) | 4 (1) |
| Edificio | `edificio` | 21 (11) | 0 (0) | 278 (72) | 0 (0) |
| Piano | `Floor` | 1643 (135) | 26 (7) | 73 (30) | 29 (17) |
| Piano | `floors` | 112 (25) | 4 (1) | 15 (9) | 0 (0) |
| Cantina della radice | `sotto` | 48 (23) | 0 (0) | 726 (184) | 21 (14) |
| Cantina della radice | `profondità` | 6 (5) | 0 (0) | 86 (38) | 0 (0) |
| Tassello | `modulo` | 40 (16) | 0 (0) | 282 (93) | 0 (0) |
| Tassello | `blocco` | 4 (2) | 0 (0) | 247 (72) | 1 (1) |
| Tassello | `pezzo` | 7 (5) | 0 (0) | 154 (42) | 3 (2) |
| Tassello | `parte` | 64 (19) | 0 (0) | 425 (172) | 9 (5) |
| Tassello | `tessera` | 14 (3) | 0 (0) | 5 (3) | 0 (0) |
| Sotto (dove di una cosa) | `sotto` | 48 (23) | 0 (0) | 726 (184) | 21 (14) |
| Strato | `sottosuolo` | 38 (10) | 0 (0) | 121 (15) | 0 (0) |
| Strato | `layer` | 788 (84) | 24 (8) | 27 (15) | 0 (0) |
| Programma degli strati | `sottosuolo` | 38 (10) | 0 (0) | 121 (15) | 0 (0) |
| Entità | `thing` | 1165 (104) | 63 (14) | 49 (24) | 0 (0) |
| Entità | `Things` | 351 (72) | 27 (12) | 10 (9) | 0 (0) |
| Entità | `cosa` | 61 (22) | 0 (0) | 498 (174) | 13 (4) |
| Modulo | `mod` | 312 (13) | 0 (0) | 0 (0) | 0 (0) |
| Magazzino | `store` | 395 (62) | 5 (1) | 91 (31) | 22 (9) |
| Magazzino | `deposito` | 12 (3) | 0 (0) | 38 (10) | 0 (0) |
| Struttura | `edificio` | 21 (11) | 0 (0) | 278 (72) | 0 (0) |
| Struttura | `building` | 1197 (73) | 50 (10) | 66 (33) | 0 (0) |
| Modello | `modello` | 127 (44) | 0 (0) | 718 (177) | 20 (8) |
| Stella | `pozione` | 2 (1) | 0 (0) | 2 (2) | 0 (0) |
| Stella | `sacco` | 5 (3) | 0 (0) | 8 (5) | 0 (0) |
| Programma | `codice` | 54 (21) | 0 (0) | 270 (128) | 10 (3) |
| Programma | `xml` | 1078 (66) | 23 (6) | 197 (79) | 6 (2) |
| Simbolo | `lettera` | 28 (15) | 0 (0) | 134 (65) | 0 (0) |
| Simbolo | `#12` | 307 (96) | 8 (4) | 257 (117) | 34 (14) |
| Simbolo | `codice` | 54 (21) | 0 (0) | 270 (128) | 10 (3) |
| Simbolo | `colore` | 24 (11) | 0 (0) | 106 (50) | 6 (3) |
| Programma incluso | `include` | 614 (129) | 2 (1) | 82 (18) | 11 (7) |
| Programma incluso | `sottoprogramma` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Programma incluso | `percorso` | 11 (4) | 0 (0) | 44 (35) | 0 (0) |
| Parte abitabile | `componente` | 10 (4) | 0 (0) | 97 (55) | 0 (0) |
| Parte abitabile | `blocco` | 4 (2) | 0 (0) | 247 (72) | 1 (1) |
| Parte abitabile | `modulo` | 40 (16) | 0 (0) | 282 (93) | 0 (0) |
| Area di un modello | `zona` | 3 (1) | 0 (0) | 80 (28) | 0 (0) |
| Area di un modello | `regione` | 51 (12) | 0 (0) | 148 (39) | 6 (1) |
| Semantica dell'originale | `modalità` | 6 (5) | 0 (0) | 33 (22) | 1 (1) |
| Semantica dell'originale | `flusso` | 3 (2) | 0 (0) | 22 (16) | 0 (0) |
| Lista dell'originale | `coda` | 49 (8) | 0 (0) | 222 (68) | 0 (0) |
| Registro compattato | `registro` | 12 (10) | 0 (0) | 293 (116) | 1 (1) |
| Porto dei programmi | `conversione` | 0 (0) | 0 (0) | 3 (3) | 0 (0) |
| Porto dei programmi | `traduzione` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Guardia della corsa che non finisce | `diagnosi` | 0 (0) | 0 (0) | 3 (3) | 0 (0) |
| Guardia della corsa che non finisce | `stallo` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Avviso dei cicli | `lint` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Varianza fra i semi | `varietà` | 2 (2) | 0 (0) | 12 (11) | 0 (0) |
| Pesi come copie | `duplicati` | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| Pesi come copie | `pesi` | 3 (3) | 0 (0) | 40 (18) | 0 (0) |
| Esportazione verso l'originale | `traduzione` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Esportazione verso l'originale | `conversione` | 0 (0) | 0 (0) | 3 (3) | 0 (0) |
| Debugger dell'editor | `traccia` | 7 (2) | 0 (0) | 43 (22) | 0 (0) |
| Debugger dell'editor | `profiler` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Cursore della corsa | `stepper` | 20 (3) | 0 (0) | 36 (15) | 7 (3) |
| Campo di potenziale | `potenziale` | 4 (2) | 0 (0) | 7 (3) | 0 (0) |
| Osservazione | `vincolo` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Osservazione | `obiettivo` | 17 (6) | 0 (0) | 7 (4) | 0 (0) |
| Onda | `collasso` | 0 (0) | 0 (0) | 2 (1) | 0 (0) |
| Tileset | `tilemap` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Campione | `esempio` | 8 (4) | 0 (0) | 54 (38) | 1 (1) |
| Campione | `immagine` | 3 (3) | 0 (0) | 63 (22) | 2 (2) |
| Ciclo | `iterazione` | 2 (1) | 0 (0) | 2 (2) | 0 (0) |
| Griglia a pezzi | `chunk` | 1349 (80) | 0 (0) | 287 (79) | 5 (1) |
| Griglia a pezzi | `blocchi` | 7 (6) | 0 (0) | 145 (41) | 0 (0) |
| Griglia a pezzi | `tessere` | 11 (6) | 0 (0) | 34 (9) | 0 (0) |
| Griglia a pezzi | `finestre` | 10 (4) | 0 (0) | 77 (33) | 1 (1) |
| Programma sonoro | `preset` | 36 (7) | 0 (0) | 20 (12) | 2 (1) |
| Partitura | `spartito` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Direttore del suono | `jukebox` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Direttore del suono | `mixer` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Ritocco | `patch` | 26 (4) | 0 (0) | 4 (4) | 0 (0) |
| Ritocco | `correzione` | 1 (1) | 0 (0) | 29 (18) | 0 (0) |
| Inchiostro | `outline` | 33 (10) | 6 (3) | 0 (0) | 21 (4) |
| Inchiostro | `bordo` | 19 (9) | 0 (0) | 235 (75) | 2 (2) |
| Fondo di una mesh | `base` | 1034 (90) | 5 (3) | 195 (73) | 18 (5) |
| Fondo di una mesh | `bottom` | 196 (43) | 16 (7) | 8 (7) | 91 (12) |
| Fondo di una mesh | `sotto` | 48 (23) | 0 (0) | 726 (184) | 21 (14) |
| Taglia | `size` | 2050 (162) | 32 (9) | 121 (47) | 177 (21) |
| Taglia | `Taglia` | 242 (19) | 0 (0) | 240 (72) | 0 (0) |
| Taglia | `TAGLIE` | 16 (7) | 0 (0) | 157 (48) | 0 (0) |
| Viandante | `player` | 557 (93) | 8 (5) | 70 (40) | 8 (5) |
| Viandante | `giocatore` | 12 (9) | 0 (0) | 201 (84) | 3 (2) |
| Viandante | `hero` | 0 (0) | 0 (0) | 39 (6) | 126 (12) |
| Giocatore | `player` | 557 (93) | 8 (5) | 70 (40) | 8 (5) |
| Giocatore | `utente` | 0 (0) | 0 (0) | 9 (7) | 0 (0) |
| Master | `dio` | 0 (0) | 0 (0) | 3 (2) | 0 (0) |
| Master | `admin` | 11 (5) | 0 (0) | 8 (5) | 0 (0) |
| Master | `DM` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| God mode | `dio` | 0 (0) | 0 (0) | 3 (2) | 0 (0) |
| Individuo | `npc` | 371 (46) | 0 (0) | 240 (55) | 0 (0) |
| Individuo | `persona` | 150 (23) | 0 (0) | 92 (51) | 6 (2) |
| Individuo | `person` | 122 (30) | 11 (6) | 11 (10) | 0 (0) |
| Individuo | `Person` | 122 (30) | 11 (6) | 11 (10) | 0 (0) |
| Programma di mestiere | `routine` | 83 (14) | 0 (0) | 28 (18) | 1 (1) |
| Programma di mestiere | `script` | 42 (19) | 0 (0) | 293 (126) | 85 (12) |
| Programma di mestiere | `job` | 323 (29) | 2 (2) | 42 (11) | 7 (2) |
| Comportamento | `azione` | 49 (16) | 0 (0) | 123 (59) | 1 (1) |
| Comportamento | `task` | 621 (49) | 0 (0) | 575 (262) | 0 (0) |
| Deposito del luogo | `magazzino` | 6 (3) | 0 (0) | 41 (16) | 0 (0) |
| Deposito del luogo | `granaio` | 0 (0) | 0 (0) | 3 (1) | 0 (0) |
| Deposito del luogo | `scorta` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Impresa | `progetto` | 0 (0) | 0 (0) | 52 (32) | 1 (1) |
| Impresa | `cantiere` | 13 (5) | 0 (0) | 55 (22) | 0 (0) |
| Impresa | `quest` | 162 (19) | 0 (0) | 11 (10) | 0 (0) |
| Impresa | `obiettivo` | 17 (6) | 0 (0) | 7 (4) | 0 (0) |
| Impresa | `job` | 323 (29) | 2 (2) | 42 (11) | 7 (2) |
| Squadra di un'impresa | `squadra` | 13 (5) | 0 (0) | 40 (17) | 1 (1) |
| Squadra di un'impresa | `team` | 113 (15) | 2 (1) | 9 (7) | 0 (0) |
| Squadra di un'impresa | `gruppo` | 0 (0) | 0 (0) | 27 (16) | 0 (0) |
| Squadra di un'impresa | `ciurma` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Stadio di un edificio | `fase` | 39 (10) | 0 (0) | 90 (52) | 0 (0) |
| Stadio di un edificio | `livello` | 6 (5) | 0 (0) | 219 (92) | 1 (1) |
| Stadio di un edificio | `step` | 1942 (134) | 128 (14) | 293 (131) | 84 (14) |
| Stadio di un edificio | `stage` | 227 (22) | 1 (1) | 19 (10) | 54 (11) |
| Impalcatura | `ponteggio` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Impalcatura | `scaffold` | 3 (1) | 0 (0) | 1 (1) | 0 (0) |
| Contabilità fuori vista | `simulazione` | 6 (5) | 0 (0) | 59 (34) | 1 (1) |
| Contabilità fuori vista | `offline` | 144 (30) | 0 (0) | 199 (90) | 1 (1) |
| Contabilità fuori vista | `background` | 189 (22) | 0 (0) | 4 (4) | 148 (10) |
| Ritorno | `reload` | 24 (15) | 0 (0) | 6 (5) | 2 (2) |
| Ritorno | `ricarica` | 25 (8) | 0 (0) | 59 (27) | 20 (6) |
| Cantiere | `impresa` | 27 (4) | 0 (0) | 54 (12) | 0 (0) |
| Cantiere | `sito` | 6 (5) | 0 (0) | 173 (62) | 23 (16) |
| Cantiere | `site` | 117 (44) | 0 (0) | 123 (26) | 92 (35) |
| Maturazione | `crescita` | 8 (5) | 0 (0) | 20 (12) | 0 (0) |
| Maturazione | `ripen` | 17 (9) | 0 (0) | 3 (3) | 0 (0) |
| Scheda | `Scheda` | 20 (11) | 0 (0) | 132 (51) | 7 (6) |
| Legame | `tipo` | 176 (27) | 0 (0) | 207 (97) | 9 (3) |
| Posto di una cosa | `posizione` | 3 (1) | 0 (0) | 52 (35) | 0 (0) |
| Posto di una cosa | `zona` | 3 (1) | 0 (0) | 80 (28) | 0 (0) |
| Trama | `storia` | 24 (14) | 0 (0) | 58 (41) | 8 (4) |
| Missione | `quest` | 162 (19) | 0 (0) | 11 (10) | 0 (0) |
| Oggetto | `cosa` | 61 (22) | 0 (0) | 498 (174) | 13 (4) |
| Tasca | `pocket` | 13 (6) | 1 (1) | 0 (0) | 0 (0) |
| Mobile | `arredo` | 2 (1) | 0 (0) | 17 (9) | 0 (0) |
| Mobile | `furniture` | 258 (37) | 9 (3) | 28 (15) | 0 (0) |
| Ripiano | `piano` | 44 (17) | 0 (0) | 643 (161) | 4 (4) |
| Ripiano | `superficie` | 5 (2) | 0 (0) | 143 (100) | 0 (0) |
| Impronta di un oggetto | `footprint` | 49 (13) | 3 (2) | 2 (2) | 0 (0) |
| Oggetto posato | `appoggiato` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Cosa che si prende | `raccoglibile` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Cosa che si prende | `prendibile` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Cosa spostata | `trasferita` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Oggetto impugnato | `equipaggiato` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Presa | `impugnatura` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Punto di aggancio | `attacco` | 1 (1) | 0 (0) | 3 (3) | 0 (0) |
| Capo indossato | `equipaggiato` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Capo indossato | `abito` | 1 (1) | 0 (0) | 2 (1) | 0 (0) |
| Capo indossato | `vestito` | 0 (0) | 0 (0) | 15 (6) | 0 (0) |
| Zona del corpo | `slot` | 784 (45) | 10 (1) | 110 (33) | 5 (2) |
| Zona del corpo | `parte` | 64 (19) | 0 (0) | 425 (172) | 9 (5) |
| Corpo vestito | `skin` | 86 (4) | 4 (3) | 60 (7) | 892 (34) |
| Ricetta | `crafting` | 5 (4) | 0 (0) | 3 (2) | 0 (0) |
| Uso di un oggetto | `funzione` | 2 (2) | 0 (0) | 72 (45) | 0 (0) |
| Uso di un oggetto | `utilità` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Da tenere | `soprammobile` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Da tenere | `inutile` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Stato | `status` | 509 (45) | 0 (0) | 15 (8) | 78 (12) |
| Stato | `buff` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Runa | `simbolo` | 19 (3) | 0 (0) | 40 (11) | 0 (0) |
| Runa | `glifo` | 1 (1) | 0 (0) | 17 (12) | 0 (0) |
| Frase | `hand` | 410 (71) | 8 (5) | 15 (11) | 3 (3) |
| Frase | `sentence` | 25 (10) | 3 (3) | 0 (0) | 1 (1) |
| Frase | `mano` | 34 (14) | 0 (0) | 346 (131) | 12 (8) |
| Incidere | `engrave` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Incidere | `scrivere` | 12 (6) | 0 (0) | 75 (61) | 1 (1) |
| Pronunciare | `lanciare` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Incantesimo | `magia` | 19 (7) | 0 (0) | 38 (21) | 6 (1) |
| Lessico | `glossario` | 1 (1) | 0 (0) | 50 (19) | 0 (0) |
| Esempio dello Scultore | `campione` | 18 (6) | 0 (0) | 50 (23) | 0 (0) |
| Esempi di mxgmn | `campione` | 18 (6) | 0 (0) | 50 (23) | 0 (0) |
| Specialità dello Scultore | `role` | 306 (42) | 4 (3) | 17 (12) | 23 (10) |
| Specialità dello Scultore | `classe` | 304 (42) | 10 (6) | 367 (101) | 8 (4) |
| Parte del mondo | `pezzo` | 7 (5) | 0 (0) | 154 (42) | 3 (2) |
| Parte del mondo | `modulo` | 40 (16) | 0 (0) | 282 (93) | 0 (0) |
| Parte del mondo | `sottoprogramma` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Musicista | `Compositore` | 0 (0) | 0 (0) | 2 (1) | 0 (0) |
| Mobile dell'interno | `furnishing` | 20 (8) | 0 (0) | 9 (7) | 0 (0) |
| Registro del Concilio | `registro` | 12 (10) | 0 (0) | 293 (116) | 1 (1) |
| Registro del Concilio | `log` | 387 (65) | 1 (1) | 49 (32) | 6 (5) |
| Sessione del Concilio | `sessione` | 45 (18) | 0 (0) | 162 (77) | 12 (1) |
| Generazione differita | `pregenerazione` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Rigenerazione dei modelli | `riscolpitura` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Natura del mondo | `reame` | 0 (0) | 0 (0) | 21 (12) | 1 (1) |
| Natura del mondo | `bioma` | 0 (0) | 0 (0) | 8 (4) | 0 (0) |
| Natura del mondo | `clima` | 0 (0) | 0 (0) | 7 (2) | 0 (0) |
| Clima della bozza | `bioma` | 0 (0) | 0 (0) | 8 (4) | 0 (0) |
| Clima della bozza | `stagione` | 0 (0) | 0 (0) | 1 (1) | 0 (0) |
| Gravità | `peso` | 26 (11) | 0 (0) | 50 (38) | 0 (0) |
| Modello di IA | `modello` | 127 (44) | 0 (0) | 718 (177) | 20 (8) |
| Modello di IA | `Models` | 1095 (136) | 11 (6) | 367 (117) | 6 (4) |
| Vite degli individui | `realismo` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Gioco al tocco | `joystick` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Gioco al tocco | `mobile` | 9 (5) | 0 (0) | 106 (34) | 2 (2) |
| Croce di una finestra | `X` | 7532 (191) | 76 (7) | 287 (109) | 212 (16) |
| Eredità | `Eredita` | 6 (2) | 0 (0) | 11 (8) | 5 (1) |
| Eredità | `EREDITA` | 6 (2) | 0 (0) | 11 (8) | 5 (1) |
| Eredità | `Origine` | 11 (4) | 0 (0) | 136 (60) | 2 (1) |
| Carta | `Carta` | 72 (17) | 0 (0) | 262 (57) | 17 (8) |
| Titolare | `owner` | 74 (15) | 0 (0) | 7 (6) | 2 (2) |
| Regione del master | `mare` | 14 (8) | 0 (0) | 133 (43) | 0 (0) |
| Commissione | `fee` | 97 (17) | 0 (0) | 23 (6) | 10 (2) |
| Tetto | `cap` | 453 (67) | 1 (1) | 28 (24) | 15 (3) |
| Riserva del file di spesa | `backup` | 2 (1) | 0 (0) | 11 (5) | 0 (0) |
| Riserva del file di spesa | `copia` | 5 (3) | 0 (0) | 135 (76) | 3 (3) |
| Guasto | `fault` | 276 (29) | 1 (1) | 25 (18) | 1 (1) |
| Guasto | `errore` | 100 (36) | 0 (0) | 78 (47) | 3 (1) |
| Versione del kernel | `release` | 66 (20) | 1 (1) | 19 (9) | 7 (2) |
| Versione del kernel | `edizione` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Intervallo dei kernel | `compatibilità` | 0 (0) | 0 (0) | 3 (3) | 0 (0) |
| Intervallo dei kernel | `range` | 171 (40) | 0 (0) | 12 (7) | 16 (5) |
| Migrazione | `conversione` | 0 (0) | 0 (0) | 3 (3) | 0 (0) |
| Migrazione | `upgrade` | 12 (6) | 0 (0) | 24 (20) | 0 (0) |
| Riparazione dei valori italiani | `traduzione` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Lingua del mondo | `locale` | 33 (19) | 0 (0) | 62 (40) | 12 (8) |
| Blocco «Lingua» | `traduzione` | 0 (0) | 0 (0) | 2 (2) | 0 (0) |
| Lingua interna | `i18n` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Fase | `milestone` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Step | `tappa` | 20 (6) | 0 (0) | 5 (4) | 0 (0) |
| Panoramica | `sommario` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Panoramica | `riassunto` | 0 (0) | 0 (0) | 10 (10) | 4 (3) |
| Scritta | `wordmark` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Veste | `tema` | 11 (4) | 0 (0) | 63 (27) | 0 (0) |
| Launcher | `pitch` | 79 (11) | 1 (1) | 14 (10) | 2 (2) |
| Launcher | `homepage` | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
