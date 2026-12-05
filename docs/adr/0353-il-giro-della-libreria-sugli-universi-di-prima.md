# ADR-0353 — Il giro della libreria sugli universi di prima

Data: 2026-12-05 · Stato: accettato (task T669 del backlog, il passo L11 della catena di
[`docs/design/mondo-dalla-libreria.md`](../design/mondo-dalla-libreria.md) § 13) · Riferimenti: ADR-0342 (la direzione), ADR-0143 (la
generazione differita), ADR-0216 e ADR-0296 (i modi della rigenerazione), ADR-0345-0352 (la catena), ADR-0130 (le mancanze); le risposte
dell'autore in [`docs/pipeline/domande/T659.md`](../pipeline/domande/T659.md) (2 A e 6)

## Contesto

I sei universi generati dalla coda fra il 30/11 e il 3/12 (`neapolis`, `orichalcum`, `sidera`, `aurora`, `astra`, `thalassa`) sono nati prima
della catena di ADR-0342: la loro libreria non ha i pesi delle regioni né delle terre comuni, né la riserva dei nomi né quella degli individui,
né gli interni per ruolo; le strutture non dicono il ruolo, e molte hanno per concetto un nome proprio («il forno di mastro Abbondio»); gli
individui non hanno il repertorio che dicono senza il Concilio; tre o quattro tipi di personaggio della Genesi non sono nessuno; le promesse
della bibbia non sono legate. Con una via sola (ADR-0352) il kernel compone dalla libreria ogni luogo nuovo: in questi universi comporrebbe
luoghi senza nome proprio, senza gente e con poche strutture. In più `orichalcum` e `sidera` hanno degli estranei (§ 3.6 dello studio): piani di
un altro mondo, individui dei modelli locali e di un mondo che la cartella aveva prima, e otto trame che riguardano solo loro.

## Decisione

1. **Un modo della rigenerazione**: `npm run genera -- <universo> --rigenera libreria [--libreria n] [--tetto %]`, con la coda degli abbonamenti,
   il tetto per universo, il cancello, il progresso (`rigenera-libreria`) e gli arresti della generazione differita; mai con un mondo acceso.
   Il tag di prima è `prima-del-giro-della-libreria` (`BEFORE_LIBRARY_ROUND`), messo prima della pulizia.
2. **La pulizia degli estranei sta sul disco**, prima del giro: `lab/scripts/pulisci-offline.ts --estranei [--scrivi]` toglie i piani salvati
   sotto l'impronta di un altro mondo (il kernel non li legge mai), gli individui di un tipo che il mondo non ha e quelli dei modelli locali coi
   legami degli altri verso di loro, le trame i cui individui sono tutti tolti; gli ambienti con cui l'universo è stato generato restano (la
   pulizia degli ambienti medievali di T454 vale solo senza `--estranei`). Un commit nell'universo.
3. **I passi del giro** (`libraryRoundSteps`, `src/kernel/libraryround.ts`), in quest'ordine:
   - `giro:bibbia`: le promesse della bibbia, come le scrive la Genesi da T667 (`biblePromises`);
   - `giro:voci:<n>`: il Cartografo rivede dieci strutture alla volta che non dicono il ruolo (`library.review`, `reviewStructures`): il ruolo
     su un asse chiuso (`BUILDING_ROLES`), un nome comune, se è unica. Il kernel scrive il ruolo su ogni voce della struttura; un'unica tiene le
     sue parole, dice `unique` e `dressed` nel primo luogo che già la veste; le altre prendono il nome comune come concetto, con cui un luogo
     nuovo le chiede, e tengono il concetto di prima in `was` (solo il kernel lo scrive): la voce tiene il suo id e i piani di prima la
     ritrovano per quello (`reusableOf` guarda anche `was`), anche dove l'id non viene dal concetto (le strutture del seme di aurora). Un nome comune con un nome proprio dentro
     (una maiuscola dopo la prima parola), un testo fuori dalla quarta parete o il nome di un'altra struttura tornano una volta col motivo;
   - `giro:repertorio:<n>`: il Narratore scrive il repertorio di sei individui alla volta nati prima di T664 (`library.repertoire`,
     `writeRepertoires`), da ciò che il mondo dice di ognuno, senza fatti nuovi; almeno quattro righe, dentro la quarta parete;
   - `giro:tipo:<id>`: per ogni tipo di personaggio che non è nessuno, né nel registro né nella riserva, un nucleo della riserva con qualcuno di
     quel tipo (`peopleOfKind`, il `library.people` di ADR-0350 con il tipo chiesto): la risposta 2 A dell'autore. Lo posa il compositore in un
     luogo nuovo; i luoghi già scritti non lo posavano;
   - poi il direttore della libreria su tutto il mondo, senza tetto orario (`libraryDirectorSteps`, lo stesso della generazione): pesi, nomi,
     nuclei, gli interni dei ruoli che le strutture ora dicono, le strutture dei ruoli che i pesi chiedono, le promesse appena legate.
4. **Due compiti nuovi nel censimento**, solo nel giro: `library.review` (Cartografo) e `library.repertoire` (Narratore), alla manopola dei luoghi
   come gli altri della libreria; la risposta dei modelli locali per i test. Non fanno carte: rivedono ciò che c'è.
5. **Le misure** prima e dopo con `lab/scripts/libreria-mondo.ts`, che da qui conta anche ciò che la catena ha aggiunto (la sezione `catena`:
   distribuzioni, nomi e nuclei di riserva, repertori, ruoli e unicità delle strutture, interni per ruolo, promesse); le tabelle in
   [`lab/banco/libreria-mondo/giro.md`](../../lab/banco/libreria-mondo/giro.md).

## Conseguenze

- Gli universi restano del loro contratto (0.13): niente migrazione, il kernel sale di incremento (0.13.38).
- Un concetto rinominato cambia solo come i luoghi nuovi chiedono la struttura: i piani di prima la vestono per il concetto di prima (`was`).
  Le prime quattro voci girate senza `was` lo hanno ricevuto da `lab/scripts/giro-was.mjs`, confrontando l'indice col tag di prima.
- Il giro si può rifare: un passo fatto non torna (il progresso), una struttura con il ruolo, un individuo col repertorio e un tipo con qualcuno
  non si chiedono più.
- Sicurezza: nessuna superficie nuova (file già ammessi dell'universo, `models/index.json` e `world/people.json`, scritti con un commit del
  Concilio; niente al client).
