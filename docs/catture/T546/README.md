# T546 — Il Paesaggista della copertura, nel browser

Preview della build (porta 4866), `?skip&offline&universo=t546prova` (un universo usa e getta dal seme, tolto alla fine), Claude in Chrome.

1. `1-genesi-offline-la-copertura-del-pascolo.jpg` — dopo `runGenesis('un regno di pastori sulle colline, con orti e spiagge')` offline (6 s):
   il Cartografo (`genesis.cover`, i modelli locali) ha dato al pascolo ciuffi 1,5 e sassolini 0,15, all'orto ciuffi 0,4 e i «Cespi di cavolo»
   0,8 (nuovi, in fila nel `ModelDirector` per il Paesaggista, non disegnati finché la libreria non li ha), alla sabbia sassolini 0,3, `[]` al
   tratturo e alla neve. Attorno al viandante (25 × 25 caselle) 667 istanze su 396 caselle; il tratturo nudo.
2. `2-un-pascolo-di-prima-la-copertura-dal-nome.jpg` — tolto il campo `cover` al pascolo (come un universo di prima): la riparazione dal nome
   gli dà, in memoria, la copertura del prato del seme (ciuffi, arbusti bassi, sassolini); il manifest resta senza.
3. `3-copertura-dal-nome-spenta.jpg` — `setCoverByName(false)`: un commit «copertura dal nome spenta», `coverByName: false` nel manifest dei
   terreni, il pascolo nudo; dopo la ricarica della pagina lo stato è riletto dal disco.
4. `4-riaccesa-dalla-console.jpg` — la riga «Copertura dal nome: spenta · Accendi» nella scheda «Concilio» della console (F2, `?dev`): il
   bottone la riaccende con un commit e la copertura torna.

Nessun errore nella console della pagina.
