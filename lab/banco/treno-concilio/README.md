`# Il treno scritto dal Concilio (T770)
`
`Data: 2026-12-24 · kernel 0.14.35 · Decisione: [ADR-0417](../../../docs/adr/0417-la-libreria-di-un-mondo-coi-binari-ha-cio-che-vi-corre.md) ·
`Dettagli: [`docs/architettura/reti-del-mondo.md`](../../../docs/architettura/reti-del-mondo.md#ciò-che-corre-su-una-linea) · Prima di questa:
`[`lab/banco/treno/`](../treno/README.md), [`lab/banco/stazioni/`](../stazioni/README.md)
`
`T770 chiede una prova vera: su una copia di un universo coi binari, il mezzo scritto dai modelli veri dalla coda dell'abbonamento, poi la corsa.
`
`## Come
`
`Due copie di universi del 0.14 (`neapolis`, `orichalcum`), in `universes/` di questo worktree; gli originali non sono stati toccati. Nessuno dei
`due aveva reti: le ha scritte prima il Cartografo, poi il direttore della libreria ha chiesto ciò che vi corre.
`
````sh
`npm run abbonamento &                                                                   # la coda dell'abbonamento, mai le API
`npm run genera -- orichalcum --rigenera reti --tetto 1 --via coda
`npm run genera -- orichalcum --rigenera libreria --generi rides --libreria 2 --giro treno --tetto 1 --via coda
````
`
`## Che cosa hanno scritto
`
`| Universo | La linea (Cartografo) | \`ride\` | Ciò che la Fucina ha fatto |
`|---|---|---|---|
`| \`neapolis\` | la linea del tram, in strada, una carrozza ogni 3 minuti | «tram arancione della linea 9, lungo e snodato, coi vetri appannati, il campanello che squilla e i sedili di plastica arancio» | «Tram arancione della linea 9» |
`| \`orichalcum\` | la strada ferrata, fuori griglia, quattro carrozze ogni 8 minuti (e un tram, rimasto senza mezzo: \`--libreria 2\`) | «il treno a vapore: locomotiva nera dal fumaiolo alto, caldaia cerchiata d'ottone, vagoni di legno verniciati di verde e rosso» | «Locomotiva della strada ferrata», poi «Vagone della strada ferrata» |
`
`Tutti e tre i modelli hanno passato i controlli della classe \`railcar\` (voto dell'Artista 6, 5, 5). I quattro lati:
`
`![Il tram di neapolis](tram9.png)
`![La locomotiva di orichalcum](loco.png)
`![Il vagone di orichalcum](vagone.png)
`
`E la generica del seme, che un mezzo veste finché il suo modello non c'è:
`
`![La generica](generica.png)
`
`## Quanto è costato
`
`Dal registro degli universi (\`world/usage.json\`), al listino di Opus 5.5 (4 $ e 20 $ al milione, 0,2 $ dalla cache). Sull'abbonamento non si paga a
`chiamata: la settimana segnava 74 % prima e dopo ogni passo (\`speso: 0\`, a passi di un punto).
`
`| | Chiamate | Entrata | Dalla cache | Uscita | Al listino |
`|---|---:|---:|---:|---:|---:|
`| le reti, due universi | 2 | 33 298 | 0 | 1 508 | 0,16 $ |
`| il tram | 13 | 102 425 | 50 789 | 14 681 | 0,71 $ |
`| la locomotiva e il vagone | 22 | 150 124 | 122 042 | 25 216 | 1,13 $ |
`
`Un mezzo costa quindi 0,55-0,7 $ al listino, metà nello Scultore.
`
`## Nel browser
`
`Da soli, server di sviluppo, modelli locali (\`?skip&offline&universo=orichalcum\`), le due copie in partita singola.
`
`1. **Alla banchina.** Il treno arriva alla sua ora al nodo (36, 126) e apre le cancellette.
`   ![Il treno alla banchina](browser/01-il-treno-alla-banchina.jpg)
`2. **A bordo, a piedi.** Col tasto \`a\` dalla banchina (quota 1,25) al pianale (1,20), senza scendere sui binari.
`   ![A bordo](browser/02-a-bordo-dalla-banchina.jpg)
`3. **In viaggio**, fuori griglia, sulla via del campo. In 1 853 letture lungo la corsa, 55 sugli archi, il viandante non è mai stato fuori dal pianale
`   né si è mosso; ritardo zero.
`   ![In viaggio](browser/03-in-viaggio-fuori-griglia.jpg)
`4. **La fermata dopo**, (0, 184): «Capolinea: da qui la corsa torna indietro.», e si scende a piedi sulla banchina della stazione.
`   ![La fermata dopo](browser/04-la-fermata-dopo.jpg)
`5. **Da vicino.**
`   ![La locomotiva](browser/05-la-locomotiva-da-vicino.jpg)
`6. **Il tram di \`neapolis\`** in strada: vi si sale dalla carreggiata, un gradino di un quinto di casella.
`   ![Il tram](browser/06-il-tram-di-neapolis.jpg)
`
`Nessun guasto del kernel; in console solo tre messaggi di un'estensione del browser.
`
`## Che cosa ha trovato la prova
`
`- **Il codice del vagone provava ad agganciarsi da sé** alla locomotiva. Non fa danni (una corsa non si tocca), ma non serve: ora
`  l'Ingegnere sa che il kernel porta, guida e aggancia una carrozza di linea. Le due carrozze sono di prima di questa riga.
`- **Un tettuccio copre più del pianale che ha sotto**: dalla camera 3/4 nasconde chi sta dietro di lui. Il limite è sceso da metà a un terzo
`  del pianale (0,35; il vagone ne ha 0,31).
`
`## Che cosa non è provato
`
`In molti nel browser, il tocco, una corsa del tram da una fermata all'altra nel browser, un treno di un universo generato da capo dai modelli veri.
