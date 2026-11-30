# ADR-0315 — Il motivo quando l'onda di una massa non si chiude

- **Stato**: accettato
- **Data**: 2026-11-30
- **Task**: T618 (D3 A di D/T596: «quando l'onda non si chiude, il kernel cerca i vani della massa che la contraddicono e li dice
  all'Architetto»)
- **Estende**: ADR-0309 (il collaudo di una massa su tre semi), ADR-0304 (il torrino che si apre oltre `T`), ADR-0301 (le masse del
  Concilio e il loro collaudo)

## Contesto

Nella prova pagata (T596) due masse dell'Architetto sono cadute col solo «l'onda non si chiude (le condizioni iniziali sono
contraddittorie)»: la corte di `neapolis` e il primo tentativo delle file di `orichalcum`. Il risolutore sa solo che, dopo i divieti delle
maschere (`cellMasks`), un vano è rimasto senza tasselli; l'Architetto non sa che cosa cambiare. Il torrino del primo giro, la prova
l'aveva trovato per esclusione, e il kernel ora lo dice prima dell'onda (`turretErrors`); le altre regole dei tasselli no.

Togliere i divieti di un vano alla volta su tutta la griglia, come la prova, non basta: le masse del Concilio sono quasi sempre simmetriche,
lo stesso guasto si ripete in ogni edificio, e nessun vano da solo scioglie il tutto. Ed è lento: una propagazione intera costa 0,2-0,4 s.

## Decisione

1. **Una ricerca locale** (`waveWhy`, `src/kernel/wavewhy.ts`), quando l'onda di un collaudo si contraddice prima della prima
   osservazione (`CONTRADICTORY_START`, `src/mj/wfc.ts`):
   - dal vano che si svuota per primo (`WfcSolver.firstDead`), la scatola più piccola attorno (mezzo lato da 1 a 3) i cui divieti già si
     contraddicono, coi vani fuori liberi (togliere divieti allarga solo l'onda);
   - il **filtro per eliminazione** sulla scatola: si tolgono i divieti dei vani, i più lontani prima, a blocchi che si dimezzano dove la
     scatola vivrebbe senza di loro, fino a uno; ciò che resta è un insieme di vani che si contraddicono, nessuno superfluo.
   La propagazione della ricerca si ferma al primo vano svuotato (`propagate(…, stopAtDead)`) e l'onda riparte da quella segnata
   (`mark`/`rewind`): l'esito del risolutore non cambia.
2. **Il motivo**, per i più vicini (al più due detti): dove sono, la loro lettera, il tassello del set che più si avvicina a starci (quello
   che manca meno lati) coi lati che non incontra, la sua faccia e ciò che il vicino può mostrargli (in parole: muro, porta, passaggio, aria,
   solaio…), le lettere che il set metterebbe lì; se la lettera ci starebbe senza ciò che la massa le chiede, che cosa (il passaggio verso un
   altro edificio, un tassello che esce dalla griglia). Per esempio, le file di `orichalcum`: «in 3,4,1 `A` il tassello «aria» ha aria verso
   3,3,1 `j`, dove il vicino ha porta a quota 2» (la porta del pianerottolo dà sull'aria); la corte di `neapolis`: «`B` in 5,5,4 ci
   starebbe solo con un passaggio verso 5,4,4, che è di un altro edificio».
3. **Solo nel collaudo**: `buildComplex` la fa con `explain`, che `proveMassing` passa; il motivo torna all'Architetto col seme. Nel mondo
   il seme seguente, senza ricerca (non toglie tempo a `COMPLEX_TIME`).
4. **Tetti** (`WAVE_WHY`): 400 prove, 2,5 s, più un secondo per l'analisi dei vani detti (regola 7); una ricerca tagliata lo dice
   («ricerca interrotta»). Le stesse maschere danno lo stesso motivo a ogni prova, finché l'orologio non taglia.

## Conseguenze

- Le due masse cadute della prova tornano ora coi vani (`tests/onda-motivo.test.ts`), e il torrino del primo giro, prima del suo
  controllo, si trova con la stessa ricerca. Una massa che non si tesse costa al collaudo 0,2-1,2 s in più a seme.
- Ciò che la ricerca trova sono regole dei tasselli che il prompt dell'Architetto non dice ancora: il pianerottolo del nucleo (`q` `k`
  `j`) ha la porta sul lato opposto alla rampa (`Q` `K` `J`), come il torrino; una stanza d'angolo fra il nucleo e un altro edificio non ha
  da dove entrare; una stanza del pian terreno vuole qualcosa sopra. Scriverle nel prompt è il passo dopo (D3 B).
- Un'onda che si contraddice più tardi, a tentativi («nessun tentativo senza contraddizioni»), resta col motivo di prima.
- Kernel 0.13.1 nel suo ramo, 0.13.3 quando entra dopo il lotto come quartiere (ADR-0313) e il sottosuolo del complesso (ADR-0314): il contratto non cambia, i complessi del mondo sono gli stessi.
