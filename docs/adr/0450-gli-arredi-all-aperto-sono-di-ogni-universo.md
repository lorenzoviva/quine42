# ADR-0450 — Gli arredi all'aperto sono di ogni universo, alla loro misura, e sono cose

Data: 2026-12-27 · Stato: accettato (task T834) · Riferimenti: ADR-0302 (i props dai tag), ADR-0327 (i props a posteriori), ADR-0350 (l'arricchimento
della libreria), ADR-0363 (i vicoli dei complessi lasciano passare), ADR-0272 (i mobili degli interni sono cose), ADR-0399 (i posti delle reti), ADR-0415
(prima nel seme, poi nel kernel), ADR-0417 (il Contratto), ADR-0443 (i cataloghi nei dati del seme); note dell'autore sulla run 5
(`docs/userchats/to-do-2026-12-26.md`)

## Contesto

L'autore, dopo la run 5: pozzi in una città degli anni Novanta; una bella panchina, molto corta, che il gioco non riconosce come cosa; i lampioni dei
complessi di `orichalcum` spenti. E la regola: «ogni universo deve avere i propri».

Quattro cause, tutte nel kernel. **Un elenco solo per tutti i mondi** (`PROP_CLASS`, `PROP_WORDS`, `PROP_VARIANTS`): di suo un mondo aveva solo l'aspetto, e
i tre mondi di `T743` avevano scolpito tre volte il pozzo e il lavatoio. **Un arredo era rimpicciolito** finché non stava nel suo vano (fino a 0,4 della sua
misura) e scolpito nella scatola di una casella. **Era solo voxel** della forma: niente sotto il puntatore, niente menu. **Perdeva la sua luce**: il complesso prendeva
di un modello i soli colori, quindi la fiamma non brillava più e il vetro del lampione diventava un muro opaco davanti a lei; e nessuna luce vi stava.

## Decisione

1. **L'elenco è dell'universo**: `world/props.json`, al più venti cose, ognuna con la chiave, il nome e le parole che si leggono (nella lingua del mondo),
   l'aspetto per lo Scultore, la classe, i posti (tetto, cortile, giardino, vicolo, strada), la misura in caselle, il peso, se fa luce, se è solo di un edificio
   alto (`src/kernel/worldprops.ts`). Lo scrive l'Artista. **Alla Genesi arriva con la guida di stile** (`genesis.style`): chi dice com'è una casa dice che cosa
   le sta davanti, e la nascita non ha una chiamata in più. Un elenco che non regge torna una volta coi motivi (la guida resta quella approvata); la seconda volta il
   mondo tiene ciò da cui parte la sua epoca, e il registro delle mancanze lo dice.
2. **Un compito nuovo solo per chi è già nato**: `library.props`, un genere delle mancanze della libreria (manopola `chunks`, tetto dei contenuti nuovi, paga il
   mondo). L'elenco intero lo chiede soltanto la generazione differita, una volta: mentre si gioca ciò che sta nei posti che si conoscono non cambia. A mondo acceso
   si chiede solo ciò che manca a un posto dei suoi abitati. A chi scrive si dice ciò che il mondo ha già scolpito, perché ne tenga la chiave.
3. **Nel seme un punto di partenza per tema** (`world.settings → props`, e `own` per un tema scritto a mano): esempio nella richiesta e ripiego. Il kernel lo legge
   sempre dal seme di cui è fatto, come i temi: la copia di un universo non dice niente, perché un universo ha il suo elenco altrove, e un elenco è **intero** (non si
   fonde voce per voce: ciò che il Concilio toglie non torna).
4. **Il tassello dice solo che lì c'è un posto.** I generi di `BRICK_PROPS` restano nei set già scritti e nella loro distinta, ma non decidono più niente; il
   lucernario solo è del suo tetto. In ogni posto il seme e il vano tirano, per peso, una cosa dell'elenco, o niente (una volta su sette); ciò che il complesso ha già
   si tira sempre meno.
5. **Alla sua misura, mai più piccola.** La misura dell'elenco è la scatola in cui lo Scultore la scolpisce (`SculptRequest.tiles`: deve riempirne tre quarti, e chi
   fa luce avere una lettera che brilla); nel complesso è la stessa in ogni posto. Fino a una casella e mezza sta in un vano; più lunga, in **due vani in fila**, a cavallo del lato
   che condividono; dove non sta, si tira un'altra cosa. Sta di spalle a un muro, fuori dalle porte, e **lascia le vie**: attorno al suo vano (un vano per lato) il terreno
   su cui si camminava resta uno, per un corpo largo quanto una porta, una persona, il viandante, e in ogni vano resta il posto per starci. Il collaudo col cammino del
   kernel resta l'ultima parola. La via da lasciare scende da una casella a 14 voxel, il varco di T710: con le cose alla loro misura, una casella avrebbe svuotato i vicoli
   larghi due.
6. **Sono cose del mondo** come i mobili degli interni: la forma dice di ognuna i voxel (`FormResult.furniture`, con la chiave dell'elenco), quindi nome e parole sotto il
   puntatore, «Esamina», «Altro…», e tolta lascia il complesso. Nessuna strada nuova: la stessa di ADR-0272.
7. **La luce**: il complesso tiene di un modello ciò che brilla e ciò che lascia passare; dove qualcosa brilla la cosa ha un `light` con `high` (quanto sta in alto) e
   `night: true`, che il kernel accende al tramonto e spegne all'alba. Vale per ogni modulo che scriva `night`, e per i lampioni che le reti posano sui marciapiedi. Le luci
   disegnate restano le otto più vicine (`steadylights.ts`).
8. **I complessi già visti si rifanno uguali con gli arredi nuovi.** La forma di un complesso non si salva: è una funzione del modulo, del seme e dell'elenco, e il seme che
   regge si sceglie senza le cose (quelle che chiudono una via si tolgono). Edifici, stanze, porte, balconi e mobili restano gli stessi, vano per vano; cambia solo ciò che
   sta nei posti (le case si arredano prima di rimettere le cose nei cortili: fino a qui un albero nuovo poteva spostare una sedia). Tenere la forma di prima avrebbe voluto dire salvarla, e lasciare i pozzi dove l'autore li ha visti.

## Alternative scartate

- **L'elenco per tema** (`world.settings` letto come i mezzi): due città moderne avrebbero le stesse panchine; è la regola dell'autore a escluderlo.
- **Nella copia di `world.settings` dell'universo**: la fusione all'apertura rimetterebbe le voci tolte (`KEYED`).
- **`genesis.props`, un compito suo alla Genesi**: una chiamata in più per dire ciò che la guida di stile sa già.
- **Rimpicciolire ancora, ma meno**: la stessa panchina lunga in un cortile e corta in quello accanto.
- **Collaudare ogni posa col cammino a voxel** (`walkBrick`, com'era): guarda il vano solo, chiuso in un anello di muro, e rifiutava ogni cosa di una casella in mezzo a una
  piazza; la prova a colonne nei vani attorno costa meno e vede che le si gira attorno.

## Conseguenze

- Sui complessi del seme e dei tre mondi di `T743`: stesso seme scelto, stessi edifici; 40-65 cose in un blocco (prima 45-56 con pochi generi), tessitura fra 7 e 25 s come
  prima. `COMPLEX_VERSION` 19.
- **Quanto pesa**: venti cose sono 2 800 token di risposta (misurato con Opus su `neapolis` e `orichalcum`); la guida di stile passa da circa 1 900 a 4 700, col tetto a 16 000.
  Poi fino a venti modelli da scolpire, contro i 8-14 di prima: è la spesa vera (`costi.md`).
- Un modello di prima troppo piccolo per la sua cosa (la panchina di una casella) resta finché non c'è il suo, chiesto con lo stesso id.
- Le strade delle reti leggono lo stesso elenco solo per il lampione (`spotProp`); gli arredi di strada di ogni mondo, coi cinque dell'autore per `neapolis`, sono di `T835`.
- Ci si siede quando un posto a sedere si ricava dalla forma (`T832`): una panchina è già una cosa con la sua forma e il suo riquadro.
- Sicurezza: nessuna superficie nuova. `world/props.json` è un percorso del Concilio, scritto solo dai due compiti (`writes`), passa dal validatore (testi piani, valori chiusi,
  tetti) e dalla quarta parete; a un client arriva senza l'aspetto per lo Scultore, per nome (regola 8f). Il testo di un viandante non ci entra mai.
