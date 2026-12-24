# T775 — cose che restano e azioni di forma da Lua (ADR-0428), 24/12/2026

Da soli, `?skip&offline&universo=t775`, un modulo di prova salvato dalla console e chiamato con `runModule`; la luce del giorno è tenuta nel solo
disegno (`quine.daylight = () => 1`).

1. `1-posati-da-un-modulo.jpg`: un cancello e una cassapanca messi con `world.place` nelle Rovine (`-1,1#p0`, `-1,1#p1`).
2. `2-chiuso-da-lua-nessuno-dentro.jpg`: il viandante stava sulla soglia; `world.form_do(cancello, "close")` lo ha portato 0,375 caselle più in là, libero.
3. `3-dopo-la-ricarica.jpg`: la pagina ricaricata; il cancello è ancora chiuso, la cassapanca al suo posto.

Dal menu («Apri», poi «Chiudi» con il viandante sulla soglia) lo stesso; `world.unplace` toglie la cassapanca, dal mondo e dal piano. Nessun errore in console.
