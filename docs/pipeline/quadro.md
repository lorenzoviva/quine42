# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 24/12/2026 alle 06:47 CET, epoca 1235 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`:** `claude`/`fable`/`sonnet`/`haiku` 5h **24 %** alle 06:44 (reset **08:00 CET**), settimana `all models` **45 %**, `Fable` **11 %** (reset 24/12 17:00 CET; un task `max` ne prende 10-18 punti: `T786` può esaurirla prima di finire, allora riprende dopo le 17:00; **promozione Anthropic fino al 03/01/2027: limiti raddoppiati**); `Gemini Models` settimana **73 %** (reset 29/12 06:08 CET), 5h **75 %** (reset 09:53 CET); `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: l'autore forza i lanci (`lancia Txx --rischio`) senza fermarsi per la finestra 5h fino al reset settimanale di gio 24/12 17:00 CET.
- **Generatore (`claude`, abbonamento `api: false`):** acceso, fermo per nessun universo da generare; giri `voci-sole` e `mobili` chiusi su tutti gli universi; `sidera` e `orichalcum` (modelli-mancanti) a tetto fino al 24/12.
- **Chiusi:** catena di T659 (ADR-0342, il mondo dalla libreria; restano regioni già viste in acqua sul bordo), step 44 e 45, assistente dell'editor (A1-A6), Spazio (S6, non provato su Gemini reale). Rossi solo locali di questo worktree, da file dell'autore: 2 `forte-handmade`, 1 `docs/.tmp` in `documenti.test.ts`.
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify **tolto** (`T766`, ADR-0409). Kernel attuale: **0.14.39** (`T772`, ADR-0423). **Numeri già dati**, perché due rami con lo stesso numero non fanno conflitto e git non lo dice: versioni `0.14.40` `T786`, `0.14.41` `T790`, `0.14.42` `T777`, `0.14.43` `T774`, `0.14.44` `T775` (scritte nei blocchi); ADR `0424` `T786`; voce di sicurezza `V-068` `T786`. **`AGENTS.md` a 54 228 byte su 55 296**: chi aggiunge deve spostare il «come» nei dettagli.

## Pronti e priorità

- **Prima di tutto (autore, 24/12: finire i crediti di Fable entro le 17:00 CET, senza interrompere niente né saltare dipendenze):** **`T786`** (`fable`, max) è in corso dalle 06:25, **`T777`** (`claude`) nel secondo posto dalle 06:37. Poi `T774` e `T775`, uno alla volta, se la finestra 5h regge anche la fine di `T786`; **`T743` dopo il reset delle 17:00** (è già pronto), perché le sue Genesi prenderebbero la finestra alla catena.
- **Riavvio della pipeline da riprovare** (`riavvia --dopo`; quello delle 06:25 è fallito, gira ancora il codice di prima nel terminale dell'autore). `T799` è integrato (`b6130422`): il processo nuovo apre subito la pagina, poi aspetta che il vecchio esca; provato anche col codice che gira ora. **Darlo quando `T786` finisce o si ferma sui crediti di Fable, non prima:** da quando è chiesto non riprendono nemmeno i task sospesi su un limite, finché tutti gli altri non finiscono. Mai con lanci già chiesti in `modalita.json`.
- **Finché non si riavvia manca `T794`:** un task di Claude fermo sul limite mentre aspetta un comando in sottofondo non riparte da solo. A ogni turno guardare `traccia T786` e gli altri su Claude, soprattutto dopo le 08:00 e le 17:00: se uno è fermo sul limite e il reset è passato, `interrompi Txx` e `riprendi Txx`.
- **Su `neon`:** solo `T790`; altri pronti per `neon` non ce ne sono. `T777` e `T790` partono dal base con `T772` e ne fanno la **prima suite intera** (`T798` ha fatto solo i test mirati e la sicurezza).
- **Finestra 5h:** con due task di Claude scende di circa 27 punti l'ora, quindi può finire poco prima delle 08:00; sotto il 30 % non lanciare altro su Claude prima del reset.
- **Merge attesi:** `T786`, `T777` e `T790` cambiano tutti la riga della versione, e `T786` e `T777` la lobby: chi finisce per secondo vorrà un task «Integrare».
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415, studio `docs/design/confine-kernel-universo.md`. **D/T768 chiusa (autore 23/12: tutto in Fase I) → catena `T771`-`T793`, tutta approvata, circa il 93 % di una settimana**, più `T795` (il Concilio scrive impianti e ipogei; autore 24/12, priorità 42, dopo `T781`). Minimo per la 1.0.0: `T771`-`T777` (integrati `T771`, `T772`, `T773`, `T776`; in corso `T777`; restano `T774`, `T775`). `T778` e `T779` aspettano `T743`; `T788` prende la forma dal banco di `T787` (dirlo all'autore prima del lancio). Su `neon`, in parallelo a Claude: `T790` (spostato da Opus il 24/12: kernel senza browser, con le registrazioni prima/dopo come prova; detto all'autore), `T779`, `T793`; su `fable`: `T786`, `T788`. Spese API ammesse: `T787` 5 $, `T786` 1 $.
- **Ordine approvato dall'autore (23/12, D/dopo-T744 chiusa):** `T743` dopo il reset del 24/12 17:00 (Genesi nuove di `neapolis`, `orichalcum`, `aurora` in copia; **solo abbonamento, `--via coda`, mai le API, tetto 10 % della settimana per universo**), poi la catena dello step 46 per priorità (19-41). Dopo `T743` si dà la libreria coi treni agli universi veri: da chiedere all'autore, oggi non hanno reti.
- **Catene chiuse:** taglia minima abitabile (`T717`-`T722`, `T676d`); idrografia (`T701`-`T708`; restano riva dei laghi e chiuse); scale (`T723`-`T742`, `T744`, ADR-0390..0413; resta solo la prova `T743`).
- **Finiti e integrati di recente:** `T772` via `T798` (`e5e5a164`, ADR-0423, V-067 chiusa: il master vede quali file del seme il suo universo non segue più e ne riprende uno; in molti solo dai test → `T743`), `T785` (ADR-0422, V-066 nata chiusa: i moduli Lua leggono luoghi, individui e imprese per elenchi di campi, anche dove nessuno guarda, e scrivono una riga di cronaca controllata; nessun modulo del seme la usa ancora, non provata coi modelli veri), `T773` via `T797` (ADR-0421: un modulo Lua ascolta gli eventi; in molti `world.open` dentro un evento non arriva al client → `T782`), `T770` via `T796` (ADR-0420: il Concilio scrive il mezzo che manca a una linea; mancano treni sotto il suolo, tetto che si apra per chi è a bordo, binario in piano lungo le fermate; non provati in molti, tocco, Genesi vera → `T743`), `T776` (ADR-0419: le mancanze di primitive nel registro), `T794` (ADR-0418: un task fermo sul limite riprende da solo; vale dopo il riavvio), `T771` (ADR-0417, il Contratto; restano dichiarati `free_real`, `precincts`/`delves` → `T795`, `persist`, premesse, tag dei tileset, 17 commit senza carte). I precedenti: `dossier Txx`.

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

- **1234 (claude):** riavvio fallito e capito, `T799` scritto e lanciato, `T798` rilanciato (la sua richiesta si era persa col processo chiuso), `T786` ripartito alle 06:25.
- **1235 (claude):** nessun agente doppio dopo il riavvio fallito; `T798` e `T772` integrati (kernel `0.14.39`, ADR-0423), lanciati `T777` e `T790` con `--rischio`; `T799` integrato, riavvio rimandato a dopo `T786`.
