# ADR-0334 — Gli edifici né casetta né Grande: il validatore li rifiuta, il censimento li misura sul lotto

Data: 2026-12-02 · Stato: accettato (task T651 del backlog) · Completa: ADR-0219 (la misura della classe), ADR-0289 (le taglie sul lotto), ADR-0209 (le strutture a 16)

## Contesto

Dopo la rigenerazione dal seme di neapolis (30/11) l'autore ha rivisto al centro le case in miniatura, già chiuse due volte (T428 con
`classFit`, T572 con l'impronta minima e `claimSizes` che alza alla Grande). Il censimento di `lab/scripts/edifici-piccoli.ts` non trovava
niente: ogni voce stava nella scatola della sua classe e taglia. La causa (T651, su una copia offline) era nei lotti: alla Genesi il
Cartografo ha scritto l'ambiente «Quartiere dei Condomini» con edifici di 5 × 5 caselle, muri compresi, e il validatore l'ha accettato.
Un edificio di 5 o più sul lato lungo è un lotto di struttura (`lotsOf`), ma a 16 voxel per casella una Grande (6,25 caselle) vuole 7 × 7:
`claimSizes` non può alzarvi una struttura chiesta Media, che resta di 2,3 caselle, mentre sui lotti accanto le case comuni del mondo sono
disegnate Grandi (5,9 caselle). Il forno di Ortensia, la palazzina del forno e il condominio dal portone verde, in quattro luoghi del centro.
La rigenerazione dei modelli conosceva già questi edifici («né 7 × 7 né al più 4 × 4», `recutFaults`, T436), la Genesi no.

## Decisione

1. **Un edificio è una casetta o regge una Grande** (`oddLot` in `src/kernel/stamps.ts`, con `SMALL_LOT` 5 e `LARGE_LOT` 7, gli stessi della
   rigenerazione): al più 4 × 4 muri compresi, o almeno 7 × 7. Fra i due è «né casetta né Grande».
2. **Il validatore rifiuta il programma di un ambiente che ne disegna** (`validateLayout`): letti dalle regole stesse (`oddBuildings`: il
   riquadro dei muri e delle porte che chiudono l'uscita di una regola), perché gli abbozzi di prova di neapolis non facevano nascere le sue
   case, e dagli edifici che gli abbozzi di prova mostrano (i timbri, le regole che `oddBuildings` non legge). Il motivo torna al Cartografo,
   alla Genesi, a «crea un ambiente» e nella rigenerazione. Vale solo per i programmi nuovi: gli ambienti degli universi che esistono non
   passano di nuovo dal validatore al caricamento. Il prompt del Cartografo lo dice; il Cartografo dei modelli locali non mura più la torre
   con gli alberi (un muro di vegetazione non è un muro, e il lotto di 5 × 6 non reggeva la Grande).
3. **Il censimento misura le strutture sul loro lotto** (`edifici-piccoli.ts`): una struttura è «piccola sul lotto» quando la sua impronta
   è sotto la soglia del lato più corto dei lotti di struttura su cui sta, e il censimento elenca gli ambienti che il validatore oggi
   rifiuterebbe. `--ripara` le dà la densità che riempie il lotto più piccolo (`vpt` in `models/index.json`), senza chiamate, finché la
   rigenerazione non le scolpisce di nuovo; non è un rimedio del kernel, che resta com'era sui lotti di prima.

## Conseguenze

- Una Genesi o un ambiente nuovo non possono più dare case in miniatura per i lotti: la via che le ha fatte tornare è provata da
  `tests/case-in-miniatura.test.ts` (il programma di neapolis rifiutato, il Cartografo che lo riscrive a 7 × 7, la struttura che vi sta Grande).
- Un ambiente con edifici di 5 × 5 costa al Cartografo un secondo tentativo; gli ambienti del seme ne sono privi (test).
- Gli universi che esistono restano come sono: neapolis, orichalcum e sidera hanno ambienti con edifici fra i due; dove una struttura ci sta
  piccola la si ripara con `--ripara` (neapolis: tre voci a `vpt` 10) o, a pagamento, riscrivendo l'ambiente con la rigenerazione
  (`--ambienti`) e riscolpendo le strutture alla Grande.
