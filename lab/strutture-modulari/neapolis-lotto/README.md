# Il lotto di neapolis è un quartiere (T615)

La risposta dell'autore a D1 di T596 (29/11): le masse di `neapolis` della prova delle tipologie (T593, [`../tipologie/foto`](../tipologie/foto))
erano più interessanti di quelle che l'Architetto ha scritto nella prova pagata, dove su ogni seme il lotto aveva una casa sola. La decisione è
[ADR-0313](../../../docs/adr/0313-il-lotto-di-un-luogo-e-un-quartiere.md). Lo script, senza chiamate:

```bash
npx vite-node lab/scripts/strutture-neapolis-lotto.ts -- --da dd3dd92c --foto prima --semi 24 --json lab/strutture-modulari/neapolis-lotto/misure-prima.json
npx vite-node lab/scripts/strutture-neapolis-lotto.ts -- --foto dopo --semi 24 --json lab/strutture-modulari/neapolis-lotto/misure-dopo.json
```

`--da` legge il modulo `bricks.neapolis` com'era in un commit (il prima), il resto dal seme di oggi. Le misure sono quelle del kernel
(`measureMassing`: gli edifici come si vedono) su 24 semi; le foto sono i complessi tessuti e vestiti ai semi 1-4, una riga per massa del lotto.

## Che cosa è cambiato

- **Le premesse**: `neapolis` vuole almeno due edifici sul lotto di un luogo e sul blocco (`buildings.min` 2); la torre è una massa a sé
  (`landmark`) e tiene solo il suo limite, un edificio.
- **Le insulae di T543** (`tools/bricks/massings.ts`, `neapolisXml`): prima dei semi di T543 una coppia di semi accostati di altezze diverse; il
  resto del programma com'era. Prima un seme su quattro cresceva in un palazzo solo tutt'attorno al cortile.
- **La villetta**: in un angolo del suo giardino, il nucleo sulla strada o sul giardino, con uno o due annessi di un piano lungo la strada.
- **Il tessuto** (`cellMasks`): un tassello di più vani sta tutto in un edificio; prima uno a cavallo di un muro di confine univa due
  edifici (il blocco al seme 1 del test, `tests/complex.test.ts`).
- **Il prompt dell'Architetto** (`universe/prompts/agents/sculptor/massing.md`): il lotto si guarda come un quartiere; la massa dei modelli
  locali posa due o tre case negli angoli.

## Le misure (24 semi)

| massa | edifici prima | edifici dopo | un edificio solo, prima → dopo | altezze diverse sul lotto, prima → dopo |
|---|---|---|---|---|
| `lot` (le insulae) | 1-7, media 2,83 | 2-7, media 3,96 | 6 → 0 | 14 → 20 |
| `villa` | 1 | 3 (la villetta e due annessi) | 24 → 0 | 0 → 24 |
| `tower` | 1 | 1 (a sé) | — | — |
| `block` (2 × 2 luoghi) | 6-23, media 13,9 | 7-22, media 14,3 | 0 → 0 | 24 → 24 |

Ai semi 1-6 il lotto e la villetta si tessono al primo tentativo o al terzo (lotto, seme 6) senza problemi, col cammino del kernel; le premesse
del modulo le tengono tutte le masse del seme sui sei semi del collaudo (`tests/massing.test.ts`).

## Le foto (`foto/`)

- `prima-lot.png`, `dopo-lot.png`: il lotto delle insulae ai semi 1-4 (prima: il seme 4 è un palazzo solo attorno al cortile);
- `prima-villa.png`, `dopo-villa.png`: la villetta, prima sola nel giardino, dopo coi suoi annessi;
- `prima-tower.png`, `dopo-tower.png`: la torre, uguale.

I semi del prima e del dopo non sono gli stessi complessi: la coppia di semi in testa cambia il caso di tutto ciò che segue.
