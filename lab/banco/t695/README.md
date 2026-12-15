# T695 — la piazzola di Brina è piana

La prova nel browser (15/12/2026, kernel 0.13.53): una copia di `astra` (da `beta-run-4`, commit `39a5100`), la build servita da
`vite preview`, poi

```
node lab/scripts/misura-frame.mjs <porta> --viaggio astra --rotte 1,2 --foto lab/banco/t695/browser
```

| viaggio | durata | a bordo | globo visibile |
|---|---|---|---|
| orbita → Ocra Bassa (fascia 1) | 22,1 s | 100 % | 43 % |
| Ocra Bassa → Brina (fascia 2) | 17,8 s | 100 % | 99 % |

Prima (T684, 6/12/2026) il secondo viaggio perdeva il viandante a metà: la casella della prua stava un livello (0,25) sopra il centro della
piazzola, chi era a bordo vi finiva sopra il ponte, non era più a bordo e perdeva il timone, e la discesa sul globo si fermava.

- `browser/discesa-2-fascia-2.png`: tre quarti della discesa su Brina, il viandante al timone della capsula.
- `browser/arrivo-2-fascia-2.png`: l'arrivo sulla piazzola di Brina, la capsula sulla neve col viandante a bordo.

I livelli attorno alla piazzola di Brina (in caselle; righe da −1 a 3 dalla prua, colonne da −1 a 3; la riga e la colonna −1 sono dei luoghi accanto, la piazzola sono le colonne 0-2 dalla riga 0), prima e dopo:

```
prima                           dopo
1.25 1.25 1.25 1    1           1.25 1.25 1.25 1    1
1.25 1.25 1.25 1    1           1.25 1    1    1    1
1.25 1.25 1.25 1    1           1.25 1    1    1    1
1.25 1.25 1    1    1           1.25 1    1    1    1
1    1    1    1    1           1    1    1    1    1
```
