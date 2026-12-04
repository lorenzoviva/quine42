# ADR-0346 — La riserva dei nomi

Data: 2026-12-04 · Stato: accettato (task T662 del backlog, il passo L3 della catena di
[`docs/design/mondo-dalla-libreria.md`](../design/mondo-dalla-libreria.md) § 5 e § 13) · Riferimenti: ADR-0342 (la direzione), ADR-0344 (il
compositore), ADR-0345 (le distribuzioni, le contrade), ADR-0229 (le isole di un arcipelago), ADR-0236 (i pianeti), ADR-0025 (la quarta
parete), ADR-0055 (i semi condivisi)

## Contesto

Il compositore di ADR-0344 chiama un luogo come la sua regione o, nelle terre comuni, come il suo ambiente: mai un nome che inventa. L'autore
vuole solo nomi interi scritti dall'IA, legati a regione e tipo, mai combinati dal kernel; se mancano, niente nome inventato, e il nome arriva al
primo passaggio online. Il kernel però coniava ancora nomi a sillabe dal seme: un pianeta senza nome (`planetName`) e una persona il cui nome
somiglia a un altro quando i nomi del mondo finiscono (`freshName`, T462). Botteghe e acque non avevano un nome.

## Decisione

1. **La riserva** è un file della libreria, `world/names.json` (`src/kernel/names.ts`): `{ names: [{ name, kind, region?, fits?, description?,
   at? }] }`. `kind` su un asse chiuso (`place`, `complex`, `shop`, `water`, `island`); `region` l'id di una regione dell'atlante (assente: le terre
   comuni); `fits` un ambiente o un ruolo (ADR-0345) a cui il nome sta bene (assente: qualunque); `description` la riga di un luogo; `at` dove il
   nome è andato (`cx,cy` per un luogo, un complesso o un'insegna; `water:<regione>` o `water:ward:<i>,<j>`; `island:<id>`). Si legge senza
   fidarsi (`readNames`): ciò che non è un nome di un genere noto resta fuori, come un nome che somiglia a uno prima.
2. **I controlli dei testi del mondo** (`namesErrors`, regola 2): una riga di testo pulita (`cleanText`), la quarta parete (`metaBreak`), una
   regione dell'atlante e un `fits` del mondo, e nessun nome che **somiglia** a uno già scritto: regioni, isole, pianeti, persone e la riserva
   stessa (`alikeNames`: tutto il nome, senza accenti, maiuscole né punteggiatura, uguale o a una o due lettere; «Borgo Ardengo» e «Borgo Pietra»
   sono due nomi, «Borgo Ardengo» e «Borgo Ardenga» no).
3. **La Genesi la scrive**: dopo le distribuzioni il Cartografo scrive la riserva (`genesis.names`, una riga del censimento, non regolabile come
   ogni compito della Genesi; una carta della Genesi): per ogni regione un nome ogni due luoghi della sua area, due complessi, quattro insegne,
   un'acqua; per le terre comuni dieci luoghi sugli ambienti liberi e due acque; in un arcipelago le isole. Ciò che non regge torna una volta coi
   motivi; si tiene ciò che regge di entrambe le risposte. Niente regge: nessuna riserva. I modelli locali rispondono con nomi di nessun mondo in
   particolare.
4. **Il kernel assegna, non scrive** (`namePlace`, puro; `Kernel.nameComposed`): componendo un luogo tira, col seme del luogo, un nome libero
   della sua regione (solo se il luogo è dell'ambiente della regione; altrimenti delle terre comuni): prima quelli che stanno all'ambiente o ai
   ruoli delle sue strutture, poi quelli generici, mai uno pensato per altro. Un complesso tira prima un nome `complex`, che vale per i luoghi del
   suo blocco. La struttura del lotto più grande di ruolo `shop`, `craft` o `inn` tira un'insegna, scritta sul cartello del seme (`object.sign`;
   altrimenti la prima cosa del mondo che si legge, ferma e non una persona) posato fuori: «Leggi» la dice senza chiamate (il componente `sign`). Un luogo con acqua che si nuota dà all'acqua il nome
   `water` della regione (o della contrada), lo stesso per tutti i suoi luoghi, che il passaggio del mouse mostra. Un'isola senza nome prende un
   nome `island`. Il nome preso è segnato (`at`) e non torna più; il piano si salva col nome. Un piano composto che non si salva (il luogo è uscito dalla vista
   durante l'attesa) rende i nomi che aveva preso (`releaseNames`), tranne l'acqua e l'isola, che sono della regione.
5. **Il livello sotto**: finita la riserva il luogo si chiama come la sua regione, o come il suo ambiente, e il piano dice `unnamed`. La bottega
   non ha insegna, l'acqua non ha nome.
6. **Il nome che arriva dopo** (`Kernel.nameLate`): un luogo `unnamed` caricato quando la riserva ha un nome per lui lo prende, una volta, e il
   piano si salva di nuovo; i luoghi del suo blocco lo seguono. Niente insegna in un luogo già visto: sarebbe una cosa che prima non c'era.
7. **I nomi coniati finiscono**: un pianeta senza nome si chiama col suo nome comune nella lingua del mondo, il suo posto sotto l'orbita
   (`planetCalled`: «il secondo pianeta»); `freshName` prende solo dall'elenco dei nomi del kernel e, finiti quelli, niente: chi nasce non nasce,
   chi non si individua resta col nome del suo modulo, un viandante si chiama «Viandante», un omonimo nella riparazione della società tiene il suo.
   Il filtro dei nomi coniati (`coined.ts`, T462) non serve più e se ne va.

## Alternative scartate

- **Il nome nel compositore puro** (`composePlace`): il complesso si decide dopo (`askComplex`), e il nome di un complesso vale per il suo blocco;
  il nome si dà dopo, con una funzione pura sua.
- **Segnare i nomi presi anche in `composeAt`**: la console e i test chiedono lo stesso piano due volte; si segna solo il piano che si salva.
- **Un nome legato al luogo dal solo seme** (senza `at`): due luoghi tirerebbero lo stesso nome; la riserva è finita, e un nome dato una volta
  non torna.
- **Somiglianza sulla prima parola** (`similarNames` delle persone): «Borgo Ardengo» e «Borgo Pietra» sarebbero lo stesso nome; per i luoghi conta
  tutto il nome.
- **Un pianeta senza nome con un nome della riserva**: i pianeti li nomina la Genesi (ADR-0236), e quello che manca lo darà l'arricchimento
  (L7); fino ad allora il nome comune.
- **L'insegna anche nel nome che arriva dopo**: un cartello che compare in un luogo già visto contraddice ciò che qualcuno ha visto.

## Conseguenze

- Gli universi di oggi non hanno la riserva: i luoghi composti restano col nome della regione o dell'ambiente, segnati `unnamed`, finché il giro
  del generatore (L11) o l'arricchimento (L7) non la scrive; allora prendono il loro nome al primo caricamento.
- Un pianeta senza nome negli universi di prima, che mostrava un nome coniato calcolato a ogni avvio (mai scritto), ora mostra il nome comune.
- Le stanze di un complesso col ruolo di bottega (lo studio, § 5 punto 2) non hanno ancora un'insegna: le stanze avranno un ruolo con L5. Il
  concetto delle strutture come nome comune (punto 5) è di L5 e L11.
- Un mondo del Concilio senza il cartello del seme né una cosa che si legge (neapolis) non ha insegne: il cartello lo porterà il giro del
  generatore (L11), o la Genesi quando la Fucina ne farà uno.
- In molti l'insegna si legge dal server; il componente `sign` non esce al client (non è fra le parti delle entità), e il passaggio del mouse
  sul cartello la mostra solo da soli.
- Kernel 0.13.29: campi facoltativi in più (il piano, il luogo, un oggetto del piano), gli universi restano buoni. Sicurezza: nessuna superficie
  nuova (nessuna rotta, nessuna API Lua; `world/names.json` non esce al client, non è fra i file nominati; il testo del cartello passa dal validatore).
