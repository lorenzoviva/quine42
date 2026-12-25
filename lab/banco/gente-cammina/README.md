# Il banco di T807: la gente che cammina

Che cosa se ne è visto è in [`docs/catture/T807/README.md`](../../../docs/catture/T807/README.md). Niente chiamate ai modelli. Le copie si clonano nel proprio `universes/`, mai si apre l'originale:

```bash
git clone H:/projects/rune/.claude/worktrees/beta-run-4/universes/aurora universes/aurora      # lo stesso per le altre cinque
npx vite-node lab/banco/gente-cammina/gente.ts -- universes/aurora --a 0,0 --minuti 10          # dieci minuti di mondo in Node: chi arriva, chi resta fermo, chi è in un muro, il costo di un tick
npx vite-node lab/banco/gente-cammina/case.ts -- universes/aurora --r 0.22                      # le case attorno: in quante la gente entra, camminando
npx vite-node lab/banco/gente-cammina/filo.ts -- universes/neapolis --minuti 10                 # in molti: i byte al secondo e il tick del server
npx vite-node lab/banco/gente-cammina/via.ts -- <copia> --da x,y --verso x,y --r 0.22           # una via, passo per passo, e il terreno attorno alla meta
npx vite-node lab/banco/gente-cammina/casa.ts -- <copia> --casa "0,0#s2"                        # una casa a un ottavo di casella, come la trova un corpo
npx vite-node lab/banco/gente-cammina/entra.ts -- <copia>                                       # da quali porte un corpo passa, dritto nel mezzo
```

- `gente.ts` ha `--chi "nome"` (la camminata di uno, secondo per secondo) e `--uscita file.json`. Le copie si leggono soltanto: `mondo.ts` legge i luoghi da `maps/` e non scrive niente. Le forme si tengono
  accanto a quelle dei test; la prima volta un complesso è un minuto.
- **Il confronto con prima**: `git archive 5441652a src universe server site tools lab/scripts package.json vite.config.ts tsconfig.json | tar -x -C lab/out/prima`, questa cartella copiata lì dentro, i comandi lanciati da
  quella cartella con `node ../../../node_modules/vite-node/dist/cli.mjs --root . …`. Alternati e a macchina libera, stesso punto e stessi luoghi (la prima riga li dice). Poi si cancella: entra nel typecheck.
- `../verifica-t803/passo.ts` e `addosso.ts` dicono di ogni mestiere delle sei copie se fa un passo e di ogni individuo se porta i capi scelti.

**Nel browser** (il server di sviluppo nel turno `browser`: `vite --port <n> --strictPort`), dalla console della pagina `http://localhost:<n>/?skip&offline&universo=aurora`:

```js
const load = (src) => new Promise((r) => { const s = document.createElement('script'); s.src = src; s.onload = r; document.head.append(s); });
await load('/lab/banco/verifica-t803/browser.js'); await load('/lab/banco/gente-cammina/browser.js');
T803.keep(); T803.go(6, 18); await T807.meet();       // le persone attorno hanno un nome, come se si fossero incontrate
T807.phase('night'); await T807.catchAt('Agnese', 20); // si ferma il mondo quando è sulla porta; T807.freeze(false) riparte
T807.record(20); T807.judge();                         // quanto ha camminato ognuno, il passo più lungo, gli scatti
```

**In due pagine** (due Chrome headless: le schede in secondo piano si fermano), con le schede normali chiuse:

```bash
node lab/banco/gente-cammina/prepara.mjs universes/<copia> 9,10 night                            # una copia col suo nome: i due viandanti, l'ora un minuto prima della fase
node lab/banco/gente-cammina/molti.mjs http://localhost:<n> <copia> lab/out/<cartella>           # distanze, scatti, errori, foto; `--corsa` per i cavalli dell'ippodromo
```

I luoghi già visti si cercano col nome dell'universo: `prepara.mjs` rinomina i file di `maps/`. Per la corsa serve una copia in cui l'ippodromo è già legato (`world/precincts.json`): si apre una volta da soli e
si copia, poi `prepara.mjs` coi due al centro della pista. Un mondo di molti resta aperto cinque minuti dopo l'ultimo: prima di prepararlo di nuovo si aspetta, o si ferma il server.

## Misura T808 sui sei universi dell'autore (25/12/2026)

Copie clonate in sola lettura da `H:/projects/rune/.claude/worktrees/step8.2A-lab3d/universes/` (`astra`, `aurora`, `neapolis`, `orichalcum`, `sidera`, `thalassa`), misurate attorno alla partenza (`0,0`) e ad almeno altri due centri abitati dall'atlante di ciascun universo, con `passo.ts`, `addosso.ts`, `entra.ts`, `case.ts --r 0.22` e `gente.ts --minuti 10`.

### Difetti trovati e corretti nel kernel (`0.14.55`)

1. **Porte multiple delle strutture scolpite (`modelDoorBoxes` in `src/kernel/doors.ts`, `modelDoorsOf` in `src/kernel/kernel.ts`)**: prima di `0.14.55`, `modelDoorOf` calcolava una sola bounding box su tutti i voxel cambiati dall'azione `open`. In ogni struttura grande con 2 o 3 porte (porta esterna + porta interna o del cortile, 35 modelli validi nei sei universi), la scatola unica superava `vpt / 2 × 2 * vpt` e veniva scartata (`0 doors`): `DoorKeeper` non apriva mai l'anta e `freeAsWay` vedeva la casa murata (`open 0/6`), lasciando fuori chi ci viveva (es. Rosalba Ferrini e Tobia a `orichalcum 0,0`, Battistina Corbellini a `orichalcum 3,0`, le 9 `casa-comune-structure-2d3c935c` di `sidera`). Con la scomposizione in componenti 26-connesse ogni anta è riconosciuta e aperta; `setModelDoor` verifica tutte le ante prima di chiudere.
2. **Quota della soglia a porta chiusa nelle vie (`floorAsWay` in `src/kernel/kernel.ts`, collegato a `NpcHost.floorAt`, `entra.ts` e `case.ts`)**: `places.ts` (`HouseWays`, `walkable`, `doorway`, `endOf`) chiamava `freeAsWay` (porte aperte) ma `host.floorAt` (porte chiuse). Sulle case con cantina (`struttura-locanda`, `struttura-fucina` in `aurora 0,3`), a porta chiusa `floorAt` sulla soglia leggeva il tetto/architrave (`5,06` invece di `0,88`), bloccando il cammino sulla soglia (`arrived 0/6` → `6/6` e `0/4` → `4/4`).
3. **Controlli del validatore (`enteredErrors`, `habitableErrors`, `mediumErrors`)**: tutti i 253 modelli propri di struttura nei sei universi hanno `jumpOnly = 0` (`habitableFloor` con `jumps: true` e `jumps: false` concordano ovunque). Nessuna casa `medium` riscritta da `taglia-minima` nasce chiusa; i soli modelli della libreria sotto `HABITABLE` (elencati in fondo) sono grandi strutture pre-ADR-0374 con porte aperte (`15 × 30`) e larghezza `2,2–2,8` caselle (< 3), già rifiutati da `habitableErrors` oggi.
4. **Difetti minori rimasti (descritti, non nel programma della casa)**:
   - `placeInside` (e la sua ricaduta `beside`) controlla `ch.lots.doors` ma non `doorSpotsOf` né usa `freeAsWay` in `insideWalk`: in pochi casi posa un mobile solido a 0,6–0,8 caselle dalla porta (`astra 1,-2#s0`, `-12,1#s0`, `aurora -3,1#s0`, `sidera -1,-2#s0`, `-1,2#s0`).
   - Cani e gatti che vagano oltre 60 caselle dalla meta (`Bricco` e `Bullone` in `sidera`, `Pepe` in `astra 3,0`) colpiscono il limite `> 60` di `routeStep` finché non tornano entro raggio.

### `passo.ts` e `addosso.ts` (tutti e sei gli universi)

| Universo | `passo.ts` (mestieri, `solid false`, vie libere) | `addosso.ts` (individui, capi scelti mancanti) |
|---|---|---|
| `astra` | 10/10 · 4/4 vie libere | 7 individui · 0 mancanti |
| `aurora` | 10/10 · 4/4 vie libere | 10 individui · 0 mancanti |
| `neapolis` | 9/9 · 4/4 vie libere | 12 individui · 0 mancanti |
| `orichalcum` | 12/12 · 4/4 vie libere | 13 individui · 0 mancanti |
| `sidera` | 10/10 · 4/4 vie libere | 9 individui · 0 mancanti |
| `thalassa` | 10/10 · 4/4 vie libere | 8 individui · 0 mancanti |

### `astra` (`0,0`, `0,-3`, `9,9`, `-11,0`; `3,0` è un ponte aperto senza strutture)

`gente.ts` (10 min): `0,0` (9 menti), `0,-3` (9), `9,9` (5), `-11,0` (0) tutti `stuck 0 s`, `no way 0 s`, `in a wall 0 s`, `in water 0 s`; a `3,0` (5 menti) solo `Pepe` (gatto) ha `no way 110 s` verso `11.5,13.5` a 92 caselle (> 60). Prima del fix `9,11#s0` aveva `0 doors, open 0/6`; dopo: `3 doors, open 6/6, arrived 6/6` (`9,9`: 114/114).

| Modello | Case | Si entra (`case.ts`, `r 0.22`) | `entra.ts` dritto | Chiuse / dove si ferma e causa |
|---|---:|---|---:|---|
| `casa-comune-medium-30aa5bf7` | 46 | 45/46 (269/276 pt, arr 259) | 41/46 | `-12,1#s0` (`stops at 0.00`): `obj.banco-da-officina-d-acci` a 0,8 davanti alla porta; `1,-2#s0` (`open 6/6`, `arr 0`): `obj.fornello-a-spirale-di-fa` a 0,8 davanti |
| `struttura-un-blocco-di-cabine-di-famigli` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | prima `0 doors` (`modelDoorOf`), ora 3 porte aperte |

### `aurora` (`0,0`, `0,3`, `-3,0`)

`gente.ts` (10 min): `0,0` (11 menti) e `-3,0` (8 menti) tutti `stuck 0 s`, `no way 0 s`, `in a wall 0 s`; a `0,3` (10 menti) tutti `stuck 0 s`, solo `Tancredi` ha `no way 121 s` verso un punto di pascolo oltre il complesso. Prima del fix `struttura-locanda` e `struttura-fucina` si fermavano sulla soglia (`arrived 0`) e `struttura-una-casa-dei-barcaioli-sul-mol` era `0 doors, open 0/6`; dopo entrano tutte.

| Modello | Case | Si entra (`case.ts`, `r 0.22`) | `entra.ts` dritto | Chiuse / dove si ferma e causa |
|---|---:|---|---:|---|
| `building` | 8 | 8/8 (44/48 pt, arr 44) | 8/8 | — |
| `complex-aurora-block` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `complex-aurora-block.borgo-dei-cavatori` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `complex-aurora-lot` | 2 | 2/2 (12/12 pt, arr 12) | 2/2 | — |
| `complex-aurora-podere-sparso` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `structure` | 2 | 1/2 (6/12 pt, arr 6) | 1/2 | `-3,1#s2` (`stops at 0.00`): gradino terreno 0,69 caselle + edificio `-3,1#s0` davanti |
| `struttura-casa-del-borgomastro-a--medium` | 2 | 2/2 (12/12 pt, arr 12) | 2/2 | — (riscritta da `taglia-minima`) |
| `struttura-fucina` | 1 | 1/1 (4/6 pt, arr 4) | 1/1 | prima `stops at 0.05`, `arr 0` (`floorAt` su cantina), ora entra |
| `struttura-locanda` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | prima `stops at 0.05`, `arr 0` (`floorAt` su cantina), ora entra |
| `struttura-locanda-del-cinghiale-c-medium` | 2 | 2/2 (12/12 pt, arr 12) | 2/2 | — (riscritta da `taglia-minima`) |
| `struttura-torre-del-mago` | 1 | 1/1 (6/6 pt, arr 4) | 1/1 | — |
| `struttura-un-granaio-di-pietra-a-due-pia` | 1 | 0/1 (0/6 pt, arr 0) | 0/1 | `-3,1#s0` (`stops at 0.00`): `obj.telaio-a-pedali` posato a 0,6 dentro la porta |
| `struttura-una-casa-dei-barcaioli-sul-mol` | 1 | 1/1 (5/6 pt, arr 6) | 1/1 | prima `0 doors` (`modelDoorOf`), ora 2 porte aperte |

### `neapolis` (`0,0`, `3,0`, `-3,0`)

`gente.ts` (10 min): `0,0` (11 menti), `3,0` (8 menti) e `-3,0` (6 menti) tutti `stuck 0 s`, `no way 0 s`, `in a wall 0 s`, `in water 0 s`. Nessuna casa chiusa.

| Modello | Case | Si entra (`case.ts`, `r 0.22`) | `entra.ts` dritto | Chiuse / dove si ferma e causa |
|---|---:|---|---:|---|
| `casa-comune-medium-db3e2a36` | 6 | 6/6 (36/36 pt, arr 36) | 6/6 | — (riscritta da `taglia-minima`) |
| `complex-neapolis-block` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | una porta secondaria `1,2,0,2` bloccata fuori, le altre entrano |
| `complex-neapolis-lot.borgo-popolare` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `complex-neapolis-lot.centro` | 2 | 2/2 (12/12 pt, arr 12) | 2/2 | — |
| `complex-neapolis-palazzo-e-casette-nel-verde.borgo-popolare` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `struttura-il-condominio-dal-porto-medium` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — (riscritta da `taglia-minima`) |
| `struttura-il-forno-di-quartiere-d-medium` | 2 | 2/2 (11/12 pt, arr 9) | 2/2 | — (riscritta da `taglia-minima`) |
| `struttura-la-palazzina-del-forno--medium` | 1 | 1/1 (6/6 pt, arr 5) | 1/1 | — (riscritta da `taglia-minima`) |

### `orichalcum` (`0,0`, `3,0`, `3,3`)

Prima del fix 10 modelli multi-porta risultavano `0 doors` (`0,0` `open 96/138 → 122/138`; `3,0` `38/78 → 66/78`; `3,3` `6/42 → 28/42`). `gente.ts` (10 min, dopo il fix): a `0,0` (16 menti) Rosalba Ferrini e Tobia passano da `no way 142 s / 140 s` a `0 s` e dormono dentro; a `3,0` (11 menti) la Lavandaia di `2,-1#s0` passa da `95 s` a `0 s` e Battistina Corbellini entra nella casa a schiera (`268 s → 60 s`); restano `no way` solo verso le due case circondate dal canale (`2,0#s0` e `2,1#s0`) e due punti d'argine. Nessuno in un muro o in acqua.

| Modello | Case | Si entra (`case.ts`, `r 0.22`) | `entra.ts` dritto | Chiuse / dove si ferma e causa |
|---|---:|---|---:|---|
| `casa-comune-medium-fc3c5f5a` | 4 | 4/4 (23/24 pt, arr 17) | 4/4 | — (riscritta da `taglia-minima`) |
| `casa-comune-structure-fc3c5f5a` | 1 | 1/1 (6/6 pt, arr 4) | 1/1 | prima `0 doors` (`modelDoorOf`), ora 2 porte aperte |
| `complex-steampunk-block` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `complex-steampunk-lot` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `complex-steampunk-lot.viali` | 2 | 2/2 (12/12 pt, arr 12) | 2/2 | — |
| `struttura-il-casermone-della-ringhiera-l` | 1 | 1/1 (6/6 pt, arr 5) | 1/1 | prima `0 doors` (`modelDoorOf`), ora 3 porte aperte |
| `struttura-il-casotto-dei-facchini-della-` | 1 | 1/1 (6/6 pt, arr 6) | 0/1 | `-2,-2#s0` (`stops at 0.70` dritto su arredo interno, aggirabile: `6/6`) |
| `struttura-il-forno-del-fornaio-dell-alba` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `struttura-il-forno-di-mastro-abbondio-bo` | 1 | 1/1 (6/6 pt, arr 3) | 1/1 | — |
| `struttura-il-forno-di-quartiere-con-la-c` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `struttura-il-lavatoio-coperto-del-lungog` | 1 | 0/1 (0/6 pt, arr 0) | 0/1 | `2,0#s0` (`stops at 0.60`): porta aperta sul cortile, ma penisola chiusa dal canale `w` su 3 lati |
| `struttura-il-lavatoio-coperto-sull-argin` | 2 | 2/2 (12/12 pt, arr 12) | 2/2 | `3,0#s0` prima `0 doors` (`modelDoorOf`), ora entra |
| `struttura-il-lavatoio-coperto-sulla-riva` | 2 | 2/2 (11/12 pt, arr 11) | 2/2 | — |
| `struttura-la-baracca-dei-carbonai-dove-s` | 1 | 1/1 (6/6 pt, arr 5) | 1/1 | — |
| `struttura-la-canonica-di-madre-teodora-s` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | prima `0 doors` (`modelDoorOf`), ora 2 porte aperte |
| `struttura-la-casa-del-barcaiolo-sull-arg` | 1 | 0/1 (0/6 pt, arr 0) | 1/1 | `2,1#s0` (3 porte, `model#1 enters`): lotto sull'argine separato dall'acqua |
| `struttura-la-rimessa-delle-pompe-a-vapor` | 1 | 1/1 (4/6 pt, arr 4) | 1/1 | prima `0 doors` (`modelDoorOf`), ora 3 porte aperte |
| `struttura-la-stalla-dei-carrettie-medium` | 1 | 1/1 (6/6 pt, arr 5) | 1/1 | — |
| `struttura-la-stalla-dei-cavalli-da-tiro-` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `struttura-la-stazione-di-ferrolva-con-la` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | prima `0 doors` (`modelDoorOf`), ora 2 porte aperte |
| `struttura-le-stalle-d-inverno-dei-cavall` | 1 | 1/1 (6/6 pt, arr 4) | 1/1 | — |
| `struttura-una-casa-a-schiera-di-mattoni-` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | prima `0 doors` (`modelDoorOf`), ora 3 porte aperte |
| `struttura-una-casa-di-ringhiera-a-t-huge` | 1 | 1/1 (5/6 pt, arr 5) | 1/1 | prima `0 doors` (`modelDoorOf`), ora 2 porte aperte |
| `struttura-una-locanda-di-mattoni-con-l-o` | 2 | 2/2 (12/12 pt, arr 6) | 2/2 | prima `0 doors` (`modelDoorOf`), ora 2 porte aperte |

### `sidera` (`0,0`, `3,0`, `-4,0`)

Prima del fix 4 modelli multi-porta risultavano `0 doors` (`0,0` `open 135/180 → 164/180`; `3,0` `59/78 → 77/78`, `missed 0`; `-4,0` `69/102 → 90/102`). `gente.ts` (10 min, dopo il fix): a `0,0` (11 menti) e `3,0` (12 menti) tutte le persone hanno `stuck 0 s`, `no way 0 s`, `in a wall 0 s` (solo i cani randagi `Bricco` e `Bullone` superano le 60 caselle dalla meta); a `-4,0` (8 menti) 7/8 `stuck 0 s, no way 0 s`, solo `Ines Locatelli` ha `stuck 64 s` su un punto di cucina (`-60.91,-7.06`).

| Modello | Case | Si entra (`case.ts`, `r 0.22`) | `entra.ts` dritto | Chiuse / dove si ferma e causa |
|---|---:|---|---:|---|
| `casa-comune-medium-2d3c935c` | 20 | 18/20 (106/120 pt, arr 105) | 20/20 | `-1,-2#s0`, `-1,2#s0`: tutte entrano in `entra.ts`, arredo interno posato dietro la porta da `placeInside` |
| `casa-comune-structure-2d3c935c` | 9 | 8/9 (48/54 pt, arr 48) | 9/9 | prima tutte 9 `0 doors` (`modelDoorOf`), ora 8/9 `6/6`; `-3,1#s0` circondata dal canale |
| `struttura-la-casa-cisterna-di-mattoni-co` | 2 | 2/2 (12/12 pt, arr 10) | 2/2 | prima `0 doors` (`modelDoorOf`), ora 2 porte aperte |
| `struttura-la-colombaia-di-lamiera-sulla-` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `struttura-la-friggitoria-di-mattoni-sul-` | 2 | 2/2 (12/12 pt, arr 12) | 2/2 | — |
| `struttura-la-pensione-delle-grondaie-sta` | 2 | 2/2 (12/12 pt, arr 12) | 2/2 | — |
| `struttura-la-stamperia-dei-fogli-del-mat` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | prima `0 doors` (`modelDoorOf`), ora 2 porte aperte |
| `struttura-la-stamperia-dei-fogli-del-rio` | 3 | 3/3 (18/18 pt, arr 18) | 0/3 | `stops at 0.70` dritto su banco interno, aggirabile (`18/18`) |
| `struttura-la-stamperia-del-cortile-con-i` | 3 | 3/3 (17/18 pt, arr 17) | 3/3 | — |
| `struttura-la-stamperia-della-corte-con-l` | 1 | 1/1 (5/6 pt, arr 6) | 1/1 | — |
| `struttura-la-vecchia-rimessa-dei-tram-di` | 1 | 1/1 (6/6 pt, arr 0) | 1/1 | prima `0 doors` (`modelDoorOf`), ora 2 porte aperte (`open 6/6`) |
| `struttura-un-condominio-di-ballatoio-a-d` | 2 | 2/2 (12/12 pt, arr 11) | 2/2 | — |
| `struttura-un-magazzino-di-lamiera-a-due-` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `struttura-una-fontana-pubblica-coperta-s` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |

### `thalassa` (`0,0`, `3,0`, `-1,8`)

`gente.ts` (10 min): `0,0` (10 menti), `3,0` (6 menti) e `-1,8` (9 menti) tutti `stuck 0 s`, `in a wall 0 s`, `in water 0 s`; gli unici `no way` sono su punti isolati dall'acqua o da gradini d'isola (`Zampalta` airone, `Agata Gherra`). A `0,0`, dopo il fix `struttura-la-casa-del-calcinaio-con-la-b` passa da `0 doors, open 0/6` a `3 doors, open 6/6, arrived 6/6` (`0,0` `open 198/222 → 204/222`, `arrived 180 → 192`).

| Modello | Case | Si entra (`case.ts`, `r 0.22`) | `entra.ts` dritto | Chiuse / dove si ferma e causa |
|---|---:|---|---:|---|
| `casa-comune-medium-46b6acf9` | 25 | 23/25 (138/150 pt, arr 127) | 21/25 | `0,0#s2`, `0,-1#s3` (`stops at 0.00`): gradino terreno 0,75 caselle (> `STEP`) davanti alla soglia |
| `struttura-il-magazzino-della-calc-medium` | 1 | 1/1 (6/6 pt, arr 6) | 0/1 | `1,-1#s0` (`stops at 0.00` a `t=-1.2` per terreno/ostacolo, aggirabile: `6/6`) |
| `struttura-il-magazzino-della-calce-dove-` | 2 | 2/2 (12/12 pt, arr 12) | 1/2 | `-1,-2#s2` (`stops at 0.00` a `t=-1.2`, aggirabile: `6/6`) |
| `struttura-la-casa-del-calcinaio-con-la-b` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | prima `0 doors` (`modelDoorOf`), ora 3 porte aperte |
| `struttura-la-casa-del-capomastro--medium` | 4 | 3/4 (18/24 pt, arr 17) | 3/4 | `-2,9#s0` (`stops at 0.00`): gradino terreno 0,75 caselle davanti alla soglia |
| `struttura-la-casa-del-mastro-calcinaio-c` | 2 | 2/2 (12/12 pt, arr 12) | 2/2 | — |
| `struttura-la-casetta-del-fattore--medium` | 2 | 1/2 (6/12 pt, arr 6) | 2/2 | `-2,1#s0`: porta aperta, ma isolotto circondato dal mare (`m`) |
| `struttura-la-casetta-del-sorvegli-medium` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `struttura-la-fornace-della-calce-dove-si` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `struttura-la-sala-del-mercato-del-medium` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `struttura-la-sala-del-mercato-della-calc` | 1 | 1/1 (6/6 pt, arr 6) | 1/1 | — |
| `struttura-la-vecchia-fornace-da-c-medium` | 2 | 2/2 (12/12 pt, arr 6) | 2/2 | — |

### Modelli da riscrivere allo Scultore (`npm run genera -- <universo> --rigenera modelli --tipi ...`)

- **Per porte chiuse dal programma**: **nessuno** in alcun universo dopo il kernel `0.14.55`. Le 35 strutture grandi che risultavano chiuse (`0 doors`) erano valide e si aprono tutte con `modelDoorBoxes`.
- **Facoltativi (vecchi modelli pre-`HABITABLE` ADR-0374 in libreria, già percorribili ma larghi 2,2–2,8 caselle < 3)**:
  - `astra`: `struttura-una-sala-comune-d-equipaggio-c,struttura-un-officina-di-scafo-con-la-sa,struttura-una-casamatta-di-guardia-con-i,struttura-una-stiva-di-deposito-pressuri,struttura-un-vivaio-di-serra-con-le-vasc,struttura-un-memoriale-dei-minatori-con-`
  - `aurora`: `struttura-un-mulino-a-vento-in-rovina-co`
  - `neapolis`: `struttura-una-delegazione-di-quartiere-c,struttura-una-rimessa-delle-barche-sul-m,struttura-un-monumento-ai-caduti-su-un-b,struttura-una-serra-comunale-dei-giardin`
  - `orichalcum`: `struttura-un-magazzino-di-banchina-con-l,struttura-un-castello-di-pozzo-abbandona,struttura-una-torre-dell-orologio-civico,struttura-una-cava-di-pietra-sul-fianco-`
  - `sidera`: `struttura-una-fontana-monumentale-di-vet`
  - `thalassa`: `struttura-una-cisterna-comune-coperta-co,struttura-un-capanno-del-molo-per-le-bar,struttura-una-cappella-di-marinai-in-pie,struttura-una-colonna-votiva-di-corallo-`

## Misura T810: prima e dopo sui sei universi dell'autore e luoghi mai visti (25/12/2026)

Kernel `0.14.56` (ADR-0436), stesse copie in sola lettura da `H:/projects/rune/.claude/worktrees/step8.2A-lab3d/universes/` (`astra`, `aurora`, `neapolis`, `orichalcum`, `sidera`, `thalassa`), negli stessi 19 centri di T808 più `astra 3,0` e oltre 50 luoghi mai visti (`sidera 8,0`, `aurora 6,0`, luoghi nuovi di `thalassa -1,8`).

### Le 13 case chiuse di T808: prima (`0.14.55`) vs dopo (`0.14.56`)

| Universo e casa | Causa in T808 | Prima (`case.ts r 0.22`) | Dopo (`case.ts r 0.22` / `entra.ts`) | Come si risolve |
|---|---|---|---|---|
| `astra 1,-2#s0` | mobile sulla soglia (`fornello-a-spirale`) | `open 6/6, arr 0` · `entra` fermo a `0.00` | `open 6/6, arr 6` · `entra` OK | `clearOutdoorDoor` sposta il fornello fuori dalla zona porta |
| `astra -12,1#s0` | mobile sulla soglia (`banco-da-officina`) | `open 0/6, arr 0` · `entra` fermo a `0.00` | `open 6/6, arr 6` · passaggio est libero (`entra` parte a `-1,2` sul muro di terreno a `y=28`) | `clearOutdoorDoor` libera il corridoio davanti alla porta |
| `aurora -3,1#s0` | mobile sulla soglia (`telaio-a-pedali`) | `open 0/6, arr 0` · `entra` fermo a `0.00` | `open 6/6, arr 6` · `entra` OK | `placeInside` rispetta `doorSpotsOf` e `insideWalk` a porte aperte |
| `sidera -1,-2#s0` | mobile sulla soglia (`torchio-da-stampa`) | `open 0/6, arr 0` | `open 5/6, arr 3` · `entra` OK | `placeInside` sposta il torchio fuori dalla fascia di porta |
| `sidera -1,2#s0` | mobile sulla soglia (`torchio-da-stampa`) | `open 0/6, arr 0` | `open 6/6, arr 5` · `entra` OK | `placeInside` sposta il torchio fuori dalla fascia di porta |
| `aurora -3,1#s2` | gradino > `STEP` + casa davanti | `open 0/6, arr 0` · `entra` fermo a `0.00` | `open 6/6, arr 5` · ruotata a sud sul prato | luogo nuovo (`footDoors`): porta girata sul fronte percorribile |
| `thalassa 0,0#s2` | gradino 0,75 > `STEP` davanti alla porta | `open 0/6, arr 0` · `entra` fermo a `0.00` | `open 6/6, arr 6` · `entra` OK | `placeNetwork` (`doorFronts`) pareggia il fronte porta entro `STEP` |
| `thalassa 0,-1#s3` | gradino 0,75 > `STEP` davanti alla porta | `open 0/6, arr 0` · `entra` fermo a `0.00` | `open 6/6, arr 6` · `entra` OK | `placeNetwork` (`doorFronts`) pareggia il fronte porta entro `STEP` |
| `thalassa -2,9#s0` | gradino 0,75 > `STEP` davanti alla porta | `open 0/6, arr 0` · `entra` fermo a `0.00` | `open 6/6, arr 6` · `entra` OK | `placeNetwork` (`doorFronts`) pareggia il fronte porta entro `STEP` |
| `orichalcum 2,0#s0` | acqua `w` davanti alla porta (già visto) | `open 0/6, arr 0` | `open 6/6, found 6, arr 2` | `doorFootbridges` posa 1 casella di passerella `:` a `(8,13)` |
| `sidera -3,1#s0` | acqua davanti alla porta (luogo nuovo) | `open 0/6, arr 0` | `open 6/6, arr 6` · `entra` OK | `ensureFootDoors` gira la porta a ovest sul marciapiede |
| `orichalcum 2,1#s0` | acqua/argine (già visto, non bridgeabile) | `open 0/6, arr 0` | **intatta** (`open 0/6`), **disabitata** | nessuna passerella basta: resta com'è, `lotOnFoot=false` (`Vecchia lampionaia` → `no way 0 s`) |
| `thalassa -2,1#s0` | mare `m` attorno all'isolotto (già visto) | `open 0/6, arr 0` | **intatta** (`open 0/6`), **disabitata** | nessuna passerella basta: resta com'è, `lotOnFoot=false` |

### Riepilogo prima vs dopo nei sei universi (`case.ts --r 0.22` e `gente.ts --minuti 10`)

| Universo (centri) | Case aperte (`open > 0`) prima → dopo | `gente.ts --minuti 10` (dopo `0.14.56`) |
|---|---|---|
| `astra` (`0,0`, `0,-3`, `9,9`, `-11,0`; `3,0`) | 46/47 → **47/47** (`282/282 pt`, `arr 278`) | `0,0`, `0,-3`, `9,9`, `-11,0`: 0 s `stuck`, 0 s `no way`, 0 s muro/acqua; `3,0`: 4/5 `no way 0 s`, solo `Pepe` (gatto) ha `no way 110 s` verso `11.5,13.5` (92 caselle oltre il vuoto `~`, 10 luoghi caricati) |
| `aurora` (`0,0`, `0,3`, `-3,0`) | 22/24 → **24/24** (`0` chiuse; `0,0` 86/90, `0,3` 27/30, `-3,0` 77/78) | `0,0` (11) e `-3,0` (8): tutti 0 s `stuck`, 0 s `no way`; `0,3` (10): 9/10 `no way 0 s` (solo `Tancredi` su un punto di pascolo oltre il complesso) |
| `neapolis` (`0,0`, `3,0`, `-3,0`) | 15/15 → **15/15** (`0` chiuse; `143/144 pt`, `arr 139`) | `0,0` (11), `3,0` (8), `-3,0` (6): tutti 0 s `stuck`, 0 s `no way`, 0 s muro/acqua |
| `orichalcum` (`0,0`, `3,0`, `3,3`) | 29/31 → **29/30** (1 lotto nuovo circondato d'acqua lasciato vuoto da `ensureFootDoors`; `2,0#s0` aperta `6/6`; solo `2,1#s0` resta intatta/disabitata; `3,1#s0` è `open 5/6` ed `entra` OK, `case.ts` parte oltre il canale come in T808) | `3,3` (6/6 menti): tutti `no way 0 s` (`Vecchia lampionaia` da 95 s → **0 s**); `3,0` (11 menti): `Vecchia lampionaia` da 94 s → **0 s**; nessuno manda mai qualcuno in `2,1#s0`; 0 s muro/acqua |
| `sidera` (`0,0`, `3,0`, `-4,0`) | 46/49 → **49/49** (`0` chiuse; `0,0` `open 175/180`, `3,0` `77/78`, `-4,0` `99/102`) | **`3,0` (12/12 menti): tutti `stuck 0 s, no way 0 s`** (`Bullone` oltre 60 caselle ora arriva a **`no way 0 s`**); `0,0` (11 menti): 10/11 `no way 0 s`, solo `Bricco` ha `no way 262 s` (vaga a 105 caselle fuori dal bordo 5×5 dei luoghi caricati); `-4,0` (8): 7/8 `stuck 0 s, no way 0 s` (resta `Ines Locatelli` su un punto di cucina interno) |
| `thalassa` (`0,0`, `3,0`, `-1,8`) | 38/42 → **41/42** (`0,0` `open 204/222 → 216/222, arr 192 → 203`; `3,0` `36/36`; `-1,8` `30/36 → 36/36`; unica chiusa `-2,1#s0` intatta/disabitata; `0,0#s3` e `-1,9#s0` sono `open 6/6` ed `entra` OK, il loro `from` in `case.ts` cade su una scogliera come in T808) | `0,0` (10), `3,0` (6), `-1,8` (9): **25/25 menti `stuck 0 s, no way 0 s, in a wall 0 s, in water 0 s`** (`Zampalta` e `Agata Gherra` → **0 s**) |

### Luoghi mai visti (`case.ts --r 0.22` e `entra.ts`)

| Universo e centro mai visto | Luoghi composti | Case / complessi | Aperte (`open > 0`) | Punti (`open` / `arrived`) | Case nate chiuse |
|---|---:|---:|---:|---|---:|
| `sidera 8,0` | 25 | 28 case (9 tipi) | **28/28** | `167/168 pt`, `arr 165` (`missed 2`) | **0** |
| `aurora 6,0` | 25 | 2 complessi | **2/2** | `12/12 pt`, `arr 12` (`missed 0`) | **0** |
| `thalassa -1,8` (luoghi nuovi del 5×5) | 25 | 6 case | **6/6** | `36/36 pt`, `arr 30` | **0** |
| **Totale** | **> 50 nuovi** | **36** | **36/36** | — | **0** |

### Invarianza dei luoghi già visti (diff prima/dopo su tutti i 158 luoghi salvati)

- **Strutture cambiate**: **0** (stessi lotti, stessi modelli, stesse rotazioni).
- **Caselle cambiate**: solo **2 luoghi salvati** su 158 — `orichalcum 2,0` `(8,13): w → :` (1 casella di passerella per `2,0#s0`) e `orichalcum 1,1` `(9,15..16): w → :` (2 caselle di passerella davanti alla porta).
- **Livelli cambiati**: **9 luoghi salvati** su 158 — 8 in `thalassa` (`-1,-2`, `-1,-1`, `-1,0`, `-1,1`, `0,-1`, `0,0`, `0,1`, `1,-1`) per portare il fronte della porta entro `STEP` sul rilievo vero, più 3 caselle d'acqua accanto alla nuova passerella di `orichalcum 2,0`.
- **Mobili all'aperto/soglia spostati**: solo quelli che ostruivano una porta o tagliavano l'accesso a porta aperta (`astra 1,-2#o2`, `sidera -1,-2#o0`, `sidera -1,2#o0`, più 4 mobili larghi `beside` in `orichalcum -2,0#o2`, `thalassa -1,-2#o0`, `1,0#o2`, `1,0#o5`).


