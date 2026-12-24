# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 24/12/2026 alle 08:15 CET, epoca 1241 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`:** 5h **83 %** alle 08:11 (reset **13:00 CET**), `week (all models)` **41 %** e `Fable` **5 %** (reset 24/12 17:00 CET; **promozione Anthropic fino al 03/01/2027: limiti raddoppiati**); `Gemini Models` settimana **59 %** (reset 29/12 06:08 CET), 5h **21 %** (reset 09:53 CET); `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: l'autore forza i lanci (`lancia Txx --rischio`) senza fermarsi per la finestra 5h fino al reset settimanale di gio 24/12 17:00 CET.
- **Generatore (`claude`, abbonamento `api: false`):** acceso, fermo: niente da generare (giri `voci-sole` e `mobili` chiusi, `sidera` e `orichalcum` a tetto fino al 24/12 17:00).
- **Chiusi:** catena di T659 (ADR-0342, il mondo dalla libreria; restano regioni già viste in acqua sul bordo), step 44 e 45, assistente dell'editor (A1-A6), Spazio (S6, non provato su Gemini reale). Rossi solo locali di questo worktree, da file dell'autore: 2 `forte-handmade`, 1 `docs/.tmp` in `documenti.test.ts`.
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify **tolto** (`T766`, ADR-0409). Kernel nel base: **0.14.42** (`T777`, ADR-0424). **Numeri già dati**, perché due rami con lo stesso numero non fanno conflitto e git non lo dice: versioni `0.14.43` `T790` (via `T800`), `0.14.44` `T786`, `0.14.45` `T774`, `0.14.46` `T775`; ADR `0425` `T790`, `0426` `T786`, `0427` `T774`, `0428` `T775`; voci di sicurezza `V-068` `T786`, `V-069` `T774`, `V-070` `T775`. Il ramo di `T786` dice ancora 0.14.40 e ADR-0424: l'ADR lo rinumera `integra`, la versione il merge. **`AGENTS.md` a 54 225 byte su 55 296**: chi aggiunge deve spostare il «come» nei dettagli.

## Pronti e priorità

- **Prima di tutto (autore, 24/12: finire i crediti di Fable entro le 17:00 CET, senza interrompere niente né saltare dipendenze):** due task di Claude insieme fino alle 17:00. In corso **`T786`** (`fable`, max: documenti e test mirati fatti, restano typecheck, suite intera e commit) e **`T774`** (`claude`, extra, browser, dalle 08:09).
- **`T800`** (`neon`, dalle 08:11) porta `T790` sopra `T777`: solo tre righe di versione, test mirati. **Quando finisce:** `integra T800`, poi `integra T790` (toglie worktree e ramo).
- **Quando `T786` finisce** (dopo `T800`): `integra T786` si fermerà su `registro.md`, `catalogo.mjs`, `council.ts`, `ai/models.ts` e la versione → task «Integrare T786» (0.14.44, ADR-0426, V-068; la lobby con `scripts` e `engineerTier` insieme va guardata nel browser) su `fable` se gli restano crediti, se no su `claude`; intanto `lancia T775 --rischio`. **Se si ferma sui crediti settimanali di Fable** riprende da solo alle 17:00: `assegna` su un altro modello non serve, una ripresa tiene il modello con cui è partita.
- **Poi, in ordine di priorità:** `T775`, `T782`, `T783`, `T784` (pronti; `T781` dopo `T774` e `T775`). **`T743` dopo il reset delle 17:00**, perché le sue Genesi prenderebbero la finestra alla catena. Su `neon` dopo `T800` non c'è altro di pronto.
- **Riavvio della pipeline da riprovare** (`riavvia --dopo`; gira ancora il codice di prima, `T799` è integrato). Parte appena nessun task è attivo, e i sospesi su un limite non contano: **il momento buono è quando la finestra 5h finisce (verso le 11), coi task di Claude sospesi e `neon` fermo**; riprendono alle 13:00 nel processo nuovo. Mai con lanci già chiesti in `modalita.json`, né mentre qualcosa lavora: da quando è chiesto non riprende e non parte più niente.
- **Finché non si riavvia manca `T794`:** un task di Claude fermo sul limite mentre aspetta un comando in sottofondo non riparte da solo. A ogni turno guardare `traccia` dei task su Claude, soprattutto dopo le 13:00 e le 17:00: se uno è fermo sul limite e il reset è passato, `interrompi Txx` e `riprendi Txx`.
- **La suite intera sul base** non è più girata dopo `T772`: `T777` e `T790` l'hanno fatta ognuno sul suo ramo (rossi corretti e rilanciati da soli). La prima con tutto insieme la fa `T774` alla fine.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415, studio `docs/design/confine-kernel-universo.md`. **D/T768 chiusa (autore 23/12: tutto in Fase I) → catena `T771`-`T793`, tutta approvata**, più `T795` (il Concilio scrive impianti e ipogei; autore 24/12, priorità 42, dopo `T781`). Per la 1.0.0 restano `T774` e `T775`. `T778` e `T779` aspettano `T743`; `T788` (`fable`) prende la forma dal banco di `T787` (dirlo all'autore prima del lancio). Su `neon`: `T779`, `T793`. Spese API ammesse: `T787` 5 $, `T786` 1 $.
- **Ordine approvato dall'autore (23/12, D/dopo-T744 chiusa):** `T743` dopo il reset del 24/12 17:00 (Genesi nuove di `neapolis`, `orichalcum`, `aurora` in copia; **solo abbonamento, `--via coda`, mai le API, tetto 10 % della settimana per universo**), poi la catena dello step 46 per priorità (19-41). Dopo `T743` si dà la libreria coi treni agli universi veri: da chiedere all'autore, oggi non hanno reti.
- **Catene chiuse:** taglia minima abitabile (`T717`-`T722`, `T676d`); idrografia (`T701`-`T708`; restano riva dei laghi e chiuse); scale (`T723`-`T742`, `T744`, ADR-0390..0413; resta solo la prova `T743`).
- **Finiti e integrati di recente:** `T777` (`4a10a7fd`, ADR-0424: il livello dell'Ingegnere in Genesi e lobby, `standard`/`strong`/`max` col tetto a richiesta; non provato a pagamento né in molti nel browser; con la via diretta ad Anthropic la lobby in molti mostra i nomi di Google), `T772` via `T798` (`e5e5a164`, ADR-0423, V-067 chiusa: il master vede quali file del seme il suo universo non segue più e ne riprende uno; in molti solo dai test → `T743`), `T785` (ADR-0422, V-066 nata chiusa: i moduli Lua leggono luoghi, individui e imprese per elenchi di campi, anche dove nessuno guarda, e scrivono una riga di cronaca controllata; nessun modulo del seme la usa ancora, non provata coi modelli veri), `T773` via `T797` (ADR-0421: un modulo Lua ascolta gli eventi; in molti `world.open` dentro un evento non arriva al client → `T782`), `T770` via `T796` (ADR-0420: il Concilio scrive il mezzo che manca a una linea; mancano treni sotto il suolo, tetto che si apra per chi è a bordo, binario in piano lungo le fermate; non provati in molti, tocco, Genesi vera → `T743`), `T794` (ADR-0418: un task fermo sul limite riprende da solo; vale dopo il riavvio), `T771` (ADR-0417, il Contratto; restano dichiarati `free_real`, `precincts`/`delves` → `T795`, `persist`, premesse, tag dei tileset, 17 commit senza carte). I precedenti: `dossier Txx`.

## Attese dall'autore

- **D/npm-test (aperta il 24/12, `domande/npm-test.md`):** `npm test` nei worktree dei task parte col vitest sbagliato e non esegue niente; consiglio A, tre righe di `package.json`. Se dice sì è un task piccolo suo.
- **Accesso della CLI di Claude:** scade fra il 30/12 e il 02/01 (`claude auth status --text`, ancora così il 24/12 alle 05:11): l'autore rifà `claude auth login` prima del 30/12, se no si fermano i task su Claude e l'orchestratore. Ricordarlo finché la data non cambia.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `limiti.conto.claude: 1` e `moltiplicatoreStima: 1` restano invariati salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude, 2 `agy` con `neon` a 2); **due Claude insieme fino al 24/12 17:00 CET** (autore, D/due-Claude A: il secondo si lancia con `lancia Txx --rischio`, `config.json` non cambia), **poi di nuovo uno solo** (`limiti.conto.claude: 1`, salvo `p0`); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base.

## Ultime 2 epoche

- **1240 (claude):** ripresi `T786` (08:01) e `T777` (08:02, priorità 0); `aspetta` alla domanda di lancio.
- **1241 (claude):** `T777` integrato, `T774` lanciato (rischio preso), `T790` finito e fermo sulla versione → `T800` su `neon`; numeri nuovi per `T774` e `T775`.
