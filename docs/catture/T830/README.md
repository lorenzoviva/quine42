# T830 — ciò che uno fa è ciò che si legge, e nessuno dorme sulla soglia

Kernel 0.14.69 (ADR-0449), sulle copie di `neapolis` e `orichalcum` di T743, da soli e offline, server di sviluppo, Chrome headless con la GPU di questa macchina. Nessuna chiamata ai modelli. Il banco:
[`lab/banco/sonno/`](../../../lab/banco/sonno/README.md). Di notte la luce è tenuta a giorno per vedere.

## Il gatto (`neapolis`, Cascine del Granturco)

Carota ha il modulo `npc.animal` (all'apertura: `npc.tobia-cane-di-quartiere → npc.animal`, un commit, nessuna chiamata) e il modello del gatto. Di giorno dorme accanto a Lucia
([`gatto-day.jpg`](gatto-day.jpg)) e l'etichetta dice «dorme sul letto»; di notte gira e dice «caccia topi nei campi» ([`gatto-night.jpg`](gatto-night.jpg)). Chi va a letto dice «va a dormire» finché non c'è.

## La notte in tre case (`orichalcum`) e in un palazzo (`neapolis`)

| Attorno alla partenza di `orichalcum`, di notte | prima | dopo |
|---|---:|---:|
| addormentati | 8-9 | 8 |
| a meno di una casella dal mezzo di una porta | 3 | 0 |
| in due sullo stesso punto (sotto 0,6 caselle; dopo, sotto 0,45) | 1 | 0 |

[`case-night-1.jpg`](case-night-1.jpg): Zaccaria e il cane Bozzolo; [`case-night-3.jpg`](case-night-3.jpg): Lucia, Ersilia e il cane Zufolo; [`case-night-4.jpg`](case-night-4.jpg).
[`palazzo-night-4.jpg`](palazzo-night-4.jpg): i Galli nel loro appartamento, ognuno col suo fumetto una volta sola, quando ci è arrivato. La forma di un complesso arriva dopo minuti: chi va a casa prima dorme fuori e rientra
quando la casa si vede (visto coi Ferrante).

Trovato guardando: i `letti` si riconoscevano da un pezzo di parola, e in `neapolis` la gente dormiva accanto alle moto «sul ca**valletto**»; un letto ai piani di sopra mandava a dormire sul pavimento sotto; il centro di una casa
diceva «???» sopra chi ci dormiva; una bestia di casa restava chiusa fuori.

## Le due porte del gioco

- **Da soli, dieci minuti a lobby aperta** ([`lobby-aperta.jpg`](lobby-aperta.jpg), T829): ora 0, fame 85, sete 85, salute 100 dal primo minuto al decimo; i 24 luoghi attorno ci sono in bozza, e si stendono solo entrando (la lobby
  trattiene anche la generazione). 20 secondi dopo «Entra nel mondo»: ora 15, fame 83,2, sete 82,3, i 24 luoghi stesi ([`lobby-dentro.jpg`](lobby-dentro.jpg)).
- **In molti, chi non è il master** ([`molti-bea-lobby.jpg`](molti-bea-lobby.jpg) → [`molti-bea-subito.jpg`](molti-bea-subito.jpg)): chiusa la lobby il mondo si vede senza titolo (24 secondi, quanti ne chiede il mondo per partire),
  fame e sete a 99,99. L'etichetta del client sottile dice il gesto: «cucina», «se ne sta lì», «gira lì attorno».
