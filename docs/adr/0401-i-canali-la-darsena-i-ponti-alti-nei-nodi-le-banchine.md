# ADR-0401 — I canali: la darsena dove il terreno sale, i ponti alti nei nodi, le banchine sopra l'acqua, le bitte

Data: 2026-12-20 · Stato: accettato (task T741 del backlog, tappa C19 della catena delle scale) · Completa: ADR-0397 (la presa dei canali
al pelo), ADR-0400 (le opere: il ponte alto, l'impalcato), ADR-0396 (la sede nei luoghi), ADR-0399 (i posti delle sedi), ADR-0250 (regola 10)

## Contesto

Lo studio di T679 ([`docs/design/reti-su-piu-blocchi.md`](../design/reti-su-piu-blocchi.md) § 6.4) e quello di T696
([`docs/design/catena-delle-scale.md`](../design/catena-delle-scale.md) §§ 6.1, 6.5, 8.2 riga C19) chiedono il **canale** intero: una sede
`canal` (banchina 2 · acqua 4 · banchina 2) in piano al pelo della massa d'acqua da cui parte, una **darsena** dove il terreno sale oltre ciò
che si scava, i **ponti alti nei nodi** sotto cui passa una barca, gli ormeggi e la risalita in banchina (regola 10). T707 (ADR-0397) aveva
fatto la presa: un canale sta al pelo della prima acqua che incontra; una tratta che il terreno non lasciava scavare non c'era (`tunnel`),
e una via che incrociava il canale in un nodo ne prendeva la quota e lo trovava d'acqua (il canale vinceva il quadrato del nodo).

## Decisione

1. **Fin dove arriva un canale** (`canalReach`, `WorldNets.evaluate`): dalla presa, nei due versi lungo il tracciato, finché il terreno lo
   lascia stare in piano: un confine dove scaverebbe più di `works.earth` (e il tipo non fa gallerie), o starebbe più alto della terra di
   quanto il tipo costruisce, o incontrerebbe un'acqua più alta, ferma il canale **nell'angolo prima**. Un capo non resta mai nell'acqua
   (tranne la presa); se del canale non resta un confine intero la tratta non c'è (`basin`). Un confine non raggiunto costa come uno scavato
   tutto: di due tracciati vince quello che va più lontano. La troncatura è funzione del tracciato e del suolo: due ordini lo stesso canale.
2. **La darsena** (`BASIN_HALF` 6, `BASIN_WATER` 4; `basinOf` in `placeSeat`): dove un canale finisce, cioè in un nodo dove arriva un solo suo
   confine e nessuna sua curva, il quadrato del nodo è la darsena: l'acqua 4 caselle per lato attorno all'angolo (8 × 8), la banchina di 2
   attorno (12 × 12). Si ricava dai bracci del nodo, quindi anche dalla firma del piano: niente di nuovo da scrivere.
3. **Il ponte alto nel nodo** (`overCanal`, `Pin.high`, `crossPin`): una rete a terra, non d'acqua, che costruisce viadotti e incontra in un
   angolo un canale di rango più alto non ne prende la quota: il suo punto fermo sta `HIGH_CLEAR` (8) livelli sopra l'acqua e le sue caselle
   sopra tutta la sede del canale (la metà della sezione, 4) o sopra tutta la darsena (`BASIN_HALF`) sono un ponte alto (`high`), qualunque
   sia la terra sotto; le rampe sono viadotti e terrapieni. Nel quadrato del nodo il canale tiene la casella e la via passa (l'impalcato di
   ADR-0400). Un tipo che non costruisce viadotti incontra il canale a terra, alla sua quota, come prima. `Touch.arms` dice quanti confini
   del canale toccano l'angolo (uno: la darsena).
4. **Le banchine** (`QUAY_RISE` 1): le fasce che si camminano di una sede d'acqua stanno un livello sopra la sede (un quarto di casella, dentro
   il gradino): chi nuota nel canale risale sulla banchina, chi scende dalla barca vi mette piede (regola 10). Lo scrive `placeSeat` (fasce,
   quadrati dei nodi, archi, darsena); la quota della sede nel grafo resta quella dell'acqua.
5. **Le bitte** (`bollard`, il tredicesimo posto di `SPOT_PLACES`): il bordo di una banchina di due caselle verso l'acqua del canale; tra le
   regole del kernel `canal.bollard` ogni 6 caselle. Sono posti come gli altri (ADR-0399): vi sta ciò che la libreria fa per quel nome.

## Conseguenze

- **`KERNEL_VERSION` 0.14.23**: il contratto non cambia. Nessun universo ha un tipo di rete d'acqua (non è fra i tipi del seme); un luogo
  scritto con un canale di T707 si posa dalla sua firma con la darsena ai capi e le banchine un livello più su: la firma è la stessa.
- **Il nome**: «ormeggio» è già il posto dove il piano mette un veicolo (`berths`) e `dockOf` l'approdo della capsula; quindi la darsena è
  `basin` e il posto delle barche sulla banchina è la **bitta** (`bollard`).
- **Provato** (`tests/reti-canali.test.ts`): su un rilievo di prova il canale al pelo del fiume finché il terreno lo lascia scavare, troncato
  dove salirebbe oltre; le vie a griglia lo passano nei nodi sul ponte alto, sopra tutta la sua sede o la darsena; sul luogo la darsena, le
  banchine un livello sopra l'acqua, l'impalcato che passa, le bitte. In un mondo delle colline (seme 1337, la maestra dopo il canale) un
  canale di cinque luoghi dritti dal fiume, una barca lo naviga sotto i due ponti alti della maestra senza urti, chi è a bordo, scavalcando il
  bordo (`over`), mette piede sulla banchina accanto, chi nuota vi risale. Il test di T707 sull'alzaia non conta più come alzaia le caselle degli impalcati.
- **Non fatto**: le chiuse fra due peli (due tratte a peli diversi non si uniscono, `junction`); il canale di rango più basso di una via
  (la via tiene il nodo e il canale vi passa sotto senza opera: va messo prima delle vie); una via che finisce in un nodo con la darsena
  resta sull'impalcato sopra l'acqua; le persone e i mezzi del mondo non usano le bitte (nessuna barca vi si lega da sé); i ponti alti dei
  canali sono disegnati coi colori della tavolozza come le altre opere.
