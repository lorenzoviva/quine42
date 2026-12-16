# La regola 10 coi fiumi nel browser (T703, I3 dell'idrografia)

Data: 2026-12-16 · kernel 0.14.1 · Decisione: [ADR-0378](../../../docs/adr/0378-la-regola-10-coi-fiumi.md) · Dettagli:
[`docs/architettura/rete.md`](../../../docs/architettura/rete.md), [`docs/architettura/idrografia.md`](../../../docs/architettura/idrografia.md) ·
Studio: [`docs/design/idrografia.md`](../../../docs/design/idrografia.md) § 5

Il «Browser» di T703 chiede **una cascata che non si risale, un guado e una passerella**. Qui le schermate e ciò che si è misurato dalla
console, su due universi nati con la Genesi offline (in `universes/` del worktree, non committati): `farwest-t703` (Far West, seme 1337) e
`colline-t703` (medievale, colline, seme 1337).

## Come si rifà

1. Build e preview nei loro turni (`node tools/pipeline/pipeline.mjs turno build -- npm run build`, poi
   `turno browser -- npx vite preview --port <n> --strictPort`).
2. Un universo nuovo: `http://localhost:<n>/?offline&universo=<nome>` (la prima volta può fermarsi su «apertura dell'universo»: si
   ricarica), un tasto per l'intro, `#genesi-tema` a `western` o `medievale` e il pulsante primario di `#genesis`. Poi
   `?skip&offline&universo=<nome>`.
3. Le cascate alte: dal foglio `world/hydro/0_0_0.json` (144 × 144 celle, tre a luogo, i luoghi da −24), le celle consecutive di un fiume il
   cui pelo cade più di 4 livelli; `k.planAhead(cx, cy)` i luoghi, poi le coppie di caselle nuotate vicine più di 4 livelli distanti.
4. Spostarsi come in `lab/banco/idrografia-corso/`: `c = k.carpet(); c.active = false; c.ox = X; c.oy = Y` e il viandante a
   `{ x: 0.5, y: 0.5 }`; tenere un tasto con `k.input.setHeld('up', true)` e leggere `k.wandererCarpet()`.
5. I guadi e le passerelle: i terreni del kernel `id: 'ford'` e `id: 'footbridge'` nella tavolozza (qui `=` e `:`); le caselle nei
   `k.chunks`. Un borgo su un fiume largo, per la passerella: una regione dell'atlante col suo ambiente (`environment: 'village'`,
   `radius: 0`) messa in `k.files['world/atlas.json']` prima di `planAhead` (come `withPlaces` dei test).

## Che cosa si è visto

| Schermata | Mondo | Che cosa |
|---|---|---|
| `browser/farwest-cascata-non-si-risale.jpg` | Far West | il viandante ai piedi di una cascata di 9 livelli (da 29 a 20, in (−93, −10) → (−93, −9)): tenendo «su» per 3 s il mezzo del corpo si ferma a y = −9,00, i piedi restano a 20 |
| `browser/farwest-sentiero-e-guado.jpg` | Far West | il sentiero che arriva al torrente e il guado (due caselle d'acqua più chiare) che lo attraversa |
| `browser/farwest-sul-guado.jpg` | Far West | il viandante in piedi sul guado, che non nuota |
| `browser/colline-borgo-e-passerella.jpg` | colline | il borgo di prova e, a sud, la passerella di 6 caselle sul fiume largo |
| `browser/colline-sulla-passerella.jpg` | colline | il viandante in mezzo al fiume, in piedi sulla passerella |

Dalla console:

- **La cascata**: dall'alto (piedi a 29), tenendo «giù» verso il torrente (letto a 3 livelli, acqua bassa) il viandante si ferma sul ciglio
  (y = −9,04): non si butta. Sei cascate alte nei nove luoghi pianificati attorno a quelle del foglio.
- **Il guado**: tenendo «destra» dal sentiero, il viandante passa le due caselle del guado camminando (mai `swimming`), a metà passo (circa 3
  caselle al secondo contro 6 sul sentiero), e si ferma al dirupo oltre: quella parte sta dietro la cascata (un'enclave tenuta, ci si
  cala arrampicando), e il sentiero lì finisce al ciglio, come ADR-0378 dice.
- **La passerella**: tenendo «giù» il viandante la attraversa camminando; la via delle persone (`k.npc.routeStep`, ciò che `world.path`
  dà) va dalla riva del borgo all'altra passando sulle sue sei caselle.
- In tutti e due i mondi: nessun guasto del kernel, ogni piano col segno `hydro`, in console solo i messaggi dell'estensione del browser.

## Le misure

`npx vite-node lab/scripts/idrografia-regola10.ts -- --cascate` (attorno alle cascate alte, la rete con e senza la regola) e
`-- --traversate [--mondo colline|vero] [--borghi]` (lungo i sei fiumi più lunghi):

| | Far West 1337 | Far West 7 |
|---|---|---|
| luoghi attorno alle cascate alte | 6 | 11 |
| caselle isolate (senza → con la regola) | 0 → 0 | 1 → 1 |
| rampe | 12 → 10 | 23 → 19 |
| enclavi tenute (dietro una cascata) | 2 → 6 (4) | 6 → 16 (10) |

| | Far West 1337 | colline 1337 coi borghi |
|---|---|---|
| luoghi lungo i fiumi | 35 | 90 |
| caselle di guado · di passerella | 22 · 0 | 11 · 33 |
| luoghi abitati · con una traversata | 4 · 2 | 11 · 6 |

## Che cosa non si è guardato

Lo specchio di un mondo di molti (le stesse funzioni, dal rilievo sul filo e dalla natura del mondo; nei test solo il kernel); un
arcipelago (le sue cascate cadono dalle cupole nel mare, che è profondo); un universo di I4, che non dirà `nature.hydro`.
