# I binari interi (T828)

`browser.js`: gli aiuti della prova nel browser, sulle copie dei mondi di `T743` clonate in `universes/` con lo stesso nome (mai gli originali). Si copia in
`dist/` e si carica con un tag `<script src>` dalla pagina `http://localhost:<n>/?skip&offline&universo=neapolis`.

- `T828.at(x, y)` porta lì il viandante e compone i luoghi attorno, `T828.down(x, y)` lo mette sul pavimento della galleria più bassa, `T828.look(quarti, distanza, pendenza)` gira la camera.
- La stazione della metropolitana di `neapolis`: banchine a `37,5, -5,5` e di fronte, la curva a `34,5, -16,5`, il cambio di quota dentro la stazione a `36, 10`.
- I tre gradini di `T743`: `neapolis` a `-18, -36` e `90, 36`, `orichalcum` a `72, 108` (in caselle del mondo).
- `T828.pass(corsa, x, y, d)` filma la prima carrozza di una corsa attorno a un punto e ferma il mondo quando ci sta sopra (`T828.still(false)` riparte); `T828.log`: secondi, posto, altezza nel kernel e a schermo.
- `T828.live(minuti)` fa andare il mondo da solo e dice in `T828.lived` quanto ha camminato ognuno, su che cosa, e quanto è stato fermo con una meta lontana.

Che cosa se ne è visto: [`docs/catture/T828/README.md`](../../../docs/catture/T828/README.md). Le prove: `tests/binari-interi.test.ts`.
