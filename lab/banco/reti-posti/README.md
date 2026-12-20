# I posti delle sedi nel browser (T731, C9 della catena delle scale)

Data: 2026-12-20 · kernel 0.14.21 (0.14.19 nel branch del task, 0.14.20 dopo T707) · Decisione: [ADR-0399](../../../docs/adr/0399-i-posti-la-segnaletica-e-la-sosta-sui-marciapiedi.md) ·
Dettagli: [`docs/architettura/reti-del-mondo.md`](../../../docs/architettura/reti-del-mondo.md#i-posti-la-segnaletica-la-sosta)

Il «Fatto quando» di T731 chiede un `neapolis` nuovo nel browser con le cabine, i lampioni, i cartelli, i passi carrai e la sosta, i
frame misurati con `misura-frame.mjs` e le schermate.

## L'universo della prova

Nessun universo ha ancora i suoi tipi di rete né i nomi delle vie (li scriverà la Genesi delle reti, C10), quindi l'universo è preparato a
mano, senza chiamate, da [`prepara.mjs`](prepara.mjs) su un clone del `neapolis` della run 4: il mondo nuovo di T730
([`../reti-luoghi/prepara.mjs`](../reti-luoghi/prepara.mjs)), più il viale fra le contrade con la sosta (`net.maestra` a sezione `avenue`),
28 vie delle città e una linea nella riserva dei nomi, e il cartello del seme (`object.sign`) che questa libreria non aveva.

```sh
git clone <…>/beta-run-4/universes/neapolis universes/reti-posti
git -C universes/reti-posti remote remove origin
node lab/banco/reti-posti/prepara.mjs universes/reti-posti --partita single
npx vite-node lab/scripts/reti-posti.ts -- universes/reti-posti --centro -3,0 --raggio 3   # i posti, senza browser
```

[`lab/scripts/reti-posti.ts`](../../scripts/reti-posti.ts) sui 49 luoghi attorno al Centro Storico (14 s): 9556 caselle di sede, 3372 di
marciapiede, 111 cose sui posti: 48 cartelli coi nomi delle vie, 32 lampioni (`prop-neapolis-lamp`, il prop dell'ambientazione), 8 slitte in
sosta (l'unico mezzo di terra della libreria), e l'arredo che la libreria dice del marciapiede (4 pupazzi di neve, 4 botti, 2 juke-box, una
cabina telefonica); **nessuna cosa fuori dal marciapiede**. L'edicola e la panchina (corpo di 0,5) non entrano: lascerebbero meno di un corpo
e mezzo.

## La prova nel browser

`npx vite preview --port 4875` nel turno `browser`, una scheda di Claude in Chrome su `?skip&offline&universo=reti-posti`, il viandante
spostato dalla console (il tappeto, `view.godMode` e `view.distance` per allontanare la camera).

- **I posti come li dice il kernel**: 97 cose sui posti nei luoghi caricati (51 cartelli, 31 lampioni, 5 slitte, i pupazzi, le botti, i
  juke-box, la cabina in -31,5, -74,5), sul bordo dei marciapiedi verso la carreggiata, i cartelli all'angolo interno di ogni incrocio.
- **I cartelli si leggono senza chiamate**: «Leggi» sul cartello di «Via dei Cristallini» dice «Via dei Cristallini» e il consumo dei
  modelli non cambia; agli incroci i cartelli dicono le due vie («Via dei Pescivendoli · Vico Freddo»).
- **Le porte dei complessi**: coi complessi dei lotti già tessuti, cinque luoghi con la sede davanti alle loro porte di strada sgombra (382
  caselle); nessuna cosa sui posti davanti a una porta.
- Errori nella console: nessuno.

| Schermata | Che cosa |
|---|---|
| [`browser/incroci-dall-alto.jpg`](browser/incroci-dall-alto.jpg) | il Cantiere e il Centro Storico dall'alto: le carreggiate d'asfalto, i marciapiedi, i cartelli di legno all'angolo interno di ogni incrocio, i lampioni sul bordo |
| [`browser/lampioni-vicino.jpg`](browser/lampioni-vicino.jpg) | due lampioni accesi sul bordo del marciapiede verso la carreggiata, la casella verso il muro libera, il cartello dell'angolo |
| [`browser/angolo-cartello-lampione.jpg`](browser/angolo-cartello-lampione.jpg) | un angolo: il cartello, il pupazzo di neve della libreria e il lampione in fila sul bordo |
| [`browser/viale-sosta.jpg`](browser/viale-sosta.jpg) | il viale fra le contrade: le slitte (rosse) in sosta lungo il marciapiede, un lampione |

## I frame

`node lab/scripts/misura-frame.mjs 4875 --universo reti-posti --punto -28,-40` (Chrome headless sulla GPU vera, la scena nuova `--punto`
mette il viandante sull'incrocio delle schermate): [`frame.txt`](frame.txt), [`frame.json`](frame.json).

| scena | fps (senza vsync) | GPU mediana · p95 | disegno delle entità | draw call · triangoli |
|---|---|---|---|---|
| la partenza, luogo pieno | 46 | 5,2 · 10,5 ms | 2,1 ms | 212 · 720k |
| l'incrocio coi posti (-28, -40) | 22 | 9,7 · 16,7 ms | 4,0 ms | 157 · 1,2 M |

All'incrocio i worker tessono ancora quattro complessi dei lotti (da 15 a 28 s l'uno) e la scena ha 1,2 milioni di triangoli: il costo è dei
palazzi più che dei posti (un centinaio di cose piccole nei luoghi caricati, 2 ms in più nel disegno delle entità). Nessun confronto con lo
stesso incrocio senza posti: non c'è un interruttore.

## Che cosa non è provato qui

- **I passi carrai**: i complessi di questa libreria non hanno box (nessuna porta `garage` nei complessi tessuti), quindi il cordolo abbassato non si è
  visto; il codice c'è (`complexFronts`) e non ha un test.
- Le regole dei posti scritte da un tipo di rete (qui quelle del kernel, `DEFAULT_SPOTS`); i cartelli delle linee (nessun binario).
- Il multigiocatore (i posti sono entità del mondo come le altre).
