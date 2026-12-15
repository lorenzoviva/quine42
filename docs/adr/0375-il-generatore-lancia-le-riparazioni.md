# ADR-0375 — Il generatore lancia le riparazioni degli universi

Data: 2026-12-15 · Stato: accettato (task T709 del backlog) · Estende: ADR-0177 (il generatore), ADR-0216 (la rigenerazione dei modelli), ADR-0285 (il generatore fuori dai posti) · Riferimenti: ADR-0143 (generazione differita e cancello), ADR-0219 (`edifici-piccoli`), ADR-0296 (`terreno`), ADR-0354 (`libreria`), ADR-0360 (`oggetti`), ADR-0364 (mezzi), ADR-0367 (stile degli edifici)

## Contesto

Il generatore della pipeline (`tools/pipeline/generatore.mjs`) conosceva solo la generazione dal seme e `"rigenera": "modelli"` con `comandoRigenera` fisso (`{universo}`, `{rigenera}`, `{tetto}`): non passava opzioni in più, saltava `libreria`, `oggetti` e `terreno`, non sapeva lanciare uno script di riparazione senza chiamate né mettere un tag di riserva prima di toccare un universo.

## Decisione

1. **Argomenti a elenco** (`argomenti` su una voce di `config.json → generazione`): coppie opzione-valore solo dall'elenco ammesso (`EXTRA_FLAGS`: `--tipi`, `--classi`, `--generi`, `--giro`, `--modelli`, `--modello`, `--ambienti`, `--libreria`, `--sforzo`), con valori controllati (id, numeri interi non negativi, nomi semplici; mai spazi, `;` né percorsi). Un'opzione fuori elenco, ripetuta o con un valore sporco ferma la voce con `errore` e il motivo in `stato`, senza lanciare né toccare l'universo.
2. **Tutti i modi di `--rigenera` e i giri separati**: `REGEN_MODES = ['modelli', 'terreno', 'libreria', 'oggetti']`. Se la voce dice `--giro <nome>` (anche senza `--rigenera`, supportato in `tools/generazione/genera.ts`), il giro entra sia nel nome del file di progresso (`<nome>.rigenera-<modo>-<giro>.json` o `<nome>.<giro>.json`) sia nella chiave dello stato (`<nome>:rigenera-<modo>-<giro>` o `<nome>:<giro>`), così due giri dello stesso modo non si confondono e una voce di riparazione non viene saltata da una generazione precedente già `finito`.
3. **Script di riparazione a elenco** (`script` su una voce di `config.json → generazione`): solo da `REPAIR_SCRIPTS` (oggi solo `edifici-piccoli` → `npx vite-node lab/scripts/edifici-piccoli.ts -- <percorso> --ripara`, tradotto da `directCommand` in `node` diretto senza shell). Non avvia la coda degli abbonamenti, ha chiave `<nome>:script-<id>` e chiude con la riga standard di esito (`finito — N passi in questa esecuzione`).
4. **Righe della guida di stile come passo della voce** (`righeStile`): se la voce elenca righe `Intestazione: testo` (es. «Accenti rari» ed «Edifici» per `thalassa`, ADR-0367), il generatore le aggiunge in modo idempotente a `world/style.md` (dopo `Palette:`) con un commit del `Kernel` prima di lanciare il comando, dopo il tag di riserva.
5. **Tag di riserva e cancello di ADR-0143**: prima di ogni voce il generatore controlla che l'universo non abbia un mondo acceso (`universes/.running/<nome>.json`) né un altro lucchetto di generazione (vale anche per gli script e per `lab/scripts/edifici-piccoli.ts --ripara`, che prende `takeGeneration`), poi mette il tag `prima-della-riparazione-<AAAA-MM-GG>` su `HEAD` senza mai sovrascrivere un tag già presente dello stesso giorno, oltre ai tag propri dei singoli modi.

## Conseguenze

- Le cinque riparazioni approvate (stile e undici Grandi di `thalassa`, mezzi sui sei universi, strutture mancanti di `orichalcum`, nomi degli oggetti di `astra`, `edifici-piccoli --ripara` su `neapolis`) girano in sequenza sull'abbonamento (`api: false`, `--via coda`) senza interventi manuali intermedi né rischi di sovrascrivere il lavoro o un mondo acceso.
- `comandoRigenera` in `config.json` non fissa più `--giro a1`: il giro lo decide la singola voce.
