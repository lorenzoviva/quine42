# ADR-0281 — I modelli di MarkovJunior di mxgmn come esempi dello Scultore

- **Stato**: accettato
- **Data**: 2026-11-28
- **Task**: T536 (A1-11 della catena di [`docs/design/markov-allineamento.md`](../design/markov-allineamento.md), § 4 e § 8; la risposta 7
  dell'autore in [`docs/pipeline/domande/T500.md`](../pipeline/domande/T500.md))
- **Estende**: ADR-0239 (lo Scultore a specialità, il sistema in parti stabili), ADR-0263 e ADR-0278 (la semantica dell'originale, accesa dal
  contratto 0.11); accanto agli esempi della libreria di T467

## Contesto

Lo Scultore impara dagli esempi in fondo al suo sistema: dal T467 un modello scritto a mano della classe e il migliore dell'universo
(`examplesFor`). Dal contratto 0.11 il nostro motore fa girare i programmi di MarkovJunior di mxgmn voxel per voxel come l'originale: i modelli
del suo repository possono insegnare la crescita a regole, che i nostri programmi usano poco (le forme come corpo intero, § 5 dello studio).
Ma i soli edifici dell'originale (CarmaTower, SeaVilla, ModernHouse) sono lunghi 17-31 mila caratteri, oltre `EXAMPLE_CHARS`. L'autore ha
risposto (7, 26/11): A, con **un estratto** di 2-3 mila token per i modelli grandi, mai il modello intero; i terreni piccoli interi.

## Decisione

1. **Una terza fonte di esempi, per mestiere** (`originalExamples`, `ORIGINAL_EXAMPLES` in `src/kernel/agents/sculptor.ts`): un file del
   seme in `prompts/agents/sculptor/mxgmn/`, con la `LICENSE` MIT di Maxim Gumin accanto e la riga di attribuzione nel testo che il modello
   legge. Senza note per chi lo scrive (`withoutNotes`), vuoto per un universo col prompt di prima (senza `CORE_MARK`) e per un file più lungo
   di `EXAMPLE_CHARS`. Arriva agli universi di prima come ogni file nuovo del seme.
2. **Il Paesaggista** legge tre terreni del repository interi, così come l'originale li scrive: Hills (la terra che cresce a caso, poi una
   `convolution` che leviga), River (due fronti che si incontrano, le rive, il bosco), OpenCave3D (il rumore a moneta e l'automa che fa le
   grotte). Nel nostro dialetto (solo lettere) e con la semantica del contratto 0.11 crescono voxel per voxel, coi passi e la fine, come il
   C# dell'originale sui tre semi di `uscite.json` (`tests/sculptor-mxgmn.test.ts`).
3. **Il Capomastro e l'Architetto** leggono un estratto commentato di SeaVilla e ModernHouse: solo ciò che cresce a regole, quattro `markov`
   (i ponti con una testa che prova e si disfa, la via che la sua meta ferma, i corridoi fra le porte a coppie, il camminatore che apre le
   porte fra le stanze), ogni elemento dell'originale nel suo ordine (il test lo controlla, e che ogni pezzo compili e giri nel nostro
   dialetto); i modelli interi girano come l'originale in `tests/mj-conformita.test.ts`. 1 538 token, entro i 2-3 mila della risposta.
4. **Niente `wfc`** (Apartemazements e PillarsOfEternity, che il § 4 dello studio proponeva): una `wfc` fa la sua scatola, e il prompt delle
   strutture la esclude; mostrarla al Capomastro e all'Architetto insegnerebbe ciò che i controlli rifiutano.
5. **Agli altri mestieri niente**: l'originale non ha mobili, figure, capi né mezzi; le azioni scrivono `<action>`.
6. **Il posto nel sistema**: una parte stabile dopo la sezione del mestiere (per l'Architetto dopo il suo prompt) e prima degli esempi della
   libreria, che cambiano quando arriva un modello migliore: questa non cambia mai, e la cache la tiene. Su OpenRouter ha il suo segno: una
   richiesta del Capomastro va in quattro parti segnate, quante `MAX_CACHE_MARKS` ne concede. `data.example` della risposta offline resta il
   primo esempio della libreria.
7. **I token** (`lab/scripts/prompt-tokens.ts -- --scultore --conta`, che conta la parte nuova; `docs/design/scultori-specializzati/misure-a1-11.md`):
   +799 a ogni richiesta del Paesaggista, +1 538 del Capomastro e dell'Architetto, gli altri uguali. Kernel 0.11.3.

## Conseguenze

- Lo Scultore vede programmi che crescono a regole scritti dall'autore di MarkovJunior, nella semantica che il nostro motore ha; che ne scriva
  di più vari lo dirà la prova di A1-14 (pagata, con l'autore).
- Un universo può riscrivere i suoi file (`prompts/` non è del Concilio, regola 8f): li riceve dal seme finché non li tocca.
- Un nuovo esempio di mxgmn: un file in `prompts/agents/sculptor/mxgmn/`, una voce di `ORIGINAL_EXAMPLES`, e il test che lo fa girare
  contro `uscite.json` (intero) o che ne controlla gli elementi (estratto).
