# L'idrografia vera: le misure e la prova (T698)

Lo studio è [`docs/design/idrografia.md`](../../docs/design/idrografia.md), le domande
[`docs/pipeline/domande/T698.md`](../../docs/pipeline/domande/T698.md). Niente codice del gioco, nessun modello chiamato, niente scritto negli
universi: il codice sta qui e in `lab/scripts/`.

## I file

- **`mondo.ts`**: i mondi che gli script leggono. Un universo sul disco coi suoi luoghi visti posati com'erano (`seenWorld`), o il kernel del
  seme con un altro seme e un'altra natura (`seedWorld`: colline, rilievo vero, arcipelago), senza Genesi. Al generatore del seme aggiunge,
  solo qui, due funzioni: `water_origin` (quale delle sue scelte ha fatto acqua una casella: il fiume, lo stagno, la costa, il mare) e
  `cell_samples` (il livello più basso della terra in ogni cella di un foglio, il continente, l'umidità, senza fare un luogo).
- **`bacini.ts`**: il prototipo dell'idrografia, puro. `route` fa i bacini di un foglio di celle (l'inondazione dal mare, i laghi nelle conche
  e la loro profondità massima, la portata con l'evaporazione, i laghi che non versano, i fiumi dalle sorgenti, le cascate, le gole, i delta);
  `courses` disegna i corsi sulle caselle (lisci, coi meandri, larghi quanto la portata, il pelo che non sale mai a valle).

## Gli script

- **`lab/scripts/idrografia.ts`**: com'è l'acqua oggi.
  - `--oggi universes/<nome>… [--foto <cartella>] [--json f]`: il visto di ogni universo (ogni piano posato com'è), fascia per fascia (in
    `astra` l'orbita e il pianeta): da dove viene ogni casella d'acqua e che cosa ne hanno fatto i programmi; i pezzi di fiume e dove finisce
    ognuno (in mare, in uno stagno, al limite del visto, mangiato da un programma, rotto dalla bozza stessa); quanto rilievo scavalcano e a che
    pelo li mette il kernel; le rive da cui si esce a nuoto; i laghi in una conca; i luoghi che un fiume attraversa o divide; l'acqua sul limite
    del visto; nelle colline le caselle d'acqua che la rete del luogo e i piedi mettono a livelli diversi.
  - `--bozza [--mondo collinare|vero|arcipelago] [--seme N] [--lato 40] [--foto <cartella>] [--json f]`: la bozza in un quadrato di luoghi
    attorno al centro, lontano da ciò che si è visto: la linea del fiume e dove la bozza la rompe, i pezzi, gli anelli, quanti toccano il mare,
    quanto rilievo scavalcano; gli stagni nelle conche.
- **`lab/scripts/idrografia-prova.ts`**: la prova della proposta. `[--mondo collinare|vero|arcipelago] [--seme 1337] [--lato 48]
  [--visto universes/<nome>…] [--zoom cx,cy] [--foto <cartella>] [--json f]`: campiona un foglio di `lato × lato` luoghi, fa i bacini e i corsi,
  e controlla dove arriva ogni fiume, che nessun livello salga a valle, i laghi, le cascate, le gole, i luoghi con l'acqua, e l'acqua contro il
  rilievo delle caselle (le rive sotto il pelo da alzare, quelle oltre il gradino da scavare). Con `--visto` posa il visto di un universo dello
  stesso seme e della stessa natura: l'acqua nuova che vi cadrebbe, e lo stesso foglio fatto girare attorno al visto con i fiumi vecchi che ne
  escono come sorgenti.

## Come rifare le misure

Gli universi sono **copie** di quelli della run 4 (`.claude/worktrees/beta-run-4/universes/`), clonate nel worktree (`universes/` è fuori da git):

```bash
for u in neapolis orichalcum sidera aurora thalassa astra; do git clone <run-4>/universes/$u universes/$u; done
npx vite-node lab/scripts/idrografia.ts -- --oggi universes/neapolis universes/orichalcum universes/sidera universes/aurora universes/thalassa universes/astra --foto lab/idrografia/foto --json lab/idrografia/misure/oggi.json
for m in collinare vero arcipelago; do npx vite-node lab/scripts/idrografia.ts -- --bozza --mondo $m --seme 1337 --lato 40 --foto lab/idrografia/foto --json lab/idrografia/misure/bozza-$m-1337.json; done
npx vite-node lab/scripts/idrografia-prova.ts -- --mondo collinare --seme 1337 --lato 48 --visto universes/neapolis --visto universes/aurora --visto universes/orichalcum --visto universes/sidera --foto lab/idrografia/foto --json lab/idrografia/misure/prova-collinare-1337.json
npx vite-node lab/scripts/idrografia-prova.ts -- --mondo arcipelago --seme 1337 --lato 48 --visto universes/thalassa --foto lab/idrografia/foto --json lab/idrografia/misure/prova-arcipelago-1337.json
npx vite-node lab/scripts/idrografia-prova.ts -- --mondo vero --seme 1337 --lato 48 --foto lab/idrografia/foto --json lab/idrografia/misure/prova-vero-1337.json
```

`--oggi` prende da 20 secondi (`thalassa`) a 4 minuti (`neapolis`) a universo; `--bozza` da 30 secondi a un minuto; la prova da 4 secondi
(le colline) a 20 (il rilievo vero e l'arcipelago, il generatore in Lua per ogni casella del foglio). I numeri del testo sono di queste corse
(le `.txt` accanto alle `.json` sono l'uscita intera).

## Le uscite

In [`misure/`](misure/): `oggi.txt` e `.json` (i sei universi); `bozza-<natura>-1337.txt` e `.json`; `prova-<natura>-<seme>.txt` e `.json`
(colline e rilievo vero coi semi 1337 e 2024, arcipelago col 1337; nelle colline e nell'arcipelago anche il visto degli universi).

In [`foto/`](foto/):

- `oggi-<universo>.png` (due pixel a casella): il visto, con l'acqua per origine (blu il fiume tenuto, celeste lo stagno, blu scuro il mare,
  viola l'acqua di un programma), in arancio l'acqua della bozza che i programmi hanno mangiato, in grigio scuro lotti e strutture; i segni
  alle fini dei fiumi (rosso la bozza stessa, arancio un programma, giallo il limite del visto, verde in altra acqua);
- `bozza-<natura>-1337.png` (un pixel a casella): la bozza in 40 × 40 luoghi, coi segni dove la linea del fiume si rompe e in rosa la linea
  dove qualcos'altro è venuto prima;
- `prova-<natura>-<seme>.png` (un pixel a casella): il foglio dell'idrografia, coi fiumi larghi quanto la portata, i laghi (in bianco quelli
  che non versano), i delta (celeste chiaro), le sorgenti (verde), le cascate (rosso oltre il salto, arancio entro), i fiumi che escono dal
  foglio (viola) o si seccano (giallo); `-zoom` dieci luoghi a tre pixel a casella, col pelo in tinta; `-visto-<universo>` il visto in scuro.

## I numeri in breve

| | colline | rilievo vero | arcipelago |
|---|---|---|---|
| oggi: pezzi di fiume che toccano il mare (bozza, 40 × 40 luoghi) | 9 su 62 | 8 su 34 | 0 su 21 |
| oggi: rilievo scavalcato da un pezzo di fiume (mediana) | 3 livelli | 45 livelli | 12 livelli |
| oggi: stagni in una conca | 5 % | 17 % | 22 % |
| prova: fiumi che arrivano al mare (foglio di 48 × 48 luoghi, seme 1337) | 70 % | 46 % (più il 41 % in un lago) | 100 % |
| prova: livelli che salgono a valle | 0 | 0 | 0 |
| prova: laghi (che non versano) · cascate oltre il salto | 0 · 0 | 39 (16) · 36 | 1 (0) · 12 |
| prova: inondazione di un foglio · campione a luogo | 38 ms · 0,9 ms | 39 ms · 6,7 ms | 39 ms · 6,8 ms |

## Il foglio nel kernel (T701, I1)

Il foglio idrografico è nel kernel, puro (`src/kernel/hydro.ts`, `src/kernel/hydrosample.ts`; [ADR-0370](../../docs/adr/0370-il-foglio-idrografico.md),
[`docs/architettura/idrografia.md`](../../docs/architettura/idrografia.md)): `bacini.ts` e `mondo.ts` restano il prototipo dello studio, e i
loro numeri quelli delle sue tabelle. Nessun universo cambia ancora. **`lab/scripts/idrografia-foglio.ts`** fa un foglio come lo fa il kernel
(il campione dal generatore del seme con le sue due funzioni, i bacini, il foglio scritto) e ne disegna la carta:

```bash
S=1337,2024,7,42,99,123456,31415,271828
for m in collinare vero arcipelago; do npx vite-node lab/scripts/idrografia-foglio.ts -- --mondo $m --semi $S --json lab/idrografia/misure/foglio-$m.json > lab/idrografia/misure/foglio-$m.txt; done
npx vite-node lab/scripts/idrografia-foglio.ts -- --mondo vero --tema western --semi $S --json lab/idrografia/misure/foglio-vero-western.json > lab/idrografia/misure/foglio-vero-western.txt
npx vite-node lab/scripts/idrografia-foglio.ts -- --mondo collinare --seme 2024 --foglio 1,0 --foto lab/idrografia/foto   # il foglio a est del primo, coi fiumi che entrano
```

Otto semi per natura, un foglio di 48 × 48 luoghi (dal più piccolo al più grande degli otto):

| | colline | rilievo vero | arcipelago | rilievo vero, premesse della frontiera |
|---|---|---|---|---|
| campione · bacini (cambiano di poco a ogni corsa) | 0,3 s · 15-72 ms | 2,1-2,6 s · 27-69 ms | 2,7-3,9 s · 64-114 ms | 2-2,8 s · 22-67 ms |
| fiumi (celle di fiume) | 48-88 (515-1 084) | 51-103 (348-687) | 40-55 (125-179) | 6-30 (41-258) |
| finiscono in mare · in un lago · al bordo · si seccano | 7-20 · 6-17 · 11-17 · 0 | 19-33 · 1-28 · 7-16 · 0-1 | 38-54 · 0 · 0 · 0 | 4-15 · 0-11 · 2-7 · 0-2 |
| livelli che salgono a valle · fiumi che non arrivano · fronti diversi dai due lati | 0 · 0 · 0 | 0 · 0 · 0 | 0 · 0 · 0 | 0 · 0 · 0 |
| laghi (salati · di pianura; il più largo, celle) | 4-12 (0 · tutti; 16-20) | 8-23 (0-1 · 0; 37-187) | 0 | 4-20 (0-2 · 0; 22-187) |
| cascate (oltre il salto; la più alta, livelli) | 0 | 14-63 (10-56; 12-38) | 13-30 (4-17; 6-48) | 1-12 (0-11; 3-27) |
| delta · letti asciutti | 0-8 · 0 | 1-5 · 0 | 0 · 0 | 0 · 0-2 |
| celle di letto scavato (al più, livelli) | 0 | 0-71 (32) | 4-9 (35) | 0-29 (17) |
| il foglio scritto | 13-26 KB | 12-26 KB | 6-8 KB | 2-12 KB |

In [`foto/`](foto/), `foglio-<natura>[-<tema>]-<seme>[-<i>_<j>].png` (un pixel a casella): i fiumi larghi quanto la portata (più scuri dove
il letto è scavato), le sorgenti (verde), le cascate (rosso oltre il salto, arancio entro), dove un fiume esce dal foglio (viola) o vi entra
(bianco), dove si secca (giallo) e il suo letto asciutto (sabbia), i laghi (celeste; turchese quelli di pianura, bianchi i salati), i rami
dei delta (celeste chiaro). I laghi sono disegnati a celle: la riva vera la fa chi posa il luogo (I2).

## Gli universi nuovi e la rigenerazione (T708, I8)

[ADR-0384](../../docs/adr/0384-la-rigenerazione-dell-idrografia.md), la tabella nel § 8.4 dello
[studio](../../docs/design/idrografia.md#84-le-misure-degli-universi-nuovi-i8). **`lab/scripts/idrografia-nuovi.ts`** fa sul disco, a costo
zero, un universo nuovo per natura (la generazione differita coi modelli locali come coda: la Genesi di un'ambientazione, poi i luoghi a
spirale), e `idrografia.ts --oggi` li misura: nei luoghi col segno l'acqua viene dall'idrografia (R il fiume, P il lago, D il letto
asciutto), guadi e passerelle sono terra che si cammina sopra un fiume che continua, ogni pezzo di fiume dice dove va (`outlets`: il mare,
un lago, dove si secca, il limite del visto, o «senza sbocco»), e i fogli scritti hanno i numeri del § 4.5 (`sheets`):

```bash
npx vite-node lab/scripts/idrografia-nuovi.ts -- --luoghi 121    # idro-colline=medievale, idro-western=western, idro-pirati=pirates in universes/ (circa 3 minuti l'uno)
npx vite-node lab/scripts/idrografia.ts -- --oggi universes/idro-colline universes/idro-western universes/idro-pirati --foto lab/idrografia/foto --json lab/idrografia/misure/nuovi.json > lab/idrografia/misure/nuovi.txt
npm run genera -- <universo> --rigenera idrografia               # i fogli su cui nessun luogo col segno è posato rifatti, quelli che mancano fatti
```

Le carte `foto/oggi-idro-<natura>.png`: come le altre `oggi-`, coi punti verdi dove un fiume nasce e rossi dove un pezzo non ha sbocco
(nessuno).
