# ADR-0362 — Le stanze dei complessi arredate tutte

Data: 2026-12-06 · Stato: accettato (task T682 del backlog) · Completa: ADR-0214 (lo Scenografo e la via dei dati), ADR-0302 (le funzioni delle
stanze), ADR-0326 (l'arredo dei complessi senza lo Scenografo), ADR-0359 (nessun mobile davanti a una porta)

## Contesto

Nella prova della run 4 della beta, in neapolis, anche dopo lo Scenografo le case dei complessi avevano pochissimi mobili. Misurato offline
(`lab/scripts/arredo-stanze.ts`) sui sei complessi che i piani della copia indossano, con le regole che lo Scenografo ha scritto: 87 mobili in
23 edifici, 12 edifici senza un mobile, 2,7 mobili per stanza abitata (soggiorno, camera, cucina, bottega…). Dove si perdevano:

1. **Gli edifici di soli corridoi.** Un edificio di un lotto stretto è spesso tessuto di sole celle di corridoio (in ogni set un vano intero di
   2 × 2 caselle murato con le sue porte; lo studio T680 le conta: il 49 % dei vani di neapolis, metà dei piani senza una stanza). Il registro
   conta come stanze solo i vani di stanza (`fabricRooms`): quei piani non avevano una funzione, e l'arredo, che va per funzione, non ci
   metteva niente.
2. **Il numero fisso.** Una regola dice quanti mobili per stanza; una stanza di sette vani (un piano della torre) ne aveva quanti una di uno,
   presi a caso fra gli id della regola (due letti e nessun armadio).
3. **I tetti di un edificio.** Le stanze si arredavano in ordine, piano per piano: le grandi in basso consumavano i 64 tentativi
   (`FURNISH_CAPS.pieces`) e le camere in alto restavano vuote; e un complesso arredava al più sei edifici, un blocco ne ha fino a undici.
4. **I piani delle regole.** Una regola dello Scenografo per piano (`storey`) contava i livelli del piano dell'interno, compresi i pianerottoli
   delle scale a mezzo piano: nel ritaglio di un edificio la camera del primo piano era il «piano 2» e la regola non la prendeva; la «sala»
   (`hall`) era la stanza più grande del piano nel ritaglio, anche quella dell'edificio accanto. E una stanza che nessuna regola prende (lo
   Scenografo aveva scritto le camere dei piani 1 e 6) restava vuota.
5. **La libreria.** In neapolis i mobili sono letti, armadi, credenze, casse, barili, banchi e vasi: niente tavoli né sedie.

## Decisione

1. **I corridoi dei piani senza stanze sono stanze dell'arredo** (`furnishingRooms` in `src/kernel/complex.ts`): su un piano di un edificio
   dove il registro non ha stanze, ogni cella di corridoio è una stanza con la funzione che l'edificio darebbe lì (`assignRoomUses`, coi
   piani contati insieme alle stanze del registro: il pianterreno, il primo piano abitato); dove il piano ha stanze i corridoi restano
   passaggi. Il registro non cambia (lo Scultore e lo Scenografo lo leggono com'era); `roomUseAt`, che dice la funzione all'arredo e al
   direttore degli interni, la legge da qui. Nelle celle con due o più porte la guardia delle porte (ADR-0359) tiene quasi tutto il
   pavimento: lì entrano solo i pezzi di mezza casella (vasi, panchine), nei fondi ciechi anche gli altri.
2. **Una stanza del piano per funzione** (`interiorRooms`): un pavimento che attraversa stanze di più funzioni (un varco largo che non lo
   taglia) è tante stanze quante le funzioni; prima prendeva solo quella della maggior parte dei suoi centri. La «sala» è la più grande
   delle stanze dell'edificio arredato (`keep`), non del ritaglio.
3. **Quanti e quali** (`USE_ROUND` in `src/kernel/furnish.ts`): in una stanza con una funzione il numero della regola vale per ogni
   3,5 caselle² di centri (un vano 1,6, due 4, tre 6,6, due per due 10,6), almeno una volta, al più tre; prima un mobile di ogni id della
   regola, nel suo ordine, poi a caso. Le regole del kernel per funzione (`complexSeedInterior`) mettono prima un mobile di ogni parola
   (il letto, l'armadio, poi il secondo letto), e la cucina e il soggiorno ne vogliono tre.
4. **A giri**: prima il numero della regola in ogni stanza, poi i giri in più delle stanze grandi, così i tetti di un edificio non lasciano
   vuote le camere in alto. Una stanza senza funzione (le case che non sono complessi) ha un giro solo: i suoi pezzi come prima.
5. **I piani del registro** (`RoomsOf.storeyOf`, `complexStoreyAt`): in un complesso il piano di una stanza è quello del registro (0 il
   pianterreno), per l'arredo e per ciò che il direttore degli interni mostra allo Scenografo.
6. **Il ripiego per funzione** (`Forms.interiorBase`): un complesso arredato dalle regole dello Scenografo o del suo ruolo porta dopo di esse
   quelle del kernel per funzione; la prima regola che prende una stanza decide, quindi lo Scenografo vince dove ha detto qualcosa.
7. **Dodici edifici** (`COMPLEX_FURNISHING.buildings`, prima sei).
8. **`FURNISHING` sale a 5** e il kernel a 0.13.44 (0.13.43 era già di ADR-0361): le forme arredate si rifanno; gli universi della stessa `0.13` restano buoni (niente
   cambia su disco).

## Conseguenze

- Sui sei complessi di neapolis della run 4, prima → dopo: 87 → 284 mobili, 2,72 → 6,97 per stanza abitata del registro (camere 2,0 → 5,9,
  cucine 2,3 → 5,8, soggiorni 3,3 → 7,1, botteghe 4,0 → 10,2), stanze abitate vuote 4 → 1, edifici senza mobili 12 → 3. Sul seme (lotti e
  ville di ogni ambientazione, nove semi, le regole del kernel): 49 → 124 mobili, 1,81 → 4,59 per stanza abitata.
- Nel browser, sulla copia di neapolis della run 4: il lotto del centro di −2,0 da 4 a 38 mobili (prima solo la bottega, ora anche i piani
  alti dell'edificio di soli corridoi, con armadi e panchine contro i muri e le porte libere), quello di −2,1 da 16 a 40.
- L'arredo costa di più, quasi in proporzione ai mobili (un cammino della guardia per pezzo): i sei complessi di neapolis da 54 a 123
  secondi offline su un filo; un blocco da 31 a 58. Nel processo del mondo e nel worker va a passi come prima (`furnishWithRulesSteps`).
- Gli edifici di soli corridoi a più porte restano quasi vuoti: la cura è la planimetria del piano (lo studio T680, la sua catena), che fa
  stanze a pareti al posto delle celle.
- La libreria di neapolis non ha tavoli né sedie: le regole non possono chiederli. Oggi nessun comando aggiunge mobili nuovi a un universo
  dopo la Genesi (`--rigenera modelli` riscolpisce quelli che ci sono, `--porta` vale solo prima della Genesi): resta da fare.
- I test: `tests/arredo-stanze.test.ts` (le stanze dei corridoi, le regole del seme, il numero per stanza su otto complessi, i piani dello
  Scenografo e il ripiego), `tests/arredo-complessi.test.ts` (la torre con la regola dello Scenografo e il ripiego), `tests/arredo-porte.test.ts`
  (la regola 10 con i mobili in più).
