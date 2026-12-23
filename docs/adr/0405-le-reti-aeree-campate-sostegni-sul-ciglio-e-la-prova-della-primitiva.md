# ADR-0405 — Le reti aeree: le campate, i sostegni sul ciglio, e la prova della primitiva coi tubi pneumatici

Data: 2026-12-23 · Stato: accettato (task T740 del backlog, tappa C18 della catena delle scale) · Completa: ADR-0390 (le reti sui confini:
il livello `above`), ADR-0396 (la sede nei luoghi), ADR-0398 (le primitive per Lua), ADR-0399 (i posti), ADR-0400 (le opere: gli
impalcati e le pile), ADR-0403 (la terra vista e i cantieri), ADR-0250 (regola 10)

## Contesto

Il livello `above` di una rete (ADR-0390) aveva il tracciato, la quota a un passo dal suolo e le sue caselle, ma su un luogo non diventava
niente: nessuna campata, nessun sostegno, niente da disegnare né da percorrere. Lo studio di T696
([`docs/design/catena-delle-scale.md`](../design/catena-delle-scale.md) § 6.3) chiede di più e mette alla prova la primitiva con l'esempio
dell'autore (D5 di T679): **i tubi pneumatici per persone di `sidera`, a metà partita**, scritti come un modulo dell'universo coi soli tre
livelli della primitiva (il tipo come dati, il tracciato, le primitive basse di Lua), senza che il kernel sappia mai che cos'è un tubo.
Sulla terra vista (ADR-0403) una rete aerea «chiede solo le caselle dei sostegni». La tappa C18 vuole anche i tralicci elettrici e i tubi
di `orichalcum`.

## Decisione

1. **La campata** (`PlaceWorks.span`, `seatworks.ts`): ogni casella di una sede `above` è una campata alla quota del suo profilo. Il grafo
   la tiene **almeno `AERIAL_CLEAR` (4) livelli sopra il suolo** (un corpo, la sua soletta e un po' d'aria): un tronco che i punti fermi
   tengono più basso non si costruisce (`slope`). Nessuno ci sta sopra e niente di ciò che è a terra ferma chi passa sotto (regola 10);
   dove il suolo di un luogo salisse sotto la testa, la campata è un muro (`spanTooLow`). Le sue caselle sono tenute e chiuse: nessun lotto
   sotto, il programma non le scrive; nei luoghi nuovi ciò che vi cresce diventa il suolo di base.
2. **I sostegni sul ciglio** (`PlaceWorks.mast`, `aerialWorks` in `netseat.ts`): lungo il confine su cui corre, ogni `supports.every`
   caselle del mondo (il tipo; `PILLAR_EVERY`, 6, se non lo dice o non c'è più), su **ognuno dei due lati** (un traliccio a due gambe, uguale
   dai due luoghi), sulla prima casella dal confine che la sede a terra lascia: nessuna, o una fascia che si arreda (il marciapiede, il
   ciglio); **mai** sulla carreggiata, su un binario, in un nodo, nel vuoto, nell'acqua, né su un varco del luogo. Il sostegno è un muro a
   terra (tenuto, chiuso, fuori dalla rete del luogo) e porta la campata alla sua quota: il kernel lo disegna come un palo col suo braccio.
3. **Sul filo** (`worksView`, `readWorks`): `s` le campate e `m` i sostegni, accanto agli impalcati e agli scavi di ADR-0400, letti senza
   fidarsi; il disegno (`drawWorks`) li fa col colore del terreno della fascia o del ferro (`IRON`).
4. **Sulla terra vista una rete aerea chiede solo i sostegni** (`siteSeat`, `siteAerial`, `netsite.ts`): la scala la decide come le altre
   (`worksUnitsAt` prende anche le sedi `above`), ma le caselle sotto la campata non sono del cantiere (nessuna transenna, nessun fondo,
   nessun terreno); un sostegno sta solo dove il rilievo ha trovato la terra libera e nessuno ha scritto dopo (criterio 13), e sale dal
   **fondo** (fase 2); le campate dalla **sede** (fase 3). Un sostegno che non trova la sua casella non c'è: la campata è più lunga.
5. **I posti ai piedi dei sostegni** (`pole`, `poleSpots` in `netspots.ts`): il tipo dice la regola (`{ spot: 'pole', name, every }`);
   il posto è la casella accanto al sostegno lungo il confine, sul ciglio dove una sede a terra lo tiene o sul suolo aperto del luogo fuori
   dai lotti, mai davanti a una porta; il primo sostegno ogni `every` caselle del mondo. Ciò che vi sta è un modulo della libreria fatto per
   quel posto (`Manifest.spot`), come ogni posto di ADR-0399.
6. **Le primitive per Lua su una rete che non sta a terra** (`netWayAt`, `netRide`): `world.net_near` e `world.net_route` su una rete
   `above` o `under` leggono le sue caselle al suo livello, qualunque fascia (vi si è portati, non vi si cammina); `world.net_ride` sceglie
   il livello dai punti (prima la terra), accetta il primo punto entro il braccio di una bocca (`NET_LUA.lift`, la metà della sezione più
   larga), porta il corpo **alla quota della via**, dove niente a terra lo ferma, e quando il viaggio finisce, arrivato o lasciato, lo
   **posa a terra** sulla casella più vicina dove un corpo sta (`setDown`, entro tre caselle): chi viaggia scende sempre.
7. **I tipi del seme**: `neapolis` ha l'elettrodotto (`net.power`: linee ogni tre file di contrade, sedici livelli sopra il suolo, un
   traliccio ogni nove caselle), `steampunk` (cioè `orichalcum`) i tubi d'oricalco (`net.pipes`: la griglia dei distretti, dodici livelli,
   un sostegno ogni sei). Il Cartografo li può scrivere: lo schema ha `offset` e `supports`.
8. **La prova della primitiva**: i tubi pneumatici di `sidera` sono un modulo dell'universo e basta
   ([`lab/banco/reti-aeree/tubi/`](../../lab/banco/reti-aeree/tubi/)): il tipo `net.tubi` (dati: `above`, `grid`, `tube`, i sostegni, il
   posto `pole` della bocca) e la bocca `tubi.bocca` col suo Lua, che con `net_near`, `net_route` e `net_ride` porta chi entra a un'altra
   bocca. Un test controlla che nessun file del kernel nomini i tubi pneumatici.

## Conseguenze

- `KERNEL_VERSION` 0.14.27 (dopo lo 0.14.26 del sottosuolo di ADR-0404): stesso contratto. Nessun universo ha tipi `above` (solo i tipi del seme li portano nei mondi nuovi): un universo
  di prima resta uguale. Un tipo `above` che un mondo avesse già vede cambiare solo i tronchi più bassi di `AERIAL_CLEAR`, che non si
  costruiscono più.
- Le bocche, i pali, i tralicci sono disegnati dal kernel coi colori della tavolozza, come le pile e i parapetti di ADR-0400; i sostegni
  tessuti dal set dell'universo restano da fare.
- **Non c'è ancora**: i sostegni nei nodi (la campata attraversa il quadrato del nodo senza un palo suo); la rete di un luogo visto non sa
  dei sostegni (li sa la collisione, non le vie delle persone); i varchi dei blocchi (`blockGates`) non sono fra quelli che un sostegno
  evita; la bocca della prova sceglie la destinazione girando fra quelle che i tubi raggiungono (niente pannello «dove»); un viaggio si
  ferma dove un luogo non è caricato; i posti `wall` restano di dopo.
- Regola 10: ciò che sembra una campata si passa sotto, ciò che sembra un palo è un muro; chi è portato in un tubo scende sempre a terra.
