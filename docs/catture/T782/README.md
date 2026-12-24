# T782 — i pannelli ricchi, un terminale e una scacchiera (ADR-0430), 24/12/2026

Il banco è [`lab/banco/pannelli/`](../../../lab/banco/pannelli/README.md): il seme coi due moduli di prova, offline; i due oggetti hanno il modello del banco da lavoro.

1. `1-terminale.jpg`: da soli, `E` e «Usa»; ciò che si scrive va con Invio, l'HTML resta testo, una riga a metà resta dov'è mentre lo schermo va avanti.
2. `2-labirinto.jpg`: il comando `labirinto` apre il secondo pannello dello stesso modulo; frecce e WASD muovono il segno, il viandante sta fermo.
3. `3-scacchiera-il-nero.jpg`, `4-scacchiera-il-bianco.jpg`: due schede, la stessa partita, ognuno col suo lato vicino; la mossa dell'altro arriva a finestra aperta.
4. `5-biglietto-da-un-evento.jpg`: Bea ha lasciato cadere la borsa; un modulo che ascolta `item:dropped` le apre un biglietto. All'altra scheda non è arrivato niente.
5. `9-elenco-ed-etichetta.jpg`: lo stesso biglietto da soli, sulla build di produzione, con un'etichetta e un elenco; una riga che è HTML si legge com'è scritta.
6. `6-a-tocco-terminale.jpg`, `7-a-tocco-labirinto.jpg`, `8-a-tocco-scacchiera.jpg`: 844 × 390 con tocchi veri (`tocco.mjs`): la riga e il suo pulsante alti 47 px, i tasti
   accanto alla griglia, una casella di 35 px.

I due controlli lasciati da T801, sul base di partenza (0.14.45, da soli e offline):

- `base-1-genesi-manopole.jpg`: la Genesi con «Richieste dei moduli» (T786) e il livello dell'Ingegnere (T777) insieme: la stima cambia con ognuna delle due (1,439 $ a 0 e `standard`,
  1,447 a 0,6, 1,509 a `strong`, 1,517 con tutte e due, 1,964 a `max`); nella lobby i valori si ritrovano, entrati nel mondo non si cambiano più.
- `base-2-pioggia-dal-chiuso.jpg`: una pioggia chiesta con `world.ambient_set` (T774) vista da dentro una casa: nella stanza non cade una goccia, ma quattro o cinque strisce in primo
  piano, fra la camera e la casa, le passano davanti e sembrano cadere sul pavimento. Non si corregge qui.
