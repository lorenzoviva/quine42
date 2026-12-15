# Le case generiche di ogni ambientazione (T712, ADR-0371)

## Dove si vedeva il generico del seme

`npx vite-node lab/scripts/generico-setting.ts -- --raggio 3 [--temi …] [--universi <dir>,…]`, offline, senza chiamate, senza scrivere niente.

**I sei universi della run 4** (copie in `.claude/worktrees/beta-run-4/universes/`, dai piani, entro 3 luoghi), col kernel prima di T712:

| universo | casa comune sua | strutture | fantasmi | col generico del seme |
|---|---|---|---|---|
| astra | sì (moduli a botte) | 12 | 0 | 0 |
| aurora | **no** (ADR-0134: le sue case sono quelle del seme) | 23 | 0 | **13** (11 Casette, 2 Case a graticcio) |
| neapolis | sì (condomini) | 14 | 0 | 0 |
| orichalcum | sì (case a schiera) | 42 | 15 | 0 |
| sidera | sì (condomini bassi) | 48 | 0 | 0 |
| thalassa | sì (case di corallo) | 40 | 0 | 0 |

**Una Genesi offline per ogni ambientazione del seme** (modelli locali, poi i luoghi entro 3 composti): nessuna ha una casa comune (la
risposta locale di `genesis.style` non dice `common_houses`), quindi ogni lotto senza struttura chiesta vestiva il generico medievale: medievale
1 lotto, steampunk 1, moderno 1, futuristico 15 (tutti Casette). I lotti offline sono pochi (i luoghi composti sono quasi tutti rovine, boschi,
campi), ma ci sono tutti; e lo stesso varrebbe per un modulo di classe edificio senza modello e per le case delle imprese.

Quindi non solo aurora: il generico per ambientazione serve.

## Le case

Dodici programmi in `universe/models/` (`structure-<ambientazione>`, `building-<ambientazione>`), scritti da `tools/generici/costruisci.ts`.
`npx vite-node lab/scripts/generici-ambientazione.ts -- --foto lab/banco/generici` le misura come i controlli dello Scultore misurano una casa
in cui si entra (`habitableParts`) e le fotografa accanto ai generici medievali: [misure-case.md](misure-case.md),
[le piccole](generici-building.png), [le grandi](generici-structure.png) (da sinistra: il generico del seme, poi steampunk, moderno,
futuristico, western, pirates, space).

Tutte: un piano dalla porta, la porta di 1,88 caselle, il quadrato più grande dove si sta in piedi di 3,06 caselle (le piccole, 3,5 × 3,5 di
scatola con la gronda) e 4,19 (le grandi, 5 × 5). La Casetta del seme: 0, la Casa a graticcio 1,25.

## Nel browser (build della preview, offline)

- [aurora-case-a-graticcio.jpg](browser/aurora-case-a-graticcio.jpg): la copia di aurora della run 4 a (-46, 31), «Prato del fieno sparso»:
  i due lotti senza struttura vestono ancora la Casa a graticcio del seme (aurora resta com'è).
- [moderno-palazzina-e-villetta.jpg](browser/moderno-palazzina-e-villetta.jpg): un universo nato dal seme con la Genesi moderna offline (`runGenesis`
  dalla console, nessuna casa comune). Entro 3 luoghi la Genesi non ha messo lotti (24 rovine su 32 luoghi), quindi le due case sono posate dalla
  console come le posa un lotto senza struttura, col modello da `forms.resolve(undefined, classe)`: `structure-moderno` (la Palazzina, a sinistra)
  e `building-moderno` (la Villetta d'intonaco), su un prato sgombrato.
- [moderno-dentro-la-palazzina.jpg](browser/moderno-dentro-la-palazzina.jpg): il viandante dentro la Palazzina, col taglio della camera (l'erba è
  quella del prato sotto: su un lotto vero le caselle diventano sentiero).
