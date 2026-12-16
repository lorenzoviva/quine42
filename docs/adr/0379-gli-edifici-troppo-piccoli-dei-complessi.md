# ADR-0379 — Gli edifici troppo piccoli dei complessi: fusi, annessi di un vano, terrazze (`smallBuildings`)

Data: 2026-12-16 · Stato: accettato (task T721 del backlog, passo TM5 della catena di T700) · Completa: ADR-0297 (masse e tipologie nel
modulo), ADR-0301 (premesse e masse dell'Architetto), ADR-0302 (quartieri), ADR-0313 (il lotto di un luogo è un quartiere), ADR-0365 (i piani
di un universo), ADR-0374 (la soglia abitabile nel kernel)

## Contesto

Lo studio di T700 ([`docs/design/taglia-minima-abitabile.md`](../design/taglia-minima-abitabile.md), § 2.3) ha misurato le masse dei complessi:
un vano è 2 × 2 caselle coi muri sui suoi bordi, e un edificio che a terra non ha un quadrato di 2 × 2 vani coperti (stanze, portici, il nucleo)
ha il pavimento largo meno di 3 caselle, sotto la soglia abitabile (`HABITABLE`, ADR-0374), comunque sia lungo. Ne facevano le insulae e il
blocco di `neapolis` (i «bassi» di un vano, i palazzi lunghi un vano), le ville (gli annessi di 1 × 2 e 1 × 3 vani), la stazione del vuoto (i
moduli dello scafo larghi un vano), e le masse che il Concilio ha scritto per i quartieri: il podere sparso di `aurora` (gli annessi di un vano
e i casotti larghi un vano), il palazzo con le casette nel verde di `neapolis` (le casette di 1 × 2), le officine nei vicoli di `orichalcum` (una
fila di cinque vani larga uno). La prima proposta (D6 A) li voleva tettoie che non si entrano; l'autore l'ha rivista il 15/12
([`docs/pipeline/domande/T700.md`](../pipeline/domande/T700.md)): «gli edifici di un vano solo (2 × 2 caselle) vanno bene come box auto,
ripostiglio, camerino, etc… Non devono essercene molti; in caso si può aprire il muro interno di un vano ed estendere una stanza già esistente,
dove possibile. Oppure una terrazza esterna».

## Decisione

1. **La regola** (`SMALL_BUILDINGS` in `src/kernel/complex.ts`): un edificio in cui si vive ha a terra un quadrato di 2 × 2 vani coperti
   (`H` `P` `q` `Q`, 4 × 4 caselle); un **annesso** è un edificio di un vano (ripostiglio, rimessa, camerino, deposito), mai abitato e raro:
   al più uno ogni tre edifici in cui si vive, uno almeno su ogni complesso (`annexCap`).
2. **Il passo del kernel** (`smallBuildings(grid, Z)`), in `runMassing` subito dopo il programma e prima dei piani dell'universo
   (`storeysByShares`, ADR-0365, che così tira i piani sugli edifici come sono), puro e stabile (l'ordine delle colonne, mai l'orologio), su
   ogni massa (del seme, dell'Architetto, la stazione): ogni edificio come si vede senza il quadrato è
   - **fuso** con gli edifici piccoli accanto che insieme fanno il quadrato (i meno possibile, perché restino tanti edifici: il lotto di un
     luogo è un quartiere, ADR-0313), poi con l'edificio accanto che ha il quadrato, dove una sua stanza o un suo portico ne incontra uno
     (quello con cui si tocca di più, il più piccolo a pari): il simbolo del livello degli edifici diventa quello dell'ospite, le colonne tengono
     i loro piani (un tetto basso accanto al piano dell'altro è una terrazza dove una porta arriva). **Il muro interno si apre**: le coppie di
     stanze che si toccano (`SmallRun.opened`) dopo l'onda si rivestono, come fa la ricucitura (`dressingsOf`), con un lato aperto dentro, se il
     set lo consente (`openWalls`), così la stanza si allunga nel vano fuso; prima dell'onda, come desiderio delle maschere, chiudeva il cortile
     in 2 semi su 12 dell'isolato. Sui semi 1, 3, 7 e 9 del lotto dell'isolato l'onda lascia già aperti 27 muri su 28; l'ultimo lo apre `openWalls`;
   - altrimenti un **annesso**, se è di un vano e il complesso ne ha meno del tetto; di un edificio largo un vano e più lungo, finché c'è posto,
     resta un annesso la prima stanza, abbassata a un piano (il suo tetto scende sul pian terreno);
   - altrimenti, e ciò che un annesso non tiene, **terreno aperto**: una terrazza lastricata a terra (`Y`, dove si cammina; il giardino o la
     strada dove il programma non ha il cortile), l'aria sopra, il ponte che vi arrivava tolto.
3. **L'annesso nel complesso**: un edificio a sé (`ComplexBuilding.annex`, anche nei complessi senza quartiere, dove più parti di un simbolo
   sono un edificio solo), senza le porte di bottega, con le stanze ripostigli (`ANNEX_ROOMS` nella distinta, e nelle celle di corridoio che
   l'arredo prende per stanze, `furnishingRooms`); `ComplexInfo.buildings[].annex` e `ComplexInfo.small` (vani fusi, muri aperti, annessi,
   terrazze) lo dicono a chi legge la forma. `COMPLEX_VERSION` 11.
4. **La prova di una massa** (`proveMassing`): una massa il cui programma disegna, a un seme di prova, edifici che il kernel deve buttare (vani
   che diventano terrazze) non entra, e torna all'Architetto col motivo (`smallText`: quanti edifici senza il quadrato, quanti fusi, quanti
   annessi, quanti vani a terrazza, e la regola); fusi e annessi entro il tetto passano. Le misure dicono gli annessi, i vani fusi e le terrazze
   (`MassingMeasure.annexes`, `merged`, `terraces`; `measureText`). La guida dell'Architetto
   (`universe/prompts/agents/sculptor/massing.md`) dice la regola.
5. **Il seme** (`tools/bricks/massings.ts`): la villetta di `neapolis` ha un annesso di un vano (la rimessa o lo studio, con la sua terrazza)
   al posto dei due di 1 × 2 e 1 × 3; la stazione un modulo dello scafo, di 2 × 2 vani dove c'è posto, se no di un vano; le insulae e il blocco
   restano quelle di T543 e i loro edifici piccoli il kernel li fonde. Nessuna massa del seme fa terrazze su 12 semi. Le masse del Concilio
   restano com'erano su disco: le stringe il kernel (rifarle con l'Architetto costerebbe e non serve).
6. **Versione del kernel**: `KERNEL_VERSION` sale di `Z` (`0.13.57` nel ramo, `0.14.2` integrato da T748 dopo il contratto 0.14 di
   ADR-0377 e la soglia di ADR-0378): stessi formati e stesso contratto, ma i complessi degli universi della stessa `X.Y` cambiano al prossimo tessuto (`COMPLEX_VERSION` nella chiave delle forme), come il passo dei piani di ADR-0365.

## Conseguenze

- Le misure (`npx vite-node lab/scripts/taglia-minima.ts -- universes/{neapolis,aurora,orichalcum} --solo-complessi --semi 12`, sulle copie della
  run 4; prima e dopo in [`lab/banco/taglia-minima/complessi-t721.md`](../../lab/banco/taglia-minima/complessi-t721.md)): nessun edificio in
  cui si vive senza 2 × 2 vani coperti a terra (prima, gli edifici come si vedono coi programmi di prima sui semi 1-12: 167 su 339 in
  `neapolis`, 49 su 221 in `aurora`, 6 su 181 in `orichalcum`), annessi al più uno a complesso su un lotto, mai oltre il tetto.
- L'isolato di `neapolis` ha meno edifici (sui 12 semi del lotto 48 → 31, del blocco 176 → 121), più grandi, e ne ha sempre almeno due; il
  podere sparso tiene la casa padronale e un casotto, il resto è terrazza; le officine nei vicoli perdono la fila larga un vano (un annesso e
  la terrazza).
- Il sottosuolo segue le masse nuove: col passo il lotto di `neapolis` scava la fogna a 6 semi su 8 (prima 3 su 8), il blocco a 5 su 6 come prima
  (cambia quale seme no: il seme 1 del blocco ora la rinuncia). Dove la scala di servizio sbuca nell'anello, il suo vano resta chiuso a una
  persona (la ringhiera attorno alla rampa), come ai semi che la scavavano già: `tests/vicoli-complessi.test.ts` lo ammette solo lì;
  `tests/sottosuolo-complesso.test.ts` prende il primo seme del blocco che scava la fogna, come già faceva per il lotto.
- **Le mancanze delle reti si scrivono di nuovo** (difetto di prima, venuto fuori qui): il kernel le annotava solo dalla forma nuda di un
  complesso (`formReady` → `networksRenounced`), e dal T646 ogni complesso è arredato, quindi non le annotava mai; ora una volta per
  complesso (modello e seme, `renouncedNoted`), dalla forma che arriva prima. `tests/reti-sottosuolo.test.ts` lo vuole.
- La corte di `neapolis` della prova pagata (quattro edifici larghi un vano attorno al cortile) ora la prova la rimanda per gli edifici
  troppo piccoli; `tests/onda-motivo.test.ts` cerca il motivo della sua onda sulle lettere del programma, prima del passo.
- I test: `tests/annessi-complessi.test.ts` (12 semi delle masse del seme e delle tre del Concilio in `tests/fixtures/masse-del-concilio/`, una
  massa scritta a mano, il collaudo che cammina fusi, annessi e terrazze).
- Prepara la planimetria degli edifici dei complessi (C1/C2 della catena dei complessi): un edificio in cui si vive ha almeno una stanza
  di 4 × 4 caselle a terra.
