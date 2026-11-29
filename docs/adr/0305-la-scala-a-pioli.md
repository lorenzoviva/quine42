# ADR-0305 — La scala a pioli: un mezzo del luogo per l'arrampicata

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T610 (D3 di T598 chiusa dall'autore: il tombino si sale per una scala a pioli del kernel, senza il mezzo)
- **Estende**: ADR-0252 (l'arrampicata), ADR-0250 (la regola 10)

## Contesto

L'arrampicata (ADR-0252) porta un corpo su o giù per una parete fra due caselle accanto, oltre il gradino e fino a tre caselle, solo con un
mezzo del viandante: la corda impugnata, un bonus `climb`, lo stato che «Altro…» dà. Lo studio del sottosuolo (T598, punto 4) ha mostrato che un
tombino è una salita di 1,81 caselle: con il solo mezzo del viandante una fogna non si raggiunge dalla strada. L'autore ha chiesto una **scala a
pioli** come primitiva del kernel, riusabile dal Concilio in molti contesti (le pareti fra terrazze, le cenge, il tombino), che dia l'arrampicata a
chiunque la usi, senza il mezzo.

## Decisione

1. **La forma**: una cosa del mondo, non un tassello. Un modulo `entity` col campo `ladder` del manifest (`true` o `{ reach }`, i livelli che
   raggiunge, interi oltre il gradino ed entro `CLIMB`), con il suo modello MarkovJunior; nel seme `object.ladder` e `models/ladder.xml` (classe
   `monument`, tre caselle, i pioli a ogni quarto di casella). Un tassello del set strutturale avrebbe legato la scala ai complessi; una cosa del
   mondo la posano il Cartografo, Lua e, domani, chi arreda gli interni, e la legge il kernel in un punto solo.
2. **La posa è del kernel** (`ladderSeat`): dovunque nasca, la scala si appoggia alla parete più vicina entro 1,6 caselle, al piede, sul bordo della
   casella e girata verso la parete di un quarto di giro (`form.yaw`); i due lati camminati e non solidi, il dislivello oltre il gradino ed entro la
   portata della scala. Dove nessuna parete è vicina non c'è: `world.spawn` di Lua dà nil, un piano non la mette (regola 10: ciò che sembra una
   scala si sale). La parete di una scala si legge dalla sua posizione e dal suo giro (`ladderFace`), senza un componente nuovo: lo specchio la
   trova come il server.
3. **L'uso è dell'arrampicata**: `climbOffer` vede la scala appoggiata sul lato fra le due caselle come mezzo del luogo, con la sua portata per
   chiunque stia lì; il corpo sale lungo la scala, con i tempi della corda e **metà della fatica** (`LADDER_FATIGUE`); la caduta, le mani impegnate,
   la stanchezza come per la corda. «Sali la scala», «Scendi la scala» nel menu della casella sopra o sotto e in quello della scala (`climbTarget`
   le dà l'altro capo). Nessuna azione nuova: resta `_climb`, e in molti il server rifà l'arrampicata sul suo mondo con le sue scale (V-047).
4. **Il Concilio**: il Cartografo vede la scala nel catalogo col tipo `ladder` e una riga che dice dove serve; il kernel le dà la casella al piede di
   una parete del luogo, di preferenza una che porta a un'enclave tenuta. Il Cartografo dei modelli locali (`MockAiModels`) la tiene fuori dalle sue
   estrazioni, come i veicoli (i mondi offline restano quelli di prima), e la mette solo dove il luogo tiene un'enclave. Nessuna API nuova di Lua:
   basta `world.spawn`.
5. Il client riceve del manifest solo `ladder.reach` (regola 8f, `files.ts`). Kernel 0.12.17: un campo facoltativo nuovo, gli universi del contratto
   0.12 restano buoni.

## Conseguenze

- Una parete fino a tre caselle con la sua scala si sale e si scende senza corda; una scala più alta di `CLIMB` il validatore la rifiuta, una più
  corta della sua parete non è un mezzo.
- **Le persone non la usano**: vanno sulla rete dei gradini, che non conta le scale; un'enclave con la scala resta un'enclave per la rete.
- **Solo le pareti del terreno**: l'arrampicata non parte dai piani di un modello, e così la scala. Il tombino di un complesso (T612) dovrà portare
  l'arrampicata sui piani dei voxel e leggervi la scala con la stessa `climbOffer`; lo Scenografo e l'Architetto la posano quando ci sarà.
- I test: `tests/scala-a-pioli.test.ts` (puri, validatore, l'altopiano sintetico, il piano del Cartografo, il multigiocatore).
