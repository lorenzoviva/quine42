# ADR-0422 — I registri del mondo letti da Lua: i luoghi, gli individui, le imprese per elenchi di campi, una riga di cronaca, il caso dell'universo, le manopole

Data: 2026-12-24 · Stato: accettato · Applica: [ADR-0415](0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md) (K1 autorità, K5 primitiva), [ADR-0417](0417-il-contratto-vivente.md) (ogni faccia nel registro), [ADR-0109](0109-cio-che-esce-e-cio-che-il-concilio-scrive.md) (elenchi, non file: la regola 8f, qui verso Lua) · Tocca: [ADR-0421](0421-gli-eventi-in-ascolto-e-la-tabella-piana.md) (la tabella piana, i tetti in `LUA_LIMITS`), [ADR-0343](0343-le-vite-lunghe.md) (la cronaca), [ADR-0055](0055-semi-condivisi.md) (il caso), [ADR-0133](0133-tutto-il-consumo-si-regola-prima-di-entrare.md) (le manopole) · Riferimenti: lo studio [`docs/design/confine-kernel-universo.md`](../design/confine-kernel-universo.md) § 5.9, i dettagli [`docs/architettura/contratto.md`](../architettura/contratto.md#i-registri-letti-da-lua), la voce V-066 del [registro](../sicurezza/registro.md) (T785)

## Contesto

È la primitiva `O` di T183, «fuori vista». Un modulo poteva già lavorare dove nessuno guarda: il suo magazzino, `on_return`, e da T773
l'evento `day:phase`. Ciò che gli mancava era **sapere**: quali luoghi esistono attorno, chi ci vive, che cosa vi si costruisce. L'unico modo
era scorrere le entità, che ci sono solo nei luoghi caricati: il mondo che un modulo vedeva dipendeva da dove stava il viandante. E la gente
del mondo come politica del seme (T791, T792) ha bisogno di quattro altre cose: il registro in lettura, un numero stabile dell'universo,
l'`hashStr` del kernel, la manopola delle vite.

I registri però tengono molto più di ciò che un modulo può sapere: i ricordi di un individuo sono le parole di un viandante, i legami ne
portano il nome, la scheda è dell'Attore, le regioni trattenute sono il piano del master.

## Decisione

1. **Elenchi di campi, mai i file** (`LUA_REGISTRY_FIELDS`, `src/kernel/contract.ts`). Ogni registro che Lua legge è un elenco di campi col suo
   significato: ciò che non è nominato resta a casa, anche un campo aggiunto domani, come in `src/session/files.ts`. Da lì vengono la firma
   che l'Ingegnere legge, la tabella del documento e il filtro (`named`, `src/kernel/registries.ts`). Tre registri:
   - `world.places(x, y, r)` → i **luoghi scritti** entro `r` caselle da un punto, prima il suo e poi i più vicini: `key`, `cx`, `cy`, `name`,
     `region`, `environment`, `loaded`;
   - `world.people(place)` e `world.person(name)` → `name`, `kind`, `job`, `home`, `stage`, `alive`: **mai** ricordi, schede, legami, cose dette,
     storia, opinioni;
   - `world.ventures(place)` → `id`, `title`, `type`, `state`, `place`, `phase`, `progress`, `x`, `y`: non la squadra, i materiali, da dove è nata.

2. **Di ciò che è scritto, mai di ciò che è caricato.** Gli individui vengono da `world/people.json`, le imprese dal loro registro, i luoghi da
   un indice dei piani scritti (`WrittenPlaces`): le mappe dell'universo lette una volta all'apertura (la stessa lettura che serviva il
   grafo) e ogni piano salvato da allora, anche di un luogo dove nessuno è mai entrato. Finché le mappe non sono lette, nei primi istanti,
   valgono i luoghi del grafo dell'ultimo commit. Un altro mondo sotto lo stesso nome (una Genesi) ha i suoi. L'unico campo che cambia con chi
   guarda è `loaded`, che dice proprio quello.

3. **Ciò che il master non ha ancora dato al mondo non esce**: una regione trattenuta non dà il nome ai suoi luoghi (come in `region_at`), e un
   individuo dichiarato e ancora atteso non ha una `home`.

4. **Una sola scrittura**: `world.chronicle(name, text)`, una riga nella cronaca di un individuo vivo, che il kernel controlla: una riga pulita di
   al più 160 caratteri (`cleanText`), che non rompe la quarta parete (il filtro locale), al più 4 all'ora del mondo per modulo, sempre del peso
   più lieve (quando la cronaca è piena è fra le prime ad andarsene). Risponde `true`, o `false` e il perché. **Solo un modulo**: una riga del tappeto la scrive un
   viandante, e sarebbero le sue parole nella memoria di un individuo e in ciò che il Concilio ne rilegge. Il resto dei registri lo scrive il
   kernel coi suoi validatori.

5. **Il caso dell'universo**: `world.draw(key, a, b)` → un numero da 0 a 1 (1 mai) dal seme dell'universo, dal testo e da due numeri interi
   facoltativi (un giorno, un luogo): lo stesso ogni volta e su ogni macchina (`steadyDraw`, `src/kernel/rng.ts`). I due numeri sono sale, come in
   `hash(a, b, c, d)`, non un intervallo come in `math.random`. Il testo passa da `hashStr` **e poi** da `hash32`: `hashStr` da solo dà a «rain|1» e
   «rain|2» due numeri a pochi millesimi l'uno dall'altro, e pioverebbe dieci giorni di fila.

6. **`hash_str(text)`**, accanto a `hash`: il numero che `hashStr` del kernel dà allo stesso testo, sulle unità UTF-16, scritto nel preludio
   (2 µs per un nome: meno dell'attraversamento).

7. **`world.knob(name)`**: una manopola della lobby in lettura, fra quelle che `LUA_KNOBS` nomina: tutte le venti del censimento, da 0 a 1; mai un
   modello, un budget, una chiave. Una manopola nuova del censimento non compila finché non si dice qui se Lua la legge.

8. **I tetti** in `LUA_LIMITS.registries` (regola 8e): 8 letture a tick per modulo fra le quattro dei registri, 5 luoghi di raggio e quindi 121
   luoghi, 64 individui, 40 imprese. Oltre le 8 non torna niente e il modulo ha il guasto `module:<id>:registries`, che passa dopo un secondo
   quieto come quelli degli eventi. Il registro degli individui si legge una volta per ogni volta che è scritto, non a ogni domanda.

9. **Del server.** Uno specchio non risponde (il client non ha quei file); un universo che si legge soltanto risponde ma non prende righe.

## Conseguenze

- **Versione**: `Z` (0.14.38). Sette funzioni, un nome accanto alle tabelle, sette tetti; niente di nuovo su disco e nessun senso cambiato.
- **Costo, misurato** (la macchina dei lavori di T773, un registro di 200 individui): `world.person` 7 µs, coi sei campi letti lo stesso;
  gli individui di un luogo (5) 17 µs, 64 individui 154; il luogo di un punto 12, 25 luoghi 87, 121 luoghi 410; un'impresa 11;
  `world.draw` 7, `world.knob` 13, `hash_str` 2. Rileggere il registro dopo una scrittura, 5 ms, una volta. Il caso peggiore di un modulo sono
  otto domande da 121 luoghi in un tick, 3 ms: è per la sera (`day:phase`), non per `update`, e l'Ingegnere lo legge.
- **T791** (i bivi in Lua): l'estrazione di oggi di un bivio è `hashStr` di un testo che comincia col seme dell'universo, e il seme non esce da qui.
  I tratti di un individuo non escono neppure loro, quindi il kernel li deve comunque dare al modulo che sceglie: con loro gli dà
  l'estrazione. Gli abiti (`outfitOf`) hanno bisogno solo di `hash_str`.
- **`R`** (T786): la manopola `scripts` si legge aggiungendola a `LUA_KNOBS`. Ciò che un modulo può leggere delle parole di un viandante c'era già
  e resta: `ecs.get(id, "mind").history` tiene la conversazione degli individui caricati. Queste letture non lo allargano, ma chi manda a un
  modello il testo di un modulo lo tratti come testo di un viandante.
- **Sicurezza**: V-066, chiusa alla nascita.
- **Che cosa resta**: nessun modulo del seme la usa ancora (la provano `tests/contratto/prova.registri` e i test); l'Ingegnere la impara dal
  riferimento generato, e se la usi bene coi modelli veri non è provato.
