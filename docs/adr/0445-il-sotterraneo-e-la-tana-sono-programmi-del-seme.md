# ADR-0445 — Il sotterraneo e la tana sono programmi del seme

Data: 2026-12-26 · Stato: accettato (task T780) · Riferimenti: ADR-0211 (timbri e ambienti a 16), ADR-0386 (il foglio e i programmi della catena
delle scale), ADR-0406 (gli ipogei), ADR-0415 (prima nel seme, poi nel kernel), ADR-0440 (le sale scavate non sono un lotto), ADR-0441 (i timbri nei
dati), ADR-0443 (gli ambienti senza epoca), studio `docs/design/confine-kernel-universo.md` § 6.2, D/T768 risposta 5 B seconda parte

## Contesto

Dopo ADR-0441 restavano nel kernel due disegni di un mondo solo: `dungeonPattern` (una scatola di roccia di 14 × 14 con quattro sale verso gli angoli e
corridoi a gomito) e `lairPattern` (un'ellisse di 12 × 10 col bordo rosicchiato). L'autore: «con A "dungeon" resterebbe nel kernel, invece di essere
specifico di aurora/orichalcum». E l'ambiente `dungeon` era fra quelli senza epoca: una Genesi con pochi ambienti lo teneva in qualunque mondo, una
metropoli del futuro compresa.

Un difetto l'hanno trovato le misure: **un timbro ha una scatola, e sta dove la scatola entra intera**. Nei luoghi di oggi passano un fiume, una via, un
dirupo. Nel mondo `orichalcum` nato in T743 le miniere erano disegnate in un luogo su nove; negli altri otto l'ambiente «miniera» era un prato.

Il vincolo è K4: un luogo non è salvato a caselle, si ridisegna dal piano e dal seme, e ciò che ci sta sopra è per casella.

## Decisione

1. **Una forma di `world.stamps` può essere un programma** (`StampDef.program`, le righe di un programma MarkovJunior), accanto a `rows` e `house`.
   `dug: true` dice che ciò che se ne cammina è scavato nella roccia; `least: [larghezza, altezza]`, la scatola che il disegno ha dove la terra è aperta.
2. **Il foglio è il luogo intero** (`src/kernel/stampprogram.ts`, sul foglio di ADR-0386), una lettera a casella. Il kernel prepara la terra: la cella
   vuota è sua, `H` no (il bordo, le caselle tenute, un edificio e la casella accanto, il vuoto, ciò che sta oltre un dirupo), `L` è un'acqua che può
   coprire. È il pezzo più grande, in uno, di ciò che è libero; col rilievo vero, su una terrazza sola. Il programma lascia le lettere dei ruoli, quelle
   delle griglie (l'acqua è `L`: i valori di un programma sono lettere), e i `codes` dell'ambiente dicono quale terreno è ogni ruolo. Così la stessa forma
   è una cripta di mattoni, una miniera di roccia nuda, una grotta di contrabbandieri con l'acqua di mare.
3. **Il kernel prova ogni disegno** (regola 10): un ingresso dalla sua terra, e tutto ciò che si cammina raggiunto da lì. Se non regge, il seme seguente,
   fino a quattro; fra quelli che reggono il primo grande almeno `least`, se no il più grande. Dove la terra è stretta il sotterraneo è piccolo: una sala
   di 3 × 3, una cella.
4. **Il layout sa che cosa è stato disegnato** (`StampCut`, `LayoutResult.halls`): unisce per primi gli ingressi, non taglia un sentiero nella roccia se c'è
   un'altra via, non fa un lotto delle sale, e ci mette le cose che il piano vuole dentro. Una porta in un muro che è roccia nuda è un varco.
5. **Il segno nel piano** è `ChunkPlan.stampPrograms`, scritto dal kernel su ogni piano nuovo. Un piano che non lo dice ha le due procedure, che restano in
   `stamps.ts` solo per questo: il validatore, la Genesi e il Cartografo stendono sempre i programmi, e nessun contenuto nuovo può chiedere le altre. Il
   solo timbro che è ancora una procedura è il porto.
6. **I due disegni**. *Il sotterraneo*: la prima sala dietro la porta, meglio se a sud, anche di 5 × 5 con quattro pilastri; dai suoi muri porte e
   cunicoli, dritti o a gomito, verso sale di 3 × 3, 4 × 3 e 4 × 2; celle addossate; una o due porte in più fra sale vicine, così si può girare; attorno
   una o due caselle di roccia. *La tana*: una cava rosicchiata con una rientranza, la bocca larga due caselle, una pozza dove è più larga, una o due
   colonne di roccia.
7. **Di chi sono: `EnvironmentDef.setting`**, uno o più nomi come in impianti e ipogei. `dungeon` è di `aurora` e `steampunk`, `dragon_lair` di `aurora`; `dungeon`
   esce da `timeless`. Una Genesi che ha scritto meno di tre ambienti tiene quelli senza epoca e quelli della sua ambientazione (`environmentFor`), coi
   codici che in quel mondo vogliono dire la stessa cosa (`fitStamps`). Al caricamento il seme non porta un ambiente a un mondo di un'altra
   ambientazione (`mergeKeyed`). Un universo nato tiene i suoi: i luoghi scritti com'erano, i nuovi coi programmi, che gli arrivano come ogni forma nuova.
8. **Un programma lo scrive l'autore**, nel seme, o il master nel suo universo. Il Cartografo continua a scrivere griglie (`new_stamps`): lo schema e il
   validatore per un programma ci sono, ma insegnarglielo costa prompt e giri di correzione che nessuno ha misurato.

## Conseguenze

- **I luoghi già scritti non si muovono**: 0 differenze di caselle, lotti, varchi e passi su 705 luoghi delle sei copie della run 4 (277 con un timbro), 243
  dei tre mondi di T743 (116) e 85 di un mondo offline salvato dal kernel 0.14.62 (`lab/scripts/timbri-registra.ts --ogni`). Le procedure danno gli stessi
  4 000 disegni, estrazioni comprese (`tests/timbri-a-programma.test.ts`).
- **Dove prima non c'era niente ora c'è**: composte oggi, le nove miniere di `orichalcum` passerebbero da una a otto (la nona è un lago con una via); sui
  118 luoghi di terra attorno alla partenza di due mondi di T743 si passa da 89 e 90 a 117. Nelle copie della run 4, nate prima dell'idrografia, dove un
  timbro può coprire il fiume, i conti restano quelli (97 e 100 luoghi su 106). Mai una porta che nessuno raggiunge né una sala divisa da un dirupo. Le misure e le foto: [`docs/catture/T780/README.md`](../catture/T780/README.md).
- **Su mille semi per ognuna di sette terre** i due programmi disegnano sempre, e ogni sala si raggiunge. In una terra aperta il sotterraneo è sempre almeno
  10 × 10, il lotto di una struttura Enorme; ma sulle sale non si posa una struttura (ADR-0440), e le caselle di sale sono da 29 a 57.
- **Un disegno prende da 5 a 30 ms**, una volta a luogo: gli ultimi 256 si tengono, perché un luogo si stende più volte mentre si compone.
- **Da ora sono derivazione anche `stampLand`, l'ordine dei tentativi, il seme di ognuno e i tetti**: chi li cambia ridisegna luoghi già visti, e vuole un segno
  nuovo nel piano. I programmi no: ogni universo ha i suoi in `world.stamps`, e un seme cambiato non li sostituisce (ADR-0211).
- **Una terra in più da guardare**: la prima versione della tana scavava una seconda cava dove un ruscello divideva la terra, e il kernel la scartava a ogni
  seme. L'ha detto il confronto coi luoghi dove la procedura disegnava, non i mille semi: chi scrive un programma lo guardi anche su un universo vero
  (`lab/scripts/timbri-a-programma.ts --universo`).
- Che cosa manca al programma: non vede le quote (non sa entrare nel fianco di un colle), né i varchi del luogo; non posa cose, come fanno i posti di un
  ipogeo; ha un piano solo.
- Sicurezza: V-079. Contratto: `program`, `dug`, `least` in `stamps`, `setting` in `layouts`; sale la `Z` (0.14.65).

## Alternative scartate

- **Le regole nel mini-linguaggio degli ambienti** (`MjNode`): riscrive i codici dei terreni, non i ruoli, e non ha né cammini né unioni; ogni ambiente
  avrebbe portato il disegno intero nel suo programma, e il Cartografo lo avrebbe ricopiato.
- **I programmi in file del modulo** (`modules/world.stamps/dungeon.xml`), come quelli dei complessi: un file del seme segue il seme finché l'universo non lo
  tocca, e una correzione al disegno avrebbe mosso i luoghi già visti. Dentro il manifest vale la regola degli ambienti.
- **Scatole più piccole, o tre misure**: dove passa una via l'ambiente avrebbe ancora un buco, o una scatola che non c'entra col posto.
- **Ridisegnare anche i luoghi scritti**: chi abita, le cose posate e ciò che il viandante ha scavato sono per casella.
- **`dungeon` e `dragon_lair` in moduli della loro ambientazione**, come i complessi: un ambiente è una voce di `world.layouts`, che ogni Genesi riscrive; un
  campo dice la stessa cosa.
