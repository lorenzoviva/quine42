# ADR-0344 — Il kernel compone il luogo dove il Cartografo non pianifica

Data: 2026-12-04 · Stato: accettato (task T660 del backlog, il passo L1 della catena di
[`docs/design/mondo-dalla-libreria.md`](../design/mondo-dalla-libreria.md) § 13) · Riferimenti: ADR-0342 (la direzione: l'IA scrive la
libreria, il kernel compone il mondo), ADR-0222 (i modelli locali fuori dal loro mondo: un luogo senza piano restava bozza), ADR-0231 (il
luogo che il budget ferma), ADR-0245 (il raggio), ADR-0247 (le strutture vestite di nuovo), ADR-0156 (la sola lettura), ADR-0133 (le
manopole), ADR-0055 (i semi condivisi), ADR-0297 e ADR-0302 (i complessi e i quartieri)

## Contesto

Fino a qui un luogo nuovo era una chiamata al Cartografo (`chunk.plan`). Dove la chiamata non arrivava ai modelli del mondo succedevano tre
cose diverse, tutte cattive:

- **i modelli locali fuori dal loro mondo** (`?offline` su un universo del Concilio, ADR-0222): il luogo restava **bozza** trattenuta, per
  sempre in quella sessione. Offline un universo del Concilio si provava solo nei luoghi già fatti; oltre, il terreno del generatore;
- **la chiamata che va ai modelli locali** in qualunque mondo (un universo che si legge soltanto, chi paga senza crediti, la parte che la
  manopola dei luoghi non lascia passare): rispondeva `MockAiModels`, che scrive Valmora, e il kernel salvava il suo piano;
- **il Cartografo che non risponde** (tre risposte invalide, un errore): il piano di ripiego del kernel, «Terra senza nome», un ambiente a
  caso e una cosa per ogni regola `spawn` dei moduli, persone comprese, salvato per sempre.

ADR-0342 ha deciso che il piano di ogni luogo lo compone il kernel dalla libreria. Questo è il primo passo: il compositore, usato dove il
Cartografo non pianifica; col Cartografo vero non cambia ancora niente.

## Decisione

1. **Il compositore** (`composePlace`, `src/kernel/compose.ts`) è una funzione pura: dal seme del mondo, dal luogo, dagli ambienti che il
   Cartografo avrebbe avuto (`environmentsFor`: quello della regione, o quelli liberi che il clima ammette), dalle cose del catalogo con la loro
   regola di comparsa, dai frammenti delle rune e da ciò che un ambiente stende sulla bozza (i codici che lascia, le strutture che il suo lotto
   più grande tiene) scrive un `ChunkPlan` del formato di sempre. Ogni scelta è un'estrazione con un sale suo (`hash32(seed, cx, cy, sale)`,
   `pickWeighted`) sulle voci in ordine di id: lo stesso luogo due volte, o su due kernel con la stessa libreria, è lo stesso piano.
2. **I pesi di ripiego** (lo studio, § 9.4), finché la libreria non ha le distribuzioni: gli ambienti liberi alla pari; la struttura del lotto
   più grande alla pari fra quelle della libreria (`reusable`) che il lotto tiene per intero, ognuna alla taglia più grande che il lotto prende
   come la vestirebbe `claimSizes` (`structuresHeld`), e sempre «nessuna» fra le scelte (gli altri lotti hanno le case comuni); le cose dal loro
   `spawn`, sui codici che l'ambiente lascia, dentro dove stanno dentro, al più 6; da zero a due frammenti delle rune coi loro pesi (in una
   partita di molti nessuno che tocchi il tappeto o porti uno dei suoi legami, T37: un `speed` da solo è metà di `speed = speed`).
3. **Nessun testo che non sia del mondo**: il nome e la riga del luogo sono della regione, o dell'ambiente; nessuna persona (gli individui
   nascono dall'IA: senza riserva nessuno), niente a terra per nome (il bottino del terreno resta del kernel), niente per la Fucina.
4. **Il piano composto è un piano come gli altri**: passa da `validatePlan` (regola 2), riceve ciò che il kernel aggiunge a ogni piano nuovo
   (`finishPlan`: le strutture vestite col seme del luogo, il complesso del quartiere della regione, i segni, gli strati), prende il lotto di un
   blocco se il complesso lo chiede, si salva una volta e non si riscrive. Non è una carta: nessuno l'ha scritto, come un riempitivo. Un
   complesso estratto è il luogo: la struttura che il compositore aveva scelto per il lotto più grande non c'è più. Il quartiere lo dice la
   regione; se non l'ha scelto nessuno, i pesi del modulo, e su un pianeta nessun complesso: mai una chiamata.
5. **Dove compone il kernel** (`develop`): dove il Cartografo non pianificherebbe comunque (`composesPlaces`: i modelli locali fuori dal loro
   mondo, un universo che si legge soltanto, la manopola dei luoghi a zero, chi paga senza crediti, letti dai ganci del Concilio come li legge
   `Council.write`: la generazione differita gli toglie i crediti, ADR-0143, e il Cartografo resta), **ogni luogo caricato**, fuori dal raggio,
   dalla quota e dal ritmo, perché non costa; la parte che la manopola sotto 1 non lascia passare (la razione la tiene il kernel, una volta a
   luogo, e il Concilio non razionerà più `chunk.plan`); il Cartografo che non risponde. Il mare aperto, il vuoto, i blocchi e le regioni del
   master restano come prima, prima del compositore. Col Cartografo vero un luogo nasce come prima.
6. **Finisce il piano di ripiego** «Terra senza nome» (`fallbackPlan`). Una libreria che non ha niente con cui comporre un luogo (nessun
   ambiente) lascia la bozza, trattenuta.

## Alternative scartate

- **Il compositore anche col Cartografo vero, subito**: è la «via sola» di ADR-0342 (L9 della catena), che vuole prima le distribuzioni, le
  riserve dei nomi e degli individui e gli interni per ruolo; oggi online il mondo perderebbe i nomi propri e le persone.
- **Le contrade già qui** (gli ambienti delle terre comuni per celle di qualche luogo): sono di L2 con le distribuzioni e i biomi; qui gli
  ambienti liberi sono alla pari luogo per luogo, e le terre comuni sono a macchie finché L2 non c'è.
- **Comporre solo i luoghi in raggio**, come il Cartografo: il raggio serve a ciò che costa; un luogo composto non costa, e una bozza ai bordi
  della vista è proprio ciò che si vuole togliere.
- **Tenere il piano di ripiego per il Cartografo che non risponde**: un nome inventato e un ambiente a caso, salvati per sempre; il compositore
  fa lo stesso lavoro coi testi del mondo.

## Conseguenze

- Offline un universo del Concilio non ha più bozze: i luoghi nuovi li compone il kernel e si salvano nel suo repository (`maps/`), coi nomi
  delle sue regioni e dei suoi ambienti. Il punto 2 di ADR-0222 resta vero per gli individui (un personaggio senza individuo resta il suo
  archetipo) e per ciò che un luogo chiede al Concilio; per i luoghi lo sostituisce questo. La riga di stato del Concilio lo dice
  (`councilHeld`); la lobby dice che la parte dei luoghi che la manopola non lascia passare la compone il kernel.
- Misure su 300 luoghi di ognuno dei mondi del seme (il seme con la manopola a zero, e `neapolis`, `orichalcum`, `sidera` di
  `lab/banco/universi-cloud/`): 34-96 ms a luogo fra la composizione e la posa (il programma dell'ambiente gira una volta in più), nessuna
  chiamata, ogni piano valido e con la rete connessa (`tests/compositore.test.ts`).
- I ritmi che un luogo batte (pacchetti, abitanti, sessioni) restano come prima per i luoghi composti fuori dai modelli locali fuori dal loro
  mondo; ciò che si spegne senza il Concilio è di L6, il ritmo del mondo in pausa e il budget fermo restano bozze come prima (L6 li porta nel
  predicato unico).
- Trovati per strada, coi luoghi composti attorno ai luoghi dei test (non corretti qui): in una partita di molti il terreno del server e
  quello del client sottile differiscono di un livello in molte caselle (anche coi piani dei modelli locali di prima: il test dell'acqua ne
  confrontava 36 che coincidevano); a sidera una persona può passare il giorno accanto al centro solido del laboratorio del plasma, dove la
  via delle persone, a caselle, non trova la porta. I test che li toccavano (l'acqua in molti, i mestieri di sidera) tengono il mondo di
  prima: il master con crediti, le bozze attorno.
- Kernel 0.13.27: il formato dei piani non cambia, gli universi restano buoni. Sicurezza: nessuna superficie nuova (nessuna rotta, nessun
  campo al client, nessuna API Lua; il piano composto passa dal validatore come ogni piano).
