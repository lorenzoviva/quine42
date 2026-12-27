# ADR-0456 — Le librerie `lib.*`: poche funzioni pure per tutti, e un tipo di modulo che altri moduli chiamano senza vedere il mondo

Data: 2026-12-27 · Stato: accettato · Riferimenti: ADR-0101 (il confine della sandbox), ADR-0415 (prima nel seme), ADR-0417 (il Contratto),
ADR-0423 (il seme che non segue più), ADR-0435 (ciò che il kernel dà a Lua è una tabella), ADR-0437 (il contesto dell'Ingegnere), ADR-0447 (il
pacchetto di moduli), studio `docs/design/confine-kernel-universo.md` § 5.12, risposta 4 A dell'autore a D/T768, T789

## Contesto

Due moduli non potevano condividere codice: ognuno vede l'API e sé stesso. Il seme scriveva `clamp` in quattro moduli e il Concilio in altri
sette; un pacchetto di più moduli (ADR-0447) con le regole di un gioco le avrebbe copiate in ognuno. Il ponte non si può fare nel seme: è il
kernel che carica i moduli e decide che cosa ognuno vede.

I tre mondi veri di T743 hanno poi detto che cosa manca all'Ingegnere (88 voci in `world/shortfalls.json`). Quattro ricorrono: una moneta del
mondo, i dati di una singola cosa, un timer, l'elenco dell'inventario.

## Decisione

1. **`lib`, la nona tabella dell'API**, ha sei funzioni pure scritte nel preludio: `clamp`, `lerp`, `dist`, `dir8`, `pick`, `contents`. Sono righe del
   Contratto con `host: []`: non attraversano mai. `clamp` di ciò che non è un numero dà il limite alto, come `math.max(lo, math.min(hi, v))` che il
   seme scriveva: un bisogno non si perde per un NaN (regola 7).
2. **Il tipo di modulo `library`** (`lib.<nome>`, `src/kernel/libraries.ts`): un `logic.lua` che restituisce funzioni e un manifest che le dice in
   `exports` (`name`, `args`, `returns`, `doc`). Il manifest ha solo quello: né componenti, né eventi, né pannelli. Il validatore tiene `exports` e il
   codice allineati nei due sensi.
3. **`uses`**, il campo di chi ne usa: al più otto id. Una che manca o non si carica è il motivo per cui il modulo non si carica. Nel codice del
   Concilio lo scrive il kernel (`librariesIn`), come `aim`: il modello chiama `lib.text.words(s)` e basta.
4. **Un ambiente senza Host** (`library_env`): `math`, `string`, `table`, `utf8`, `hash` e le funzioni pure, in copie sue. Niente tabelle dell'API, `log`,
   simboli delle rune, altre librerie.
5. **Ogni modulo ha la sua copia**, e in sola lettura. Lo studio chiedeva la vista che non si scrive; da sola non basta, perché una funzione può
   restituire una tabella che la libreria tiene, e chi la scrive la cambierebbe per tutti. Il codice della libreria si esegue quindi di nuovo
   per ogni modulo che la usa, al caricamento (0,24 ms per `lib.text`). La vista (`frozen`) resta, anche sulle tabelle interne: chi ci scrive ha
   un errore, non un effetto a metà. `Crossing` legge ciò che c'è dietro, così `world.store_set("mazzo", lib.carte.SEMI)` salva il mazzo.
6. **Chi le scrive.** Il seme e il master a mano; il Concilio solo dentro un pacchetto (`library` di `mechanic.design`, al più una, dentro i sei
   moduli), mai con un nome che il mondo ha, e solo se un suo modulo la usa. Quella di un pacchetto è dei moduli del pacchetto: si ritira con
   loro, e nessuno fuori può restarne senza.
7. **La prima è `lib.text`** (`fold`, `words`, `clean`), di `world.outfits` e `world.calendar`. È un modulo di base: arriva da sé negli universi già
   nati, e una che manca è il guasto `seed:lib.text`.
8. **L'Ingegnere** legge le sei funzioni nel riferimento, che la cache serve, e le librerie del suo mondo nella richiesta (`engineerContext`,
   entro un quinto dei 4 800 caratteri), perché cambiano da un universo all'altro. Un errore dentro una libreria del Concilio lo ripara nella
   libreria.
9. **A un client** non arriva niente di una libreria.

## Le quattro mancanze di T743

| Chiedeva | Esito |
|---|---|
| l'elenco dell'inventario (7 voci nei tre mondi, più 5 per i contenitori) | **c'era già**, nel componente `inventory`, ma il riferimento diceva solo come cambiarlo, e i posti vuoti fermano `ipairs`. Ora dice la forma di `inventory` e di `container`, e `lib.contents(borsa)` li elenca: è una funzione pura |
| una moneta del mondo (5) | **manca**: nessun dato dice quale oggetto è la moneta né quanto vale; un codice la cerca per nome. Serve un campo del mondo e la sua lettura: un task |
| i dati di una singola cosa (6) | **manca**: un posto della borsa è `{item, count}`, e due lanterne sono la stessa. Il riferimento ora lo dice. Serve una primitiva: un task |
| un timer (7, più 2 per un attrezzo e per una casella) | **manca**: solo un sistema ha `update`; una cosa, uno strumento o un abitante non può farsi richiamare. Serve una primitiva: un task |

I tre task, come li vede chi ha letto le richieste:

- **Il richiamo a tempo.** `world.after(seconds, name, data)` → il modulo sente l'evento `timer` coi suoi dati, una volta; dura alla riapertura
  (scritto accanto al magazzino del modulo), `world.after_cancel`. Tetti per modulo e per universo. È la più chiesta: luci che si spengono,
  chi segue che smette, il pesce che abbocca.
- **I dati di una cosa portata.** Un posto della borsa con `data`, letto e scritto da `inventory.data(user, slot)`, per oggetti non impilabili; segue la cosa
  quando si dà, si posa, si mette in un contenitore. Entro 256 caratteri. Tocca il protocollo, i doni e i salvataggi.
- **La moneta.** Un campo del mondo (`world/lexicon.json` o il pacchetto di oggetti) con gli oggetti che sono moneta e il loro valore, scritto dal
  Narratore coi pacchetti; Lua la legge (`items.currency()`), il contesto dell'Ingegnere la dice.

Più piccola, vista nelle stesse voci: `inventory.add`, `remove` e `count` non valgono per un contenitore (rispondono 0). Ora il riferimento lo dice.

## Scartate

- **Una copia sola per tutti, in sola lettura**: più leggera, ma una tabella restituita da una funzione resterebbe condivisa fra i moduli.
- **`require("lib.cards")`**: un nome proibito della sandbox (regola 1) che tornerebbe a voler dire qualcosa; con `uses` il kernel sa chi usa che cosa
  senza eseguire niente, e può ricaricare chi la usa.
- **Le librerie nel riferimento in cache**: sono del mondo, e il riferimento è uguale per tutti gli universi.
- **Lasciare al Concilio librerie fuori da un pacchetto**: nessuno saprebbe chi le usa quando se ne va la meccanica che le aveva portate.

## Conseguenze

- **Versione**: `Z` (0.14.77). Un kernel di prima che apre un universo con una libreria ne rifiuta il manifest e il modulo che la usa ha un
  guasto; nessun formato di prima cambia senso.
- **Costi**: il ruolo e il riferimento dell'Ingegnere passano da 65 700 a 67 530 caratteri (+1 830, compreso ciò che è entrato dopo T795), il contesto sul seme da
  2 691 a 3 132. `CALL_TOKENS`: `forge.code` 35 000 token, `forge.fix` 35 200, `prefix` 28 000; `lua.write` 690 in uscita, non 480 (→ `costi.md`).
- **Misure** (`lab/scripts/librerie-costo.ts`): caricare un modulo vuoto 74 µs, con `lib.text` 317; `lib.clamp` 0,23 µs contro 0,17 di una funzione del modulo;
  `lib.contents` di una borsa di 24 posti 0,2 ms, perché legge una vista: da un'azione o da un evento, non da ogni tick.
- **Sicurezza**: V-082, chiusa alla nascita (`tests/sicurezza/librerie.test.ts`).
- **Non provato**: se un modello vero scrive bene una libreria in un pacchetto (il compito la offre, i test usano un Ingegnere a copione).
