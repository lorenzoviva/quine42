# ADR-0341 — L'IA scrive la libreria, il kernel compone il mondo

Data: 2026-12-03 · Stato: accettato come direzione (task T659 del backlog; l'attuazione è la catena di
[`docs/design/mondo-dalla-libreria.md`](../design/mondo-dalla-libreria.md) § 13) · Riferimenti: D/offline con le risposte dell'autore del 2/12
([`docs/pipeline/domande/D-offline.md`](../pipeline/domande/D-offline.md)), ADR-0025 (i due tavoli), ADR-0037 e ADR-0042 (ogni aspetto è un
programma), ADR-0055 (i semi condivisi), ADR-0143 (la generazione differita), ADR-0222 (i modelli locali fuori dal loro mondo), ADR-0245 (il
raggio), ADR-0247 (le strutture riusate e il tetto orario), ADR-0297 e ADR-0302 (i complessi e i quartieri), ADR-0214 e ADR-0326 (gli interni),
ADR-0327 (i props: si sceglie fra ciò che c'è), ADR-0339 (mestieri e imprese)

## Contesto

Oggi ogni luogo nuovo è una chiamata al Cartografo (`chunk.plan`: l'ambiente, il nome, le cose, le strutture), e dal piano ne nascono altre:
le cose nominate a terra, la Fucina, gli individui, i modelli, gli interni. Quando i modelli del mondo non ci sono (senza chiave o con
`?offline`, un universo che si legge soltanto, chi paga senza crediti, una manopola abbassata) al loro posto rispondono i modelli locali, che
scrivono sempre Valmora; fuori da Valmora un luogo senza piano resta bozza e un personaggio senza individuo resta il suo archetipo (ADR-0222).
Una generazione prepara 25 luoghi: a 6 caselle al secondo il viandante li lascia in meno di dieci secondi.

Le misure dello studio su copie di `neapolis`, `orichalcum`, `sidera` e `aurora` dicono che cosa c'è già e che cosa manca: i complessi hanno
masse, tipologie e quartieri coi loro pesi, ma le strutture che un luogo può vestire di nuovo sono 3, 5, 9 e 14; quasi ogni struttura dei piani
è un concetto suo e dal 44 al 74 % aspetta ancora lo Scultore (in `aurora` nessuna); ogni luogo ha un nome scritto apposta e nessuna riserva
di nomi esiste; gli individui sono da 10 a 14 e le sei persone che ogni bibbia nomina non esistono in nessuno dei quattro; delle 12-14 regioni
di ogni atlante da 7 a 10 non hanno ancora un luogo.

L'autore, il 2/12: «Torniamo ad una situazione dove tutto può essere gestito algoritmicamente senza ricorso ai modelli generativi di IA,
all'infuori della genesi. L'IA generativa deve aggiungere contenuti al gioco, che devono auto-generarsi. Distribuiti nell'universo in
proporzione coerente. All'infuori delle interazioni dirette con il concilio, e le conversazioni con l'attore, non devono essere presenti
limitazioni a giocare offline.» E nelle risposte: una via sola anche online; l'IA arricchisce in sottofondo; le proporzioni come le masse dei
complessi; offline nessun individuo nuovo, mai nomi casuali senza IA; **«la coerenza deve essere alta, e dove non c'è non si genera il
dettaglio problematico»**.

I complessi mostrano già la via (ADR-0297, ADR-0302, ADR-0327): il set, le masse, le tipologie e i quartieri sono dati del modulo, coi pesi;
il kernel tira col seme del luogo; un prop entra nel sorteggio solo se la libreria ha il suo modello, e fra le scelte c'è «niente».

## Decisione

1. **L'IA generativa lavora in due momenti, e scrive solo la libreria.** Alla **Genesi** e nell'**arricchimento** il Concilio scrive
   contenuti della **libreria del mondo**: ambienti, terreni, moduli, oggetti e ricette, programmi dei modelli, set, masse, tipologie e
   quartieri, regole degli interni, programmi dei mestieri, suoni, rune, e con questa decisione le **riserve** (i nomi, gli individui, le
   frasi), le **distribuzioni** (i pesi) e le **promesse**. Non decide più che cosa c'è in un luogo.
2. **Il mondo lo compone il kernel.** Il piano di un luogo è una funzione del seme del mondo, del luogo, della libreria e dei piani già
   scritti: nessuna chiamata, nessuna estrazione dall'orologio (ADR-0055). Passa dal validatore come ogni contenuto (regola 2), si salva come
   ogni piano e non si riscrive (regola 6).
3. **Una via sola.** Online e offline un luogo nasce allo stesso modo. I modelli locali non fanno più da controfigura al Concilio dentro un
   mondo: restano per i test e per la Genesi del loro mondo.
4. **Le proporzioni sono pesi della libreria.** Ogni voce arriva coi suoi tag e il suo peso; una regione, un bioma, un quartiere hanno una
   distribuzione, come le masse dei complessi; il kernel tira col seme del luogo, anche con programmi di riscrittura o con l'onda dove servono.
5. **Coerenza alta, o niente dettaglio.** Il kernel sceglie fra ciò che la libreria ha per intero. Dove manca un nome scritto dall'IA non c'è
   nome proprio; dove manca un individuo nato online non c'è una persona; dove manca una scelta degli interni vale quella del ruolo
   dell'edificio, o l'edificio resta com'è; mai un testo o un nome combinato dal kernel, mai un contenuto di un altro mondo.
6. **Senza il Concilio manca solo ciò che è conversazione.** Le richieste dirette al Concilio (il Referente e le squadre nella corona, le
   azioni libere, le fabbricazioni libere, le combinazioni nuove, i testi scritti apposta) e le conversazioni con chi interpreta gli individui
   (l'Attore, o il Narratore). Tutto il resto del gioco è lo stesso.
7. **L'arricchimento lavora in sottofondo**: quando c'è chi paga, entro un tetto orario (ADR-0247), sceglie ciò che alla libreria manca per le
   sue proporzioni, le promesse per prime; non blocca mai il gioco.
8. **Ciò che il mondo nomina e non ha è una promessa.** Si registra, si lega alla terra che nessuno ha visto, e l'arricchimento la mantiene
   prima di ogni altra cosa. Come si garantisce la trama detta online in un mondo grande (la terra libera, il completamento di ciò che non è
   stato visto, la sostituzione che l'autore propone) lo confronta lo studio e lo sceglie l'autore.
9. **Non cambiano** le regole inviolabili, il formato dei piani, i due repository, il validatore, la rete dei luoghi (regola 10).

## Che cosa decide lo studio, e che cosa resta all'autore

Lo studio risolve con una proposta ciascuno i punti che l'autore ha lasciato aperti (i nomi, i mobili dell'Architetto e dello Scenografo, i
luoghi promessi e la sostituzione, gli individui, la distribuzione dei pesi, ciò che si spegne senza il Concilio) e chiude con la catena dei
task. Le scelte che restano all'autore sono in [`docs/pipeline/domande/T659.md`](../pipeline/domande/T659.md), ognuna con un consiglio.
Finché la catena non è fatta il kernel si comporta come dicono gli ADR citati: questo ADR non cambia codice.

## Alternative scartate

- **Il Cartografo online, l'algoritmo solo offline** (1B di D/offline): due mondi diversi a seconda della rete, e ciò che è nato offline
  andrebbe rifatto o resterebbe più povero.
- **Solo la Genesi, il generatore e le richieste dirette** (2B): la libreria non crescerebbe giocando, e un mondo grande si ripeterebbe.
- **Nomi e descrizioni combinati dal kernel da riserve di frammenti** (4A, il consiglio dell'orchestratore): rifiutata dall'autore; un nome è
  intero e scritto dall'IA, o non c'è.
- **Individui dal kernel con repertori di battute** (5A): rifiutata; offline non nasce nessuno.
- **Pregenerare gli universi** (D/pregenera): superflua; e non regge un mondo che il Concilio immagina grande.

## Conseguenze

- ADR-0222 resta vero finché il compositore non c'è; poi un luogo senza piano non resta più bozza. ADR-0245 resta per ciò che costa
  (l'arricchimento); comporre non costa. ADR-0247 diventa la regola: una struttura è della libreria, col suo seme del luogo. ADR-0143: la
  generazione differita scrive la libreria invece dei luoghi.
- Cambiano significato, nei task della catena, la manopola dei luoghi nuovi, la stima oraria della lobby e le carte dei luoghi (lo studio, § 11).
- Gli universi sul disco hanno bisogno di un giro del generatore che scriva riserve e distribuzioni: l'ultimo task della catena.
- Questo commit porta i documenti della visione, lo studio e uno script che misura senza chiamate e senza scrivere
  (`lab/scripts/libreria-mondo.ts`). Kernel invariato. Sicurezza: nessuna superficie nuova.
