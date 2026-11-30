# ADR-0319 — Le carte di prima nella rigenerazione dal seme: un'eccezione locale alla parentela

- **Stato**: accettato
- **Data**: 2026-11-30
- **Task**: T638 (l'autore, 30/11 11:10: rigenera dal seme neapolis, orichalcum, sidera e aurora sui crediti API rimasti e vuole
  «portarsi dietro le creazioni più belle»)
- **Estende**: ADR-0170 (le carte portate prima della Genesi), ADR-0243 (le parti incluse), ADR-0143 (la generazione differita),
  ADR-0136 (la versione del kernel e le migrazioni)

## Contesto

Gli universi di oggi sono del contratto 0.12, quelli che nascono dal seme del kernel 0.13. La scelta delle carte (ADR-0170,
`server/bring.ts`) prende solo dai parenti: la stessa radice, cioè lo stesso contratto. Gli universi vecchi l'orchestratore li sposta in
`universes/<nome>-012/`, coi repository intatti: senza un'altra via, rigenerare dal seme butta via tutti i modelli che lo Scultore aveva
fatto bene, e la rigenerazione spende per rifarli.

## Decisione

1. **Un'opzione dello strumento locale**: `npm run genera -- <universo> --porta <vecchio>[,<vecchio>…] [--voto <n>] [--porta-max <n>] [--prova]`
   (`tools/generazione/porta.ts`). Vale solo su un universo senza Genesi: dopo la nascita dal seme e prima della Genesi; a Genesi fatta
   non porta nulla e la generazione continua, così il generatore della pipeline può ripetere lo stesso comando a ogni corsa; prima, un
   universo vecchio che non si legge (non c'è, un'altra era, nessuna migrazione) ferma il comando prima di spendere.
2. **Cosa si porta**: le carte (con il loro `card`, fatte dallo Scultore) col voto dell'Artista almeno `--voto` (6 se non detto), delle
   classi dei modelli piccoli e riusabili (`PORT_CLASSES`: mobili, oggetti, sassi, piante, copertura, rocce, navi, persone, animali, bestie,
   bracci, suoni); mai strutture né edifici, che le strutture modulari sostituiscono, mai una parte da sola. Le migliori prima, un id una
   volta, mai uno che la libreria ha già; al più `ai.maxModels`/2 o `--porta-max` (contando quelle portate da una corsa di prima).
3. **La stessa via di una carta portata**: `admitCard` di `server/bring.ts` (estratto da `bringCards`, che resta com'era per le rotte):
   `broughtEntry` (il titolare è il master del gioco o il viandante solo, la catena cresce di un anello col nome dell'universo vecchio),
   le parti incluse (ADR-0243), il programma controllato sul motore come una carta fatta a mano (`ProgramChecker`, qui quello del processo).
   Un commit del kernel dei soli `models/`. Una carta che non passa si scarta col motivo e si prova la successiva: lo strumento non è
   tutto-o-niente come la scelta del master.
4. **La parentela allentata solo qui**: un universo vecchio entra se è della stessa era `X` e di un contratto non dopo quello del kernel, e
   se le migrazioni lo portano al contratto di oggi (`portedFiles`, che porta anche i programmi dove un passo li cambia); la radice non si
   guarda. Le rotte del server (`kin`, `bring`) restano alla stessa radice e allo stesso contratto: lì sceglie un giocatore, qui l'autore
   sul suo disco.
5. **`--prova`** elenca le carte che entrerebbero, ognuna letta e controllata, e non scrive nulla, né l'universo né il lucchetto della
   generazione.
6. **Il generatore della pipeline**: una voce di `generazione` con `porta` (e facoltativo `portaVoto`) aggiunge `--porta` (e `--voto`) al
   comando, o li mette dove il comando dice `{porta}` e `{voto}` (`withPort`); senza `porta` il comando resta com'è.

## Conseguenze

- La rigenerazione dal seme non rispende per i mobili, gli oggetti e le figure buone di prima; la Genesi li vede come carte portate
  (`broughtForGenesis`).
- Il kernel non cambia (nessun salto di versione): cambiano lo strumento, `server/bring.ts` (un rifattore senza effetti sulle rotte) e il
  generatore.
- Sicurezza: nessuna superficie nuova; la parentela allentata vive in un comando locale che il server di produzione non ha.
