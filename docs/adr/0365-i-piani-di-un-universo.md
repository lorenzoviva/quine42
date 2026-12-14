# ADR-0365 — I piani di un universo: le quote dei piani nelle premesse, lette dal kernel

Data: 2026-12-14 · Stato: accettato (task T689 del backlog) · Completa: ADR-0297 (i complessi), ADR-0301 (le premesse e l'Architetto),
ADR-0302 (i quartieri), ADR-0162 (i piani di una struttura che cresce a regole)

## Contesto

Nella prova della run 4, in `aurora`, l'autore ha trovato il complesso molto bello, ma il palazzo con le facciate rosa troppo moderno e alto
(`docs/userchats/palazzo_aurora.png`): gli edifici di `aurora` devono essere **per lo più di uno o due piani e raramente di tre**, anche nei
complessi, e i piani si dicono **per universo**. Le premesse dell'autore (ADR-0301) dicevano solo un tetto (`aurora` ≤ 3 piani), che le masse
tenevano: su 200 semi di ogni massa e quartiere dell'`aurora` della run, il 64 % degli edifici era di un piano, il 19 % di due e il **17 % di
tre**; per vani di terra il 25 % a tre piani, e sul lotto di un luogo, dove in media sta un edificio e poco più, il **31 %**. La locanda rosa
(`intonaco-rosa`) era una delle quattro tipologie con un peso di un quinto, con marcapiani e cornice chiari su un intonaco liscio: a tre
piani si leggeva come un palazzo dell'Ottocento.

## Decisione

1. **Le quote dei piani sono una premessa dell'universo** (`MassingPremises.storeyShares`, `src/kernel/complex.ts`): i piani («1»-«12») → il
   peso 0-1, nel modulo del set dei complessi (`premises`) o in una massa (la sua); il validatore le vuole intere e coi pesi (`storeySharesErrors`
   in `premisesErrors`). Una massa prende le sue o quelle del modulo; una massa a sé (la torre di `neapolis`) solo le sue, la stazione del vuoto
   nessuna (`storeySharesFor`). Il seme le dice solo per `aurora`: 45 % un piano, 50 % due, 5 % tre (`tools/bricks/massings.ts`, `PREMISES`): «raramente» è uno su venti.
2. **Il kernel le legge, non come tetto** (`storeysByShares` in `runMassing`): dopo il programma della massa, ogni edificio come si vede tira i
   suoi piani dal seme e dalla sua prima colonna, mai dall'orologio, e il kernel abbassa i più alti colonna per colonna (vanno i piani sotto
   l'ultimo: l'ultimo piano, la cima del nucleo, il tetto e ciò che vi sta scendono; a un piano il piede del nucleo diventa una stanza). Mai sotto
   la porta di una scala esterna o di un ponte accanto, mai a un piano dove c'è un torrino; un edificio coi piani non uno sull'altro resta com'è.
   Abbassa soltanto: non alza mai una casa bassa.
3. **Le quote sono di tutti gli edifici, e contano quelli bassi che la massa fa da sé.** Il kernel misura una volta per programma i piani che la
   massa dà ai suoi edifici su 32 semi fissi (`ownStoreys`, `SHARE_SEEDS`), e dall'alto ogni piano prende la sua quota dagli edifici alti
   abbastanza (`storeyTakes`); un edificio scende dai suoi piani finché uno lo prende, con un solo tiro. La quota che un piano non può avere (troppo pochi edifici così alti) passa al piano sotto, mai dritta a terra: una massa di sole case di due piani ne tiene il 55 %. Così il lotto di un luogo di `aurora`
   arriva quasi alle quote dette (44 % / 53 % / 3 %: la quota dei tre piani va solo alle case nate di tre), e il borgo di un blocco, dove la massa fa da sé il 68 % di casette di un piano, tiene le sue
   casette e porta i tre piani al 5 %. Con la prima quota provata (45 / 45 / 10) un blocco della run teneva ancora tre case su sette a tre
   piani: «raramente» è stato portato a uno su venti. Prima, a ogni seme per conto suo, il lotto di un luogo (un edificio o due) restava al 67 % di un piano.
4. **Una tipologia può dire i suoi piani** (`TypologySpec.storeys`, `{ min, max }`): il quartiere la tira solo per un edificio di quei piani, se
   ne ha un'altra (`quarterTypologies`); senza quartiere (i complessi posati prima dei quartieri) un edificio che la sua tipologia non veste ne
   prende un'altra fra quelle che la massa veste (`refitStoreys`). La locanda di `aurora` torna al borgo: a graticcio su un intonaco rosa antico, travi scure, bifore con gli
   scuri di legno, la gronda delle altre case, senza marcapiani né cornice chiara, al più di due piani, e un edificio su dieci nei quartieri
   del seme (prima uno su cinque).
5. **Le strutture dello Scultore** (`structureStoreys`, `src/kernel/massing.ts`): in un universo con le quote la richiesta di una struttura che
   cresce a regole dice i piani, tirati dalle quote dall'id del modello fra due e più (una struttura ha due piani, ADR-0162), e il più alto
   dell'universo; il controllo rifiuta più piani raggiunti a piedi (`CheckOptions.storeys`, «piani: N (in questo mondo al più M)»). Lo chiedono
   il `ModelDirector` e la rigenerazione dei modelli.
6. **L'Architetto e il Cartografo le leggono** nelle premesse (`premisesText`: «gli edifici per piani: …, il kernel abbassa i più alti»); una
   massa scritta non le copia nelle sue premesse: restano del modulo, e ciò che l'autore cambia lì vale anche per lei.
7. **Il dato dell'universo**: l'`aurora` dell'autore (`step8.2A-lab3d/universes/aurora`, tag `prima-di-T689`) ha le quote, la locanda nuova e
   i suoi pesi nei due quartieri del seme; il quartiere del Cartografo («borgo dei cavatori») resta com'era.

Il kernel sale a 0.13.46: un universo che non dice le quote resta com'era; uno che le dice va letto da un kernel che le conosce (uno di prima
rifiuta la premessa sconosciuta e il modulo dei complessi).

## Conseguenze

- Su 200 semi l'`aurora` dell'autore passa da 64 % / 19 % / 17 % a 64 % / 31 % / 5 % (per vani di terra da 49 / 26 / 25 a 49 / 43 / 7); la
  locanda non sta più su tre piani. Misure: `npx vite-node lab/scripts/piani-complessi.ts -- [universes/<nome>] --ambientazione aurora
  --semi 200`, in `lab/strutture-modulari/piani/`. I test: `tests/piani-universo.test.ts`.
- Le masse abbassate si tessono e si camminano ai semi di prova come prima (`proveMassing` su tutte le masse del seme).
- Nel browser, su due copie dell'`aurora` dell'autore (prima e dopo il tag): il blocco dei cavatori in (0, 54) perde le due case di tre
  piani e la locanda rosa diventa una casa a graticcio di un piano; nel blocco in (0, −36), senza quartiere, la locanda passa a una casa di un
  piano e due case su sette restano di tre (il tiro di quel seme); il centro non cambia (sono strutture scolpite). Le foto in
  `lab/strutture-modulari/piani/foto/`.
- La prova di una tipologia resta sull'edificio di tre piani (`proveTypology` senza le premesse).
- Meno case alte, meno nuclei e quindi meno cantine sotto di essi: il campione dei modelli locali per l'Architetto (`sampleMassing`) mette per
  prima la casa col nucleo, così il suo sottosuolo ha dove scavare.
- Ciò che resta: il borgo di un blocco non arriva al 45 % di due piani (le casette di un piano sono della massa, il kernel non alza); le
  strutture già scolpite dell'`aurora` (la locanda con la cantina, le case comuni) restano dei piani che hanno finché non si rigenerano.
