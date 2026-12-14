# ADR-0367 — Lo stile del mondo su ogni edificio

Data: 2026-12-14 · Stato: accettato (task T688 del backlog; richiesta dell'autore del 5/12, dopo la prova della run 4 in `thalassa`) ·
Riferimenti: ADR-0042 (Scultore e Artista), ADR-0183 (le strutture che crescono a regole), ADR-0239 (le specialità dello Scultore), ADR-0241
(le parti del seme), ADR-0302 (le tavolozze delle tipologie), ADR-0366 (il fantasma di ciò che non è pronto), T675 (l'indagine sulle miniature)

## Contesto

Nella run 4 l'autore ha visto in `thalassa` due stili di edifici: uno riconoscibile e coerente (legno, porticato, finestrelle coi battenti) e un
altro che sembra innestato, alieno (tetti di coppi rossi, finestre da città moderna, muri bianchi); e colori che andrebbero usati con
parsimonia. L'indagine (`lab/banco/stile-thalassa/README.md`) ha escluso i modelli trapelati o portati (T675: in thalassa nessun generico del
seme, nessuna carta portata, nessuna rigenerazione; il compositore non offre i programmi del seme fuori dalla sua epoca): i due stili sono
**tutti dello Scultore di thalassa** (gemini-4-neon, alla generazione del 3/12). Il primo sono la casa comune e le Medie del Capomastro; il
secondo sono **le undici strutture Grandi che crescono a regole** (l'Architetto), e lo spiegano tre cose:

1. **La guida dice i coppi rossi come accento raro, ma niente lo fa valere**: «accenti saturi e rari: rosso mattone dei tetti di coppi»
   sta in fondo alla riga della palette, e lo Scultore, che scolpisce un edificio alla volta, non sa quanti altri tetti rossi ci sono: sette
   Grandi su undici hanno il tetto di coppi, e anche cinque Medie su sei.
2. **Le finestre di `part-window` sono «framed and glazed», in file centrate su ogni faccia**, e l'Artista vuole «almeno 6 finestre su 3
   lati»: con un vetro chiaro (`#7fc8c0`) e i muri di calce della guida ogni Grande diventa una facciata a griglia da città.
3. **L'Artista giudica la qualità, non lo stile**: il voto guarda la lettura da lontano, i contorni, le proporzioni; un edificio ben fatto di
   un'altra epoca prende 5-6 come uno coerente, e nessuna revisione lo riporta nel mondo.

## Decisione

1. **La richiesta di un edificio dice lo stile** (`styleLine` in `describe`, per le classi `structure` e `building`, `STYLED_CLASSES`): la
   guida vale per lui come per ogni altro del mondo; muri, tetto, porte e finestre dei materiali che nomina per l'età e la terra (scuri,
   un'apertura scura, il vetro solo dove l'età lo ha; finestre poche e piccole dove la terra è calda), mai quelli di un'altra età o di una
   città moderna. Nella richiesta, non nel prompt: le sezioni non crescono (il prompt delle strutture resta nel suo tetto, ADR-0210).
2. **Gli accenti rari sono rari per conto del kernel** (`accentAllowed`, `ACCENT_SHARE` = 4): un concetto su quattro, dalle sue parole
   (`hash32(hashStr(nome))`, lo stesso a ogni taglia del concetto), può portare un accento raro della guida su una parte (un tetto, una porta,
   gli scuri), mai su tutto; gli altri prendono i colori comuni. La richiesta lo dice all'uno e agli altri.
3. **L'Artista giudica lo stile prima della qualità** (`inStyle` nello schema di `model.judge`, `critiqueOf`): un modello che sembra
   innestato da un'altra età o da un altro luogo non è nello stile, comunque sia fatto; il kernel gli dà al più `OFF_STYLE_SCORE` = 5 e mette
   per primo fra i problemi `OFF_STYLE_PROBLEM`: sotto il 7 lo Scultore lo rifà con le parole dell'Artista (`sculpt`, la revisione delle
   strutture e delle figure), e fra due candidati vince quello nello stile. Una risposta senza il campo (di prima, di un altro modello) vale
   nello stile.
4. **La guida della Genesi ha le righe sue** (`genesis.style`, `styleMarkdown`): `accents`, i pochi colori saturi da usare di rado, ognuno
   su poche cose («Accenti rari (su poche cose, mai su ogni tetto o muro): …»), e `buildings`, di che cosa sono fatti gli edifici di
   quest'età e di questa terra (muri, tetti, porte, finestre) e come cambiano con ogni clima del mondo («Edifici: …»); la palette dice i
   colori comuni. Una guida di prima, senza quelle righe, si legge come prima: gli accenti stanno nella sua palette.
5. **I prompt**: l'Artista (`artist.md`) ha «lo stile del mondo prima della qualità»; il Capomastro (`mason.md`) e l'Architetto
   (`architect.md`) dicono le finestre dell'età (il vetro di `part-window` solo se l'età lo ha).

Il contratto non cambia (kernel 0.13.49): niente su disco cambia forma; ciò che è già scolpito resta finché non si riscolpisce.

## Conseguenze

- Gli edifici scolpiti da qui in avanti seguono la guida e portano gli accenti con parsimonia; quelli che l'Artista trova fuori stile
  costano una revisione in più (una scrittura e un giudizio: per una Grande su Opus 5.5 circa 0,3 $).
- I modelli già scolpiti di thalassa non cambiano da soli: il resoconto dice quali riscolpire, col comando e il costo, e la guida di thalassa
  (scritta prima delle righe nuove) si può completare a mano con «Accenti rari» ed «Edifici» prima di riscolpire.
- Un accento raro su un edificio su quattro è una misura della libreria, non del luogo: un luogo può averne due vicini o nessuno.

## Alternative scartate

- **Contare i tetti rossi della libreria e dirlo nella richiesta**: vuole i colori di ogni programma per parte (il nome della lettera è
  nella lingua del mondo, «tetto di coppi»), una misura fragile e cara a ogni richiesta; la quota dal nome del concetto è deterministica,
  gratis e uguale online e offline.
- **Togliere il vetro da `part-window`**: il vetro c'è dove l'età lo ha (Neapolis, Ferrolva); il colore di G lo dà lo Scultore, ed è lì che
  la guida deve arrivare.
- **Un controllo del kernel sulla tavolozza** (rifiutare un programma col colore di un accento): gli accenti della guida sono parole
  («rosso mattone»), non codici, e il giudizio di stile è dell'Artista, che vede le foto.
