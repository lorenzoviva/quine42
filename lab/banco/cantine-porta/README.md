# Dalla porta si scende in cantina (T820)

51 delle 91 volte che una struttura dei tre mondi di T743 è tornata allo Scultore, il motivo (24 volte il solo) era «cantina: dalla porta non si scende in cantina». Qui quei programmi
si rigiocano senza chiamare nessun modello. La decisione è [ADR-0442](../../../docs/adr/0442-dalla-porta-si-scende-in-cantina.md); la regola è `houseCellar` in
`src/kernel/cellar.ts`; i casi ridotti a programmi piccoli sono in `tests/cantina-dalla-porta.test.ts`.

```bash
M=H:/projects/rune/.claude/worktrees/mondi-t743                                              # le risposte vere: si leggono soltanto
node lab/banco/cantine-porta/estrai.mjs $M lab/out/t820/rimandate.json                       # i 51 programmi (con --tutte, tutte le strutture tornate)
npx vite-node lab/banco/cantine-porta/banco.ts -- lab/out/t820/rimandate.json $M/universes --json misura.json   # perché, che cosa apre il kernel, chi entra (8 minuti)
node lab/banco/cantine-porta/conto.mjs lab/out/t820/tutte.json misura.json $M                # quanto sarebbero costate in meno le tre Genesi
npx vite-node lab/banco/cantine-porta/uguali.ts -- <universo> [<altro>…]                     # le case già nei mondi, prima e adesso, voxel per voxel
npx vite-node lab/banco/cantine-porta/guarda.ts -- lab/out/t820/rimandate.json $M/universes 2nvxtx --seme 1    # la pianta di una casa e della cantina, prima e dopo
```

## Perché non si scendeva

| Al seme che ha fermato il programma | Programmi | Che cosa apre il kernel |
|---|---:|---|
| la cantina è larga quanto la sua scala: si scende, ma giù non c'è dove stare | 44 | 32 bastava scavarla prima di guardarla · 3 il piede della scala · 8 la scala spostata · 1 niente |
| la scala sbuca in una stanza dove la porta non arriva | 4 | 2 una porta nel muro · 2 la porta, il pavimento che mancava e la scala |
| dalla porta di casa non si entra | 3 | niente: è un altro difetto |

Il motivo diceva una cosa che non era: **quasi sempre dalla porta si scendeva**. Il contratto di `part-cellar` chiedeva «almeno 44 × 14» voxel, e l'Architetto segna 9 celle × 3 (45 × 15): tolti i
muri e la scala, giù resta una striscia di un voxel. Il kernel quella cantina la scava poi sotto tutta la casa (ADR-0368), ma i controlli guardavano prima.

## Che cosa cambia

- **20 su 51 entrano come sono**, senza un'altra risposta. Senza cantina ne entrerebbero altrettanti: gli altri 31 hanno un difetto loro. La cantina resta fra i motivi di 4 (tre case chiuse, una
  troppo piccola).
- Per che cosa tornano gli altri 31: il pavimento 15 (dodici volte su 29, in tutte le strutture tornate, la casa è larga 45 voxel, nove celle, e ne servono 48), i piani 9, la misura di un'abitazione 6, la
  porta 4, la cantina 4, le stanze chiuse 3, la stanza 2, la varietà 2.
- **Il conto**: 22 risposte in meno nelle tre Genesi (9, 7 e 6), 6,4 $ al listino e 24 minuti. Le strutture sono costate 56 $, tutto 156.
- **Nei mondi salvati** (undici fra il seme, i tre di T743 e quelli delle run 3 e 4; 91 strutture con la cantina, 362 case fra i semi): una sola cambia, la casa contadina di `aurora` alla taglia
  Enorme, ai semi 3 e 4, dove oggi nessuno arriva in cantina: il kernel apre una porta.

## Nel browser

Una copia di `neapolis` di T743 con tre dei 51 programmi nella libreria (`prepara.mjs`), la preview e gli aiuti della console (`browser.js`, con quelli di T714). Le tre case prendono il posto di una
struttura Grande con la cantina vicino alla partenza; il viandante va col passo del kernel dalla strada alla cantina e torna fuori.

| Casa | Che cosa apre il kernel | Scende | Risale |
|---|---|---|---|
| l'emporio di quartiere | la cantina allargata: scaffale, rastrelliera, botte e credenza ([foto](browser/emporio-cantina.jpg)) | 1,19 caselle | sì |
| la caserma dei carabinieri ([da fuori](browser/caserma-fuori.jpg)) | la scala spostata: la tromba ora è lungo il muro, a destra ([pian terreno](browser/caserma-pian-terreno.jpg)), il pavimento di prima è chiuso ([cantina](browser/caserma-cantina.jpg)) | 1,19 | sì |
| la latteria-drogheria | il piede della scala: i muri vecchi restano accanto alle pedate alte ([foto](browser/latteria-cantina.jpg)) | 1,19 | sì |

Nessun punto del cammino si è discostato dalla via trovata, nessun errore del gioco in console. La porta nel muro è provata dai test, non nel browser.
