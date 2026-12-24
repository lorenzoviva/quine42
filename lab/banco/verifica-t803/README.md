# Il banco di T803: la gente, i bivi, la corsa, due schede

Che cosa se ne è visto è in [`docs/catture/T803/README.md`](../../../docs/catture/T803/README.md). Niente chiamate ai modelli. Le copie si fanno nel proprio `universes/`, mai si apre l'originale:

```bash
git clone H:/projects/rune/.claude/worktrees/beta-run-4/universes/aurora universes/aurora     # lo stesso per neapolis; per molti in universes/aurora-molti
npx vite-node lab/banco/verifica-t803/addosso.ts -- <copia> <uscita.json>    # ciò che ognuno ha addosso, accanto a ciò che la scelta gli dà
npx vite-node lab/banco/verifica-t803/passo.ts -- <copia>                    # se la gente può fare un passo, da solida e da non solida
npx vite-node lab/banco/verifica-t803/prepara.ts -- universes/aurora-molti " -261,-189"   # i due viandanti all'ippodromo e la leva che posa e chiude un cancello
node lab/banco/verifica-t803/corsa.mjs http://localhost:<porta> <cartella>   # la stessa corsa in due Chrome headless: distanze, scatti, foto
```

- Per il confronto con prima di T791: `git archive 11bb3ccd src universe tests server site tools lab/scripts package.json vite.config.ts tsconfig.json | tar -x -C lab/out/prima`, i due script copiati
  lì dentro e lanciati da quella cartella con `--root .` (`node ../../../node_modules/vite-node/dist/cli.mjs --root . …`); poi si cancella, entra nel typecheck.
- `aurora-molti` è la copia con `game.mode: "multiplayer"`, `game.master: "me"` e il suo nome in `universe.json`. L'ippodromo lo lega la prima apertura (`world/precincts.json`): si apre una volta, si ferma
  il server, si dà a `prepara.ts` il centro dei suoi 3 × 3 luoghi. In molti serve il server di sviluppo (`vite`, non `vite preview`).
- Nella pagina gli aiuti di `browser.js` (`<script src="/lab/banco/verifica-t803/browser.js">` dal server di sviluppo): `T803.keep()`, `go(x, y)` (da soli), `people()`, `tour(luoghi, registrazione)`,
  `runners()`, `record(s)` e `judge()`, `faults()`. Da soli una corsa comincia a ogni fase del giorno: `quine.time = 600 * n + 3`. Una persona dello stesso mestiere sta in un luogo solo alla
  volta (`NPC_CAP`): saltando da un luogo all'altro qualcuno manca, e non è un difetto.
