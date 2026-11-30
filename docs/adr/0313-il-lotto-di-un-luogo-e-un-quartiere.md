# ADR-0313 — Il lotto di un luogo è un quartiere: almeno due edifici, la torre a sé

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T615 (D1 di T596, B: l'autore il 29/11, «le masse di neapolis erano più interessanti per la generazione con le tipologie»)
- **Estende**: ADR-0299 (le masse scritte dall'Architetto, le premesse), ADR-0297 (masse e tipologie nel modulo)

## Contesto

Nella prova pagata (T596) le masse dell'Architetto per `neapolis` e `orichalcum` hanno posato un edificio solo sul lotto di un luogo, e l'Artista
ha dato 5 a sette complessi su tredici: «una casa sola su un lotto vuoto, non un quartiere». Le premesse del seme lo permettevano. Anche il seme
di `neapolis` lo faceva: il lotto delle insulae di T543 posava un palazzo solo tutt'attorno al cortile su un seme su quattro (6 su 24), la
villetta sempre da sola. L'autore preferisce ciò che posava la prova delle tipologie (T593, `lab/strutture-modulari/tipologie/foto`): più
palazzi accostati, di forme e altezze diverse.

## Decisione

1. **Le premesse di `neapolis` vogliono almeno due edifici** sul lotto di un luogo e sul blocco (`premises.buildings.min` 2 nel modulo
   `bricks.neapolis`): le tiene ogni massa del modulo, quelle del seme e quelle che l'Architetto scrive, misurate sui sei semi del collaudo.
2. **La torre è una massa a sé** (`massings[].landmark: true`): per lei non vale il limite del modulo sul numero degli edifici, solo il suo
   (`buildings.max` 1). Lo dice solo il seme: l'Architetto non lo può dire (il kernel compone la sua massa), così una massa del Concilio tiene
   sempre il limite del modulo. Il validatore accetta solo `true`.
3. **Il seme**: nel programma delle insulae (`tools/bricks/massings.ts`, `neapolisXml`) una coppia di semi di altezze diverse, uno accanto
   all'altro, prima dei semi di T543: almeno due palazzi su ogni lotto, il resto della massa di T543 com'era (media 2,8 → 4 edifici sul lotto, su
   24 semi). La villetta sta in un angolo del suo giardino, con uno o due annessi di un piano lungo la strada (il garage, lo studio), tre edifici.
4. **Il prompt dell'Architetto** (`prompts/agents/sculptor/massing.md`) dice che l'Artista guarda il lotto come un piccolo quartiere e dà un voto
   basso a una casa sola su un lotto vuoto: più edifici, di forme e altezze diverse. La massa dei modelli locali (`sampleMassing`) posa due o tre
   case negli angoli del lotto, così regge anche le premesse nuove.
5. **Un tassello di più vani sta in un edificio solo** (`cellMasks`, `src/kernel/brickfabric.ts`): le maschere guardavano solo le facce
   esterne di un vano, e un tassello di più vani a cavallo di un muro di confine apriva un edificio sull'altro coi suoi lati interni. Il seme
   nuovo ha dato al blocco di `neapolis` al seme 1 stanze di due edifici accostate (il controllo `crossings` di `tests/complex.test.ts`, che col
   modulo di prima le trovava ai semi 2, 4, 5 e 6, non al seme 1 che il test usa); con questa regola i semi 1, 2, 3 e 6 sono puliti.

## Conseguenze

- Il collaudo di una massa dell'Architetto per `neapolis` scarta una casa sola, col motivo («edifici 1 al seme …, la premessa almeno 2»).
- Le masse di `aurora` e dello steampunk non cambiano qui (lo steampunk ha il suo task, T616, che usa lo stesso campo); la regola 5 vale per
  ogni set e cambia il tessuto dei complessi a parità di seme.
- Il controllo `crossings` trova ancora stanze di due edifici accostate su qualche seme (il blocco di `neapolis` ai semi 4 e 5, il lotto al 4),
  fra tasselli di un vano: se lì c'è un passaggio o solo due muri non è provato; da guardare in un task suo.
- Kernel 0.13.1 (scritto a 0.12.18, integrato dopo il contratto 0.13 di ADR-0310): un campo facoltativo in più nelle masse, i manifest di prima restano buoni.
- Le misure e le foto prima/dopo: `lab/strutture-modulari/neapolis-lotto/` (`lab/scripts/strutture-neapolis-lotto.ts`).
