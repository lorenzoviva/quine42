# Il banco di T819: chi abita dove

Che cosa se ne è visto è in [`docs/catture/T819/README.md`](../../../docs/catture/T819/README.md). Niente chiamate ai modelli veri. I tre mondi di T743 si clonano nel proprio `universes/`, mai si apre l'originale:

```bash
git clone H:/projects/rune/.claude/worktrees/mondi-t743/universes/neapolis universes/neapolis       # lo stesso per orichalcum e aurora
cp H:/projects/rune/.claude/worktrees/mondi-t743/universes/.generation/neapolis.json universes/.generation/
node lab/banco/prova-nuovi/ricomponi.mjs universes/neapolis                                          # toglie i luoghi, la gente torna nella riserva
npx vite-node lab/banco/abitanti/componi.ts -- universes/neapolis --prova                            # li ricompone col kernel di oggi e dice case, famiglie, chi manca (non scrive)
npx vite-node lab/banco/abitanti/componi.ts -- universes/neapolis --gente                            # lo stesso, scritto nella copia, con la gente che manca chiesta ai modelli locali
npx vite-node lab/banco/abitanti/componi.ts -- universes/densa --riserva 70 --lato 3 --case 1 --famiglie 16 --vicine 900   # molta più gente, per misurare quanto costa
npx vite-node lab/banco/gente-cammina/gente.ts -- universes/densa --a 3,0 --minuti 2                 # il passo da soli
npx vite-node lab/banco/gente-cammina/filo.ts -- universes/densa --a 3,0 --minuti 2                  # il passo del server e i byte
node lab/banco/abitanti/browser.mjs http://localhost:<porta> neapolis 50,24 <cartella> dopo [--foto] [--telefono]   # Chrome headless con la GPU, sulla preview nel suo turno
```

- `--lato 3` (7 × 7 luoghi) è mezzo minuto; `--lato 4` cinque, perché i luoghi d'angolo tessono i complessi nello stesso processo.
- La copia si svuota di nuovo (`git reset --hard` al commit di `ricomponi.mjs`) prima di provare un'altra regola: chi è già posato resta.
- I fotogrammi si confrontano solo a macchina libera e uno dopo l'altro: con un'altra suite che gira si dimezzano da soli.
- Il confronto con prima: `git archive <commit>` in `.pipeline/base` (ignorata da git, dal typecheck e dalla suite se si toglie prima), `vite build` e `vite preview` da lì, con la sua `universes/`.
