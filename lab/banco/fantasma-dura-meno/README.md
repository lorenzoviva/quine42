# Il fantasma dura meno, e una cosa non entra nella casa accanto (T676b, ADR-0371)

Verifica nel browser del 15/12, offline (`?skip&offline`), su due copie di orichalcum della run 4 al tag `prima-della-run-4`
(`git clone …/beta-run-4/universes/orichalcum` in `universes/`, ramo `prova` sul tag): «prima» con la dist della run 4 (kernel 0.13.38 sul
disco, `vite preview --outDir ../beta-run-4/dist`), «dopo» con la dist di questo task (kernel 0.13.53).

| | prima | dopo |
|---|---|---|
| La pompa di ghisa (`-1,0#o2`) | a (-1,5; 0,5), la Casetta del seme mezza dentro la casa comune Grande di (-3,5; 3,5), che sborda dal lotto di 5 × 5 fino a y = 0,375: `prima-pompa-casetta-casa-tagliata.jpg` (la casa tagliata dalla camera, la Casetta accanto al viandante), `prima-pompa-dentro-la-casa.jpg` (la casa intera, la Casetta sparita sotto il tetto) | a (-10,5; 0,5), fuori da ogni impronta, il fantasma ciano delle sue misure (il suo modello al tag non c'era, ADR-0366): `dopo-pompa-fuori-dalla-casa.jpg`. Anche il mastello (`-1,0#o3`) da (-0,5; 3,5), dentro la stessa casa, a (-10,5; 1,5) |
| «una casa di ringhiera a tre piani» Enorme, luogo (0,3) | composta nella run, il generico del seme finché lo Scultore non lavorava | composta offline allo stesso modo (taglia `huge`), vestita subito dalla copia della sua Grande: il commit `scultore: … lo stesso programma di un'altra taglia` della copia, il palazzo di mattoni in `dopo-casa-di-ringhiera-enorme-vestita.jpg` |

Il luogo (-1,0) era già pianificato al tag: lo stesso piano, posato di nuovo dal kernel nuovo, mette le cose fuori dall'impronta (la posa è
dal piano e dalle classi, mai dalla libreria).
