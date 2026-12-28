# ADR-0465 — Un modulo si fa richiamare più tardi: `world.after`, e il codice di prima richiesto di nuovo

Data: 2026-12-28 · Stato: accettato (task T854) · Riferimenti: ADR-0457 (le mancanze dei tre mondi veri), ADR-0415 (prima nel seme, poi nel kernel), ADR-0417 (il
Contratto), ADR-0421 (gli eventi in ascolto), ADR-0426 (le domande al Concilio), ADR-0138 (il magazzino di un modulo), ADR-0461 (il traffico), ADR-0143 (la generazione
differita); autore, D/T854, risposta C

## Contesto

Solo un sistema ha `update`. Una cosa, uno strumento, un abitante non può dire «fra un minuto fai questo», ed è ciò che l'Ingegnere ha chiesto di più nei tre mondi di T743:
nove voci su ottantotto. Le vie attorno si leggono nel codice: il forno di `aurora` si spegne quando cambia la parte del giorno; il cane Tobia ascolta tutto ciò che può per
guardare l'ora a ogni evento, e segue per tre minuti invece che per uno e mezzo; il galleggiante della canna da pesca non affonda. Anche nel seme: il traffico era svegliato da
chi era già per strada, i segnali degli incroci guardavano l'ora sessanta volte al secondo per cambiare tre volte al minuto.

E un modulo già scritto non sa che il kernel intanto ha ciò che gli mancava.

## Decisione

1. **`world.after(seconds, name, data)`** (K5) dà un biglietto, o `nil` e il perché (`AFTER_REASONS`, elenco chiuso). Alla scadenza il solo modulo che l'ha chiesto sente
   l'evento `timer`, una volta: `{ticket, name, data, who, chi, time}`. `world.after_cancel(biglietto)` lo toglie, anche quando è già in coda e non ancora sentito. Passa dalla
   coda degli eventi: mai dentro la chiamata che lo chiede, col budget del tick, come il viandante per cui è stato chiesto.
2. **Il tempo è quello del mondo**: fermo quando il mondo è fermo, uguale per tutti in molti.
3. **Dura.** I richiami in attesa stanno in `world/state.json → timers`, accanto all'ora in cui sono contati, e si salvano insieme ai magazzini: a una riapertura e a un ritorno a un commit di
   prima ci sono quelli di allora. Uno in coda e non sentito si salva ancora. Un modulo ricaricato lo sente col codice nuovo; uno che alla riapertura non si carica lo trova quando è
   riparato; uno che non ascolta più `timer` lo perde; uno tolto, da solo o col suo pacchetto, si porta via i suoi.
4. **La cosa di cui parla si dice `thing`.** Gli id cambiano a ogni apertura, e un numero nei dati allora nominerebbe un'altra cosa. Il kernel tiene chi è (la sua origine, o il
   viandante) e nell'evento mette l'id di adesso. Se non c'è più, o il suo luogo non è qui, `thing` manca e l'evento arriva lo stesso: non è un guasto. Alla riapertura si aspetta
   per dieci secondi che il suo luogo torni.
5. **I tetti** (`LUA_LIMITS.timers`, K2): 64 in attesa per modulo e 512 per universo; 8 richieste a tick e 120 al minuto per modulo, anche quelle rifiutate; da un secondo a sette giorni
   del mondo; 512 caratteri di dati; 16 suonati a tick. Troppo vicino vale un secondo, troppo lontano è un no (suonare prima sarebbe sbagliato). Un richiamo che ne chiede un altro
   non arriva a più di due al secondo: non è un `update`.
6. **Chi paga.** Ciò che un modulo chiede al Concilio mentre sente un richiamo lo paga chi ha agito, se il richiamo è nato da lì. Un richiamo chiesto da un richiamo è ormai del modulo, e
   paga il mondo: chi ha toccato una stufa una volta non paga per sempre. Il «salto solo» di ADR-0426 passa attraverso l'attesa e la riapertura.
7. **Il codice del Concilio**: chi chiama `world.after` ascolta `timer`, e nel manifest lo scrive il kernel (`eventsOf`), come `uses` e `aim`, anche in una riparazione. L'Ingegnere legge la
   primitiva, l'evento, una lampada che si spegne e l'ordine: un evento prima, un richiamo poi, `update` solo per ciò che si muove di continuo.
8. **Il seme lo usa**: `sys.signals` non ha più un `update` (due chiamate ogni diciannove secondi, e il componente `signal` dice l'ora in cui cambia, `expires`, non più quanto manca);
   `sys.traffic` ha un orologio suo, un richiamo alla volta, e perde i ripieghi di chi non l'aveva.
9. **Il codice di un modulo che c'è già si richiede**: `npm run genera -- <universo> --rigenera codice`, con `--mancanze <parola,…>` (chi diceva di non avere quella cosa) o `--moduli
   <id,…>`. L'Ingegnere riceve il codice, il manifest e ciò che mancava, e lo riscrive com'è oggi l'API; il kernel lo controlla come un modulo nuovo, vuole ancora le funzioni da cui il
   viandante ci arriva, rimanda due volte col motivo, e poi lascia com'era. Un commit a modulo. Una mancanza ora dice il suo modulo (`module`); quelle di prima si ritrovano dal nome.
10. **Un difetto trovato leggendo le risposte**: la Fucina scriveva nel manifest `warm-up` dove all'Ingegnere aveva detto `warm_up`, e la voce del menu non faceva niente. Nei tre mondi di
    T743 capita in trentadue cose. Ora l'id è uno solo (`actionId`), e i moduli di prima prendono quello del loro codice all'apertura (`repairActionIds`), in un commit del kernel.

## Misure

Sull'abbonamento, dalla coda, su copie dei mondi di T743 (`lab/banco/richiami/README.md`): sei moduli riscritti da Opus 5.5 a sforzo basso, tutti validi alla prima, una chiamata a modulo,
24-34 secondi; due da Haiku 5.5, validi alla prima. Il richiamo è usato bene in tutti. Rigiocati nel kernel: il cane smette dopo 90 secondi (prima 180), il galleggiante affonda quando il
pesce abbocca, il forno si spegne quando finisce la fascina.

## Scartate

- **Un `update` lento per ogni modulo**: una chiamata a tick, o a secondo, per non fare niente quasi sempre.
- **Lo stesso nome che rimpiazza il richiamo di prima**: due pani nel forno sarebbero uno. Chi vuole spostarlo lo annulla, o guarda l'ora quando suona.
- **Aspettare che la cosa torni** prima di suonare: un pane sarebbe pronto solo a chi guarda. Ciò che deve valere anche per chi torna sta nel magazzino, e si legge in `on_spawn`.
- **Un file suo**: l'ora e i richiami si salverebbero in momenti diversi.
- **Un compito nuovo per riscrivere il codice**: è `forge.code`, con lo stesso schema, gli stessi percorsi e lo stesso modello.

## Conseguenze

- **Versione**: `Z` (0.14.87). Un universo di prima non ha richiami. Il campo `left` di `signal` non c'è più: lo scriveva un modulo del seme, e nessun modulo dei mondi veri lo leggeva.
- **Costi**: il ruolo e il riferimento dell'Ingegnere passano da 75 261 a 77 885 caratteri (+2 624): in `CALL_TOKENS` `forge.code` 38 050 token, `forge.fix` 38 250, `prefix` 31 050.
- **Sicurezza**: V-087, chiusa alla nascita (`tests/sicurezza/richiami.test.ts`).
- **Confine**: K5 (la primitiva), K2 (i tetti, chi paga). Il resto è seme.
- **Non provato**: una partita lunga coi moduli riscritti; `--mancanze` coi dati di una cosa, che arrivano con T856.
