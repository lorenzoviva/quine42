# La varianza ai semi del gioco, coi semi mescolati (T570, contratto 0.12)

Data: 2026-11-28 · kernel 0.12.0 · ADR: [`ADR-0286`](../../../docs/adr/0286-i-semi-delle-istanze-mescolati.md) · Prima:
[`varianza-dopo.md`](varianza-dopo.md) (T539) · Studio: [`docs/design/markov-allineamento.md`](../../../docs/design/markov-allineamento.md) § 5.2 ·
Nessuna chiamata ai modelli.

T539 ha misurato che i semi 1…N che il gioco dà alle istanze di un modello (`Forms.seedFor`) sono consecutivi e che con semi consecutivi
`System.Random` è correlato: dopo il porto 25 programmi su 368 variavano meno ai semi 1-6 che a sei semi lontani (l'altare runico 0,034
contro 0,386). Dal contratto 0.12 il gioco tiene i semi 1…N ma ogni programma gira col seme mescolato (`instanceSeed`). Qui la stessa misura
di T539, sugli stessi programmi (i cinque universi di `step8.2A-lab3d/universes/`, solo quelli del Concilio, il seme di oggi, il forte, mxgmn
nel riferimento e nel nostro motore), coi programmi come il contratto li fa girare; niente braccio «prima» (`--prima`), che T539 ha già.

```bash
# ai semi del gioco: 1-6 mescolati, come `Forms.request` li dà al motore
npx vite-node lab/scripts/conformita-mj.ts -- --varianza --semi 6 --seme-prima 09f7eb49^ --universi <universi> --solo-concilio \
  --md varianza-0-12/gioco.md --json varianza-0-12/gioco.json
# un altro gruppo di semi del gioco, 7-12 mescolati: quanto sei semi vagano da soli
npx vite-node lab/scripts/conformita-mj.ts -- --varianza --semi 6 --da 6 … --md varianza-0-12/gioco-7-12.md --json varianza-0-12/gioco-7-12.json
# a sei semi lontani (--sparsi), come T539
npx vite-node lab/scripts/conformita-mj.ts -- --varianza --semi 6 --sparsi … --md varianza-0-12/sparsi.md --json varianza-0-12/sparsi.json
# a confronto, programma per programma
npx vite-node lab/scripts/varianza-semi.ts -- varianza-0-12/gioco.json varianza-0-12/sparsi.json --md varianza-0-12/semi.md
npx vite-node lab/scripts/varianza-semi.ts -- varianza-0-12/gioco-7-12.json varianza-0-12/sparsi.json --md varianza-0-12/semi-7-12.md
npx vite-node lab/scripts/varianza-semi.ts -- varianza-0-12/gioco.json varianza-0-12/gioco-7-12.json --md varianza-0-12/gioco-contro-gioco.md
# i programmi che restano sotto a sei semi, a 24 semi: consecutivi, del gioco (1-24 e 25-48), lontani
npx vite-node lab/scripts/conformita-mj.ts -- --varianza --semi 24 [--consecutivi | --da 24 | --sparsi] \
  --solo betulla,credenza,viandante,struttura-il-capanno-di-collaudo--medium,shape-herb,fantasy-altare-runico …
```

Ogni misura a sei semi dura una decina di minuti su questa macchina; quelle a 24 semi sui sei programmi qualche minuto.

## In breve

1. **L'altare runico varia ai semi del gioco come a semi lontani.** A 24 semi: 0,034 ai semi consecutivi, 0,390 ai semi del gioco 1-24 e
   0,390 a quelli 25-48, 0,388 a semi lontani (a sei semi 0,034, 0,459, 0,386). È il caso di T539 (due `one steps="1"` sui primi numeri),
   e il test `tests/instance-seeds.test.ts` lo tiene.
2. **A sei semi il conteggio «varia meno di 0,05» non scende a zero, perché è il rumore di sei semi.** Ai semi del gioco contro i lontani
   varia meno in 20 programmi su 368 (1-6) e 26 (7-12); **due gruppi indipendenti di semi del gioco fra loro danno già 25 e 38**. La cifra
   di T539 (25) era lo stesso rumore più i programmi davvero correlati; la si legge solo programma per programma:

   | confronto (braccio «dopo», 368 programmi) | forma: mediana | dell'altro | varia meno (−0,05) | di più (+0,05) | statici solo nel primo |
   |---|---|---|---|---|---|
   | T539: semi 1-6 consecutivi contro lontani | 0,035 | 0,035 | 25 | 39 | 1 |
   | semi del gioco 1-6 contro lontani | 0,032 | 0,041 | 20 | 48 | 7 |
   | semi del gioco 7-12 contro lontani | 0,037 | 0,041 | 26 | 37 | 1 |
   | semi del gioco 1-6 contro 7-12 (il rumore) | 0,032 | 0,037 | 25 | 38 | 6 |
   | mxgmn (72, riferimento e nostro motore): del gioco 1-6 contro lontani | 0,585 | 0,579 | 2 | 4 | 0 |

3. **Dei 25 programmi che T539 trovava più fermi ai semi 1-6**, ai semi del gioco ne restano sotto i lontani 10 (1-6) e 12 (7-12), 5 in
   tutti e due i gruppi: la betulla, la credenza e il viandante del seme, il capanno di collaudo di orichalcum, l'erba di sidera
   (`shape-herb`). **A 24 semi nessuno dei cinque varia meno ai semi del gioco che a semi lontani** oltre 0,05:

   | programma | semi consecutivi | del gioco 1-24 | del gioco 25-48 | lontani |
   |---|---|---|---|---|
   | seme, altare runico | 0,034 | 0,390 | 0,390 | 0,388 |
   | seme, betulla | 0,627 | 0,633 | 0,616 | 0,678 |
   | seme, credenza | 0,303 | 0,286 | 0,286 | 0,245 |
   | seme, viandante | 0,120 | 0,086 | 0,087 | 0,049 |
   | orichalcum, capanno di collaudo | 0,112 | 0,113 | 0,112 | 0,114 |
   | sidera, erba | 0,490 | 0,520 | 0,507 | 0,497 |
   | aurora, credenza (la stessa lettura) | 0,006 | 0,006 | 0,006 | 0,007 |

   (La betulla a semi lontani è 0,045 sopra quelli del gioco: anche i semi lontani di `--sparsi` sono una progressione, `i × 2654435761`,
   non un'estrazione; il viandante e la credenza stanno dall'altra parte. Il capanno è lo stesso a ogni gruppo: varia poco per ciò che scrive.)
   **Quanti programmi variano meno ai semi del gioco che a semi lontani: zero oltre il rumore**, come atteso.
4. **Universo per universo**, ai semi del gioco 1-6 / 7-12 / lontani: seme 0,023 / 0,022 / 0,023, neapolis 0,062 / 0,044 / 0,054,
   orichalcum 0,051 / 0,077 / 0,077, sidera 0,146 / 0,144 / 0,179, mesa 0,000, aurora 0,003; il forte 0,905 / 0,929 / 0,920. Le mediane
   di un universo a sei semi si muovono di qualche centesimo da un gruppo all'altro.

## Cosa resta

- Per contare a sei semi bisogna confrontare due gruppi indipendenti, non un gruppo con un numero: il rumore è di ±25 programmi su 368.
- I semi lontani di `--sparsi` restano quelli di T539 per poterli confrontare; un'estrazione vera sono i semi del gioco con `--da`.
- I rapporti interi: [`gioco.md`](varianza-0-12/gioco.md), [`gioco-7-12.md`](varianza-0-12/gioco-7-12.md), [`sparsi.md`](varianza-0-12/sparsi.md),
  [`semi.md`](varianza-0-12/semi.md), [`semi-7-12.md`](varianza-0-12/semi-7-12.md), [`gioco-contro-gioco.md`](varianza-0-12/gioco-contro-gioco.md)
  e i 24 semi (`*-24.md`), coi JSON accanto.
