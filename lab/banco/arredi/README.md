# Il banco degli arredi all'aperto (T834, ADR-0450)

Tutto offline; gli universi si leggono soltanto.

- `posti.ts`: i posti dei set del seme, tassello per tassello, con le facce. `npx vite-node lab/banco/arredi/posti.ts`
- `altezze.ts`: quanta aria sta sopra i posti dei complessi del seme (l'ultimo terrazzo di una torre ne ha 29 voxel: da lì il tetto di una casella e mezza sui tetti).
- `prova-elenco.ts`: l'elenco di partenza di ogni ambientazione nei suoi complessi, con scatole grandi quanto dice l'elenco al posto dei modelli: quanti posti hanno una cosa, quali
  cose non trovano mai posto. `npx vite-node lab/banco/arredi/prova-elenco.ts -- block 3`
- `misura.ts`: che cosa sta dove, e in quale misura, nei complessi di un universo. `npx vite-node lab/banco/arredi/misura.ts -- universes/<nome> lot,block 2`
- `browser.js`: gli aiuti per la prova nel browser (`ARREDI.complexes`, `things`, `go`, `beside`, `read`, `day`): si copia in `dist/arredi.js` e si carica con un tag `<script src>`.

Imparato: una persona del mondo passa per 13 voxel nel cammino del kernel (non 11,2), il viandante per 9; una scatola piena di 22 × 22 voxel non sta mai in un vano (da lì la
profondità di una casella per ciò sotto cui non si passa); una via è persa anche quando è solo l'anta di una porta davanti a un balcone, e prima di T834 portava via tutti gli arredi del
complesso.
