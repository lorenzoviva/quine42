# Lua: confine e limiti

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **Lua 5.4 via wasmoon** (WebAssembly), sandbox gestita dal kernel. Il confine (ADR-0101, T122): il proxy di wasmoon è spento e tutto passa da `Crossing` (`sandbox.ts`): a Lua arriva una vista dei soli campi di dati propri di un oggetto (niente prototipi, metodi, chiamate), a JS solo dati (niente funzioni Lua, cicli, nomi di `Object.prototype`; al più 64 livelli). La prova di caricamento (`Sandbox.probe`) gira in una VM a parte con un `Host` vuoto. I limiti (ADR-0105, T126): 2 milioni di istruzioni per chiamata e 12 per tick (`tickBegin`, `tickEnd`: chi viene dopo salta il tick, il guasto è `tick:budget`, `core.*` gira comunque), il lavoro delle funzioni C addebitato, i pattern costosi nel matcher scritto in Lua del prelude, memoria (64 MB), stringhe (1 MiB) e byte allocati nell'allocatore (`Meter`), 2 s di rete per chiamata; i modelli del gioco con `FORM_LIMITS`, `MAX_FORM_TIME`, `MAX_FORM_XML` (`src/mj/run.ts`).
- **Le chiamate annidate** (T439, ADR-0227): il kernel che chiama Lua, che chiama l'Host, che chiama di nuovo Lua, al più `MAX_NESTING` (32) aperte
  insieme (`Sandbox.enter`); oltre, la chiamata è un guasto e non entra. Prima un rientro senza fine finiva solo quando una pila traboccava, e un
  trabocco nel mezzo del codice C della VM (l'interning delle stringhe) la lasciava rotta: la chiamata dopo non tornava più. Dipendeva dalla
  disposizione della memoria (tre funzioni in più nell'Host dei test bastavano). `tests/sicurezza/uscita.test.ts`.
