# ADR-0443 — I cataloghi nei dati del seme: `world.settings`

Data: 2026-12-26 · Stato: accettato (task T778) · Riferimenti: ADR-0134 (le ambientazioni della Genesi), ADR-0364 (i mezzi della sua
ambientazione), ADR-0389 (i mobili che la libreria non ha), ADR-0394 (l'arredo per unità), ADR-0415 (prima nel seme, poi nel kernel), ADR-0417 (il
Contratto vivente), ADR-0423 (i moduli di base), ADR-0441 (i timbri nei dati), studio `docs/design/confine-kernel-universo.md` § 6.1

## Contesto

Tre file del kernel erano cataloghi del mondo d'esempio scritti in TypeScript: `themes.ts` (i sette temi della Genesi, con la natura e le premesse
delle acque, e gli ambienti senza epoca), `rides.ts` (i mezzi che la gente di ogni ambientazione guida), `furniture.ts` (i mobili che ogni funzione
di una stanza vuole). Mezzi e mobili si riconoscevano nei nomi della libreria con 34 espressioni regolari. Un'ambientazione nuova, o un mondo che
volesse le amache al posto dei letti, chiedeva un task sul kernel.

Due vincoli. La schermata della Genesi, il generatore e `upgradeFromSeed` leggono i temi **prima che un universo esista**. E un'espressione regolare
in un file di `modules/`, che il Concilio può scrivere e che il kernel eseguirebbe su ogni nome, è una superficie nuova: il motore di JavaScript non ha un
tetto al tempo.

## Decisione

1. **Un modulo di base, `universe/modules/world.settings/manifest.json`** (`kind: "data"`, senza `origin`), con cinque campi:
   - `themes`: i temi per id (`name`, `text` a righe, `nature`, `hydro`), nell'ordine della schermata; il primo è quello del seme;
   - `timeless`: gli ambienti del seme senza epoca;
   - `rides`: i mezzi per id del tema, e `own` per un tema scritto a mano (`key`, `medium`, `request`, `words`; senza `words` vale ogni mezzo del suo
     mezzo di trasporto);
   - `furniture`: i generi di mobile per chiave, il più necessario prima (`uses`, `essential`, `home`, `used`, `request`, `words`); un genere senza
     `request` si riconosce soltanto (la cassa, le botti);
   - `rooms`: ciò che una funzione (`use`) o una zona (`zone`) di un complesso prende quando lo Scenografo non l'ha arredata: `things`, un genere
     di `furniture` o parole sue, e `count`. Erano altre espressioni di `complexinterior.ts`, che il cricchetto delle parole non vedeva
     (vedi le conseguenze): il file si toccava comunque, e per la risposta 8 A dell'autore chi lo tocca le porta nei dati.
2. **Liste di parole, mai espressioni** (`src/kernel/wordlists.ts`): per lingua, `words` (parole intere) e `stems` (radici), anche frasi di al più quattro
   parole di cui solo l'ultima può essere una radice. Il kernel spezza il nome in parole una volta e confronta (uguaglianza, `startsWith`). Il validatore
   ammette solo minuscole, cifre e uno spazio fra le parole di una frase, con tetti a quante e a quanto lunghe (`WORD_LIMITS`). Le parole che legano un
   nome a ciò a cui appartiene («del», «with»: dove finiscono le prime parole del nome di un mezzo) sono grammatica, non mondo: `LINK_WORDS` in `language.ts`,
   accanto alle parole funzionali.
3. **I temi si leggono sempre dal seme impacchettato**, mai dalla copia dell'universo: `WORLD_THEMES`, `themeOfText`, `seedAged`, `TIMELESS_LAYOUTS` tengono la
   loro firma e importano il solo JSON del modulo. È il kernel a sapere di che seme è fatto, e un universo si riconosce dal testo del suo tema parola per
   parola: un test tiene le impronte dei sette testi.
4. **Mezzi, mobili e stanze sono dell'universo** (`src/kernel/settingsdata.ts`: `ridesOf`, `furnishingOf`): la sua copia sopra quella del seme, voce per voce; se
   un campo non regge, o il modulo manca, tutto quel catalogo è del seme, col guasto `seed:world.settings`. Le funzioni di prima (`settingRides`,
   `wantedFurniture`, `furnitureKind`, `complexSeedInterior`, `completeUseRules`) prendono il catalogo come ultimo argomento, il seme se non è detto.
5. **Il direttore della libreria e le stanze leggono lo stesso catalogo** (`Forms.furnishing`): ciò che il direttore chiede alla Fucina è ciò che le regole
   delle stanze riconoscono e posano. Le stanze di un complesso le tesse anche il client: del modulo gli arrivano, nominati, `words`, `essential` e `used`
   dei mobili e le stanze (`src/session/files.ts`, regola 8f); richieste, mezzi e temi restano a casa. Server e client decidono sugli stessi soli
   campi se la copia regge (`FURNISHING_FIELDS`), così una richiesta guasta non dà due arredi diversi.
6. **La fusione**: `themes`, `rides`, `furniture`, `rooms` sono fra i campi per chiave (`KEYED`): un universo che ha riscritto il manifest tiene le sue voci e riceve
   le nuove. Non sono campi da cui si derivano i luoghi (`PLACE_FIELDS`): il master può riprendere il file dal seme.
7. **I cataloghi stanno solo nel loro modulo**: il validatore rifiuta quei campi altrove, perché il kernel li legge da un percorso solo.

## Conseguenze

- **Le liste sono le espressioni di prima, parola per parola**: `tests/world-settings.test.ts` sviluppa le 34 espressioni (e quelle delle stanze) nelle parole
  che ammettono e le confronta con le liste; poi le risposte su 1 037 nomi, quelli di modelli e moduli dei nove universi (le sei copie della run 4 e i tre
  mondi di T743). Le espressioni di prima restano, ferme, in `tests/cataloghi-di-prima.ts`. Due differenze volute, che nessun nome delle librerie tocca:
  `bigh[ae]` diceva «bigha» e non «biga», `pan(c|ch)[ae]` diceva anche «pancha» e «pance».
- **Sui nove universi, prima e dopo** (`lab/scripts/cataloghi-registra.ts`, il codice del commit di base in una copia): stessi mezzi e mobili mancanti,
  stessi interni di **413 complessi**, 0 differenze.
- **Il cricchetto** scende da 96 a **62** espressioni, da 22 a 20 file. Il contatore ha un punto cieco: lo scanner si perde nei file con un testo a modello
  (`` `…${…}…` ``), e in `complexinterior.ts` ne contava zero dove ce n'erano 13 (ora nessuna). Contate dall'albero del codice, in `src/kernel/` erano 224 e sono
  **177** in 33 file (67 nei modelli locali): correggere il contatore alza le righe di molti file, ed è un task suo.
- **Un campo nuovo del Contratto senza un compito che lo scriva**: il Concilio riempie la libreria con ciò che il catalogo dice mancare, non scrive che cosa un mondo
  deve avere. Lo scrivono l'autore nel seme e il master nel suo universo. Un compito del Concilio ha lo schema e il validatore già pronti.
- `HYDRO_DRY` resta anche in `hydro.ts`, che lo dà a ogni terra asciutta: il Far West ne ripete i quattro numeri nei dati, e un test li tiene uguali.
- Il contratto non si rompe: sale solo la `Z` (`0.14.62`).

## Alternative scartate

- **Un campo solo `settings`** con i cataloghi dentro: la fusione per chiave di `mergeKeyed` guarda il primo livello; un universo che cambia un mezzo non riceverebbe
  più nessun mobile nuovo.
- **I cataloghi in ogni modulo dati**, come `stamps`: temi e stanze si leggono dai soli file, prima dei moduli e nei client; un percorso solo dice da dove.
- **Le lingue del solo mondo**: gli id del seme sono inglesi e i nomi italiani, e oggi si leggono insieme; si leggono tutte le lingue della lista.
- **Le radici delle stanze uguali a quelle dei mobili** (la camera d'albergo col baule, la taverna col desco): più semplice, ma cambierebbe l'arredo dei complessi
  che ci sono.
