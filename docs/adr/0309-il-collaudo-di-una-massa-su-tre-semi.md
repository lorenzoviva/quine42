# ADR-0309 — Il collaudo di una massa su tre semi, e il seme seguente nel mondo

- **Stato**: accettato
- **Data**: 2026-11-30
- **Task**: T617 (D2 A di D/T596: «il collaudo tesse tre semi, e il mondo, dove un seme non si tesse, prende il seme seguente che si tesse»)
- **Estende**: ADR-0301 (le masse del Concilio e il loro collaudo), ADR-0297 (il complesso nel gioco, il seme seguente di D8 A di T568),
  ADR-0055 (i semi condivisi), ADR-0130 (le mancanze)

## Contesto

Nella prova pagata (T596) due semi su tre della massa delle officine di `orichalcum` non si tessevano, in nessuno dei quattro tentativi di
`buildComplex` (il seme e i tre seguenti, `seed + 1000·k`): «le condizioni iniziali sono contraddittorie». Il collaudo (`proveMassing`) tesseva
solo il seme 1, che si tesseva, e la massa era entrata. Nel mondo, a quei semi, la forma falliva: il lotto restava con la struttura generica e
nessuno lo sapeva.

Misurata di nuovo sul modulo del seme, quella massa si tesse a un seme su dieci circa; ogni massa del seme si tesse invece a tutti e sei i
semi delle premesse, ognuno da sé. Un'onda che rifiuta rifiuta subito (~0,2 s): ritentare costa poco.

## Decisione

1. **Il collaudo tesse tre semi** (`MASSING_WEAVE_SEEDS = [1, 2, 3]`, `src/kernel/massing.ts`): l'onda di ognuno si chiude da sé, mai al
   seme seguente (`buildComplex` con `retries: 0`); il cammino raggiunge ogni stanza del pian terreno al seme o a uno dei due seguenti, come
   prima (D8 A). Una massa che uno dei tre non tesse è **fragile** e torna all'Architetto con il seme e il motivo («la massa è fragile: regge a
   1 semi su 3», poi `seme 2: l'onda non si chiude (…)`). Il prompt dell'Architetto lo dice. Le premesse restano misurate sui sei semi.
2. **Nel mondo il seme seguente**: dove il seme di un luogo non si tesse, `buildComplex` prova i seguenti (`nextComplexSeed(seed, k) =
   seed + 1000·k`, per conto, mai per orologio: lo stesso per tutti, `#semi`) fino a otto in tutto (`COMPLEX_RETRIES = 7`, erano quattro),
   dentro `COMPLEX_TIME`.
3. **Ciò che l'orologio decide non si tiene**: se un seme prima di quello preso è caduto per il tempo (un'onda fuori tempo, i semi oltre
   `COMPLEX_TIME`), un'altra macchina potrebbe prenderne un altro: il complesso dice `late` e la sua forma è una mezza forma (`finished`
   falso, ADR-0108), che va a chi l'ha chiesta e non resta in cache.
4. **Poi la mancanza**: un complesso che nessuno degli otto semi tesse fa fallire la forma (il lotto tiene la struttura generica, regola 7) e il
   kernel scrive la mancanza della massa (`Kernel.complexFailed` da `formFailed`: «il complesso «<concetto>» (<massa>)», lo Scultore,
   `genesis.massing`, `fault`, il seme e il motivo), anche da uno specchio, che la manda al suo mondo.
5. `COMPLEX_VERSION` sale a 3: un luogo che coi quattro semi di prima teneva il migliore coi suoi problemi può prenderne ora uno che regge.

## Conseguenze

- Le masse fragili non entrano più; una massa che entra si tesse ai tre semi da sé, e nel mondo un seme raro che rifiuta ha altri sette semi.
- Il collaudo costa due tessiture in più per massa (1-6 s, il blocco più del lotto), solo quando le premesse reggono.
- Kernel 0.12.20: gli universi della stessa `0.12` restano buoni (i semi che si tessevano danno lo stesso complesso).
- Non è provato con l'Architetto vero (solo i modelli locali e la massa della prova pagata, riletta dal modulo del seme).
- Test: `tests/complessi-semi.test.ts`.
