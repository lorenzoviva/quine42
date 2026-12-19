# ADR-0392 — Le aperture dal pool della libreria: la classe `opening`, le sei del seme per ambientazione, l'anta provata chiusa e aperta, la muratura e le finestre dalla planimetria

Data: 2026-12-19 · Stato: accettato (task T725 del backlog, tappa C3 della catena delle scale) · Completa: ADR-0391 (il set veste la
planimetria), ADR-0386 (la planimetria nel kernel, a programmi), ADR-0327 (i props a posteriori), ADR-0350 (il direttore della libreria)

## Contesto

Con ADR-0391 ogni porta di un complesso ha un tipo nella planimetria (`main`, `front`, `inner`, `shop`, `garage`, `terrace`, `stair`), ma
il set la veste come lo stesso vano nudo di 14 voxel. L'autore (D3 C di T680): «estraiamo dal pool della libreria, ogni
porta/portone/serranda/etc ha dei tag o una descrizione … se sei online, nuove porte possono essere introdotte nella libreria». La misura
dello studio di T696 ([`catena-delle-scale.md`](../design/catena-delle-scale.md) § 5.1) contava **zero** modelli di porta in sei librerie:
il pool va fatto nascere. Lo studio di T680 ([`planimetria-complessi.md`](../design/planimetria-complessi.md) § 6) chiedeva anche la
muratura attorno alle porte e le finestre per funzione (la vetrina, la finestrella del bagno, niente su box e ripostigli).

## Decisione

1. **La classe `opening`** (`src/mj/classes.ts`, del Capomastro): l'anta di una porta chiusa, che riempie la sua scatola di traverso (x la
   larghezza del vano, y lo spessore, z l'altezza), 1 × 0,2 × 2 caselle; per convenzione L l'anta (il kernel le dà il colore delle persiane
   dell'edificio, tranne fra due stanze), G il vetro (quello della tipologia), F il telaio, K l'ottone, R il ferro. I **tag** stanno nella
   voce di `models/index.json` (`ModelInfo.opening`, `OpeningTags`, letti senza fidarsi da `readOpening`): il **tipo** (`OPENING_TYPES`: i
   sei della planimetria e `gate`, il cancello di un cortile), la **luce** che chiude (12, 14 o 20 voxel), **come si apre** (`swing`, `fold`
   a due ante, `roll` la serranda che si avvolge, `slide`), **di che cosa è fatta** (`wood`, `glass`, `iron`, `steel`), l'**ambientazione**;
   il nome è la riga nella lingua del mondo. Un programma per tipo, le istanze semi (regola 11).
2. **Le sei del seme per ambientazione** (`tools/bricks/aperture.ts`, `universe/models/opening-<ambientazione>-<tipo>.xml`): in `neapolis`
   il portone di legno a due ante, la porta blindata, la porta di legno chiaro (col vetro), la porta a vetri della bottega, la serranda di
   lamiera, la portafinestra; in `aurora` il portone di quercia chiodato, la porta di assi con le bandelle, la porta fra le stanze, la porta
   coi vetri piombati, le **porte della rimessa** (due ante, non una serranda), la portafinestra a piccoli vetri; nello steampunk il portone
   con le borchie, la porta col batacchio, la porta di noce, la porta a vetri con le sbarre d'ottone, la saracinesca di ferro, la
   portafinestra coi telai di ghisa. Il seme sceglie l'altezza di un traverso. Sono il pavimento offline e l'esempio per lo Scultore.
3. **L'estrazione** (`openingPool`, `drawOpening`): il pool di un'ambientazione sono i modelli della classe coi tag che si leggono, di quella
   ambientazione o di nessuna. Per ogni edificio e ogni tipo una voce sola (un palazzo ha i suoi portoncini), fra quelle del tipo e della
   luce (di ogni luce dove nessuna è di quella), pesate dalla tipologia (`openingWeight`: tre volte ciò che i suoi muri chiedono: cemento
   acciaio e vetro, mattoni e pietra legno e ferro); il seme della voce è dell'edificio. Il sorteggio è **per hash pesato** (rendezvous):
   una voce che il pool guadagna dopo prende solo le porte che vince, le altre restano. La porta della scala su una parte comune o su una
   sala resta il vano nudo (la scala di tutti è aperta); quella di una casa intera è una porta fra due stanze.
4. **Il posto e la prova nei due stati** (`gapOf`, `fitOpening`): il vano misurato sui voxel (le colonne libere attraverso tutto il muro,
   il pavimento, l'architrave), l'anta portata alla sua larghezza e alla sua altezza. **Chiusa** sta nei due strati del muro e deve coprire
   il 90 % della faccia (`OPENING_FILL`): nessun corpo passa. **Aperta** sta nell'aria della stanza in cui si apre (la stanza del vano o
   quella oltre, la meno cara): a battente perpendicolare accanto allo stipite (dove c'è un muro, contro quel muro), a due ante sui due
   stipiti, la serranda avvolta (niente nella stanza), scorrevole lungo il muro; mai nelle colonne del vano, mai sul grembiule di un'altra
   porta del vano (le sue colonne e due in più, profondo mezzo vano, `apronOf`), mai nella fascia di un lato aperto della stanza (la
   dividerebbe), e **senza togliere pavimento oltre quello su cui sta** (`leafCost`: ogni posto dove una persona arrivava dai passaggi del
   vano e che resta libero è ancora raggiunto; due ante di una stanza d'angolo con due porte facevano una L attorno al pavimento davanti a
   loro). Su un pianerottolo della tromba solo una serranda: un portone aperto lì chiudeva la via alle rampe (al secondo seme del lotto di
   `neapolis` tutto il primo piano perso), e resta aperto come di giorno. Un'anta che non regge non si posa: il vano nudo, col motivo
   (`OpeningRecord.bare`: `stair`, `pool`, `fit`, `gap`, `away`).
5. **Che cosa si disegna** (`dressOpenings`, dopo i tetti e prima dello stiramento): ogni anta **aperta**; le porte vere, col loro stato
   sull'istanza, sono C4. La prova del complesso cammina i voxel con le ante; se il seme perde una via se ne vanno prima i modelli dei props
   vicini, poi anche le ante dei vani vicini, poi tutto (`only`, `away`): mai un complesso peggiore di senza. Un vano all'aperto che una
   persona non raggiunge per un prop (un carretto in un cortile) toglie solo i props: nel browser un lotto di `neapolis` sul suo sottosuolo
   perdeva così le ante di quindici porte.
6. **Le finestre e la muratura dalla planimetria** (`dressFacades` con la planimetria, sul foglio delle facciate): nessuna finestra su un box
   o un ripostiglio (`BLIND_USES`); la **finestrella** del bagno, metà larga, alta sul suo asse; la **vetrina** sui lati sulla strada di una
   bottega o di una sala a terra (`SHOP_WINDOW_USES`: il grande vetro, l'arco largo nelle ambientazioni medievali); attorno a una porta
   sull'aperto la sua muratura: la **cornice** di un portone (le file della cornice, un voxel in fuori), la **vetrina** che cresce nel muro
   ai lati della porta di una bottega, il **cassonetto** sopra la serranda di un box, la **targa** accanto alla porta di una casa. La prova di
   una tipologia (`proveTypology`) misura la facciata della tipologia, il ritmo che dice: le finestre per funzione non sono sue.
7. **Nella forma**: `ComplexOptions.openings` e `ComplexRequest.openings` (il pool coi tag, il peso e le richieste dei suoi due semi,
   `OPENING_SEEDS`), nella chiave della forma e nell'impronta dei complessi (`Forms`); `PlanInfo.doors[].opening` (la voce, il seme, come si
   apre, lo stipite, la stanza in cui si apre, o perché è nudo), `ComplexInfo.openings` (quante, quante nude, le voci). `COMPLEX_VERSION` 14;
   `openings.ts` nella versione delle forme (`server/formsEngine.ts`).
8. **L'arredo e le ante** (`furnishComplexSteps`, `src/kernel/complexinterior.ts`). L'arredo di un complesso si **pianifica sul complesso
   senza le ante** (`liftLeaves`: le colonne di ogni anta aperta, `OpeningRecord.box`, sopra la soletta del suo piano), così le stanze e le
   porte si leggono come prima: con le ante nella griglia l'arredo vi appoggiava i mobili come a un muro, e un'anta accanto a una porta
   faceva della stanza dietro una «stanza piccola» che resta vuota (le cucine del blocco restavano senza sedie). Le colonne delle ante restano
   libere dai mobili (`RoomsOf.leaf`, `FURNISHING` 7), e **la guardia cammina il ritaglio con le ante**: un mobile che con un'anta chiude
   una via non entra (pianificando senza le ante, un mobile e un'anta chiudevano l'ingresso di due case e quindici ante si perdevano).
   Poi le ante tornano (`putLeavesBack`; dove un mobile ne avesse preso un voxel la porta resta nuda, `fit`, e la forma lo dice). Infine
   **la verifica sul complesso intero** (`keepStanding`): l'arredo va edificio per edificio su ritagli, e la guardia di un ritaglio può
   contare come raggiunti posti che il cammino del complesso non raggiunge (uno scaffale lungo chiudeva un vano di una bottega di
   `neapolis`). Il corpo cammina il complesso arredato; un vano di stanza dove stava (un quadratino di posti, `standingPatch`) e non sta più
   perde i suoi mobili, poi le ante delle sue porte, poi quelle accanto; cinque giri al più.
9. **La mancanza «un'apertura senza voci»** (`openingsLacking`, il genere `openings` del direttore della libreria, `LIBRARY_TASKS.openings =
   model.sculpt`): un tipo del seme che il pool dell'ambientazione dei complessi non ha è chiesto allo Scultore (il Capomastro) con la riga
   della prima tipologia, sotto l'id del seme (`Kernel.growOpening`); i tag li scrive il kernel nella voce (`SculptRequest.opening`), mai lo
   Scultore, anche quando `model.reuse` veste un modello della libreria. I controlli della classe (`checkOpening`): a due semi l'anta vista
   davanti copre il 90 % della sua faccia ed è larga quanto la scatola.

## Conseguenze

- **Le misure** (`npx vite-node lab/scripts/catena-aperture.ts -- --semi 4 --blocchi 1`, in
  [`lab/catena/misure/aperture.txt`](../../lab/catena/misure/aperture.txt)): sulle masse dei tre set del seme 1125 porte, 1034 con
  l'anta (91,9 %); restano nudi i portoni sul pianerottolo della tromba (35), le porte della scala sulle parti comuni (21) e porte di casa
  della torre dove i grembiuli dei pianerottoli non lasciano posto (30). **La prova del seme è la stessa** con le ante e senza in ogni
  complesso misurato (gli stessi semi, nessun vano perso a terra, ai piani, dal grafo, all'aperto). Un complesso costa da pochi millisecondi a mezzo secondo in più.
- **Nel browser** (copie di `neapolis` e `aurora` della run 4, offline, le sei del seme): due lotti di `neapolis` con 23 porte su 27 e 27 su
  34 con l'anta, il blocco 99 su 107 (197 mobili); in `aurora` il lotto 14 su 14 e il blocco 47 su 51 (125 mobili); in ognuno la prova
  pulita. Si vedono il portone con la cornice e le due ante aperte nell'androne, la bottega con la vetrina accanto alla porta e l'insegna, le
  ante chiare fra le stanze, la porta di casa di `aurora` con la targa e le ante di assi, le finestrelle dei bagni; foto in
  [`lab/catena/browser/foto-t725/`](../../lab/catena/browser/foto-t725/). La serranda del box del blocco non si è vista di fronte (la
  facciata dà su un vicolo stretto).
- **La persona del mondo** (`personOut`, misurata e non chiesta al seme, ADR-0391): 22 vani in più su 37 complessi, nelle stanze di un vano
  con due porte allo stesso angolo, dove un'anta aperta lascia meno posti al centro di una persona. Ci arriva ancora; la gente nelle
  abitazioni è di C5, le porte che si chiudono di C4.
- **L'arredo** resta quello di prima nelle stanze e nei numeri (un lotto di `neapolis` 49 mobili con le ante, 50 senza; nel blocco 141 e
  139); costa un cammino del complesso intero in più, qualcuno se un vano si chiude (pochi secondi su un blocco).
- **Il colore**: l'anta prende le persiane dell'edificio (la stessa lettera delle facciate), il vetro il suo; un blocco usa qualche colore in
  più (il ferro, l'ottone, il telaio di ogni voce), oltre le 255 lettere il più vicino come per le facciate.
- **Regola 11**: un programma per tipo, le istanze semi; nessuna immagine.
- `KERNEL_VERSION` sale di `Z` (0.14.14): nessun formato su disco cambia, `ModelInfo.opening` è un campo nuovo che si legge senza fidarsi.

## Che cosa non fa

- **Le porte vere** (aprire e chiudere con `E`, le persone che aprono, lo stato sull'istanza): C4. Oggi ogni anta è disegnata aperta.
- **Il cancello** (`gate`): è un tipo dei tag, non della planimetria (i recinti del set hanno il loro cancello).
- **La firma nel piano** (§ 3.6 dello studio): una voce nuova del pool entra nelle porte che vince quando la forma si rifà (solo aspetto: il
  cammino è della planimetria); un luogo non tiene ancora le voci con cui è nato.
- **Il garage allargato a 20 voxel**: la luce 20 è nei tag, la muratura del box è il cassonetto sul vano di 14.
- **L'Architetto che dice le porte di una tipologia nuova per descrizione**: è di C6.

## Alternative scartate

- **Il programma delle porte di T680 (`DOORS_XML`) che disegna le ante nei voxel col muro**: un'anta per tipo scritta dal kernel, senza pool,
  senza voci nuove del Concilio e senza stato per C4.
- **Il sorteggio per indice nel pool ordinato**: una voce nuova sposterebbe le porte di tutti i complessi.
- **Un portone aperto sul pianerottolo con le ante piatte contro il muro (a 180°)**: per una porta al capo del lato una delle due ante non
  ha muro; resta il vano nudo.
- **La finestrella del bagno col vetro smerigliato sulla stessa finestra**: non è ciò che lo studio chiede; la misura della tipologia resta
  sulla facciata della tipologia.
