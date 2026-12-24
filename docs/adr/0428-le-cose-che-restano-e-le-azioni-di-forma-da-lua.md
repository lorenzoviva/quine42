# ADR-0428 — Le cose che restano e le azioni di forma da Lua: `world.place` nel piano del luogo, l'origine come chiave, nessun corpo murato, un tetto a ciò che un modulo crea

Data: 2026-12-24 · Stato: accettato · Applica: [ADR-0415](0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md) (K5 primitiva: ciò che Lua crea sparisce alla riapertura, `doModelAction` partiva solo dal menu; K2 invariante: la regola 10), [ADR-0417](0417-il-contratto-vivente.md) (ogni faccia nel registro) · Tocca: [ADR-0168](0168-prendere-e-spostare-i-mobili.md) (il controllo di ciò che si posa), [ADR-0269](0269-la-copertura-dei-terreni.md) (`uncover`, l'altra cosa scritta nel piano), [ADR-0391](0391-il-set-veste-la-planimetria.md) (il rientro sicuro), [ADR-0138](0138-il-magazzino-dei-moduli-e-vite.md) (le chiavi di un magazzino), [ADR-0421](0421-gli-eventi-in-ascolto-e-la-tabella-piana.md) e [ADR-0422](0422-i-registri-del-mondo-letti-da-lua.md) (i tetti in `LUA_LIMITS`, i luoghi scritti)

## Contesto

Sono le primitive `L` e `F` di T183. Un muro che un modulo scrive è una casella e resta; un mobile che crea con `world.spawn` è un'entità
senza luogo e senza origine, e alla prossima apertura non c'è. Lo stesso per l'aspetto: la porta che un viandante apre dal menu resta
aperta, quella che apre un modulo no, perché scriveva `form.done` da sé.

Guardando da vicino sono venute fuori altre due cose. **Dal menu una porta si chiudeva addosso a chi stava sulla soglia**: `doModelAction` non
guardava chi c'era (le porte dei complessi e le persone sì, ADR-0393). E **ciò che Lua crea non aveva un tetto**: niente lo toglie, perché non è di
nessun luogo, e una riga del tappeto gira sessanta volte al secondo.

## Decisione

1. **`world.place(module, x, y, {yaw, state})`** mette una cosa del mondo in un luogo perché resti: l'id, o `nil` e un perché di un elenco chiuso
   (`LUA_PLACE_REASONS`, inglese). È scritta nel **piano del luogo** (`ChunkPlan.placed`: numero, modulo, punto, verso, `by` il modulo che l'ha messa,
   `who` il viandante che agiva quando era cosa di uno), e nasce col `chunk` e l'`origin` di ogni cosa del luogo. Da lì vale tutto ciò che il
   kernel fa già per origine: va e torna, tiene il contenitore e la forma, si prende, si rompe. Nessun meccanismo nuovo per farla durare.

2. **L'origine è `<luogo>#p<numero>` e il numero non si ridà mai** (`placedNext` nel piano): ciò che è tenuto sotto un'origine è di una cosa sola.
   `world.origin(id)` la dice, per qualunque cosa ne abbia una; un magazzino la ammette come chiave (`STORE_KEY_RE`). Così lo stato di una
   cosa non vuole un formato nuovo: sta nel magazzino, sotto chi è. Lo `state` di `world.place` va nel magazzino **del modulo della cosa**, che lo
   legge da `on_spawn` in poi, e se ne va con lei; ciò che sa chi l'ha messa sta nel suo, sotto la stessa chiave.

3. **Dove sta lo decide il controllo che c'era** (`spotFailure`, ADR-0168): il suolo la regge, niente e nessuno è lì (voxel, non caselle), non è davanti
   a una porta, e ogni casella raggiungibile attorno resta raggiungibile. Un viandante aspetta che il modello sia pronto, un modulo non può:
   finché non lo è vale **tutta la scatola** del modello, che contiene qualunque cosa il programma faccia. In più: mai sui cantieri di una rete.

4. **Toglie chi ha messo**: `world.unplace(id)` solo per il modulo di `by`; ciò che il contenitore teneva resta a terra, perché può essere di un
   viandante. Romperla (`break_entity`) o prenderla la toglie dal piano: presa, diventa una cosa portata e poi spostata, e il modulo non la toglie più.

5. **`world.form_do(id, action)`, `world.form_actions(id)`, `world.form_reset(id)`**: le azioni del menu dietro l'`Host`, coi loro rifiuti (un pezzo
   d'interno, una promessa sbarrata, un treno in corsa) e in più mai il corpo di un viandante. Durano come quelle del menu, per origine.

6. **Nessun corpo murato, chiunque cambi la forma** (`freeBodies`, dentro `doModelAction`): la collisione della cosa si rifà subito, e ogni viandante e
   ogni persona che i suoi voxel ora fermano va sul pavimento libero più vicino del suo piano, se no sulla rete del luogo. Vale per Lua, per il
   menu, per «Altro…» e, per un'azione appena imparata, quando la forma nuova è pronta. Chi sta sul ponte del veicolo che cambia resta sul ponte.

7. **I tetti** (`LUA_LIMITS.things`, `LUA_LIMITS.forms`): 8 richieste a tick e 120 al minuto per modulo, riuscite o no, 60 cose all'ora, 48 in un luogo, 4 000 nell'universo contate anche
   dove nessuno guarda (`WrittenPlaces.placed`, dal piano: nessun contatore da tenere), 1 KB di stato; **256 entità vive** per modulo fra
   `world.spawn` e `ecs.spawn`, le righe del tappeto contate insieme, non per `core.*`; 8 cambi e 16 letture di forma a tick per modulo, 240 cambi
   al minuto in tutto. Una forma grande conta per i voxel che le sue azioni ripassano, uno ogni 128 000.

8. **Del server**, e da un modulo: uno specchio non posa e non cambia niente; una riga del tappeto non posa (un viandante posa con le mani).

## Conseguenze

- **Versione**: `Z` (0.14.46). Sei funzioni, sedici perché, undici tetti; due campi del piano, che un universo di prima non ha e che un kernel di prima
  ignora. Il senso di `world.spawn` non cambia, se non oltre il tetto. Ai client non arriva niente di nuovo (regola 8f).
- **Il costo**: misurato (24/12/2026, una macchina che lavorava ad altro): mettere una cosa che non ferma nessuno 0,6 ms, una solida 8-9, quasi tutti della prova che
  nessuna via si chiude (per questo le richieste al minuto, anche quelle rifiutate, hanno un tetto); un rifiuto da poco 0,4; toglierla 0,2-0,5. Un'azione di forma 5 ms su un
  cancello di 25 000 voxel, 15-25 su una casa di 550 000, 74 sul forte di 800 000 la prima volta; `form_actions` 0,2 su ciò che non è cambiato. Nel tick,
  finché nessuno chiede, niente
- **Il menu costa meno**: ciò che un'istanza offre si ricorda (`actionsSeen`), e provare un'azione non rifà più tutte quelle di prima (`withAction`).
- **Sicurezza**: V-070, chiusa.
- **Che cosa resta**: nessun modulo del seme la usa ancora (la provano `tests/contratto/prova.cose` e i test; il primo sarà il servizio degli impianti, T781);
  se l'Ingegnere la usi bene coi modelli veri non è provato. Una cosa messa da un modulo si posa solo sul suolo, mai su un piano alto né su un
  ponte, come ciò che posa un viandante. Un modulo che scrive da sé `form.done` cambia la forma come prima: senza salvarla e senza liberare nessuno.
  L'ora di un modulo è una sola per tutti i viandanti che lo usano.

## Alternative scartate

- **Scriverla in `plan.objects`**, come diceva T183: quella lista è di ciò che il Cartografo e la composizione decidono, senza un punto (lo sceglie il
  kernel a ogni posa) né chi l'ha messa; un indice nel mezzo sposterebbe le altre.
- **Aspettare che il modello sia pronto** e rispondere «riprova»: il primo tocco di un'azione appena imparata fallirebbe sempre, e un modulo
  generato non riproverebbe.
- **Accettare e ricontrollare dopo**, togliendo ciò che non sta: un modulo terrebbe l'id di una cosa sparita.
- **Rifiutare un'azione di forma se qualcuno è lì**, come fanno le porte: un modulo che chiude un cancello lo troverebbe aperto senza sapere perché, e
  chi sta sulla soglia terrebbe in ostaggio il cancello.
