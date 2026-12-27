# QUINE42 in breve

> **Livello 1** della documentazione ([ADR-0266](adr/0266-la-documentazione-a-livelli.md)): il quadro in due pagine, i dettagli un link più in
> giù. Non dice versioni, task né crediti, che cambiano ogni giorno: quelli stanno nel [quadro](pipeline/quadro.md) e nelle [fasi](fasi.md).
> Se qualcosa qui non torna con [`AGENTS.md`](../AGENTS.md), vince `AGENTS.md`, e si corregge qui.

## Il gioco

Un gioco 3D a voxel visto dall'alto in 3/4, il cui mondo è generato dall'IA in ogni aspetto tranne il kernel. Il viandante vive in un cerchio:
un **tappeto** compensa ogni suo passo e lo riporta al centro. Attorno, ferma e invisibile da dentro, c'è la **corona**: lo studio dove il
Concilio lavora, il codice sorgente dell'universo; chi ci arriva ne fa parte. Nel terreno brillano le **rune**, token Lua veri: ciò che è
scritto sul tappeto si esegue, e il giocatore può rompere la simulazione o riscriverla. **Due tavoli**: il Concilio (o il master) fa il
mondo, dentro il mondo si vive un mondo reale, senza meta-gioco. Il design di partenza: [`design.md`](design.md).

## Come è fatto

- **Il kernel** (`src/kernel/`, TypeScript) è il pavimento: tick, entità, luoghi, terreno, regole, validatore, sandbox, migrazioni.
  La sua versione `X.Y.Z` dice era, contratto e incremento: un universo di un altro contratto si porta con una migrazione, o si legge soltanto.
- **L'universo** (`universes/<nome>/`) è un repository git: moduli con il manifest, Lua, programmi, piani dei luoghi, stato del mondo.
  Nasce dal seme `universe/`; i saldi stanno fuori.
- **Lua in sandbox**: la logica dei moduli, che vede solo `Host`, entro tetti di istruzioni e memoria.
- **MarkovJunior** (`src/mj/`): ogni aspetto (modelli, terreni, suoni) è un programma di riscrittura, un'istanza è un seme.
- **Il Concilio** (`src/kernel/agents/`): agenti sui modelli di Google o di OpenRouter (Narratore, Cartografo, Scultore, Artista, Fisico,
  Ingegnere, Arbitro, Referente, Musicista, Scenografo, Attore) e le decisioni chiuse di Jev; lavora per i luoghi che un viandante
  raggiunge presto, e ogni chiamata dice chi paga.
- **La direzione** ([ADR-0342](adr/0342-l-ia-scrive-la-libreria-il-kernel-compone-il-mondo.md)): l'IA scrive la **libreria** del mondo, alla
  Genesi e arricchendola in sottofondo; ogni luogo lo compone il kernel dalla libreria, col seme, uguale online e offline; dove la coerenza
  manca il dettaglio non si genera. Lo studio e la catena: [`design/mondo-dalla-libreria.md`](design/mondo-dalla-libreria.md).
- **A schermo** (`src/render/`, `src/ui/`, `src/audio/`): three.js a cartone, i worker per le forme e il terreno, l'HUD, il tocco.
- **In molti** (`src/session/`, `server/`): il kernel gira sul server, un processo per mondo, e il client è sottile; attorno il server di
  produzione, gli account, i varchi delle chiavi, i saldi.
- **Attorno**: il sito (`site/`), il laboratorio di MarkovJunior (`lab/`), la pipeline degli agenti (`tools/pipeline/`).

## Le regole inviolabili, una riga ciascuna

Per intero, con le eccezioni, in [`AGENTS.md`](../AGENTS.md#regole-inviolabili).

- **0** Niente meta-gioco dentro il mondo: ciò che rompe la quarta parete si chiede di nuovo o si ritira.
- **1** Il kernel non si modifica da Lua; Lua vede solo `Host`.
- **2** Tutto il generato passa dal validatore: l'IA non rompe mai il gioco, e ciò che fallisce lo ripara l'Ingegnere.
- **3** Il giocatore può rompere il gioco: si isola, si mostra, si torna indietro.
- **4** Stato nei componenti, logica senza stato.
- **5** Ogni contenuto è un modulo autosufficiente col suo manifest.
- **6** Due repository, il kernel e l'universo; si committano solo stati validi (un guasto trattiene il codice, mai i dati), e ciò che la rete non porta resta in fila.
- **7** Il kernel è il pavimento: sopravvive a NaN, nil, cicli infiniti.
- **8** Dal cerchio nessuno vede la corona: lo decide solo il kernel.
- **8b** Chi non è il master non riscrive il mondo; l'identità la verifica il server.
- **8b-bis** A partita in corso nessuno cambia le regolazioni dell'IA; solo il ritmo del mondo, e solo verso il basso.
- **8c** Un universo contiene solo percorsi ammessi, e il server lancia git da un punto solo.
- **8d** Saldi, pagamenti, carte fatte a mano, ospiti e identità stanno fuori dall'universo.
- **8e** Un giocatore solo non consuma il mondo: ogni messaggio ha il suo ritmo.
- **8f** Ciò che esce al client e ciò che il Concilio scrive sono elenchi.
- **8g** Ogni mondo di molti è un processo senza segreti.
- **8h** In pubblico solo il server di produzione, che non parte senza la sua configurazione.
- **8i** Chi paga si dice, non si ricava: lo risolve il kernel in un punto.
- **8j** Un socket costa solo se dice chi è, un mondo vive solo finché c'è qualcuno.
- **9** Le chiavi non arrivano mai al browser, ognuna ha il suo varco; il testo del viandante solo a chi non conserva niente.
- **10** Ciò che sembra invalicabile lo è, ciò che sembra percorribile lo è: il gradino, la rete di ogni luogo, il nuoto e le cascate, i guadi, il vuoto, i veicoli.
- **11** Solo testo, niente immagini generate: ogni aspetto è un programma.

## I sottosistemi

Ognuno ha un file in `docs/architettura/` (l'indice con i file sorgente è [`architettura-dettagli.md`](architettura-dettagli.md)), da leggere prima di toccarlo.

- **Il mondo**: [rune e magia](architettura/spazi-rune-magia.md) · [lessico](architettura/lessico.md) ·
  [geografia](architettura/geografia.md) · [rilievo](architettura/rilievo.md) · [rete e gradini](architettura/rete.md) ·
  [acqua](architettura/acqua.md) · [idrografia](architettura/idrografia.md) · [reti del mondo](architettura/reti-del-mondo.md) · [automi](architettura/automi.md) · [fisica e natura](architettura/fisica.md) ·
  [sotterranei](architettura/sotterranei.md) · [lotti e strutture](architettura/lotti.md) · [taglie](architettura/taglie.md) ·
  [strutture modulari](architettura/strutture-modulari.md) · [impianti](architettura/impianti.md) · [ipogei](architettura/ipogei.md) · [veicoli](architettura/veicoli.md) · [portato da](architettura/portato.md) · [pose e posti](architettura/pose.md) · [pianeti](architettura/pianeti.md) ·
  [semi](architettura/semi.md) · [grafo del mondo](architettura/grafo.md)
- **Le persone e le regole**: [regole ed effetti](architettura/regole-effetti.md) · [società](architettura/societa.md) ·
  [partita e viandanti](architettura/partita-viandanti.md) · [corona](architettura/corona.md) ·
  [sala sistemi](architettura/sala-sistemi.md)
- **Il Concilio e i programmi**: [il Concilio al lavoro](architettura/concilio.md) · [i modelli dell'IA](architettura/gemini.md) ·
  [MarkovJunior](architettura/markovjunior-modelli.md) · [l'assistente dell'editor](architettura/assistente.md) · [suono](architettura/suono.md) ·
  [Lua](architettura/lua-sandbox.md) · [il Contratto](architettura/contratto.md) · [abbonamenti e generazione differita](architettura/abbonamenti.md)
- **Giocatori e soldi**: [multigiocatore](architettura/multigiocatore.md) · [lobby](architettura/lobby.md) ·
  [account](architettura/account.md) · [carte e crediti](architettura/carte-crediti.md) · [Stripe](architettura/stripe.md) ·
  [clone ed eredità](architettura/clone-eredita.md)
- **A schermo e fuori**: [mondo in 3D](architettura/mondo3d.md) · [cartone](architettura/cartone.md) ·
  [sito](architettura/sito.md) · [self-hosting](architettura/self-hosting.md) · [stack](architettura/stack.md) ·
  [comandi](architettura/comandi.md) · [struttura](architettura/struttura.md) ·
  [costi](architettura/costi.md) · [prova nel browser](architettura/convalida-browser.md) · [stato](architettura/stato.md)

## Come si lavora

- L'autore scrive in [`to-do.md`](userchats/to-do.md); il pianificatore ne fa task nel [backlog](plans/backlog.md); la
  [pipeline](pipeline/README.md) li esegue in parallelo, uno per worktree, su più provider, e l'orchestratore li integra. Le domande
  per l'autore sono in [`aperte.md`](pipeline/domande/aperte.md).
- **Prima nel seme e nell'universo, poi nel kernel** ([ADR-0415](adr/0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md)): una funzionalità
  di gioco nasce come dati, programma o Lua del seme, o come compito del Concilio; nel kernel entra solo ciò che è autorità, invariante,
  budget, derivazione o una primitiva generale, e si dice quale. Il criterio: [confine](architettura/confine.md); ciò che il kernel dà agli universi: [il Contratto](architettura/contratto.md).
- Lo sviluppo ha sei [fasi](fasi.md); uno step è un obiettivo condiviso fra task.
- Ogni decisione architetturale ha un [ADR](adr/README.md), ogni concetto un nome nel [glossario](glossario.md). Il codice parla inglese,
  documenti e interfaccia italiano, il mondo la lingua del suo universo ([lingua interna](lingua-interna.md)).
- Le vulnerabilità hanno un [registro](sicurezza/registro.md) e una suite di test; chi ospita un server segue [`self-hosting.md`](self-hosting.md).

## I livelli della documentazione

| Livello | Che cosa | Come si legge |
|---|---|---|
| 1 | questa pagina | per prima, intera |
| 2 | [`AGENTS.md`](../AGENTS.md): il nucleo, cioè le regole, il contratto e il protocollo | a ogni sessione, intero |
| 3 | i [dettagli](architettura-dettagli.md) (un file per sottosistema in `architettura/`), il glossario, la lingua interna, le fasi, gli [studi](design/), le [guide](guide/) | la parte che serve |
| registri | ADR, backlog, diario della pipeline, consumi, richieste dell'autore, [archivio](archivio/) | si cercano, non si leggono |

Chi aggiorna che cosa, e che cosa controllano i test: [`design/documentazione.md`](design/documentazione.md#regole).
