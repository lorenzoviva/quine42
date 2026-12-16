# ADR-0384 — Gli ambienti delle fasce: un ambiente dice la fascia dei suoi luoghi, e le terre comuni sono dell'orbita

Data: 2026-12-16 · Stato: accettato (task T713 del backlog) ·
Completa: [ADR-0236](0236-i-pianeti-e-il-viaggio.md) (i pianeti, le fasce), [ADR-0345](0345-le-distribuzioni-dei-pesi-le-terre-comuni-e-le-contrade.md) (le distribuzioni dei pesi e le
terre comuni), [ADR-0353](0353-il-ripiego-sul-bioma-e-a-contrade.md) (il ripiego sul bioma), [ADR-0355](0355-i-difetti-del-giro-della-libreria.md) (i difetti del giro
della libreria), [ADR-0136](0136-la-versione-del-kernel.md) (si sale di `Z`)

## Contesto

Dal giro della libreria (T669, T674) restava un difetto in `astra`: le terre comuni, che valgono solo sulla fascia 0 (T672), erano pesate
sugli ambienti scritti per le superfici dei pianeti («Borgo delle Ocre: Sul primo pianeta…»), e il kernel componeva il bordo della stazione
con quelli: nel vuoto attorno alla stazione un luogo «Pozzo dei Limoni Rossi», case di lamiera e orti di limoni del primo pianeta.

La causa: per il kernel un ambiente non aveva fascia. Gli ambienti «liberi» delle terre comuni erano tutti quelli che nessuna regione
tiene, e in `astra` i sei della stazione sono tutti di una regione: liberi restavano solo i sette dei pianeti. Il Cartografo li ha pesati
alla Genesi e all'arricchimento (`weighLand`) perché gli erano offerti; il compositore li sceglieva sull'orbita perché erano liberi; i nomi
della riserva delle terre comuni seguivano (sette su dieci fatti per un ambiente di un pianeta). Il testo dell'ambiente lo dice, il dato no.

## Decisione

1. **La fascia di un ambiente** (`EnvironmentDef.band`): in un mondo coi pianeti un ambiente dice su quale fascia stanno i suoi luoghi, 0
   l'orbita (stazioni e asteroidi), 1… la superficie di quel pianeta; assente, ogni fascia (gli ambienti di prima, ogni mondo senza
   pianeti). Si legge senza fidarsi (`environmentBand`, `onBand` in `planets.ts`): un intero fra 0 e i pianeti del mondo, altrimenti
   ogni fascia; il validatore vuole un intero da 0 a `MAX_PLANETS` (`validateEnvironment`).
2. **Il kernel offre un ambiente solo alla sua fascia** (`Kernel.layoutsOfBand`): ai luoghi (`environmentsFor`, anche la regione: il suo
   ambiente d'un'altra fascia non vale e il luogo prende i liberi), alle terre comuni, che sono dell'orbita (i pesi della Genesi,
   `drawGenesisDistributions`, e dell'arricchimento, `enrichWeights`, che rimanda chi ne pesa uno d'un'altra fascia; i nomi e i nuclei;
   il conto dei nomi delle terre comuni fra le mancanze della libreria), alle regioni (la Genesi le posa attorno al principio, sull'orbita;
   una regione nuova dell'arricchimento prende gli ambienti della fascia dove il viandante cammina, i suoi pesi e i suoi nomi quelli della
   fascia del suo centro), alle promesse e agli ambienti che il master chiede (di quella fascia, e quello nuovo la dice). Dove una fascia
   non ne ha nessuno: un pianeta prende quelli degli altri pianeti prima di quelli dell'orbita; l'orbita, come prima, tutti.
3. **La Genesi la chiede** (`designEnvironments`): in un mondo coi pianeti lo schema degli ambienti ha `band`, obbligatorio, e la richiesta
   dice che ogni pianeta ne vuole di suoi e l'orbita nessuno d'un pianeta. I modelli locali danno l'orbita alla stazione, all'hangar,
   alla serra e alla miniera, il primo pianeta alla colonia.
4. **Il dato di `astra`** (in `step8.2A-lab3d/universes/astra`, tag `prima-di-T713`, a mondo spento, `lab/scripts/fasce-ambienti.ts`): la
   fascia dei tredici ambienti letta dalle loro descrizioni; le terre comuni tolte (i loro sette ambienti erano tutti di un pianeta:
   l'arricchimento le ripesa sull'orbita); gli otto nomi delle terre comuni fatti per un ambiente di un pianeta tolti (il kernel non li
   avrebbe dati mai). I dodici luoghi del centro della stazione col «Quartiere delle Palazzine» restano: sono piani del Concilio con la
   loro carta, il programma non scrive niente sul ponte di lamiera e ciò che hanno è della stazione.

Kernel 0.14.6 (`Z`): un universo che non dice fasce si compone come prima; il caso cambia solo dove le fasce sono scritte.

## Conseguenze

- Sull'orbita di un mondo coi pianeti nessun luogo nuovo prende la superficie di un pianeta, e un pianeta non prende un modulo di stazione;
  la stazione di `astra` attorno al centro ha ora solo i suoi ambienti (17 × 17 luoghi provati nel browser), ogni pianeta i suoi.
- Le terre comuni di `astra` non hanno pesi né nomi finché l'arricchimento non li riscrive: fino ad allora i luoghi fuori dalle regioni
  dell'orbita prendono alla pari gli ambienti dell'orbita sul loro bioma (T673) e il nome dell'ambiente.
- Un universo nato prima, con pianeti, si corregge a mano scrivendo `band` nei suoi ambienti; il kernel non la ricava dal testo.
- Non è una superficie nuova: un campo di un modulo di dati, letto dal kernel senza fidarsi; niente sul filo né in Lua.
