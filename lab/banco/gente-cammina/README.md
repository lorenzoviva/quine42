# Il banco di T807: la gente che cammina

Che cosa se ne è visto è in [`docs/catture/T807/README.md`](../../../docs/catture/T807/README.md). Niente chiamate ai modelli. Le copie si clonano nel proprio `universes/`, mai si apre l'originale:

```bash
git clone H:/projects/rune/.claude/worktrees/beta-run-4/universes/aurora universes/aurora      # lo stesso per le altre cinque
npx vite-node lab/banco/gente-cammina/gente.ts -- universes/aurora --a 0,0 --minuti 10          # dieci minuti di mondo in Node: chi arriva, chi resta fermo, chi è in un muro, il costo di un tick
npx vite-node lab/banco/gente-cammina/case.ts -- universes/aurora --r 0.22                      # le case attorno: in quante la gente entra, camminando
npx vite-node lab/banco/gente-cammina/filo.ts -- universes/neapolis --minuti 10                 # in molti: i byte al secondo e il tick del server
npx vite-node lab/banco/gente-cammina/via.ts -- <copia> --da x,y --verso x,y --r 0.22           # una via, passo per passo, e il terreno attorno alla meta
npx vite-node lab/banco/gente-cammina/casa.ts -- <copia> --casa "0,0#s2"                        # una casa a un ottavo di casella, come la trova un corpo
npx vite-node lab/banco/gente-cammina/entra.ts -- <copia>                                       # da quali porte un corpo passa, dritto nel mezzo
```

- `gente.ts` ha `--chi "nome"` (la camminata di uno, secondo per secondo) e `--uscita file.json`. Le copie si leggono soltanto: `mondo.ts` legge i luoghi da `maps/` e non scrive niente. Le forme si tengono
  accanto a quelle dei test; la prima volta un complesso è un minuto.
- **Il confronto con prima**: `git archive 5441652a src universe server site tools lab/scripts package.json vite.config.ts tsconfig.json | tar -x -C lab/out/prima`, questa cartella copiata lì dentro, i comandi lanciati da
  quella cartella con `node ../../../node_modules/vite-node/dist/cli.mjs --root . …`. Alternati e a macchina libera, stesso punto e stessi luoghi (la prima riga li dice). Poi si cancella: entra nel typecheck.
- `../verifica-t803/passo.ts` e `addosso.ts` dicono di ogni mestiere delle sei copie se fa un passo e di ogni individuo se porta i capi scelti.

**Nel browser** (il server di sviluppo nel turno `browser`: `vite --port <n> --strictPort`), dalla console della pagina `http://localhost:<n>/?skip&offline&universo=aurora`:

```js
const load = (src) => new Promise((r) => { const s = document.createElement('script'); s.src = src; s.onload = r; document.head.append(s); });
await load('/lab/banco/verifica-t803/browser.js'); await load('/lab/banco/gente-cammina/browser.js');
T803.keep(); T803.go(6, 18); await T807.meet();       // le persone attorno hanno un nome, come se si fossero incontrate
T807.phase('night'); await T807.catchAt('Agnese', 20); // si ferma il mondo quando è sulla porta; T807.freeze(false) riparte
T807.record(20); T807.judge();                         // quanto ha camminato ognuno, il passo più lungo, gli scatti
```

**In due pagine** (due Chrome headless: le schede in secondo piano si fermano), con le schede normali chiuse:

```bash
node lab/banco/gente-cammina/prepara.mjs universes/<copia> 9,10 night                            # una copia col suo nome: i due viandanti, l'ora un minuto prima della fase
node lab/banco/gente-cammina/molti.mjs http://localhost:<n> <copia> lab/out/<cartella>           # distanze, scatti, errori, foto; `--corsa` per i cavalli dell'ippodromo
```

I luoghi già visti si cercano col nome dell'universo: `prepara.mjs` rinomina i file di `maps/`. Per la corsa serve una copia in cui l'ippodromo è già legato (`world/precincts.json`): si apre una volta da soli e
si copia, poi `prepara.mjs` coi due al centro della pista. Un mondo di molti resta aperto cinque minuti dopo l'ultimo: prima di prepararlo di nuovo si aspetta, o si ferma il server.
