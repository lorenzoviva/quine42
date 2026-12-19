# ADR-0393 — Le porte vere: l'anta fuori dalla griglia, lo stato sull'istanza, la regola del giorno, le persone che aprono e richiudono

Data: 2026-12-19 · Stato: accettato (task T726 del backlog, tappa C4 della catena delle scale) · Completa: ADR-0392 (le aperture dal pool
della libreria), ADR-0358 (un mobile non chiude una porta), ADR-0391 (il set veste la planimetria), ADR-0272 (i mobili come cose del mondo)

## Contesto

Con ADR-0392 ogni porta di un complesso porta un'anta dalla libreria, provata chiusa e aperta e disegnata **aperta** nei voxel. L'autore ha
voluto le porte vere subito (D4 B di T680) e ha deciso quali stanno chiuse (D3 A di T696, `domande/T696.md`): «chiuse casa e stanze, aperti
di giorno portoni e botteghe, senza chiave»; le persone le aprono e le richiudono dietro di sé, anche nelle case scolpite, dove oggi una
persona non rientra se qualcuno le ha chiuso la porta. Lo studio ([`catena-delle-scale.md`](../design/catena-delle-scale.md) § 5.3) misura
il nodo: un'azione di un modello riscrive le lettere di tutto il modello, e un blocco è una griglia di decine di milioni di voxel con
duecento porte; la porta di un complesso dev'essere un pezzo, come un mobile.

## Decisione

1. **L'anta esce dalla griglia** (`complexDoors`, `src/kernel/doors.ts`). Il tessitore tiene le ante nei due stati (`OpeningsRun.leaves`,
   sulla griglia prima dello stiramento); la forma di un complesso, dopo l'arredo, toglie dalla griglia ogni anta che è ancora della sua
   porta e la porta a parte: `FormResult.doors`, un `DoorLeaf` per porta (la chiave `doorKey` dal vano e dal lato della planimetria, il tipo
   che decide la regola, come si apre, il pavimento su cui sta, la scatola dell'anta chiusa nel vano e di quella aperta nella stanza, le
   celle in base64 coi colori del complesso; nessuna aperta per la serranda avvolta). Su disco e dal processo delle forme si leggono entro la
   griglia (`readDoorLeaves`). `COMPLEX_VERSION` 15; `doors.ts` nella versione delle forme.
2. **Lo stato sull'istanza** (`FormComp.doors`): le porte che **non** stanno come dice la regola, per chiave, lette ovunque con `readFlips`
   (un modulo di Lua può scrivere il componente `form`: regola 7). **La regola** (`doorRuleOpen`): chiuse le porte di casa, fra le stanze,
   delle terrazze, dei box e dei cancelli; aperti di giorno il portone e la bottega (`HOURLY_DOORS`), chiusi di notte, dalla metà del giorno
   di `Kernel.daylight` (`doorPeriod`; sotto una luce ferma sempre il giorno; su un pianeta il suo). Una porta dell'ora girata da qualcuno è
   girata **per quella metà del giorno** (la chiave col segno `@metà`, `withDoor`): all'alba e al tramonto torna la regola. Un complesso mai
   toccato non scrive niente: la regola basta. Si salva per origine (`state.json → doors`, al più 5000 strutture) e torna coi luoghi.
3. **La collisione** (`doorGround`): il suolo della forma, fatto sulla griglia senza ante, e ogni anta che blocca il pavimento del suo piano
   sotto le colonne su cui sta ora, chiusa nel vano o aperta nella stanza; una copia di ciò che cambia, rifatta quando la porta gira (non la
   forma, non la mesh). **La via delle persone vede ogni porta aperta** (`Kernel.freeAsWay`, `wayGroundOf`; anche la porta di una casa dello
   Scultore, con la sua azione `open`): chi cammina apre ciò che è chiuso sulla sua via. Le vie trovate non si buttano quando una porta gira.
4. **Le persone** (`DoorKeeper`, del kernel e non di Lua): ogni pochi tick, chi ha una mente (non un viandante, non un animale, non portato)
   e la cui via va ora attraverso una porta chiusa entro un passo (`goesThrough`: la sua meta `goal` oltre il muro, la linea che passa nel
   vano) la apre; quando è passato (oltre `DOOR_PAST` dal muro o accanto) e nessuno sta sulla sua via la richiude; se qualcun altro l'ha
   girata, la lascia com'è; dopo `DOOR_WAIT` la lascia aperta. Vale per le porte dei complessi e per la porta di una casa dello Scultore (le
   voci che la sua azione `open` cambia, una porta sola, `MODEL_DOOR`).
5. **Il viandante** apre e chiude con `E` la porta di un complesso che ha davanti e raggiunge (`doorInFront`, `DOOR_USE`), a meno che ciò che
   `E` prenderebbe non stia davanti a lui e più vicino (`doorBefore`: chi sta sulla soglia; il mobile dietro la porta no); il menu della
   casella la nomina per prima («Apri la porta di casa», «Chiudi il portone»). Una porta non si gira dove un corpo sta dove l'anta va (chi la
   gira compreso: nessuno si chiude una porta addosso), né, tranne chi la gira, in ciò che l'anta spazza (`doorBlocked`); il mondo dice perché.
6. **Il portinaio** (`porterTick`): quando la metà del giorno gira per un complesso, le porte dell'ora vanno come dice la regola, ma una su cui
   sta qualcuno resta com'era per quella metà finché la via non è libera (guardata una volta al secondo), poi segue la regola.
7. **L'arredo e l'arco dell'anta** (ADR-0358): l'arredo di un complesso tiene libere anche le colonne che l'anta spazza fra chiusa e aperta
   (`OpeningRecord.arc`, il riquadro dei due posti: l'arco di un'anta sul cardine, la corsa di una scorrevole), oltre all'anta aperta.
8. **In molti** (regole 8e e 8f): il client dice solo la casella della porta (`tile` con l'azione `_door`, `DOOR_ACTION`); il server cerca la
   porta che il viandante raggiunge lì e la gira sul suo mondo; al più `LIMITS.doorRate` porte al secondo per viandante (`doorBurst`
   insieme). Lo stato esce con la forma (`FormView.doors`, solo chiavi che si leggono) e ogni specchio lo legge senza fidarsi; lo specchio
   gira la porta subito (`turnDoorHere`) e torna a quella del server se il server dice di no. Il portinaio e le persone girano le porte solo
   sul server. Voce V-059 del registro.
9. **A schermo** (`src/render/leaves.ts`): le ante di un complesso come stanno, una mesh sola sul suo corpo, rifatta quando una porta gira;
   la mesh di ogni anta in ogni stato si fa una volta dalla sua scatola, nel riferimento del corpo.

## Conseguenze

- Una persona entra ed esce da casa sua a porte chiuse, in un complesso e in una casa dello Scultore; una porta aperta da un viandante la
  vede aperta l'altro, chiusa non la passa; a porte chiuse, aprendo le porte che si raggiungono da dove si è, si arriva dovunque si arrivava a
  porte aperte (`tests/porte-vere.test.ts`, `tests/porte-molti.test.ts`, `tests/sicurezza/porte.test.ts`).
- **Nel browser**, in due schede di una partita in molti sul server di sviluppo (una copia di `neapolis` con le sei aperture del seme e un
  modulo di prova che fa andare e venire una persona fra due stanze): il portone aperto e chiuso con `E` da un viandante si vede aperto e
  chiuso nell'altra scheda, e la regola lo apre all'alba; la persona apre la porta chiusa fra le stanze a circa 1,2 caselle e la richiude
  passata di circa 0,8, in tutte e due le schede. Ne è venuta una correzione: un altro viandante fianco a fianco, «davanti» di un millesimo di
  casella, prendeva `E` al posto della porta (`doorBefore` conta solo chi sta fra il viandante e la porta, `DOOR_USE.between`, `aside`). Le
  foto in [`lab/catena/browser/foto-t726/`](../../lab/catena/browser/foto-t726/), gli aiuti in `lab/catena/browser/porte.js`.
- Un lotto di `neapolis` porta 41 ante, circa 60 kB di celle; la forma pesa nella cache delle forme anche per loro.
- La prova del complesso e l'arredo restano quelli di ADR-0392 (le ante aperte nei voxel mentre si tesse e si arreda): cambia solo che
  alla fine escono dalla griglia; l'arco libero può spostare qualche mobile.
- `KERNEL_VERSION` 0.14.15: `state.json → doors` è un campo nuovo che un kernel di prima conserva come sconosciuto; nessuna migrazione.

## Che cosa non fa

- **Le serrature** (D3 B di T696: bussare, la chiave di una missione): lo stato le regge, sono un seguito.
- **I portoni sul pianerottolo e le porte della scala comune** restano vani nudi come in ADR-0392: niente da aprire.
- **L'animazione dell'anta**: la porta passa da chiusa ad aperta in un tick; l'arco è solo libero.
- **Le porte di una casa dello Scultore col tasto `E`**: restano nel menu della casa («Apri la porta»), come prima.
- **La gente per abitazione** (un nucleo della riserva nella sua casa): C5.

## Alternative scartate

- **L'anta aperta nei voxel e un solido per la chiusa**: la mesh del complesso andrebbe rifatta a ogni porta che gira (un blocco).
- **L'elenco esplicito delle porte aperte**: andrebbe scritto per ogni complesso alla nascita e riscritto due volte al giorno per portoni e
  botteghe; gli scarti dalla regola sono vuoti finché nessuno tocca niente.
- **Le persone che aprono in Lua**: la regola 1 vuole il kernel; la via e la collisione sono sue.
- **Le vie che vedono le porte come sono**: una persona non tornerebbe a casa dietro una porta chiusa, e ogni porta girata butterebbe le vie.
