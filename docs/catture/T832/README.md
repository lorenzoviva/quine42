# T832 — Ci si siede, ci si sdraia, si sta alla guida

Kernel 0.14.71 (ADR-0451), sulle copie dei tre mondi di T743 (gli originali non sono stati toccati), offline, Chrome headless con la GPU di questa macchina; il menu si apre e si sceglie col mouse. Nessuna
chiamata ai modelli, nessun modello riscolpito: i posti vengono dalle forme che c'erano. Di notte la luce è tenuta a giorno per vedere. Il banco: [`lab/banco/pose/`](../../../lab/banco/pose/README.md).

| Foto | Che cosa si vede |
|---|---|
| `neapolis-notte-castello.jpg` | casa Arrighi: Dalila e Bice nel letto a castello, una sopra l'altra; Quinto nel suo letto; il cane Fagiolo accucciato per terra |
| `neapolis-notte-letto.jpg` | la stessa notte dalla stanza accanto: la testa sul cuscino, il corpo lungo il materasso |
| `aurora-notte.jpg` | casa Palaferma: un letto solo a terra, Bruno ci dorme; gli altri due sul pavimento, supini, dove c'è posto |
| `neapolis-colazione.jpg` | la mattina: Noemi mangia sul divano, Ercole legge su una sedia della cucina; ognuno il suo posto |
| `aurora-cena.jpg` | la sera dei Macinaro: Remo cena seduto sul divano, il cane aspetta in piedi, Elvira cucina |
| `neapolis-panchina-menu.jpg`, `neapolis-panchina.jpg` | la panchina di una piazza: «Siediti» primo del menu, e il viandante seduto |
| `neapolis-panchina-cortile.jpg` | una panchina del cortile di un complesso (gli arredi all'aperto di T834): cosa del mondo, col suo posto |
| `neapolis-letto.jpg` | il viandante sdraiato in un letto di una casa, dal menu |
| `orichalcum-carrozza-fermata.jpg`, `orichalcum-carrozza-in-corsa.jpg` | «mi siedo sulla panca» nella carrozza verde del treno: sulla panca, non sul tetto; in corsa a sei caselle al secondo resta al suo posto |
| `orichalcum-carrozza-in-piedi.jpg` | si alza a corsa in moto: in piedi sul pianale |
| `neapolis-vespa.jpg`, `neapolis-utilitaria.jpg` | alla guida: a cavalcioni della Vespa; nell'utilitaria seduto, le mani avanti, le spalle al tetto (un mezzo lungo una casella è più piccolo di un corpo: è T833) |
| `aurora-per-terra-seduto.jpg`, `aurora-per-terra-sdraiato.jpg` | per terra dal menu di una casella; al primo passo è in piedi |
| `molti-bea-vede.jpg` | in molti, lo schermo di Bea: l'altro viandante sdraiato accanto alla panchina da cui si è alzato |

## Che cosa si è misurato

- **Nella carrozza in corsa** il viandante è a 0,000 caselle dal suo posto a 16, 33 e 49 caselle dalla fermata.
- **In molti** (server di sviluppo, due browser, `lab/banco/pose/molti.mjs`): il master si siede e Bea lo vede seduto sulla panchina; lei chiede lo stesso posto e resta in piedi; lui preme una direzione, si
  alza e cammina, si sdraia, si rialza camminando, e lei lo vede ogni volta. Nessun errore nelle due console.
- **I posti delle case** (Node, `lab/banco/pose/giornata.ts` e i pezzi degli interni attorno a un punto): si raggiungono 54 sedie su 58 al centro di `neapolis`, 22 su 28 ad `aurora`, 10 su 15 a `orichalcum` (le altre sono
  infilate sotto un tavolo o in un angolo), e 114 letti su 117. Chi ha un letto ci dorme sopra: 7 su 7 a `neapolis`, 5 su 6 ad `aurora` (Ilde, che ha un mestiere con un programma, si ferma fuori casa: la sua via non entra).
- **Chi non ha un letto a terra dorme sul pavimento**, sdraiato: a `orichalcum` tutte le camere dei complessi stanno ai piani di sopra, e la gente non sale le scale (T830). Era così anche prima.
- **Quanto costa**: 0,5 ms la ricerca di un posto libero, 1-6 ms sedersi (una volta), 4 ms al più la prima lettura della forma; il passo del mondo non cambia.

## Che cosa ha trovato la prova

- Il letto a castello aveva un posto solo (quello di sopra): fra i materassi ci sono quattro voxel. Ora sono due.
- I letti corti del seme (due forme su tre) non erano letti: più larghi che lunghi. Ora in ciò che serve a sdraiarsi ci si sdraia comunque, con le gambe raccolte.
- Un letto col solo fianco libero davanti a una porta non era di nessuno: chi ci sta sopra non sta sulla soglia.
- Le ginocchia di chi siede dietro toccano la sedia davanti: due sedie in fila sono di uno solo.
- Il gradino di una fontana, con la pompa dietro, sembrava un sedile: una cosa che nessun genere nomina vuole uno schienale vero.
- Chi osserva da una soglia tiene chiusa la porta, e chi deve passare cambia impegno: nelle prove si guarda da un'altra parte.
