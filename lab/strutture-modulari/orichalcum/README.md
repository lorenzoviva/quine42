# La Londra vittoriana di orichalcum (T616)

La risposta dell'autore a D1 di T596 (29/11): le masse di `orichalcum` «erano ben distribuite, anche se lo farei diverso: tipo villette a
schiera con terrazzino in metallo, ponti in metallo, scale esterne in metallo, tubi che escono dalla facciata e rientrano in altri punti,
ciminiere in metallo (tipo industriali)»; e lo stile del 30/11, la **Londra vittoriana coi dettagli steampunk** (il riferimento,
[`docs/userchats/steampunk-londra-vittoriana.png`](../../../docs/userchats/steampunk-londra-vittoriana.png), serve solo a chi lavora: mai nel
gioco, regola 11). La decisione è [ADR-0317](../../../docs/adr/0317-la-londra-vittoriana-di-orichalcum.md). Lo script, senza chiamate:

```bash
npx vite-node lab/scripts/strutture-orichalcum.ts -- --da a9097d45 --foto prima --dettagli --semi 12 --tessuti 3 --json lab/strutture-modulari/orichalcum/misure-prima.json
npx vite-node lab/scripts/strutture-orichalcum.ts -- --foto dopo --dettagli --semi 12 --tessuti 4 --json lab/strutture-modulari/orichalcum/misure-dopo.json
```

`--da` legge il modulo `bricks.steampunk` com'era in un commit (il prima), il resto dal seme di oggi; il kernel di oggi fa gli stessi voxel
per un modulo senza ornamenti. Le misure delle masse sono quelle del kernel (`measureMassing`) su 12 semi; i complessi tessuti e vestiti
(ai primi 3-4 semi) dicono ponti, scale d'emergenza, tetti, ornamenti e la prova col cammino del kernel.

## Che cosa è cambiato

- **Il set** (`tools/bricks/builders.ts`): le stanze delle case strette (la testa con la porta e due muri davanti al pianerottolo, la stanza
  fra due muri, il fondo, l'ingresso stretto); il terrazzino con la ringhiera di ferro e il corrimano d'ottone; il ponte ad arco di ferro
  battuto; sui terrazzi la caldaia di rame, la banderuola e la ciminiera di ferro al posto delle antenne e dei pannelli solari.
- **Le masse** (`tools/bricks/massings.ts`, `rowsXml`): fronti di case strette (due vani per tre) sulla strada col cortile dietro — la coppia,
  la schiera di tre, la torre d'angolo in fondo a una casa, le gemelle divise da un vicolo col ponte fra i terrazzi —, le altezze diverse da
  casa a casa, le scale d'emergenza dal cortile a una porta del primo piano, il torrino (e il terrazzino) su metà delle case.
- **Le premesse**: da due a quattro piani, al più sedici vani, almeno due edifici sul lotto; le case accostate.
- **Gli ornamenti delle tipologie** (nel kernel, `src/kernel/complexpasses.ts`): il quadrante dell'orologio, gli ingranaggi, i tubi di
  rame, le ciminiere di ferro, la lanterna sulla cupola, il vetro caldo delle finestre, le travi a vista sopra la bottega.
- **Le tipologie**: la casa a schiera di mattoni rosso-bruni, quella d'intonaco color sabbia con le travi, l'officina di mattoni scuri e
  ferro, l'albergo di mattoni gialli e ghisa, la torre d'angolo di pietra con la cupola di rame; ardesia, abbaini, finestre ad arco
  cerchiate d'ottone.

## Le misure (12 semi; i complessi ai primi 3 semi prima, 4 dopo)

| massa | edifici prima | edifici dopo | accostati prima → dopo | vani a edificio prima → dopo |
|---|---|---|---|---|
| `lot` (il lotto di un luogo) | 1 su ogni seme | 2 su ogni seme | 0 → 0,58 | 9-12 → 6-9 |
| `block` (2 × 2 luoghi) | 4 | 8-11 | 0 → 0,78 | 9-12 → 6-9 |

| nei complessi tessuti | lotto prima | lotto dopo | blocco prima | blocco dopo |
|---|---|---|---|---|
| ponti di ferro | 0 | 2 | 0 | 7 |
| scale d'emergenza | 0 | 4 | 6 | 12 |
| orologi (quadranti) | 0 | 10 | 0 | 26 |
| ingranaggi e volani | 0 | 10 | 0 | 5 |
| tubi di rame | 0 | 0 | 0 | 52 |
| ciminiere di ferro | 0 | 0 | 0 | 8 |
| cupole con la lanterna | 0 | 2 | 0 | 2 |
| abbaini | 0 | 4 | 0 | 34 |
| terrazzi (tetti) | 1 | 5 | 5 | 20 |
| vani solo del grafo, stanze a terra fuori | 0, 0 | 0, 0 | 0, 0 | 0, 0 |

Su 40 semi (lettere soltanto): la torre d'angolo in un lotto su tre e in un blocco su due (mai due nello stesso complesso), un ponte in un
lotto su quattro e in sette blocchi su dieci, una scala d'emergenza in ogni lotto e tre in ogni blocco. Le masse si tessono al loro seme ai
sei semi del collaudo, col cammino del kernel; i muri fra due case di una schiera sono interi, i ponti si attraversano, ogni scala ha la sua
porta (`tests/orichalcum.test.ts`). Un lotto 1-2,5 s, un blocco 6 s.

## Le foto (`foto/`)

- `prima-lot.png`, `dopo-lot.png`: il lotto ai semi 1-4, sopra dal retro (la vista 0), sotto dal fronte (la vista 2);
- `prima-block.png`, `dopo-block.png` (`-intero` a grandezza piena): il blocco al seme 1 dai due lati;
- `prima-dettaglio-*.png`, `dopo-dettaglio-*.png`: il fronte del lotto ai semi 1 e 3 a tre pixel per voxel, del blocco al seme 1 a due.

I semi del prima e del dopo non sono gli stessi complessi: il programma della massa è un altro. Il fumo delle ciminiere non c'è (il fumo del
gioco esce dalle entità che bruciano, non dalle forme): è un task suo.
