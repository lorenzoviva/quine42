# I canali nel browser (T741, C19 della catena delle scale)

Data: 2026-12-20 · kernel 0.14.23 · Decisione: [ADR-0401](../../../docs/adr/0401-i-canali-la-darsena-i-ponti-alti-nei-nodi-le-banchine.md) ·
Dettagli: [`docs/architettura/reti-del-mondo.md`](../../../docs/architettura/reti-del-mondo.md#i-canali)

Il «Fatto quando» di T741 chiede di navigare un canale con una barca sotto due ponti e di scendere sulla banchina, con le schermate.

## L'universo della prova

[`prepara.ts`](prepara.ts) fa, senza chiamate, il seme sulle colline (seme 1337) nato con l'idrografia, con due tipi di rete come suoi
moduli (il canale prima, poi la strada maestra dei test, che costruisce viadotti e quindi passa il canale sui ponti alti) e una barca (la
barca dei test, `tests/fixtures/barca-prova.xml`: il seme non ha mezzi d'acqua). Dice dove corre il canale della contrada (0, −3) e dove la
maestra lo passa.

```sh
npx vite-node lab/banco/canali/prepara.ts -- universes/canali-colline --seme 1337
```

Nel seme 1337 il canale parte dalla darsena all'angolo (0, −10) (caselle 0, −180), sale a (0, −11) e corre dritto lungo y = −198 fino a
(5, −11), poi a nord verso il fiume; la maestra lo passa sui ponti alti agli angoli (1, −11) e (4, −11) (caselle 18 e 72), l'impalcato al
livello 10 sopra l'acqua al livello 2; e sopra la darsena.

## La prova nel browser

`npm run build` e `npx vite preview --port 4871 --strictPort` nel turno `browser`, una scheda di Claude in Chrome su
`?skip&offline&universo=canali-colline`. Il viandante si sposta dalla console fermando il tappeto (`carpet().active = false` e lo
scostamento, ricentrato ogni decimo di secondo perché i luoghi si carichino attorno a lui); la luce del giorno nel solo disegno
(`daylight = () => 1`).

- La barca messa sul canale a (8, −198), il viandante a bordo al timone (`perform(barca, 'helm')`), la freccia a destra tenuta
  (`input.setHeld`): la barca va a est lungo il canale e passa sotto il primo ponte alto (x 15-21, impalcato a 10); dopo aver girato la
  camera le frecce sono relative alla vista, quindi da x 27 la spinta è data al veicolo dalla console (`thrust` 1, prua a est) fino a
  sotto il secondo ponte (x 72,7, impalcato a 10), mai fermata da un urto.
- Fuori bordo (`perform(barca, 'over')`): il viandante è sulla banchina accanto (la fascia `platform`, i piedi a 0,75 caselle: l'acqua a
  0,5 più `QUAY_RISE`), non nuota. Il messaggio dice «Ti tuffi in acqua.» anche quando il posto più vicino è la banchina (la parola
  dell'azione `over` sull'acqua, di prima).
- Errori nella console: nessuno del gioco (solo messaggi dell'estensione del browser).

| Schermata | Che cosa |
|---|---|
| [`browser/prima-del-ponte.jpg`](browser/prima-del-ponte.jpg) | la barca sul canale col viandante al timone; le banchine ai due lati; la maestra a nord che sale sul ponte alto col parapetto |
| [`browser/sotto-il-primo-ponte.jpg`](browser/sotto-il-primo-ponte.jpg) | sotto il primo ponte alto: l'impalcato tagliato verso la camera, la sua ombra sull'acqua, la barca sotto |
| [`browser/il-canale-e-il-ponte-alle-spalle.jpg`](browser/il-canale-e-il-ponte-alle-spalle.jpg) | la camera girata lungo il canale: l'acqua fra le due banchine, in basso il ponte passato con il parapetto |
| [`browser/sotto-il-secondo-ponte.jpg`](browser/sotto-il-secondo-ponte.jpg) | la barca sotto il secondo ponte alto, l'impalcato che attraversa il canale |
| [`browser/sulla-banchina.jpg`](browser/sulla-banchina.jpg) | il viandante sceso sulla banchina accanto alla barca, il secondo ponte dietro |
| [`browser/la-darsena.jpg`](browser/la-darsena.jpg) | attorno alla darsena all'angolo (0, −10), con la camera ancora girata: l'acqua in basso, la banchina e l'impalcato della maestra che le passa sopra (si legge male: i numeri sono nei test) |

## Che cosa non si è visto

- La darsena intera dall'alto: la schermata la mostra di sbieco; la forma (acqua 8 × 8, banchina attorno) la provano i test.
- Le bitte: il mondo della prova non ha cose fatte per `canal.bollard`, quindi i posti restano vuoti; i test li contano.
- In molti: niente di nuovo va sul filo (la sede del luogo si ricava dalla firma), non provato in due schede.
