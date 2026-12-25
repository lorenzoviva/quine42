# D/npm-test — `npm test` nei worktree dei task parte col vitest sbagliato

Stato: chiusa (25/12/2026, autore: A, approvando `T812` dalla pagina). `T812` è su `hydrogen` dalle 18:32 del 25/12; vale dal riavvio della pipeline.

Contesto: i worktree dei task hanno `node_modules` come collegamento a quello di `step8.2A-lab3d`, che dal 27/11 non ha la cartella `.bin`. `npm test`
allora prende il vitest 2.1.4 di `H:\projects\rune\node_modules` e si ferma subito, senza eseguire nessun test. Il README della pipeline (regole 7 e 8) dice
ancora `npm test`: ogni agente ci sbatte, se ne accorge e lancia a mano `node node_modules/vitest/vitest.mjs run` (visto ancora il 24/12 in `T772` e `T785`).
Il rischio è un task che si crede provato e non lo è.

**Misurato il 25/12, il difetto è più largo:** senza `.bin` anche `npm run build` e `npx vite preview` prendono i programmi di `H:\projects\rune`: Vite 5.4.10 invece
di 7.3.7, vite-node 2.1.4 invece di 5.3.0 (`tsc` è lo stesso). Le verifiche nel browser girano quindi su build di Vite 5, mentre l'immagine per chi ospita usa Vite 7.
Le tre righe di `package.json` non bastano più: il consiglio A è ora che la pipeline rifaccia da sé la cartella `.bin` quando manca, a ogni avvio e a ogni worktree nuovo.

1. **Come si corregge?**
   - A (consiglio, dal 25/12): la pipeline rifà da sé `.bin` quando manca (`T812`). Tutti i comandi usano le versioni del progetto, e non si perde alla prossima installazione.
   - A di prima: in `package.json` gli script `test`, `test:watch` e `test:sicurezza` lanciano il vitest del progetto (`node node_modules/vitest/vitest.mjs …`).
     Tre righe, valgono in ogni worktree e nel repository principale, e `npm test` resta il comando ufficiale.
   - B: rifare la cartella `.bin` nel `node_modules` di `step8.2A-lab3d`. Nessuna riga di codice, ma si perde alla prossima installazione fatta a mano.
   - C: lasciare com'è e scrivere il comando lungo nel README.

Se la risposta è A prima del lancio di `T798`, entra lì (tocca già `package.json`); dopo, è un task piccolo suo.

**Aggiunta del 24/12, da fare nello stesso task se la risposta è A:** `usageLimit` (`tools/pipeline/pipeline.mjs`) non legge «Resets in 2h15m20s», come lo dice
`agy`, e segna un'ora di ripiego: per `T791` e `T781` il diario ha scritto «riprendo dopo» le 14:57 e il reset vero era alle 16:13. La ripresa non sbaglia,
perché `fitsOn` guarda anche i contatori; sbaglierebbe solo se i contatori non si leggessero. Poche righe e un caso in `tests/pipeline.test.ts`; è codice
della pipeline, quindi vale dal riavvio dopo.
