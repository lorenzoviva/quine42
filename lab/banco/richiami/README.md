# Il banco dei richiami (T854, ADR-0465)

I mondi di `T743` si leggono soltanto (`mondi.ts`); le risposte vanno in `lab/out/richiami/`, che non è nel repository. Quelle buone, prima e dopo, sono qui in `aurora/` e `neapolis/`.

- `npm run abbonamento -- --coda lab/out/coda-richiami` serve la coda dall'abbonamento, in un'altra shell (mai le API). Fermandolo restano dei processi `node`: chiuderli dalla riga di comando.
- `prova.ts -- <mondo> --elenco`: quali moduli si richiederebbero, senza chiamate; senza `--elenco` li richiede (`--moduli`, `--mancanze`, `--modello`, `--sforzo`).
- `esito.ts -- [--modello <id>]`: il forno, il cane e la canna rigiocati nel kernel, col codice di prima e con quello del modello.
- Il comando intero su una copia: `npm run genera -- <copia> --rigenera codice --mancanze timer --via coda --universi <cartella>`; la coda allora è `<cartella>/.queue`.

**28/12/2026.** Le nove voci del registro trovano i loro otto moduli dal nome (quattro ad `aurora`, uno a `neapolis`, tre a `orichalcum`).

| Modulo | Modello | Esito | Che cosa ha fatto |
|---|---|---|---|
| forno comune (`aurora`) | Opus 5.5 | alla prima, 32 s | un richiamo all'ora in cui finisce la fascina, anche all'alba quando lo accende Berta |
| canna da pesca (`aurora`) | Opus 5.5 | alla prima, 24 s | «Il galleggiante va sotto!» quando abbocca; chi tira su prima annulla |
| Tobia (`neapolis`) | Opus 5.5 | alla prima, 28 s | smette dopo novanta secondi; non guarda più l'ora a ogni evento |
| Fumo (`orichalcum`) | Opus 5.5 | alla prima, 34 s | un richiamo per la fine e uno ogni due secondi per stare alle calcagna; cinque eventi in meno da ascoltare |
| battello a vapore (`orichalcum`) | Opus 5.5 | alla prima, 32 s | due richiami: quando cala la pressione e quando il fuoco è spento |
| stufa (`orichalcum`) | Opus 5.5 | alla prima, 32 s | si spegne da sé; altro carbone la tiene accesa |
| forno e canna (`aurora`) | Haiku 5.5 | alla prima, 28 s l'uno | la canna con due richiami in fila, l'abboccata e il pesce che se ne va |

**Rigiocati** (secondi del mondo):

| | prima | Opus 5.5 | Haiku 5.5 |
|---|---:|---:|---:|
| il forno si spegne (il fuoco dura 270) | 276, perché cambiava la parte del giorno | 271 | 270 |
| il cane smette di seguire (ne vuole 90) | 180 | 90 | — |
| la canna dice quando tirare | mai | 9,5 | 9,5 |

- **Il menu che non faceva niente.** Opus ha riscritto da sé `"bake_dough"` in `"bake-dough"`: il manifest aveva un id e il codice un altro. Capitava in trentadue cose dei tre mondi; ora lo ripara il kernel.
- Il comando intero su una copia di `orichalcum`: tre passi, tre commit, due minuti e mezzo, il tag di prima.
