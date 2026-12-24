# T783 — la mira e la linea di vista (ADR-0433), 24/12/2026

Il banco è [`lab/banco/mira/`](../../../lab/banco/mira/README.md): il seme con un fucile da impugnare, tre bersagli e un muro, offline; la luce del giorno è tenuta dalla console.

1. `1-da-soli-di-sbieco.jpg`: da soli, `F` col cursore sul primo bersaglio: il colpo va di sbieco, oltre le quattro direzioni, e lo prende.
2. `2-da-soli-il-mirino-sul-muro.jpg`: `B` tenuto, il cursore sul bersaglio dietro il muro: la linea finisce sul muro (il punto rosso), e il colpo si era fermato lì.
3. `3-bea-colpisce-di-sbieco.jpg`: due schede; Bea punta il terzo bersaglio e spara. Davanti a lei non c'è nessuna cosa (`action` senza `entity`): prima il client si fermava lì, ora il colpo parte dal server.
4. `4-bea-il-mirino-sul-muro.jpg`: il mirino di Bea sul muro.
5. `5-il-master-vede-il-punto-di-bea.jpg`: la scheda del master nello stesso momento: vede il punto, che è una cosa del mondo, e il fumetto del bersaglio. Dove punta Bea non gli arriva.
