# ADR-0439 — I suoni e gli effetti da Lua: `world.sound`, `world.flash`

Data: 2026-12-25 · Stato: accettato · Applica: [ADR-0415](0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md) (K5 primitiva), [ADR-0417](0417-il-contratto-vivente.md) (ogni faccia nel registro), [ADR-0109](0109-cio-che-esce-e-cio-che-il-concilio-scrive.md) (ciò che esce è un elenco), [ADR-0009](0009-corona-nascosta.md) e [ADR-0124](0124-la-corona-si-disegna-solo-fuori-dal-cerchio.md) (la regola 8) · Tocca: [ADR-0126](0126-il-suono-nel-gioco-e-del-client.md) (il suono resta del client; qui il primo messaggio che dice *quale*), [ADR-0437](0437-contesto-trappole-e-tetto-risposta-dell-ingegnere.md) (il contesto dell'Ingegnere, `CALL_TOKENS`) · Riferimenti: lo studio [`docs/design/confine-kernel-universo.md`](../design/confine-kernel-universo.md) § 5.5, i dettagli [`docs/architettura/contratto.md`](../architettura/contratto.md#i-suoni-e-gli-effetti), la voce V-077 del [registro](../sicurezza/registro.md) (T784)

## Contesto

È la primitiva `X` di T183. Un fucile che spara, una porta che sbatte, una fucina: il codice di un modulo poteva cambiare il mondo e dire una riga, ma
nessuno lo sentiva né lo vedeva succedere. I suoni del gioco nascono da eventi del bus locale (ADR-0126) e nessun messaggio porta a un client un evento
che dura un istante. Nella libreria c'erano già diciannove effetti sonori che nessun momento del gioco chiama.

## Decisione

1. **`world.sound(name, x, y)`** suona una volta, attorno a un punto, un **effetto sonoro della libreria**. Il nome è l'id del modello senza
   `sound-effect-` (`"forge-hammer"`); vale anche l'id intero. Solo un programma con `use: "effect"`: né un brano né i preset del SoundLab.
2. **Solo un programma validato.** Ogni porta della libreria passa già dalle soglie del validatore (il Musicista, le carte, la pubblicazione); restano fuori i due
   casi in cui un programma c'è senza averle passate: quello che il master ha **scritto a forza** (`saveFile(…, force)`, in `unsaved`) e una **carta
   portata che non funziona** (`broken`). Il kernel non rivalida a ogni chiamata: tre rese costano fino a 100 ms, più di un tick.
3. **Non i suoni del gioco**: `fault`, `rollback`, `threshold`. Dicono un guasto, un ritorno e il bordo del cerchio, che il mondo non deve dire (regola 8).
4. **`world.flash(kind, x, y, { color, size, seconds, z })`** mostra per un momento un effetto di un **elenco chiuso** (`LUA_FLASHES`): `spark`, `smoke`, `dust`,
   `splash`, `glow`, `shake`. Ogni tipo dice misura, durata e colore di suo; oltre il massimo vale il massimo. `z` è l'altezza dei piedi che dà `world.cast`;
   senza, il piano del viandante che sta in quel punto, o il terreno.
5. **Rispondono** `true`, o `false` e il perché, da un elenco chiuso (`CUE_REASONS`: `module`, `often`, `name`, `where`, `value`). Lontano da tutti la risposta è `true`: non
   parte niente e non costa niente della quota al secondo.
6. **Il server dice quale, il client lo fa** (ADR-0126 resta). Il kernel sceglie l'istanza (uno di quattro semi, da ciò che è deterministico: seme del mondo, tick, punto) e dice
   l'evento `world:cue` sul suo bus. Da soli lo sente la pagina; in molti la sessione, che lo mette nel campo nominato **`cues`** dell'aggiornamento
   dopo, ai soli client entro 24 caselle; lo specchio lo ridice sul suo bus. Una strada sola. Mai nel `welcome`, mai due volte, mai chi l'ha chiesto.
7. **Niente resta**: né nello stato, né in un file, né nella simulazione.
8. **I lampi hanno un tetto dove si disegnano.** In un secondo qualunque un client mostra al più **tre** fra bagliori forti e scosse, chiunque li chieda (`StrongLights`,
   nell'orologio di chi guarda; WCAG 2.3.1, come il glitch). «Forte» non è una soglia: un bagliore conta quanto è grande, fino a uno, così dieci piccoli non passano
   al posto di uno. Il conto sta in `Kernel.cueSeen`, da soli e in uno specchio: non lo passa un modulo, né molti insieme, né un server che mente. Chi ha chiesto
   al sistema meno movimento non vede scosse.
9. **Con la corona niente** (regola 8): `cueSeen` tace appena la corona si mostra, per il suono come per l'effetto.
10. **I tetti** in `LUA_LIMITS.cues`: 4 suoni e 4 effetti a tick per modulo (oltre, il guasto `module:<id>:cue`, uno), 12 e 12 al secondo per modulo, 30 e 30 per universo, 16
    ad aggiornamento, 6 voci su 8 (due restano al gioco), 8 secondi a suono, 6 bagliori e 400 pezzi a schermo.
11. **Solo un modulo**, mai una riga del tappeto, come per l'atmosfera (ADR-0427): una riga gira a ogni tick e consumerebbe la quota di tutti (regola 8e).
12. **L'Ingegnere sa i suoni del mondo**: una terza riga del suo contesto (`buildEngineerContext`), nel prompt variabile ed entro lo stesso tetto di caratteri. Un nome fra
    ventisei non si indovina, e il riferimento, che è uguale per ogni mondo e sta in cache, non li può dire. Mai quelli di una carta portata.

**Il disegno** (`src/render/flashes.ts`): cubetti come il resto del mondo, che volano, salgono o si spargono; un bagliore è un alone e la luce che gli incantesimi hanno
già, perché una luce in più rifarebbe ogni materiale. **Il suono**: intero fino a 3 caselle, niente a 24, più a destra o a sinistra secondo la camera.

## Alternative scartate

- **Il server sceglie i campioni o manda il suono**: contro ADR-0126, e centinaia di KB per un colpo di martello.
- **Il tetto dei lampi sul server**: due mondi, due moduli o un server modificato lo passerebbero; conta ciò che arriva a un occhio.
- **Un suono che dura o che gira** (una cascata, un motore): ha un inizio e una fine da tenere, quindi è stato, non un istante. Resta fuori.
- **Rivalidare il programma alla prima chiamata**: un tick fermo per ciò che ogni porta della libreria ha già provato.

## Conseguenze

- **Versione**: `Z` (0.14.58). Due funzioni, dieci tetti, un campo facoltativo nel protocollo.
- **Costo, misurato**: `world.sound` 10 µs, `world.flash` 20-24; nel tick niente finché nessuno chiede.
- **Il conto dell'Ingegnere**: il riferimento cresce di 1 547 caratteri (55 723) e il contesto di 383; `forge.code` 33 300 token, `forge.fix` 33 500, `prefix` 26 400
  (→ [`costi.md`](../architettura/costi.md)).
- **Sicurezza**: V-077, chiusa alla nascita.
- **Che cosa resta**: nessun modulo del seme li chiede ancora; come appaiono e come suonano lo prova T817 (`lab/banco/effetti/`); un muro non attutisce un suono; se
  l'Ingegnere li usi bene coi modelli veri non è provato.
