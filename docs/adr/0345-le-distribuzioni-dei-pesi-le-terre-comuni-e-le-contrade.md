# ADR-0345 — Le distribuzioni dei pesi, le terre comuni e le contrade

Data: 2026-12-04 · Stato: accettato (task T661 del backlog, il passo L2 della catena di
[`docs/design/mondo-dalla-libreria.md`](../design/mondo-dalla-libreria.md) § 9 e § 13) · Riferimenti: ADR-0342 (la direzione), ADR-0344 (il
compositore, i pesi di ripiego), ADR-0302 (i quartieri dei complessi, il modello dei pesi per nome), ADR-0229 (le isole di un arcipelago, il
reticolo spostato dal seme), ADR-0055 (i semi condivisi), ADR-0153 (la lingua interna)

## Contesto

Il compositore di ADR-0344 sceglie alla pari: gli ambienti liberi luogo per luogo (le terre comuni a macchie), la struttura del lotto più
grande fra quelle della libreria, le cose dal loro `spawn`. L'autore vuole che i contenuti si distribuiscano «in proporzione coerente», e i pesi
veri non si ricavano dai piani di una generazione (lo studio, § 3.5): li deve scrivere il Cartografo. Servono un posto dove stanno, un modo di
leggerli che non dipenda da quante voci ha la libreria, e una continuità fra i luoghi fuori dalle regioni che non dipenda dall'ordine in cui si
esplora.

## Decisione

1. **Gli assi chiusi** (`src/kernel/distributions.ts`): il **ruolo** di una struttura o di una cosa (`ROLES`, quindici valori in inglese) e il
   **bioma** della bozza su cui sta un ambiente (`BIOMES`: `grassland`, `forest`, `jungle`, `sand`, `snow`, `mountain`, `water`). L'IA li sceglie
   da un elenco nello schema; il validatore rifiuta il resto (`voiceErrors`, `biomeErrors`). I tag liberi nella lingua del mondo restano.
2. **La voce** dice `role` e `weight` (0-10, 1 se non lo dice): una struttura nella sua voce di `models/index.json`, una cosa nel manifest
   (`entity` o `item`); un ambiente dice `biome` (uno o più). Un luogo è del bioma che ha più caselle nella sua bozza (`placeBiome`).
3. **La distribuzione** pesa i tag, mai le voci, in un modulo di dati dell'universo (`world.distributions`, regola 5): `distributions`
   (`id`, `name`, `structures` e `things` ruolo → peso, `entries` id → fattore, `quarter`) e `commons` (`environments` ambiente → peso, e i
   ruoli). La regione dice la sua (`region.distribution`). Una distribuzione scritta non cambia: una regione che vuole altri pesi ne ha una nuova.
4. **Il sorteggio a due livelli** (`drawVoice`): un tag per la sua quota fra i tag che hanno una voce, poi una voce del tag per il suo peso. Il
   peso del tag è una quota, quello della voce è relativo dentro il tag: «abitazioni 60» resta sei luoghi su dieci quante che siano le abitazioni
   della libreria, e una voce nuova entra senza riscrivere niente. `none` è la casa comune del lotto più grande; `other` sono le voci senza ruolo
   o di un ruolo che la distribuzione non nomina, a peso 0 se un ruolo nominato ha voci e la distribuzione non lo dice, 1 altrimenti (una
   libreria ancora senza ruoli non resta spoglia). Le cose sono tante quante dicono le loro regole `spawn`, e ognuna si tira così, col peso per la
   probabilità e i tentativi della sua regola.
5. **Le terre comuni e le contrade**: fuori dalle regioni il luogo è nella contrada del punto più vicino di un reticolo di lato 4 luoghi spostato
   dal seme (`wardOf`), come le isole di un arcipelago. La contrada tira il suo ambiente una volta, dal bioma della bozza del generatore al suo
   centro, coi pesi delle terre comuni; un luogo la cui bozza è di un altro bioma, su cui quell'ambiente non sta, tira il suo; dove nessun ambiente
   pesato sta, alla pari come in L1. Tutto è funzione del seme, del luogo e della libreria: due macchine che esplorano in ordine diverso
   compongono lo stesso mondo.
6. **Il quartiere** dei complessi di una regione: il suo, altrimenti quello della sua distribuzione.
7. **La Genesi**: dopo l'atlante il Cartografo scrive le distribuzioni (`genesis.distributions`, una riga del censimento, non regolabile come
   ogni compito della Genesi); il kernel le valida, rimanda i motivi una volta, tiene ciò che regge, una distribuzione per volta, e scrive
   `region.distribution`. Gli ambienti della Genesi dicono il loro `biome`. I modelli locali rispondono con una terra abitata, una selvaggia e le
   terre comuni.
8. **Senza distribuzioni** (ogni universo di oggi) si compone come in ADR-0344, anche con ruoli, pesi e biomi sulle voci.

## Alternative scartate

- **La probabilità di una voce come prodotto semplice del suo peso per quello del suo tag**: la quota di un ruolo dipenderebbe da quante voci
  ha; con dieci botteghe e un'abitazione «abitazioni 60» non sarebbe più vero, e ogni voce nuova sposterebbe le proporzioni.
- **Le voci senza ruolo sempre a 0 dove c'è una distribuzione**: fino a L5 le strutture non hanno ruolo, e i mondi nuovi avrebbero le sole case
  comuni nei luoghi composti.
- **Le contrade guardando i vicini già composti** (l'ambiente del luogo accanto): il mondo cambierebbe con l'ordine dell'esplorazione.
- **Il bioma del centro dalla bozza del luogo caricato**: un luogo pianificato col clima di prima (ADR-0261) ha un'altra bozza; si usa sempre
  quella del generatore.
- **Le distribuzioni dentro la chiamata dell'atlante**: lo schema già lungo dell'atlante e i pesi in un solo tentativo; una chiamata sua
  rimanda i motivi senza ridisegnare la geografia.
- **Le distribuzioni nel seme di Valmora**: il seme resta senza, e compone come L1.

## Conseguenze

- I pesi delle persone per luogo e la quota dei luoghi con un nome proprio (lo studio, § 9.2) arrivano con le riserve (L3, L4); i ruoli delle
  strutture scritti alla Genesi e gli interni per ruolo con L5; l'arricchimento che disegna regioni nuove su contrade mai viste con L7.
- Gli universi di oggi non hanno il modulo: niente cambia finché il giro del generatore (L11) non lo scrive.
- Kernel 0.13.28: campi facoltativi in più (manifest, indice dei modelli, ambienti, atlante), gli universi restano buoni. Sicurezza: nessuna
  superficie nuova (nessuna rotta, nessun campo al client oltre l'atlante e i moduli che già escono, nessuna API Lua; il modulo passa dal validatore).
