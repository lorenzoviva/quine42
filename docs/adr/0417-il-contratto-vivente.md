# ADR-0417 — Il Contratto vivente: un registro solo, ciò che se ne genera, i percorsi di ogni compito, il test che lo tiene

Data: 2026-12-23 · Stato: accettato · Chiude i punti aperti di: [ADR-0415](0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md) · Stringe: [ADR-0109](0109-cio-che-esce-e-cio-che-il-concilio-scrive.md) (la regola 8f) · Tocca: [ADR-0303](0303-il-tetto-del-nucleo-e-le-regole-brevi.md) (il tetto del nucleo), [ADR-0136](0136-la-versione-del-kernel.md) (che cosa conta la `Y`) · Riferimenti: lo studio [`docs/design/confine-kernel-universo.md`](../design/confine-kernel-universo.md) § 2 e § 9.1, le risposte dell'autore a [D/T768](../pipeline/domande/T768.md), il dettaglio [`docs/architettura/contratto.md`](../architettura/contratto.md) (T771)

## Contesto

ADR-0415 ha detto che il punto di contatto fra il kernel e gli universi ha quattro facce e che chi ne tocca una le allinea tutte. Lo studio
aveva misurato che cosa vuol dire «allineare» a mano: le facce erano scritte in una decina di posti (`prelude.lua`, `Host`, `LUA_API`,
`engineer.md`, `AGENTS.md`, `fakeHost`, `Manifest`, i prompt, `CENSUS`) e fra loro non tornavano in 14 punti. Il nucleo, che elencava a
mano i campi del manifest e l'API Lua, era a 155 byte dal suo tetto.

Il 23/12/2026 l'autore ha risposto alle otto domande dello studio: 1 A, 2 A, 3 A, 4 A, 5 B, 6 A, 7 A, 8 A.

## Decisione

1. **Un registro per faccia, scritto una volta sola.** `src/kernel/contract.ts` tiene `LUA_PRIMITIVES` (ogni funzione: nome, da quale
   contratto esiste, argomenti, che cosa torna, per chi è, la sezione in cui si insegna, il testo per l'Ingegnere, i tetti, le funzioni
   dell'`Host` con cui attraversa), `LUA_GLOBALS`, `LUA_HOOKS`, `LUA_EVENTS`, `LUA_COMPONENTS`, `EFFECTS`, `MANIFEST_FIELDS` e `MJ_TAGS`.
   La quarta faccia resta dov'era, `CENSUS` in `coefficients.ts`, e ogni riga dice in più `shape` (come arriva la risposta) e `writes`
   (dove il kernel la scrive). Il registro è una foglia: importa solo tipi. Tre controlli li fa il compilatore: un campo di `Manifest`
   senza riga, un tipo di effetto senza riga, una funzione dell'`Host` che nessuna primitiva attraversa non compilano.

2. **Ciò che si può generare si genera.** Dal registro vengono `LUA_API` del validatore, i componenti che `ecs.set` non sostituisce
   (`GUARDED_COMPONENTS`, `WANDERER_COMPONENTS`), le tabelle di `docs/architettura/contratto.md` (`npm run contratto`) e **il riferimento
   dell'API per l'Ingegnere**, che `Council.write` mette in coda al suo ruolo a ogni chiamata (`ROLE_TAILS`). `prompts/agents/engineer.md`
   è un file dell'universo e tiene solo la prosa: così il riferimento è giusto anche nell'universo che ha riscritto il suo prompt, ed è
   lo stesso testo a ogni chiamata, nella parte che la cache serve.

3. **Un compito scrive solo nei suoi percorsi** (la regola 8f, più stretta). `writes` è un elenco di percorsi a famiglie
   (`modules/job.*/manifest.json`; `inLane` in `paths.ts`), sempre dentro `councilMayWrite`. Una scrittura che il kernel dice di uno o
   più compiti (`Repo.write(percorso, testo, by)`) non avviene fuori dai percorsi di ognuno di loro (`Kernel.councilWrites`); il rifiuto
   va nel registro del Concilio e nelle mancanze. Un compito che il censimento non nomina non scrive da nessuna parte.

4. **Il test.** `tests/contratto.test.ts` tiene le dieci regole dello studio (§ 2.4) leggendo il codice dall'albero sintattico
   (`tools/contratto/codice.ts`), non a occhio: una riga tolta dal registro, o una primitiva esposta senza la sua riga, fa fallire
   `npm test`. Le eccezioni stanno nel test, ognuna col suo motivo. Il **collaudo**: ogni primitiva per l'Ingegnere è chiamata dal seme o
   da un modulo di prova di `tests/contratto/`, che gira su un mondo vero. Il **cricchetto sulle parole** (risposta 8 A): le espressioni
   regolari di `src/kernel/` che riconoscono le cose di un mondo dal nome sono contate file per file (111 in 26 file), e nessun file ne
   guadagna una.

5. **Le sezioni «Manifest» e «API Lua» escono dal nucleo** (risposta 6 A): al loro posto tre righe e il rimando. Il tetto di `AGENTS.md`
   scende **da 60 a 54 KB** (`CORE_LIMITS`), sempre a cricchetto: chi ha bisogno di spazio sposta il «come» nei dettagli.

6. **I punti aperti di ADR-0415 sono chiusi così**:

   | | Punto | Risposta | Che cosa vuol dire |
   |---|---|---|---|
   | 1 | quanto in Fase I | A | tutta la catena, nell'ordine dello studio: i primi sette task sono il minimo, chi taglia taglia dopo |
   | 2 | la gente del mondo | A | dati e politica: le tabelle nel seme, le decisioni a eventi; registro, validatori, chiamate e pathfinding restano nel kernel |
   | 3 | chiedere al Concilio da Lua | A | `choose`, `say` e `write` tutti in Fase I, con la manopola a 0 se l'universo non la accende |
   | 4 | le librerie `lib.*` | A | poche funzioni pure nel preludio, e un tipo di modulo `library` nel seme senza accesso al mondo |
   | 5 | i timbri | B | le dieci forme nei dati, e in più `dungeon` e `lair` come programmi del seme: le due procedure di oggi restano nel kernel solo per ridisegnare i luoghi già scritti |
   | 6 | il Contratto come registro, l'API fuori dal nucleo | A | questo ADR |
   | 7 | l'Ingegnere a turni | A | tre livelli in lobby, e prima un banco a pagamento da 5 $ che dica se il ciclo fa moduli migliori |
   | 8 | le parole di un mondo | A | un cricchetto: il conto non cresce, e le espressioni passano ai dati quando il loro file viene toccato |

## Che cosa è diverso dallo studio

- **Il recinto dei `writes` è alla scrittura, non in `commitContent`.** Misurato su una corsa della suite (1 176 commit): un commit porta
  quasi sempre anche ciò che altri hanno lasciato in sospeso. Alla Genesi i file di tutti i suoi compiti viaggiano col primo commit che
  passa (il pacchetto degli oggetti porta la bibbia, lo stile e i terreni); a mondo acceso viaggiano i registri che il kernel tiene da sé
  (persone, trame, regole, nomi). Rifiutare al commit ciò che è fuori dai percorsi del compito che committa avrebbe cancellato dati
  (regola 6) e spezzato la Genesi; lasciarlo passare avrebbe reso il recinto una finzione. Alla scrittura ogni file è giudicato dal
  compito che l'ha scritto, e ciò che era in sospeso non si tocca.
- **I registri del mondo sono nei `writes` solo dove un compito li scrive con la sua risposta** (`world/people.json` per chi fa un
  individuo): ciò che il kernel ci scrive da sé non è di nessun compito.
- **Sei scollamenti in più** sono usciti costruendo il registro: `jobs` e `quarters` scritti e letti ma fuori da `Manifest`; `prompts` in
  `Manifest`, mai letto; i cinque tag delle forme fuori dalla matrice; `items.citati` e `npc.birth` passati a `commitContent` senza essere
  compiti; e **un hook riceveva al più quattro argomenti**, mentre il kernel ne passa cinque ad `apply(target, user, effect, x, y)` di
  `core.effects`: la `y` di un effetto che cade su una casella si perdeva, e l'effetto cadeva dov'era il viandante. Ora ne arrivano
  cinque (`HOOK_ARGS`), e il test conta gli argomenti di ogni chiamata.

## Che cosa resta dichiarato

- **`world.free_real`** è per i moduli `core.*`: è il passo del viandante nello spazio vero, e l'Ingegnere non la impara.
- **`precincts` e `delves`**: nessun compito del Concilio scrive un impianto o un ipogeo. Non era di questo task; la riga dice perché.
- **`persist`, `singleton`, `ladder`, `spot`, `drops`, `fragments`, `under`, le premesse**: dell'autore, ognuno col suo motivo.
- **I commit del Concilio senza carte** (17 funzioni) restano al solo `councilMayWrite`: ciò che scrivono di un compito lo dice la
  scrittura. Il test tiene l'elenco, che non cresce.
- **I ritiri della quarta parete** li decide il kernel col suo filtro e con la risposta dell'Arbitro: non sono di nessun compito, perché
  un percorso troppo stretto lascerebbe nel mondo ciò che rompe la regola 0.

## Conseguenze

- Chi espone una primitiva scrive la sua riga, la funzione nel preludio e nell'`Host`, e un modulo del seme che la usa (o una prova). Il
  validatore, il riferimento dell'Ingegnere e il documento ne vengono. La convenzione di cinque posti da ricordare non c'è più.
- Chi aggiunge un compito del Concilio dice `shape` e `writes`, e ogni scrittura della sua risposta dice `by`. Un percorso sbagliato non
  rompe il gioco: la scrittura non avviene, e si legge nelle mancanze (`npm run mancanze`).
- Il prototipo `lab/scripts/contratto-matrice.ts` è tolto: ciò che faceva lo fanno il test e `npm run contratto` (`--usi` per chi chiama
  che cosa, `--parole` per il cricchetto, `--riferimento`, `--json`).
- Il kernel sale di `Z`: niente di ciò che un universo ha su disco cambia. Un universo che non ha mai toccato `engineer.md` prende la
  prosa nuova dal seme; uno che l'ha riscritto tiene la sua, col riferimento del kernel in coda.
- Sicurezza: una superficie che si chiude ([V-064](../sicurezza/registro.md)).
