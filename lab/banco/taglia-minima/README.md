# La taglia minima abitabile: le misure (T700)

Lo studio è [`docs/design/taglia-minima-abitabile.md`](../../../docs/design/taglia-minima-abitabile.md), le domande
[`docs/pipeline/domande/T700.md`](../../../docs/pipeline/domande/T700.md). Qui le uscite della misura, offline e senza chiamate, sulle copie della run 4
(`worktrees/beta-run-4/universes/`, clonate nel worktree, kernel 0.13.50).

- [`misure.md`](misure.md): l'uscita intera di `lab/scripts/taglia-minima.ts` sui sei universi, raggio 3, sei semi per le masse dei complessi, con
  la taratura in testa: per ogni lotto il programma che indossa al seme del lotto, per ogni voce `structure` e `building` della libreria il seme 1,
  per ogni massa dei complessi gli edifici in vani.
- `foto/`: alla scala del mondo (80 pixel a casella), la persona generica, l'edificio davanti e di lato, e **la pianta del piano terra**: le linee
  sono le caselle (dal centro del modello, come il lotto lo posa), in verde chiaro il pavimento dove un corpo cammina raggiunto dalla porta, in verde
  grigio il pavimento coperto che la porta non raggiunge, in scuro i muri all'altezza del corpo. `<universo>-<voce>.png` per le voci sotto la soglia e
  le case comuni; `<universo>-a-confronto.png`: la persona, la Media più piccola che il mondo indossa entro 3 luoghi, la casa comune di un lotto
  piccolo, quella di un lotto grande e una Grande, davanti, alla stessa scala; `thalassa-struttura-una-colonna-votiva-di-corallo-.png`, il
  riferimento dell'autore (fuori circa 4 caselle, dentro 5,6 caselle² coi muri spessi quasi una casella).
- [`complessi-t721.md`](complessi-t721.md): i complessi prima e dopo T721 (TM5, ADR-0380: gli edifici senza 2 × 2 vani coperti a terra fusi
  col vicino, gli annessi di un vano, le terrazze), su `neapolis`, `aurora` e `orichalcum` a 12 semi; le schermate nel gioco in `complessi-t721/`.
- `browser/`: le schermate nel gioco (una Media accanto al viandante e a una casa comune, in aurora e in thalassa), dalla preview della build del
  worktree.

## Come si rifà

```bash
R4=../beta-run-4/universes   # da un worktree della pipeline (dal checkout principale: .claude/worktrees/beta-run-4/universes)
for u in neapolis orichalcum sidera astra thalassa aurora; do git clone $R4/$u universes/$u; done   # universes/ è ignorato da git
npx vite-node lab/scripts/taglia-minima.ts -- universes/{neapolis,orichalcum,sidera,astra,thalassa,aurora} --raggio 3 --semi 6 --taratura \
  --foto lab/banco/taglia-minima/foto --anche struttura-una-colonna-votiva-di-corallo- --json lab/out/t700-misure.json > lab/banco/taglia-minima/misure.md
```

Circa 9 minuti (neapolis tre, coi suoi complessi). Non scrive negli universi.
