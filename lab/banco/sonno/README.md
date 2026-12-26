# Il banco di T830: ciò che uno fa, dove dorme

Che cosa se ne è visto è in [`docs/catture/T830/README.md`](../../../docs/catture/T830/README.md). Niente chiamate ai modelli. Le copie si fanno nel proprio `universes/`, mai si apre l'originale.

```bash
npx vite-node lab/banco/sonno/notte.ts -- universes/orichalcum --a 0,0 --minuti 1.5 --ore evening,night   # in Node: chi dorme, a quanto da una porta, in due su un punto, l'etichetta di ognuno, il costo
node lab/banco/sonno/browser.mjs http://localhost:<n> gente neapolis -25,60 docs/catture/T830 gatto --chi Carota
node lab/banco/sonno/browser.mjs http://localhost:<n> lobby <copia> docs/catture/T830 --minuti 10          # da soli: il titolo, la lobby aperta, l'ingresso
node lab/banco/gente-cammina/prepara.mjs universes/<copia> 9,12 night                                     # una copia di molti (vuole world/players/me.json e world/state.json: si apre una volta da soli)
node lab/banco/sonno/browser.mjs http://localhost:<n> molti <copia> bea docs/catture/T830                 # chi non è il master, dalla lobby al mondo
```

- Nel browser serve il server di sviluppo nel turno `browser` (`npx vite --port <n> --strictPort`). **Una modifica ai sorgenti ricarica la pagina**: mentre un giro è aperto non si tocca `src/`.
- Nella lobby il primo `button.primary` è «Collega OpenRouter», che porta fuori da questa macchina: lo script cerca «Entra nel mondo» dal testo.
- Le forme dei complessi arrivano dopo minuti: chi va a casa prima dorme fuori e rientra quando la casa si vede.
- `notte.ts` misura la porta dal mezzo del vano; il kernel (`doorDistance`) dal suo punto più vicino.
