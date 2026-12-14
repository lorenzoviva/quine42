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
