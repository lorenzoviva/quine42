# T815 — la scheda «Generatore» vista a schermo, 26/12/2026

«Prima» è il codice di `T814`: la pagina viva (`127.0.0.1:4242`) per 1 e 2, la stessa pagina su una cartella finta per le altre. «Dopo» è quello
di `T815`: per 1 e 2 su una copia della cartella viva, per le altre sul generatore finto di `lab/banco/generatore/finto.mjs`.

| | Prima | Dopo |
|---|---|---|
| 1 `errore-falso` | la scheda dice «errore» in permanenza per i crediti API finiti a novembre, che sull'abbonamento non contano, e «servitore fermo» è rosso a generatore fermo | «fermo», nessun errore aperto, il servitore in grigio; la lista ha il suo riassunto |
| 2 `storia` | esecuzioni senza esito, una di «0s» finita con 8 passi, «ripresa (altro)», durate corte | ognuna col suo esito, com'è nel diario |
| 3 `finestra-5-ore` | «Nessuna ripartenza programmata nota» e «errore» accanto a «Adesso» | riparte alle 03:30, «fermo»; l'errore aperto resta nell'etichetta e nella lista sotto |
| 4 `registri` | il clic apre i registri 2 500 pixel più su, fuori vista, e la riga scende di 335 | i registri in fondo alla finestra, la riga non si muove |
| 5 `rete-utc` | «prossimo controllo il 2026-12-26T01:03:47.553Z» | l'ora del PC, 02:08:57 |
| 6 `stretta` | a 480 pixel le schede escono dal bordo (la pagina è larga 757) | vanno a capo, niente esce; a destra coi registri aperti |

`scheda-in-corso.jpg` e `scheda-storia.jpg`: la scheda finita, con una generazione al terzo tentativo di un passo, e la storia con la ripresa dopo la
finestra delle 5 ore.
