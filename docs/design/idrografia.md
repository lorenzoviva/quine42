# L'idrografia vera: sorgenti, torrenti, fiumi nelle valli, laghi nelle conche, come strato della catena delle scale (T698)

Data: 2026-12-14 · Richiesta: l'autore, 6/12, rispondendo a D7 di T679 («A, prepariamo già i tasks per questo studio»): i canali entrano nella
catena delle reti, l'idrografia vera è uno studio a parte perché cambia la bozza del seme, e quindi il contratto · Nasce da: la catena delle
scale ([`catena-delle-scale.md`](catena-delle-scale.md), T696: lo strato 2, «il terreno», e il § 6.5, un fiume come rete con l'appoggio
`field`), le reti ([`reti-su-piu-blocchi.md`](reti-su-piu-blocchi.md), T679: i canali e i ponti), il rilievo vero
([ADR-0256](../adr/0256-il-rilievo-vero.md), [ADR-0258](../adr/0258-l-acqua-di-ogni-luogo-col-rilievo-vero.md)), un pelo solo per l'acqua
ferma ([ADR-0358](../adr/0358-un-pelo-solo-per-l-acqua-ferma.md)), l'acqua che scorre ([ADR-0094](../adr/0094-il-motore-dell-acqua.md),
[ADR-0328](../adr/0328-l-acqua-che-scorre.md)), l'arcipelago ([ADR-0229](../adr/0229-l-arcipelago.md)), la regola 10
([ADR-0250](../adr/0250-la-regola-10-della-rete-e-delle-enclavi.md)), la direzione
([ADR-0342](../adr/0342-l-ia-scrive-la-libreria-il-kernel-compone-il-mondo.md)) · Misure e prova: `lab/scripts/idrografia.ts`,
`lab/scripts/idrografia-prova.ts` e `lab/idrografia/`, le uscite in [`lab/idrografia/`](../../lab/idrografia/README.md) · Domande:
[`docs/pipeline/domande/T698.md`](../pipeline/domande/T698.md).

Niente codice del gioco: il codice nuovo sta solo in `lab/` (il generatore riceve due funzioni in più solo nel laboratorio). Nessun modello
chiamato. Le misure sugli universi sono su **copie** dei sei della run 4 (`neapolis`, `orichalcum`, `sidera`, `aurora`, `thalassa`, `astra`,
clonati nel worktree): gli originali non sono stati toccati. I dettagli di oggi sono in [`acqua.md`](../architettura/acqua.md),
[`rilievo.md`](../architettura/rilievo.md), [`geografia.md`](../architettura/geografia.md), [`automi.md`](../architettura/automi.md),
[`fisica.md`](../architettura/fisica.md) e [`rete.md`](../architettura/rete.md).

## In breve

1. **Oggi un fiume è una linea di livello di un rumore**: le caselle dove `|rumore(x/55, y/55) − 0,5| < 0,014`. Non sa dove sia il mare né il
   rilievo: gira in **anelli chiusi** (6 pezzi su 62 nella bozza delle colline, 6 su 34 in quella del rilievo vero), si spezza da sé (63 volte
   in un quadrato di 40 × 40 luoghi perché due caselle si toccano solo d'angolo, 1 282 caselle perché arriva prima la spiaggia, una roccia, un
   monte) e tocca il mare solo per caso: **un pezzo su sette** nelle colline, uno su quattro nel rilievo vero (§ 2.1).
2. **I programmi degli ambienti lo mangiano**: il borgo trasforma in prato il 60 % dell'acqua, la fortezza, il maneggio e la caserma tutta,
   la locanda e la piramide pure. In `aurora` i fiumi visti passano da 6 pezzi nella bozza a 19 nei piani, e 17 fini su 20 sono «mangiato da
   un programma»; resta uno **spezzone** sull'orlo fermo del luogo (§ 2.2).
3. **Col rilievo vero il fiume sale e scende**: sul pianeta Ocra Bassa di `astra` un fiume attraversa fino a 57 livelli (14 caselle) di
   rilievo; il kernel gli dà 13 peli diversi e 120 salti d'acqua oltre il gradino, che **si nuotano in salita** (la rete unisce l'acqua a
   ogni livello); si esce a nuoto solo dal **57 %** delle sue rive (30 % col salto, 12 % sono muri). Nella bozza del rilievo vero la metà
   dei pezzi di fiume scavalca più di 45 livelli. Nelle colline, che non hanno valli, il problema non c'è: il rilievo sotto un fiume varia di 2-6
   livelli (§ 2.1, § 2.2).
4. **I laghi non stanno nelle conche**: lo stagno è un altro rumore (`h < 0,3`). Nelle colline lo 0-10 % degli stagni visti sta dove il
   rilievo ha una conca, nel rilievo vero il 17-22 %; gli altri stanno su un pendio, e il kernel li spiana al loro punto più basso (§ 2.2).
5. **I fiumi dividono i luoghi e la gente non nuota**: da 19 a 32 luoghi visti per universo di terra (5 nell'arcipelago) hanno la terra
   divisa in parti che solo il nuoto unisce, fino a 12 con case sulle due rive (§ 2.2). Nell'arcipelago la spiaggia del kernel taglia ogni
   ruscello due caselle prima del mare.
6. **La proposta: uno strato nuovo della catena, «2a, l'idrografia»** fra la natura e il terreno (§ 3). Il kernel prepara un **foglio
   idrografico** (celle di un terzo di luogo su 48 × 48 luoghi), lo inonda dal mare (Barnes 2014): ogni cella sa dove va la sua acqua e a che
   livello, una conca si riempie fino all'orlo ed è un lago; la pioggia del clima, meno ciò che la terra secca si riprende, si somma a valle in
   una **portata**; dove basta, nasce un fiume, dalla **sorgente** alla **foce**, a un lago, o a dove il deserto lo beve. Il **corso** si
   disegna poi casella per casella, largo quanto la portata, coi **meandri**, i **salti** dove il rilievo cade, i **delta** sulle coste piatte
   (§ 4).
7. **La prova** (§ 4.5): sui fogli di 48 × 48 luoghi di due semi per le colline, due per il rilievo vero e uno per l'arcipelago **nessun livello
   sale a valle** (lo garantisce l'inondazione), ogni fiume finisce in mare, in un lago, in un altro fiume, al bordo del foglio o dove si
   secca; il **70 %** dei fiumi delle colline arriva al mare, nel rilievo vero il 46 % e un altro 41 % in un **lago di conca** (39 laghi, 16
   salati che non versano); tutti i ruscelli delle isole. Costa **38 ms** inondare un foglio, **0,9 ms a luogo** campionare le colline e
   **7 ms** il rilievo vero del generatore: una volta, alla Genesi.
8. **Nelle colline il fiume si scava la sua valle da sé**: le rive sotto il pelo sono l'11-13 % e mai più di 2 livelli sotto (l'argine:
   il kernel già alza la terra accanto all'acqua), quelle oltre il gradino il 3-6 %, con al più 3 livelli da togliere. Nel **rilievo vero**
   il fiume chiede terra da togliere (valli e **gole**: 236-375 rive oltre quattro gradini a foglio) e ha **cascate** vere (32-48 a foglio,
   fino a 17 livelli): la regola 10 deve dire come si passano (§ 5).
9. **La regola 10 coi fiumi** (§ 5): si nuota sempre di traverso; si **guada** un ruscello dove un sentiero lo attraversa; si passa sul
   **ponte** (quelli delle reti, e una passerella dove un luogo abitato è diviso); una **cascata oltre il salto non si risale a nuoto**, la
   riva ha il suo sentiero. Oggi la rete unisce l'acqua a ogni livello: è la riga da cambiare.
10. **I canali, l'acqua che scorre, le reti** (§ 6): il fiume è la rete con l'appoggio `field` del § 6.5 della catena, di rango più alto di
    ogni strada (è natura, nasce prima); le strade lo attraversano coi ponti sui fronti; un canale parte da un fiume o dal mare al loro pelo;
    la **corrente** di un fiume la dà la sua portata, senza far girare l'automa; dove il mondo ha l'acqua come automa, le sorgenti del
    disegno tengono i livelli e le rapide restano aperte.
11. **Il contratto** (§ 7): la bozza cambia, quindi un piano nuovo porta un segno (`hydro`) e uno di prima si posa sulla bozza di prima, come
    per i climi e la natura. Sui sei universi l'idrografia decisa dal solo seme cadrebbe **da un luogo visto su quattro a uno su tre** (56
    di `neapolis`, 42 di `aurora`, 39 di `orichalcum`, 36 di `sidera`, 6 di `thalassa`); **girandoci attorno** (il visto come un muro, i
    fiumi vecchi che ne escono come sorgenti) i 33 fiumi vecchi che lasciano il visto arrivano al mare in 29 casi, nessun lago si ferma contro
    il visto, nessuna cella resta chiusa. Il consiglio è questo, per tutti gli universi (D1).
12. **La catena** (§ 8): otto task, **I1-I8**, circa il **40 %**, senza prova pagata (l'idrografia non chiama modelli). Il primo, il foglio
    idrografico puro, può partire subito; quelli che toccano la bozza e i luoghi stanno **prima della sede delle reti** (C8 della catena delle
    scale), perché le strade nascano coi loro ponti. Le domande sono cinque (§ 9).

## 1. Che cosa c'è oggi

Guardato nel codice, dall'alto in basso.

- **Il generatore** (`universe/modules/world.terrain/logic.lua`, identico nelle sei copie): `tile_at` decide ogni casella nell'ordine il
  centro (sempre prato), il mare (`cont < 0,24`, il rumore del continente a scala 120), la costa (`cont < 0,28`: acqua bassa dove `h < 0,45`,
  sabbia altrove), nel rilievo vero il fiume prima di ogni altra cosa, nelle colline prima il monte (`h > 0,8`) e la roccia (`h > 0,73`), poi
  il fiume (`|vnoise(x/55, y/55) − 0,5| < 0,014`), la strada, e nei climi lo stagno o l'oasi (`h < 0,3`, il rumore `fbm` delle caselle).
  `relief_at` (il rilievo vero, ADR-0256) dà all'acqua bassa del fiume e dello stagno la **superficie delle sue rive** e il letto 2-7 livelli
  sotto: un fiume sale e scende col terreno.
- **Il kernel nelle colline** (`worldLevels`, T51a): ogni massa d'acqua, unita oltre i bordi dei luoghi caricati, sta **piana al livello della
  sua casella più bassa**, e la terra scende verso di lei di due livelli a casella (le rive). Dipende da ciò che è caricato: un fiume che
  scende più in basso in un luogo appena caricato abbassa tutto il fiume.
- **Il kernel nel rilievo vero** (`Relief.still`, ADR-0358): l'acqua divisa in masse dove le superfici vicine stanno entro un gradino, ogni
  massa al pelo della sua casella più bassa; fra due masse a più di un gradino, dove il rilievo ha il dirupo, una **cascata**
  (`fallBetween`). Un fiume che scende piano è una massa sola: il suo pelo è quello della foce, e a monte l'acqua sta sotto le rive.
- **L'arcipelago** (`islandDraft`, `islandRelief`, ADR-0229): il kernel disegna le isole sopra il generatore, con la spiaggia (`BEACH`, 2
  caselle) e l'acqua bassa attorno; dentro, i fiumi e gli stagni del generatore, sulla cupola dell'isola.
- **I programmi degli ambienti** (`layout`): l'orlo di una casella è fermo, il resto lo riscrivono; molti trasformano l'acqua in terra (il
  borgo il 60 %, fortezza, maneggio, caserma, locanda, piramide tutta, la costa delle secche in secca), altri ne disegnano (il canale, il
  lago, la fontana, la serra).
- **La rete del luogo** (`network.ts`, ADR-0250): due caselle d'acqua si uniscono sempre, «whatever lies under it»; il nuoto è di tutti, le
  persone non nuotano.
- **L'acqua che scorre** (`water.ts`, ADR-0094; `currents.ts`, ADR-0328): un automa che si sveglia dove qualcosa cambia; dove il mondo dichiara
  un `flow`, il disegno dei luoghi è una sorgente che tiene il suo livello (`rest`), le cascate sono chiuse (`SHUT`), la corrente porta chi
  nuota e gli scafi. Nessuno dei sei universi dichiara un `flow`.

## 2. Le misure

### 2.1 La bozza del generatore, lontano da ciò che si è visto

`lab/scripts/idrografia.ts --bozza` disegna un quadrato di 40 × 40 luoghi attorno al centro (720 × 720 caselle) come la bozza lo ha, per tre
nature col seme dei sei universi (1337), e separa la **linea del fiume** (ciò che il rumore vuole) da ciò che la bozza ne fa.

| | colline | rilievo vero, continente | arcipelago |
|---|---|---|---|
| la linea del fiume: caselle d'acqua | 12 515 su 13 797 (91 %) | 13 194 su 13 797 (96 %) | 1 378 (solo dentro le isole) |
| interrotta da | spiaggia 603, roccia 494, monte 185 | spiaggia 603 | — |
| pezzi (vicini di lato · contando gli angoli) | 62 · 51 | 34 · 28 | 21 · 18 |
| anelli chiusi, senza un capo né una foce | 6 | 6 | 1 |
| pezzi che toccano il mare | 9 | 8 | **0** |
| dove finiscono: solo un angolo · la spiaggia, una roccia, il centro · in mare · in uno stagno | 63 · 23 · 5 · 5 | 24 · 13 · 5 · 1 | 18 · 2 · 0 · 4 |
| il rilievo sotto un pezzo, fra il punto più basso e il più alto (livelli; mediana · massimo) | 3 · 6 | **45 · 60** | 12 · 62 |
| stagni dove il rilievo ha una conca (il pelo al punto più basso dell'orlo li coprirebbe tutti) | 7 su 153 (5 %) | 18 su 105 (17 %) | 5 su 23 (22 %) |
| mare aperto | 31,5 % | 31,5 % | 91 % |

![La bozza del rilievo vero col seme 1337, 40 × 40 luoghi: in blu i fiumi, in celeste gli stagni, in chiaro i massicci; i punti rossi dove la linea del fiume si spezza da sé](../../lab/idrografia/foto/bozza-vero-1337.png)

La carta dice tutto: i fiumi del rilievo vero corrono **sopra i massicci** (le macchie chiare), fanno anelli attorno a niente, costeggiano il
mare senza entrarci e finiscono sulla spiaggia (i punti rossi). Nell'arcipelago nessuno tocca il mare: la spiaggia di due caselle del kernel
circonda ogni isola.

### 2.2 Ciò che si è visto, nei sei universi

`lab/scripts/idrografia.ts --oggi` posa ogni piano com'è e guarda ogni casella d'acqua: da dove viene nella bozza, che cosa ne ha fatto il
programma, a che livello la mettono i piedi (`groundAt`). `astra` è misurato per fascia: l'orbita (144 luoghi, solo l'acqua di una serra) e
il pianeta Ocra Bassa (136 luoghi, rilievo vero).

| | `neapolis` | `orichalcum` | `sidera` | `aurora` | `thalassa` | `astra` · Ocra Bassa |
|---|---|---|---|---|---|---|
| luoghi visti · rilievo | 243 · colline | 111 · colline | 107 · colline | 119 · colline | 135 · vero, isole | 136 · vero |
| caselle d'acqua nei piani | 23 048 | 4 170 | 6 717 | 5 422 | 38 804 | 14 989 |
| di cui del fiume della bozza | 1 455 | 561 | 610 | 809 | 2 | 1 014 |
| acqua della bozza tolta dai programmi (del fiume) | 103 (11) | 1 199 (219) | 485 (46) | 1 371 (170) | 346 (0) | 370 (81) |
| … diventata costruito · terra · alberi e roccia | 37 · 49 · 17 | 1 011 · 50 · 138 | 133 · 352 · 0 | 615 · 478 · 278 | 189 · 157 · 0 | 230 · 140 · 0 |
| pezzi di fiume: nella bozza → nei piani | 14 → 15 | 6 → 13 | 6 → 8 | 6 → **19** | 2 → 2 | 4 → 9 |
| anelli chiusi · pezzi che toccano il mare | 1 · 2 | 1 · 0 | 1 · 0 | 4 · 0 | 0 · 0 | 1 · 0 |
| fini «mangiato da un programma» · della bozza stessa · al limite del visto | 0 · 9 · 4 | 9 · 4 · 2 | 2 · 7 · 3 | **17** · 0 · 0 | 0 · 0 · 0 | 12 · 1 · 1 |
| rilievo sotto un pezzo (livelli, mediana · massimo) | 3 · 5 | 2 · 4 | 2 · 4 | 2 · 4 | — | **20 · 57** |
| peli diversi in un pezzo (massimo) · salti d'acqua oltre il gradino | 1 · 0 | 1 · 0 | 1 · 0 | 1 · 0 | — | **13 · 120** (fino a 12 livelli) |
| rive di fiume da cui si esce a nuoto (entro un gradino) | 100 % | 99,6 % | 100 % | 100 % | — | **57,4 %** (30,5 % col salto, 12,1 % muro) |
| rive di stagno da cui si esce a nuoto | 100 % | 97,4 % | 100 % | 100 % | **56,3 %** (37 % muro) | 91,3 % |
| laghi e stagni in una conca | 4 su 40 | 0 su 21 | 0 su 14 | 0 su 19 | 0 su 2 | 1 su 5 |
| luoghi che un fiume attraversa da un lato all'altro | 44 | 23 | 21 | 26 | 0 | 31 |
| luoghi la cui terra solo il nuoto unisce · con case sulle due parti | 32 · 0 | 20 · 3 | 20 · 6 | 19 · 3 | 5 · 3 | 26 · **12** |
| acqua sul limite del visto, a tratti: fiume · stagno · mare | 10 · 4 · 7 | 5 · 7 · 4 | 5 · 12 · 1 | 4 · 5 · 2 | 0 · 0 · 9 | 5 · 2 · 3 |
| colline: caselle d'acqua che rete del luogo e piedi mettono a livelli diversi | 457 in 35 luoghi | 340 in 28 | 265 in 23 | 245 in 26 | — | — |

![Il visto di aurora: in blu il fiume tenuto, in arancio quello che i programmi hanno mangiato, in celeste gli stagni; i punti arancio sono le fini «mangiato da un programma»](../../lab/idrografia/foto/oggi-aurora.png)

### 2.3 Che cosa dicono

1. **Nessun fiume ha un capo e una foce.** Una linea di livello di un rumore non ha né l'uno né l'altra: o è un anello, o va avanti senza fine.
   Il mare lo tocca per caso (nella bozza un pezzo su sette nelle colline, uno su quattro nel rilievo vero; nel visto due pezzi su 15 in
   `neapolis`, nessuno negli altri).
2. **Si spezza da sé e lo spezzano.** La bozza lo rompe dove due caselle si toccano d'angolo (per i piedi è un ponte, per l'acqua no), dove
   prima viene la spiaggia, la roccia o il centro; poi i programmi degli ambienti lo mangiano dentro i luoghi e lasciano lo spezzone sul loro
   orlo fermo. È ciò che l'autore ha visto: «dove si interrompono».
3. **Sale.** Nelle colline il rilievo è basso (un fiume passa su 2-5 livelli) e il kernel spiana tutto al punto più basso: il fiume non sale,
   ma il suo pelo dipende da quali luoghi sono caricati, e la rete del luogo da solo lo vede altrove fino a 2 livelli (245-457 caselle per
   universo). Nel rilievo vero il fiume scavalca i massicci (mediana 45 livelli nella bozza, 57 sul pianeta visto): il kernel ne fa una scala
   di masse ferme, coi salti che si nuotano in su e in giù e le rive che diventano muri.
4. **I laghi stanno dove capita**, quasi mai nelle conche del rilievo (5-22 %); nelle colline una conca profonda non c'è proprio.
5. **Il fiume taglia il luogo, non il mondo.** Divide la terra di un luogo in due parti che solo il nuoto unisce (fino a 32 luoghi per
   universo); dove ci sono case sulle due rive (fino a 12) la gente del luogo non passa. Nessun ponte, nessun guado nasce per lui.
6. **L'arcipelago ha i fiumi del continente** sotto le sue isole: ruscelli che la spiaggia taglia, stagni sui pendii delle cupole (in
   `thalassa` il 37 % delle loro rive è un muro).
7. **La regola 10 non regge le cascate**: due caselle d'acqua si uniscono a ogni livello, quindi si nuota su per un salto di 12 livelli (e
   per le cascate fra due luoghi del Far West fino a 47, T504). Con fiumi veri le cascate saranno di più.

## 3. L'idrografia nella catena delle scale

### 3.1 Dove sta

La tabella degli strati di [`catena-delle-scale.md`](catena-delle-scale.md) (§ 2.1) diceva allo strato 2: «c'è; l'idrografia vera è `T698`».
L'idrografia non può stare **nello** strato 2: il terreno si decide luogo per luogo, un fiume no. Sta in uno strato suo, **2a**, fra la carta
(1) e il terreno (2):

| | Strato | Cella | Riceve | Decide | Consegna | Chi lo scrive |
|---|---|---|---|---|---|---|
| 2a | **l'idrografia** | la cella del foglio idrografico (6 × 6 caselle) | il seme, il rilievo campionato, il mare, la pioggia del clima, le premesse dell'ambientazione, il visto (§ 7) | i bacini, le sorgenti, i fiumi con la portata e il pelo, i laghi, i salti, le gole, i delta, i guadi | a ogni luogo i suoi **fronti d'acqua** (dove un fiume passa ciascuno dei quattro lati, largo quanto, a che pelo), i suoi laghi, le sorgenti; alle reti (3) i fiumi come linee da attraversare; al terreno (2) dove scavare la valle | il kernel, coi parametri della libreria (§ 4.6) |

Riceve da sopra e dal seme, mai da sotto né da ciò che è caricato (la prima conseguenza del § 2.4 della catena): un luogo sa i suoi fiumi senza
sapere che cosa c'è attorno.

### 3.2 Con le primitive della catena

Le dieci primitive comuni (catena delle scale, § 2.3), a questa scala:

| Primitiva | Nell'idrografia |
|---|---|
| il foglio | il **foglio idrografico**: celle di 6 caselle (tre a luogo) su 48 × 48 luoghi; il kernel lo prepara col livello della terra (il più basso della cella), il mare, la pioggia |
| la partizione coi minimi | i **bacini**: la terra divisa fra le foci; i minimi sono la portata di un ruscello, la profondità e le celle di un lago |
| lo scheletro e le sue fasce | la **rete dei fiumi** è lo scheletro di un bacino; le fasce sono le **rive** (una o due caselle dove non si costruisce) |
| la porta | il **guado**, il **ponte**, la **passerella**, il sentiero della **cascata**; e la foce, la porta del bacino |
| il posto | lungo la riva: il mulino, il lavatoio, il pontile, la pesca; alla sorgente la fonte |
| il collaudo col cammino | la regola 10 (§ 5): ogni luogo unito a piedi o a nuoto, le persone coi loro guadi e ponti, nessuna cascata risalita |
| il sorteggio col sale | i meandri, le sorgenti, i rami del delta, la forma dei laghi |
| la firma | il foglio si **scrive** nell'universo la prima volta (§ 4.1) e il piano di un luogo dice `hydro` (§ 7) |
| le premesse e i minimi | per ambientazione: pioggia, evaporazione, quanto è grande un ruscello, quanto è profondo un lago, i delta, i letti asciutti (§ 4.6) |
| il ripiego a scalini | il corso che non si posa sul rilievo del luogo resta quello del foglio, a tratti diritti; un foglio che non si fa lascia la bozza di oggi (mai un mondo senz'acqua dove oggi ne ha) |

### 3.3 Il passo

**Prepara** il foglio (i campioni del generatore e del kernel) → **esegui** l'inondazione e la portata → **leggi** i fiumi, i laghi, i salti →
**controlla** le premesse (un fiume arriva da qualche parte, nessun livello sale a valle, nessun lago oltre la sua profondità) → **collauda**
(la regola 10 sul foglio: ogni salto oltre il salto ha la sua riva, ogni luogo diviso il suo guado) → **consegna** a ogni luogo i suoi fronti
→ **firma** il foglio nell'universo. È il passo della massa e della planimetria, a una scala più grande del luogo.

## 4. La proposta: l'idrografia dal rilievo

### 4.1 Il foglio idrografico

- **La cella** è di 6 × 6 caselle, tre per lato di luogo: abbastanza fine perché un fiume giri dentro un luogo, abbastanza grossa perché un
  foglio di 48 × 48 luoghi sia di 20 736 celle (un'inondazione di 38 ms).
- **Il foglio** copre 48 × 48 luoghi (864 caselle di lato), il primo centrato sull'origine. I mondi visti finora stanno entro 15 luoghi dal
  centro (`neapolis`, il più grande, da −8 a 14): un foglio basta per molto. Il mondo però non ha fine: i fogli dopo il primo nascono quando un
  luogo li chiede, e prendono come fissi i **fronti** dei fogli già scritti (un fiume che esce da uno entra nell'altro dove ne è uscito). La
  decisione dipende dall'ordine in cui il mondo si esplora: è ammessa perché è presa **una volta e scritta**, dal mondo (il server), mai da un
  client, come una tratta posata sulla terra vista (catena delle scale, § 7.3).
- **La firma**: il foglio si scrive nell'universo (`world/hydro/<foglio>.json`, un percorso ammesso dalla regola 8c sotto `world/`): i fiumi
  come elenchi di celle con la portata e il pelo, i laghi col loro livello, i fronti sul bordo. Poche decine di KB. Così un generatore o un
  kernel che cambiano non spostano un fiume già visto, e il client sottile li riceve come oggi riceve il rilievo.
- **Non dal solo calcolo, perché**: il calcolo puro dà lo stesso foglio a tutti i kernel, ed è la via del primo foglio; ma i fogli dopo, il
  visto (§ 7) e la crescita di un generatore lo rendono una scelta presa una volta.

### 4.2 I bacini

1. **Il campione**: per ogni cella il livello della terra (il più basso delle sue 36 caselle: le colline del kernel, o il rilievo vero del
   generatore, con le isole del kernel sopra nell'arcipelago), se è mare aperto, la pioggia (l'umidità del clima della bozza). Due funzioni del
   generatore in più, una sola chiamata per riga di celle: è il «foglio che il kernel prepara».
2. **L'inondazione dal mare** (Priority-Flood, Barnes 2014): dalle celle di mare, la più bassa prima, ogni cella raggiunta prende come livello
   il più alto fra il suo e quello della cella da cui l'acqua la raggiunge, e lì manda la sua acqua (a otto vicini: il corso poi si disegna
   liscio). Il risultato è un albero di drenaggio dove **nessun livello sale a valle** e dove una conca si riempie fino al suo orlo.
3. **Un piccolo rilievo del seme** (±0,75 livelli, un rumore di quattro celle) si somma al campione solo per l'inondazione: nelle piane delle
   colline l'acqua trova una via che serpeggia invece della linea diritta dell'ordine di inondazione.
4. **I laghi**: una conca profonda almeno 2 livelli e larga almeno 3 celle è un lago, al livello del suo orlo; le conche più piccole il fiume le
   attraversa tagliandone l'orlo. Un lago più profondo di 8 livelli sul suo fondo resta profondo 8 e il fiume che ne esce **incide l'orlo in
   una gola**: una piana chiusa da massicci non diventa un mare interno.
5. **La portata**: la pioggia di ogni cella, meno ciò che la terra secca si riprende (`evaporazione × secchezza²`), si somma lungo l'albero
   dall'alto in basso. Un lago dove la terra beve più di ciò che arriva **non versa**: è un lago salato, e sotto di lui non nasce un fiume. Un
   fiume che attraversa il deserto si assottiglia e si può **seccare**: oltre, un letto asciutto.
6. **I fiumi**: dove la portata arriva a quella di un ruscello (24 celle di pioggia piena, quasi tre luoghi di bacino) nasce un fiume, con la
   sua **sorgente**; scende fino al mare (la **foce**), a un lago, a un fiume più grande (un **affluente**), al bordo del foglio o a dove si
   secca. Largo da 1 casella (il ruscello) a 7 (il fiume grande), col logaritmo della portata.
7. **I salti**: dove il pelo cade più di un gradino fra due celle del corso c'è una **cascata**; oltre il salto (4 livelli) non si risale (§ 5).
8. **I delta**: un fiume grande (portata 220) che arriva al mare con le ultime tre celle entro 2 livelli dal mare si apre in rami.

### 4.3 I corsi

Il corso di un fiume dentro un luogo è lo strato sotto, ma lo decide ancora l'idrografia: una linea per i centri delle sue celle, smussata due
volte (Chaikin), coi **meandri** (un'onda lunga quattro celle, larga quanto il fiume permette, che si spegne alle sue estremità e dove
l'acqua cade), timbrata larga quanto la portata. Il pelo di ogni punto è quello della sua cella (un punto a un quarto dalla cella ne prende il
livello): **non sale mai a valle**. Dove due acque si incontrano tiene la casella la più bassa (l'affluente cade nel fiume). La sorgente è una
pozza di una casella. I laghi prendono le caselle delle loro celle e di quelle attorno che stanno sotto il loro livello.

A ogni luogo l'idrografia consegna i **fronti** (dove ogni fiume passa ciascuno dei suoi lati, largo quanto, a che pelo): sono calcolati dal
foglio, non dal luogo, quindi due luoghi vicini li hanno uguali in ogni ordine di caricamento. Il luogo posa il corso fra i suoi fronti; le
sue caselle d'acqua sono **ferme** per il programma dell'ambiente, come oggi l'orlo e la fascia di un blocco: un borgo non può più mangiarle.
Il terreno (lo strato 2) **scava la valle**: la riva sotto il pelo si alza al pelo (l'argine: le colline lo fanno già), quella oltre il gradino
si abbassa fino a un gradino sopra (la valle), tranne dove è una gola, che resta muro col suo sentiero (§ 5).

### 4.4 Le tre nature

- **Le colline** (le ambientazioni di oggi tranne Far West, Pirati e Spazio; i quattro universi di terra): il rilievo del kernel non ha valli
  alla scala dei fiumi (varia di 2-6 livelli sotto un fiume) né conche profonde. L'idrografia ci mette i fiumi che vanno al mare e il fiume si
  scava la sua valle nelle colline (le rive da alzare o abbassare mai più di 2-3 livelli: § 4.5). **Laghi nelle conche non ce ne sono** (zero
  sui due semi provati): nelle colline un lago è una scelta delle premesse, non del rilievo (D2).
- **Il rilievo vero** (Far West, Pirati, i pianeti): le conche fra i massicci tengono i laghi (39 e 37 a foglio), quelli delle terre secche
  non versano (16 e 27), i torrenti scendono i gradoni dei massicci a **cascate** (32-48 a foglio), i fiumi passano i massicci per le
  **gole**. Il rilievo va scavato: è il lavoro più grosso (§ 4.5, § 8).
- **L'arcipelago**: ogni isola è un bacino; i ruscelli scendono la cupola e si gettano in mare, spesso con una cascata (18 salti, fino a 57
  livelli: la cupola cade sulla spiaggia). La spiaggia del kernel deve **lasciar passare la foce**. Le isole sono piccole per una cella di 6
  caselle: per loro la cella giusta è di 3.

### 4.5 La prova

`lab/scripts/idrografia-prova.ts` campiona un foglio di 48 × 48 luoghi del seme col generatore del seme (nessuna Genesi, nessuna chiamata) e
fa girare `lab/idrografia/bacini.ts`. Due semi per le colline e per il rilievo vero, il seme dei sei universi per l'arcipelago.

| | colline 1337 | colline 2024 | rilievo vero 1337 | rilievo vero 2024 | arcipelago 1337 |
|---|---|---|---|---|---|
| fiumi · sorgenti · delta | 69 · 33 · 6 | 49 · 22 · 2 | 80 · 35 · 2 | 51 · 22 · 2 | 16 · 4 · 0 |
| dove arrivano, affluenti compresi: mare · lago · bordo del foglio · si seccano | **48** · 0 · 21 · 0 | **36** · 0 · 12 · 1 | **37** · 33 · 10 · 0 | **24** · 17 · 9 · 1 | **16** · 0 · 0 · 0 |
| livelli che salgono a valle | **0** | **0** | **0** | **0** | **0** |
| laghi (che non versano) | 0 | 0 | 39 (16) | 37 (27) | 1 (0) |
| salti oltre il gradino (oltre il salto; il più alto, livelli) | 0 | 0 | 48 (36; 16) | 32 (22; 17) | 18 (12; 57) |
| celle di fiume in una gola | 0 | 0 | 14 | 35 | 0 |
| luoghi con acqua · attraversati da un fiume · con un fiume di 4 caselle o più | 17 % · 14 % · 177 | 11 % · 9 % · 94 | 21 % · 8 % · 123 | 14 % · 6 % · 74 | 1,4 % · 0,3 % · 0 |
| rive sotto il pelo (l'argine; al più) | 11 % (2) | 13 % (1) | 23 % (21) | 23 % (23) | 40 % (28) |
| rive oltre il gradino (la valle; oltre quattro gradini) | 3 % (0) | 6 % (0) | 14 % (236) | 17 % (375) | 16 % (7) |
| campioni · inondazione · corsi | 0,9 ms a luogo · 38 ms · 15 ms | 0,9 · 34 · 11 | 6,7 ms a luogo · 39 · 30 | 6,2 · 37 · 17 | 6,8 · 39 · 5 |

![Le colline col seme 1337, 48 × 48 luoghi: i fiumi dalle sorgenti al mare, coi delta (in celeste chiaro); i segni viola dove un fiume esce dal foglio](../../lab/idrografia/foto/prova-collinare-1337.png)

![Il rilievo vero col seme 1337: i laghi nelle conche fra i massicci (in celeste), quelli che non versano (in bianco), i fiumi coi loro salti (i segni rossi oltre il salto, arancio entro)](../../lab/idrografia/foto/prova-vero-1337.png)

![Dieci luoghi del rilievo vero da vicino, a tre pixel a casella: un torrente scende i gradoni a cascate, un fiume grande serpeggia e si getta in un lago](../../lab/idrografia/foto/prova-vero-1337-zoom.png)

Che cosa ha insegnato:

1. **L'inondazione dal mare fa da sé quasi tutto ciò che l'autore chiede**: sorgenti, fiumi che scendono, laghi nelle conche, foci. Il resto
   (salati, secche, delta, gole) sono poche righe sopra di lei.
2. **Le colline non hanno valli**: senza il piccolo rilievo del seme l'acqua delle piane corre in linee diritte (la prima prova); con lui
   serpeggia. Il fiume vi si scava la valle con meno di 3 livelli di terra mossa per casella.
3. **Il rilievo vero è il caso difficile**: un quarto delle rive sta sotto il pelo vicino ai salti, perché il corso è disegnato dalle celle e il
   dirupo sta fra due caselle di una cella: la caduta va posata sulle caselle del dirupo, non a metà del tratto. È il lavoro del corso sul
   rilievo del luogo (I2). Le gole (236-375 rive oltre quattro gradini) sono vere: il fiume passa il massiccio dove il massiccio è più basso.
4. **Il bordo del foglio pesa** dove il mare è lontano: 21 fiumi su 69 escono dal foglio delle colline. Sono quelli che il foglio accanto
   riceve come fronti (§ 4.1).
5. **Costa poco**: un foglio di 2 304 luoghi si inonda in 38 ms; il campione costa 2 s nelle colline e 16 s nel rilievo vero (il generatore in
   Lua, 36 punti a cella). Una volta, alla Genesi o al primo avvio di un universo di prima, e scritto.

### 4.6 Le premesse per ambientazione

I numeri della prova sono di un continente temperato. Ciò che li cambia sta nelle premesse dell'ambientazione (catena delle scale, primitiva
9), scritte alla Genesi accanto alla natura del mondo, fisse come lei:

| Ambientazione | Pioggia · evaporazione | Fiumi | Laghi | Altro |
|---|---|---|---|---|
| medievale, fantasy, steampunk, città moderne (colline) | la bozza · 0,35 | dal ruscello al fiume grande, delta | pochi, di pianura (D2) | in città i fiumi arginati (le rive di pietra), i canali dalle reti |
| Far West (rilievo vero) | metà · 0,6 | pochi, nelle gole; **letti asciutti** (l'arroyo) dove si seccano | salati, nelle conche | le cascate nei canyon |
| Pirati (arcipelago) | la bozza · 0,3 | ruscelli che cadono in mare | stagni dentro le isole | la foce passa la spiaggia; la laguna |
| pianeti | dai loro climi | | | un pianeta ghiacciato ha i fiumi gelati (un terreno che si cammina) |

I numeri sono dati del mondo, non un programma: «aiutato», come al § 3.7 della catena. Il livello «pieno» (un programma MarkovJunior che
disegna il corso nel luogo fra i fronti fermi: un fiume a canali intrecciati, le lanche) resta possibile con la stessa garanzia dei fronti e
dei peli, e non serve per cominciare.

## 5. La regola 10: si nuota, si guada, si passa sul ponte

La regola 10 dice: ciò che sembra invalicabile lo è, ciò che sembra percorribile lo è; l'acqua si nuota, ogni luogo è connesso a piedi o a
nuoto. Con i fiumi veri:

| | Oggi | Con l'idrografia |
|---|---|---|
| **di traverso** | ogni acqua si nuota | uguale; un fiume di 4 caselle o più è **acqua profonda** (il carico che ferma, `SWIM_LOAD`), un ruscello bassa |
| **il guado** | non c'è | dove un sentiero del luogo incontra un ruscello (1-2 caselle) il kernel posa un **guado**: caselle d'acqua bassa che si camminano piano (un terreno della tavolozza con `cross: walk`, velocità 0,5), di tutti, persone comprese |
| **il ponte** | i moli e i ponti levatoi dei porti | le reti attraversano i fiumi coi **ponti sui fronti** (i «ponti bassi» di C8 della catena); un luogo abitato che il fiume divide ha la sua **passerella** (oggi sarebbero da 0 a 12 luoghi per universo) |
| **la cascata** | si nuota in su e in giù (due acque si uniscono a ogni livello) | **non si risale a nuoto oltre il salto** (4 livelli); in giù si scende se sotto c'è acqua abbastanza profonda; la riva ha il suo **sentiero** entro il gradino, o una scala a pioli (ADR-0305) |
| **la gola** | — | le pareti restano muri (sembrano invalicabili, lo sono); si passa nuotando lungo il fiume, o sopra coi ponti delle reti |
| **la corrente** | dove il mondo ha l'acqua come automa | ogni fiume ha la sua (§ 6.2), sotto il nuoto più lento: si esce sempre da una corrente |
| **le persone** | non nuotano: un luogo diviso le divide | passano sui guadi, sulle passerelle e sui ponti; dove non ce ne sono, il collaudo del luogo lo dice e il kernel posa la passerella |

Tre cambi della rete (`network.ts`), che sono il contratto della regola 10: due caselle d'acqua a più del salto **non si uniscono in salita**
(oggi «whatever lies under it»); il guado è una casella che si cammina; la passerella è una porta della rete. Le misure del rilievo vero
dicono che ne vale la pena: 120 salti nel pianeta visto, 22-36 oltre il salto in un foglio.

## 6. I canali, l'acqua che scorre, le reti

### 6.1 Il fiume e le reti

Nella catena delle scale il fiume è **una rete con l'appoggio `field`** (§ 6.5 di quello studio): il suo tracciato non segue i confini dei
luoghi ma le valli, e i luoghi lo leggono come una sede. Con l'idrografia:

- **è di rango più alto di ogni strada**: è natura, nasce prima delle reti e non lo sposta niente. Le reti lo ricevono come un vincolo: una
  tratta che attraversa un fronte d'acqua ha il suo **ponte** lì (la sede sul confine, il fiume che lo attraversa: il ponte è sulla
  casella del fronte), e un tracciato può scegliere un confine senza fiume a pari costo;
- **la riva è una sede possibile**: il lungofiume, l'alzaia (la strada degli argini), con le stesse fasce;
- **i posti della riva** (il mulino, il lavatoio, il pontile) sono posti della sede, come la cabina del marciapiede.

### 6.2 L'acqua che scorre e la corrente

- **Senza automa** (i sei universi di oggi): il pelo di ogni casella di fiume è quello dell'idrografia, scritto e fermo come oggi il pelo
  dell'acqua ferma del rilievo vero (`Relief.still`, che diventa uno dei due fornitori del pelo: l'idrografia per i fiumi e i laghi, `still`
  per il resto). **La corrente** la dà l'idrografia: la direzione del corso e una velocità dalla portata e dalla pendenza, entro i tetti di
  oggi (`CURRENT`: 0,8 caselle al secondo su chi nuota, 1,5 sugli scafi). Niente automa da far girare: la corrente di un fiume è un dato.
- **Con l'automa** (un mondo che dichiara un `flow`, ADR-0328): le caselle del fiume sono **sorgenti del disegno** al loro pelo (`rest`); i
  tratti entro il gradino si lasciano aperti (l'acqua scorre di tratto in tratto: la corrente nasce dall'automa), le cascate restano chiuse
  (`SHUT`) come oggi fra due luoghi; la sorgente è una sorgente, la foce il mare che tiene il suo livello. Uno scavo accanto al fiume si
  riempie, come oggi un canale.
- **Le barche**: un fiume largo 4 o più porta gli scafi di pescaggio basso (`draught: shallow`, ADR-0227), il mare quelli profondi; la corrente
  li porta a valle.

### 6.3 I canali

I canali restano nella catena delle reti (C19): una sede d'acqua sul confine, **piana per tratto** (un pelo solo, ADR-0358), che parte dal
mare o da un fiume **al loro pelo nel punto dove parte**: l'idrografia gli dà quel livello. Un canale che attraversa un fiume lo passa sopra
(un ponte-canale) o lo incontra al suo livello; fra due tratti di canale a livelli diversi c'è una **chiusa**, la porta della rete d'acqua.
L'idrografia non aspetta i canali e i canali non aspettano l'idrografia: si incontrano in C19.

## 7. Il contratto: i luoghi visti, la migrazione o un universo nuovo

### 7.1 Che cosa cambia

| Che cosa | Dove | Il contratto |
|---|---|---|
| la bozza: i fiumi e gli stagni del rumore non ci sono più, ci sono quelli dell'idrografia | il generatore (`generate_chunk` legge `world.hydro_at`) e il kernel che li posa sopra, come le isole | cambia la bozza dei luoghi nuovi |
| il rilievo: la valle, l'argine, la gola | il generatore (`generate_relief`), le colline del kernel | cambia il rilievo dei luoghi nuovi |
| il pelo | `Relief.still`, `worldLevels` (`pinned`) | i fiumi e i laghi col pelo dell'idrografia |
| la rete | `network.ts` | le cascate, i guadi, le passerelle (§ 5), nei piani col segno: le cascate dei luoghi di prima (fra due luoghi del Far West di oggi) restano nuotabili |
| i programmi degli ambienti | `layout` | le caselle d'acqua dell'idrografia sono ferme |
| i file | `world/hydro/` | il foglio scritto |
| il piano | `ChunkPlan.hydro` | il segno |

### 7.2 Tre vie

Le versioni del kernel (ADR-0136) dicono: si sale di `Z` se gli universi della stessa `X.Y` restano buoni, di `Y` se cambia il contratto e un
universo nuovo lo vuole. Il caso dei climi (ADR-0261) e della natura nella bozza (ADR-0288) è il precedente: ogni piano nuovo dice il suo segno,
uno di prima si posa sulla bozza su cui è stato fatto. Per l'idrografia è lo stesso segno, `hydro: true`, e ciò che cambia la rete vale solo
nei piani che lo portano: in tutte le vie gli universi della stessa `X.Y` restano buoni, **sale `Z`** e non serve una migrazione (un `Y` nuovo
lascerebbe gli universi di oggi in sola lettura finché una migrazione non li porta: qui non c'è niente da portare). Resta la domanda: **che
cosa fa l'idrografia vicino al visto**.

| | Via | Che cosa succede | Rischio |
|---|---|---|---|
| **A** | **solo gli universi nuovi** | la natura del mondo dice l'idrografia dalla Genesi, fissa come il rilievo vero; gli universi di oggi non la dicono e restano coi fiumi del rumore per sempre | nessuno; ma i sei universi non avranno mai un fiume che va al mare |
| **B** | **tutti, il visto come un muro** | il kernel dà l'idrografia anche a un universo che non la dice, senza commit della natura (come i climi a un universo di prima, `natureOfUniverse`); il suo primo foglio nasce col visto come celle che l'acqua nuova non attraversa; i fiumi vecchi che escono dal visto sono **sorgenti** dell'idrografia e continuano fino al mare; dentro il visto resta tutto com'è | basso: il visto non cambia; un fiume nuovo può correre accanto al limite del visto e uno vecchio cambia aspetto dove ne esce |
| **C** | **tutti, e i fiumi nuovi anche nel visto coi cantieri** | come B, e un fiume nuovo che attraverserebbe il visto lo attraversa davvero, scavato a fasi dove la terra è libera (la scala del § 7.2 della catena) | alto: un fiume non si «stringe» né «gira» come una strada; dove trova una casa dovrebbe fermarsi, ed è lo spezzone che l'autore non vuole |
| **D** | come B, ma solo a richiesta (`--rigenera idrografia`) | il master o l'autore lo chiede per un universo | come B |

### 7.3 La misura del visto

`idrografia-prova.ts --visto` posa il visto di ogni universo sul foglio del suo seme e della sua natura:

| | `neapolis` | `orichalcum` | `sidera` | `aurora` | `thalassa` |
|---|---|---|---|---|---|
| luoghi visti nel foglio | 243 | 111 | 107 | 119 | 135 |
| luoghi visti dove l'idrografia del solo seme metterebbe acqua (caselle) | **56** (2 648) | **39** (2 255) | **36** (1 987) | **42** (2 256) | 6 (791) |
| fiumi vecchi che escono dal visto | 15 | 8 | 6 | 4 | 0 |
| … che girando attorno al visto arrivano al mare · si seccano prima di essere un ruscello · al bordo | 11 · 3 · 1 | 8 · 0 · 0 | 6 · 0 · 0 | 4 · 0 · 0 | — |
| laghi fermati contro il visto · celle chiuse senza uscita | 0 · 0 | 0 · 0 | 0 · 0 | 0 · 0 | 0 · 0 |
| fiumi del foglio senza il visto → girandoci attorno | 69 → 67 | 69 → 67 | 69 → 67 | 69 → 65 | 16 → 15 |

![Il visto di neapolis (scuro) sul foglio delle colline: i fiumi gli girano attorno, quelli vecchi che ne escono vanno al mare](../../lab/idrografia/foto/prova-collinare-1337-visto-neapolis.png)

- **Il solo seme non basta**: da un luogo visto su quattro (`neapolis`) a uno su tre (gli altri tre di terra) avrebbe un fiume che oggi non
  ha. Va o lasciato fuori (B) o rifatto (C).
- **Girandoci attorno funziona**: nessun lago si ferma contro il visto, nessuna cella resta senza uscita, i fiumi del foglio sono quasi gli
  stessi (due in meno), e 29 dei 33 fiumi vecchi trovano il mare (degli altri quattro, tutti di `neapolis`, tre sono rivoli che la terra secca
  beve appena usciti, perché la prova dà loro la portata di un ruscello e nessun bacino, e uno esce dal foglio).
- **I rischi di B**, uno per uno: la regola 6 (niente di scritto si riscrive: il visto resta, il foglio è un file nuovo, `R` lo toglie); la
  regola 10 (al limite del visto il fiume nuovo e il terreno di prima si incontrano: un fronte d'acqua dove il vecchio fiume esce, terra dove
  no; il luogo nuovo accanto ha la riva entro il gradino); in molti (nessun luogo visto cambia: niente da rimettere); il costo (il campione e
  l'inondazione una volta, al primo avvio col kernel nuovo: 2-16 s, poi scritto). Ciò che B non fa: i fiumi vecchi dentro il visto restano
  linee di un rumore, coi loro anelli e i loro spezzoni.

**Il consiglio è B** (D1): gli universi di oggi ricevono l'idrografia oltre ciò che è stato visto, senza toccare niente di visto; A si
sceglie se si preferisce non cambiare i sei universi della beta.

## 8. La catena di task

### 8.1 I criteri

Restano i tredici della catena delle scale (§ 8.1: la geometria prima del vestito, la continuità in tre ordini di caricamento, una voce nuova
che non cambia il composto, niente di un viandante si tocca…). Se ne aggiungono quattro:

14. **Nessun livello sale a valle**, nella suite, su otto semi e tre nature: lo garantisce l'inondazione, lo controlla un test sui fiumi
    del foglio e sulle caselle dei corsi.
15. **Ogni fiume arriva da qualche parte**: al mare, a un lago, a un fiume, al bordo del foglio (dove il foglio accanto lo riceve) o dove
    si secca; mai un anello, mai uno spezzone.
16. **Il visto non cambia**: un universo di prima con l'idrografia ricarica ogni luogo visto con le stesse caselle e gli stessi livelli.
17. **I fronti sono uguali dai due lati**: un luogo posato prima o dopo il suo vicino ha lo stesso fiume sul confine.

### 8.2 I task

Le stime sono in percento di una settimana del provider; il provider è un consiglio.

| | Che cosa | Fatto quando | Dipende da | Browser | Stima |
|---|---|---|---|---|---|
| **I1** | **Il foglio idrografico nel kernel, puro**: il campione (le due funzioni del generatore con il loro ripiego per un generatore che non le ha), l'inondazione, la portata, i laghi, i salati, le secche, i fiumi, i salti, le gole, i delta; i fronti di un luogo; il foglio scritto (`world/hydro/`) e letto senza fidarsi; i fogli dopo il primo coi fronti dei vicini; le premesse per ambientazione (§ 4.6) coi loro tetti | i criteri 14, 15, 17 su otto semi e tre nature; nessun universo cambia | — | no | fable · max · 7 % |
| **I2** | **Il corso nel luogo**: il corso fra i fronti sul rilievo delle caselle (i salti sulle caselle del dirupo), la larghezza, i meandri, la sorgente, il lago, il delta, la foce che passa la spiaggia nell'arcipelago; la bozza e il rilievo dei luoghi nuovi (`world.hydro_at` per il generatore, il kernel che posa come le isole), il pelo nei livelli (`pinned`), la valle e l'argine, le caselle d'acqua ferme per i programmi; il segno `hydro`, i piani di prima sulla loro bozza; `Z` sale | un universo nuovo: i fiumi dalle sorgenti al mare attraverso molti luoghi in tre ordini di caricamento, nessuno spezzone; un luogo di prima uguale | I1 | sì (un mondo nuovo delle colline e uno del Far West) | fable · max · 8 % |
| **I3** | **La regola 10 coi fiumi**: le cascate che non si risalgono, il sentiero della riva, il guado, la passerella nei luoghi abitati divisi, il collaudo del luogo; il carico nell'acqua profonda dei fiumi grandi | in un Far West nuovo nessuna cascata si risale, ogni luogo abitato diviso ha un guado o una passerella, le persone passano | I2 | sì | claude · max · 6 % |
| **I4** | **Il visto come un muro** (B di D1): il primo foglio di un universo di prima col visto bloccato, i fiumi vecchi che ne escono come sorgenti, al primo avvio; la misura sui sei universi | il criterio 16 sulle copie dei sei universi; i fiumi nuovi di `neapolis` oltre il visto arrivano al mare | I2 | sì (una copia di `neapolis` e di `aurora`) | claude · high · 4 % |
| **I5** | **La corrente e le barche**: la corrente dall'idrografia (direzione e velocità entro `CURRENT`), le sorgenti del disegno al pelo dell'idrografia dove c'è un `flow`, le rapide aperte e le cascate chiuse, gli scafi di pescaggio basso sui fiumi | in un mondo nuovo si nuota controcorrente più piano, una barca scende un fiume; con un `flow` la corrente nasce dall'automa | I2 | sì | claude · high · 4 % |
| **I6** | **La Genesi e i nomi**: le premesse dalla Genesi per ambientazione (accanto alla natura, fisse), i nomi di fiumi e laghi dalla riserva dei nomi (due generi in più) e l'arricchimento del Cartografo; i fiumi e i laghi nell'atlante e nel grafo del mondo; le parole del Narratore («il fiume», «la sorgente») | una Genesi offline del Far West dà letti asciutti e laghi salati; un fiume ha un nome detto da chi ci vive | I1 | no | claude · high · 4 % |
| **I7** | **I fiumi e le reti**: il lungofiume come sede, i posti della riva (il mulino, il lavatoio, il pontile); i ponti sui fronti delle tratte dove C8 non li ha fatti (con D5 A li fa C8, nato dopo I2); i canali che partono dal pelo di un fiume (con C19) | una via nuova attraversa un fiume su un ponte in un universo nuovo; un canale parte da un fiume | I2, C8 | sì | claude · high · 4 % |
| **I8** | **Le misure e la rigenerazione**: `--rigenera idrografia` per un universo (D1 D), gli script di questo studio sugli universi nuovi (`--oggi` e `--prova` coi numeri da battere: nessun anello, nessuno spezzone, i fiumi al mare) | i numeri dei §§ 2.2 e 4.5 su un universo nuovo di ogni natura | I2-I5 | sì | claude · high · 3 % |

In tutto circa il **40 %**: 15 % su `fable` (I1, I2), il resto su `claude`. Nessuna prova pagata: l'idrografia non chiama modelli (i nomi
della I6 passano per l'arricchimento che c'è).

### 8.3 Il rapporto con la catena delle scale e coi task aperti

| Task | Rapporto |
|---|---|
| **C7** (il grafo e la primitiva di rete, puro) | in parallelo con I1: nessun file in comune. C7 lascia l'appoggio `field` alle sedi d'acqua: I1 ne dà i dati |
| **C8** (la sede nei luoghi nuovi, i ponti bassi) | **dopo I2**: la sede nasce sapendo dove sono i fiumi, e i ponti bassi sono quelli dei fronti. Se C8 arriva prima, I7 aggiunge i ponti dopo, e le strade di C8 nei luoghi nuovi incontrano fiumi senza ponte fino a I7 (D5) |
| **C12** (le opere: viadotti, gallerie, ponti alti) | i fiumi grandi e le gole sono i primi casi dei ponti alti |
| **C19** (i canali) | con I7: il canale parte dal pelo del fiume |
| **la tappa 1 della catena** (il dentro degli edifici, C1-C6) | nessun file in comune: in parallelo |
| `T697` (V1: vicoli e sottosuolo del blocco) | fatto; nessun rapporto |
| `T683` (le cantine), `T676` (i modelli alla loro scala) | nessun rapporto |

### 8.4 Le misure degli universi nuovi (I8)

T708 (ADR-0385) ha misurato un universo nuovo per natura, nato con l'idrografia: `lab/scripts/idrografia-nuovi.ts` li fa sul disco a costo
zero (la generazione differita coi modelli locali: la Genesi di un'ambientazione, poi 121 luoghi a spirale dal centro), seme 1337 come i sei
di prima; `idrografia.ts --oggi` li misura come il § 2.2, leggendo nei luoghi col segno l'acqua dall'idrografia. Un fiume dell'idrografia è
largo quanto la sua portata: le sue «fini» non sono caselle con un vicino solo (ciò che il § 2.2 conta per la linea del rumore, larga una
o due caselle), e la misura nuova dice di ogni **pezzo** (l'acqua di fiume unita di lato, guadi e passerelle compresi) dove va. Uscite intere
in [`lab/idrografia/misure/nuovi.txt`](../../lab/idrografia/misure/nuovi.txt), le carte `lab/idrografia/foto/oggi-idro-*.png`.

| | colline (`medievale`) | rilievo vero (`western`) | arcipelago (`pirates`) | il § 2.2, i sei di prima |
|---|---|---|---|---|
| pezzi di fiume nei luoghi visti · senza sbocco (spezzoni o anelli) | 8 · **0** | 7 · **0** | 4 · **0** | 2-19 · anelli 0-4 |
| dove vanno: mare · lago · limite del visto · dove si secca | 0 · 5 · 5 · 0 | 0 · 6 · 4 · 0 | **4** · 0 · 0 · 0 | toccano il mare 0-2 |
| pezzi mangiati da un programma · acqua di fiume tolta dai programmi | **0** · 0 (17 guadi) | **0** · 0 (14 guadi) | **0** · 0 (4 guadi) | fini mangiate 0-17 · 11-219 caselle |
| rilievo sotto un pezzo (livelli, mediana · massimo) · peli diversi in un pezzo · salti oltre il gradino | 0 · 0 · 1 · 0 | 0 · 17 · 4 · 2 (al più 8) | 1 · 18 · 4 · 0 | Ocra Bassa: 20 · 57 · 13 · 120 |
| rive di fiume da cui si esce a nuoto (entro un gradino) · sotto il pelo | 100 % · 0 | 99,8 % · 0 | 84,7 % (12,9 % muro) · 0 | 57,4-100 % |
| laghi nei luoghi visti · rive da cui si esce | 3 (644 caselle) · 100 % | 4 (2 069) · 100 % | 0 | stagni: 56,3-100 % |
| luoghi con acqua · attraversati da un fiume · divisi dal nuoto · con case sulle due parti | 56 · 29 · 27 · **0** | 45 · 9 · 18 · **0** | 116 · 6 · 2 · **0** | case sulle due parti 0-12 |
| luoghi abitati · coi varchi e le porte che i piedi non uniscono · vuoti coi varchi uniti solo a nuoto (T752) | 10 · **0** · 30 | 16 · **0** · 16 | 0 · 0 · 2 | |
| **il foglio** 0_0_0: fiumi (sorgenti · da un lago) · delta · letti asciutti | 76 (69 · 7) · 3 · 0 | 42 (26 · 16) · 0 · 1 | 55 (55 · 0) · 0 · 0 | |
| fino in fondo, affluenti compresi: mare · lago · lato del foglio · si seccano | **35** · 17 · 24 · 0 | **19** · 16 · 6 · 1 | **55** · 0 · 0 · 0 | |
| livelli che salgono a valle · fiumi che non arrivano | **0** · **0** | **0** · **0** | **0** · **0** | |
| laghi (salati · di pianura) · cascate (oltre il salto; la più alta) | 7 (0 · 7) · 0 | 18 (1 · 0) · 21 (17; 19) | 0 · 19 (8; 36) | |

- **I numeri da battere sono battuti**: nessun pezzo senza sbocco, nessuno mangiato da un programma, nessun livello che sale, ogni fiume
  del foglio arriva da qualche parte; nell'arcipelago tutti al mare (erano zero). Nelle colline e nel Far West i fiumi visti dai 121 luoghi
  vanno ai laghi e oltre il visto: il mare del foglio (35 e 19 fiumi) sta più in là della spirale.
- **Il luogo delle colline diviso (−5,−5), guardato da T752**: non ha case. Le «case sulle due parti» della prima misura erano i muri a secco
  (`layer: wall`) del suo layout, le Rovine: nessun lotto, nessuna persona nel piano. Nessuno ci vive, quindi il kernel non posa la passerella
  (D4 A: le passerelle sono per i luoghi abitati, ADR-0379), e la regola 10 vale com'è: i suoi tre pezzi a piedi (il varco in alto oltre il
  fiume, quello a destra fra il fiume, i muri e la macchia) li unisce il nuoto. Le persone fanno la loro giornata nel loro luogo
  (`placeFor` legge il loro piano), quindi un luogo vuoto diviso non ferma nessuno. La misura ora conta come case solo i lotti, le porte e
  i pavimenti, e fa il collaudo del kernel su ogni luogo abitato (la riga sopra: nessuno diviso); `tests/idrografia-luogo-diviso.test.ts`
  tiene il luogo com'è. **I 12,9 % di muro nell'arcipelago** non sono lo stesso difetto: sono tutti in due luoghi delle Rovine accanto alla
  partenza, (−1,0) e (−1,1), dove un fiume attraversa un crinale in una gola a livello 3 fra rive a 9-14. Il foglio delle isole ha celle di
  3 caselle e ne legge il più basso di nove punti, quindi sul pendio ripido vede una valle (`gorgeCells` 0), e il corso scava il letto al
  pelo nelle caselle più alte: una gola a scala di casella, che sembra e resta invalicabile; dal fiume si esce a est e verso la costa,
  nessun pezzo resta isolato. L'acqua di un fiume sta fino a 15 livelli sopra il rilievo del continente (l'isola è posata sopra di lui:
  `islandRelief`, non un argine).
- **La rigenerazione** (`--rigenera idrografia`): su questi tre non cambia niente (il foglio ha i luoghi della Genesi); su una copia di
  `aurora` della run 4, mai aperta dal kernel nuovo, fa il primo foglio in 2 s col visto come muro (119 luoghi, 16 acque vecchie).

## 9. Le domande

Sono in [`domande/T698.md`](../pipeline/domande/T698.md), con le opzioni e il consiglio:

1. **D1, il visto**: solo gli universi nuovi (A), tutti col visto come un muro e i fiumi vecchi che continuano (B, consiglio), anche nel
   visto coi cantieri (C), a richiesta (D).
2. **D2, i laghi nelle colline**: le colline non hanno conche; laghi di pianura dalle premesse (A, consiglio), un rilievo nuovo con le valli
   per le colline dei mondi nuovi (B), niente laghi (C).
3. **D3, le cascate**: non si risalgono a nuoto oltre il salto, col sentiero della riva (A, consiglio), si nuotano come oggi (B), niente
   cascate ma solo rapide e gole (C).
4. **D4, guadi e passerelle**: il kernel li posa dove servono alla gente (A, consiglio), solo i ponti delle reti (B), le persone imparano a
   nuotare (C, un altro studio).
5. **D5, l'ordine**: I1 subito, I2 prima della sede delle reti (A, consiglio), dopo (B), tutta l'idrografia dopo la catena delle scale (C).

## 10. I nomi proposti

Entrano nel glossario col task che li crea.

| Concetto | Italiano | Inglese nel codice | Note |
|---|---|---|---|
| lo strato fra la carta e il terreno | idrografia | `hydro`, `hydrography` | il segno del piano è `hydro` |
| la griglia dei bacini | foglio idrografico | `HydroSheet` | un `sheet` della catena |
| la terra che va a una foce | bacino | `basin` | |
| quanta acqua porta | portata | `discharge` (`q`) | in celle di pioggia piena |
| dove nasce un fiume | sorgente | `spring` | `source` è già dell'automa |
| dove finisce in mare | foce | `mouth` | |
| un fiume che entra in un altro | affluente | `tributary` | |
| un lago che non versa | lago salato | `terminal` | |
| un fiume che il deserto beve | letto asciutto | `dry` | |
| dove il pelo cade oltre un gradino | cascata | `fall` | le cascate fra due luoghi del rilievo vero sono già `fallBetween` |
| un fiume chiuso fra pareti | gola | `gorge` | |
| dove un ruscello si cammina | guado | `ford` | |
| il ponticello di un luogo diviso | passerella | `footbridge` | |
| dove un fiume passa un lato di un luogo | fronte d'acqua | `waterFront` | i fronti di un lotto sono già della catena |

## 11. Che cosa non è provato

- **Nel gioco e nel browser**: niente. Tutto è offline, nel laboratorio, col generatore del seme.
- **Il corso sul rilievo delle caselle**: la prova disegna il corso dalle celle; vicino ai salti un quarto delle rive del rilievo vero sta
  sotto il pelo (fino a 21 livelli). Posare la caduta sulle caselle del dirupo è il lavoro di I2, non provato.
- **La valle scavata**: la prova conta la terra da muovere (le rive da alzare e da abbassare), non la muove e non rifà la rete del luogo.
- **I fogli dopo il primo** e i loro fronti: descritti, non provati (la prova ha un foglio solo, col bordo come uscita).
- **Il campione**: le due funzioni del generatore stanno solo nel laboratorio; un generatore riscritto da un universo non le ha (il ripiego).
- **Le cascate, i guadi, le passerelle nella rete**: descritti. Che le persone passino un guado tocca le loro vie, che oggi vanno sulla rete
  del luogo.
- **La corrente dall'idrografia**: descritta. Né l'automa né la corrente sono stati fatti girare su un fiume dell'idrografia.
- **L'arcipelago**: le celle di 6 caselle sono grosse per isole di 16-40 caselle di raggio; la foce che passa la spiaggia non è disegnata.
- **I laghi nelle colline** (D2) e **i letti asciutti del Far West** (§ 4.6): i parametri sono quelli di un continente temperato.
- **I pianeti**: misurato Ocra Bassa (com'è oggi), non provato un foglio su un pianeta (è il rilievo vero con il seme del pianeta).
- **I nomi**: nessuno; la riserva dei nomi non ha ancora i generi dei fiumi e dei laghi.
