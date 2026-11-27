# ADR-0277 — Le prestazioni del motore allineato: la scansione dall'àncora e ricordata, le maschere a un bit, il registro compattato

- **Stato**: accettato
- **Data**: 2026-11-27
- **Task**: T532 (A1-7 della catena di T500)
- **Estende**: ADR-0268 (le regole e le corrispondenze dell'originale: la lista pigra, le marche, il tetto del registro, punto 7), ADR-0273
  (i rami), ADR-0274 (`path`), ADR-0276 (la `wfc` e l'inferenza), ADR-0142 (il motore guarda solo dove serve, senza cambiare un voxel),
  ADR-0164 (il passo persistente delle pagine)
- **Studio**: [`docs/design/markov-allineamento.md`](../design/markov-allineamento.md) (§ 7, punto 4; § 8, riga A1-7) · Misure:
  [`lab/banco/conformita/prestazioni.md`](../../lab/banco/conformita/prestazioni.md) · Script: `lab/scripts/prestazioni-mj.ts`

## Contesto

Con A1-5 (T530, ADR-0276) il motore con l'interruttore acceso (`semantics: 'mj'`) è l'originale voxel per voxel sui 36 modelli 3D del
repository di mxgmn, e sui loro tempi era già come il motore di sempre o più veloce. Prima che la migrazione al contratto 0.11 (A1-8)
accenda l'interruttore per ogni programma, A1-7 doveva misurare il motore allineato sui programmi del gioco (il seme, i cinque universi del
Concilio, i modelli di mxgmn; il tempo e la memoria), il passo persistente (`Stepper`) delle luci del sito e i tempi delle forme
(`MODEL_TIME`, 8 s), e mettere tetti di tempo nei test delle forme.

La misura (`lab/scripts/prestazioni-mj.ts`: ogni programma come il gioco fa le sue forme, `Forms.request` e i limiti di `runForm`, con le
due semantiche alternate, due semi) ha trovato quattro costi del motore, tutti dell'algoritmo dell'originale preso alla lettera:

1. **La scansione di tutta la griglia** (`RuleNode.Go` dell'originale, quando un nodo non ha ancora combaciato o è ripartito; una `prl`
   la rifà a ogni passo): le celle al passo del pattern e, per ognuna, le origini dove il pattern ne accetta il codice. Il censimento per
   righe (ADR-0142) saltava già le righe vuote, ma dentro una riga visitava ogni cella. Sulle strutture del seme a 100 × 100 × 100 la
   locanda passava da 0,26 s a 2,7 s, e così una dozzina di strutture (fino a 3,7 s).
2. **Le marche della lista** (`matchMask`): un byte per cella per variante, fatto per ogni variante toccata da un cambio. La locanda del
   cinghiale (120 × 120 × 112) lasciava 375 MB contro 38.
3. **Il tetto del registro** (2 milioni di scritture): oltre, il registro ricominciava e ogni lista si ritrovava con una scansione, l'unico
   punto in cui una corsa sotto `mj` lasciava l'originale (ADR-0268, punto 7). La cisterna di `mesa` ci arriva.
4. **La scansione ripetuta**: un nodo che riparte (i figli di un ramo che ricomincia, la `sequence` dentro una `map` che l'originale ripete)
   rifà la scansione intera a ogni giro; le strutture del Concilio arrivavano a 6-8 s su 8.

## Decisione

1. **La scansione dall'àncora** (`fromAnchor`, `cellsWith`): quando la cella più rara del pattern (l'àncora, come la sceglie il censimento)
   è al più una su otto della griglia (`ANCHOR_SHARE`), le corrispondenze si trovano dalle celle dell'àncora, cercate una volta per
   scansione per tutte le varianti nelle sole righe dove il censimento ne conta. La scansione dell'originale trova ogni corrispondenza a
   un'unica cella del suo passo (quella che sta dentro la corrispondenza) attraverso un unico posto del pattern: ognuna prende la chiave
   `(cella del passo) · P + (posto)`, e le chiavi ordinate sono la lista della scansione, corrispondenza per corrispondenza. È il censimento
   per righe «dove tiene l'ordine» della riga A1-7.
2. **La scansione ricordata** (`rescanPattern`, `RuleRunner.memo`): un nodo ricorda la sua ultima scansione della griglia (le corrispondenze,
   la loro chiave nell'ordine della scansione, dove era il registro). Alla scansione dopo, sulla stessa griglia della stessa epoca con lo
   stesso guardiano dei pezzi, le origini la cui scatola tiene una cella scritta da allora si giudicano di nuovo e ogni altra è una
   corrispondenza se e solo se lo era (nessuna sua cella è cambiata): la lista è la vecchia senza le origini rigiudicate, con quelle che
   combaciano, fuse nell'ordine delle chiavi. Pattern per pattern si prende la via che costa meno fra la ricordata, l'àncora e il passo
   dell'originale, stimando le celle visitate dal censimento; tutte e tre danno la stessa lista. Le chiavi si ordinano con due passate di
   sedici bit quando sono molte (`sortedKeys`). Possibile perché ogni scrittura della griglia passa dal registro o rifà la griglia con
   un'altra epoca (`map`, `wfc`, i pezzi).
3. **Le marche a un bit, quando servono**: le marche della lista sono un bit per cella (`Uint32Array`), fatte quando una corrispondenza del
   pattern entra davvero nella lista; non cambiano l'ordine di niente, solo la memoria (un ottavo, e solo per le varianti che hanno
   combaciato).
4. **Il registro compattato** (`compactLog`, sotto `mj`): il registro è la lista dei cambi dell'originale, che li tiene tutti. Fra un turno e
   l'altro, oltre i 2 milioni (`LOG_CAP`), perde ciò che è prima della prima voce che un nodo può ancora leggere (dove comincia il turno in
   cui gli è stato chiesto l'ultima volta, `logFrom`); un nodo che la sua sequenza ha passato (`pass`) o che è ai suoi `steps` non sarà
   chiesto prima di ripartire, e dimentica dov'era come farebbe il suo `reset`. Le liste restano quelle dell'originale; solo oltre gli 8
   milioni (`LOG_HARD`, la memoria) il registro ricomincia come prima. Nella nostra semantica il registro ricomincia ai 2 milioni come
   sempre: le impronte di ADR-0142 non cambiano.
5. **`path` dell'originale** costruisce i suoi vicini senza una funzione nuova per ogni cella che le distanze raggiungono (`put3`).
6. **`MODEL_TIME` resta 8 s**: sul motore allineato ogni forma del seme che finisce sta sotto 0,5 s, e i tetti dei test lo tengono
   (`tests/forms-tempo.test.ts`: metà del tempo del gioco a forma, con le due semantiche; le luci del sito sotto un millisecondo a tick, il
   labirinto sotto due).
7. **I programmi che con l'interruttore non finiscono** sono della semantica, non del motore, e li riscrive la migrazione (A1-8, § 6.2 dello
   studio): sul seme una regola che scrive ciò che c'è e che per l'originale combacia sempre (`all k*` → `kk`, `k/*` → `k/k`, `prl g` →
   `g`) e un `path` senza `steps` che riesce sempre (la fattoria). Il test li nomina col motivo, e devono fermarsi al loro tempo; uno che
   dopo la migrazione finisce esce dall'elenco.

## Conseguenze

- Le 1 494 corse finite della misura di prima (seme, cinque universi, mxgmn, le due semantiche, due semi) sono voxel per voxel le stesse,
  coi passi e la fine (`--confronta`); i 36 modelli 3D restano l'originale (`tests/mj-conformita.test.ts`); le impronte di ADR-0142 non
  cambiano. Le misure di prima e di dopo sono in [`prestazioni.md`](../../lab/banco/conformita/prestazioni.md).
- Con l'interruttore acceso le forme del seme che finiscono con le due semantiche passano da 51 s a 10,7 s (12 s la nostra) e la memoria
  più alta da 387 MB a 56; quelle degli universi da 180 s a 82 s (26 s la nostra), i modelli di mxgmn da 17,5 s a 16 s (31 s la nostra).
  La più lenta del seme che finisce è la fontana antica, 0,4 s. La cisterna di `mesa` non lascia più l'originale al registro pieno.
- Ciò che resta lento con l'interruttore acceso è della semantica: le `sequence` dentro le `map` ripetute dall'originale (§ 6.2) moltiplicano
  i passi delle strutture del Concilio (l'officina meccanica di `orichalcum`, 150 × 150 × 140, finisce a 7,5 s su 8 con 4 707 passi contro
  594: 1,6 ms a passo contro 0,95 della nostra semantica), e il forte dell'autore coi suoi cicli non va oltre il piano grossolano (§ 6.3, domanda 5). La
  migrazione li riscrive; dopo, la misura va rifatta (`prestazioni-mj.ts`, con i programmi migrati).
- Non provato: un registro oltre gli 8 milioni dentro un turno (nessun programma misurato ci arriva); la scansione ricordata sui pezzi
  (`<pieces>`: ogni pezzo è una griglia sua, e ricomincia); le prestazioni su una macchina senza altri lavori accesi (le misure sono a
  quattro processi in parallelo, le due semantiche alternate).
- La versione del kernel non cambia: `src/kernel/` non è toccato.
- Sicurezza: nessuna superficie nuova (lo stesso motore, negli stessi posti, con gli stessi tetti; la memoria più bassa).
