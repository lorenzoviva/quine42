# ADR-0398 — La Genesi delle reti, i tipi a mondo acceso e le primitive delle reti per Lua

Data: 2026-12-20 · Stato: accettato (task T732 del backlog, riga C10 della catena delle scale) · Completa: ADR-0390 (i tipi di rete come
moduli, la prova `proveNet`), ADR-0396 (la sede nei luoghi, la firma `nets`, i luoghi di prima in `world/nets.json`), ADR-0397 (la riva) ·
Lascia a C11 (le reti sulla terra vista): tracciare e posare le tratte chieste da Lua, la scala delle cinque vie, i cantieri

## Contesto

Fino a C9 nessun universo aveva i suoi tipi di rete: il seme non ne ha, e senza tipi niente cambia. Lo studio
([`catena-delle-scale.md`](../design/catena-delle-scale.md) §§ 6.3-6.4, la riga C10 del § 8.2) e le risposte dell'autore a T679 (D3 B:
i tipi sono un **elenco che cresce**, uno scritto non cambia, uno nuovo si aggiunge; D5: la rete su blocchi con una primitiva del kernel
che **non limiti in potenza** un modulo dell'universo) chiedono:

- che li scriva la Genesi (`genesis.nets`) **entro le premesse per ambientazione** dell'autore (niente binari nel medievale), poi
  l'arricchimento (un genere in più del direttore della libreria: una rete che una regione chiede e il mondo non ha) e un incarico del
  Referente per il master; `--rigenera reti` per un universo di prima; ogni compito con la sua manopola (regola 8b-bis);
- le **primitive basse per Lua** (il livello 3 del § 6.3): un confine come copia, le letture di T679 § 9.3, la richiesta di una tratta, il
  viaggio lungo una rete come «portato da».

## Decisione

1. **Le premesse per ambientazione** sono un modulo dati del seme, `world.nets`, col campo `netPremises` (ambientazione → premesse): i
   livelli, i tracciati e le fasce ammessi, quanti tipi al più, e i **tipi del seme** dell'ambientazione (`seed`). Non è un tipo di rete
   (`net.<nome>`): un universo che lo riceve dal seme non cambia. Il validatore lo controlla (`netPremisesFieldErrors`: ogni tipo del seme
   regge `netErrors` e le sue premesse, non più tipi di quanti ne ammettono). Le tre ambientazioni dei complessi: `aurora` (a terra, niente
   binari, linee né condotte; la strada maestra larga 4 e la riva), `neapolis` (la ferrovia, la provinciale, la via doppia, il lungofiume),
   `steampunk` (la strada ferrata, la maestra, la via). Un mondo senza premesse sue ha quelle del kernel (`DEFAULT_NET_PREMISES`: a terra e
   sotto, sei tipi) e nessun tipo del seme. L'ambientazione è quella che l'universo dice, o quella del suo modulo dei complessi.
2. **Il Cartografo scrive i tipi** (`agents/nets.ts`, `writeNets`), con lo stesso schema per i tre compiti: campi piatti (la chiave in
   inglese, il nome nella lingua del mondo, il rango, il livello, il tracciato fra `wards`, `grid`, `line`, `bank`, la sezione per nome, la
   pendenza, il raggio, `every`, `density`, i ponti, i posti della riva). **Il kernel assembla il modulo** (`assembleNet`, regola 5), lo
   giudica (`judgeNet`: `netErrors` con la tavolozza e le reti del mondo, le premesse, un nome che non rompe la quarta parete, un id che il
   mondo non ha, il tracciato chiesto) e lo **prova sul suolo** (`proveNet`, regola 2 e regola 10); ciò che non regge torna una volta col
   motivo. I modelli locali rispondono i tipi del seme dell'ambientazione. Un tipo scritto non si riscrive mai: si aggiunge.
3. **La Genesi** (`genesis.nets`, dopo l'idrografia, senza manopola come ogni compito della Genesi): in un mondo con le premesse della sua
   ambientazione e fuori dal vuoto, al più quattro tipi; dove nessuno regge entrano i tipi del seme (provati dalla suite), con la mancanza
   scritta. Un universo nato così ha i suoi tipi dal primo luogo: `world/nets.json` dice nessun luogo di prima.
4. **A mondo acceso** (`Kernel.addNetKind`): il genere `nets` del direttore della libreria (`library.net`, manopola `chunks`, tetto
   «Contenuti nuovi all'ora»): una terra abitata vicina a un viandante chiede la strada maestra (`wards`) se il mondo non ne ha una a terra,
   le vie (`grid`) se il suo distretto ha la griglia e il mondo non ne ha; solo con le premesse proprie e posto per un tipo in più. E
   l'incarico `net` del Referente (`net.design`, manopola `studio`): **solo il master** in una partita di molti (regola 8b). Un commit del
   Concilio, la carta di chi paga. **Vale per i luoghi nuovi**: quelli scritti si posano dalla loro firma, quelli di prima delle reti restano
   com'erano; un luogo nuovo accanto a uno scritto ne prende il lato (criterio 11, provato).
5. **`npm run genera -- <u> --rigenera reti`** (`netRegenSteps`, `Kernel.regenerateNets`): la Genesi delle reti su un universo di prima,
   sulla coda come la libreria; i luoghi pianificati prima restano, le reti nascono oltre.
6. **Le primitive per Lua** (`netlua.ts`, dietro `Host`), letture copie dei soli luoghi caricati entro i tetti (`NET_LUA`):
   `world.border(x, y, asse)` (il confine come lo firmano i suoi luoghi: le sedi con sezione, quote e opere, se è deciso, se è di prima,
   quanto è libero), `world.net_at(x, y)`, `world.net_near(net, x, y, r)`, `world.net_route(net, x0, y0, x1, y1)` (la via lungo la rete,
   ogni passo entro il gradino), `world.net_spots(x, y, r, posto)`. **`world.net_ask(net, da, a)`** chiede una tratta di un tipo del mondo
   fra due nodi: il kernel la controlla (`askErrors`, al più quattro all'ora per modulo, dentro i contenuti dell'ora, al più 64 nel mondo) e
   la **tiene** in `world/nets.json → asks`, rispondendo l'id; tracciarla coi vincoli del tipo e posarla sulla terra vista con la scala è
   di C11. **`world.net_ride(chi, via)`** porta un corpo lungo una via delle reti, a 6 caselle al secondo, dove il corpo può stare; un
   viandante solo per una sua azione in molti; chi viaggia scende sempre (allontanandosi o con `world.release`); `net:arrived` alla fine.

## Conseguenze

- Gli universi di prima non cambiano: il seme ha un modulo in più, di dati; le reti arrivano con `--rigenera reti` o con il master.
- Tre compiti nuovi nel censimento (82), con le loro carte; il genere `nets` fra i generi della libreria; `reti` fra le rigenerazioni.
- Una superficie nuova di Lua: V-060 nel registro, chiusa con le contromisure.
- Kernel 0.14.20: campi e file nuovi, facoltativi; nessuna migrazione.

## Che cosa non è provato

- La prova pagata entro 1 $ (il Cartografo vero alla Genesi di un universo nuovo): non eseguita in questo task.
- Il viaggio in molti su una rete vera (il controllo del viandante è provato sul kernel); il viaggio nel `tick` intero di un mondo che
  scarica i luoghi lontani (il test chiama `rideTick` sui luoghi pianificati: un viaggio finisce dove un luogo si scarica).
- Le tratte chieste sono tenute, non posate: lo fa C11.
