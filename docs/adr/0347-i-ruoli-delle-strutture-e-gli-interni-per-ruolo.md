# ADR-0347 — I ruoli delle strutture e gli interni per ruolo

Data: 2026-12-04 · Stato: accettato (task T663 del backlog, il passo L5 della catena di
[`docs/design/mondo-dalla-libreria.md`](../design/mondo-dalla-libreria.md) § 6, § 5 punto 5 e § 13) · Riferimenti: ADR-0342 (la direzione),
ADR-0344 (il compositore), ADR-0345 (il ruolo su un asse chiuso), ADR-0346 (la riserva dei nomi), ADR-0214 (lo Scenografo, la via dei dati),
ADR-0326 (l'interno del kernel di un complesso), ADR-0247 (le strutture vestite di nuovo)

## Contesto

Lo Scenografo sceglie l'interno di un tipo di edificio una volta per il tipo (`interior.design`), ma solo online e solo per i tipi che un
viandante incontra: un mondo senza il Concilio entrava nei suoi edifici vuoti (3 tipi di 6 in `neapolis`, 14 di 17 in `aurora`, lo studio § 3.1).
Una scelta dei modelli locali veniva chiesta di nuovo online anche dopo che qualcuno l'aveva vista. Il concetto di una struttura era spesso già
un nome proprio («il forno di mastro Abbondio»): vestita di nuovo in dieci luoghi sarebbe stata dieci forni dello stesso mastro, e una stazione o
un palazzo potevano stare in più luoghi.

## Decisione

1. **La voce** di una struttura in `models/index.json` dice il suo `role` (ADR-0345), se è **unica** (`unique`, si veste in un luogo solo) e il
   luogo dove fu vestita la prima volta (`dressed`, `cx,cy`, solo il kernel). Il concetto è un nome comune. Il Cartografo dice `role` e `unique` di
   un concetto nuovo (lo schema di `chunk.plan`, con la riga del nome comune); il kernel li porta sulla voce quando il programma arriva o alla
   prima vestizione; un programma riscritto tiene ruolo, unicità e luogo.
2. **Gli interni per ruolo** sono un file della libreria, `world/interiors.json` (`src/kernel/roleinteriors.ts`): `{ roles: { <ruolo>: { rules,
   author } } }`, solo i ruoli di un edificio, le regole dello Scenografo per genere di stanza e piano, senza area né strato (non c'è un edificio
   né un lotto da cui saperli). Alla fine della Genesi lo Scenografo ne scrive uno per ogni ruolo che il mondo usa (`genesis.interiors`, una
   chiamata a ruolo, al più otto, una seconda col motivo; i ruoli delle distribuzioni sopra zero e delle strutture, altrimenti i sei più comuni
   di un abitato); un ruolo che ne ha uno lo tiene. Una riga del censimento, non regolabile come ogni compito della Genesi; i modelli locali
   rispondono come per un tipo. `Kernel.designRoleInteriors` lo fa anche fuori dalla Genesi, per chi completa la libreria (L7, L11).
3. **L'ordine** di un interno (`Forms.interiorSpec`): del tipo, del suo ruolo (autore `role:<ruolo>`), del kernel per un complesso, nessuno (un
   edificio vuoto, valido e percorribile: il dettaglio che non si genera).
4. **La vestizione** (`Kernel.dressStructure`): la prima volta che un luogo veste un tipo con un ruolo, unico o con la scelta dei modelli
   locali, il kernel scrive sulla voce `dressed`, il ruolo e
   l'unicità del piano se mancano, e, su un tipo che cresce a regole senza un interno suo, le regole del ruolo: la scelta è fissata, e non cambia
   più nemmeno se il file dei ruoli cambia. Si scrive con gli altri file del mondo, come la riserva dei nomi; mai un complesso, una casa comune,
   un generico, uno specchio. Lo Scenografo per tipo non chiede più un tipo che il suo ruolo arreda, né richiede online la scelta dei modelli
   locali di un tipo già vestito. Un tipo vuoto senza ruolo può ancora ricevere la sua prima scelta: aggiungere un interno dove non c'era non
   contraddice niente che qualcuno abbia visto.
5. **Il sorteggio**: il compositore tira una struttura col ruolo solo intera (un interno suo o del ruolo, o non è un edificio che si arreda), e
   una unica solo nel luogo che la vestì o se nessuno l'ha ancora vestita; anche i piani nuovi del Cartografo la perdono altrove (il lotto ha la
   casa comune). Il piano che si salverà la veste subito, perché un altro piano non la prenda nel frattempo.
6. **Senza ruolo** tutto è come prima: un tipo senza ruolo entra nel sorteggio, non prende un interno di ruolo, e lo Scenografo per tipo lo
   arreda online come oggi.

## Alternative scartate

- **Gli interni per ruolo come un modulo di dati** (come `world.distributions`): lo schema dei manifest si sarebbe allungato di un campo che solo
  il kernel e lo Scenografo leggono; un file del mondo come `world/names.json` basta, ed è già della cartella che il Concilio scrive.
- **L'interno del ruolo letto ogni volta, senza fissarlo**: un ruolo riscritto dall'arricchimento cambierebbe gli interni già visti.
- **Fissare anche l'interno del kernel di un complesso**: non è una scelta, ma un ripiego per funzione delle stanze (ADR-0326); lo Scenografo
  lo sostituisce come prima.
- **Una struttura col ruolo e senza interno sempre fuori dal sorteggio, anche quella che non si arreda** (un pozzo che non cresce a regole):
  resterebbe fuori per sempre, e non c'è niente da scegliere per lei.
- **L'unicità segnata solo al salvataggio del piano**: due luoghi composti insieme prenderebbero la stessa stazione.

## Conseguenze

- Gli universi di oggi non hanno ruoli sulle strutture né `world/interiors.json`: niente cambia, nemmeno sulle voci, finché il giro del
  generatore (L11) non li scrive; un tipo senza ruolo non riceve `dressed` (in molti il server scriverebbe l'indice a ogni tipo, e il ramo del
  master lo vedrebbe come una differenza).
- L'arricchimento (L7) scriverà gli interni dei ruoli che mancano e le strutture nuove complete; il nome comune delle strutture che oggi hanno un
  nome proprio lo rivede il giro del generatore.
- Kernel 0.13.30: campi facoltativi in più (voce dell'indice, struttura del piano, un file del mondo), gli universi restano buoni. Sicurezza:
  nessuna superficie nuova (nessuna rotta, nessuna API Lua; `world/interiors.json` non esce al client, la voce dell'indice esce come prima; il
  file e i campi passano dal validatore).
