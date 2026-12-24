# ADR-0415 — Prima nel seme e nell'universo, poi nel kernel

Data: 2026-12-23 · Stato: accettato; i punti aperti sono chiusi da [ADR-0416](0416-il-contratto-vivente.md) · Si affianca a: [ADR-0342](0342-l-ia-scrive-la-libreria-il-kernel-compone-il-mondo.md) (l'IA scrive la libreria, il kernel compone il mondo), [ADR-0003](0003-sandbox-moduli-e-pavimento.md) (il kernel come pavimento) · Riferimenti: la richiesta dell'autore in [`docs/userchats/to-do-2026-12-23.md`](../userchats/to-do-2026-12-23.md), lo studio [`docs/design/confine-kernel-universo.md`](../design/confine-kernel-universo.md) (T768), le domande [D/T768](../pipeline/domande/T768.md), il dettaglio [`docs/architettura/confine.md`](../architettura/confine.md)

## Contesto

QUINE42 deve crescere coi crediti che i giocatori spendono nei loro universi: meccaniche che si compongono, economie, infrastrutture, giochi
dentro il gioco, scritti dal Concilio e condivisi fra universi. Perché il Concilio li possa scrivere, ciò che fa il gioco deve stare dove il
Concilio arriva: nei moduli e nei dati del seme (`universe/`) e degli universi (`universes/<nome>/`), sopra primitive del kernel generali.

Il 23/12/2026 l'autore ha deciso il principio. Lo studio T768 ha misurato dove siamo:

- `src/kernel/` ha 216 file e 117 251 righe; il Lua del seme ne ha 1 320. Del kernel, il 7,9 % è dominio (la gente del mondo, i cataloghi, i
  vocabolari); in più il kernel riconosce le cose di un mondo dal nome, con 111 espressioni regolari su parole italiane e inglesi in 26 file.
- Il contratto fra il kernel e gli universi è scritto a mano in otto posti, e fra loro non tornano: 14 scollamenti, fra cui una funzione Lua
  che l'Ingegnere non conosce (`world.free_real`) e due schemi che nessun compito del Concilio scrive (`precincts`, `delves`).
- Un attraversamento fra Lua e il kernel costa 4-14 µs, mille volte una chiamata TypeScript: non tutto ciò che è dominio sta bene in Lua.
- Un universo già nato segue il seme solo nei file che non ha toccato; ogni universo cancella alla Genesi i moduli d'esempio del seme, e un
  file cancellato non torna.

## Decisione

1. **Il principio.** Una funzionalità di gioco (un sistema, un comportamento, una meccanica, un catalogo, un contenuto) nasce nel seme o in un
   compito del Concilio, scritta con le stesse primitive che il kernel espone agli universi. Ogni universo nuovo la eredita; chi la scrive
   collauda il kernel usandolo.

2. **Il confine.** Nel kernel (`src/kernel/`, `src/mj/`, `src/render/`, `server/`) entra solo ciò che ha almeno una di cinque ragioni, e chi
   lo mette lì dice quale:
   - **K1, autorità**: chi può fare che cosa, chi paga, che cosa esce a un client, che cosa arriva al disco (regole 6, 8b-8j, 9);
   - **K2, invariante**: ciò che vale in ogni universo qualunque cosa scriva: il validatore e le prove, la quarta parete, il pavimento, la
     regola 10 (regole 0, 2, 7, 10);
   - **K3, budget**: lavoro per casella, per voxel o per entità a ogni tick, o in un worker;
   - **K4, derivazione**: ciò da cui si ridisegna il mondo già visto (il caso, gli hash, la posa dei layout, le generazioni di prima);
   - **K5, primitiva**: un meccanismo generale, senza nomi di dominio, che almeno due contenuti usano, uno dei quali nel seme.

   Mai logica o nomi di un dominio specifico nel kernel.

3. **Nel seme, i dati prima di Lua.** Tre forme, in ordine di preferenza: dati (un modulo `data` col suo schema nel validatore), programma
   (MarkovJunior), Lua (a eventi o a ritmo lento). Un sistema Lua che farebbe più di duecento attraversamenti dell'Host a tick è del kernel
   (K3).

4. **Un campo dichiarato, non un nome.** Il kernel non riconosce le cose di un mondo dalle parole del loro nome: legge un campo che il
   Concilio scrive e il validatore esige. Le espressioni regolari su parole di un mondo che ci sono non crescono; restano dove riparano un
   universo di prima.

5. **La regola di processo.** Per ogni funzionalità di gioco chi pianifica progetta prima come starebbe nel seme o nel Concilio. Un task sul
   kernel si apre solo se manca una primitiva generale, o per una delle altre quattro ragioni, e lo dice nel suo blocco (la riga
   `- Confine:`); chi lo esegue dice nell'esito che cosa ha toccato e che cosa ha esposto (la riga `CONFINE:`, T769). Una primitiva nuova è
   generale, ha i suoi tetti, e il primo che la usa è un modulo del seme.

6. **Il Contratto.** Il punto di contatto fra il kernel e gli universi ha quattro facce: l'API Lua con gli hook, i componenti e gli effetti;
   gli schemi dei manifest e dei dati; i linguaggi MarkovJunior; le capacità degli agenti del Concilio. Chi ne tocca una le allinea tutte
   nello stesso task. È ciò che la `Y` della versione del kernel conta (ADR-0136): aggiungere una riga è `Z`, toglierla o cambiarne il senso è
   un contratto nuovo.

7. **Il seme negli universi già nati.** Un modulo del seme che porta logica o dati di cui il kernel ha bisogno non è un esempio (non ha
   `origin`). Niente di K1 o K2 va nel seme. I dati che entrano nella derivazione di un luogo seguono la regola degli ambienti (ADR-0211).

## Le eccezioni

- I **validatori dei contenuti generati** restano nel kernel anche quando parlano di dominio (mestieri, società, trame, imprese): sono K2.
- I moduli **`core.*`** sono del seme e il kernel li cita per nome.
- La **corona e lo studio** sono del kernel.
- I **modelli locali** (`ai/mock*.ts`) restano: sono lo strumento dei test e il gioco offline.
- Le **meccaniche fisiche, la regola 10 e il multigiocatore** non si spostano.
- Il **pregresso** si sposta coi suoi task, non in ordine sparso; ADR-0342 e la catena delle scale non cambiano.

## Che cosa resta aperto

> Chiuso il 23/12/2026: l'autore ha risposto (1 A, 2 A, 3 A, 4 A, 5 B, 6 A, 7 A, 8 A) e le risposte sono in
> [ADR-0416](0416-il-contratto-vivente.md). Ciò che segue è com'era al momento della decisione.

Ognuno di questi punti dipende da una risposta dell'autore a [D/T768](../pipeline/domande/T768.md); lo studio ne dà la proposta.

- **Quanto in Fase I** (domanda 1): tutta la catena, o il minimo per la `1.0.0`.
- **La gente del mondo** (domanda 2): come dati e politica a eventi, o portata in Lua riga per riga.
- **Chiedere al Concilio da Lua** (domanda 3): quali generi di richiesta, con la manopola a 0.
- **Le librerie `lib.*`** (domanda 4).
- **I timbri** (domanda 5): dieci forme nei dati, due procedure nel kernel.
- **Il Contratto come registro e come test, e le sezioni «Manifest» e «API Lua» fuori dal nucleo** (domanda 6).
- **L'Ingegnere a turni** (domanda 7): i livelli, i tetti di spesa.
- **Il cricchetto sulle parole** (domanda 8): il punto 4 qui sopra come conto che non cresce, controllato da un test.

## Conseguenze

- La norma sta in una riga della panoramica e in una del nucleo; il criterio, la regola di processo e le eccezioni in
  [`docs/architettura/confine.md`](../architettura/confine.md); `docs/pipeline/pianifica.md` e `orchestra.md` la chiedono a chi pianifica.
- Finché il registro del Contratto e il suo test non ci sono, il Contratto si controlla col prototipo
  (`lab/scripts/contratto-matrice.ts`): chi tocca una faccia lo lancia prima di consegnare.
- Il kernel smette di crescere di dominio; cresce di primitive. Le righe che escono dal kernel sono poche (il dominio è il 7,9 %): il
  guadagno è in ciò che da qui in poi nasce fuori.
- Ogni primitiva nuova apre una superficie: ha i suoi tetti, il suo test in `tests/sicurezza/`, e dove serve la sua voce nel registro delle
  vulnerabilità (lo studio, § 11).
- Nessun codice del gioco cambia con questo ADR: la versione del kernel resta quella che è.
