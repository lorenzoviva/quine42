# ADR-0420 — Il seme che non segue più: l'elenco, «Riprendi dal seme», il guasto di un modulo di base

Data: 2026-12-24 · Stato: accettato · Riferimenti: ADR-0021 (i due repository), ADR-0211 (gli ambienti restano dell'universo), ADR-0355 (l'epoca del tema), ADR-0172 (le carte guaste, il precedente per la forma), ADR-0415 (prima nel seme, poi nel kernel), studio `docs/design/confine-kernel-universo.md` § 1.6, T772

## Contesto

`upgradeFromSeed` è una fusione a tre vie in cui l'universo vince: un file del seme riscritto o cancellato non riceve più le correzioni, e nessuno
lo sa. Con la norma di ADR-0415 sempre più logica sta nel seme: un universo può perderne un pezzo, o tenerne uno guasto, e il mondo si comporta
solo in modo strano. Inoltre a ogni caricamento `seed.json` prendeva le impronte del seme di oggi per tutti i file: che un file riscritto fosse
rimasto indietro si vedeva solo nel caricamento che portava la correzione, poi mai più. E sei moduli su cui il kernel conta (i tre set `bricks.*`,
`world.nets`, `world.precincts`, `world.delves`) avevano `origin: 'seme'`, un valore che nessuno leggeva.

## Decisione

1. **`seed.json` ricorda da dove un file riscritto è partito**: l'impronta di un file che l'universo ha riscritto resta quella del seme che aveva
   preso, finché il file e il seme non dicono lo stesso. Per la fusione non cambia niente (il file è diverso dall'una e dall'altra).
2. **`seedDrift`** (`src/kernel/seeddrift.ts`), pura, dalle impronte: i file `rewritten`, quelli `behind` (riscritti, e il seme li ha cambiati da
   allora), quelli `deleted`. `lab/scripts/confine-seme.ts` è il rapporto: conta per conto suo, dice se le liste sono le stesse, e di ogni file
   rimasto indietro se si può riprendere o perché no.
3. **«Riprendi dal seme»**, un file per volta, con un commit del kernel (`Kernel.takeFromSeed`): **solo il master** (regola 8b), controllato nel
   server e nel kernel; in molti il messaggio `seed` porta solo il percorso, il seme è quello del processo del mondo. Il file torna quello del
   seme e da lì lo segue. Un modulo che non c'è più torna intero; un programma riprende la sua voce in `models/index.json`; un manifest tiene
   `appearance` e le voci che ha solo il mondo (rune, incantesimi). Se il mondo si romperebbe, resta com'era. L'elenco sta nella Direzione, sotto
   il tavolo della situazione, e nella console (Universo).
4. **Ciò che dice quale mondo è non si riprende** (`heldFromSeed`, col motivo accanto alla riga): `universe.json`, `models/index.json`, `world/`,
   il tema, i manifest da cui si derivano i luoghi (terreni, ambienti, set, impianti, ipogei, reti; ADR-0211) finché ci sono, e i moduli
   d'esempio che la Genesi toglie.
5. **Un modulo di base è un modulo del seme senza `origin`**; nel seme l'unico `origin` è `esempio`, e un test lo tiene (i tipi e i prefissi su cui
   il kernel conta). I sei moduli con `origin: 'seme'` lo perdono.
6. **Il guasto `seed:<modulo>`**: un modulo di base che manca o non si carica ha un guasto col suo nome, il motivo e il rimedio. Non trattiene nessun
   commit (il codice che non si carica ha già il guasto che lo fa). Non in un universo di un altro contratto, non sul banco, e su uno specchio
   solo in quello del master.

## Conseguenze

- Un universo aperto da un kernel di prima ha già perso le impronte vecchie: ciò che ha riscritto si vede, ma `behind` conta solo dai cambi del
  seme venuti dopo.
- Sulle sei copie della run 4 ciò che è rimasto indietro (2-3 file per universo) è tutto del mondo: niente di quello si riprende, e le fusioni del
  kernel (`mergeEntries`, `mergePlans`, `upgradeModels`) ne portano già le voci nuove. La ripresa serve a ciò che verrà: la logica nel seme.
- Confine: K1 (chi può) e K4 (la fusione col seme). A Lua non arriva niente di nuovo; il contratto non cambia, sale solo la `Z`.
- Niente di nuovo esce a un giocatore: `seed.json` non è in nessun elenco di `src/session/files.ts` (regola 8f).

## Alternative scartate

- **Riprendere tutto in un colpo**: riscriverebbe terreni, ambienti e storia col mondo d'esempio. Per ripartire c'è già «Riparti dal seme».
- **Fondere i cambi del seme dentro un file Lua riscritto**: una fusione a tre vie sul codice vuole la versione di partenza, e un esito che nessuno
  ha provato.
