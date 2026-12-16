# I nomi delle acque in ogni foglio nel browser (T747)

Data: 2026-12-16 · kernel 0.14.5 · Decisioni: [ADR-0373](../../../docs/adr/0373-la-genesi-dell-idrografia-e-i-nomi.md) (i nomi),
[ADR-0376](../../../docs/adr/0376-il-corso-nel-luogo.md) (i fogli a mondo acceso) · Dettagli:
[`docs/architettura/idrografia.md`](../../../docs/architettura/idrografia.md) («I nomi in ogni foglio»)

Il «Fatto quando» di T747 chiede la prova dopo il merge di T746: una Genesi offline, un fiume a schermo col suo nome, un foglio lontano
col nome lì. Qui ci sono le schermate e ciò che si è letto dalla console.

## Come si rifà

1. `NODE_ENV=production npm run build`, poi `npx vite preview --port <n> --strictPort` (nella pipeline: nei turni `build` e `browser`).
2. `http://localhost:<n>/?offline&universo=<nome>` (la prima volta si ferma su «apertura dell'universo»: si ricarica), un tasto,
   `#genesi-tema` a `medievale` e `#genesis button.primary`. Poi `?skip&offline&universo=<nome>`. L'universo della prova è `nomi-t747`
   (in `universes/` del worktree, non committato).
3. Dove sono le acque e i loro nomi: `JSON.parse(k.files['world/atlas.json']).waters` (`id` `river-<foglio>-<indice>`, `places`,
   `spring`); un fiume che esce dal foglio ha `end: 'edge'`, e nel foglio accanto il fiume che entra ha `from: 'inflow'`.
4. Spostarsi: il tappeto (`c.active = false; c.ox = X; c.oy = Y`), come in `lab/banco/idrografia-corso/README.md`. Il nome di una casella
   d'acqua lo dà `k.hoverAt(dx, dy)` (rispetto al viandante); a schermo lo si legge nell'atlante (`k.bus.emit('ui:atlas')`), passando col
   mouse sul luogo: la riga sotto la mappa dice il luogo e il fiume.
5. Offline la riserva non si arricchisce (il Cartografo ha i modelli locali): l'arricchimento `names:waters` si fa dalla console come lo
   fa il kernel, `k.repo.write('world/names.json', …)`, `k.applyFiles({ ...k.repo.working })`, `k.nameHydroSheets()`.

## Che cosa si è visto

| Schermata | Foglio | Che cosa |
|---|---|---|
| `browser/primo-foglio-fiume.jpg` | 0_0_0 (Genesi) | il «Torrente dei Salici» al luogo 21,0, il viandante sulla riva |
| `browser/primo-foglio-atlante.jpg` | 0_0_0 | l'atlante: «(21, 0) — «Rovine» [ruins] — fiume «Torrente dei Salici»» |
| `browser/secondo-foglio-fiume.jpg` | 0_1_0 (a mondo acceso) | lo stesso torrente al luogo 25,0, oltre il lato del primo foglio |
| `browser/secondo-foglio-atlante.jpg` | 0_1_0 | l'atlante: «(25, 0) — «Rovine» [ruins] — fiume «Torrente dei Salici»» |
| `browser/foglio-lontano-fiume.jpg` | 0_3_3 (sotto i piedi) | il «Torrente Perticara» al luogo 142,139 |
| `browser/foglio-lontano-atlante.jpg` | 0_3_3 | l'atlante: «(142, 139) — «Campi» [fields] — fiume «Torrente Perticara»» |

Dalla console:

- La Genesi offline delle colline scrive il primo foglio e nomina 23 acque (16 fiumi, 7 laghi): la riserva della Genesi ha 12 fiumi e
  6 laghi, tutti presi dal primo foglio, che ha 76 fiumi e 7 laghi.
- Il secondo foglio (0_1_0) nasce a mondo acceso, nelle pause, mentre il viandante va verso est: il fiume 21, che entra dal fiume 9 del
  primo foglio, si chiama «Torrente dei Salici» come a monte, con la stessa sorgente (12,-2), senza prendere niente dalla riserva; i
  suoi tre laghi prendono gli ultimi tre laghi liberi. Gli altri due fiumi che entrano restano senza nome, come i loro fiumi di monte.
- Con 18 fiumi e 8 laghi nuovi nella riserva, `nameHydroSheets` nomina 18 fiumi del primo foglio (i più rilevanti fra quelli rimasti) e
  4 laghi del secondo: il primo foglio, coi suoi tanti fiumi corti, consuma di nuovo tutti i fiumi.
- Con altri 20 fiumi, il foglio lontano (0_3_3) nasce subito quando il viandante ci arriva e nomina 20 fiumi e 4 laghi; il commit
  «idrografia: il foglio 0_3_3» porta il foglio e l'atlante coi 24 nomi. Nessun guasto, nessun errore della pagina in console.

## Limiti visti

- Un foglio delle colline ha decine di fiumi corti (uno o due luoghi), e ciascuno prende un nome finché la riserva ne ha (la regola di
  T706): l'arricchimento che arriva dopo va per primo ai fiumi minori dei fogli già fatti, prima che ai fiumi maggiori di un foglio nuovo.
- Le caselle dei torrenti dicono «(invalicabile)» nel nome del terreno al passaggio del mouse; non è di questo task.
