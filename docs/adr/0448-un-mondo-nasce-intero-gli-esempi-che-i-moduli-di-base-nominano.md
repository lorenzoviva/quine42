# ADR-0448 — Un mondo nasce intero: gli esempi che i moduli di base nominano restano, le reti che un'ambientazione ha sempre

Data: 2026-12-26 · Stato: accettato · Riferimenti: ADR-0423 (il seme che non segue più, i moduli di base), ADR-0402 e ADR-0432 (gli impianti e il loro servizio), ADR-0406 (gli ipogei), ADR-0412 (le stazioni), ADR-0398 (la Genesi delle reti), T831

## Contesto

La Genesi toglie ogni modulo del seme con `origin: "esempio"`, per far posto al mondo generato. Ma i moduli di base ne cercano alcuni: il
servizio degli impianti fa correre `npc.cavallo`, i posti `delve.*` di `world.delves` aspettano sarcofagi, torce, vene e carrelli, le banchine
la pensilina e il tabellone. Nei tre mondi nati con T743 nessuna cosa aveva uno di quei posti: ippodromo senza corse, cripte e miniere vuote,
stazioni nude, e nessuno lo diceva. Lo stesso per il relitto di un veicolo (`object.wreck`), che il kernel fa per nome. E a `neapolis` il Cartografo
aveva scelto sei tipi di rete senza le fogne.

## Decisione

1. **Ciò che i moduli di base nominano resta** (`src/kernel/seedthings.ts`, `neededExamples`, pura: file → id). Un modulo d'esempio resta alla Genesi se
   un modulo di base lo nomina nel suo Lua o nel suo manifest (non nei `cases`, le scene della Sala sistemi, che non sono il mondo), se è fatto per un
   **posto** (`spot`) che nessuna cosa del mondo riempie, o se lo fa il kernel (il relitto). L'elenco si ricava, non si scrive. Al Concilio non si dice
   di ciò che sta solo sul suo posto (`Kernel.catalog`): nessun luogo lo pesca, e un mondo senza cripte non sa che il suo seme ha un sarcofago. Né `--rigenera modelli` li
   riscolpisce a pagamento: sono modelli scritti a mano per il loro posto (`keptExample`).
2. **Una cosa del mondo prende il posto di quella del seme**: `madeFor` sceglie fra le cose del mondo e solo in mancanza fra gli esempi, per ogni posto.
3. **I mondi già nati**: all'apertura `upgradeFromSeed` rende i moduli che mancano (`lackingExamples`), con le loro impronte in `seed.json`. È **l'unica
   cosa cancellata che torna da sé**, un'eccezione ad ADR-0423: il master che non la vuole mette una cosa sua in quel posto. Un ipogeo legato senza cose
   si ricompone dov'è (`furnishDelves`): se lo scavo è lo stesso alla casella, le cose entrano nel registro, e i luoghi già scritti le leggono da lì; se
   oggi verrebbe diverso resta com'era, e il log lo dice. Una banchina già scritta senza pensilina né tabellone li riceve in coda ai suoi posti.
4. **Chi corre** è il posto `race.runner`: `world.spawn` accetta il nome di un posto e mette la cosa del mondo fatta per lui, senza mente né passo suoi.
   Il Concilio non scrive `spot`: una sua creatura vale quella del seme se è della stessa classe e ne dice il nome in un tag o come prima parola del suo
   (`standsFor`: la parola è il nome dell'esempio, nessun elenco nel kernel; in un mondo in un'altra lingua corre il cavallo del seme). Di notte e fra due corse i
   corridori stanno nei box delle scuderie; ne escono e vi tornano a passi, con un evento che il servizio dice a sé stesso solo finché uno cammina:
   fermi non costano niente. La corsa parte e finisce davanti alle scuderie, non più davanti alla tribuna.
5. **Le reti che un'ambientazione ha sempre**: `always: true` su un tipo del seme in `netPremises` (le fogne di `neapolis` e `steampunk`). Dove il
   Cartografo le lascia fuori il kernel le aggiunge, oltre i tipi chiesti (`dueNets`), se il mondo non ne ha già una sullo stesso tracciato allo stesso
   livello; `--rigenera reti` lo fa in un mondo già nato, nei luoghi composti da lì in poi.

## Conseguenze

- Sulle copie dei tre mondi: `aurora` corre, e le sue cripte, già viste, hanno dieci cose; la miniera di `orichalcum` ventidue, le sue banchine pensilina e
  tabellone; `neapolis` prende le fogne nella terra non ancora vista.
- Il segno di un negozio o di una via non va mai sul tabellone dei treni: `signModule` salta ciò che ha un posto. In un mondo senza una cosa da leggere le
  insegne mancano ancora, com'era: i cartelli sono degli arredi dell'universo (T834).
- Confine: K5 (`world.spawn` col nome di un posto) e correzione della Genesi; il resto è seme. Kernel 0.14.68, il contratto non cambia.

## Alternative scartate

- **Un elenco di id nel kernel**: il prossimo modulo di base che cerca un esempio rifarebbe il difetto.
- **Togliere `origin` ai sette moduli** (farne moduli di base): il sarcofago sarebbe intoccabile come `sys.work`, e nel catalogo di ogni mondo.
- **Il cavallo per id, e basta**: un cavallo scritto dal Concilio non correrebbe mai.
