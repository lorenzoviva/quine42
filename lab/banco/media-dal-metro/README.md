# La Media dal metro nel browser (T718, TM2, ADR-0377)

La prova offline della [Media dal metro](../../../docs/adr/0377-la-media-dal-metro.md): una struttura Media è il monolocale di 4 × 4 × 4
caselle a 16 voxel per casella, un piano e il tetto; i lotti fino a 6 dei luoghi nuovi la reggono, e la casa comune dei lotti piccoli è la
Media, con un id suo. Studio: [`docs/design/taglia-minima-abitabile.md`](../../../docs/design/taglia-minima-abitabile.md) (§§ 5.2, 6).

## Come si rifà

Dalla build del worktree (`npm run build`), la preview su una porta libera, la copia di thalassa della run 4 clonata nel worktree
(`git clone …/worktrees/beta-run-4/universes/thalassa universes/thalassa`), poi `?skip&offline&universo=thalassa`:

1. la copia è del kernel 0.13.39: al caricamento la migrazione 0.13 → 0.14 la porta (`kernels.from` 0.14), i luoghi di prima tengono i loro
   piani senza il segno `metric` e le loro case comuni piccole (`casa-comune-building-46b6acf9`, 2,5 caselle);
2. il viandante salvato è morto di sete: «Continua in questo universo» e i bisogni riempiti dalla console;
3. un luogo mai pianificato con dei lotti (cercato con `k.composeAt` e `k.structureLotSizes`): (-9,9) e (-10,9), «Capanne della Laguna
   Quieta», lotti di 4 × 4; ci si va col tappeto fermo (`k.carpet().active = false`, `ox`/`oy` = punto − `wandererPos()`), la camera lontana con
   `view.godMode = true; view.zoomTo(26)`;
4. la casa comune Media scolpita dalla via vera, coi modelli locali che passano per quelli del mondo (`k.ai.world` = il titolo della bibbia) e
   `await k.sculpting.make(req)` sulla richiesta di `k.sculpting.missing(true)`: il Capomastro, i controlli della Media, l'Artista (7/10); la
   voce entra come `structure`/`medium` senza `vpt`.

## Le schermate (`browser/`)

- `thalassa-fantasmi-della-media.jpg`: nel luogo nuovo (-9,9) le case comuni dei lotti di 4 × 4 aspettano la Media e sono il fantasma della
  sua scatola, 4 × 4 × 4 (`ghost-16-16-16`); in alto a sinistra la struttura che il compositore ha scelto per il lotto più grande, una Media di
  prima («la casa del capomastro», 2,5 caselle a 20, della classe `building`): il riuso delle voci sotto la soglia per i luoghi nuovi è il passo
  TM3.
- `thalassa-case-comuni-medie.jpg`: la stessa inquadratura dopo che la casa comune Media è nella libreria: i lotti la vestono, 64 × 64 × 64
  voxel a 16, il corpo che prende il lotto, arredata dal suo ruolo (4 mobili ciascuna); accanto, la Media di prima, poco più di metà.
- `thalassa-media-persona-grande.jpg`: in un luogo di prima vicino al centro (0,1), ricaricato dopo: i lotti di 4 × 4 vestono anche loro la
  Media appena la libreria l'ha (`Kernel.commonHouseOf`); il viandante fra la casa comune Media (in alto) e una Grande del mondo («la casa del
  calcinaio», 6,25 caselle, in basso a sinistra).
- `thalassa-dentro-la-media.jpg`: dentro la Media (`k.interiorPoints`, 65 punti contro i 24 della casa comune di prima): il taglio della camera,
  la stanza di circa 3,4 × 3,1 caselle, i mobili del ruolo `dwelling`.
