# Il banco degli ornamenti delle case (T836, ADR-0459)

I mondi di `T743` si leggono soltanto (`mondi-t743/universes`); le risposte e i programmi vanno in `lab/out/ornamenti/`, che non è nel repository.

- `npm run abbonamento -- --coda lab/out/coda-ornamenti` serve la coda dall'abbonamento, in un'altra shell (mai le API). È in serie: due case insieme non vanno più in fretta.
- `prova.ts -- elenchi [mondo…]`: l'elenco di un mondo, col compito del gioco (`library.props`) → `<mondo>.json`. Una chiamata, mezzo minuto.
- `prova.ts -- case [--solo orichalcum] [--giri prima,dopo]`: le sei case, senza segni e coi segni; ciò che è già in `lab/out/ornamenti/` non si rifà. Da quattro a dieci minuti l'una.
- `prova.ts -- confronto`: le due tavole di una casa insieme, alla cieca → `confronto.json`.
- `prova.ts -- foto`: nessuna chiamata; le foto in `docs/catture/T836/` e la tabella.

Le parti (`part-chimney`, `part-pipe`, `part-clock`) si riscrivono con `node lab/banco/taglie/parti.mjs`; riscrive anche `part-wheel.xml`, che nel seme è stata poi cambiata a mano: rimetterla com'era. Da
sole si fotografano con `npx vite-node lab/scripts/mjx-render.ts -- universe/models/part-pipe.xml`.
