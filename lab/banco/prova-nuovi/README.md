# Il banco di T743: universi nuovi coi modelli veri

Che cosa se ne è visto è in [`docs/catture/T743/README.md`](../../../docs/catture/T743/README.md). Da Windows; tutto in `lab/out/t743/`, ignorato da git. Le chiamate vanno solo
all'abbonamento della CLI di Claude: niente `--api`, e il generatore sempre con `--via coda`.

```bash
A="powershell -NoProfile -File lab/banco/prova-nuovi/avvia.ps1"                              # un comando staccato: regge più di due ore, il suo registro è lab/out/t743/<nome>.log
$A -Name archivia -Line "node lab/banco/prova-nuovi/archivia.mjs universes/.queue lab/out/t743/coda-neapolis"      # ogni richiesta e ogni risposta della coda, che la coda poi butta
$A -Name servi1 -Line "npx vite-node --script tools/abbonamenti/servi.ts"                    # chi serve la coda; due insieme si dividono le richieste
$A -Name neapolis -Line "npx vite-node --script tools/generazione/genera.ts -- neapolis --tema moderno --via coda --tetto 10"
node lab/banco/prova-nuovi/chiamate.mjs lab/out/t743/coda-neapolis --perche                  # chiamate, tempi, costo e perché le risposte sono tornate indietro
node lab/banco/prova-nuovi/veicoli.mjs lab/out/t743/coda-neapolis universes/neapolis         # quanto è costato ogni mezzo, dal concetto al modello giudicato
npx vite-node lab/banco/prova-nuovi/meccaniche.ts -- <copia> --richieste mercato,pesca        # l'Ingegnere vero su meccaniche nuove, e la prova di T787 (che cosa dimentica)
```

- **Fermarsi fra due passi**: `"tetto": 0` in `universes/.generation/<nome>.json` (poi di nuovo 10 e si rilancia lo stesso comando). Uccidere un servitore a metà di una richiesta la lascia
  «presa» per un'ora: si rinomina il file `.presa.json` in `.richiesta.json`.
- `speso` del progresso conta i punti interi della settimana che passano mentre l'universo si genera, anche quelli di altri task.
