# I complessi prima e dopo T721 (TM5: gli edifici troppo piccoli per viverci)

ADR-0376 · studio [`docs/design/taglia-minima-abitabile.md`](../../../docs/design/taglia-minima-abitabile.md) § 2.3 e § 6 · le copie della run 4
(`worktrees/beta-run-4/universes/`, clonate nel worktree) di `neapolis`, `aurora` e `orichalcum`, offline, senza scrivere, 12 semi per massa:

```bash
npx vite-node lab/scripts/taglia-minima.ts -- universes/neapolis universes/aurora universes/orichalcum --solo-complessi --semi 12
```

Un vano è 2 × 2 caselle coi muri sui bordi: un edificio senza un quadrato di 2 × 2 vani coperti a terra (stanze `H`, portici `P`, il nucleo `q`
`Q`) ha il pavimento largo meno di 3 caselle. Le masse del Concilio sono quelle che l'Architetto ha scritto per i quartieri della run 4 (il podere
sparso di `aurora`, il palazzo con le casette nel verde di `neapolis`, le officine nei vicoli di `orichalcum`); la stazione si tesse solo nei
mondi del vuoto.

## Prima (kernel 0.13.56, la misura di T700: gli edifici per simbolo)

| universo | massa | edifici | senza 2 × 2 vani coperti a terra | il più piccolo (vani) |
|---|---|---|---|---|
| neapolis | lot (insulae) | 45 | 20 | 1 |
| neapolis | villa | 24 | 12 | 4 |
| neapolis | tower | 12 | 0 | 16 |
| neapolis | block | 120 | 31 | 1 |
| neapolis | station | 24 | 12 | 3 |
| neapolis | palazzo-e-casette-nel-verde (Concilio) | 32 | 20 | 2 |
| aurora | lot, block | 15, 72 | 0, 0 | 4 |
| aurora | station | 24 | 12 | 3 |
| aurora | podere-sparso (Concilio) | 37 | 25 | 1 |
| orichalcum | lot, block, station | 22, 85, 12 | 0 | 6 |
| orichalcum | officine-e-vicoli (Concilio) | 30 | 6 | 5 |

## Dopo (kernel 0.13.57: `smallBuildings` in `runMassing`, gli edifici come si vedono)

«Prima» qui è ciò che i programmi disegnano, letto dal passo del kernel (gli edifici come si vedono, due case lontane con un simbolo sono
due): con la villetta e la stazione del seme di prima nella prima riga di ciascuna, rifatte da T721 nella seconda.

| universo | massa | prima: edifici · senza 2 × 2 vani · di un vano | vani fusi | vani a terrazza | dopo: edifici · annessi (al più a un seme · semi oltre il tetto) | abitati senza 2 × 2 vani | il più piccolo abitato (vani) |
|---|---|---|---|---|---|---|---|
| neapolis | lot | 48 · 23 · 4 | 37 | 0 | 31 · 0 (0 · 0) | 0 | 4 |
| neapolis | villa, di prima | 36 · 24 · 0 | 0 | 49 | 24 · 12 (1 · 0) | 0 | 9 |
| neapolis | villa, di T721 | 24 · 12 · 12 | 0 | 0 | 24 · 12 (1 · 0) | 0 | 9 |
| neapolis | tower | 12 · 0 · 0 | 0 | 0 | 12 · 0 (0 · 0) | 0 | 16 |
| neapolis | block | 176 · 77 · 8 | 133 | 0 | 121 · 0 (0 · 0) | 0 | 4 |
| neapolis | station, di prima | 33 · 21 · 0 | 0 | 37 | 24 · 12 (1 · 0) | 0 | 9 |
| neapolis | station, di T721 | 24 · 12 · 12 | 0 | 0 | 24 · 12 (1 · 0) | 0 | 9 |
| neapolis | palazzo-e-casette-nel-verde (Concilio) | 34 · 22 · 0 | 0 | 32 | 24 · 12 (1 · 0) | 0 | 6 |
| aurora | lot | 16 · 0 · 0 | 0 | 0 | 16 · 0 (0 · 0) | 0 | 4 |
| aurora | block | 132 · 0 · 0 | 0 | 0 | 132 · 0 (0 · 0) | 0 | 4 |
| aurora | station, di T721 | 24 · 12 · 12 | 0 | 0 | 24 · 12 (1 · 0) | 0 | 9 |
| aurora | podere-sparso (Concilio) | 40 · 28 · 14 | 0 | 35 | 24 · 12 (1 · 0) | 0 | 6 |
| orichalcum | lot | 24 · 0 · 0 | 0 | 0 | 24 · 0 (0 · 0) | 0 | 6 |
| orichalcum | block | 115 · 0 · 0 | 0 | 0 | 115 · 0 (0 · 0) | 0 | 6 |
| orichalcum | station | 12 · 0 · 0 | 0 | 0 | 12 · 0 (0 · 0) | 0 | 9 |
| orichalcum | officine-e-vicoli (Concilio) | 30 · 6 · 0 | 0 | 24 | 30 · 6 (1 · 0) | 0 | 6 |

In breve: **nessun edificio in cui si vive senza 2 × 2 vani coperti a terra**; al più un annesso di un vano per complesso (il tetto è uno ogni
tre edifici in cui si vive, uno almeno), mai oltre. Le insulae e il blocco di `neapolis` fondono i loro edifici piccoli (i bassi di un vano,
i palazzi lunghi un vano) coi vicini e non ne buttano nessuno: i 12 lotti passano da 48 a 31 edifici, sempre almeno due (la premessa di
T615); sui semi 1, 3, 7 e 9 del lotto l'onda lascia già aperti 27 muri su 28 fra i vani fusi e la stanza dell'ospite, l'ultimo lo apre `openWalls`. Le masse del
Concilio tengono la casa (il palazzo, l'officina) e un annesso, il resto diventa terrazza lastricata; la prova di una massa nuova le
rimanderebbe all'Architetto col motivo. La villetta e la stazione del seme di T721 non fanno terrazze.

## Il collaudo

Tessute col kernel 0.13.57 (`buildComplex`, senza sottosuolo, da uno script di prova di T721 che non resta), ogni seme chiesto si tesse e il collaudo arriva a ogni stanza
a terra (`groundOut` vuoto) e a ogni vano aperto con il corpo di una persona (`openOut` vuoto), terrazze comprese: `neapolis/lot` semi 1-12
(fusi 0-10 vani), `neapolis/block` semi 1-2, `aurora/podere-sparso` semi 1-6 (un annesso, 2-4 vani a terrazza), `neapolis/palazzo-e-casette-nel-verde`
semi 1-4, `steampunk/officine-e-vicoli` semi 1-4, `neapolis/villa` semi 1-3, `aurora/station` semi 1-2. Le stanze di un annesso sono ripostigli
(nella distinta o, dove il vano è un corridoio del set, nelle stanze dell'arredo, `furnishingRooms`). Le stesse prove, su meno semi, in
`tests/annessi-complessi.test.ts`.

## Nel gioco

Dalla preview della build del worktree (kernel 0.13.57, offline), sulle stesse copie, in [`complessi-t721/`](complessi-t721/); il viandante
cammina coi passi del kernel (`stepWanderer`, un percorso trovato su `bodyFree` e `floorAt`), mai teletrasportato dentro:

- `neapolis-palazzo-e-casette-annesso.jpg` (e `-zoom.png`): il palazzo con le casette nel verde del luogo 4,-1 (quartiere `borgo-popolare`), come
  il mondo lo pianifica: il palazzo di cinque piani, il giardino e, in alto a destra, l'annesso di un vano (la tipologia della villetta, un
  piano, il tetto a terrazza); le due casette di 1 × 2 di prima sono l'annesso e tre vani di terrazza lastricata (`ComplexInfo.small`: annessi 1,
  terrazze 3). Il lotto accanto (3,-1, insulae) ha 2 vani fusi, due palazzi.
- `neapolis-dentro-l-annesso.jpg`: il viandante entrato a piedi nell'annesso dalla sua porta a nord (il taglio della camera mostra i muri).
- `aurora-podere-annesso-e-terrazze.jpg`: il podere sparso del Concilio messo dalla console nel lotto di 1,-2 (la forma
  `complex-aurora-podere-sparso.borgo-dei-cavatori`): la casa padronale a graticcio di tre piani, l'annesso di pietra di un vano col tetto di
  coppi, e in alto a sinistra i due vani di terrazza lastricata coi pozzi; il collaudo arriva ovunque (`groundOut` e `openOut` vuoti).
- `aurora-dentro-l-annesso.jpg`, `aurora-sulla-terrazza.jpg`: il viandante dentro l'annesso, poi sulla terrazza fra i pozzi.
- `orichalcum-officine-annesso-e-terrazza.jpg`: le officine nei vicoli del Concilio messe nel lotto di 1,-2: la casa a schiera, l'officina con
  l'orologio, a sinistra l'annesso di mattoni di un vano e la terrazza al posto della fila larga un vano (annessi 1, terrazze 4).
- `orichalcum-dentro-l-annesso.jpg`, `orichalcum-sulla-terrazza.jpg`: il viandante dentro l'annesso e, uscito dalla porta a nord, sulla
  terrazza (accanto la scala di servizio delle fogne dello steampunk).

Le stanze estese non si vedono da fuori (un vano fuso ha la facciata della sua casa): le dicono la distinta e i test (i muri aperti fra i vani
fusi, `openWalls`). Nel gioco due complessi hanno un vano aperto che una persona non raggiunge sull'anello (`6,5` a neapolis, `0,2` a
orichalcum: la strada dell'anello, accanto ai props del mondo, panchine e panni stesi; non una terrazza né un vano fuso); i complessi tessuti
offline coi semi di prova, senza i modelli dei props, ne hanno zero.
