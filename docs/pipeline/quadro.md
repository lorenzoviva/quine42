# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 24/12/2026 alle 12:40 CET, epoca 1245 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`:** 5h **25 %** alle 12:33 (reset **13:00 CET**), `week (all models)` **36 %** e `Fable` **2 %** (reset 24/12 17:00 CET; **promozione Anthropic fino al 03/01/2027: limiti raddoppiati**); `Gemini Models` settimana **47 %** (reset 29/12 06:08 CET), 5h **60 %** (reset 16:13 CET); `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: l'autore forza i lanci (`lancia Txx --rischio`) senza fermarsi per la finestra 5h fino al reset settimanale di gio 24/12 17:00 CET.
- **Generatore (`claude`, abbonamento `api: false`):** acceso, fermo: niente da generare (giri `voci-sole` e `mobili` chiusi, `sidera` e `orichalcum` a tetto fino al 24/12 17:00).
- **Chiusi:** catena di T659 (ADR-0342, il mondo dalla libreria; restano regioni già viste in acqua sul bordo), step 44 e 45, assistente dell'editor (A1-A6), Spazio (S6, non provato su Gemini reale). Rossi solo locali di questo worktree, da file dell'autore: 2 `forte-handmade`, 1 `docs/.tmp` in `documenti.test.ts`.
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify **tolto** (`T766`, ADR-0409). Kernel nel base: **0.14.46** (`T775`: ADR-0428, V-070). **Numeri già dati**, perché due rami con lo stesso numero non fanno conflitto e git non lo dice: `T792` 0.14.47, ADR-0429, V-071; `T782` 0.14.48, 0430, V-072; `T791` 0.14.49, 0431, V-073. Primi liberi: 0.14.50, ADR-0432, V-074. Le V non hanno buchi (`registro.test.ts`): se `T792` o `T791` non usa la sua, chi viene dopo scala. **`AGENTS.md` a 54 755 byte su 55 296**: chi aggiunge deve spostare il «come» nei dettagli.

## Pronti e priorità

- **Prima di tutto (autore, 24/12: finire i crediti di Fable entro le 17:00 CET, senza interrompere niente né saltare dipendenze):** due task di Claude insieme fino alle 17:00, **mai tre; dopo le 17:00 uno solo**. In corso:
  - **`T782`** (`claude`, dalle 11:51, col browser: pannelli, terminali e giochi; fa anche i controlli a schermo lasciati da `T801`);
  - **`T787`** (`claude`, dalle 11:13, senza browser: il banco dell'Ingegnere, con la riga di Fable per prima; unisce da solo il base prima delle prove vere);
  - **`T792`** (`neon`, dalle 11:51: il calendario delle vite e le imprese nel seme; la suite intera, dalle 12:32 alle 13:12 circa, è partita un istante prima che `T775` entrasse nel base).
- **Alla fine di ognuno** (`T782`, `T792` e `T791` uniscono da soli il base prima della loro suite):
  - `T787`: `integra T787`, la sua raccomandazione all'autore, poi se è prima delle 17:00 `lancia T791 --rischio` (**senza browser**, già scritto nel blocco: tutti gli altri di Claude lo usano, e lo script rifiuta il secondo);
  - `T782`: `integra T782`, poi `T783`, a cui prima si danno i numeri, il `git merge 3d` finale (come nel blocco di `T782`) e, se `T791` è nel base, il suo controllo a schermo (la gente vestita secondo il mestiere, due ambientazioni);
  - `T792`: `integra T792`; se non ha unito `T775` da sé ci saranno conflitti (almeno le tre righe della versione): un task d'integrazione su `neon` coi soli test mirati, perché la suite intera la rifanno `T782` e `T791`. Poi su `neon` non resta niente fino a `T743` (`T779`, `T793`).
- **Poi, in ordine di priorità:** `T781`, `T783`, `T784`, `T791` (tutti pronti). **`T743` dopo il reset delle 17:00**, perché le sue Genesi prenderebbero la finestra alla catena.
- **Riavvio della pipeline da riprovare** (`riavvia --dopo`; gira ancora il codice di prima, `T799` è integrato). Parte appena nessun task è attivo, e i sospesi su un limite non contano: **il momento buono è dopo le 17:00, quando gli ultimi due task finiscono e prima di `T743`**, che è lungo e ha bisogno di `T794`; oppure prima, se la finestra 5h finisce coi task sospesi e `neon` fermo. Mai con lanci già chiesti in `modalita.json`, né mentre qualcosa lavora: da quando è chiesto non riprende e non parte più niente.
- **Finché non si riavvia manca `T794`:** un task di Claude fermo sul limite mentre aspetta un comando in sottofondo non riparte da solo. A ogni turno guardare `traccia` dei task su Claude, soprattutto dopo le 13:00 e le 17:00: se uno è fermo sul limite e il reset è passato, `interrompi Txx` e `riprendi Txx`.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415, studio `docs/design/confine-kernel-universo.md`. **D/T768 chiusa (autore 23/12: tutto in Fase I) → catena `T771`-`T793`, tutta approvata**, più `T795` (il Concilio scrive impianti e ipogei; autore 24/12, priorità 42, viene per ultimo). `T778` e `T779` aspettano `T743`; `T788` (`fable`) prende la forma dal banco di `T787` (dirlo all'autore prima del lancio). Ruolo e riferimento dell'API dell'Ingegnere sono a 48 300 caratteri, 28 000 token a richiesta: chi li allunga rifà il conto (`T783`, `T784`, `T789` ce l'hanno nel blocco). Spesa API ammessa: `T787` 5 $.
- **Ordine approvato dall'autore (23/12, D/dopo-T744 chiusa):** `T743` dopo il reset del 24/12 17:00 (Genesi nuove di `neapolis`, `orichalcum`, `aurora` in copia; **solo abbonamento, `--via coda`, mai le API, tetto 10 % della settimana per universo**), poi la catena dello step 46 per priorità (19-41). Dopo `T743` si dà la libreria coi treni agli universi veri: da chiedere all'autore, oggi non hanno reti.
- **Catene chiuse:** taglia minima abitabile (`T717`-`T722`, `T676d`); idrografia (`T701`-`T708`; restano riva dei laghi e chiuse); scale (`T723`-`T742`, `T744`, ADR-0390..0413; resta solo la prova `T743`).
- **Integrati di recente:** `T775` via `T802` (`696169c3`; suite intera verde, 6 209 test; ADR-0428: un modulo Lua mette nel mondo cose che restano e fa le azioni di forma, nessun corpo murato, 256 entità vive per modulo; in due schede solo dai test), `T786` e `T774` via `T801` (`33ce1dfd`: un modulo Lua chiede al Concilio scelte, battute e testi, ADR-0426; legge l'ora e la luce e dà pioggia, neve o nebbia a una regione, ADR-0427; nessun modulo del seme le usa ancora, a schermo → `T782`, OpenRouter non provato), `T790` (ADR-0425, `world.society`), `T777` (ADR-0424, il livello dell'Ingegnere; non provato a pagamento; con la via diretta ad Anthropic la lobby in molti mostra i nomi di Google), `T772` (ADR-0423, riprendere un file dal seme; in molti solo dai test → `T743`), `T785` (ADR-0422, i registri letti da Lua), `T773` (ADR-0421, gli eventi; in molti `world.open` dentro un evento non arriva al client → `T782`), `T770` (ADR-0420, il treno del Concilio; mancano treni sotto il suolo, tetto che si apra per chi è a bordo, binario in piano lungo le fermate; il resto → `T743`), `T794` (ADR-0418, vale dopo il riavvio), `T771` (ADR-0417, il Contratto; restano dichiarati `free_real`, `precincts`/`delves` → `T795`, `persist`, premesse, tag dei tileset). I precedenti: `dossier Txx`.

## Attese dall'autore

- **D/T786 (aperta il 24/12, `domande/T786.md`):** 1) il testo libero dei moduli parte solo su OpenRouter a ritenzione zero, consiglio A (resta così); 2) **la chiave di OpenRouter dell'autore ha finito il limite (403): ogni chiamata su quella via fallisce**; quando la alza, un task piccolo rilancia `lab/scripts/domande-lua-prova.ts -- --via openrouter` (pochi millesimi).
- **D/tempo (aperta il 24/12, `domande/tempo-atmosferico.md`):** pioggia, neve e nebbia in un modulo del seme dopo `T784`; consiglio A (circa 4 %).
- **D/npm-test (aperta il 24/12, `domande/npm-test.md`):** `npm test` nei worktree dei task parte col vitest sbagliato e non esegue niente; consiglio A, tre righe di `package.json`. Se dice sì è un task piccolo suo.
- **Accesso della CLI di Claude:** scade fra il 30/12 e il 02/01 (`stato` lo dice in testa, ancora così il 24/12 alle 11:50): l'autore rifà `claude auth login` prima del 30/12, se no si fermano i task su Claude e l'orchestratore. Ricordarlo finché la data non cambia.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `limiti.conto.claude: 1` e `moltiplicatoreStima: 1` restano invariati salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude, 2 `agy` con `neon` a 2); **due Claude insieme fino al 24/12 17:00 CET** (autore, D/due-Claude A: il secondo si lancia con `lancia Txx --rischio`, `config.json` non cambia), **poi di nuovo uno solo** (`limiti.conto.claude: 1`, salvo `p0`); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza.

## Ultime 2 epoche

- **1244 (claude):** `T775` finito; `T802` (`neon`) e `T787` (`claude`) lanciati con `T801` ancora alla suite.
- **1245 (claude):** `T801`, `T786`, `T774`, `T802`, `T775` nel base; `T782` (`claude`) e `T792` (`neon`) lanciati; `T791` riscritto senza browser per il posto di `T787`.
