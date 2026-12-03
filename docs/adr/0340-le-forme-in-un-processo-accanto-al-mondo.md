# ADR-0340 — Le forme in un processo accanto al mondo, i passi di prima non si rigiocano, le vie a passi

Data: 2026-12-03 · Stato: accettato (task T658 del backlog) · Completa: ADR-0110 (ogni mondo di molti è un processo), ADR-0108 (la cache
delle forme), ADR-0335 (il complesso a passi), ADR-0338 (il mondo fermo restituisce il tempo), ADR-0140 (le vie della gente)

## Contesto

Il 2/12 sera l'autore ha giocato `neapolis`, `orichalcum` e `sidera` dal server di sviluppo (kernel 0.13.22, offline): «molto lag, il
personaggio torna indietro spesso; se mi fermo dopo essere tornato indietro continua a teletrasportarsi per un po', come se i comandi
arrivassero in ritardo». La console diceva fermi da 1 a 6,2 s, quasi sempre su una forma. Su copie dei tre universi, con un banco che apre
il mondo come il suo processo (`lab/scripts/fermi-mondo.ts`: il timer di `host.ts`, il master su un client sottile i cui fotogrammi vanno
avanti nei fermi, i passi che arrivano dopo il timer come dal canale):

- **Le forme.** La cache delle forme del processo del mondo è solo in memoria: ogni apertura (anche dopo i 5 minuti di vuoto o un riavvio
  del server) rifà tutto. Le «decine di fila» sono i passi di una forma sola: il blocco di neapolis (480×480×160, 36,9 M voxel) è 50 s di
  programma in una settantina di passi fino a 4,9 s; i due lotti del centro 8 s l'uno, le case comuni 2 s a ogni apertura. All'arrivo il
  suolo del blocco (`groundOfForm`) è altri 0,6 s del filo del mondo. Neapolis, 120 s di cammino: 28 fermi da 1,0 a 5,0 s; sidera: 14 da
  1,0 a 1,9 s; orichalcum: case comuni e strutture 1,8-2,6 s, poi il blocco steampunk fino a 4,4 s.
- **Il ritorno indietro e il moto da solo.** Tre cose, ognuna vista nel banco: (a) dopo una correzione i passi del client già in viaggio,
  mandati prima che la sentisse, si camminavano da dove la correzione lo aveva messo, e il viandante fermo si spostava da sé (14,5 caselle
  una volta); (b) i passi di una forma sono fermi uno dopo l'altro, e il credito del secondo (`stalled`, ADR-0338) tagliava quello del primo,
  i cui passi arrivano solo dopo: passi tagliati, correzione all'indietro; (c) il client confrontava dove il server lo aveva con dove era
  *adesso*: un server qualche secondo indietro lo rimetteva indietro (oltre 8 caselle) e poi avanti man mano che leggeva.
- **Il tick lungo.** In neapolis e in orichalcum un `world.path` di `sys.work` verso un posto chiuso dentro un blocco appena arrivato: 4000
  caselle guardate e 176 000 prove di `free` in un tick, 0,9-1,2 s, e di nuovo quando le vie si dimenticano; la stessa casella provata fino
  a sedici volte per ricerca.

## Decisione

1. **Il processo delle forme.** Accanto a ogni mondo il server avvia, alla sua prima richiesta, un processo dallo stesso programma
   (`forms`), spoglio come il mondo (`formsFlags`: il suo programma, niente saldi, niente segreti, il limite di memoria) che scrive solo
   nella cartella delle forme del suo universo, `.forms/<universo>/` accanto agli universi (`SERVER_FOLDERS.forms`); il mondo quella
   cartella la legge soltanto (`worldFlags`). Il mondo chiede (`make`), il server passa, il processo delle forme fa le forme in ordine, le brevi fra
   un passo e l'altro di un complesso (`serveForms`: chi è chiesto mentre si tesse un blocco aspetta un passo, non il blocco), la scrive (`diskForms`, il formato dei test con il suolo) e dice solo il nome del file (`made`, lo SHA-256 della chiave,
   mai un percorso); senza cartella i byte in base64. Il canale resta JSON: il server non deserializza ciò che un processo scrive. Il suolo
   di un complesso lo fa lui (`complexGround`, `FormResult.ground`), e `Forms` lo prende così com'è se densità e base tornano. La cartella è
   per versione del motore (`__QUINE_FORMS_ENGINE__`, che `buildWorld` scrive da `server/formsEngine.ts`), le altre versioni si tolgono
   all'avvio e il tutto resta sotto 1 GB (`pruneForms`). Un processo delle forme che muore fa fallire la forma che faceva, le altre si
   richiedono; dopo tre morti il mondo torna a farle lui, un turno ciascuna (`RemoteForms`, `TurnRunner`). Finché una forma non c'è, la sua
   entità blocca col suo raggio, come nel browser: la regola 10 non inventa voxel.
2. **Niente thread del mondo.** Con `--allow-worker` un thread avviato con `execArgv: ['--permission', '--allow-fs-write=*']` scrive dove
   vuole (provato su Node 22.19): un mondo uscito dalla sua sandbox avrebbe il disco. Il processo delle forme non ha né thread né figli.
3. **I passi di prima non si rigiocano.** Ogni passo dice l'ultima correzione che il client ha sentito (`step.heard`); il server non cammina
   quelli mandati prima dell'ultima che ha mandato (`Client.corrected`). Un client che non lo dice è letto come prima.
4. **Il credito dei fermi si somma** (`stalled`): ciò che resta più il cammino dei secondi di questo fermo, al più `STALL_CREDIT`, e per
   `STALL_TICKS` dopo l'ultimo.
5. **Il client confronta allo stesso passo.** Con `me` il server manda l'ultimo passo letto (`update.ack`); il client sottile guarda dove era
   a quel passo (`stepsSent`), e solo oltre `CARRIED` da lì il mondo lo ha portato.
6. **Le vie a passi.** Una ricerca di `world.path` ha le prove del suo tick (`ROUTE_PROBES`, 4000 chiamate di `free`, contate e non
   cronometrate: il mondo va come su ogni macchina) e prosegue ai tick dopo da dove era (`findRouteSteps`, `RouteCache.seek`); intanto chi
   l'ha chiesta sta dov'è (il punto che `world.path` dà è il suo). Le caselle provate restano come i passi (`RouteCache.tile`). I chiamanti
   del kernel (non Lua) cercano ancora fino in fondo.

## Alternative scartate

- **Un worker thread nel processo del mondo**: vedi il punto 2.
- **Spezzare i programmi MarkovJunior in passi sotto i 100 ms nel filo del mondo** (`RunCursor` lo permetterebbe): i tick prendono già il
  70 % del filo, un blocco ci metterebbe tre minuti ad arrivare, e il suolo resterebbe da spezzare.
- **Il risultato sul canale in serializzazione `advanced`**: il server deserializzerebbe dati scritti da un processo che potrebbe essere
  compromesso; il disco e un nome controllato sono meno.
- **Un tetto di tempo alle vie**: la simulazione dipenderebbe dalla macchina.

## Conseguenze

- Misure (stesso banco, stesse copie, cammino nel centro con soste di 8 s):

  | universo | prima | dopo, prima apertura | dopo, riapertura |
  |---|---|---|---|
  | neapolis | 28 fermi in 120 s (1,0-5,0 s), 44 correzioni fino a 22 caselle, 2 spostamenti da fermo (14,5 caselle), un tick di 0,9 s | 1 fermo in 200 s (la via di 0,9 s, misurata prima delle vie a passi; dopo, nessuna ricerca sopra 50 ms in un tick), 1 correzione | 0 fermi in 120 s, 0 correzioni |
  | orichalcum | un fermo ogni 2-3 s (1,9-4,3 s), correzioni fino a 20,6 caselle, 1 spostamento da fermo (5 caselle) | 0 fermi in 200 s, 1 correzione; il blocco arriva in 61 s, letto in 45 ms | 0 fermi in 120 s, 1 correzione |
  | sidera | 14 fermi in 120 s (1,0-1,9 s), tick 21 ms di mediana | 1 fermo all'avvio (1,1 s), 1 correzione, tick 19 ms di mediana | — |

  Il primo avvio aspetta ancora il blocco (50-60 s di programma, ma in un altro processo): fino ad allora il blocco ferma col raggio; le
  forme brevi chieste intanto aspettano un suo passo (fino a 5 s), non lui. Il costo dei sistemi per tick resta: in sidera 19 ms di mediana
  (`sys.physics` 13 ms), più dei 16,7 di un tick, e il mondo resta in pari solo col credito dei fermi.
- Un mondo acceso sono due processi, ognuno col suo limite di memoria (`QUINE_MONDO_MEMORIA`, 1024 MB): chi ospita conta il doppio per
  `QUINE_MONDI_MASSIMI`. La cartella `.forms/` non va nel backup (`docker-compose.yml` la esclude): si rifà.
- Il kernel sale a 0.13.24 (`FormResult.ground` facoltativo, le vie a passi; nessun formato degli universi cambia: `.forms/` è fuori).
- Sicurezza: V-058 nel registro (il processo delle forme scrive solo nella sua cartella, il mondo la legge soltanto, nessun thread né figlio,
  i nomi dei file controllati, ciò che si legge validato).
