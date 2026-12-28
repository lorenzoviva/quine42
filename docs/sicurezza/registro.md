# Il registro delle vulnerabilità

Il processo è in [`README.md`](README.md). Una voce per vulnerabilità; la forma la controlla `tests/sicurezza/registro.test.ts`. Niente payload né valori di segreti.
Le voci V-001…V-016 sono R1…R16 di [`audit-2026-11.md`](audit-2026-11.md), con lo stesso numero; lì ci sono anche i punti precisi del codice. La gravità è pensata per il server
pubblico (T45f); tra parentesi quanto pesa oggi, se è diverso. Ogni voce è stata misurata prima delle correzioni dal kit dell'autore (T137); contro il server di produzione vero le ha riprovate T134 (`audit-2026-11.md`, «Lo stato voce per voce»).

Modello di una voce:

```
### V-NNN · Titolo
- Gravità: critica | alta | media | bassa
- Stato: `rilevata` | `specificata` | `in correzione` | `chiusa` | `accettata`
- Superficie: dove sta
- Proprietà violata: cosa dovrebbe essere vero
- Prova: test | prova dell'autore | solo lettura del codice, e che cosa
- Contromisura: cosa cambia e dove
- Task: Txx, Tyy (o —)
- Test: il file che la tiene chiusa (o — )
- Esito: commit e data, per una voce chiusa; il motivo, per una accettata (facoltativo altrimenti)
```

## Le voci

### V-001 · `/api/universe` senza autenticazione
- Gravità: critica (oggi: alta)
- Stato: `chiusa`
- Superficie: `server/universeStore.ts`, tutte le route di `/api/universe`
- Proprietà violata: i non master non riscrivono il Lua sul server e i crediti non si toccano; un non master non legge ciò che `playerFiles` gli nega
- Prova: solo lettura del codice (T117); misurata dal kit (T137, `esiti/2026-11-01.json`): FALLA tutte le scritture e le letture senza identità, anche da un'altra origine e con un Host estraneo (V-001.a-j, l, m); il CORS non è aperto (V-001.k, ok). Giro dell'autore (`esiti/2026-11-01-f12.md`): da `https://example.com` una richiesta `no-cors` **scrive** un file nell'universo (V-001.o, FALLA); la lettura non passa (V-001.n, ok). Dopo T120: test (`tests/sicurezza/accesso.test.ts`: ogni scrittura per ogni tipo di chiamante, letture, singola, master) e kit (`esiti/2026-11-01-dopo-T120.json`): V-001.a-m ok, con V-001.m riscritta perché provi un universo di molti con un master a piacere: creare una partita in singola da questa macchina resta ammesso. Da un'altra origine, nel browser (T167, `esiti/2026-11-02-T167-f12.md`, una pagina su un'altra porta di loopback): V-001.o ok, nessun file scritto; V-001.n contava come lettura anche il testo di un rifiuto, che il CORS di Vite lasciava leggere: corretta nel blocco e misurata da V-001.p del kit, risposta 403 e nessun file (e da lì V-029). Contro il server di produzione vero (T134, `serververo.test.ts`): scritture per ogni tipo di chiamante e ogni operazione, letture, `create`, origine e `Content-Type`
- Contromisura: identità verificata sul server e permessi per operazione su ogni route; su un universo multigiocatore un non master non scrive nulla; `clone` prende il master dall'identità; controllo di `Origin` e `Content-Type`; le letture del sito ricevono solo ciò che serve. In produzione solo le route ammesse.
- Task: T120, T133
- Test: `tests/sicurezza/rotte.test.ts`, `tests/sicurezza/accesso.test.ts`, `tests/sicurezza/produzione.test.ts`, `tests/sicurezza/serververo.test.ts`
- Esito: chiusa da T120 (ADR-0102), 01/11/2026, branch `task/T120`. Il master del clone resta nel corpo, ma lo nomina solo il master provato dell'universo di partenza: il perché è nell'ADR. Per T133: in produzione solo le route ammesse. T133 (ADR-0112), 02/11: in produzione solo le route ammesse.

### V-002 · Il proxy di Gemini spende la chiave per chiunque
- Gravità: critica (oggi: alta)
- Stato: `chiusa`
- Superficie: `server/geminiProxy.ts`, `/api/gemini`
- Proprietà violata: la chiave si spende solo per il gioco e nei budget decisi
- Prova: solo lettura del codice (T117); misurata dal kit prima di T123 (`esiti/2026-11-01.json`, 01/11): FALLA V-002.a-d, ciò che arriverebbe a Google è stato contato su un Google finto. Dopo T123: test con Google finto (`tests/sicurezza/gemini.test.ts`) e kit (`esiti/2026-11-01-dopo-T123.json`, T140): V-002.a-d ok, con V-002.d riscritta perché raggiunga il tetto in dollari (9 chiamate da circa 1 $ su 20, poi 402); come era scritta, 20 chiamate piccole, restava FALLA: costano circa 0,25 $, sotto il tetto. Dopo le altre correzioni il kit intero (`esiti/2026-11-02-dopo-T134.json`): V-002.a-d ok. Contro il server di produzione vero (T134, `serververo.test.ts`): nessuna route verso Google per nessuno, e la chiave del mondo va a Google finto solo nell’intestazione, passando dal canale
- Contromisura: elenco dei modelli ammessi, corpo massimo ridotto, tetto di spesa nel proxy, solo da loopback con controllo di `Origin`; in multigiocatore il server chiama Google direttamente, senza route pubblica. La chiave resta fuori dal browser.
- Task: T123, T133
- Test: `tests/sicurezza/gemini.test.ts`, `tests/sicurezza/rotte.test.ts`, `tests/sicurezza/produzione.test.ts`, `tests/sicurezza/serververo.test.ts`
- Esito: chiusa da T123 (ADR-0099), 01/11/2026, branch `task/T123`. Resta, ed è ciò che l'ADR decide: da questa macchina, senza identità, si spende fino al tetto del giorno (10 $, confermato «per ora» dall'autore il 01/11). Per T133: il server di produzione non monta la route e chiede il tetto nel `.env`. T133 (ADR-0112), 02/11: il server di produzione non monta la route e chiede il tetto.

### V-003 · La cartella di git non è protetta
- Gravità: critica su file system che ignorano le maiuscole (Windows, l'ambiente dell'autore)
- Stato: `chiusa`
- Superficie: `safePath` in `server/universeStore.ts`, `cleanBranch` in `src/session/server.ts`
- Proprietà violata: non si esce dalla sandbox: nessuna scrittura arriva alla configurazione di git, perché il server lancia git in quella cartella
- Prova: solo lettura del codice (T117); misurata dal kit (`esiti/2026-11-01.json`): **su Windows una scrittura arriva nella cartella di git con altre maiuscole, con il nome corto e con un flusso NTFS** (V-003.b, c, f, g: solo un file segnaposto, nessuna configurazione toccata); nome esatto, punto o spazio finale e uscita dall'universo sono rifiutati. Dopo T121: test (`tests/sicurezza/percorsi.test.ts`: una tabella di percorsi sul validatore, sul ramo del WebSocket e su un magazzino in una cartella temporanea; un hook vero e un `core.hooksPath` nel repository non girano col server, e girano con git lasciato a sé) e kit (`esiti/2026-11-01-dopo-T121.json`): V-003.a-h ok. Contro il server di produzione vero (T134, `serververo.test.ts`): ogni forma della cartella di git e dell’uscita, su `commit`, ramo e `create`, nomi di universi e luoghi nell’URL, anche per il master
- Contromisura: elenco dei percorsi ammessi invece di un divieto, in una forma sola: maiuscole delle cartelle, punti e spazi finali, flussi NTFS, nomi corti e nomi riservati di Windows sono rifiutati, non normalizzati; git lanciato con hook e monitor spenti (`core.hooksPath=/dev/null`: vuoto cercherebbe alla radice del disco), senza risalire al repository di sopra; nessuna configurazione del repository scrivibile.
- Task: T121
- Test: `tests/sicurezza/percorsi.test.ts`, `tests/sicurezza/rotte.test.ts`, `tests/sicurezza/serververo.test.ts`
- Esito: chiusa da T121 (ADR-0103), 01/11/2026, branch `task/T121`. Un elenco dei percorsi ammessi al posto del divieto su `.git`, in `safePath` e in `cleanBranch`; git solo da `server/git.ts`. Resta: i link simbolici, che nessuna via del server crea (ADR-0103, «Conseguenze»).

### V-004 · Il webhook di Stripe senza segreto non controlla nulla
- Gravità: critica
- Stato: `chiusa`
- Superficie: `server/stripe.ts`, `POST /api/stripe/webhook`, nel server di sviluppo e, da T105, nella preview
- Proprietà violata: i crediti non si toccano: nascono solo da un pagamento vero, per il suo importo, dentro l'universo giusto
- Prova: solo lettura del codice (T117); la verifica della firma ha già i suoi test; misurata dal kit (`esiti/2026-11-01.json`): FALLA V-004.a, c, d, e; la firma falsa è rifiutata (V-004.b, ok). Dopo T124 (`esiti/2026-11-01-dopo-T124.json`): V-004.a-e ok; V-004.c è stata riscritta, cercava un file che la cartella `fuori` ha già dalla nascita e sarebbe rimasta FALLA comunque: ora cerca `world/pagamenti.json`, che solo un accredito scrive. Contro il server di produzione vero (T134, `serververo.test.ts`): firme false, vecchie o di un altro corpo; importo, valuta e nomi nei metadati, anche sul file costruito
- Contromisura: senza segreto la route risponde 503; nomi e id validati come nel checkout prima di finire in un percorso; credito calcolato dall'importo pagato.
- Task: T124
- Test: `tests/sicurezza/rotte.test.ts`, `tests/stripe.test.ts`, `tests/sicurezza/serververo.test.ts`
- Esito: chiusa da T124 (ADR-0083, aggiornamento), 01/11/2026, branch `task/T124`. Resta da guardare, per T45f: l'esclusione delle tasse dal credito non è provata contro una sessione vera di Stripe con le imposte. L'idempotenza e i saldi nella storia dell'universo sono V-005, T125.

### V-005 · Pagamenti: idempotenza fragile e registro nella storia dell'universo
- Gravità: alta
- Stato: `chiusa`
- Superficie: `server/stripe.ts`, `world/pagamenti.json`, `world/giocatori/*.json`
- Proprietà violata: i crediti non si toccano: un evento accredita una volta sola, e `checkout` o `R` non riportano indietro saldi e pagamenti
- Prova: solo lettura del codice (T117); misurata dal kit (`esiti/2026-11-01.json`): **la corsa esiste**: V-005.a ok nel giro di T137 (commit `a55e9d2`), FALLA nel giro dell'autore (`544ce7f`): 8 consegne, 2 accrediti; FALLA V-005.b e c: il ritorno a un commit riporta indietro il saldo. Dopo T125 (`esiti/2026-11-02-dopo-T125.json`): V-005.a-c ok; test: la corsa è forzata con 8 consegne e un commit in mezzo per 12 giri, metà attraverso il mondo acceso per 10 giri, quattro processi veri sullo stesso archivio. **V-005.b è riscritta**: il file del viandante resta nel repository (inventario, bisogni), quindi guarda che non dica un saldo e che i pagamenti non abbiano un file. Contro il server di produzione vero (T134, `serververo.test.ts`): otto consegne insieme, a mondo spento e acceso; il ritorno a un commit non riporta indietro il saldo; nessun commit
- Contromisura: saldi e registro dei pagamenti in un archivio del server fuori dalla storia dell'universo, con migrazione dai file di oggi; accredito atomico e idempotente.
- Task: T125
- Test: `tests/sicurezza/saldi.test.ts`, `tests/sicurezza/serververo.test.ts`
- Esito: chiusa da T125 (ADR-0104), 02/11/2026, branch `task/T125`. Resta, accettato: nella storia di un universo di prima della migrazione si leggono i saldi di allora.

### V-006 · Identità scelta dal client
- Gravità: alta (critica senza account)
- Stato: `chiusa`
- Superficie: `src/session/server.ts`, `server/session.ts`, `GET /api/session`, `/api/viandante`, `/api/crediti`
- Proprietà violata: i non master non riscrivono il Lua: nessuno diventa master dicendolo; `anonimo`, `tetto` e `offline` non li decide il client
- Prova: solo lettura del codice (T117); misurata dal kit (`esiti/2026-11-01.json`): FALLA V-006.a-e, compreso `GET /api/viandante`, che dà il saldo di chiunque senza identità; il protocollo rifiuta ramo, pubblicazione, Concilio e «segui» a un non master (V-006.f, ok); giro dell'autore (`esiti/2026-11-01-f12.md`): la pagina di un altro sito apre il WebSocket ed **entra nel mondo** come viandante (V-006.g, FALLA). Dopo T120: test (`tests/sicurezza/accesso.test.ts`) e kit (`esiti/2026-11-01-dopo-T120.json`): V-006.a-f ok. **V-006.a ed e sono riscritte**: su loopback senza account l'id detto vale, come vuole la contromisura, quindi si misurano da fuori, con un'intestazione di inoltro (è ciò che aggiunge un tunnel; il kit non esce dalla macchina); da un indirizzo davvero esterno lo prova il test di `admitSocket`. V-006.g, nel browser da un'altra origine (T167, `esiti/2026-11-02-T167-f12.md`): ok, rifiutato. Contro il server di produzione vero (T134, `serververo.test.ts`): token del client contro `id` detto, `offline`, `tetto`, messaggi da master; `firebase-admin` vero sul file costruito rifiuta token senza firma o con firma inventata
- Contromisura: senza verificatore l'id scelto dal client vale solo da loopback; `anonimo`, `tetto` e `offline` decisi dal server; controllo di `Origin` sul WebSocket; `GET /api/session` non elenca i viandanti a chiunque; in produzione niente avvio senza verificatore. `GET /api/viandante` dice il saldo solo a chi lo possiede; lo stesso vale per `/api/crediti`, la superficie nuova di T105 (saldo e storici, stessa identità non verificata, coperta da T120).
- Task: T120, T133
- Test: `tests/sicurezza/rotte.test.ts`, `tests/sicurezza/accesso.test.ts`, `tests/sicurezza/produzione.test.ts`, `tests/sicurezza/serververo.test.ts`
- Esito: chiusa da T120 (ADR-0102), 01/11/2026, branch `task/T120`. Resta, ed è ciò che l'ADR decide: chi sta sulla macchina di un server senza account è chi dice di essere. Per T133: in produzione niente avvio senza verificatore. T133 (ADR-0112), 02/11: in produzione niente avvio senza verificatore, né con l’emulatore.

### V-007 · Il blocco del tick ferma tutti
- Gravità: alta
- Stato: `chiusa`
- Superficie: `src/kernel/prelude.lua`, `src/session/host.ts`, `server/worldHost.ts`, le funzioni C di `string.*`, i programmi MarkovJunior sul server (`src/kernel/validator.ts`)
- Proprietà violata: il codice del mondo non ferma il processo: né gli altri mondi né l'HTTP. Prima di T126 il budget contava istruzioni VM per chiamata, non il lavoro nelle funzioni C, non il tick, non la memoria
- Prova: test (`string.rep`, ciclo infinito, nella suite); T117 ha provato una volta, in un file poi cancellato, che un solo pattern di `string.find` blocca il processo oltre 60 s; misurata dal kit (`esiti/2026-11-01.json`): V-007.a processo ucciso dopo 25 s, V-007.b nessun guasto, V-007.c un mondo bloccato ferma tutto l'HTTP del server. Dopo T126 (`esiti/2026-11-01-dopo-T126.json`, T146, kit invariato): V-007.a finisce in 41 ms con un guasto, V-007.b in 1 ms con un guasto, V-007.c 2 risposte HTTP su 2 con quel mondo acceso. Il kit prova il pattern che bloccava, ora fermato dal budget: non misura i blocchi che restano, che sono di T127. Dopo T127: test con il programma vero (`mondo.test.ts`): bloccato, l'HTTP e l'altro mondo rispondono, ucciso e ripartito, chi era dentro rientra; oltre il limite di memoria muore lui solo; lettura accanto a `node_modules` e scrittura nell'universo: `ERR_ACCESS_DENIED`. Kit `--solo V-001,V-002,V-005,V-007` (`esiti/2026-11-02-dopo-T127.json`): 23 ok
- Contromisura: `string.*` con limiti di lunghezza e di pattern, limite di memoria della VM, budget per tick, scatole e tempo limitati per i MarkovJunior (T126, fatto, ADR-0105: restano un blocco di qualche secondo per chiamata, la memoria dal lato JS e i modelli fino a `MAX_FORM_TIME`); ogni mondo in un worker o processo senza segreti, con limite di memoria e un sorvegliante che lo riavvia dall'ultimo stato valido (T127, fatto, ADR-0110, con ciò che resta: la rete del processo su Node 22, la memoria fuori dallo heap, un mondo lento ma vivo).
- Task: T126, T127
- Test: `tests/sicurezza/sandbox.test.ts`, `tests/sicurezza/mondo.test.ts`
- Esito: chiusa da T126 e T127 (ADR-0105, ADR-0110), 02/11/2026, branch `task/T127`: un mondo bloccato o oltre la memoria ferma solo sé stesso, viene ucciso e riparte (integrato da T169: limiti ed elenchi attraverso il processo, un tetto a ciò che è in viaggio verso un mondo fermo, i programmi nascosti). Restano, accettati nell'ADR: la rete del processo su Node 22, la memoria fuori dallo heap, un mondo lento ma vivo, il volume del canale

### V-008 · La prova di caricamento gira nella sandbox viva, e le funzioni Lua passate all'`Host`
- Gravità: alta
- Stato: `chiusa`
- Superficie: `src/kernel/validator.ts`, l'`Host` di `src/kernel/sandbox.ts`
- Proprietà violata: non si esce dalla sandbox: un modulo non ancora approvato non gira nella VM del mondo, e nessuna funzione Lua diventata JS gira fuori da `guarded`
- Prova: solo lettura del codice (T117); misurata dal kit e nella suite prima della correzione (`esiti/2026-11-01.json`): ciò che la prova di caricamento esegue restava nella sandbox viva (V-008.a) e una funzione Lua arrivava a JS come funzione (V-008.b); dopo, test: nessuna funzione arriva a JS per nessuna via (tabelle, valori, campi scritti, ciò che un modulo restituisce), quindi nessuna può girare fuori da `guarded`; la prova non chiama l'`Host` vero e non lascia nulla
- Contromisura: `Crossing` (ADR-0101): da Lua a JS soli dati. `Sandbox.probe`: una VM a parte con un `Host` vuoto, azzerata prima di ogni prova (non buttata: la prova è sincrona, aprire una VM no).
- Task: T122
- Test: `tests/sicurezza/uscita.test.ts`, `tests/sicurezza/sandbox.test.ts`
- Esito: `task/T122`, 01/11. Il tetto del rientro: `task/T439`, 20/11. R8 ridotta come ha deciso l'autore: qui resta solo ciò che tocca la sandbox; il resto di R8 è V-018.

### V-009 · La coda delle CLI
- Gravità: alta (oggi: alta se si usano gli abbonamenti)
- Stato: `chiusa`
- Superficie: `server/subscriptionQueue.ts`, `tools/abbonamenti/servi.ts`, `POST /api/coda`
- Proprietà violata: non si esce dalla sandbox: un testo dettato dal giocatore non arriva a un agente con strumenti sulla macchina di chi gioca
- Prova: solo lettura del codice (T117), nessuna CLI lanciata; misurata dal kit (`esiti/2026-11-01.json`): FALLA V-009.a e b; nessuna CLI lanciata. T128, CLI vera (Claude Code 2.1.316), una cartella con hook, server MCP e `CLAUDE.md` propri: con il solo `--tools ""` l'hook parte, il `CLAUDE.md` guida la risposta e restano 8 strumenti MCP; con l'isolamento nulla di tutto questo, `init` con liste vuote, risposta corretta dalla coda. Antigravity 1.4.12: nessuna opzione esclude gli strumenti (letto da `agy --help`). Dopo T128, kit (`esiti/2026-11-01-dopo-T128.json`): V-009.a e b ok, risposta 404 perché la route è spenta; la route accesa la provano i test, con richieste HTTP vere (403 senza segreto) e una verifica nel browser: la pagina del gioco legge il segreto e usa la coda, un’altra origine locale ha 403 anche dove il CORS di Vite le lascia leggere la risposta. Contro il server di produzione vero (T134, `serververo.test.ts`): nessuna coda, con `QUINE_CODA=1`, da nessuna identità
- Contromisura: route montata solo su richiesta esplicita, solo in loopback, con un segreto locale; CLI in una cartella vuota, ambiente ridotto, strumenti esclusi e configurazione MCP e hook isolati, con conferma verificata; se Antigravity non può escludere gli strumenti, niente Antigravity sulla coda. In produzione la coda non c'è.
- Task: T128, T133
- Test: `tests/sicurezza/rotte.test.ts`, `tests/sicurezza/produzione.test.ts`, `tests/sicurezza/serververo.test.ts`
- Esito: chiusa da T128 (ADR-0106), 01/11/2026, branch `task/T128`. Antigravity non è più sulla coda. Resta a T133 non montare la route in produzione (qui è già spenta senza `QUINE_CODA=1`); le richieste in `universes/.coda/` restavano file che il server di sviluppo serviva a chi ne conosceva l'id: chiuso con V-012 (T130). T133 (ADR-0112), 02/11: in produzione la route non c’è, anche con `QUINE_CODA=1`.

### V-010 · Il master e i crediti
- Gravità: media
- Stato: `chiusa`
- Superficie: `src/session/server.ts` (il Referente e `giveCredits`, il ramo pubblicato, i file mandati al master)
- Proprietà violata: i crediti non si toccano: né da una risposta del Referente senza tetto, né da un ramo pubblicato; i saldi degli altri non vanno al master nei file
- Prova: solo lettura del codice (T117); misurata dal kit (`esiti/2026-11-01.json`): FALLA V-010.a e b: un ramo pubblicato cambia un saldo. La risposta del Referente non è provata. Dopo T125: V-010.a e b ok (`esiti/2026-11-02-dopo-T125.json`); test: ramo pubblicato, una risposta del modello che dice ancora `crediti`, codice Lua che prova ogni nome, un non master, lo specchio
- Contromisura: saldi fuori dai file (con V-005); nessuna via da Lua, dal Concilio, dal ramo o dal rollback; chi può ricaricare a mano e con quale tetto, scritto nell'ADR di T125: solo il master, dalla console, entro un tetto al giorno per universo (`QUINE_TETTO_RICARICHE`; con gli account 0 se il `.env` non dice altro), mai il Referente.
- Task: T125
- Test: `tests/sicurezza/saldi.test.ts`
- Esito: chiusa da T125 (ADR-0104), 02/11/2026, branch `task/T125`.

### V-011 · Nessun limite ai messaggi
- Gravità: media
- Stato: `chiusa`
- Superficie: `src/session/server.ts`, `inbox` e i messaggi del protocollo
- Proprietà violata: un giocatore solo non esaurisce i budget comuni del mondo
- Prova: solo lettura del codice (T117); misurata dal kit (`esiti/2026-11-01.json`): 600 messaggi su 600 serviti (V-011.a). La lunghezza del testo non è provata. Dopo T129: V-011.a ok (`esiti/2026-11-02-dopo-T129.json`: 600 messaggi hanno risposta, ma quelli oltre il ritmo sono rifiuti); test: chi inonda e un altro insieme, ritmo dei modelli, code per pagante, lunghezza del testo, rientro, gioco normale
- Contromisura: ritmo per viandante, lunghezza massima del testo, code per pagante; il gioco normale non se ne accorge. Ciò che resta (molti account, peso in byte) in ADR-0107.
- Task: T129
- Test: `tests/sicurezza/messaggi.test.ts`, `tests/sicurezza/mondo.test.ts`
- Esito: chiusa da T129 (ADR-0107), 02/11/2026, branch `task/T129`.

### V-012 · Ciò che esce verso il giocatore
- Gravità: media
- Stato: `chiusa`
- Superficie: `playerFiles` in `src/session/server.ts`; i file sotto la radice serviti da Vite in sviluppo (da verificare)
- Proprietà violata: a un giocatore arriva solo ciò che il suo client disegna (ADR-0061)
- Prova: solo lettura del codice (T117); misurata dal kit (`esiti/2026-11-01.json`): FALLA V-012.a, b, d: **il server di sviluppo serve i file di `universes/`**; prompt, bibbia, persone e codice non arrivano al giocatore (V-012.c, e, f, ok). Dopo T130: V-012.a, b, c, d ok (`esiti/2026-11-02-dopo-T130-V-012.json`); test: elenco dei campi, un campo mai visto, uno specchio sul seme, le vie per `universes/`. Contro il server di produzione vero (T134, `serververo.test.ts`): letture da non master e `ingresso` di un giocatore
- Contromisura: `playerFiles` a elenco di campi ammessi; `universes/` non servito da Vite.
- Task: T130
- Test: `tests/sicurezza/uscite.test.ts`, `tests/sicurezza/rotte.test.ts`, `tests/sicurezza/mondo.test.ts`, `tests/sicurezza/serververo.test.ts`, `tests/sicurezza/pannelli.test.ts` (T263: i campi dei pannelli e i tasti, ADR-0139)
- Esito: chiusa da T130 (ADR-0109), 02/11/2026, branch `task/T130`. Alla lobby e al sito (`publicFiles`) restano di `ai` modelli, coefficienti, minimi e budget, che mostrano per scelta (ADR-0086); `provider` e `agenti` no.

### V-013 · Configurazione scrivibile
- Gravità: media
- Stato: `chiusa`
- Superficie: `keepGame` in `src/kernel/kernel.ts`, `universe.json → ai`, i percorsi che il Concilio scrive (non verificati)
- Proprietà violata: budget e provider sono soldi veri: fuori dal «tutto si può modificare»
- Prova: solo lettura del codice (T117). T130 ha letto le scritture del Concilio: percorsi fissi o da id validati, nessuna su `universe.json`; mancava la regola, non c'era una via aperta. I test scrivono dentro il kernel, anche sul ramo del master
- Contromisura: il Concilio scrive solo in un elenco di percorsi; `ai` solo dal kernel, su comando del master.
- Task: T130
- Test: `tests/sicurezza/uscite.test.ts`
- Esito: chiusa da T130 (ADR-0109), 02/11/2026, branch `task/T130`. Il controllo è sul commit (`fenceCouncil`): ciò che è fuori elenco torna indietro e il registro lo dice.

### V-014 · Vite 5.4.10
- Gravità: media
- Stato: `chiusa`
- Superficie: le dipendenze, `server.fs.deny` che protegge `.env`
- Proprietà violata: le dipendenze non hanno avvisi noti aperti senza un motivo scritto
- Prova: nessuna: T117 lo ricorda, `npm audit` non è stato lanciato; misurata dal kit (`esiti/2026-11-01.json`): **il server di sviluppo dà il contenuto di `.env` con due forme della richiesta** (V-014.c, g: valori finti, in un progetto usa e getta), senza identità; le altre nove forme non danno il valore. `npm audit` lanciato da T131 (01/11): 15 avvisi (2 critici, 5 alti, 8 moderati), ora 0 con Vite 7.3.7 e Vitest 4.1.12 (ADR-0100). Le forme del kit riprovate con le due versioni, con un server su una cartella temporanea e un valore finto: 5.4.10 dà il valore con le forme c e g, 7.3.7 con nessuna. Il kit con il `vite.config.ts` vero (`--solo V-014`, 7.3.7): 11 ok, 0 FALLA, tutte con risposta 403; `esiti/2026-11-01.json` resta la misura di prima. Contro il server di produzione vero (T134, `serververo.test.ts`): pagine e risorse della build vera; `.env`, server, universi e laboratorio non si servono; il file ascolta su questa macchina
- Contromisura: lanciare `npm audit`, aggiornare ciò che serve (Vite compreso), riportare ciò che resta aperto e perché; in produzione niente server di sviluppo. Fatta da T131 la parte delle dipendenze; resta T133, che chiude la voce.
- Task: T131, T133
- Test: `tests/sicurezza/dipendenze.test.ts`, `tests/sicurezza/produzione.test.ts`, `tests/sicurezza/serververo.test.ts`
- Esito: chiusa da T133 (ADR-0112), 02/11/2026, branch `task/T133`: il server di produzione non contiene Vite e serve da disco solo `dist/`; `npm run dev` non si espone (regola 8h di `AGENTS.md`).

### V-015 · XSS e reindirizzamento aperto
- Gravità: bassa
- Stato: `chiusa`
- Superficie: `realm.seed` in `site/sessioni.ts`, `returnUrl` del checkout in `server/stripe.ts`; i testi delle pagine fuori dalla ricerca di T117 non sono stati guardati
- Proprietà violata: un testo o un valore dei file dell'universo non diventa codice nella pagina; il checkout torna solo alla stessa origine
- Prova: solo lettura del codice (T117); misurata dal kit e da F12 (`esiti/2026-11-01.json`, `esiti/2026-11-01-f12.md`): FALLA V-015.a, b, c: un `seed` non numerico diventa un elemento di `site/sessioni.html`; dopo la correzione, kit e blocco F12 (`esiti/2026-11-02-dopo-T132-V-015-016.json`): V-015.a, b, c ok, nel browser nessuna violazione della CSP su gioco, sito e laboratorio. Delle altre pagine: `innerHTML` solo in `site/sessioni.ts` (con `escapeHtml`) e in `lab/`, che è uno strumento locale. Contro il server di produzione vero (T134, `serververo.test.ts`): il checkout torna solo a questo sito
- Contromisura: `Number()` sul seme e sugli altri numeri dei file, `returnUrl` limitato alla stessa origine (`sameOriginReturn`), una CSP compatibile con three.js e con i worker (`server/csp.ts`, ADR-0111).
- Task: T132
- Test: `tests/sicurezza/pagine.test.ts`, `tests/sicurezza/produzione.test.ts`, `tests/sicurezza/serververo.test.ts`
- Esito: `task/T132`, 02/11. Il server di produzione (T133) deve mettere la stessa intestazione. T133 (ADR-0112), 02/11: la stessa intestazione in produzione.

### V-016 · Errori e segreti
- Gravità: bassa
- Stato: `chiusa`
- Superficie: `server/stripe.ts`, `dist/`; le altre route che fanno lo stesso sono V-020
- Proprietà violata: nessun segreto e nessun dettaglio interno arriva al client
- Prova: solo lettura del codice (T117); `dist/` non controllato; misurata dal kit (`esiti/2026-11-01.json`): FALLA V-016.a; nessun valore finto nelle risposte (salvo V-014), nel log, in `dist/` e nel browser (V-016.b-e, ok); dopo la correzione, kit (`esiti/2026-11-02-dopo-T132-V-015-016.json`): V-016.a, b, c ok. Contro il server di produzione vero (T134, `serververo.test.ts`): risposte, socket, log del server e dei mondi, disco, storia, `dist/` e `dist-server/`: nessun valore finto, anche con un errore di Stripe che ripete la chiave
- Contromisura: errori generici al client e dettagli nel log, senza i valori dei segreti (`logFailure`); un test che cerca valori finti dei segreti in `dist/` dopo una build con un ambiente di prova.
- Task: T132
- Test: `tests/sicurezza/pagine.test.ts`, `tests/sicurezza/serververo.test.ts`
- Esito: `task/T132`, 02/11.

### V-017 · `string.dump` raggiungibile con la sintassi a metodo
- Gravità: bassa
- Stato: `chiusa`
- Superficie: `src/kernel/prelude.lua`, la metatabella delle stringhe
- Proprietà violata: non si esce dalla sandbox: ciò che il prelude toglie non resta raggiungibile da un'altra via
- Prova: solo lettura del codice (T117, annotazione dell'audit); misurata dal kit e nella suite prima della correzione (`esiti/2026-11-01.json`): `dump` raggiunto (V-017.a), non chiamato; dopo, test: non c'è né nella tabella né con la sintassi a metodo, anche dopo un reset
- Contromisura: `dump` tolto dalla tabella vera, in testa al prelude.
- Task: T122
- Test: `tests/sicurezza/uscita.test.ts`, `tests/sicurezza/sandbox.test.ts`
- Esito: `task/T122`, 01/11.

### V-018 · Il codice generato non ha permessi per viandante
- Gravità: bassa
- Stato: `accettata`
- Superficie: `set`, `destroy`, `inv_add`, `inv_remove`, `spawn` in `src/kernel/kernel.ts`; l'ambiente `U` e il `by` delle rune; `apiErrors` in `src/kernel/validator.ts`, che aiuta il modello e non è una difesa
- Proprietà violata: nessuna di quelle che contano: dentro il gioco, a parte i crediti, tutto si può modificare
- Prova: solo lettura del codice (T117)
- Contromisura: nessuna. Se il codice generato arrivasse ai crediti (tramite `by` o altro) è V-010 o una voce nuova, non questa.
- Task: —
- Test: —
- Esito: decisione dell'autore, 01/11 (testa della sezione «La sicurezza» del backlog): le difese di R8 sui permessi per viandante, su `U` in sola lettura e sul `by` delle rune non si fanno; i rollback bastano.

### V-019 · L'uscita dalla sandbox verso JS non è stata provata
- Gravità: critica
- Stato: `chiusa`
- Superficie: `src/kernel/sandbox.ts`, `src/kernel/prelude.lua`, wasmoon nel processo che tiene i segreti
- Proprietà violata: non si esce dalla sandbox: da Lua nessun accesso a `process`, `require`, costruttori o prototipi JS, e un valore finto nell'ambiente non arriva a Lua. È la proprietà che conta di più
- Prova: misurata prima della correzione dal kit e nella suite (`esiti/2026-11-01.json`): **da Lua si raggiungevano `constructor`, `__proto__` e altri campi di JS sui valori che l'Host dà** (V-019.a), guardati per tipo e mai chiamati: la proprietà non reggeva. La lettura di wasmoon aggiunge che anche l'errore di un indice sbagliato arrivava a `pcall` come oggetto JS. Dopo, test su ogni via (`uscita.test.ts`): oggetti, annidati, liste, istanze di classi, argomenti dei moduli, errori, stringhe, funzioni dell'API; scritture del prototipo; budget contro `pcall`, callback e rientri nel kernel. V-019.b del primo kit era vuota (l'ambiente di un modulo è vuoto, `pairs` non scorre nulla): la prova ora va per nomi. Il kit dopo la correzione: 6 ok su 6 per V-008, V-017, V-019 (`esiti/2026-11-01-t122.json`). Ciò che queste prove non coprono è in `audit-2026-11.md`, domanda 1. Le coroutine non si provano: non sono raggiungibili
- Contromisura: `Crossing` (ADR-0101): il proxy di wasmoon è spento, a Lua arrivano viste dei soli campi di dati propri. Un difetto di wasm o di Lua stesso non è coperto da qui: T127, il mondo in un worker senza segreti. Da T439 (ADR-0227) il rientro fra kernel e Lua ha un tetto (`MAX_NESTING`, 32 chiamate aperte in `Sandbox.enter`): un rientro senza fine finisce con un guasto prima che una pila trabocchi dentro il codice C della VM, che prima ne restava rotta (la chiamata dopo non tornava).
- Task: T122
- Test: `tests/sicurezza/uscita.test.ts`, `tests/sicurezza/sandbox.test.ts`
- Esito: `task/T122`, 01/11.

### V-020 · Il testo delle eccezioni arriva al client da altre route
- Gravità: bassa
- Stato: `chiusa`
- Superficie: `server/universeStore.ts` (il `catch` di `handle`), `server/wallet.ts`, `server/wanderer.ts`, il messaggio di `openUniverse` in `server/session.ts`
- Proprietà violata: nessun dettaglio interno arriva al client (percorsi su disco, testo di git o del file system)
- Prova: solo lettura del codice (T132); T167, test e kit (V-020.a): prima al client arrivavano il testo del parser JSON e quello di git; ora una frase sola, e il testo vero nel log
- Contromisura: `failureText` in `server/access.ts`: passano solo le frasi scritte dal server per il client, a elenco, il resto va nel log (ADR-0113). In `esito` del protocollo resta il testo delle eccezioni del kernel: il mondo non legge il disco, quindi nessun percorso.
- Task: T167
- Test: `tests/sicurezza/secondo-audit.test.ts`, `tests/sicurezza/produzione.test.ts`
- Esito: chiusa da T167 (ADR-0113), 02/11/2026, branch `task/T167`.

### V-021 · Un messaggio malformato ferma il mondo o ne uccide il processo
- Gravità: alta
- Stato: `chiusa`
- Superficie: `src/session/server.ts` (`tick`, `hear`, `connect`), `src/session/worldProcess.ts`
- Proprietà violata: un giocatore non ferma il mondo per tutti. Un valore che JSON può scrivere e JS non sa convertire faceva gettare i messaggi: nel tick lo saltava intero, quindi uno per tick lo teneva fermo mentre il battito diceva che era vivo; oltre il ritmo, o all'ingresso, usciva dal canale e il processo moriva, e alla quarta volta il mondo si arrendeva
- Prova: test, su ogni forma di messaggio; kit contro il server vero (V-021.a): sul codice di prima FALLA, chi guardava ha sentito che il mondo si era fermato (`esiti/2026-11-02-T167-prima-V-021.json`), dopo ok
- Contromisura: `handleSafely`, `seqOf`, un `try` all'ingresso e sul canale, le promesse fallite nel log (ADR-0113).
- Task: T167
- Test: `tests/sicurezza/secondo-audit.test.ts`, `tests/sicurezza/produzione.test.ts`, `tests/sicurezza/pannelli.test.ts` (T263: i campi dei pannelli e i tasti, ADR-0139)
- Esito: chiusa da T167 (ADR-0113), 02/11/2026, branch `task/T167`.

### V-022 · Il master paga ciò che chiedono gli altri
- Gravità: critica (oggi: media, senza account ascolta solo questa macchina)
- Stato: `chiusa`
- Superficie: `Kernel.talk`, `council.payer` in `src/kernel/kernel.ts`, ogni chiamata fatta dopo un `await`
- Proprietà violata: i crediti non si toccano. `as` non attraversa un `await`, quindi la risposta di una persona a un giocatore, anche anonimo o senza crediti, usciva dal saldo di `io`, e ciò che il mondo chiedeva da solo pure
- Prova: test: registrato il `chi` di ogni chiamata di un giocatore, `npc.reply` era di `io`; dopo è di chi parla, e senza crediti risponde il modello locale con il saldo del master intatto
- Contromisura: `talk` passa `chi`; fuori da un `as`, in una partita di molti, `payerNow()` dà `comune` (ADR-0113).
- Task: T167
- Test: `tests/sicurezza/secondo-audit.test.ts`
- Esito: chiusa da T167 (ADR-0113), 02/11/2026, branch `task/T167`.

### V-023 · Le spese comuni senza nessuno che paga
- Gravità: alta (oggi: nessuna, senza account la chiave è di chi sta sulla macchina)
- Stato: `chiusa`
- Superficie: `Kernel.hasCredits`, `Council.write`
- Proprietà violata: la chiave si spende solo per chi paga. Le chiamate `comune` andavano sempre a Google, anche con nessun collegato o tutti a zero: un account con zero crediti e un universo suo spendeva la chiave fino al tetto del giorno, e il tetto esaurito fermava i modelli di tutti
- Prova: test, con e senza account, con e senza un pagante
- Contromisura: con gli account `commonNeedsPayer`: senza un collegato con crediti, i modelli locali (ADR-0113). Il prezzo è nell'ADR.
- Task: T167
- Test: `tests/sicurezza/secondo-audit.test.ts`
- Esito: chiusa da T167 (ADR-0113), 02/11/2026, branch `task/T167`. Decisione da guardare per l'autore: senza account resta come prima.

### V-024 · Un modello fuori listino non costa nulla
- Gravità: media
- Stato: `chiusa`
- Superficie: `Kernel.charge`, `src/kernel/ai/prices.ts`, `namedByUniverse` in `server/geminiProxy.ts`
- Proprietà violata: i crediti non si toccano: ogni chiamata scala dal pagante. Un universo può nominare un modello di Google fuori listino: il proxy lo contava come il più caro, l'addebito come zero
- Prova: test
- Contromisura: `billedModel`, lo stesso nel proxy e nell'addebito; i modelli locali restano gratis (ADR-0113).
- Task: T167
- Test: `tests/sicurezza/secondo-audit.test.ts`
- Esito: chiusa da T167 (ADR-0113), 02/11/2026, branch `task/T167`.

### V-025 · Un socket avvia un processo per ogni nome
- Gravità: alta (oggi: bassa)
- Stato: `chiusa`
- Superficie: `open` e `startWorld` in `server/session.ts`
- Proprietà violata: la macchina che ospita regge. Senza identità, ogni nome valido, anche di un universo che non c'è, avviava un processo del mondo e lasciava un archivio dei saldi
- Prova: lettura del codice; test di `worldRefusal`; kit (V-025.a): rifiutato, nessun archivio creato. Contro il server di produzione vero (T134, `serververo.test.ts`): sul file costruito un token che non vale non accende un mondo
- Contromisura: `worldRefusal`: solo una partita di molti che esiste, al più `QUINE_MONDI_MASSIMI` (16) mondi (ADR-0113). Il resto è V-026.
- Task: T167
- Test: `tests/sicurezza/secondo-audit.test.ts`, `tests/sicurezza/produzione.test.ts`, `tests/sicurezza/serververo.test.ts`
- Esito: chiusa da T167 (ADR-0113), 02/11/2026, branch `task/T167`.

### V-026 · Le risorse per account: mondi, universi, ritmi
- Gravità: alta (oggi: bassa, senza account ascolta solo questa macchina)
- Stato: `chiusa`
- Superficie: `server/session.ts` (`upgrade`, `open`), `create` e `clone` in `server/universeStore.ts`, `POST /api/viandante`, le route HTTP e i socket in `server/production.ts`
- Proprietà violata: la macchina che ospita regge. Un mondo vero si avviava prima di verificare il token e non si fermava quando restava vuoto, quindi con `QUINE_MONDI_MASSIMI` chiunque occupava tutti i posti; un account faceva universi senza quota, fino a 32 MB l'uno; un anonimo scriveva un file e un commit di profilo in ogni universo; socket e letture pesanti (`GET /api/universe/<nome>`, `/carte`) non avevano un ritmo
- Prova: test su server veri con un mondo finto; kit (V-026.a); una misura di carico minima (`esiti/2026-11-02-T172-carico.md`)
- Contromisura: (1) il mondo parte solo dopo un `entra` con un token verificato, un socket muto si chiude dopo 15 s; (2) un mondo vuoto si salva e si ferma dopo 5 minuti, e chi arriva intanto aspetta; (3) `QUINE_UNIVERSI_PER_ACCOUNT` (3), niente `create` da un anonimo, un ritmo su ciò che si fa e si butta; (4) `POST /api/viandante`: un ritmo per account, un anonimo solo dove il mondo lo conosce; (5) un ritmo per indirizzo su rotte e socket, nel server di produzione, con l'indirizzo letto dal socket o da `QUINE_PROXY_FIDATI` proxy dichiarati (ADR-0114). Non coperti: chi ha molti indirizzi e molti account (i posti restano al più `QUINE_MONDI_MASSIMI`, la macchina regge), le connessioni HTTP lente, le pagine della build: spettano al bilanciatore (T45f).
- Task: T172
- Test: `tests/sicurezza/risorse.test.ts`, `tests/sicurezza/produzione.test.ts`, `tests/sicurezza/secondo-audit.test.ts`
- Esito: chiusa da T172 (ADR-0114), 02/11/2026, branch `task/T172`.

### V-027 · Ciò che Lua lascia da leggere al kernel
- Gravità: media
- Stato: `chiusa`
- Superficie: `Crossing` in `src/kernel/sandbox.ts`
- Proprietà violata: il codice del mondo non ferma il processo. Da Lua una lista diventava di miliardi di buchi con `length` o un indice lontano; una tabella condivisa a ogni livello arrivava intera e valeva 2^N chiavi al primo `JSON.stringify`. Il processo del mondo la conteneva (V-007): sorvegliante e ritorno all'ultimo commit vissuto, a ogni giro
- Prova: test: prima la lista era lunga 4 miliardi e la tabella profonda 41 livelli, condivisa; dopo restano com'erano e il JSON è finito
- Contromisura: una lista cresce di uno alla volta; `MAX_TABLE_SIZE` (ADR-0113). Non coperti: i cicli fatti scrivendo una vista in un'altra, che fanno fallire il `JSON.stringify` del mondo di chi li fa.
- Task: T167
- Test: `tests/sicurezza/secondo-audit.test.ts`, `tests/sicurezza/uscita.test.ts`
- Esito: chiusa da T167 (ADR-0113), 02/11/2026, branch `task/T167`.

### V-028 · Ciò che si ascolta prima di sapere chi è
- Gravità: bassa
- Stato: `chiusa`
- Superficie: `WorldHost.pass`, `wsLink` in `server/session.ts`, `/api/stripe/checkout`, `create` in `server/universeStore.ts`
- Proprietà violata: chi non ha un'identità non costa al server. I messaggi prima di `entra` arrivavano al processo del mondo fuori da ogni ritmo; un socket chiuso mentre il mondo apriva restava nel mondo per sempre; il checkout non passava da `gate` (regola 8b), né controllava il tipo del corpo; `create` leggeva fino a 32 MB prima di rifiutare
- Prova: test; kit (V-028.a)
- Contromisura: ciascuna nel suo punto (ADR-0113).
- Task: T167
- Test: `tests/sicurezza/secondo-audit.test.ts`, `tests/sicurezza/pagine.test.ts`, `tests/sicurezza/produzione.test.ts`
- Esito: chiusa da T167 (ADR-0113), 02/11/2026, branch `task/T167`.

### V-029 · Un'altra porta di questa macchina legge i file del progetto
- Gravità: bassa
- Stato: `chiusa`
- Superficie: `vite.config.ts`, il CORS predefinito di Vite per `localhost` e `127.0.0.1`
- Proprietà violata: una pagina di un'altra origine non legge nulla. `.env` e `universes/` restavano fuori, ma sorgenti, documenti e `.pipeline/` si leggevano da qualunque altra applicazione locale aperta nel browser
- Prova: kit (V-001.p, V-029.a): prima risposta 200 con il CORS dell'altra origine; browser: la risposta di un rifiuto si leggeva (`esiti/2026-11-02-T167-f12.md`)
- Contromisura: `cors: false` nel server e nella preview (ADR-0113).
- Task: T167
- Test: `tests/sicurezza/secondo-audit.test.ts`, `tests/sicurezza/produzione.test.ts`
- Esito: chiusa da T167 (ADR-0113), 02/11/2026, branch `task/T167`.

### V-030 · Il programma di una carta fatta a mano negli altri browser e nei mondi
- Gravità: alta (oggi: nessuna, l'interruttore `laboratori` è spento)
- Stato: `chiusa`
- Superficie: `POST /api/handmade` e `POST /api/handmade/<id>` (`server/handmade.ts`), `handmadeProgramErrors` (`src/kernel/handmade.ts`), `server/programCheck.ts`, il messaggio `check` del programma dei mondi (`src/session/worldProcess.ts`)
- Proprietà violata: ciò che un giocatore scrive come programma MarkovJunior arriva nei browser e nei mondi degli altri solo dentro tetti misurati sul motore vero (griglia, passi, tempo, azioni, animazioni, soglie del suono), e controllarlo non ferma il server: un passo solo di un programma può durare quanto vuole
- Prova: test (T293): programmi che non finiscono, griglie enormi anche per `map`, troppe azioni, azioni e animazioni che non finiscono, XML ostile (commenti e tag mai chiusi, annidamento, entità, regole da file, script) che torna indietro in meno di 3 s; un processo del controllo muto, morto o senza memoria; la coda; l'ambiente del processo; sul server di produzione vero, con il programma dei mondi costruito, un programma che non finisce torna 422
- Contromisura: `handmadeProgramErrors` con `HANDMADE_LIMITS`, misurati sui programmi del seme (`lab/scripts/carte-mano.ts`): ogni seme della classe, poi ogni azione e ogni fotogramma, entro 15 s; nel server di produzione il controllo gira nel programma dei mondi, un processo per controllo senza segreti, con 512 MB e la sola lettura della sua cartella, ucciso a 25 s, uno alla volta e una coda di 8, poi 503; ogni rotta delle carte è pesante per il ritmo per indirizzo e le scritture hanno un ritmo per account (ADR-0161). In `npm run dev` e nell'anteprima il controllo gira nel processo del server, che ascolta solo questa macchina (regola 8h).
- Task: T293
- Test: `tests/sicurezza/carte-mano.test.ts`, `tests/sicurezza/produzione.test.ts`, `tests/sicurezza/serververo.test.ts`
- Esito: chiusa da T293 (ADR-0161), 06/11/2026, branch `task/T293`. Non coperti: chi ha molti account e molti indirizzi tiene occupata la coda del controllo (non la macchina: un processo alla volta).

### V-031 · L'archivio delle carte fatte a mano: chi scrive, quanto, dove
- Gravità: media (oggi: nessuna, l'interruttore `laboratori` è spento)
- Stato: `chiusa`
- Superficie: `/api/handmade` (`server/handmade.ts`), `universes/.handmade/`
- Proprietà violata: solo l'autore scrive le sue carte, e chi lo è lo dice il token, mai il corpo né un id detto; nessuno senza account, un anonimo legge e non scrive; con l'interruttore spento ogni rotta rifiuta chiunque; un account ha un tetto di carte, di byte e di scritture; nessun universo (Lua, Concilio, ramo, ritorno) raggiunge l'archivio; ciò che esce agli altri è a elenco, senza l'id dell'autore né la catena; un archivio illeggibile non si riscrive
- Prova: test (T293), e sul server di produzione vero con la build e il verificatore dei token di prova
- Contromisura: il file da scrivere viene solo dall'identità verificata (`callerOf`), `gate` prima di tutto, l'interruttore `site/beta.json → laboratori` (ADR-0161), `HANDMADE_CAPS` (50 carte, 2 MiB) e `HANDMADE_WRITES`, l'archivio fuori dagli universi come i saldi (regola 8d), `handmadeSummary` e `handmadeView` come elenco (regola 8f).
- Task: T293
- Test: `tests/sicurezza/carte-mano.test.ts`, `tests/sicurezza/produzione.test.ts`, `tests/sicurezza/serververo.test.ts`
- Esito: chiusa da T293 (ADR-0161), 06/11/2026, branch `task/T293`. Una firma non è un'identità: due autori possono firmarsi uguali.

### V-032 · Il nome e la firma di una carta fatta a mano
- Gravità: bassa
- Stato: `chiusa`
- Superficie: `cleanText`, `cleanCardName` (`src/kernel/handmade.ts`), i campi `name` e `signature` di `/api/handmade`
- Proprietà violata: il testo di un giocatore che il sito mostra agli altri (e che un giorno può essere il nome di una cosa nel mondo, T295) non porta markup, caratteri di controllo o invisibili (nemmeno un rovesciamento bidirezionale), e il nome non rompe la quarta parete
- Prova: test (T293), anche sul server di produzione vero
- Contromisura: una riga, al più 60 caratteri (40 la firma), almeno una lettera o una cifra, niente `<` `>`, niente caratteri `Cc`, `Cf`, `Co`, `Cn`, `Cs`, il nome passa da `metaBreak` (ADR-0161). Chi lo mostra lo mostra come testo (T294).
- Task: T293
- Test: `tests/sicurezza/carte-mano.test.ts`, `tests/sicurezza/serververo.test.ts`
- Esito: chiusa da T293 (ADR-0161), 06/11/2026, branch `task/T293`.

### V-033 · Le carte portate in un universo da un altro, prima della Genesi
- Gravità: media
- Stato: `chiusa`
- Superficie: `GET /api/universe/<nome>/kin` e `POST /api/universe/<nome>/bring` (`server/bring.ts`, `server/universeStore.ts`), `broughtEntry` (`src/kernel/bring.ts`), il pannello «Le carte da portare» (`src/ui/cardchoice.ts`)
- Proprietà violata: un modello o un suono che entra in un universo viene dagli universi di altri master e dall'archivio di altri giocatori, e finisce nei browser e nel mondo di chi gioca lì: solo il master di quell'universo lo porta (mai un giocatore, un anonimo, il mondo), ciò che la carta è (programma, voce dell'indice, timbro, catena) lo legge il server dal disco e mai dal client, il programma passa il controllo delle carte fatte a mano, il nome è un testo di un altro (niente markup, la quarta parete), il timbro e la catena si leggono, i campi con cui il gioco correrebbe in un altro modo (il tempo del programma, la densità, i semi) non passano, e portare non muove nessun saldo (regola 8d)
- Prova: test (T295)
- Contromisura: `owns` (il master, mai anonimo; il token del mondo è rifiutato), `readBringRefs` (il client dice solo universo e modello, o l'id di una carta fatta a mano: al più 24), `choiceOf` (la scelta aperta in `universe.json`, nessuna Genesi dietro un universo dal seme, nessun mondo acceso né generazione), la stessa radice (`rootsOf`, solo da `server/git.ts`) e lo stesso contratto letto sul disco, `ProgramChecker` (in produzione un processo per controllo, come le carte fatte a mano: V-030), `cleanBroughtName` (al più 120 caratteri, `cleanText` e `metaBreak`), `broughtEntry` (la voce rifatta campo per campo; timbro e catena con nomi semplici, al più 32 anelli), tutto o niente in un commit del kernel dei soli `models/`; le carte fatte a mano solo con i laboratori aperti; con gli account un ritmo per master (`BRINGS`), e nel server di produzione le rotte sotto `HEAVY`
- Task: T295; T472 (le parti del mondo che viaggiano con le carte, ADR-0243): ciò che una carta legge lo legge lo store dal disco dell'universo d'origine (`includedFiles`, mai oltre i file e i caratteri che un programma del mondo legge, `WORLD_NODE_LIMITS`), viaggia solo una parte del mondo con la sua carta, che non include niente e non legge file (`worldPartErrors`), una carta che include un'altra carta che non è una parte non entra, una parte da sola nemmeno, ciò che non viaggia si legge dall'universo che la riceve, e il controllo dei programmi riceve quei file con nomi semplici ed entro i tetti del mondo (`programFiles`): nessuna superficie nuova verso i client, che dicono ancora solo universo e modello
- Test: `tests/sicurezza/carte-portate.test.ts`, `tests/bring.test.ts`, `tests/world-parts.test.ts`
- Esito: chiusa da T295 (ADR-0170), 07/11/2026, branch `task/T295`; estesa da T472 alle parti del mondo, 22/11/2026.

### V-034 · La chiave di TypeSafe e le decisioni chiuse
- Gravità: media
- Stato: `chiusa`
- Superficie: `server/typesafeProxy.ts` (`TypeSafeGate`, la route `/api/typesafe` del server di sviluppo e della preview, `direct()` per i mondi di molti), il canale dei mondi (`op: 'typesafe'`, `server/worldHost.ts`, `src/session/worldProcess.ts`), `src/kernel/ai/decisions.ts`
- Proprietà violata: `TYPESAFE_KEY` si spende solo per il gioco, solo per le versioni fisse di Jev e dentro un tetto al giorno; non arriva al browser, alla build, a un mondo o a un universo; a TypeSafe vanno solo un modello, lo stato e le domande (niente immagini né «Danger Zone»), e solo dati del mondo, mai il testo libero di un viandante (D45.3); il server di produzione non ha la route (regola 8h)
- Prova: test con TypeSafe finto (T348)
- Contromisura: come `GeminiGate` (V-002): route solo da loopback e dalla stessa origine, `Content-Type` JSON; il corpo al più 128 KB (`JEV_MAX_BODY`) e rifatto campo per campo (`jevRequest`: modello dell'elenco `JEV_MODELS`, al più 64 domande di tipo `choice`, `noul`, `score`, ogni altro campo un rifiuto); il tetto `TYPESAFE_TETTO_GIORNALIERO` (1 $ se non detto; in produzione obbligatorio con la chiave, `productionProblems`) con la spesa in `universes/.typesafe-spend.json` e ciò che è in volo trattenuto; i mondi chiedono per il canale (`worldEnv` non porta la chiave); solo i compiti che il censimento dice decisioni (`via: 'decide'`) arrivano allo strato, e lo stato lo scrive il kernel
- Task: T348
- Test: `tests/sicurezza/typesafe.test.ts`, `tests/sicurezza/produzione.test.ts`, `tests/sicurezza/mondo.test.ts`, `tests/decisions.test.ts`
- Esito: chiusa da T348 (ADR-0157), 12/11/2026, branch `task/T348`: le contromisure nascono con il varco.

### V-035 · La open beta senza pagamenti e il controllo di salute
- Gravità: media
- Stato: `chiusa`
- Superficie: `QUINE_PAGAMENTI` (`paymentsOf`, `platformFeeOf` in `server/ledger.ts`), `productionProblems` e le rotte di `createProductionServer` (`server/production.ts`), `vite.config.ts`, il controllo di salute `/healthz` (`HEALTH_PATH`), chi mostra le ricariche (`src/ui/recharges.ts`, il pannello `P`, la lobby, la modale dei crediti, `site/pagamenti.ts`, `site/profilo.ts`)
- Proprietà violata: un server che non incassa non ha una porta per i pagamenti (né un webhook che accrediti, né un checkout) e non fa pagare una commissione su ciò che nessuno gli paga; lo spegnimento è detto e mai dedotto dall'assenza di un segreto, e un valore sbagliato non parte (regola 8h); il controllo di salute, l'unica risposta che arriva con un `Host` che non è dei nostri, non dice niente del server, dei mondi né degli universi, e non apre altro
- Prova: test (T361)
- Contromisura: `QUINE_PAGAMENTI=spenti` scritto (ogni altro valore che non sia `accesi` è un problema di `productionProblems`); spento, le rotte di Stripe non sono montate (404 anche `/api/stripe/config`), `STRIPE_WEBHOOK_SECRET` non è chiesto e `platformFeeOf` dà 0 qualunque cosa dica `QUINE_COMMISSIONE`, per le rotte e per i mondi; i client chiedono `/api/stripe/config` prima di mostrare una ricarica. `/healthz` prima della porta d'ingresso, solo quel percorso, solo `GET` e `HEAD`, la parola `ok` (503 `in chiusura` mentre si ferma), `Cache-Control: no-store`, le intestazioni di ogni risposta e nessun CORS
- Task: T361
- Test: `tests/sicurezza/produzione.test.ts`
- Esito: chiusa da T361 (ADR-0189), 13/11/2026, branch `task/T361`: le contromisure nascono con la modalità.

### V-036 · Il pagante risolto dalla politica: il master paga la partita
- Gravità: media
- Stato: `chiusa`
- Superficie: `universe.json → game.expenses` (`repairGameSetup`, `applySettings`, `setExpenses`, `keepGame`), il messaggio `join` (`settings.game`), `Kernel.billedTo`, `charge`, `hasCredits`, `sign` (`src/kernel/kernel.ts`), `SessionServer.join` e l'avviso dei crediti (`src/session/server.ts`), `world/usage.json → masterPaid`, il portafoglio (`server/wallet.ts`), `cloneChanges` (`src/kernel/clone.ts`)
- Proprietà violata: dove paga il master, il suo saldo risponde per chiamate che chiedono altri (ADR-0188, studio § 7 punto 1): solo il master lo decide, prima della partita, e niente altro lo sposta (un giocatore, il Concilio, Lua, un ramo, un ritorno, un clone che ha un altro master); spende entro il suo saldo e il suo tetto; chi in un universo pubblico non ha un account (un anonimo) non ci arriva; `chi` resta chi ha chiesto (regola 8i, i ritmi per viandante); per chi ha pagato lo sa solo il master
- Prova: test (T372)
- Contromisura: `expenses` nel `join` solo dal master (`isMaster`) e solo con la partita ferma (`settingsLocked`), riparato (`master` o niente; da soli niente); `keepGame` riscrive un `universe.json` che dice altro, `fenceCouncil` già tiene il Concilio fuori da `universe.json`; il pagante lo risolve solo il kernel del mondo (`billedTo`), dal `chi` che il kernel stesso mette (ADR-0113), e il ledger è dell'universo (ADR-0104): un mondo compromesso addebita solo al master di quell'universo, entro il suo tetto della sessione e il suo saldo, con i ritmi per viandante e la coda `heavy` di oggi; un anonimo resta ai modelli locali finché l'universo non è privato (`privateWorld`, falso fino a T366); il clone nasce senza `expenses`; `masterPaid` sta in `world/usage.json`, che non è in `playerFiles` né in `publicFiles`, e solo il portafoglio del master ha `paidFor`
- Task: T372
- Test: `tests/sicurezza/spese-master.test.ts`, `tests/spese-master.test.ts`
- Esito: chiusa da T372 (ADR-0188), 14/11/2026, branch `task/T372`: le contromisure nascono con l'opzione.

### V-037 · Le direttive del master nei prompt del Concilio
- Gravità: bassa
- Stato: `chiusa`
- Superficie: `world/campaign.md` (`src/kernel/campaign.ts`), `Council.context` (`src/kernel/agents/council.ts`), l'incarico `directive` del Referente (`liaisonReply`, `Kernel.addDirective`), l'editor (`src/ui/editor.ts`), il ramo del master e la pubblicazione (`src/session/server.ts`)
- Proprietà violata: il testo del master entra in ogni richiesta del Concilio: lo scrive solo il master (in una partita di molti né un giocatore, né un anonimo, né il mondo), è una riga per direttiva senza markup né caratteri invisibili entro i tetti, ciò che rompe la quarta parete non arriva agli agenti, e il testo non esce dal server: né a un client che non è il master (`playerFiles`, `publicFiles`, le modifiche sul filo) né a Jev (le decisioni chiuse ricevono lo stato del mondo, mai il testo libero di chi gioca, D45.3, D54.5)
- Prova: test (T374)
- Contromisura: il file non è in `playerFiles` né in `publicFiles` (gli elenchi della regola 8f); l'incarico `directive` e `addDirective` solo per `isMaster()`, il messaggio `agent` e il ramo solo del master (`askOnBranch`, `takeBranch`), la pubblicazione passa dal validatore (`readCampaign`: sezioni note, niente testo fuori, 4.000 caratteri per sezione e 12.000 per il file); `cleanText` (una riga, niente `<` né `>`, niente caratteri di controllo o invisibili, al più 300 caratteri) e `metaBreak` locale su ogni direttiva e su ogni riga del file (una riga che rompe la quarta parete resta fuori dalle richieste e il master lo legge una volta nel registro del Concilio); `Council.decide` non porta mai il contesto degli agenti, e la direttiva non passa da `Council.fourthWall`
- Task: T374
- Test: `tests/sicurezza/direttive.test.ts`, `tests/campagna.test.ts`, `tests/regolazioni.test.ts`
- Esito: chiusa da T374 (ADR-0191), 14/11/2026, branch `task/T374`: le contromisure nascono con il file.

### V-038 · L'universo privato e il verificatore a inviti
- Gravità: alta
- Stato: `chiusa`
- Superficie: `universes/.campaign/<nome>.json` e la rotta `/api/universe/<nome>/guests` (`server/campaign.ts`, `server/universeStore.ts`), `admit` e l'elenco delle sessioni (`server/session.ts`), le letture di un universo (`/api/universe`, lo snapshot, `carte`, `kin`, `bring`, `/api/viandante`, `/api/crediti`, il `from` di una carta fatta a mano), l'invito nel link (`#invito=`, `src/session/login.ts`), il verificatore a inviti (`QUINE_ACCOUNT=inviti`, `QUINE_SEGRETO_INVITI`, `server/invites.ts`, `universes/.identities.json`, `POST /api/account`, `npm run inviti`), il canale dei mondi (`WorldOpen.private`, `setPrivate`)
- Proprietà violata: in un universo privato entrano solo il master e gli ospiti, e il mondo non si accende per un estraneo; a chi non è ospite l'universo non esiste (né nell'elenco né per nome: le stesse risposte di un nome senza universo); ospiti e inviti li scrive solo il master, mai il mondo, un ramo, un ritorno o un clone; un invito non si indovina, vale per il tempo e gli usi detti e il suo token non resta sul server né nei log; un ospite tolto non entra più; un'identità del verificatore a inviti vale solo firmata dal segreto del server, prima della sua scadenza, scritta nel libro e non revocata, e non si confonde mai con un account di Firebase (ADR-0188 § 7 punti 2-5, ADR-0184 § 5 punto 4)
- Prova: test (T366)
- Contromisura: il file sta fuori dall'universo (`SERVER_FOLDERS.campaign`), scritto intero sotto un lucchetto fra processi (`lockedFile.ts`), letto solo dal server; un file illeggibile vale privato e senza ospiti. `admit` controlla gli ospiti dopo il token e prima di `open` (`questo mondo è su invito`); il mondo riceve solo `private` per valore (all'avvio e con `setPrivate`), mai la lista (regola 8g). Lo store risponde a chi non vede l'universo come per un nome senza universo (`{ exists: false }` alle letture, «solo da questa macchina» al resto, 404 alla rotta `guests`), l'elenco lo toglie (`invite` solo a chi lo vede), `/api/session` non dice mai un universo privato, `kin`, `bring`, `/api/viandante`, `/api/crediti` e il `from` di una carta fatta a mano lo saltano. La rotta `guests`: solo il master (`owns`), mai il mondo (`who.server`), solo JSON, 4 KiB, i tetti (200 ospiti, 50 inviti aperti, 1-30 giorni, 1-20 usi, note con `cleanText`), il master non si toglie; il token (32 byte casuali) esce una volta nella risposta che lo crea, sul disco l'impronta SHA-256, al master il nome (l'inizio dell'impronta); un invito si consuma sotto il lucchetto (`redeem`) e un ospite già dentro non lo spende; le stesse parole per un token mai esistito, speso o scaduto. Togliere un ospite chiude i suoi socket (`expelFrom`) e revoca l'identità nata da un invito di quell'universo. Il link porta l'invito nel frammento (`#invito=`), che il browser non manda mai a un server, e la pagina lo toglie dall'indirizzo. Il verificatore: HMAC-SHA256 con una chiave derivata dal segreto (almeno 32 caratteri, `productionProblems`; mai insieme a Firebase), confronto a tempo costante, scadenza 30 giorni rinnovata a ogni ingresso, il libro delle identità (`.identities.json`, ids e revoche, mai un token) che un libro illeggibile chiude a tutti; gli id `inv-…` e Firebase rifiuta gli uid che cominciano così (`refusedUid`). Un universo che rinasce con quel nome e un clone nascono pubblici
- Task: T366
- Test: `tests/sicurezza/ospiti.test.ts`
- Esito: chiusa da T366 (ADR-0194), 14/11/2026, branch `task/T366`: le contromisure nascono con l'universo privato. Resta, accettato: chi conosce già il nome di un universo privato può sapere che esiste (un `create` con quel nome risponde «esiste già», un socket non è rifiutato subito come per un nome senza universo); non può leggerlo né entrarci, e nessun elenco glielo dice.

### V-039 · Il ritmo del mondo: il messaggio `pace` e il file `.campaign`
- Gravità: bassa
- Stato: `chiusa`
- Superficie: il messaggio `pace` (`src/session/server.ts`, `LIMITS.paceRate`), `Kernel.setPace` e `applyPace` (`src/kernel/kernel.ts`, `src/kernel/worldPace.ts`), la rotta `/api/universe/<nome>/pace` e `universes/.campaign/<nome>.json → pace` (`server/campaign.ts`, `server/universeStore.ts`), il canale dei mondi (`WorldOpen.pace`, `setPace`, il messaggio `pace` del mondo al server, `server/worldHost.ts`, `server/session.ts`)
- Proprietà violata: il ritmo lo cambia solo il master (ADR-0188 § 7 punti 5-6): un giocatore, un estraneo, un anonimo o il mondo non fermano né rallentano la partita degli altri; nessun ritmo detto fa pianificare al mondo più luoghi nuovi al minuto di quanti ne ha regolati la lobby, né accorcia una pausa (ADR-0133: chi è entrato con una stima spende al più quella); il file `.campaign` lo scrive solo il server, mai il processo del mondo (regola 8g), e il ritmo non tocca ospiti né inviti
- Prova: test (T373)
- Contromisura: il messaggio `pace` solo da `isMaster` (anche nel kernel, `setPace`), con un ritmo suo (`LIMITS.paceRate`, `paceBurst`) oltre a quello di ogni messaggio; il valore si ripara (`readPace`: tre modi, i luoghi al minuto interi nella scala della lobby, solo per `slow`) e si usa sempre col minimo della lobby (`placesPerMinute`, `paceGap`): il ritmo scende soltanto. La rotta `pace`: solo il master (`owns`), mai il token del mondo (`who.server`), solo JSON, 4 KiB, sotto `HEAVY`; un universo privato a chi non lo vede risponde come un nome che non c'è. Il mondo riceve il ritmo per valore (all'avvio, `WorldOpen.pace`; dalla rotta, `setPace`) e quando il master lo cambia sul filo lo dice al server col solo valore: il server lo ripara e lo scrive sotto il lucchetto (`keepPace`), solo il campo `pace`; un mondo compromesso può al più fermare o rallentare sé stesso. Un file illeggibile non ferma il mondo (`keptPace`: normale)
- Task: T373
- Test: `tests/sicurezza/ritmo.test.ts`, `tests/ritmo.test.ts`
- Esito: chiusa da T373 (ADR-0196), 14/11/2026, branch `task/T373`: le contromisure nascono con il ritmo. Da T668 (ADR-0352) i luoghi li compone il kernel senza chiamate e `placesPerMinute` non regola più niente: la proprietà vale sul tetto orario dell'arricchimento (`LibraryDirector.ceiling`), che `slow` dimezza e nessun ritmo alza sopra la lobby.

### V-040 · Le chiavi di OpenRouter dei giocatori sul server
- Gravità: alta
- Stato: `chiusa`
- Superficie: `server/openrouterProxy.ts` (`OpenRouterGate`: le chiavi in memoria, lo scambio del PKCE, la rotta `/api/openrouter` con `status`, `begin`, `key` e le porte dei modelli, `direct()` per i mondi), il canale dei mondi (`op: 'openrouter'`, `payers`, `paidBy`, `WorldOpen.openrouter`, `keys`, `setKeys`; `server/worldHost.ts`, `src/session/worldProcess.ts`), le intestazioni `x-quine-payers` e `x-quine-paid-by` (`src/kernel/ai/openrouter.ts`), `Kernel.keyPayersFor`, `setKeys`, `hasCredits`, `charge` (`src/kernel/kernel.ts`), `Ledger.spend` (`src/kernel/credits.ts`, `server/ledger.ts`), `OPENROUTER_API_KEY` e il suo tetto (`productionProblems`)
- Proprietà violata: una chiave di OpenRouter di un giocatore si spende solo per le chiamate del gioco che sono sue (o, a turno, del mondo in cui gioca), solo dal varco, entro il suo tetto della lobby; non arriva al browser (nemmeno il suo: il PKCE lo scambia il server), a un mondo, a un universo, a un log, a una risposta o a un altro giocatore; nessuno la collega al posto suo (lo `state` del flusso è suo e a uso singolo, il token verificato); un mondo non fa pagare a un viandante una chiamata che lui non ha causato oltre il turno e i suoi ritmi (studio § 5 punti 1-3, regola 8i); la chiave di chi ospita ha un tetto al giorno scritto, come ogni chiave del server (regola 8h)
- Prova: test (T363)
- Contromisura: le chiavi solo nella memoria del processo del server, per id di viandante, mai su disco (`worldEnv` non le porta, il file dei mondi non le nomina) e nelle risposte solo l'impronta SHA-256; le porte delle chiavi da `callerOf` (`gate`, il token; senza account solo questa macchina con l'id detto; il mondo e chi non ha un id non collegano) con un ritmo per viandante (`KEY_PACE`); lo `state` (16 byte casuali, dieci minuti, quattro per viandante) consumato una volta e solo da una richiesta con codice e verifier ben formati, lo scambio dal server, un rifiuto di OpenRouter non riportato alla lettera; una chiave incollata solo nella forma di OpenRouter; le porte dei modelli solo loopback e stessa origine, mai in produzione, e pagano con la chiave del chiamante o del server qualunque `x-quine-payers` scriva una pagina; i corpi rifatti campo per campo (`chatRequest`, `decisionRequest`: modelli a elenco, niente ripieghi su altri modelli, il `provider` del varco, i tetti di Gemini e di Jev); sul canale il mondo nomina solo ids (`payersIn`, al più 64) e la chiave la sceglie il varco fra chi può pagare, con un ritmo per chiave (`CALL_PACE`), un 402 fuori dal turno, un 401 dimenticata, al mondo solo chi ha pagato; nel kernel il turno dal ledger dell'universo, il tetto della lobby per viandante (`sessionCapFor`), i ritmi per viandante e la coda `heavy` di oggi; `OPENROUTER_API_KEY` vuole `OPENROUTER_TETTO_GIORNALIERO` in produzione, la spesa in `universes/.openrouter-spend.json`. Resta, accettato (ADR-0184, studio § 5 punto 7): chi ospita vede le chiavi di chi gioca sul suo server, in memoria; il PKCE propone un limite e la chiave si revoca da OpenRouter
- Task: T363
- Test: `tests/sicurezza/openrouter.test.ts`, `tests/openrouter-keys.test.ts`
- Esito: chiusa da T363 (ADR-0197), 14/11/2026, branch `task/T363`: le contromisure nascono con il varco.
- Aggiornamento (T364, ADR-0200): superficie in più, il collegamento dalle pagine (`src/ui/openrouter.ts`: il verifier nel `sessionStorage` della scheda, mai una chiave; il ritorno toglie codice e state dall'indirizzo e confronta lo state della scheda), la porta `GET /api/openrouter/key` (il limite letto da `GET /api/v1/key` dal server, campo per campo, mai la chiave; detto di nuovo per un minuto, così una pagina che chiede di continuo non moltiplica le chiamate a OpenRouter), `status.worlds`, e **da soli sul PC** il file `universes/.keys/openrouter.json`: lo dà al varco solo `vite.config.ts` (sviluppo e preview, mai `server/production.ts`), ci va solo una chiave collegata da un chiamante `local`, ogni voce si rilegge controllata, esce quando si scollega o è revocata; `universes/` non si serve (ADR-0109). Test: `tests/openrouter-link.test.ts`. La proprietà resta: sul server di produzione una chiave di un giocatore non tocca il disco.
- Aggiornamento (T398, ADR-0207): l'elenco dei modelli del varco ha un id in più, `anthropic/claude-fable-5.1` (lo Scultore delle strutture del livello «massimo» che il master sceglie nella lobby), il più caro dell'elenco (10/50 $ al milione). Perché un tetto al giorno regga anche lui, `chatRequest` riscrive `max_tokens` dei modelli che ne hanno uno nell'elenco (Opus 5.5 e Fable 5.1, 32 000): mai sopra, e c'è anche se il corpo non lo dice; una chiamata di Fable costa così al più circa 1,60 $ d'uscita più l'ingresso. Il livello entra solo come una delle tre parole (`repairAiSettings`), mai come il nome di un modello; ogni altro id di Anthropic resta fuori. Test: `tests/sicurezza/openrouter.test.ts`, `tests/scultore-livello.test.ts`.

### V-041 · Le regioni del master: il messaggio `region` e l'atlante che esce
- Gravità: bassa
- Stato: `chiusa`
- Superficie: il messaggio `region` (`src/session/server.ts`: `regionAsked`, il ritmo di `pace`), `Kernel.declareRegion` e `releaseRegion` (`src/kernel/kernel.ts`), `masterRegion` e `withoutMasterRegion` (`src/kernel/atlas.ts`), `world/atlas.json` verso i client dei giocatori (`playerFiles`, `playerChanges` in `src/session/files.ts`), i piani dei luoghi di un riempitivo (`fillerPlan`, `develop`, `applyPlan`)
- Proprietà violata: le regioni le dichiara e le libera solo il master (ADR-0188 § 7 punto 8): un giocatore non riempie né trattiene i luoghi degli altri e non tocca le regioni del Cartografo; ciò che arriva dal filo non scrive nell'atlante niente che il kernel non abbia controllato (testi di un giocatore, la quarta parete, i tetti, un ambiente del mondo); un riempitivo non fa pagare nessuno (nessuna chiamata per i suoi luoghi); i client dei giocatori non leggono il piano del master (le regioni trattenute, che cosa fa una regione) né un campo dell'atlante che nessuno ha nominato (regola 8f)
- Prova: test (T375)
- Contromisura: il messaggio `region` solo da `isMaster` (anche nel kernel; uno specchio rifiuta), con il ritmo dei comandi del master (`LIMITS.paceRate`, `paceBurst`, insieme a `pace`) oltre a quello di ogni messaggio; il server passa al kernel solo i campi nominati, ognuno del suo tipo e tagliato (`regionAsked`); `masterRegion` controlla tutto (`cleanText` per nome e descrizione, `metaBreak`, centro e raggio interi entro i tetti, un ambiente proprio del mondo con `hasOwnProperty`, non sul primo luogo, al più 32 regioni, un `id` solo di una regione del master) e un rifiuto lascia l'atlante com'era; il kernel scrive con un commit suo, senza chiamate. Il riempitivo non chiede niente: il piano del kernel (nessuna cosa, persona, runa o struttura chiesta, nessuna carta) e nessun battito del mondo. Ai giocatori l'atlante coi soli campi di `REGION_FIELDS`, senza le regioni trattenute
- Task: T375
- Test: `tests/sicurezza/regioni.test.ts`, `tests/campagna-regioni.test.ts`
- Esito: chiusa da T375 (ADR-0201), 14/11/2026, branch `task/T375`: le contromisure nascono con le regioni del master. Resta, accettato: un ambiente con lotti in un riempitivo mette le case comuni del mondo, che lo Scultore scrive se mancano (dove l'ambiente si è già usato esistono).

### V-042 · La campagna dal sito: la rotta `campaign`
- Gravità: bassa
- Stato: `chiusa`
- Superficie: la rotta `/api/universe/<nome>/campaign` (`server/campaignSite.ts`, `server/universeStore.ts`), la chiamata `campaign` del canale dei mondi (`WorldCalls.campaign`, `server/worldCalls.ts`, `server/worldHost.ts`, `WORLD_CALLS`), `campaignEdit` (`src/kernel/campaignEdit.ts`), la pagina della sessione (`site/campagna.ts`, `site/sessioni.ts`: gli intestatari di chi guarda nelle letture dell'elenco e delle istantanee)
- Proprietà violata: le direttive e le regioni del master le legge e le scrive solo il master (ADR-0188 § 7 punti 7-8): un giocatore, un ospite, un estraneo o il mondo non leggono le direttive (V-037) né cambiano l'atlante; un universo privato non c'è per chi non lo vede (V-038); dal sito non si scrive niente che il gioco non avrebbe controllato, né un file diverso dai due della campagna; ciò che non regge lascia l'universo com'era
- Prova: test (T377)
- Contromisura: la rotta solo per il master (`owns`), mai per il token di un mondo (`who.server`), solo negli universi di molti; un universo privato a chi non lo vede risponde 404 come un nome che non c'è (`hidden`); solo JSON, 160 KiB, sotto `HEAVY`; la richiesta letta campo per campo (`readCampaignEdit`: tre forme, i tipi giusti, il resto ignorato) e controllata dalle funzioni del gioco (`readCampaign`, `masterRegion`, `withoutMasterRegion`: testi di un giocatore, quarta parete locale, tetti, un ambiente proprio del mondo); il risultato è uno dei due file, scritto dallo store nella fila dell'universo con un commit, o dal mondo acceso con `Kernel.publish` (validato, e rimesso com'era se rompe il mondo); un universo di un altro contratto non si scrive dal sito. Nella pagina ogni testo entra come testo (`el`, `textContent`), l'unico `innerHTML` della carta con l'escape (`escapeHtml`)
- Task: T377
- Test: `tests/sicurezza/campagna-sito.test.ts`, `tests/campagna-sito.test.ts`
- Esito: chiusa da T377 (ADR-0202), 14/11/2026, branch `task/T377`: le contromisure nascono con la rotta. Resta, accettato: un mondo che si avvia mentre lo store scrive può leggere l'universo di prima (ADR-0202, Conseguenze).

### V-043 · Il pacchetto pubblico del self-hosting: l'immagine, compose, l'esempio del `.env`
- Gravità: alta
- Stato: `chiusa`
- Superficie: `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `.env.example`, `tools/produzione/immagine.mjs`, `tools/produzione/immagine/avvio.sh` e `inviti.sh`, `dist-server/inviti.mjs` (`server/buildServer.ts`), la guida `docs/self-hosting.md`
- Proprietà violata: l'immagine pubblica non contiene un `.env`, una chiave, un segreto o un universo; il server nel container non gira come root; fuori dal container la porta arriva solo a questa macchina se chi ospita non dice altro; l'esempio del `.env` non ha valori veri e da solo non fa partire un server (manca il segreto degli inviti); l'immagine dice per quale kernel è costruita e non lo può dire falso; il comando del padrone non stampa il segreto; chi gioca su un server di un master sa che la sua chiave passa da lì (studio § 5 punti 6-7)
- Prova: test (T367)
- Contromisura: `.dockerignore` tiene fuori `.env`, ogni `.env.*` tranne l'esempio, `universes/`, le build, `node_modules`, `.git`, le cartelle degli agenti e `backup/`; lo stadio che gira copia solo le due build, le dipendenze di produzione, `site/beta.json` e i due script, e nessun `ENV` né `ARG` nomina un segreto: i segreti arrivano dall'ambiente all'avvio (`env_file` di compose, le variabili e i segreti di Railway e Fly); `quine-avvio` parte da root solo per dare il volume a `node` e scende con `setpriv`, e così il comando `inviti`; compose pubblica su `QUINE_PUBBLICA_SU`, predefinito `127.0.0.1`; la build si ferma senza `KERNEL_VERSION` o con una versione diversa da `package.json`, e lo script la etichetta `X.Y.Z` e `X.Y`, mai `latest`; l'esempio ha vuote chiavi, segreti e token. La guida dice dove va la fiducia: chi ospita vede in memoria le chiavi di chi gioca sul suo server (accettato in V-040), e i suoi universi sono sul suo disco
- Task: T367
- Test: `tests/sicurezza/pacchetto.test.ts`, `tests/sicurezza/produzione.test.ts`
- Esito: chiusa da T367 (ADR-0203), 14/11/2026, branch `task/T367`. Un container vero non è stato avviato (virtualizzazione spenta sulla macchina dell'autore): provati i file e lo stadio finale come cartella a parte con l'ambiente dell'esempio.

### V-044 · Il testo del viandante verso Jev: solo da OpenRouter con la ritenzione zero
- Gravità: media
- Stato: `chiusa`
- Superficie: `Council.decide` e `Council.guard` (`src/kernel/agents/council.ts`: `text.guard` alle porte del testo libero, la chat, le azioni libere, la Fucina, lo studio), `freeTextDecision` (`src/kernel/coefficients.ts`), `DecisionModels.zeroRetention` e `keepsNothing` (`src/kernel/ai/decisions.ts`), `OpenRouterDecisionModels` e `decisionsBody` (`src/kernel/ai/openrouter.ts`), `decisionRequest` (`server/openrouterProxy.ts`), `jevRequest` (`server/typesafeProxy.ts`), `carriesWandererText` (`src/kernel/fourthwall.ts`)
- Proprietà violata: ciò che un viandante scrive (un dato personale: può dire il suo nome, dove vive, chi è) esce verso un terzo per i controlli solo dove quel terzo non lo conserva: a Jev solo da OpenRouter con `provider.zdr: true` (OpenRouter rifiuta piuttosto che mandarlo a un endpoint che conserva), mai a TypeSafe direttamente, che tiene ciò che legge (D45.3, D55.2, regola 9); né il kernel né un varco lo mandano altrove per un errore dell'altro
- Prova: test (T396)
- Contromisura: nel kernel la via decide (`keepsNothing`: solo una via che lo dice da sé, `OpenRouterDecisionModels`; `JevDecisionModels`, i modelli locali e ogni altra rispondono con la regola, `guardRule`); nei varchi il corpo decide, non un segno che il corpo dica di sé (`carriesWandererText`: una domanda della guardia con le sue istruzioni o il suo stato, una porta e un testo): `TypeSafeGate` lo rifiuta sempre (403) e non chiama TypeSafe, `OpenRouterGate` lo rifiuta senza `provider.zdr: true` (403) e rifà ogni corpo con `zdr`; il registro dei consumi e il feed dicono la rotta, mai le parole (T350). Resta, accettato (D55.2): OpenRouter vede il testo in transito, come ogni richiesta che il viandante paga, e non lo conserva se lui non accende il logging del suo account
- Task: T396
- Test: `tests/sicurezza/testo-viandante.test.ts`, `tests/text-guards.test.ts`, `tests/openrouter.test.ts`
- Esito: chiusa da T396 (ADR-0204), 15/11/2026, branch `task/T396`: la voce nasce con la via. Non provato contro OpenRouter né TypeSafe veri.

### V-045 · Il veicolo per Lua: ciò che il codice del mondo chiede a ciò che porta i corpi
- Gravità: bassa
- Stato: `chiusa`
- Superficie: l'API Lua del veicolo (`world.vehicle`, `world.vehicle_set`, `world.vehicle_of`: `Host`, `prelude.lua`, `LUA_API`), `Kernel.askVehicle`, `vehicleView`, `vehicleUnder`, l'`Host` che dà i componenti (`get`, `set`, `spawnFromLua` in `src/kernel/kernel.ts`), `saneVehicle` e `vehicleSpecOf` (`src/kernel/vehicle.ts`), `state.json → vehicles` (`readVehicles`)
- Proprietà violata: il codice del mondo non sposta un veicolo né chi vi sta sopra (regola 1): un veicolo porta i corpi, e un modulo che lo spostasse a piacere porterebbe un viandante dove vuole, oltre un muro o fuori dal mondo; non lo rende più veloce dei tetti del kernel, non lo fa nascere da ciò che non è un veicolo, non dà il timone a chi non è sul ponte; ciò che arriva da Lua o da un salvataggio non porta il kernel in uno stato senza senso (regola 7)
- Prova: test (T439)
- Contromisura: Lua legge il veicolo e la sua posizione come copie (`get` clona `vehicle` e la `pos` di un veicolo), non scrive il componente (`vehicle` fra i nomi protetti di `set`) né lo crea (`spawnFromLua` lo toglie; lo crea solo un modulo che lo dice nel manifest, `spawnModuleEntity`); `world.vehicle_set` chiede soltanto spinta e rotta (−1…1, e solo se nessuno tiene il timone), forza (0…1), ancora e timone, ognuno controllato e ciò che non è un valore ignorato; il timone solo a un viandante sul ponte (`takeHelm`; da T442 anche a chi gioca da un suo client, V-046), uno tenuto da un altro mai da Lua; il veicolo lo muove solo il kernel entro `VEHICLE_LIMITS`, e chi è a bordo va solo dove un corpo può stare (`bodyFree`). Il salvataggio letto voce per voce (`readVehicles`, al più `MAX_VEHICLES`); uno specchio non chiede niente
- Task: T439
- Test: `tests/sicurezza/veicolo.test.ts`, `tests/veicolo.test.ts`
- Esito: chiusa da T439 (ADR-0227), 20/11/2026, branch `task/T439`: le contromisure nascono col veicolo. In multigiocatore il veicolo non porta ancora chi gioca da un suo client (T442), che aggiungerà le voci del passo relativo e del timone.

### V-046 · Il veicolo in molti: il passo sul ponte, il timone, il tuffo, ciò che esce
- Gravità: media
- Stato: `chiusa`
- Superficie: il passo sul ponte (`step.on` in `src/session/protocol.ts`, `SessionServer.step`, `deckNear`, `correct`, `deckOf` in `src/session/server.ts`), la portata del veicolo su cui si sta (`outOfReach`), il timone e il tuffo da un client (`takeHelm`, `seizesHelm`, `leaveDeck`, `vehicleActions` in `src/kernel/kernel.ts`), il salire a bordo (T448: `boardDeck`, `canBoard`, `boardingSpot`, e la portata di `outOfReach` per un veicolo accanto), ciò che esce di un veicolo (`vehicleSeen`, `carriedOn`, `EntityView.vehicle`, `on`, `lx`, `ly`, `OtherView.on`, `lx`, `ly`, il manifest con `vehicle` in `src/session/files.ts`), le parole del mondo a un client (`wanderer:told`, l'avviso `world`)
- Proprietà violata: un client non va dove non potrebbe camminare (regole 7 e 8e): dicendosi sul ponte di un veicolo lontano sarebbe un teletrasporto, dicendo punti del ponte a raffica andrebbe più in fretta del suo ritmo; non prende la nave di un altro (il timone tenuto) né la governa da riva; nessuno è portato dove non vuole (il rapimento: in molti un client non salta); a un client esce di un veicolo solo ciò che un elenco nomina (regola 8f), mai ciò che gli si chiede né i campi che il Concilio scrivesse in più nel manifest
- Prova: test (T442)
- Contromisura: il punto di un passo sul ponte va dove il server ha il veicolo ora (`offDeck`) e poi è un passo come ogni altro: `FAR`, il credito del ritmo (che il viaggio del ponte non spende), la collisione del corpo; `on` nomina solo un veicolo vivo entro `near` dal viandante (un intero, un'entità che ha `vehicle`), un punto entro `near` dal suo mezzo e fatto di numeri, altrimenti nessun passo e una correzione. Il timone solo a chi sta sul ponte e, con l'area `helm`, accanto a lei; uno tenuto da un altro solo al master o con `pvp`, dal menu e mai da Lua; si libera all'uscita, alla morte, scendendo. «Tuffati» sempre, a chiunque stia sul ponte, chiunque governi: il posto più vicino fuori dallo scafo dove il corpo sta, entro `LEAVE_REACH`; mai da chi non è sul ponte. «Sali a bordo» (T448) solo da chi non sta su nessun ponte, sul posto del ponte di quel veicolo dove il corpo sta, entro `BOARD_REACH` (2,5 caselle) da dove il server lo ha: un passo corto come il tuffo, mai da lontano. Di un veicolo escono `heading`, `speed`, `turn`, `anchored`, `helm` (`vehicleSeen`), la forma senza `yaw`, e dove sta sul ponte ciò che vi sta (`on`, `lx`, `ly`); del manifest `vehicle` i soli `medium`, `speed`, `accel`, `turn`, `draught` (`VEHICLE_FIELDS`). Il client legge ciò che arriva senza fidarsi (`readVehicleView`, i punti del ponte entro `DECK_REACH`, il timone un testo corto). Le parole del mondo a un viandante vanno solo al suo client, tagliate e al più 50 per aggiornamento
- Task: T442
- Test: `tests/sicurezza/veicolo-molti.test.ts`, `tests/veicolo-molti.test.ts`
- Esito: chiusa da T442 (ADR-0232), 20/11/2026, branch `task/T442`: le contromisure nascono col veicolo in molti. Non provato su una rete vera (i collegamenti finti dei test e due schede su una preview). T448 (ADR-0234) aggiunge «Sali a bordo» con la sua prova; le capsule del vuoto le mette solo il mondo (V-045: Lua non crea veicoli). T449 (ADR-0236) aggiunge il viaggio: «Rotta per …» (`travel:<fascia>`) solo da chi tiene i comandi di un veicolo del vuoto, verso una fascia della natura che non è quella dov'è, controllato dal kernel (`travelTo`) e mai da Lua; porta chi è a bordo spostando lo scorrimento del suo tappeto, all'approdo della destinazione e solo lì; di un veicolo esce in più `transit` (`from`, `to`, `t`, `total`, `jumped`), che il client legge senza fidarsi (`saneTransit` in `readVehicleView`) e mostra soltanto. Prova in `tests/pianeti.test.ts`.

### V-047 · Il salto e l'arrampicata in molti: il server li fa, il client li dice soltanto
- Gravità: media
- Stato: `chiusa`
- Superficie: il messaggio `jump` (`dx`, `dy`) in `src/session/protocol.ts` e `SessionServer.leap`; l'arrampicata dal messaggio `tile` con l'azione `_climb` (`CLIMB_ACTION`); i passi mentre il server porta il corpo (`SessionServer.step`, `Client.claim`, `landed`); `Kernel.jump`, `climbTo`, `climbOffer`, `carriedBody`, `carryBody`, `climbTick`, `fallFromClimb` in `src/kernel/kernel.ts`; la portata dei mezzi (`bonus.climb`, `climb` di uno stato, `climbOf` in `src/kernel/climb.ts`)
- Proprietà violata: un client non va dove non potrebbe andare (regole 7 e 10): dicendo di saltare o di arrampicarsi andrebbe in cima a un dirupo senza il mezzo, o più lontano di un salto, o, passi a raffica mentre il corpo è in aria, teletrasportato; la direzione di un salto letta senza guardarne il tipo getterebbe un'eccezione nel tick (V-021)
- Prova: test (T477)
- Contromisura: il client dice solo la direzione di un salto (due numeri, fatti un vettore unitario; ciò che non è un numero vale 0, e allora il verso del viandante) o la casella di un'arrampicata (gli interi e la portata di `tile`, `tileOutOfReach`); il server fa l'uno e l'altra sul suo mondo con le sue regole (`jump`: `JUMP_UP`, `JUMP_FAR`, `airFree`, il posto dove il corpo sta; `climbOffer`: una casella accanto, il dislivello oltre il gradino ed entro `CLIMB`, la portata dei mezzi che il viandante ha sul server, l'energia, il carico, il posto in cima), porta il corpo spostando il tappeto del viandante e mai fuori dal cerchio, e non prende nessun passo finché non è atterrato; tenuto l'ultimo passo detto nel frattempo, una volta a terra lo confronta con dove lo ha e, se differiscono, corregge. Rifiutato, un salto dà una correzione, un'arrampicata un esito falso, e il client toglie la sua. Il ritmo dei messaggi è quello di ogni messaggio (`LIMITS.rate`); un salto o un'arrampicata alla volta. La portata di un mezzo è letta senza fidarsi (interi, entro `CLIMB`), uno stato che arrampica lo dà solo un effetto validato (`validateEffects`)
- Task: T477
- Test: `tests/sicurezza/salto-molti.test.ts`, `tests/arrampicata.test.ts`
- Esito: chiusa da T477 (ADR-0252), 22/11/2026, branch `task/T477`: le contromisure nascono col salto e l'arrampicata in molti (prima un client non saltava: Spazio faceva ciò che fa `E`). Non provato su una rete vera (i collegamenti finti dei test e una scheda su una preview); gli altri viandanti vedono chi salta o si arrampica scivolare dove il server lo ha, senza l'arco né la parete (niente di nuovo sul filo).

### V-048 · Gli automi per Lua (`world.field_add`) e il carico fisso
- Gravità: media
- Stato: `chiusa`
- Superficie: `world.field` e `world.field_add` (`Host`, `prelude.lua`, `LUA_API`, `Kernel.automatonField`, `Kernel.fieldAdd`), `AutomataEngine.add`, `validateAutomaton`, `validateAutomata`, `repairAutomata`, `rulesProgramErrors`, `FIELD_ADD_LIMITS`, `LOAD_BUDGET_MS` (`src/kernel/automata.ts`), `Kernel.defineAutomaton` (`physics.automaton`)
- Proprietà violata: un modulo Lua non può inondare il mondo, avvelenare i buffer numerici con `NaN`/`Infinity`, allocare griglie fuori dalla finestra caricata o mutare lo stato interno di un campo (regole 1, 7 e 8e); un client non scrive mai un campo; gli automi di `universe.json → nature.automata` non possono fermare il tick (carico fisso, tetto di celle e di automi, programmi `rules` senza import né nodi pesanti e con passi limitati) e in molti solo il master li dichiara
- Prova: test (T482)
- Contromisura: `world.field_add` controlla tipi e numeri finiti (`NaN`, `Infinity` e tipi errati ignorati, ritorna `false`), ignora coordinate fuori dalle finestre caricate (non alloca né carica luoghi), rifiuta su uno specchio (`mirror`), e applica tre tetti per automa (`FIELD_ADD_LIMITS`): tetto per chiamata (`flow` ±2 caselle, `wind` 0,04, `diffuse` ±10), tetto di chiamate per tick (`maxCallsPerTick` 64) e tetto cumulativo per tick (`flow` 8, `wind` 0,4, `diffuse` 50, discreti 64), con i valori dei campi sempre nei loro limiti (`FLOW_LIMITS.maxDepth`, `WIND_LIMITS.maxSpeed`, `DIFFUSE_LIMITS.maxValue`). `world.field` restituisce sempre una copia nuova. `validateAutomata` e `repairAutomata` fissano al più `MAX_AUTOMATA` (6) automi, `MAX_CELLS_PER_AUTOMATON` (48 000 celle per finestra, fino a `MAX_WINDOWS_PER_AUTOMATON` 4 finestre per gruppi distanti), il carico statico totale entro `LOAD_BUDGET_MS` (2,0 ms/tick a 60 Hz, D3) e per `rules` soli nodi `sequence|markov|convolution|prl|all|one`, `symmetry="(xy)"`, nessun `<import>`, `WORLD_NODE_LIMITS` e al più 4 passi per passo dell'automa. `defineAutomaton` solo per il master (regola 8b)
- Task: T482
- Test: `tests/sicurezza/automi.test.ts`, `tests/automi.test.ts`
- Esito: chiusa da T482 (ADR-0254), 23/11/2026, branch `task/T482`: le contromisure nascono con la primitiva degli automi. Non provato in produzione su mondi con molti viandanti distribuiti né con il filo del vento (A2).

### V-049 · Il vento sul filo (`update.wind`) e `world.wind`
- Gravità: bassa
- Stato: `chiusa`
- Superficie: il campo `wind` di `welcome` e `update` (`WindView`, `src/session/protocol.ts`), `SessionServer.view` (`src/session/server.ts`), `SessionClient` e `ThinClient` che lo leggono, `Kernel.windViewAt`, `Kernel.applyWind`, `readWindView` e `fromBase64` (`src/kernel/wind.ts`), `world.wind` (`Host`, `prelude.lua`, `LUA_API`, `Kernel.worldWind`), `vehicle.sail` (`vehicleSpecOf`, `vehicleSpecErrors`)
- Proprietà violata: degli automi esce solo ciò che un client disegna (regola 8f): nessuno stato del reticolo, nessun altro automa; un messaggio del server non fa allocare né rompere il client (regola 7: una vista troppo grande, con celle che non sono quante dice, numeri che non sono numeri, testo che non è base64 non è una vista); il vento non costa la rete di un viandante oltre il suo ritmo (regola 8e); Lua legge copie e non scrive il campo da `world.wind`; un client non scrive mai un campo
- Prova: test (T484)
- Contromisura: il server manda a ogni client solo la vista grossolana del vento del mondo attorno a chi segue (`WindView`: l'angolo, la misura, la cella, il vento dominante e due byte con segno a cella in base64, una cella ogni tre caselle su 108 × 90), fatta una volta per finestra e per mezzo secondo del mondo, al più `WIND_VIEW.hz` (2) volte al secondo del mondo e solo quando è cambiata, `null` quando il mondo non ha più vento; il client la legge con `readWindView` (interi entro ±1e7, misura 1-512 per lato e al più `WIND_VIEW.cap` 4 096 celle, cella 1-3, il vento dominante finito entro `WIND_MAX`, il testo al più quanto le celle chiedono e base64 vera con tante celle quante la misura dice), e lo specchio la tiene soltanto (non fa girare automi né scrive campi, `fieldAdd` rifiuta su uno specchio, V-048). `world.wind` restituisce ogni volta una copia nuova `{vx, vy, speed}` entro `WIND_MAX`, niente per ciò che non è un numero finito. `vehicle.sail` sta fra 0 e 1, solo sull'acqua, e il fattore della vela non supera `WIND_MAX`
- Task: T484
- Test: `tests/sicurezza/vento.test.ts`, `tests/vento.test.ts`
- Esito: chiusa da T484 (ADR-0255), 23/11/2026, branch `task/T484`: le contromisure nascono col vento sul filo. Non provato su una rete vera (i collegamenti finti dei test e una preview).

### V-050 · La chiave di Anthropic del gioco (`AnthropicGate`)
- Gravità: alta
- Stato: `chiusa`
- Superficie: `server/anthropicProxy.ts` (`AnthropicGate`, `messagesRequest`, `assembleStream`, la rotta `/api/anthropic` con `status` e `v1/messages`, `direct()`, `worldsAnthropic`, `anthropicSettings`), il canale dei mondi (`op: 'anthropic'`, `WorldOpen.anthropic`; `server/worldHost.ts`, `server/session.ts`, `src/session/worldProcess.ts`, `src/session/host.ts`), `src/kernel/ai/anthropic.ts` (`AnthropicAiModels`, `ClaudeRoutedAiModels`), `tools/generazione/genera.ts` (`--via diretta`, `directValues`), `ANTHROPIC_API_KEY`, `ANTHROPIC_TETTO_GIORNALIERO`, `ANTHROPIC_FABLE`, `QUINE_ANTHROPIC`, `ANTHROPIC_WORKSPACE_ID` (`productionProblems`), `universes/.anthropic-spend.json`
- Proprietà violata: la chiave di Anthropic di chi ospita si spende solo per le chiamate del gioco, solo dal varco, entro il suo tetto al giorno; non arriva al browser, a un mondo, a un universo, a un log, a una risposta o al pacchetto; un corpo che arriva al varco non chiede ciò che il gioco non chiede (strumenti, server di strumenti, la velocità o il livello che costano di più, modelli fuori elenco, Fable non ammesso, più token di quanti l'elenco dica); in pubblico nessuna rotta la spende (regole 8h e 9)
- Prova: test (T585)
- Contromisura: la chiave solo nella memoria del varco (dal `.env` del server; `npm run genera` la legge dai `.env` senza metterla in `process.env`), mai in `worldEnv` né nei file del browser e del mondo; il corpo rifatto campo per campo (`messagesRequest`: modelli a elenco, Fable con `ANTHROPIC_FABLE`, `max_tokens` mai sopra l'elenco, solo parti di testo e immagini base64, al più quattro segni della cache di cinque minuti, `output_config` con `effort` e `format` soltanto, il resto lasciato fuori), a monte sempre a flusso e restituito come un messaggio senza il ragionamento; il tetto del giorno con ciò che ogni chiamata trattiene finché non torna (il prompt e tutta la risposta al listino), la spesa senza la chiave in `universes/.anthropic-spend.json`; la rotta solo loopback, stessa origine, solo JSON, solo nel server di sviluppo e nella preview (`server/production.ts` non la nomina); i mondi chiedono per il canale e sanno solo se Fable è ammesso e se chi ospita preferisce la via diretta; `ANTHROPIC_API_KEY` vuole `ANTHROPIC_TETTO_GIORNALIERO` in produzione; il workspace solo come id; una chiave rifiutata si dice senza la chiave. Resta, accettato: un processo di questa macchina spende fino al tetto del giorno (come V-002)
- Task: T585
- Test: `tests/sicurezza/anthropic.test.ts`, `tests/anthropic.test.ts`
- Esito: chiusa da T585 (ADR-0291), 28/11/2026, branch `task/T585`: le contromisure nascono con il varco; la prova pagata (`lab/banco/anthropic/prova.md`) passa dal varco vero.

### V-051 · Un file di spesa rovinato da un crash azzera il tetto
- Gravità: media (oggi: alta per la coda sui crediti API, che spende soldi veri senza un tetto di Anthropic)
- Stato: `chiusa`
- Superficie: il registro della coda sui crediti API (`universes/.queue/spesa-api-claude.json`, `readLedger`/`writeLedger` in `tools/abbonamenti/api.ts`, `serveOne`/`serve` in `tools/abbonamenti/servi.ts`, `readApiLedger` del generatore in `tools/pipeline/generatore.mjs`), la spesa del giorno dei varchi (`universes/.gemini-spend.json`, `.typesafe-spend.json`, `.openrouter-spend.json`: `restore`/`save` di `GeminiGate`, `TypeSafeGate`, `OpenRouterGate`), `server/spendFile.ts`, `writeAtomic` in `server/lockedFile.ts`
- Proprietà violata: un tetto di spesa conta ciò che è stato speso anche dopo un crash; un file che non si legge non è un file che non c'è
- Prova: test (T587); dal vero il 28/11/2026, 20:26Z: dopo un salto della corrente il registro della coda era fatto di soli byte nulli, e `readLedger` lo avrebbe letto come vuoto (48,17 $ spesi, il tetto di 100 $ ripartito da zero); i varchi scrivevano con `writeFileSync`, senza temporaneo né `fsync`, e leggevano un file rotto come zero
- Contromisura: ogni file di spesa si scrive con `writeSpendFile` (`server/spendFile.ts`): il testo buono di prima nella riserva `.bak`, un testo che non si legge da parte (`.rovinato`), poi `writeAtomic` (temporaneo, `fsync`, rename, `fsync` della cartella dove il sistema lo lascia). `readSpendFile` distingue «non c'è» da «non si legge» e prova la riserva (anche col file cancellato a mano). Quando neanche la riserva si legge: la coda non prende niente e il servitore non parte (`illeggibile`, il motivo in `fermo`, `capReached` vero, nessuna scrittura sopra il file finché una mano non lo ripara), il generatore aspetta; un varco conta il giorno al suo tetto se il file rovinato è di oggi (`restoreDaily`), zero se è di un altro giorno. Il ledger dei saldi (`server/ledger.ts`) scriveva già con `fsync` e rifiuta di scrivere su un archivio che non si legge: resta com'è
- Task: T587
- Test: `tests/sicurezza/registri-spesa.test.ts`, `tests/abbonamenti-api.test.ts`
- Esito: chiusa da T587 (ADR-0292), 28/11/2026, branch `task/T587`. Non provato con un vero salto della corrente: i test scrivono a mano i byte nulli e il JSON troncato.

### V-052 · Portato da: ciò che il codice del mondo chiede a ciò che porta un corpo, e i viandanti
- Gravità: media
- Stato: `chiusa`
- Superficie: l'API Lua dell'aggancio (`world.carry`, `world.release`, `world.carrier`, `world.carrying`: `Host`, `prelude.lua`, `LUA_API`), `Kernel.carry`, `release`, `releaseMe`, `carryAsked`, `carryTick`, `carriedFits`, `withoutSolids` in `src/kernel/kernel.ts`, l'`Host` che dà i componenti (`get`, `set`, `spawnFromLua`), l'effetto `carry` (`validateEffects`, `applyEffects`), `saneCarrier`, `askedOffset`, `carrierChain`, `readCarrierView` in `src/kernel/carrier.ts`; sul filo `carrier` di `EntityView`, `OtherView`, `Me` e della correzione, il messaggio `release`, i passi mentre il server porta il corpo (`SessionServer.step`, `carriedBody`, `landed`, `outOfReach`)
- Proprietà violata: ciò che porta un corpo lo porta dove va: un aggancio che il codice del mondo potesse dare a un altro viandante lo porterebbe ovunque (il rapimento di ADR-0232), uno che passasse i muri farebbe percorribile ciò che sembra invalicabile (regola 10), un cerchio o una catena senza fine fermerebbero il tick (regola 7); un client che dicesse di camminare mentre è portato andrebbe dove vuole; ciò che arriva dal filo non porta lo specchio in uno stato senza senso
- Prova: test (T511)
- Contromisura: Lua chiede (`world.carry`: due id, il punto entro `CARRY_REACH` e `CARRY_LIFT` o niente, altrimenti niente aggancio) e il kernel controlla e porta; il componente `carrier` non si scrive (`set` lo rifiuta) né nasce da `ecs.spawn` (`spawnFromLua` lo toglie), Lua lo legge come copia e legge come copia la `pos` di ciò che è portato (non dei viandanti): i sistemi non lo muovono. Niente cerchi, catene al più `MAX_CHAIN`, al più `MAX_CARRIED` portati, niente da più di `HOLD_REACH`; il tick rompe un cerchio fatto a mano. Il punto e la strada fino a lui, a passi di `CARRY_STEP`, devono essere liberi per il corpo di ciò che è portato, la propria catena esclusa, e un salto di più di `MAX_LEAP` in un tick lo lascia: niente porta un corpo in un muro né oltre un dislivello che non salirebbe. In una partita di molti il codice del mondo aggancia solo il corpo del viandante che agisce, con una sua azione (dentro il suo `as`, `acting`), mai un altro né da un sistema che gira per il mondo; lo sgancio è sempre di chi è portato (il menu, il messaggio `release`, senza condizioni) e il viandante portato non è mai nel salto né sulla parete. Mentre il server lo porta un client non fa passi: quelli che dice sono tenuti e confrontati quando lo lascia (`carriedBody`, `landed`), anche detti «sul ponte» (`step.on`); la correzione dice anche che nessuno lo porta più. Sul filo `carrier` è un id e quattro numeri (le parole per scendere solo a chi è portato), letti senza fidarsi (`readCarrierView`: un id intero sicuro o un testo corto, i numeri entro i tetti); uno specchio non aggancia e non lascia niente
- Task: T511
- Test: `tests/sicurezza/portato.test.ts`, `tests/portato.test.ts`, `tests/portato-molti.test.ts`
- Esito: chiusa da T511 (ADR-0298), 29/11/2026, branch `task/T511`: le contromisure nascono con la primitiva. Non provato su una rete vera (i collegamenti finti dei test e due schede su un server di sviluppo).

### V-053 · L'assistente dell'editor: una rotta che chiama un modello con la chiave di qualcuno
- Gravità: alta
- Stato: `chiusa`
- Superficie: `POST /api/assistant` (`server/assistant.ts`: `assistantHandler`, `assistantRoute`, `assistantSystem`, i corpi delle tre porte, `answerText`; `server/assistantSeed.ts`), `src/mj/assistant.ts` (`assistantRequest`, `cleanState`, `pngOf`, `readAssistantAnswer`), `chatRequest` di `server/openrouterProxy.ts` (`provider.zdr`), l'elenco delle rotte di `server/production.ts` (`HEAVY`), il plugin di Vite (`vite.config.ts`, la via B), le pagine dei laboratori
- Proprietà violata: una domanda all'assistente si paga solo con la chiave di chi chiede, mai con quella del server in produzione né con quella di un altro, e senza una chiave non parte; il browser non sceglie il prompt di sistema, il routing, gli strumenti né i token, e non porta più di quanto i tetti dicano; il testo del giocatore va solo a endpoint a ritenzione zero sulla via di OpenRouter; un account non consuma la rotta; con i laboratori spenti la rotta non c'è; le chiavi dell'autore solo da questa macchina; nelle pagine dei laboratori nessun adattatore dei modelli (regole 8b, 8e, 8h, 9; ADR-0169)
- Prova: test (T626)
- Contromisura: in produzione la sola via A (`OpenRouterGate.forward('chat', body, [who.id])`: con un elenco di chi paga non vuoto la chiave del server non è raggiungibile), 402 con `link: true` prima di ogni chiamata senza una chiave propria valida, l'identità solo dal token; il corpo rifatto da campi nominati con un tetto ciascuno (oltre, 413), il resto lasciato fuori, il modello dall'elenco della rotta, il prompt dal seme sul server, `max_tokens` riscritto, `provider.zdr` e `data_collection: 'deny'` sempre; un rifiuto a monte detto con parole del server, la risposta letta campo per campo e mai con una chiave dentro; `gate`, solo POST e JSON, un mondo no; il ritmo per account (`ASSISTANT_PACE`) oltre a quello per chiave (`CALL_PACE`) e alle rotte pesanti (`HEAVY`); 404 con `laboratori` spento; le chiavi dell'autore (via B) solo nel plugin di Vite e solo per chi è su questa macchina; le pagine importano solo `src/mj/assistant.ts`, puro. Resta, accettato: chi ha una chiave la spende fino al limite che lui stesso ha dato a OpenRouter, al ritmo della rotta
- Task: T626
- Test: `tests/sicurezza/assistente.test.ts`, `tests/sicurezza/produzione.test.ts`, `tests/assistente.test.ts`
- Esito: chiusa da T626 (ADR-0322), 30/11/2026, branch `task/T626`: le contromisure nascono con la rotta. Non provato contro OpenRouter vero (che un endpoint a ritenzione zero risponda per ogni modello dell'elenco: T627).

### V-054 · Ciò che l'assistente risponde: testo non fidato fino al programma del giocatore
- Gravità: media
- Stato: `chiusa`
- Superficie: la risposta di `POST /api/assistant` (`say`, `edits`, `program`) e il pannello dell'editor che la mostra e la applica (T629, T630); la carta di un altro aperta e allegata (i suoi commenti arrivano al modello)
- Proprietà violata: la risposta di un modello (anche piegata da un'iniezione nei commenti della carta di un altro) non diventa markup nella pagina né codice del giocatore senza il suo sì, e un programma ostile non arriva a nessuno senza i controlli di una carta scritta a mano
- Prova: test (T629, T630): la rotta legge la risposta campo per campo (`readAssistantAnswer`: tetti, `find` non vuoto, il programma intero solo se allegato intero e piccolo); il pannello la rilegge per tipo (`readReply`) e la mostra solo come testo; il diff (`lab/editor/assistantdiff.ts`) riprende per conto suo il controllo del programma intero (`wholeAllowed`), e il programma lo scrive una funzione sola del pannello (`writeCode`), chiamata solo dal clic su un pezzo, su «Accetta tutto» o su «↶»
- Contromisura: `say`, i pezzi del diff e le sostituzioni che non si applicano mostrati come testo (mai `innerHTML`); `edits` e `program` diventano codice solo col sì del giocatore, pezzo per pezzo o tutti, ognuno compilato prima e il verdetto accanto (`validateMjx`, cioè `compileMjx` coi file del laboratorio), e per salvare una carta controllati dal server di sempre (`programCheck`, V-030); niente si applica da solo, nemmeno «Correggi», che è una domanda a pagamento mandata solo dal clic. Resta, accettato: il giocatore può accettare un pezzo che non compila (un pezzo può reggersi solo con un altro); lo dice il verdetto, e «Correggi» lo offre
- Task: T629, T630
- Test: `tests/sicurezza/assistente.test.ts`, `tests/assistente-diff.test.ts`
- Esito: chiusa da T630, 01/12/2026, branch `task/T630`: il diff a pezzi applica le modifiche solo dal clic del giocatore, compilate prima. Provato nel browser con una risposta simulata nella pagina e con «Correggi» su Flash vero.

### V-055 · Immergersi in molti: il server tiene la profondità, ciò che giace sul fondo solo a chi vi scende
- Gravità: media
- Stato: `chiusa`
- Superficie: il messaggio `tile` con le azioni `_dive` e `_surface` (`DIVE_ACTION`, `SURFACE_ACTION` in `src/kernel/dive.ts`) e `SessionServer.outOfReach` in `src/session/server.ts`; `OtherView.dive` in `src/session/protocol.ts`, letto da `ThinClient.other` (`readDive`); `Kernel.dive`, `surface`, `diveOffer`, `diveTick`, `acrossTheSurface`, `bodyFree`, `freeReal`, `stepWanderer` e il fiato (`breathingTick`) in `src/kernel/kernel.ts`
- Proprietà violata: ciò che giace sul fondale si raggiunge solo immergendosi (regola 10); un client che dicesse di essere sul fondo aprirebbe, prenderebbe o userebbe ciò che vi giace dalla superficie, o, sott'acqua, uscirebbe a riva da sotto; una profondità letta dal filo senza guardarne il tipo getterebbe un'eccezione nello specchio (V-021)
- Prova: test (T481)
- Contromisura: il client dice solo che si immerge o risale, sulla sua casella (gli interi e la portata di `tile`, `tileOutOfReach`); il server lo fa sul suo mondo, dove ha il viandante, con le sue regole (`diveOffer`: chi nuota, un fondale profondo almeno `DIVE_DEPTH` dove il mondo ne ha uno, il fiato e l'energia che ha sul server; niente sul ponte, al timone o portato), tiene la profondità (`dive`, che solo il kernel scrive, letta con `saneDive`) e decide da lei la portata: `outOfReach` rifiuta, con `acrossTheSurface`, ogni messaggio su una cosa del fondo per chi il server non ha laggiù (e, da sott'acqua, su ciò che sta sopra), qualunque cosa lo specchio creda; sott'acqua il corpo passa solo per l'acqua (`bodyTile`). Un'immersione rifiutata dà un esito falso e lo specchio toglie la sua. Agli altri va solo quanto è sotto (`OtherView.dive`, a livelli), letto con `readDive` (un numero finito entro `MAX_DIVE`, altrimenti niente); niente fiato né quota dei piedi sul filo. Il ritmo dei messaggi è quello di ogni messaggio (`LIMITS.rate`)
- Task: T481
- Test: `tests/sicurezza/immersione-molti.test.ts`, `tests/immersione.test.ts`
- Esito: chiusa da T481 (ADR-0323), 01/12/2026, branch `task/T481`: le contromisure nascono con l'immersione. Non provato su una rete vera (i collegamenti finti dei test).

### V-056 · Lo scafo e il relitto: chi colpisce la nave di un altro, ciò che Lua e il filo dicono di un relitto
- Gravità: bassa
- Stato: `chiusa`
- Superficie: `world.vehicle_damage` (`Host`, `prelude.lua`, `LUA_API`), l'effetto `destroy` su un veicolo (`core.effects` → `world.break_entity` → `breakEntity`), `Kernel.damageVehicle`, `mayHarmVehicle`, `wreckVehicle`, `spawnWreck` in `src/kernel/kernel.ts`; `hullAfter`, `vehicleSpecOf` (`toughness`, `sink`) in `src/kernel/vehicle.ts`; il componente `wreck` (`ecs.get`/`set` di Lua), `state.json → wrecks` (`readWrecks`), ciò che esce di un relitto (`ENTITY_PARTS`, `shownWreck`, `readWreckView` in `src/kernel/wreck.ts`, `ThinClient.look`)
- Proprietà violata: in una partita di molti senza `pvp` un viandante non fa male a un altro (`game.pvp`): affondargli la nave lo getterebbe in acqua e gli toglierebbe la stiva; un modulo non scrive un relitto (quanto manca all'affondare, il veicolo che era) né lo crea con un salvataggio gonfiato (regola 7); a un client esce di un relitto solo ciò che un elenco nomina (regola 8f)
- Prova: test (T444)
- Contromisura: un colpo (`world.vehicle_damage`, l'effetto `destroy`, `world.break_entity`) su un veicolo su cui sta, siede o al cui timone è un altro viandante è rifiutato in una partita di molti senza `pvp` (`mayHarmVehicle`, detto a chi agisce una volta ogni tanto); l'urto non colpisce mai. Il colpo è un numero finito, al più `MAX_BLOW` per chiamata, diviso per la robustezza del manifest (`toughness` entro `VEHICLE_LIMITS`), lo scafo sempre fra 0 e 100 (`hullAfter`, `saneVehicle`); uno specchio non colpisce. Il relitto lo fa solo il kernel (`wreckVehicle`): `wreck` fra i nomi protetti di `set`, `get` ne dà una copia; il modulo del relitto non è nel catalogo del Cartografo; non è solido (regola 10). Il salvataggio letto voce per voce (`readWrecks`, al più `MAX_WRECKS`, uno per veicolo, numeri finiti), il contenitore per origine come ogni contenitore, al più `MAX_WRECK_SLOTS`. Di un relitto esce solo `water`, `sink`, `left` (a mezzi secondi), letto dal client entro i limiti
- Task: T444
- Test: `tests/sicurezza/affondare.test.ts`, `tests/affondare.test.ts`
- Esito: chiusa da T444 (ADR-0333), 02/12/2026, branch `task/T444`: le contromisure nascono con lo scafo. Non provato su una rete vera (i collegamenti finti dei test).

### V-057 · L'endpoint compatibile dei modelli aperti: un indirizzo a cui il server fa richieste
- Gravità: media
- Stato: `chiusa`
- Superficie: `server/compatibleModels.ts` (`compatibleFromEnv`, `compatibleBase`, `CompatibleEndpoint.forward`, `compatibleAnswer`), `OpenRouterGate.forward` e `direct()` in `server/openrouterProxy.ts` (l'intestazione `x-quine-task`, `TASK_HEADER`), il campo `task` di `GeminiCall` sul canale dei mondi (`src/session/worldProcess.ts`, `server/worldHost.ts`), `productionProblems` e `startProduction` in `server/production.ts`, `vite.config.ts`
- Proprietà violata: il server non fa richieste dove vuole un altro (SSRF): l'indirizzo dell'endpoint lo sceglie solo chi ospita, e solo nell'ambiente del server; un universo, un client, un mondo o un corpo di richiesta non lo cambiano, né lo cambia un rinvio dell'endpoint; ciò che l'endpoint dice del suo costo non addebita nessuno (regola 8i) e la sua chiave non esce (regola 9)
- Prova: test (T369)
- Contromisura: l'indirizzo, il modello, la chiave, i compiti e il prezzo si leggono una volta, all'avvio, da `QUINE_MODELLI_*` dell'ambiente (`compatibleEndpoint`), solo in `server/production.ts` e `vite.config.ts`; nessun file del kernel, del client o dei mondi li nomina e l'ambiente di un mondo non li ha (`worldEnv`). Solo `http` e `https`, niente credenziali, query né frammento; detto male, il server di produzione non parte. Il corpo è rifatto da campi nominati (`chatRequest`, poi `compatibleBody`: il modello dell'ambiente al posto di quello chiesto), la richiesta non segue rinvii (`redirect: 'error'`). Il compito che sceglie la via è solo un nome (`TASK_ROUTE_RE`), letto di nuovo sul canale e nel varco; un nome che non è fra quelli presi resta su OpenRouter. La risposta è rifatta da campi nominati (testo, fine, token), il costo dal prezzo dell'ambiente su token contati entro un tetto; un rifiuto della chiave dell'endpoint non è mai un 401 o un 402 del giocatore; la chiave non compare in risposte, rifiuti né in ciò che il server stampa (`describe`)
- Task: T369
- Test: `tests/sicurezza/modelli-compatibili.test.ts`, `tests/modelli-compatibili.test.ts`
- Esito: chiusa da T369 (ADR-0336), 02/12/2026, branch `task/T369`: le contromisure nascono con l'endpoint. Ciò che l'endpoint stesso fa del testo che riceve (anche quello del viandante) è di chi ospita, come il resto del suo server (`docs/self-hosting.md`); non provato contro un vLLM o un Ollama veri (il banco passa per OpenRouter).

### V-058 · Il processo delle forme: un secondo processo per mondo, che scrive sul disco
- Gravità: media
- Stato: `chiusa`
- Superficie: `WorldHost.spawnForms`, `toForms`, `formsFlags` e `worldFlags` in `server/worldHost.ts`, la cartella `.forms/<universo>/` (`server/folders.ts`, `server/session.ts`), il ruolo `forms` e i messaggi `make`/`made`/`forms-stopped` in `src/session/worldProcess.ts` e `src/session/worldwire.ts`, `serveForms`, `readMade` e `RemoteForms` in `src/session/formsProcess.ts`, `decodeForm`, `diskForms` e `pruneForms` in `src/session/formsDisk.ts`
- Proprietà violata: ogni mondo di molti è un processo senza segreti che scrive solo il suo archivio dei saldi (regola 8g): il processo che ne fa le forme non tocca altro che la cartella delle forme del suo universo; il mondo non scrive quella cartella né ne legge un file fuori; un mondo compromesso non arriva, attraverso le forme, a un altro universo, al server o al disco
- Prova: test (T658); provato su Node 22.19 che un thread avviato con `--allow-worker` e `execArgv: ['--permission', '--allow-fs-write=*']` scrive fuori dai permessi del processo: per questo le forme non stanno in un thread del mondo
- Contromisura: il processo delle forme parte dal programma del mondo con `formsFlags` (il programma, il limite di memoria, scrittura solo in `.forms/<universo>/*`, la cartella e il suo contenuto, mai una cartella che comincia allo stesso modo; nessun `--allow-worker`, `--allow-child-process`, `--allow-addons`, `--allow-wasi`), l'ambiente di un mondo (`worldEnv`) e niente token: non apre universi; il mondo legge quella cartella e non la scrive (`worldFlags`). Sul canale, JSON: il server passa solo `make` dal mondo (con una richiesta, entro `MAX_FORMS_BACKLOG`) e solo `made` dal processo delle forme, riscritto dai suoi campi (un nome, o dei byte, o un motivo di 500 caratteri); il mondo legge un nome solo se è uno SHA-256 (mai un percorso) e un file solo se è una forma intera e coerente (`decodeForm`: lati entro 4096, celle e suolo che tornano). La cartella resta sotto 1 GB all'avvio del processo (`pruneForms`); il nome dell'universo è già passato da `UNIVERSE_NAME_RE`
- Task: T658
- Test: `tests/sicurezza/forme.test.ts`, `tests/sicurezza/mondo.test.ts`, `tests/forme-processo.test.ts`
- Esito: chiusa da T658 (ADR-0340), 03/12/2026, branch `task/T658`: le contromisure nascono col processo. Resta, accettato: un processo delle forme compromesso può riempire la sua cartella oltre il tetto fino al prossimo avvio (come un mondo il suo archivio dei saldi), e far leggere al suo mondo forme sbagliate ma intere (solo l'aspetto e la collisione di quel mondo).

### V-059 · Le porte vere in molti: chi apre e chiude una porta di un complesso, ciò che esce del suo stato
- Gravità: bassa
- Stato: `chiusa`
- Superficie: il messaggio `tile` con l'azione `_door` (`DOOR_ACTION` in `src/kernel/doors.ts`), `LIMITS.doorRate`/`doorBurst` e `turnsDoor` in `src/session/server.ts`, `Kernel.useDoorAt`, `doorNear`, `doorInFront`, `doorBefore`, `setComplexDoor`, `doorBlocked` e il portinaio (`porterTick`) in `src/kernel/kernel.ts`; il campo `doors` di una forma (`FormComp.doors`, che un modulo di Lua può scrivere col componente `form`), `state.json → doors`, `FormView.doors` (`formOf`) letto da `ThinClient.look`; le ante di una forma su disco (`FormResult.doors`, `readDoorLeaves` in `decodeForm`)
- Proprietà violata: un viandante gira solo una porta che il suo corpo raggiunge sul server (regola 10: ciò che sembra una porta chiusa ferma, in molti come da soli), mai una lontana né una che nomina; girare porte non porta il mondo a lavorare oltre il ritmo (regola 8e: ogni porta rifà la collisione di un complesso); a un client esce dello stato solo un elenco nominato (regola 8f); ciò che un modulo, un salvataggio o un file di forme scrive nelle porte non ferma il kernel (regola 7)
- Prova: test (T726)
- Contromisura: il client dice solo la casella della porta; il server controlla la portata della casella (`tileOutOfReach`) e il kernel cerca, come il viandante sul server, la porta di un complesso che il suo corpo raggiunge vicino a quella casella (`doorNear`: dal muro e oltre gli stipiti entro `DOOR_USE`, sul suo piano); una porta non si gira dove un corpo sta dove l'anta va, né, tranne chi la gira, in ciò che spazza (`doorBlocked`). Al più `LIMITS.doorRate` porte al secondo per viandante (`doorBurst` insieme), oltre il mondo non è chiesto. Lo stato è un elenco di chiavi che si leggono (`readFlips`: la forma, al più `MAX_DOOR_FLIPS`, ordinate, senza doppioni), letto così ovunque lo si prenda (il kernel da `FormComp.doors` a ogni uso, il salvataggio al più `MAX_SAVED_DOORS` strutture con l'origine di al più 200 caratteri, lo specchio dal filo), e solo quello esce (`formOf`); le ante di una forma su disco si leggono entro la sua griglia (`readDoorLeaves`: scatole intere, base64, al più `LEAF_VOXELS` voxel), una forma con ante che non si leggono non si legge. Il portinaio e le persone girano le porte solo sul server; uno specchio gira la sua per mostrarla subito e torna a quella del server se il server dice di no
- Task: T726
- Test: `tests/sicurezza/porte.test.ts`, `tests/porte-molti.test.ts`, `tests/porte-vere.test.ts`
- Esito: chiusa da T726 (ADR-0393), 19/12/2026, branch `task/T726`: le contromisure nascono con le porte vere. Non provato su una rete vera (i collegamenti finti dei test); ciò che un modulo di Lua apre o chiude scrivendo le porte di una forma è dentro il gioco, come il resto del mondo.

### V-060 · Le primitive delle reti per Lua: ciò che un modulo legge, chiede e fa viaggiare lungo una rete
- Gravità: bassa
- Stato: `chiusa`
- Superficie: le API di Lua `world.border`, `world.net_at`, `world.net_near`, `world.net_route`, `world.net_spots`, `world.net_ask`, `world.net_ride(chi, via, {speed=, laps=, lane=})` (`Host` in `src/kernel/sandbox.ts`, `prelude.lua`, `LUA_PRIMITIVES`), le loro funzioni in `src/kernel/kernel.ts` (`netBorderSeen`, `netAtSeen`, `netNearSeen`, `netRouteSeen`, `netSpotsSeen`, `netAsk`, `netRide`, `rideTick`) e in `src/kernel/netlua.ts` (`readRideOptions`, `isClosedWay`, `rideTarget`); `world/nets.json → asks`; `ENTITY_PARTS` in `src/session/protocol.ts`
- Proprietà violata: ciò che un modulo legge delle reti è una copia dei luoghi caricati e non costa più dei tetti del kernel (regola 7); ciò che chiede non porta il mondo oltre il suo ritmo (regola 8e) e resta in un file che non esce a un client (regola 8f); un viandante non è portato dove non vuole andare e un viaggio con velocità, giri o corsia non esce dalla rete né rompe i tetti (regola 10)
- Prova: test (T732, T781)
- Contromisura: ogni input letto guardando il tipo, i numeri finiti, gli interi entro un milione di luoghi; le letture sono copie dei soli luoghi caricati (comprese le sedi interne degli impianti), le ricerche entro `NET_LUA` (raggio 24, visite 8192, via lunga al più 512, punti di un viaggio 512); una tratta chiesta solo di un tipo del mondo che corre sui confini, fra due nodi distinti entro 16 luoghi, mai due volte, al più `NET_LUA.hourly` all'ora per modulo e dentro i contenuti nuovi dell'ora (`enriching.hour`), al più `NET_LUA.asks` nel mondo, letta senza fidarsi (`readAsks`); `world/nets.json` non è fra i file nominati per i client. Un viaggio (`world.net_ride`) accetta solo opzioni note (`readRideOptions`: `speed` in `(0, maxSpeed=12]`, `laps` intero in `[1, maxLaps=12]`, `lane` in `[-maxLane, maxLane]` con `maxLane=3`, chiavi sconosciute o tipi errati rifiutati), `laps > 1` solo su vie chiuse (`isClosedWay`, anche il ricongiungimento entro il gradino), solo su caselle di una rete che si camminano a terra (anche ogni punto spostato da `lane` con `rideTarget` controllato su una casella della rete entro il gradino, sia all'avvio sia a ogni passo), passo per passo entro il gradino, il corpo dove può stare (`carriedWay`), al più `NET_LUA.riders` alla volta; un viandante solo per una sua azione in una partita di molti, mai in salto, arrampicata, immersione o portato; chi viaggia scende sempre (si allontana dalla via o `world.release`); in uno specchio niente: viaggia il server; i componenti di servizio (`service` rimosso, `track_runner` privato) non sono in `ENTITY_PARTS`
- Task: T732, T781
- Test: `tests/sicurezza/reti-lua.test.ts`, `tests/reti-lua.test.ts`, `tests/impianti.test.ts`
- Esito: chiusa da T732 (ADR-0398), 20/12/2026, e allargata da T781 (ADR-0432), 24/12/2026, branch `task/T781`: le contromisure nascono con le primitive e con le opzioni `speed`, `laps` e `lane` di `world.net_ride` (provate su `tests/sicurezza/reti-lua.test.ts` e in multigiocatore su `tests/impianti.test.ts`). Non provato su una rete reale (i collegamenti finti dei test); una tratta chiesta si tiene soltanto: tracciarla e posarla sulla terra vista è C11.

### V-061 · I binari: ciò che il filo dice del percorso, gli scambi girati dai client
- Gravità: bassa
- Stato: `chiusa`
- Superficie: `ChunkView.track` (`TrackView`: i pezzi del binario di un luogo e i suoi scambi girati; `trackView`, `readTrack` in `src/kernel/track.ts`, `Kernel.takeTrack`, `Kernel.railFollow`), l'azione di casella `_switch` del messaggio `tile` (`Kernel.throwSwitchAt`, `src/session/server.ts`), `world/state.json → switches` (`readSwitches`), il mezzo `rail` (`vehicle.medium`, `Kernel.driveRail`) comandato coi tasti (`keys`) e da Lua (`world.vehicle_set`)
- Proprietà violata: ciò che arriva dal filo si legge come di un estraneo e non costa più dei tetti del kernel (regola 7); un viandante non cambia il mondo da lontano né più in fretta del suo ritmo (regole 8b, 8e); ciò che esce a un client è un elenco (regola 8f); Lua non sposta un veicolo (regola 1) e un mezzo su rotaia non esce dal binario (regola 10)
- Prova: test (T737)
- Contromisura: `readTrack` accetta solo rettilinei lungo il reticolo e quarti di cerchio a coordinate intere entro un luogo dal suo (al più `TRACK_LIMITS.pieces`), quote entro quelle di una sede, e degli scambi solo i vertici dei pezzi letti con un indice da 1 a 3; `readSwitches` solo vertici e indici piccoli, al più `TRACK_LIMITS.switches`; `world/state.json` non è fra i file che escono, e a un client va lo stato dei soli scambi dei luoghi che vede. Lo scambio a mano passa dalla portata delle azioni di casella del server (`tileOutOfReach`), poi il kernel chiede che chi lo gira stia accanto (`SWITCH_HAND`) e che nessun mezzo su rotaia vi stia sopra (`SWITCH_BUSY`); conta nel ritmo delle porte (`LIMITS.doorRate`, ADR-0393); uno specchio non gira mai uno scambio da sé. Lo specchio non sceglie un ramo: segue quello su cui il server ha già il mezzo. Lua non ha nomi nuovi: `thrust` e `steer` di `world.vehicle_set` (già V-045) su un mezzo `rail` sono avanti o indietro e il ramo al prossimo scambio; il posto lo decide il kernel, sul binario
- Task: T737
- Test: `tests/sicurezza/binario.test.ts`, `tests/binario.test.ts`, `tests/tram-molti.test.ts`
- Esito: chiusa da T737 (ADR-0410), 23/12/2026, branch `task/T737`: le contromisure nascono con i binari. Uno scambio girato da un viandante accanto vale per tutti (è il mondo: chi guida un tram trova lo scambio come qualcuno l'ha lasciato, e la sua rotta lo rigira); non c'è `pvp` che lo vieti.

### V-062 · I treni e le corse di linea: la coda sul filo, agganciare, ciò che nessuno guida
- Gravità: bassa
- Stato: `chiusa`
- Superficie: `carrier.trail` (`EntityView`, `world/state.json → vehicles[].trail`, `world.carry(id, by, { trail })`), `vehicle.run` sul filo (`VehicleView`), le azioni `couple` e `uncouple` del messaggio `action` (`Kernel.coupleNear`, `uncouple`), le corse (`Kernel.runsTick`, `src/kernel/trains.ts`), `net.service` nei tipi di rete
- Proprietà violata: ciò che arriva dal filo, da un salvataggio o dal Concilio si legge senza fidarsi e non costa più dei tetti del kernel (regole 2, 7); un viandante non toglie dalle mani di un altro ciò che guida né cambia il mondo da lontano (regola 8b); Lua non sposta un veicolo (regola 1); una corsa di linea non si ruba (D6 A)
- Prova: test (T738)
- Contromisura: `saneTrail` accetta solo un numero fra 0,5 e 12 caselle nei due versi, e un `trail` che non lo è non fa un portato; `vehicle.run` è una di due parole, e solo per un veicolo su rotaia; un salvataggio che dice un cerchio si rompe dove si chiude, al più `MAX_CHAIN` carrozze e `MAX_CARRIED` portati. Agganciare passa dalla portata delle azioni del server (`outOfReach`), vuole due veicoli fermi e vicini sullo stesso binario e non prende mai un veicolo ai cui comandi c'è un altro; sganciare solo da fermi; uno specchio non lo fa da sé. Una corsa rifiuta il timone (anche del master), il freno, `world.vehicle_set`, `world.carry`, i colpi e l'effetto `destroy`, le azioni del modello; dove sta lo dice l'ora. Il servizio è entro `NET_LIMITS.cars` e 30 secondi almeno, le carrozze nel mondo al più `MAX_RUN_CARS`; le linee si leggono nelle pause, un luogo di suolo alla volta
- Task: T738
- Test: `tests/sicurezza/treno.test.ts`, `tests/treno.test.ts`, `tests/treno-molti.test.ts`
- Esito: chiusa da T738 (ADR-0411), 23/12/2026, branch `task/T738`: le contromisure nascono coi treni. Una carrozza ferma che nessuno guida la può agganciare chiunque le stia accanto, e chi lascia un treno sul binario di una linea ferma la corsa finché non torna indietro: è il mondo, non c'è `pvp` che lo vieti.

### V-063 · Le vie del campo: i pezzi di via sul filo e nella firma di un piano
- Gravità: bassa
- Stato: `chiusa`
- Superficie: i pezzi liberi di `ChunkView.track` (`['w', …]`: rettilinei di qualunque direzione e archi, in punto fisso; `trackView`, `readTrack`, `readWayPiece` in `src/kernel/track.ts`, `Kernel.takeTrack`), i pezzi che un piano firma (`nets.fields` in `PlanNets`: `readPlanNets`, `readWayText`, `SignedNets`, `adoptWays` in `src/kernel/netsign.ts`), l'incisione (`wayRaster` in `src/kernel/fieldway.ts`, `placeSeat`), il tipo fuori griglia nei manifest e nella risposta del Cartografo (`support: "field"`, `route`, `offGrid`: `netErrors`, `assembleNet`), la ricerca di una via (`traceWay`)
- Proprietà violata: ciò che arriva dal filo, dal disco o dal Concilio si legge come di un estraneo e non costa più dei tetti del kernel (regole 2, 7); ciò che esce a un client è un elenco (regola 8f); un viandante non cambia il mondo da lontano (regola 8b) e Lua non ha più di `Host` (regola 1)
- Prova: test (T744)
- Contromisura: `readWayPiece` accetta solo numeri interi in punto fisso entro un luogo dal suo, un rettilineo non più lungo di un pezzo (`WAY_LIMITS.len`), un arco coi due capi allo stesso raggio, di un raggio che una via può avere (`WAY_LIMITS.radius`) e di un quarto di cerchio al più, quote entro quelle di una sede e tante quante le sue caselle, capi fra nove valori; un capo che dice di unirsi a un confine deve stare su un vertice del reticolo; al più `TRACK_LIMITS.pieces` a luogo, e un vertice di via non ha mai uno scambio. `readWayText` legge un pezzo firmato allo stesso modo (una rete dal nome semplice, una sezione entro i suoi tetti, la geometria entro tre luoghi dal suo: un pezzo di un altro posto del mondo è niente), `readPlanNets` tiene al più `WAY_LIMITS.pieces` testi entro `SIGN_LIMITS.text`, `SignedNets` conta un pezzo una volta sola, e `adoptWays` rilegge così ciò che prende dai luoghi accanto. `wayRaster` scrive solo nelle caselle del suo luogo. Una via la traccia il kernel dalla carta del mondo: `traceWay` apre al più `WAY_LIMITS.opened` celle e il suolo si legge nelle pause, un luogo alla volta. Nessun messaggio di un client è nuovo e Lua non ha nomi nuovi; `world.net_ask` (V-060) accetta una tratta di un tipo fuori griglia entro gli stessi tetti. Il Concilio dice solo `offGrid`, e il validatore rifiuta un tipo fuori griglia che porta acqua o condotte, o con un raggio o una pendenza fuori dai tetti
- Task: T744
- Test: `tests/sicurezza/fuori-griglia.test.ts`, `tests/fuori-griglia-forma.test.ts`, `tests/fuori-griglia-molti.test.ts`
- Esito: chiusa da T744 (ADR-0413), 23/12/2026, branch `task/T744`: le contromisure nascono con le vie del campo. Con lo stesso task chi sta su un pianale non è più fermato dal pianale che lo porta (`carryAboard`): resta fermato dal mondo dove il pianale arriva, e un client non sale né scende dove non potrebbe (i passi sul pianale li giudica il server come prima).

### V-064 · I percorsi di un compito del Concilio: ciò che scrive fuori dai suoi `writes`
- Gravità: media
- Stato: `chiusa`
- Superficie: le scritture che il kernel fa con la risposta di un compito del Concilio (`Repo.write` in `src/kernel/repo.ts`, `host.write` dei moduli delle persone): i moduli forgiati (`modules/<id>/`), i programmi dei modelli (`models/<id>.xml`), i mestieri, le reti, i complessi, i pacchetti. Dove un pezzo del percorso viene dal nome che un modello ha dato (l'id di un modulo, il nome di un programma), prima del recinto un commit del Concilio poteva arrivare a tutto ciò che `councilMayWrite` ammette: un mestiere al Lua di un sistema del seme, la Fucina al manifest dei terreni. Lo stesso varrà per i pacchetti di più moduli dell'Ingegnere a turni, che i percorsi li sceglie lui.
- Proprietà violata: ciò che il Concilio scrive è un elenco (regola 8f), e l'elenco è del suo compito: un compito non riscrive ciò che è di un altro né i moduli di base del seme.
- Prova: test (T771)
- Contromisura: ogni riga del censimento dice i suoi `writes` (`CENSUS`, `src/kernel/coefficients.ts`): percorsi a famiglie (`inLane`, `src/kernel/paths.ts`), sempre dentro `councilMayWrite`. Una scrittura che il kernel dice di un compito (`Repo.write(percorso, testo, by)`) passa dalla guardia `Kernel.councilWrites`: fuori dai percorsi di uno qualunque dei compiti nominati non avviene, il Concilio lo legge nel suo registro, le mancanze lo tengono (`invalid`). Un compito che il censimento non nomina non scrive da nessuna parte. `tests/contratto.test.ts` legge dal codice ogni scrittura attribuita e la confronta col censimento nei due versi. Ciò che il kernel scrive da sé (i registri, lo stato) e ciò che scrive il master non è di nessun compito e resta al recinto di sempre (`fenceCouncil`).
- Task: T771
- Test: `tests/sicurezza/scritture-concilio.test.ts`, `tests/contratto.test.ts`
- Esito: chiusa da T771 (ADR-0417), 23/12/2026, branch `task/T771`. Il recinto è alla scrittura e non al commit: un commit porta anche i dati che il kernel aveva in sospeso e, alla Genesi, i file di tutti i suoi compiti, e rifiutare lì avrebbe cancellato dati. Restano al solo `councilMayWrite` i commit del Concilio senza carte (17, in un elenco del test che non cresce) e le scritture non ancora attribuite; i ritiri della quarta parete li decide il kernel e non sono di nessun compito.

### V-065 · Gli eventi in ascolto da Lua: l'inondazione, il ciclo fra moduli, i dati che attraversano, chi sente che cosa
- Gravità: media
- Stato: `chiusa`
- Superficie: gli eventi che un modulo dice (`bus.emit` → `Kernel.emitted`) e quelli che il kernel dice (`Kernel.happened`), la coda (`EventQueue` in `src/kernel/eventqueue.ts`), la consegna a chi ascolta (`Kernel.hearEvents`, `Sandbox.hear`, `K.hear` in `prelude.lua`), il campo `events` di un manifest (`eventErrors` in `src/kernel/contract.ts`), la copia dei dati verso Lua (`flat`, `Crossing.pushFlat` in `src/kernel/sandbox.ts`), le parole di `world.say` dentro un evento (`Kernel.tell` → `wanderer:told` → un avviso al client di quel viandante)
- Proprietà violata: un modulo non consuma il mondo dicendo eventi né facendoli dire al kernel (regola 8e), e non lo blocca con un ciclo (regola 7); ciò che attraversa è dati, mai un NaN né una funzione (regola 7); un modulo ascolta solo ciò che il Contratto elenca, mai il bus del kernel (regola 1), e non dice al posto del kernel ciò che è successo; un evento si sente come chi l'ha causato e come nessun altro, e non porta a un client niente che un elenco non nomini (regola 8f)
- Prova: test (T773)
- Contromisura: i tetti stanno in una tabella sola (`LUA_LIMITS.events`): 32 eventi detti **o causati** da un modulo in un tick (anche quelli che il kernel dice mentre il modulo gira: la quota è di chi gira, `luaModule`), 256 in attesa in tutto l'universo di cui al più 192 dei moduli, 64 consegne a tick, 24 eventi ascoltati per modulo, `data` entro 2 048 caratteri e 4 livelli. Oltre, l'evento cade: `bus.emit` risponde `false`, il modulo ha il guasto `module:<id>:emit` (uno, non uno a tick: passa dopo un secondo quieto), la fila piena è `events:flood`. Un evento non si sente mai dentro la chiamata che lo dice: si consegna al tick dopo, quindi un ciclo fra due moduli è al più la loro quota a tick e non rientra (`MAX_NESTING` non c'entra). Le consegne stanno nel budget di istruzioni del tick (ADR-0105) e partono solo se resta il budget di una chiamata intera: un ascoltatore non è troncato da ciò che hanno speso gli altri, uno che non finisce ha il suo guasto e gli altri sentono. I dati di un modulo passano dal confine di sempre (`Crossing.readTable`, ADR-0101: niente funzioni, cicli, nomi di `Object.prototype`) e poi da `eventData`: un numero non finito, più di 4 livelli, più di 2 048 caratteri o qualcosa che non è una tabella non partono, e la fila tiene una copia. Verso Lua la copia (`pushFlat`) porta solo dati, non segue un ciclo, si ferma a 16 livelli e 65 536 valori. Gli eventi del kernel sono un elenco chiuso (`KERNEL_EVENTS`): un manifest che nomina altro (un evento del bus interno: `council`, `ui:message`, `credits:changed`, `wanderer:said`) è rifiutato dal validatore e il modulo non si carica; ciò che un modulo dice si ascolta solo come `lua:<nome>`, quindi non può fingere un evento del kernel. Chi ha causato un evento lo ricava il kernel dal `user` di un hook quando è il corpo di un viandante (`causerOf`); un modulo non può far girare un hook col corpo di un altro viandante (`actAs` lo rifiuta) né nominare un `chi`. In molti gli eventi sono del server (uno specchio non ne dice e non ne sente), nessun campo nuovo arriva a un client, e le parole di `world.say` dentro un evento vanno solo al viandante che l'ha causato, per la strada degli avvisi che c'era (300 caratteri, 50 in attesa)
- Task: T773
- Test: `tests/sicurezza/eventi.test.ts`, `tests/eventi.test.ts`
- Esito: chiusa da T773 (ADR-0421), 24/12/2026, branch `task/T773`: le contromisure nascono con la primitiva. Una cosa da sapere: ciò che il kernel lascia fare «a chi agisce» in una partita di molti (essere portato da qualcosa, V-052) vale anche dentro un evento che quel viandante ha causato, un tick dopo la sua azione; resta per fatto suo, mai di un altro viandante, e chi è portato scende sempre dal menu. Non coperto: `world.open` dentro un evento non arriva a un client (solo le parole); il costo del ritorno da Lua (`bus.emit` con una tabella) è quello di prima, 11 µs a campo.

### V-066 · I registri del mondo letti da Lua: le parole dei viandanti, il piano del master, chi legge senza fine, una riga di cronaca
- Gravità: media
- Stato: `chiusa`
- Superficie: `world.places`, `world.people`, `world.person`, `world.ventures`, da T795 `world.precincts` (`Kernel.placesSeen`, `peopleSeen`, `personSeen`, `venturesSeen`, `precinctsSeen`, `src/kernel/registries.ts`), `world.chronicle` (`Kernel.chronicleAsked` → `Npc.chronicle` → `world/people.json`), `world.knob` (`Kernel.knobSeen`), `world.draw` e `hash_str`; i moduli dell'universo e le righe scritte sul tappeto che le chiamano
- Proprietà violata: di un registro escono solo i campi nominati (regola 8f), mai i ricordi, le schede, i legami e le parole di un viandante (regola 9), né ciò che il master non ha ancora dato al mondo (ADR-0201); un modulo non consuma il mondo leggendo, e una domanda senza misura ha una risposta con un tetto (regole 7, 8e); ciò che si scrive nel registro passa dal kernel e non rompe la quarta parete (regole 0, 2), e un viandante non scrive nella memoria di un individuo (regola 8b)
- Prova: test (T785)
- Contromisura: gli elenchi stanno in `LUA_REGISTRY_FIELDS` (`src/kernel/contract.ts`) e `named` copia solo quei campi: un campo aggiunto a un individuo o a un'impresa resta a casa finché non lo si nomina lì e nel test, che li elenca. Ciò che torna è una tabella piana, una copia. Il nome di una regione trattenuta non esce (`openRegionAt`, lo stesso di `region_at`), né dove sarà un individuo dichiarato e atteso; la riserva e chi è solo nominato non ci sono. I tetti sono in `LUA_LIMITS.registries`: 8 letture a tick per modulo fra tutte e cinque (le righe del tappeto ne hanno una quota sola), oltre non torna niente e il guasto è `module:<id>:registries`, uno, che passa dopo un secondo quieto; 121 luoghi, 64 individui, 40 imprese, 32 impianti a risposta (un impianto col nome della sua voce della libreria, mai quello della regione che lo tiene: T795, ADR-0454). Un punto che non è un numero finito o è oltre 10¹² caselle (dove `cx + 1` finirebbe per essere `cx`, e il ciclo non finirebbe) non ha luoghi. Il registro degli individui si legge una volta per ogni volta che è scritto. La riga di cronaca passa da `cleanText` (una riga, 160 caratteri, niente segni di markup né caratteri invisibili) e da `metaBreak`, solo per un individuo vivo del registro, 4 all'ora del mondo per modulo, del peso più lieve; da una riga del tappeto mai (`luaModule` non c'è). Uno specchio non risponde; un universo che si legge soltanto non prende righe. `world.knob` legge solo le manopole di `LUA_KNOBS`, numeri da 0 a 1 che `publicFiles` già mostra
- Task: T785
- Test: `tests/sicurezza/registri-lua.test.ts`, `tests/registri-lua.test.ts`
- Esito: chiusa da T785 (ADR-0422), 24/12/2026, branch `task/T785`: le contromisure nascono con la primitiva. Una cosa da sapere, che c'era già e non cambia: `ecs.get(id, "mind").history` dà a un modulo la conversazione degli individui **caricati**, cioè parole di viandanti; niente di ciò che un modulo scrive esce verso un modello se non per la cronaca, che il Narratore rilegge nelle riflessioni come già rilegge i ricordi. Chi darà a un modulo una domanda per il Concilio (`R`, T786) tratti ogni testo di un modulo come testo di un viandante.

### V-067 · Riprendere un file dal seme: chi lo chiede e quale file
- Gravità: media
- Stato: `chiusa`
- Superficie: il messaggio `seed` della sessione (`src/session/protocol.ts`, `src/session/server.ts`) e `Kernel.takeFromSeed`: un client nomina un percorso, e il mondo riscrive quel file del suo universo con quello del seme, con un commit. In mano a un giocatore cancellerebbe ciò che il master e il Concilio hanno scritto; con un percorso libero potrebbe riscrivere `universe.json` (partita, master, spese) o la storia del mondo.
- Proprietà violata: chi non è il master non riscrive il mondo (regola 8b); un universo contiene solo percorsi ammessi (regola 8c).
- Prova: test (T772)
- Contromisura: solo il master, controllato nel server prima del kernel e di nuovo nel kernel; dal filo arriva solo il percorso (testo, al più 200 caratteri), mai un contenuto: il seme è quello del processo del mondo. Il percorso deve essere una chiave propria del seme (`Object.hasOwn`) e non ciò che dice quale mondo è (`heldFromSeed`: `universe.json`, l'indice dei modelli, `world/`, il tema, i manifest dei luoghi). Un universo che si legge soltanto non riprende niente; se il mondo si romperebbe resta com'era. A un giocatore non arrivano né `seed.json` né l'elenco.
- Task: T772
- Test: `tests/sicurezza/seme-ripreso.test.ts`, `tests/seme-che-non-segue.test.ts`
- Esito: chiusa da T772 (ADR-0423), 24/12/2026, branch `task/T772`, insieme alla superficie che la apre.

### V-068 · Le domande dei moduli al Concilio: soldi spesi senza che nessuno scriva, il pagante, i cicli, il testo libero a chi conserva, l'iniezione
- Gravità: media
- Stato: `chiusa`
- Superficie: `council.ask(kind, data)` (`Host.ask` → `Kernel.askCouncil`, `answerAsk`, `councilAnswers`; `src/kernel/asks.ts`, `src/kernel/agents/asking.ts`), i compiti `lua.choose`, `lua.say`, `lua.write`, l'evento `council:answer` (`Kernel.answered`, `EventQueue.hearers`), i biglietti aperti in `world/state.json → asks` (`savedAsks`, `Kernel.lostAsks`), la manopola `scripts`, la via del testo libero verso i modelli che scrivono (`TextCall.freeText`, `AiModels.keepsNothing`, `provider.zdr` in `openRouterBody`, `chatRequest` nel varco) e verso Jev (la porta `module` della guardia, `carriesWandererText`)
- Proprietà violata: nessuno spende per un altro né senza che il master l'abbia scelto (regole 8b-bis, 8i); un modulo non consuma il mondo chiedendo (regola 8e) né chiude un ciclo evento → Concilio → evento; il testo di un viandante non arriva a chi lo conserva (regola 9), e ciò che un modulo scrive non comanda chi risponde; ciò che il Concilio scrive per il mondo non rompe la quarta parete (regola 0); una risposta non arriva a chi non ha chiesto (regola 8f nello spirito); ciò che arriva da Lua e dal disco si legge senza fidarsi (regola 7)
- Prova: test (T786)
- Contromisura: **chi paga** lo decide `Kernel.askPayer` quando la domanda è fatta (il viandante la cui azione o il cui evento sta girando, altrimenti `comune`; mai nel turno di un sistema) e lo scrive nel biglietto: dopo l'attesa ogni chiamata porta quel `chi`, e chi è addebitato lo risolve `billedTo`; Lua non ha un campo per dirlo (un campo che il genere non ha rende la domanda nulla, `readAsk`). **La manopola** `scripts` vale 0 se l'universo non la dice (`ABSENT`) ed è ferma a partita in corso come le altre: a 0 nessuna chiamata. **I tetti** sono in `LUA_LIMITS.council`: 2 biglietti aperti e 6 domande l'ora del mondo per modulo; 12 domande e 5 centesimi l'ora per viandante che paga, 2 in corso e 8 in attesa; quelle del mondo dentro i «Contenuti nuovi all'ora»; 1 KB di dati; oltre, niente biglietto (`open`, `hour`) o nessun modello (`budget`), e una voce fra le mancanze. **Un salto solo**: la risposta porta la generazione della domanda più uno (`Pending.hop`), ciò che un modulo dice mentre la sente la eredita, e una domanda oltre la prima generazione è rifiutata (`hop`); la stessa domanda dello stesso modulo entro dieci minuti prende la risposta di prima. **Il testo libero** (`question`, le opzioni, `about`) è trattato come di un viandante: passa da `cleanText` e dalla guardia (porta `module`; ciò che non è del mondo non parte, `guard`), entra nel prompt fra «» coi suoi «» cambiati in ‹›, con la nota che non comanda niente, e la chiamata parte solo su modelli che dicono di non conservare niente (`keepsNothing`: OpenRouter, che chiede `provider.zdr`, e i modelli locali; mai la chiave di Google, la via diretta ad Anthropic, una coda), altrimenti `route`; `Council.write` rifà il controllo da sé (`KeptRoute`). Una scelta va a Jev solo da OpenRouter con la ritenzione zero: lo stato ha la porta e il testo della guardia, quindi `TypeSafeGate` lo rifiuta sempre e `OpenRouterGate` senza `zdr`. Ciò che una domanda nomina per riferimento lo dice il kernel dal mondo (`askSubject`), e di un viandante mai il nome. **La risposta** ha uno schema corto, è ripulita e tagliata (`tidyAnswer`), passa dalla quarta parete prima di arrivare al modulo (ritirata se la rompe, `wall`; a chi decide su una via che conserva non va, se può ripetere il testo del modulo) e arriva al solo modulo che ha chiesto (`own`: un evento così detto senza destinatario non arriva a nessuno, e un modulo non lo può dire al posto del kernel). **Niente si richiede da sé**: un biglietto aperto alla chiusura torna `lost`; i biglietti letti dal disco sono al più 256, di forma controllata. Solo un modulo chiede: non una riga del tappeto, non uno specchio, non un banco
- Task: T786
- Test: `tests/sicurezza/domande-lua.test.ts`, `tests/domande-lua.test.ts`
- Esito: chiusa da T786 (ADR-0426), 24/12/2026, branch `task/T786`: le contromisure nascono con la primitiva. Da sapere: un modulo può sempre tenere un segno nel suo magazzino e richiedere al tick dopo da `update` (la generazione non lo segue): lo fermano i tetti dell'ora; i dollari dell'ora di chi paga contano i compiti `lua.*`, non la guardia e la quarta parete della stessa domanda (qualche centomillesimo); il messaggio di un rifiuto di un fornitore finisce fra le mancanze così com'è. Il 26/12/2026 (T827, `lab/banco/domande-lua/prova-openrouter.md`) la via di OpenRouter con `provider.zdr` è stata provata coi modelli veri: tutte le 9 domande (`lua.choose`, `say`, `write`, testo libero, ordine nel testo) sono partite e hanno risposto.

### V-069 · L'atmosfera chiesta da Lua: la corona, lo schermo che lampeggia, chi chiede senza fine, ciò che un client viene a sapere
- Gravità: media
- Stato: `chiusa`
- Superficie: `world.ambient_set` (`Kernel.ambientAsked`, `src/kernel/ambient.ts`) dai moduli dell'universo e dalle righe del tappeto; `world/state.json → ambient`, un file che il master può scrivere a mano; il campo `ambient` di `welcome` e `update` letto da un client; il disegno (`src/render/ambience.ts`, `src/render/windborne.ts`); `world.day` e `world.daylight`
- Proprietà violata: niente del mondo nella corona e nello studio (regola 8); un modulo non riempie il mondo né il salvataggio, e ciò che chiede finisce (regole 7, 8e); nessuno schermo lampeggia (chi è fotosensibile); un viandante non cambia il mondo di tutti con una riga del tappeto (regola 8b); a un client va un elenco: non quale modulo ha chiesto, né fino a quando, né dove sta una regione che il master trattiene (regola 8f, ADR-0201)
- Prova: test (T774)
- Contromisura: `Kernel.ambientSeen`, l'unica cosa che il renderer legge, è vuota appena `coronaRevealed()`, da soli e in uno specchio, e lo strato si svuota nello stesso frame, gocce comprese. Le chiavi, i valori e le forze sono elenchi chiusi (`LUA_AMBIENT`, `LUA_SKIES`, `LUA_PRECIPS`) letti da una funzione sola (`ambientValue`) per ciò che chiede un modulo, per il salvataggio e per il filo: una forza oltre il massimo è il massimo, un punto o una durata che non sono numeri finiti e positivi si rifiutano. I tetti sono in `LUA_LIMITS.ambient`: 8 richieste a tick per modulo (oltre, `module:<id>:ambient`, un guasto solo), 24 in piedi per modulo e 64 nel mondo, 7 giorni del mondo al più anche se si chiede `1e300`; chiedere ancora la stessa cosa la cambia, non ne aggiunge una. Tutto il mondo solo da un `system`, controllato anche quando si guarda e non solo quando si chiede; una riga del tappeto non chiede. Ogni cambio di luce, d'aria e di suolo dura almeno 2 secondi sullo schermo (`Fade`), qualunque cosa si chieda e quanto spesso; al più 1 400 particelle. Al client `AmbientView`, gli aspetti e quale ha ogni luogo, al più due volte al secondo; una regione trattenuta è terra come quella attorno (`openRegionAt`); `readAmbientView` rifiuta una vista di più di 64 aspetti o 1 024 luoghi
- Task: T774
- Test: `tests/sicurezza/ambiente.test.ts`, `tests/ambiente.test.ts`
- Esito: chiusa da T774 (ADR-0427), 24/12/2026, branch `task/T774`: le contromisure nascono con la primitiva. Una cosa da sapere: un'atmosfera cambia ciò che si vede (una nebbia fitta, un cielo scuro), entro massimi che lasciano sempre visibile il viandante; un modulo generato male può rendere brutta una regione per al più sette giorni del mondo, o finché non lo si toglie.

### V-070 · Ciò che i moduli mettono nel mondo: entità senza fine, luoghi chiusi, chi ha posato, forme cambiate a raffica
- Gravità: media
- Stato: `chiusa`
- Superficie: `world.spawn` e `ecs.spawn` (`Kernel.madeByLua`), che c'erano già e non avevano un tetto; `world.place` e `world.unplace` (`Kernel.placeThing`, `unplaceThing`, `src/kernel/placedthings.ts`) e il campo `placed` del piano di un luogo; `world.form_do`, `world.form_reset`, `world.form_actions` (`Kernel.formAsked`, `formActionsSeen`); le chiamano i moduli dell'universo e, tranne `place`, le righe scritte sul tappeto
- Proprietà violata: un modulo, o una riga che gira a ogni tick, non consuma il mondo creando entità, posando cose o rifacendo forme (regole 7, 8e); ciò che si posa non chiude un luogo e una forma che cambia non mura nessuno (regola 10); chi cambia il mondo giocando è scritto, e un modulo non toglie ciò che non è suo (regola 8b); il piano di un luogo è un file dell'universo e si legge senza fidarsi (regola 7)
- Prova: test (T775). Prima di T775 una riga `ecs.spawn({…})` sul tappeto creava sessanta entità al secondo finché il mondo restava acceso: niente le toglieva, perché ciò che nasce da Lua non è di nessun luogo
- Contromisura: i tetti stanno in `LUA_LIMITS`: 256 entità vive per modulo fra `world.spawn` e `ecs.spawn` (le righe del tappeto contano come un modulo solo; oltre non nasce niente, il guasto è `module:<id>:spawn`, uno, e passa), non per `core.*`, che il kernel chiama e che crea solo ciò che dicono gli effetti di un'azione. Le cose posate: 8 richieste a tick e 120 al minuto per modulo anche quando non riescono, 60 cose all'ora, 48 in un luogo, 4 000 nell'universo contate anche dove nessuno guarda (`WrittenPlaces.placed`), 1 KB di stato. Dove stanno lo decide il controllo di ciò che posa un viandante (`spotFailure`: il suolo che regge, niente e nessuno lì, mai davanti a una porta, e ogni casella raggiungibile attorno resta raggiungibile); finché il modello non è pronto vale tutta la sua scatola. Il piano dice il modulo e il viandante che agiva; `unplace` toglie solo ciò che lo stesso modulo ha posato, e ciò che il contenitore teneva resta a terra. Un piano scritto a mano passa da `readPlacedThings`: un numero, un modulo, un punto di quel luogo, al più 48; ciò che non è una cosa dell'universo non nasce. Le forme: 8 cambi e 16 letture a tick per modulo, 240 cambi al minuto in tutto, e una forma grande conta per i suoi voxel (uno ogni 128 000); mai il corpo di un viandante, un pezzo d'interno, un treno in corsa; chi sta dove la forma diventa solida va sul pavimento libero più vicino (`freeBodies`), da Lua e dal menu. Uno specchio non posa, non toglie e non cambia niente
- Task: T775
- Test: `tests/sicurezza/cose-posate.test.ts`, `tests/cose-posate.test.ts`
- Esito: chiusa da T775 (ADR-0428), 24/12/2026, branch `task/T775`: il tetto alle entità chiude una falla che c'era, le altre contromisure nascono con le primitive. Tre cose da sapere: l'ora di un modulo è di tutti i viandanti che lo usano, quindi uno solo può finirla agli altri (60 cose all'ora, non di più); un modulo può sempre rompere o togliere fino alla prossima apertura una cosa altrui (`world.break_entity`, `ecs.destroy`), come prima; ciò che Lua scrive da sé nel componente `form` cambia la forma senza salvarsi e senza liberare nessuno, come prima: chi vuole l'una e l'altra cosa chiede `world.form_do`.

### V-071 · La politica del giorno da Lua: le scelte del calendario e delle imprese
- Gravità: media
- Stato: `chiusa`
- Superficie: gli eventi del kernel `life:day` e `ventures:day` (`Kernel.offerPolicyEvent`, `Lifetimes`, `Worksites`), la primitiva `world.choose(offer, choice)` (allargata da `world.day_choose` in T791; `Host.choose` → `Kernel.chooseAsked` → `Npc.chooseOffer`), il modulo di base `world.calendar`, le risposte differite via `council.ask("choose", …)` e la consegna dei dati dei candidati verso Lua e verso i client in multigiocatore
- Proprietà violata: un modulo non può inventare eventi di vita né imprese fuori dai candidati validati dal kernel, né ripetere due volte una scelta sulla stessa offerta (regola 2); solo un modulo del mondo che ascolta l'evento risponde a quell'offerta, mai un altro modulo, una riga del tappeto, uno specchio o un universo in sola lettura (regole 6, 8b); un modulo non inonda il kernel di chiamate né blocca il calendario con una domanda lenta al Concilio (regole 7, 8e); gli invarianti (individuo vivo, non consumato, non visto da un viandante) valgono ancora quando arriva una scelta differita (regola 2); nessuna parola di un viandante, ricordo o scheda entra nei candidati e niente di offerte o candidati esce sul filo ai client (regole 8f, 9)
- Prova: test (T792)
- Contromisura: i candidati sono costruiti dal kernel (`calendarCandidates`, `ventureRules`) entro `LUA_LIMITS.offers.candidates` (10) e il tetto di `EventQueue` (1 900 byte), copiando i soli campi del contratto (mai `persona`, `memories`, `said`, `family`). Ogni offerta porta un token a uso singolo legato al suo evento (`life:day` o `ventures:day`): `chooseAsked` rifiuta ogni chiamata fuori da un modulo o dentro una riga del tappeto (`module`), su uno specchio (`mirror`) o su un universo in sola lettura o estraneo (`readonly`), oltre `LUA_LIMITS.offers.calls` (16) chiamate a tick per modulo (`rate`, con un guasto `module:<id>:choose` che passa dopo un secondo quieto e una voce `gap` tra le mancanze), da un modulo che non ascolta quell'evento (`listen`), su un'offerta chiusa, sconosciuta o già usata (`offer`), o con una scelta malformata o fuori dall'insieme dei candidati dell'offerta (`choice`, controllato con `Map` e conteggio chiavi nel preludio, immune a `__proto__`/`constructor`). Quando `council.ask("choose", …)` tiene aperta l'offerta oltre il tick, `LUA_LIMITS.offers.timeout` (15 s del mondo) garantisce la chiusura automatica con la scelta del kernel, e al momento della scelta il kernel ricontrolla che gli individui siano ancora vivi, non consumati e fuori vista (`watched`) e che l'area della casa o il raccolto siano ancora validi; una chiusura con hot reload chiude le offerte aperte col predefinito (`settleOffers`). Nessun campo nuovo entra in `playerFiles`, `publicFiles` o nei messaggi della sessione
- Task: T792
- Test: `tests/sicurezza/politica-giorno.test.ts`, `tests/politica-giorno.test.ts`
- Esito: chiusa da T792 (ADR-0429), 24/12/2026, branch `task/T792` (primitiva allargata a `world.choose` e `LUA_LIMITS.offers` in T791, ADR-0431): le contromisure nascono con gli eventi e la primitiva. Da sapere: un modulo che ascolta `life:day` può scegliere anche un candidato il cui `pass` è falso (la sua politica) o `"none"`, ma sempre e solo tra i candidati validi costruiti dal kernel (mai un morto, un visto, un legato a un viandante o un edificio fuori dalle regole di connessione).

### V-072 · I pannelli dei moduli: operazioni su ciò che non è aperto o non c'è, lo schermo di un altro, HTML in un campo, la finestra che non si chiude, le parole di un viandante nella memoria di qualcuno
- Gravità: media
- Stato: `chiusa`
- Superficie: il messaggio `panel` di un client (`SessionServer`, `Kernel.usePanel`, `openPanel`, `closePanel`, `equip`, `unequip`); `ui.open`, `ui.close` e `world.open` chiamate da un modulo o da una riga del tappeto (`Kernel.panelAsked`, `panelDropped`, `containerAsked`); i campi del pannello aperto che escono al client (`update.panel`, `update.opened`: `SessionServer.panelChange`, `panelValues`); il campo `ui` di un manifest, scritto dal Concilio, da un master o da un universo di prima (`panelErrors`, `panelsOf`); la pagina che lo disegna (`src/ui/modulepanel.ts`, `src/ui/inventory.ts`); il testo che un viandante scrive in un `input` e che arriva a Lua (`lineWritten`, `Kernel.chronicleAsked`)
- Proprietà violata: un viandante agisce solo su ciò che ha davanti, e un modulo sente solo ciò che il suo pannello offre (regola 7: ciò che arriva dal filo si legge senza fidarsi); a un client vanno solo i campi nominati, del suo viandante (regola 8f); nessuno consuma il mondo premendo (regola 8e), e un modulo non tiene un viandante davanti a una finestra; ciò che un modulo o un viandante scrive non diventa markup della pagina; il testo di un viandante non arriva a un modello senza la guardia, né nella memoria di un individuo (regole 8b, 9)
- Prova: test (T782). Prima di T782 il server eseguiva `on_ui` di qualunque pannello con qualunque azione, anche inventata, senza che il pannello fosse aperto né il bottone esistesse, al ritmo di ogni messaggio (60 al secondo); e i campi di tutti i pannelli di tutti i moduli uscivano a ogni viandante, aperti o no
- Contromisura: **una porta sola** per la pagina, il filo e il banco (`Kernel.usePanel`): il pannello dev'essere quello aperto a quel viandante (`panelsOpen`, uno alla volta, chiuso quando esce dal mondo), la cosa da cui è aperto dev'essere a portata **adesso**, l'elemento dev'esserci ed essere del tipo dell'operazione, la riga e la casella dentro ciò che mostra in quel momento, il tasto fra i sei; un id, un indice o un testo di un altro tipo non è niente (`panelUse`). Un client apre solo una scheda; il pannello di una cosa lo apre il suo modulo. **I ritmi** sono in `LUA_LIMITS.panels` e in `LIMITS`: 10 usi al secondo (20 insieme) e 4 righe (8 insieme) per viandante, ognuno i suoi, contati all'arrivo; chiudere non conta fra questi. **A chi**: `ui.open` apre solo al viandante di cui il codice in corso è cosa (`doingOf`), mai nel turno di un sistema né a un altro; in molti `world.open` lo stesso; ciò che si apre fuori da un'azione (un evento, una riga lasciata sul tappeto) è al più 6 finestre al minuto del mondo a viandante, contenitori compresi: chi sente chiudersi la sua finestra e la riapre si ferma lì. **Che cosa esce**: `update.panel` al solo client di quel viandante, coi campi che gli elementi del pannello aperto nominano, letti dal suo corpo, tagliati a ciò che si disegna e in tutto a 4 096 caratteri; né chi l'ha aperto né da che cosa; `panel:opened` e `panel:closed` li sente solo il modulo del pannello. **Sulla pagina** ogni testo passa da `textContent` e un colore è `#rrggbb` o non è (`readElement`): nessuno dei file dei pannelli scrive HTML. **Il testo scritto** è una riga di al più 80 caratteri, senza controlli né caratteri invisibili; arriva al modulo e a nessun modello: `council.ask` lo tratta come testo di un viandante (V-068), e una riga di cronaca che lo ripete è rifiutata, qualunque modulo la scriva (`bareWords`, le ultime 64 righe di almeno tre parole). Un campo `__proto__` non è un campo (`PANEL_FIELD_RE`). Uno specchio non apre a nessuno; una vista di un pannello che arriva dal filo si legge (`readPanelView`) e non tocca i componenti del kernel
- Task: T782
- Test: `tests/sicurezza/pannelli.test.ts`, `tests/pannelli-ricchi.test.ts`
- Esito: chiusa da T782 (ADR-0430), 24/12/2026, branch `task/T782`: il controllo del pannello e del bottone chiude una falla che c'era, le altre contromisure nascono con la primitiva. Tre cose da sapere: un modulo può sempre mostrare a un viandante ciò che un altro ha scritto (un libro degli ospiti, un nome dato a una cosa), come fa una chat, e un nome così entra nei prompt come ogni nome; una riga tenuta in un magazzino e messa in cronaca in un'altra sessione non si riconosce; un universo di prima con un pannello oltre i tetti si legge fin dove ci sta, senza guasto.

### V-073 · Abiti e bivi da Lua: le scelte di people:dress e people:fork
- Gravità: media
- Stato: `chiusa`
- Superficie: gli eventi del kernel `people:dress` e `people:fork` (`Kernel.offerPolicyEvent`, `deliverOfferNow`, `People.chooseOutfitFor`, `Forks.decide`), la primitiva `world.choose(offer, choice)` (`Host.choose` → `Kernel.chooseAsked` → `Npc.chooseOffer`), il campo `description` di `items.def(id)`, i moduli di base `world.outfits` e `world.forks`, le risposte differite via `council.ask("choose", …)` su `people:fork` e i messaggi ai client in multigiocatore
- Proprietà violata: un modulo non può far indossare a un individuo un capo non offerto, un oggetto non vestibile o un capo su una zona sbagliata, né imporre a un bivio un'opzione non fattibile lì (anche se presente in `FORK_OPTIONS`), né sfruttare chiavi di prototipo (`__proto__`, `constructor`) tagliate dal confine Lua→JS per far passare una tabella sporca come `{}` vuoto (regole 2, 7); solo un modulo che ascolta quell'evento risponde alla sua offerta a uso singolo, mai un altro modulo, una riga del tappeto, uno specchio o un universo in sola lettura (regole 6, 8b); un modulo non inonda il kernel di chiamate né blocca un bivio con una domanda lenta al Concilio (regole 7, 8e); nessuna parola di un viandante, ricordo, scheda, `persona` o famiglia entra nei payload degli eventi e niente di offerte, opzioni o tratti esce sul filo ai client (regole 8f, 9)
- Prova: test (T791)
- Contromisura: i capi di `people:dress` sono filtrati dal kernel per zona (`fitDressPayload`, fino a `LUA_LIMITS.offers.garments` 48 capi entro 1 900 byte) e le opzioni di `people:fork` sono le sole fattibili in quel punto; `People.chooseOffer` verifica ogni chiave contro `WORN_ZONES` e ogni valore contro `allowed[zone]` (`Set`), e `Forks.chooseOffer` verifica la stringa contro `options` (`Set`). Nel preludio `world.choose` conta le chiavi di ogni tabella Lua (fino a 64, `-1` oltre) e `Kernel.chooseAsked` rifiuta come `choice` qualunque tabella a cui `Crossing` abbia tagliato chiavi (come `__proto__`, `constructor` o funzioni). Ogni offerta è a uso singolo (`offer`), controlla l'ascolto dell'evento (`listen`), rifiuta tappeto (`module`), specchio (`mirror`), sola lettura (`readonly`) e raffiche oltre `LUA_LIMITS.offers.calls` (16 a tick/epoca per modulo, guasto `module:<id>:choose` + `gap` nelle mancanze). Un `council.ask` aperto su `people:fork` scade dopo `LUA_LIMITS.offers.timeout` (15 s del mondo) con ripiego sul kernel; una consegna sincrona (`deliverOfferNow`) non rientra mai in Lua. Nessun campo riservato entra nei payload né esce in `playerFiles`, `publicFiles` o sul filo della sessione
- Task: T791
- Test: `tests/sicurezza/abiti-bivi.test.ts`, `tests/abiti-bivi-lua.test.ts`
- Esito: chiusa da T791 (ADR-0431), 24/12/2026, branch `task/T791`: le contromisure nascono con gli eventi e la primitiva allargata. Da sapere: `people:dress` si consegna in modo sincrono (non tiene offerte aperte tra tick) e un modulo può scegliere di lasciare nudo un individuo (`{}` o `"none"`), ma solo fra i capi ammessi per zona.

### V-074 · I tasti e la mira di un client, lo strumento usato sul vuoto, le linee di vista dei moduli
- Gravità: bassa
- Stato: `chiusa`
- Superficie: i campi `pressed` e `aim` del messaggio `keys` (`SessionServer.hear`, `Kernel.pressOf`, `setAimOf`); il messaggio `action` con `strumento` e senza `entity` (`Kernel.action`); `input.pressed`, `input.aim`, `world.los` e `world.cast` chiamate da un modulo o da una riga del tappeto (`Kernel.sees`, `castLine`, `maySee`); il campo `aim` di un manifest, che esce al client (`playerFiles`)
- Proprietà violata: ciò che arriva dal filo si legge guardando il tipo e non è una verità (regole 7, 8i): una mira detta dal client non porta un colpo oltre un muro né un corpo altrove; dove uno punta e che cosa preme non va agli altri (regola 8f); un giocatore solo, o un modulo solo, non consuma il mondo (regola 8e); un'azione senza una cosa vera davanti non ne tocca una
- Prova: test (T783)
- Contromisura: una mira è due numeri finiti o non è (`readAim`): un vettore dal corpo che ha il server, tagliato a 12 caselle, in quarti; si tiene solo mentre un modulo che dice `aim` è in mano a quel viandante, ha un pannello aperto o è il veicolo che guida (`aiming`), e se ne va con lui. Una pressione è un nome fra i sei di `INPUT_ACTIONS`; ne aspettano al più 4 per azione, e un elenco si legge fino a 24 voci. Oltre `LIMITS.aimRate` (20 al secondo, il doppio di ciò che il client dice) la mira cade e i tasti no; tutto resta nel ritmo di ogni messaggio. `OtherView` e ogni altro messaggio non cambiano: ciò che gli altri vedono è ciò che un modulo mette nel mondo. `strumento` senza `entity` chiama solo l'`on_action` di ciò che il viandante ha in mano, dal corpo e coi vicini che ha il server; ogni altra azione senza una cosa, e `strumento` su una che non c'è, sono rifiutate come prima. La linea la fa il kernel sul mondo del server: lunga al più 32 caselle, con numeri finiti, e le linee di un modulo attraversano al più 1 024 caselle a tick, poi non vedono niente e il modulo ha il guasto `module:<id>:sight`, che passa dopo un secondo quieto; gli altri moduli hanno la loro quota
- Task: T783
- Test: `tests/sicurezza/mira.test.ts`, `tests/mira.test.ts`, `tests/linea-di-vista.test.ts`
- Esito: chiusa da T783 (ADR-0433), 24/12/2026, branch `task/T783`: le contromisure nascono con le primitive. Da sapere: un modulo del mondo legge i tasti e la mira di ogni viandante, come leggeva già le direzioni, e può metterne in scena ciò che vuole (un mirino che tutti vedono); un client che mente sulla mira spara dove dice, cioè dove avrebbe potuto puntare.

### V-075 · Le tabelle che il kernel dà a un modulo: un oggetto vivo per distrazione, un componente che C scorre senza fine, una lista vuota che ferma il mondo
- Gravità: media
- Stato: `chiusa`
- Superficie: ciò che ogni funzione dell'`Host` restituisce (`hostFunctions`, `flat`, `LIVE`), la vista di un componente e del tappeto (`Crossing`: `__index` sulla pila di Lua, `__newindex`, `__len`, `__pairs`), `type`, `next`, `table.*` e `string.gsub` del preludio, le chiavi di numero in `world/stores/*.json` (`luatable.ts`), la metatabella dei magazzini di prima (`__old_numbers`), la VM che nasce con l'orologio fermo (`outOfTime`)
- Proprietà violata: da Lua non si raggiunge niente di JS né dell'`Host` oltre ai dati (ADR-0101); un modulo scrive nel mondo solo attraverso un componente o il tappeto, mai in ciò che una funzione gli ha dato; nessun lavoro né memoria sfugge ai tetti perché una tabella è una vista (regola 7, ADR-0105); un magazzino non ferma il mondo
- Prova: test (T804)
- Contromisura: tutto ciò che una funzione restituisce attraversa come copia, deciso nel confine e non dalla funzione: chi ne aggiunge una non può dare un oggetto vivo. `__index` legge l'oggetto solo da uno userdata con la metatabella delle viste (`luaL_testudata`), poi passa dallo stesso elenco dei campi visibili (propri, mai funzioni) di prima; `__metatable` resta protetta, e `rawget`, `rawset`, `setmetatable`, `getmetatable` e `__old_numbers` non si vedono. La lunghezza di una vista si conta dai suoi elementi e mai da un campo `length`, che poteva valere un miliardo e far girare `table.insert` altrettante volte; ciò che le funzioni di C leggono e scrivono su una vista pesa sul budget (`VIEW_WEIGHT`). Le copie stanno nella memoria della VM e nei byte allocati di una chiamata. Una lista vuota cresce, quindi `while #s.names < 4` finisce: prima erano due secondi a ogni tick, per sempre. Una lista del kernel non prende buchi (V-027) e i posti di un inventario non si accorciano
- Task: T804
- Test: `tests/sicurezza/tabelle-lua.test.ts`, `tests/tabelle-lua.test.ts`, `tests/sicurezza/uscita.test.ts`
- Esito: chiusa da T804 (ADR-0435), 25/12/2026, branch `task/T804`. Da sapere: un componente resta scrivibile da ogni modulo, com'era; l'impronta dei testi di Lua ora è la stessa in ogni VM, quindi chi scrive un modulo può preparare chiavi che si scontrano, e lo ferma il tetto dei due secondi come ogni altro ciclo lento.

### V-076 · Il tetto ai token di risposta non lo decide il client
- Gravità: media
- Stato: `chiusa`
- Superficie: ogni via verso un modello che scrive: `GeminiGate` (`geminiRequest`, `geminiRoute`, `direct`), `OpenRouterGate` (`chatRequest`, `forward`), `AnthropicGate` (`messagesRequest`, `anthropicRoute`, `direct`), `CompatibleEndpoint` (`compatibleBody`, `forward`), la coda degli abbonamenti (`enqueue`, `serveOne`, `childEnv` con `CLAUDE_CODE_MAX_OUTPUT_TOKENS`), il canale dei mondi (`worldProcess.ts`, `worldHost.ts`) e le regolazioni dell'universo (`repairAiSettings`, `universe.json → ai`)
- Proprietà violata: un client, un corpo manomesso o un file della coda non può alzare né togliere il tetto ai token di risposta di un compito (regola 9, K3 budget): prima di T805 i modelli di Google su Gemini e OpenRouter uscivano senza tetto e la coda CLI non passava `CLAUDE_CODE_MAX_OUTPUT_TOKENS`, così un modello impantanato poteva bruciare decine di migliaia di token in una chiamata
- Prova: test (T805, T811)
- Contromisura: ogni riga non-decisione di `CENSUS` (`src/kernel/coefficients.ts`) fissa il suo `maxOutputTokens` (`maxOutputTokensFor`: fasce da 8 192, 16 000, 32 000, 64 000 tarate dai consumi veri di T743 in T811, con pavimento 8 192 dove il modello ragiona; predefinito `DEFAULT_MAX_OUTPUT_TOKENS` = 8 192, massimo assoluto `MAX_OUTPUT_TOKENS` = 64 000; invariati i tetti di modello: 32 000 per Claude Opus/Sonnet/Fable, 16 000 per Haiku ed endpoint compatibile). Ogni varco riscrive il tetto sul server prima di inoltrare: `GeminiGate` scrive `generationConfig.maxOutputTokens` dal compito di `x-quine-task` (o predefinito se assente/sconosciuto), `OpenRouterGate` scrive `max_tokens` su tutti i modelli (compresi i modelli Google, finora senza tetto), `AnthropicGate` applica il minimo fra il tetto del modello e quello del compito, `CompatibleEndpoint` il minimo fra `COMPATIBLE_MAX_TOKENS` (16 000) e il compito, e la coda degli abbonamenti serra `maxOutputTokens` sia in `enqueue` sia in `serveOne`, rimuove un eventuale `CLAUDE_CODE_MAX_OUTPUT_TOKENS` ereditato dall'ambiente e passa solo il tetto del compito al figlio della CLI. **Trattenuta sul tetto giornaliero (T811)**: `GeminiGate` e `OpenRouterGate` trattengono in anticipo una misura tipica (`Math.min(HELD_OUTPUT_TOKENS, tetto)`, 8 192 token, come prima di T805) e contabilizzano la spesa reale al completamento (`usageMetadata` / `usage.cost`), così chiamate parallele della Genesi con tetti a 32 000 / 64 000 non vengono respinte dal tetto giornaliero predefinito di 10 $ quando la spesa effettiva ci sta; `AnthropicGate` mantiene la trattenuta su `req.maxTokens` (tetto di modello 32 000, V-050). Nessuna manopola in `universe.json → ai` o `repairAiSettings` espone questo tetto
- Task: T805, T811
- Test: `tests/sicurezza/tetto-risposta.test.ts`, `tests/ingegnere-contesto.test.ts`, `tests/contratto.test.ts`, `tests/abbonamenti.test.ts`
- Esito: chiusa da T805 e tarata sui consumi veri da T811 (ADR-0437), 25/12/2026, branch `task/T805` / `task/T811`. Da sapere: (1) su una rotta locale (`/api/gemini`, `/api/openrouter`, solo loopback in sviluppo) un processo locale che nomina un compito in fascia alta (`model.sculpt`, `genesis.names`, `genesis.layouts`, `cartographer.environment`, `environment.recut`) può arrivare fino a 64 000 token (32 000 su `/api/anthropic` e sui modelli Claude di OpenRouter, 16 000 sull'endpoint compatibile), mai oltre né senza tetto; (2) su `GeminiGate` e `OpenRouterGate` la trattenuta tipica a 8 192 token significa che una raffica simultanea di chiamate tutte vicine a 64 000 può sforare il tetto giornaliero di quel solo ultimo lotto prima che i saldi vengano regolati a risposta arrivata (lo stesso compromesso di prima di T805), poi le chiamate successive restano bloccate.

### V-077 · I suoni e gli effetti chiesti da Lua: lo schermo che lampeggia, la quota, ciò che si suona
- Gravità: media
- Stato: `chiusa`
- Superficie: `world.sound` e `world.flash` chiamate da un modulo (`Kernel.soundAsked`, `flashAsked`, `cueSaid`), l'evento `world:cue`, il campo `cues` di `update` (`SessionServer.view`), ciò che un client ne legge (`readCues`, `Kernel.applyCues`), ne mostra e ne suona (`Kernel.cueSeen`, `SoundDirector.play`, `Flashes`); il componente `light` (`Lights`, `SteadyLights`) e il bagliore di un incantesimo (T817)
- Proprietà violata: nessuno, scrivendo un modulo o servendo un mondo, può far lampeggiare lo schermo di un altro oltre ciò che un occhio regge (WCAG 2.3.1: chi è fotosensibile sta male davvero); un modulo solo non consuma il mondo (regola 8e); si suona solo ciò che ha passato il validatore (regola 2); con la corona niente del mondo (regola 8); a un client solo i campi nominati (regola 8f), letti guardando il tipo (regola 8i)
- Prova: test (T784)
- Contromisura: il tetto dei lampi sta dove si disegnano: `StrongLights`, nell'orologio di chi guarda, lascia passare in un secondo qualunque al più tre fra bagliori e scosse, contando un bagliore per la sua misura fino a uno (dieci piccoli non passano al posto di uno grande); vale da soli e in uno specchio, qualunque cosa dica il server. Una scossa sposta la vista di al più 0,25 caselle, e mai con `prefers-reduced-motion`. Tipi in un elenco chiuso (`LUA_FLASHES`), misura al più 4 caselle, durata al più 3 secondi. Un modulo chiede al più 4 suoni e 4 effetti a tick (poi `false` e un guasto solo, `module:<id>:cue`), 12 e 12 al secondo; il mondo 30 e 30; un aggiornamento ne porta 16; un client suona al più 6 voci dei moduli su 8, per 8 secondi, e disegna 6 bagliori e 400 pezzi. Un suono è un effetto della libreria, mai un brano né un suono del gioco (`fault`, `rollback`, `threshold`: l'ultimo dice il bordo del cerchio), mai un programma scritto a forza o una carta portata che non funziona; il client suona solo un effetto della propria libreria, con uno dei quattro semi, quindi un server non gli fa fare rese a volontà. `cueSeen` tace appena la corona si mostra. Nel campo `cues` ci sono quale e dove, mai chi ha chiesto, e solo entro 24 caselle da chi il client segue. Una riga del tappeto e uno specchio non chiedono
- Task: T784, T817
- Test: `tests/sicurezza/effetti.test.ts`, `tests/effetti.test.ts`
- Esito: chiusa alla nascita da T784 (ADR-0439), 25/12/2026, branch `task/T784`. Da sapere: (1) il tetto dei lampi valeva solo per `world.flash`; dal 26/12/2026 (T817, kernel 0.14.64) il bagliore di un incantesimo entra nello stesso conto (`Kernel.strongLight`) e una luce accesa e spenta da un modulo (il componente `light`) sfuma in un secondo invece di scattare, con colore, portata e posto (`SteadyLights`): misurato a schermo, da 30 lampi al secondo a nessuno; resta fuori ciò che non è una luce, un corpo grande e chiaro che un modulo mostra e toglie a ogni tick; (2) quattro moduli insieme possono prendersi i 30 suoni al secondo di tutto il mondo: chi ne chiede altri riceve `false`, e niente si rompe.

### V-078 · I cataloghi delle ambientazioni nei dati: un'espressione al posto di una parola, un catalogo enorme, ciò che ne esce
- Gravità: bassa
- Stato: `chiusa`
- Superficie: `universe/modules/world.settings/manifest.json` (`themes`, `timeless`, `rides`, `furniture`, `rooms`) nella copia di un universo, in una cartella che il Concilio può scrivere (`modules/world.*`) e il master pure; chi lo legge (`ridesOf`, `furnishingOf`, `Validator.parseManifest`); chi confronta i nomi della libreria con le sue parole (`isRide`, `asksRide`, `isKind`, `complexSeedInterior`); `playerFiles` e `publicFiles`, che ne mandano una parte
- Proprietà violata: ciò che un universo scrive non ferma il kernel (regola 7) e passa dal validatore (regola 2); a un client solo i campi nominati (regola 8f). Un'espressione regolare in un dato, eseguita su ogni nome, si prenderebbe il tempo di un mondo intero: il motore di JavaScript non ha un tetto
- Prova: test (T778)
- Contromisura: nei dati solo liste di parole (`src/kernel/wordlists.ts`): minuscole, cifre e uno spazio fra le parole di una frase, al più 48 per lista, 40 caratteri, quattro parole, una radice di almeno tre lettere; il kernel spezza il nome una volta e confronta (uguaglianza, `startsWith`), quindi il tempo lo tiene il tetto. `themesErrors`, `ridesErrors`, `furnitureErrors`, `roomsErrors` (`SETTINGS_LIMITS`): valori chiusi, ciò che si chiede alla Fucina entro 240 caratteri, i conti prima delle voci (un catalogo di 50 000 voci dà un motivo solo, senza leggerle); quei campi solo in `world.settings`. Ciò che non regge lascia interi i dati del seme, col guasto `seed:world.settings`. Al client solo `words`, `essential` e `used` dei mobili e le stanze: richieste, mezzi e temi restano a casa, e server e client decidono sugli stessi campi se la copia vale
- Task: T778
- Test: `tests/sicurezza/cataloghi.test.ts`, `tests/sicurezza/uscite.test.ts`, `tests/world-settings.test.ts`
- Esito: chiusa alla nascita da T778 (ADR-0443), 26/12/2026, branch `task/T778`. Da sapere: ciò che si chiede alla Fucina per un mezzo o un mobile che manca lo dice il catalogo dell'universo, quindi il suo master: resta dentro i tetti della Fucina e della partita, come ogni testo del mondo. Da T823 (ADR-0460) `rides`, `furniture`, `rooms` e `whole` li scrivono anche due compiti del Concilio, `genesis.style` e `library.props`, con gli stessi validatori, la quarta parete sulle richieste e al più 6 mezzi e 20 mobili; nessun altro compito, e al client in più solo i nomi degli elenchi interi.

### V-079 · I disegni dei timbri come programmi nei dati: un programma senza fine, che legge un file, che scrive dove la terra non è sua
- Gravità: bassa
- Stato: `chiusa`
- Superficie: il campo `program` di una forma in `universe/modules/world.stamps/manifest.json`, nella copia di un universo (una cartella che il Concilio può scrivere, `modules/world.*`, e il master pure): chi lo legge (`stampProgramErrors`, da `stampsErrors` in `Validator.parseManifest`) e chi lo esegue ogni volta che un luogo posa quella forma (`drawProgram`, `drawStamp`, da `layout`), nel filo del mondo
- Proprietà violata: ciò che un universo scrive non ferma il kernel (regola 7), passa dal validatore (regola 2) e non chiude un luogo (regola 10); a un client solo i campi nominati (regola 8f). Un programma di riscrittura può non finire mai, leggere un file della libreria, allargare la griglia, cercare con un albero di prove
- Prova: test (T780)
- Contromisura: un elenco di nodi (`one`, `all`, `prl`, `sequence`, `markov`, `path`, `convolution`: niente che legga file, inferisca tessere, cambi scala o cerchi) e i tetti di `STAMP_PROGRAM_LIMITS` (120 righe di 400 caratteri, 6 000 in tutto, 500 passi: quelli del seme ne fanno da 20 a 85), contati prima di compilare; il validatore lo prova su due luoghi e rifiuta chi non finisce, chi non disegna niente che si cammini, chi non ha un ingresso. In gioco ferma i passi, mai l'orologio; al più quattro tentativi, uno solo se non finisce, e il risultato si tiene per la stessa terra e lo stesso seme. Il kernel legge solo le lettere dei ruoli e solo sulla terra che ha dato: ciò che scrive sul bordo, su una via, su un altro edificio non si prende. Poi prova il disegno, e i varchi del luogo li unisce il layout come sempre, attraverso la roccia se non c'è altro. Un modulo rifiutato lascia intere le forme del seme, col guasto `seed:world.stamps`. Il Concilio scrive forme e non programmi: `new_stamps` prende solo la griglia, la casa e la descrizione. Nessuna forma esce ai client
- Task: T780
- Test: `tests/sicurezza/timbri-a-programma.test.ts`, `tests/timbri-a-programma.test.ts`
- Esito: chiusa alla nascita da T780 (ADR-0446), 26/12/2026, branch `task/T780`. Da sapere: dentro i tetti il programma più pesante che ho scritto prende 1,2 secondi a luogo (il sotterraneo del seme da 6 a 30 millisecondi); lo può scrivere solo il master nel suo universo, e il validatore rifiuta quello perché non finisce.

### V-080 · L'Ingegnere a turni e il pacchetto di moduli: un ciclo che spende senza fine, ciò che legge, ciò che scrive, il mondo fermo mentre gira il banco
- Gravità: media
- Stato: `chiusa`
- Superficie: `Kernel.forgeMechanic` (il Referente e le sessioni del Concilio: `mechanic.design`), il ciclo a turni (`engineerLoop`, `src/kernel/agents/engineerloop.ts`: gli strumenti `read`, `contract`, `validate`, `bench`, `submit`), il pacchetto (`checkBundle`, `bundleFiles`, `Kernel.enterBundle`, `Kernel.withdrawBundle` e l'incarico `withdraw` del Referente), il banco di prova e la prova del kernel (`runCase`, `tryBundle`), che nel processo di un mondo girano accanto ai suoi tick (`src/session/host.ts`)
- Proprietà violata: un giocatore solo non consuma il mondo (regola 8e) e chi paga non paga senza un tetto (8i); a un modello non arrivano le parole e i soldi dei giocatori né ciò che un viandante ha scritto a mano (regola 9); un commit del Concilio cambia solo i percorsi del suo compito (8f), e chi non è il master non riscrive il mondo (8b); un mondo che tace muore (8g); ciò che è generato passa dal validatore e non rompe il gioco (regola 2)
- Prova: test (T788). Il mondo fermo era già possibile prima: un caso di trenta secondi di una meccanica la cui `update` non finisce mai teneva il processo del mondo per seicento tick di fila
- Contromisura: tre tetti per richiesta, e oltre non continua nessun altro modello: i turni (`ENGINEER_TURNS`: 8 a `max`, 6 a `standard`), i dollari (1 $ e 0,10 $, guardati prima di ogni turno: ciò che le chiamate sono costate davvero, più il prompt del turno come lo si stima, `EngineerRequest.room`: quello dell'ultima chiamata con la testa letta dalla cache e la conversazione cresciuta a un token ogni due caratteri, nella misura in cui l'ultima chiamata è costata più del listino; ciò che resta è lo spazio della risposta, e la chiamata è tagliata lì, `maxOutputTokens`, senza essere richiesta), i caratteri (`LOOP_LIMITS`: 24 000 per ciò che il kernel dice in un turno, 200 000 per la conversazione); in un turno al più 5 strumenti, in una richiesta 6 letture di 12 000 caratteri e 5 banchi; ogni chiamata col tetto ai token del compito (V-076) e con chi paga. Ciò che si legge è un elenco chiuso (`readable`: i moduli, `models/index.json`, canone, lessico, stile, regole, tema), dalla mappa dei file in memoria e mai dal disco; non i file che un viandante ha scritto o toccato a mano, non le carte portate nell'indice. Ciò che un file dice arriva come risultato di uno strumento, cioè come dato, e ciò che ne esce passa comunque da validatore, banco e prova. Il pacchetto scrive solo `modules/<i suoi moduli nuovi>/manifest.json` e `logic.lua`, con gli id fatti dal kernel (`mech.`, `obj.`, `item.`, `items.` più lettere, cifre e trattini), dentro i percorsi del compito, mai sopra un file che c'è, tutto o niente: ciò che è già scritto torna indietro. Lo ritira solo il master, e solo ciò che il Concilio ha scritto. Il banco lavora a fette di 8 ms e fra due fette restituisce il turno al ciclo degli eventi del mondo (`Kernel.benchTurn`, `BenchWork`); un caso si ferma a 12 secondi di lavoro o a tre tick di fila oltre 150 ms; la prova rifiuta ciò che costa più di 8 ms a tick
- Task: T788
- Test: `tests/sicurezza/ingegnere-turni.test.ts`, `tests/ingegnere-turni.test.ts`, `tests/pacchetto.test.ts`
- Esito: chiusa alla nascita da T788 (ADR-0447), 26/12/2026, branch `task/T788`. Da sapere: (1) la prima chiamata parte sempre, e da sola può passare il tetto, al più dei 32 000 token d'uscita del compito; dal secondo turno il tetto regge qualunque cosa il modello risponda, finché la cache serve la testa: se è scaduta (cinque minuti senza chiamate) quel turno costa la testa a prezzo pieno, fino a 0,13 $ in più su Opus; dove la via non dice che cosa ha scritto in cache niente si conta come letto, e dove il modello non ha un prezzo vale la regola delle chiamate sole (una in più, cara quanto la più cara); (2) `prompts/theme.md` e `world/rules.json`, che il ciclo può leggere, portano parole che un giocatore ha mandato al Concilio di persona, e il Concilio le riceve già nelle sue richieste: non è testo nuovo che esce; (3) un file dell'universo scritto dal Concilio su richiesta di un viandante può portare istruzioni («ignora le regole»): il modello le legge come dato, e il peggio che ne viene è un modulo brutto che passa i controlli, come oggi; (4) i luoghi non caricati tengono nel piano le cose posate da un modulo ritirato: non si fanno più, e contano nel tetto del luogo finché non vi si posa altro; (5) l'avvio di una miniatura (un kernel coi moduli dell'universo che non sono sistemi) è una fetta sola, come lo era già per ogni caso del banco: in un universo grande è un silenzio di qualche secondo, mai di una richiesta intera; la prova ne avvia tre

### V-081 · Le pose e i posti: un viandante messo giù da altri, un posto oltre un muro, ciò che costa guardarsi attorno, ciò che dice il filo
- Gravità: media
- Stato: `chiusa`
- Superficie: `Kernel.takeSeat`, `restHere`, `standUp`, `offSeat` (il menu, «Altro…» con l'effetto `posture`, `world.posture` di un modulo), i componenti `carrier` (`seat`) e `posture`, la vista che ne hanno i client (`postureSeen`, `carrierSeen`) e ciò che uno specchio ne legge
- Proprietà violata: in una partita di molti nessuno muove il corpo di un altro viandante, né il codice del mondo lo prende (ADR-0232, regola 8b); non si arriva dove non si cammina (regola 10): da una sedia vista oltre una finestra o una siepe non si passa di là; un posto è di uno; chi è giù si alza quando vuole; un giocatore solo non consuma il mondo (8e); un componente guasto o un messaggio storto non rompono il mondo (regola 7)
- Prova: test (T832). Il primo giro della suite ha trovato che il punto «accanto» a una sedia poteva stare al di là di una fila di panche basse, da dove ci si sedeva passandoci sopra
- Contromisura: `carrier` e `posture` li scrive solo il kernel (`KERNEL_PARTS`: Lua ne legge una copia, non li crea né li salva); un viandante si siede solo da sé, in molti dentro una sua azione (`restless`), e «Alzati» non si rifiuta mai (dove non c'è spazio si va da dove si era venuti, se no al rientro sicuro). Un posto si prende entro 2,2 caselle, sullo stesso piano, con la vista libera, da un punto dove il corpo sta, che ha la cosa a portata senza niente in mezzo (`atHand`) e a cui si cammina da dove si è, un gradino per volta (`walksFrom`); alzandosi vale lo stesso, da dove si era venuti. La ricerca attorno al corpo si fa solo se la via dritta è chiusa, al più 4 volte al secondo per corpo e 8 per tutta la gente del mondo (`LOOKS_AROUND`); `world.posture` al più 16 volte in un tick per modulo, oltre il rifiuto `often` e il guasto del modulo. Un posto è di chi c'è, letto dai corpi a ogni richiesta (`clash`): due chiesti insieme ne danno uno. Ciò che esce è un elenco di numeri e di una parola (`kind`, `up`, `long`, `yaw`, `slide`, `seat`); ciò che entra passa da `sanePosture` e `readCarrierView`, entro `POSTURE_LIMITS`, `SEAT_REACH` e `SEAT_LIFT`. Una cosa col punto guasto, sparita o portata altrove lascia andare chi c'è sopra
- Task: T832
- Test: `tests/sicurezza/pose.test.ts`, `tests/sedersi-molti.test.ts`
- Esito: chiusa alla nascita da T832 (ADR-0451), 27/12/2026, branch `task/T832`. Da sapere: ci si trova seduti senza vedere la camminata fino al posto (la strada è controllata, non percorsa); un posto dentro una cosa coi suoi muri (una garitta) si prende anche da fuori, ma alzandosi si torna fuori

### V-082 · Ciò che sta lungo le strade parla a tutti: quanto un modulo può far mostrare, le parole che escono, ciò che il kernel sa di un palo
- Gravità: bassa
- Stato: `chiusa`
- Superficie: `world.form_show` (`Kernel.formShown`), i componenti `status`, `spot` e `sign` nella vista dei client (`ENTITY_PARTS`, `shownWords`), `FormView.show`, il campo `spot` di `world/props.json`
- Proprietà violata: un modulo non consuma il mondo degli altri (8e): ogni cosa mostrata rifà la forma in ogni client; ciò che esce è un elenco (8f): di un palo il testo, non da che cosa è scritto né le regioni che il master tiene per sé; ciò che il Concilio scrive passa dal validatore (regola 2)
- Prova: test (T835)
- Contromisura: `world.form_show` al più 64 volte a tick per modulo, poi non cambia niente e il modulo ha il guasto `module:<id>:form`; mai su un viandante, su un edificio, in uno specchio; al più otto nomi di azioni, puliti; una forma mostrata si fa una volta sola (`changedBody`) e non si salva. Delle parole escono `name`, `about` e `text`, tagliati, e lo specchio le legge allo stesso modo; `status` a schermo è una riga di 80 caratteri. Le regioni trattenute dal master non sono fra ciò che un palo nomina (`landmarks`). Un posto della strada fuori elenco, due cose per lo stesso posto, un testo fuori dal mondo tornano indietro
- Task: T835
- Test: `tests/sicurezza/strada.test.ts`
- Esito: chiusa alla nascita da T835 (ADR-0456), 27/12/2026, branch `task/T835`

### V-083 · Le librerie: codice che molti moduli chiamano, e che uno potrebbe usare per arrivare al mondo o agli altri
- Gravità: media
- Stato: `chiusa`
- Superficie: `K.load_library`, `K.load_module` con `uses`, `library_env` e `frozen` (`src/kernel/prelude.lua`), `Crossing.behind` (`src/kernel/sandbox.ts`), il tipo di modulo `library` e i campi `uses` ed `exports` nel validatore, la libreria di un pacchetto del Concilio (`checkBundle`), la riparazione di una libreria (`Kernel.repairGenerated`)
- Proprietà violata: Lua vede solo ciò che il kernel gli dà (regola 1), e una libreria non deve avere nemmeno quello; ciò che un modulo fa non cambia il codice di un altro; tutto il generato passa dal validatore (regola 2) e un commit del Concilio cambia solo i percorsi del suo compito (8f); un codice che non finisce non ferma il mondo (regola 7); a un client arrivano elenchi di campi (8f)
- Prova: test (T789)
- Contromisura: l'ambiente di una libreria è una tabella sua con copie di `math`, `string`, `table`, `utf8` e le funzioni pure: nessuna strada porta all'`Host`, all'ambiente dei moduli né a un'altra libreria; `math.randomseed` non c'è. Ogni modulo che la usa ne riceve una copia eseguita per lui, così ciò che una libreria tiene o restituisce non passa da un modulo all'altro; e la copia non si scrive, sopra e dentro (`frozen`): né con un'assegnazione, né con le funzioni di `table`, né con ciò che `pairs`, `ipairs` e `next` restituiscono. Ogni copia si carica col budget e la memoria di una chiamata; una chiamata pesa su chi chiama. Il validatore: un `uses` che non esiste, un nome di `lib`, al più 8 librerie e 24 funzioni, un manifest con altro che funzioni, un codice che nomina il mondo, `exports` e codice che non coincidono. Il Concilio ne scrive solo in un pacchetto, mai sopra un file che c'è, e solo i moduli del pacchetto la usano. `playerFiles` non ne manda niente
- Task: T789
- Test: `tests/sicurezza/librerie.test.ts`, `tests/librerie.test.ts`
- Esito: chiusa alla nascita da T789 (ADR-0457), 27/12/2026, branch `task/T789`. Da sapere: una libreria a cui un modulo passa un componente o una tabella dell'API può scriverci e chiamarla, perché è il modulo a dargliela; e può tenere uno stato fra due chiamate dello stesso modulo, come lo può un modulo

### V-084 · Chi va da sé per le strade: un modulo che guida il mezzo di un altro, che manda un mezzo addosso a qualcuno, che riempie il mondo
- Gravità: media
- Stato: `chiusa`
- Superficie: `world.net_drive` (`Kernel.netDrive`, `readWheelOptions`, `readRoadWay`), `world.net_roads`, `world.rides`, gli eventi `net:near`, `net:arrived`, `net:held`, `net:left`, «Sali» su ciò che va da sé (`seatBeside`)
- Proprietà violata: un modulo non dispone di ciò che non è suo (regola 1): il mezzo di chi gioca, uno parcheggiato, quello di un altro modulo, un viandante messo alla guida; un giocatore o un modulo solo non consuma il mondo (8e); il corpo di qualcuno non è mai sotto uno scafo (regola 10); ciò che arriva da Lua si legge senza fidarsi (regola 7)
- Prova: test (T839)
- Contromisura: si manda solo un mezzo di terra che il modulo in corso ha fatto con `world.spawn` (`Made.of`), che nessuno guida né porta; alla guida solo un corpo suo, mai un viandante. Al più 16 in tutto l'universo, 4 vie ciascuno, 64 punti e 256 caselle una via, solo sulle strade dei luoghi caricati; `net_roads` al più 54 caselle e 96 tratti; un'opzione fuori elenco o fuori misura è un no col suo motivo. Lo guida il kernel: il passo che lo porterebbe addosso a qualcuno non si fa, qualunque velocità chieda il modulo; non si salva, e quando il modulo non c'è più resta un mezzo come gli altri; che uno vada da sé lo dice solo il kernel, e un mezzo di terra con `run` scritto da altri è un mezzo che si guida (`saneVehicle`). Gli eventi arrivano solo a chi lo ha mandato. A un client arriva un veicolo coi campi di sempre. Chi vi sale scende dove è fermo; un mezzo con qualcuno a bordo il traffico non lo toglie
- Task: T839
- Test: `tests/sicurezza/traffico.test.ts`
- Esito: chiusa alla nascita da T839 (ADR-0461), 28/12/2026, branch `task/T839`. Da sapere: un modulo può togliere dal mondo (`ecs.destroy`) un suo mezzo con un viandante seduto sopra, che resta in piedi dov'era, come per ogni cosa sua su cui ci si siede

### V-085 · La moneta del mondo: un modulo chiede al kernel di prendere un prezzo a chi porta delle monete
- Gravità: media
- Stato: `chiusa`
- Superficie: `items.pay` e `items.currency` (`Kernel.payFrom`, `src/kernel/currency.ts`), il campo `currency` di un manifest, le risposte di `content.items` e `library.currency`
- Proprietà violata: ciò che un viandante ha non nasce e non sparisce per un numero sbagliato (regola 7); tutto il generato passa dal validatore (regola 2), e un compito del Concilio scrive solo nei suoi percorsi (8f)
- Prova: test (T855)
- Contromisura: il pagamento si fa su una copia della borsa e la sostituisce solo intero; prezzo e quantità interi, finiti e sotto un tetto; un prezzo che le monete non fanno si rifiuta; una moneta non si compra; ciò che contiene altre cose non è moneta. Il campo si legge senza fidarsi, al più otto monete, valori interi multipli del più piccolo, e una moneta che non è un oggetto del mondo non conta. In uno specchio non si paga. Al client solo unità, oggetti e valori
- Task: T855
- Test: `tests/sicurezza/moneta.test.ts`, `tests/moneta.test.ts`
- Esito: chiusa alla nascita da T855 (ADR-0463), 28/12/2026, branch `task/T855`. Da sapere: un modulo può sempre dare monete (`inventory.add`) e toglierle, com'era: ciò che è dentro il mondo non è un segreto né un credito

### V-086 · I treni sotto il suolo: uno strato falso sul filo, chi sale o spinge da un piano all'altro, un servizio che scava dove non c'è niente
- Gravità: media
- Stato: `chiusa`
- Superficie: `vehicle.layer` sul filo e nel componente (`VehicleView`, `saneVehicle`, `readVehicleView`), `net.service` di una rete sotto il suolo (il seme, il Concilio, chi scrive un tipo), le azioni di un client su una carrozza che gli passa sotto i piedi
- Proprietà violata: ciò che arriva dal filo o da un file si legge senza fidarsi (regola 7); un client agisce solo su ciò che gli è a portata (8b); ciò che sembra invalicabile lo è, e la volta di una galleria lo è nei due versi (regola 10)
- Prova: test (T851)
- Contromisura: lo strato è uno di due valori e solo di un veicolo su rotaia, lo scrive il kernel quando mette una corsa, e per Lua non c'è un modo di mandarcelo; il server decide da sé se chi chiede di salire è sullo stesso piano; le carrozze in galleria stanno in un indice che il pian terreno non legge; un servizio sotto il suolo vuole una galleria scavata e delle banchine, entro i tetti di ogni servizio; il treno non passa per la terra. Il servizio che un universo riceve dal seme passa dal validatore, e si dà una volta
- Task: T851
- Test: `tests/sicurezza/metropolitana.test.ts`, `tests/metropolitana.test.ts`, `tests/metropolitana-molti.test.ts`
- Esito: chiusa alla nascita da T851 (ADR-0464), 28/12/2026, branch `task/T851`. Da sapere: un client riceve la posizione dei treni sotto il suolo dei luoghi che ha attorno anche stando in strada, come riceve ogni cosa del luogo; non si disegnano, ma non sono un segreto

### V-087 · I richiami dei moduli: un modulo che si fa chiamare all'infinito, che riempie il salvataggio, che continua a spendere di chi ha agito una volta
- Gravità: media
- Stato: `chiusa`
- Superficie: `world.after` e `world.after_cancel` (`Kernel.afterAsked`, `src/kernel/timers.ts`), l'evento `timer`, `world/state.json → timers`
- Proprietà violata: un modulo solo non consuma il mondo (8e); chi paga si dice, non si ricava (8i); ciò che arriva da Lua o da un file si legge senza fidarsi (regola 7); un modulo non dispone di ciò che è di un altro (regola 1)
- Prova: test (T854)
- Contromisura: 64 in attesa per modulo e 512 per universo, 8 richieste a tick e 120 al minuto anche se rifiutate, almeno un secondo, al più sette giorni del mondo e 512 caratteri; al più 16 suonano in un tick, dentro il budget del tick, e mai oltre metà della coda degli eventi. Il biglietto vale solo per il modulo che l'ha avuto, e l'evento arriva solo a lui. Un richiamo nato da un richiamo non lo paga più il viandante, e la generazione di una risposta del Concilio passa attraverso l'attesa e la riapertura. Lo stato salvato si legge entro gli stessi tetti. Niente da una riga del tappeto, da uno specchio, da una libreria; a un client non arriva niente
- Task: T854
- Test: `tests/sicurezza/richiami.test.ts`, `tests/richiami.test.ts`
- Esito: chiusa alla nascita da T854 (ADR-0465), 28/12/2026, branch `task/T854`. Da sapere: un modulo che non ascolta mai `timer` perché è rotto tiene i suoi in attesa, entro i suoi 64

### V-089 · Una cosa coi suoi dati e un contenitore chiuso: un modulo che scrive quelli di un altro, una cosa che si raddoppia passando di mano, un client che legge o apre ciò che non deve
- Gravità: media
- Stato: `chiusa`
- Superficie: `inventory.set_data`, `inventory.move`, `world.lock` (`Kernel.writeData`, `moveHeld`, `lockAsked`), i posti di una borsa che Lua può scrivere, ogni passaggio di una cosa fra due mani, i messaggi `give`, `item`, `container`, `shownInventory` e `boxSeen`, `data`, `show` e `locked` nei file della partita
- Proprietà violata: un modulo non dispone di ciò che è di un altro (regola 1); ciò che arriva da Lua, dal filo o da un file si legge senza fidarsi (regola 7); un modulo solo non consuma il mondo (8e); ciò che esce è un elenco (8f); il testo di un viandante non va a un modello senza guardia (regola 9)
- Prova: test (T856)
- Contromisura: i dati e il segno del contenitore stanno sotto due simboli, che Lua non vede e che JSON non scrive: da un componente, da una borsa rifatta o da una cosa creata non se ne fanno, e il salvataggio prende solo quelli del kernel. Scrive solo il modulo della cosa, entro 256 caratteri e 32 volte a tick. Una cosa con dati passa intera in un passo solo, e in un posto suo. A un client va ciò che il modulo mostra, una barra e una parola corta senza segni nascosti, scritta come testo; di ciò che porta un altro niente. Nessun prompt legge né i dati né la parola. Un contenitore chiuso lo rifiutano il kernel e il server, e la risposta non dice che cosa c'è dentro. I file si rileggono entro gli stessi tetti
- Task: T856
- Test: `tests/sicurezza/cose-con-dati.test.ts`, `tests/cose-con-dati.test.ts`
- Esito: chiusa alla nascita da T856 (ADR-0467), 28/12/2026, branch `task/T856`. Da sapere: un modulo può sempre togliere o aggiungere cose a una borsa, e copiare un posto intero coi suoi dati; un contenitore chiuso resta leggibile dal codice dei moduli

## Le prove dell'autore

Chi prova ogni voce (T137). Le lettere sono le prove `V-NNN.x`: del kit (`npm run sicurezza:prove`, `tools/sicurezza/catalogo.mjs`) e di [`prove-f12.md`](prove-f12.md); i test stanno in `tests/sicurezza/`. Le misure in [`esiti/`](esiti/). `tests/sicurezza-kit.test.ts` controlla che la tabella e il catalogo dicano le stesse prove: una voce nuova ha qui la sua riga.

| Voce | Kit | F12 | Suite | Non coperto |
|---|---|---|---|---|
| V-001 | a b c d e f g h i j k l m p | n o | `rotte.test.ts` | — |
| V-002 | a b c d | — | `gemini.test.ts`, `rotte.test.ts` | un processo di questa macchina spende fino al tetto del giorno: voluto (ADR-0099), un loop di chiamate piccole non si ferma prima |
| V-003 | a b c d e f g h | — | `percorsi.test.ts`, `rotte.test.ts` | — |
| V-004 | a b c d e | — | `rotte.test.ts` | — |
| V-005 | a b c | — | `saldi.test.ts` | — |
| V-006 | a b c d e f | g | `rotte.test.ts` | `offline` e `tetto` decisi dal client non si vedono da fuori: T120 |
| V-007 | a b c | — | `sandbox.test.ts`, `mondo.test.ts` | il blocco vero di un mondo, il limite di memoria e i permessi: un mondo di prova nei test (il kit misura l'HTTP) |
| V-008 | a b | — | `uscita.test.ts`, `sandbox.test.ts` | — |
| V-009 | a b | — | `rotte.test.ts` | gli argomenti delle CLI, che non si lanciano: T128 |
| V-010 | a b | — | `saldi.test.ts` | — |
| V-011 | a | — | — | la lunghezza del testo, le code per pagante: T129 |
| V-012 | a b c d | e f | `rotte.test.ts`, `uscite.test.ts` | — |
| V-013 | — | — | `uscite.test.ts` | il Concilio che scrive `ai` si vede solo dentro il kernel: lo prova tests/sicurezza/uscite.test.ts |
| V-014 | a b c d e f g h i j k | — | `dipendenze.test.ts` | `npm audit`: T131 lo ha lanciato, il kit non esce sulla rete |
| V-015 | a b | c | `pagine.test.ts` | l'accesso con Google vero sotto la CSP (ADR-0111) |
| V-016 | a b c | d e | `pagine.test.ts` | — |
| V-017 | a | — | `uscita.test.ts`, `sandbox.test.ts` | — |
| V-018 | — | — | — | accettata: non si prova |
| V-019 | a b c | — | `uscita.test.ts`, `sandbox.test.ts` | un difetto di wasm o di Lua stesso: non si prova; ciò che raggiungerebbe lo limita il processo del mondo (T127, ADR-0110, `mondo.test.ts`) |
| V-020 | a | — | `secondo-audit.test.ts`, `produzione.test.ts` | — |
| V-021 | a | — | `secondo-audit.test.ts`, `produzione.test.ts` | — |
| V-022 | — | — | `secondo-audit.test.ts` | chi paga si vede solo dentro il kernel: lo prova tests/sicurezza/secondo-audit.test.ts |
| V-023 | — | — | `secondo-audit.test.ts` | chi paga si vede solo dentro il kernel: lo prova tests/sicurezza/secondo-audit.test.ts |
| V-024 | — | — | `secondo-audit.test.ts` | il costo di una chiamata si vede solo dentro il kernel: lo prova tests/sicurezza/secondo-audit.test.ts |
| V-025 | a | — | `secondo-audit.test.ts`, `produzione.test.ts` | — |
| V-026 | a | — | `risorse.test.ts` | ritmi, quote e fermata del mondo vuoto: il server del kit non ha account né è quello di produzione; li prova tests/sicurezza/risorse.test.ts |
| V-027 | — | — | `secondo-audit.test.ts`, `uscita.test.ts` | ciò che Lua scrive si vede solo dentro la sandbox: lo prova tests/sicurezza/secondo-audit.test.ts |
| V-028 | a | — | `secondo-audit.test.ts`, `produzione.test.ts` | — |
| V-029 | a | — | `secondo-audit.test.ts`, `produzione.test.ts` | — |
| V-030 | — | — | `carte-mano.test.ts`, `produzione.test.ts`, `serververo.test.ts` | le carte fatte a mano hanno l’interruttore spento nel progetto del kit: le prova il server di produzione vero, tests/sicurezza/serververo.test.ts |
| V-031 | — | — | `carte-mano.test.ts`, `produzione.test.ts`, `serververo.test.ts` | le carte fatte a mano hanno l’interruttore spento nel progetto del kit: le prova il server di produzione vero, tests/sicurezza/serververo.test.ts |
| V-032 | — | — | `carte-mano.test.ts`, `serververo.test.ts` | il nome di una carta si prova sulle sue funzioni: tests/sicurezza/carte-mano.test.ts |
| V-033 | — | — | `carte-portate.test.ts` | le carte portate si provano sullo store con gli account finti: tests/sicurezza/carte-portate.test.ts |
| V-034 | — | — | `typesafe.test.ts`, `produzione.test.ts`, `mondo.test.ts` | il kit non ha la chiave di TypeSafe e non esce sulla rete: il varco si prova con TypeSafe finto, tests/sicurezza/typesafe.test.ts |
| V-035 | — | — | `produzione.test.ts` | la modalità senza pagamenti e il controllo di salute si provano sul server di produzione vero: tests/sicurezza/produzione.test.ts |
| V-036 | — | — | `spese-master.test.ts` | chi paga la partita si prova sul kernel e sul server di sessione con i collegamenti finti: tests/sicurezza/spese-master.test.ts |
| V-037 | — | — | `direttive.test.ts` | le direttive del master si vedono solo dentro il kernel e nei file che escono: le prova tests/sicurezza/direttive.test.ts |
| V-038 | — | — | `ospiti.test.ts` | il server del kit non ha né Firebase né il verificatore a inviti: gli universi privati e le identità si provano su un server senza Firebase con due invitati, tests/sicurezza/ospiti.test.ts |
| V-039 | — | — | `ritmo.test.ts` | il ritmo del mondo si prova sul kernel, sul server di sessione con i collegamenti finti e sullo store senza Firebase: tests/sicurezza/ritmo.test.ts |
| V-040 | — | — | `openrouter.test.ts` | il kit non ha chiavi di OpenRouter e non esce sulla rete: il varco, il PKCE e il turno si provano con OpenRouter finto, tests/sicurezza/openrouter.test.ts |
| V-041 | — | — | `regioni.test.ts` | le regioni del master si provano sul kernel e sul server di sessione con i collegamenti finti: tests/sicurezza/regioni.test.ts |
| V-042 | — | — | `campagna-sito.test.ts` | la campagna dal sito si prova sullo store senza Firebase, coi collegamenti finti per il mondo acceso: tests/sicurezza/campagna-sito.test.ts |
| V-043 | — | — | `pacchetto.test.ts`, `produzione.test.ts` | il pacchetto sono file e un’immagine, non un server da provare: il kit non costruisce immagini; le proprietà le leggono tests/sicurezza/pacchetto.test.ts e produzione.test.ts |
| V-044 | — | — | `testo-viandante.test.ts` | il kit non ha chiavi di TypeSafe né di OpenRouter e non esce sulla rete: i due varchi e il kernel si provano coi fornitori finti, tests/sicurezza/testo-viandante.test.ts |
| V-045 | — | — | `veicolo.test.ts` | ciò che Lua chiede a un veicolo si vede solo dentro il kernel e la sandbox: lo prova tests/sicurezza/veicolo.test.ts |
| V-046 | — | — | `veicolo-molti.test.ts` | il veicolo in molti si prova sul kernel e sul server di sessione coi collegamenti finti: tests/sicurezza/veicolo-molti.test.ts |
| V-047 | — | — | `salto-molti.test.ts` | il salto e l’arrampicata in molti si provano sul kernel e sul server di sessione coi collegamenti finti: tests/sicurezza/salto-molti.test.ts |
| V-048 | — | — | `automi.test.ts` | `world.field_add` e i tetti degli automi si vedono solo dentro il kernel e la sandbox: li prova tests/sicurezza/automi.test.ts |
| V-049 | — | — | `vento.test.ts` | il vento sul filo si prova sul kernel e sul server di sessione coi collegamenti finti, `world.wind` dentro la sandbox: tests/sicurezza/vento.test.ts |
| V-050 | — | — | `anthropic.test.ts` | il kit non ha la chiave di Anthropic e non esce sulla rete: il varco si prova con Anthropic finto, tests/sicurezza/anthropic.test.ts |
| V-051 | — | — | `registri-spesa.test.ts` | un file di spesa rovinato da un crash non si fa da fuori: lo prova tests/sicurezza/registri-spesa.test.ts scrivendo a mano byte nulli e JSON troncato |
| V-052 | — | — | `portato.test.ts` | ciò che porta un corpo si prova sul kernel, nella sandbox e sul server di sessione coi collegamenti finti: tests/sicurezza/portato.test.ts |
| V-053 | — | — | `assistente.test.ts`, `produzione.test.ts` | il kit non ha chiavi di OpenRouter e non esce sulla rete: la rotta si prova con i fornitori finti e sul server di produzione vero; che OpenRouter trovi un endpoint a ritenzione zero per ogni modello lo prova T627 |
| V-054 | — | — | `assistente.test.ts`, `assistente-diff.test.ts` | il pannello mostra la risposta come testo; il programma lo scrive solo `writeCode`, dal clic del giocatore (T629, T630); provato nel browser con l'editor da soli |
| V-055 | — | — | `immersione-molti.test.ts` | l’immersione in molti si prova sul kernel e sul server di sessione coi collegamenti finti: tests/sicurezza/immersione-molti.test.ts |
| V-056 | — | — | `affondare.test.ts` | lo scafo e il relitto si provano sul kernel, nella sandbox e sul server di sessione coi collegamenti finti: tests/sicurezza/affondare.test.ts |
| V-057 | — | — | `modelli-compatibili.test.ts` | il kit non ha un endpoint compatibile: l'indirizzo, il corpo, il costo e la chiave si provano con endpoint finti, tests/sicurezza/modelli-compatibili.test.ts; il banco di T369 passa per OpenRouter |
| V-058 | — | — | `forme.test.ts`, `mondo.test.ts` | il processo delle forme si prova coi permessi veri di Node sul programma dei mondi costruito (tests/sicurezza/mondo.test.ts) e col programma finto per l'inoltro (tests/sicurezza/forme.test.ts) |
| V-059 | — | — | `porte.test.ts` | le porte vere in molti si provano sul kernel e sul server di sessione coi collegamenti finti: tests/sicurezza/porte.test.ts |
| V-060 | — | — | `reti-lua.test.ts` | le primitive delle reti per Lua si provano sul kernel e sulle funzioni pure: tests/sicurezza/reti-lua.test.ts |
| V-061 | — | — | `binario.test.ts` | i binari sul filo e gli scambi girati dai client si provano sul kernel e sul server di sessione coi collegamenti finti: tests/sicurezza/binario.test.ts |
| V-062 | — | — | `treno.test.ts` | i treni e le corse di linea si provano sul kernel e sul server di sessione coi collegamenti finti: tests/sicurezza/treno.test.ts |
| V-063 | — | — | `fuori-griglia.test.ts` | i pezzi di via sul filo e nella firma di un piano si provano sulle funzioni pure e sul server di sessione coi collegamenti finti: tests/sicurezza/fuori-griglia.test.ts |
| V-064 | — | — | `scritture-concilio.test.ts` | i percorsi dei compiti si provano sul kernel, con le scritture dette di un compito e una Genesi coi modelli locali: tests/sicurezza/scritture-concilio.test.ts |
| V-065 | — | — | `eventi.test.ts` | gli eventi in ascolto si provano sul kernel, sulla coda pura e sul server di sessione coi collegamenti finti: tests/sicurezza/eventi.test.ts |
| V-066 | — | — | `registri-lua.test.ts` | i registri letti da Lua si provano sul kernel, nella sandbox e sulle funzioni pure: tests/sicurezza/registri-lua.test.ts |
| V-067 | — | — | `seme-ripreso.test.ts` | la ripresa di un file dal seme si prova sul kernel e sul server di sessione coi collegamenti finti: tests/sicurezza/seme-ripreso.test.ts |
| V-068 | — | — | `domande-lua.test.ts` | le domande dei moduli al Concilio si provano sul kernel, sul server di sessione coi collegamenti finti e con fornitori finti (il kit non ha chiavi e non esce sulla rete): tests/sicurezza/domande-lua.test.ts |
| V-069 | — | — | `ambiente.test.ts` | l'atmosfera chiesta da Lua si prova sul kernel, sulle funzioni pure, sugli strati del disegno senza schermo e sul server di sessione coi collegamenti finti: tests/sicurezza/ambiente.test.ts |
| V-070 | — | — | `cose-posate.test.ts` | ciò che i moduli mettono nel mondo si prova sul kernel, sulle funzioni pure e nella sandbox: tests/sicurezza/cose-posate.test.ts |
| V-071 | — | — | `politica-giorno.test.ts` | la politica del giorno da Lua (`life:day`, `ventures:day`, `world.choose`) si prova sul kernel, nella sandbox e sul server di sessione coi collegamenti finti: tests/sicurezza/politica-giorno.test.ts |
| V-072 | — | — | `pannelli.test.ts` | i pannelli dei moduli si provano sul kernel, sul server di sessione coi collegamenti finti e su una pagina finta che rifiuta l'HTML: tests/sicurezza/pannelli.test.ts |
| V-073 | — | — | `abiti-bivi.test.ts` | abiti e bivi da Lua (`people:dress`, `people:fork`, `world.choose`) si provano sul kernel, nella sandbox e sul server di sessione coi collegamenti finti: tests/sicurezza/abiti-bivi.test.ts |
| V-074 | — | — | `mira.test.ts` | i tasti, la mira e le linee di vista si provano sul kernel, nella sandbox e sul server di sessione coi collegamenti finti: tests/sicurezza/mira.test.ts |
| V-075 | — | — | `tabelle-lua.test.ts` | le tabelle che il kernel dà a un modulo si provano nella sandbox, con un `Host` che restituisce oggetti suoi, e su un kernel intero: tests/sicurezza/tabelle-lua.test.ts |
| V-076 | — | — | `tetto-risposta.test.ts` | il tetto ai token di risposta per compito sui varchi (Gemini, OpenRouter, Anthropic, endpoint compatibile, coda degli abbonamenti) si prova coi fornitori finti e una CLI finta: tests/sicurezza/tetto-risposta.test.ts |
| V-077 | — | — | `effetti.test.ts` | i suoni e gli effetti chiesti da Lua si provano sul kernel, sulle funzioni pure e sul server di sessione coi collegamenti finti: tests/sicurezza/effetti.test.ts |
| V-078 | — | — | `cataloghi.test.ts` | i cataloghi delle ambientazioni si provano sul kernel, sulle funzioni pure e sui file che escono: tests/sicurezza/cataloghi.test.ts |
| V-079 | — | — | `timbri-a-programma.test.ts` | i disegni dei timbri come programmi si provano sul motore, sul layout, sul validatore, sul kernel e sui file che escono: tests/sicurezza/timbri-a-programma.test.ts |
| V-080 | — | — | `ingegnere-turni.test.ts` | l'Ingegnere a turni e il pacchetto di moduli si provano sul kernel con un Ingegnere a copione, sulle funzioni pure e sul banco in miniatura (nessun modello è chiamato): tests/sicurezza/ingegnere-turni.test.ts |
| V-081 | — | — | `pose.test.ts` | le pose e i posti si provano sul kernel, nella sandbox e sul server di sessione coi collegamenti finti: tests/sicurezza/pose.test.ts |
| V-082 | — | — | `strada.test.ts` | ciò che sta lungo le strade si prova sul kernel, nella sandbox, sul validatore e sul server di sessione coi collegamenti finti: tests/sicurezza/strada.test.ts |
| V-083 | — | — | `librerie.test.ts` | le librerie si provano nella sandbox con un `Host` che conta chi lo chiama, sul validatore e su un kernel intero: tests/sicurezza/librerie.test.ts |
| V-084 | — | — | `traffico.test.ts` | chi va da sé per le strade si prova sul kernel, con una città e un modulo che ci prova: tests/sicurezza/traffico.test.ts |
| V-085 | — | — | `moneta.test.ts` | la moneta del mondo si prova sulle funzioni pure, da Lua su un kernel intero e sui file: tests/sicurezza/moneta.test.ts |
| V-086 | — | — | `metropolitana.test.ts` | i treni sotto il suolo si provano sulle funzioni pure, sul kernel e sul server di sessione coi collegamenti finti: tests/sicurezza/metropolitana.test.ts |
| V-087 | — | — | `richiami.test.ts` | i richiami a tempo dei moduli si provano sul kernel, sullo stato salvato e sui file che escono: tests/sicurezza/richiami.test.ts |
| V-089 | — | — | `cose-con-dati.test.ts` | i dati di una cosa portata e i contenitori chiusi si provano sul kernel, nella sandbox, sui file e sul server di sessione coi collegamenti finti: tests/sicurezza/cose-con-dati.test.ts |

## Ciò che nessuna voce copre ancora

Il secondo audit dice cosa ha guardato e cosa no: [`audit-2026-11-2.md`](audit-2026-11-2.md). Da «Cosa non è stato fatto» del primo: la lettura completa di `kernel.ts`, delle route di scrittura del Concilio e dei testi del DOM di gioco. Le scritture del Concilio le ha guardate T130 (V-013), T132 ha guardato i testi del sito (`innerHTML` solo in `site/sessioni.ts`, con l'escape);
ciò che ne esce diventa una voce. Le prove HTTP e WebSocket contro un server vero: fatte da T134 sul server di produzione (`tests/sicurezza/serververo.test.ts`), e il kit intero sul server di sviluppo (`esiti/2026-11-02-dopo-T134.json`, 80 ok). Ciò che non hanno potuto provare è in `audit-2026-11.md`, «Lo stato voce per voce».
