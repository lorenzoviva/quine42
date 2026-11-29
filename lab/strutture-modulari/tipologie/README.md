# Le tipologie come dato (T593, M3)

Lo studio è [`docs/design/strutture-modulari.md`](../../../docs/design/strutture-modulari.md) (§ 11, M3), la decisione
[ADR-0299](../../../docs/adr/0299-le-tipologie-come-dato.md). Lo script:

```bash
npx vite-node lab/scripts/strutture-tipologie.ts -- --foto --semi 2 --json lab/strutture-modulari/tipologie/misure.json
```

Senza chiamate: ogni tipologia del seme passa dai controlli del kernel (`typologyErrors`, la prova misurata `proveTypology`), poi i complessi del
seme di ogni ambientazione sono misurati (la coerenza delle facciate, le tipologie tirate, le scale esterne, i soppalchi, le funzioni delle
stanze) e fotografati. Le misure in `misure.json`.

Le foto (`foto/`):

- `<ambientazione>-tipologie.png`: l'edificio della prova di ogni tipologia, dal davanti e dal retro (a `neapolis`, in ordine: ocra, rosa, gialla,
  tufo, le due di T543 col pian terreno di mattoni e di travertino, le popolari, la stecca, la villetta, la torre);
- `<ambientazione>-lotti.png`: i complessi del lotto di un luogo (a `neapolis` anche la villetta e la torre);
- `<ambientazione>-blocco.png`: il blocco di 2 × 2 luoghi dal davanti e dal retro.

In breve (seme 1 e 2): tutte le diciotto tipologie reggono la prova (finestre allineate 88-100 %, campate a ritmo 67-100 %, una o due forme di
finestra, uno o due colori); `aurora` senza scale esterne nei lotti e nei blocchi provati, lo steampunk due scale d'emergenza per blocco contro un
edificio, `neapolis` le scale esterne dei cortili da 19 a 3-7 per blocco.
