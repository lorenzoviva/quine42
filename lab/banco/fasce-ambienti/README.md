# Gli ambienti delle fasce in `astra` (T713, ADR-0384)

Misure e correzione: `npx vite-node lab/scripts/fasce-ambienti.ts -- <cartella degli universi> astra [--scrivi]`, sull'universo del
contratto 0.14 (`step8.2A-lab3d/universes/astra`, tag `prima-di-T713`, commit `56636d0`, a mondo spento).

## Da dove venivano

- **Le terre comuni** (`world.distributions → commons`, scritte dal Cartografo con `weighLand` il 5/12, «cartografo: i pesi delle terre
  comuni»): pesate su `ochre-village`, `frontier-terraces` (primo pianeta), `frozen-plain`, `frost-outpost` (secondo), `fern-jungle`,
  `block-quarter`, `lagoon-port` (terzo). Gli erano offerti come «liberi»: i sei ambienti della stazione sono tutti di una regione.
- **Il compositore**: sull'orbita, fuori dalle regioni, i liberi erano gli stessi sette; il bordo della stazione (-2,-3 e -3,-2) veniva
  «Pozzo dei Limoni Rossi» / «Borgo delle Ocre», case di lamiera e orti di limoni del primo pianeta, nel vuoto.
- **I nomi delle terre comuni** (`world/names.json`): otto su dodici fatti per un ambiente di un pianeta (gli altri quattro per gli
  ambienti del seme tolti da T674).
- **Il centro della stazione** (12 luoghi attorno a 0,0, «Corridoi delle Porte Dipinte»…): piani del Cartografo di prima di T668, con la
  loro carta, con l'ambiente `block-quarter` del terzo pianeta. Il suo programma riscrive solo `j`, `t`, `s` e posa case sul prato `g`:
  sul ponte di lamiera `p` non scrive niente, e ciò che quei piani hanno (botteghe dei riparatori, mense, cabine) è della stazione. Restano.
- **Il ripiego sul bioma** (T673) non c'entra: sull'orbita le terre comuni avevano pesi.

## Il dato corretto

| che cosa | prima | dopo |
|---|---|---|
| `band` degli ambienti | nessuna | 6 dell'orbita (0), 2 del primo pianeta, 2 del secondo, 3 del terzo |
| terre comuni | 7 ambienti, tutti dei pianeti | tolte: l'arricchimento le ripesa sugli ambienti dell'orbita |
| nomi delle terre comuni | 12, 8 per ambienti dei pianeti | 4 |
| luoghi da ricomporre | — | nessuno in questa copia (il bordo non era ancora composto) |

## Nel browser (offline, copia della stessa, partita singola solo per la prova)

- Prima (`browser/prima-bordo-stazione.jpg`): a -2,-3, nel vuoto oltre il bordo, «Pozzo dei Limoni Rossi», composto dal kernel col
  «Borgo delle Ocre»; `prima-centro-stazione.jpg`, il centro (dalla copia di beta-run-4, uguale).
- Dopo (`browser/dopo-bordo-stazione.jpg`): lo stesso luogo è «Banchina delle Capsule» (`hangar-bay`); in 17 × 17 luoghi attorno al
  centro gli ambienti sono solo dell'orbita (hangar 89, cuccette 60, mercato 43, crateri 36, serra 33, miniera 3, vuoto 21), più i 4
  piani del Concilio col `block-quarter` già caricati; `dopo-centro-stazione.jpg`, il centro, il ponte di lamiera come prima. Sui pianeti
  (7 × 7 luoghi per fascia) solo i loro: il primo `ochre-village` e `frontier-terraces`, il secondo `frozen-plain` e `frost-outpost`, il
  terzo `block-quarter`.
