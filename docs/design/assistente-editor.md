# L'assistente dell'editor MarkovJunior: chi paga, i modelli, gli allegati misurati, il prompt, le modifiche (T521)

Data: 2026-11-29 · Richiesta: l'autore, 26/11 («un assistente nell'editor con API a consumo: l'utente scrive un prompt e sceglie cosa
includere: la foto 3/4 del risultato, come all'Artista; il codice intero, una porzione o niente; uno o più passi della traccia, come
screenshot del laboratorio, codice e render insieme, attento al telefono, o come dati strutturati, i dati del debugger; il render come
cattura, foto 3/4 o voxel se pesa meno») · Nasce da T520 (il debugger, [ADR-0308](../adr/0308-il-debugger-dell-editor-mj.md): `DebugState`,
`src/mj/debug.ts`) · Riferimenti: ADR-0169 (i laboratori dei giocatori), ADR-0193 e ADR-0197 (OpenRouter e le chiavi dei giocatori),
ADR-0291 (la via diretta ad Anthropic), ADR-0204 (la ritenzione zero), ADR-0239 (lo Scultore a specialità), ADR-0118 (la traccia) ·
Misure: `npx vite-node lab/scripts/assistente-token.ts -- --root H:/projects/rune --json lab/out/assistente-token.json`.

Niente codice del gioco: lo studio dice che cosa servirebbe, perché, quanto costa e in che ordine; ogni fatto di oggi è letto nel codice,
col file. Il solo codice nuovo è lo script delle misure. **Nessun modello ha generato niente**: i token li hanno contati i fornitori stessi,
`countTokens` di Gemini e `count_tokens` di Anthropic, che non costano.

## In breve

1. **Chi paga**: il giocatore, con la sua chiave di OpenRouter (ADR-0197), per una rotta nuova del server (`POST /api/assistant`) che
   rifà il corpo da sé: il browser non vede mai una chiave (regola 9) né sceglie il prompt di sistema. Da soli sul PC la stessa rotta usa
   anche le chiavi dell'autore (`GeminiGate`, `AnthropicGate`). Mai la chiave del server, se l'autore non decide altro (domanda 1).
2. **I modelli**: Gemini 3.8 Flash come predefinito (≈ 1,5 centesimi per una domanda su un modello piccolo, ≈ 5 su una struttura); Opus 5.5
   come «forte»; Sonnet 5.5 nel mezzo, da aggiungere all'elenco di OpenRouter (domanda 2).
3. **Gli allegati** (misurati, § 5): la foto 3/4 è sempre l'allegato che pesa meno per ciò che dice (su Gemini ≈ 1 080 token qualunque sia la
   grandezza, 253-274 a risoluzione bassa; su Claude da 58 a 963); il codice intero di un modello piccolo 1 300-2 200 token, di una struttura
   26-41 mila; lo stato del debugger, ridotto ai nodi che hanno agito, la metà del JSON intero (1 000-10 000). Lo **screenshot** del laboratorio
   non conviene: costa quanto o più della foto, il codice vi si legge peggio che in testo, e sul telefono pesa di più; al suo posto si
   mandano **codice in testo e foto insieme**, che è ciò che lo screenshot mostrerebbe (domanda 3).
4. **Il prompt**: il nucleo dello Scultore e la sezione del suo mestiere (ADR-0239), che il server sceglie dalla classe del modello, più una
   sezione dell'editor (le due semantiche, il debugger, la forma della risposta); in inglese; senza storia lunga.
5. **Le modifiche**: la risposta è una spiegazione e una lista di **sostituzioni** (testo da trovare → testo nuovo), mai l'XML intero di una
   struttura (40 mila token di uscita, oltre il tetto di Opus); l'editor le mostra come un diff, l'utente le accetta pezzo per pezzo, si
   compila e si controlla prima di applicare, e «↶» le toglie (domanda 4).
6. **La catena**: sei task (≈ 13 % in tutto, § 12), il primo la rotta del server con i suoi test di sicurezza.
7. **La prova pagata** (§ 15, 0,67 $): tutte le sostituzioni proposte si applicano e compilano; Gemini va col ragionamento basso (al
   predefinito pensava fino al tetto e la risposta arrivava tagliata) e la foto a risoluzione bassa sulla via diretta; l'uscita attesa è per
   fornitore (Flash 600 token, Claude 1 500-2 500).

## 1. Che cosa chiede l'autore

Un pannello nell'editor (`lab/editor/`): un campo per la domanda, e le caselle di ciò che va con lei.

| Allegato | Da dove viene oggi | Forma |
|---|---|---|
| la foto 3/4 del risultato | `render` e `cartoonRender` di `src/mj/photo.ts` (puri, girano anche nel worker), `pngDataUrl` di `src/mj/png.ts` | PNG |
| i quattro lati, come all'Artista | `views` di `src/kernel/agents/sculptor.ts` (`model.judge`) | PNG |
| il codice intero | il testo dell'editor | testo |
| una porzione del codice | la selezione, o le righe del nodo del passo (`DebugNode.line`-`end`) | testo |
| uno o più passi della traccia | `DebugState` del debugger (T520) o la traccia in testo (`traceText`, ADR-0118) | JSON o testo |
| il render di un passo | la griglia del debugger a quel passo (`MjDebugger.grid`): foto 3/4 o voxel in testo (`viewsText` di `src/mj/views.ts`) | PNG o testo |
| uno screenshot del laboratorio | (non c'è) la pagina con il codice e la vista 3D | PNG |

## 2. Dove sta oggi

- **I laboratori dei giocatori non chiamano modelli** (ADR-0169, punto 2): nella build ci sono solo le pagine e i loro script, senza
  `GeminiAiModels` né lo Scultore dal vivo (`lab/3d/sculpt.ts` esiste solo fuori da una build); «per un giocatore i laboratori non costano
  crediti». L'assistente cambia questa frase: è la decisione che il primo task della catena registra in un ADR.
- **Le chiavi stanno nei varchi**: `GeminiGate` (`server/geminiProxy.ts`), `AnthropicGate` (`server/anthropicProxy.ts`) e `OpenRouterGate`
  (`server/openrouterProxy.ts`). Le rotte dei modelli dal browser (`/api/gemini`, `/api/anthropic`, la porta `chat` di `/api/openrouter`)
  rispondono solo da questa macchina e dalla stessa origine (`accessRefusal`); il server di produzione monta `openrouterRoute` **senza**
  `models` (`server/production.ts`), cioè senza la porta `chat`: in pubblico un browser non può chiamare un modello, nemmeno con la sua chiave
  (regola 8h). Una rotta nuova serve comunque.
- **La chiave del giocatore** vive nella memoria del server, per viandante (`OpenRouterGate.setKey`, `exchange`, PKCE): `forward('chat',
  body, payers)` paga con la prima chiave dei `payers` che risponde, e dice chi ha pagato (`paidBy`). Il corpo è rifatto campo per campo
  (`chatRequest`: `model` a elenco, `messages`, `temperature`, `response_format`, `reasoning`, `max_tokens`, il tetto dei token dei modelli
  che ne hanno uno), con `provider.data_collection: 'deny'`.
- **Il debugger** (T520) dà già i dati: `DebugState` (i nodi nell'ordine dell'XML con la riga, i passi, le celle, le regole applicate,
  «lettera → lettera», la scatola, il passo e la catena) e `DebugMatches` (le corrispondenze di un nodo ora, la stima), puri e serializzabili,
  pensati per questo task. Il worker del debugger (`lab/editor/debugworker.ts`) tiene la griglia fra due comandi.
- **La stima dei token nel browser** c'è: `estimateTokens` di `src/mj/trace.ts`, pensata come tetto (sta sopra il conto vero). Misurata qui:
  sopra in ogni caso, da 1,04 a 2,9 volte (§ 5).

## 3. Chi paga, e con che chiave

| Via | Chi paga | Dove | Regole | Consiglio |
|---|---|---|---|---|
| **A. La chiave di OpenRouter del giocatore** | il giocatore, a consumo, sul suo conto di OpenRouter | ovunque, server di produzione compreso | 9 (la chiave resta in `OpenRouterGate`), 8b (l'identità la verifica il server), 8e (un ritmo per account) | **sì, la via di base** |
| **B. Le chiavi dell'autore, da soli sul PC** | l'autore, coi tetti dei suoi varchi | sviluppo e preview (`npm run dev`, `vite preview`) | 9 (rotte solo da questa macchina) | **sì, per le prove** |
| C. I crediti del sito sulla chiave del server | il giocatore in crediti, il server su OpenRouter, con la commissione | produzione | 8d (saldi fuori dall'universo, accrediti atomici), 8i | dopo, se l'autore vuole (domanda 1) |
| D. La chiave del server per tutti | chi ospita | produzione | il tetto di `OPENROUTER_TETTO_GIORNALIERO` | no: un editor aperto a tutti consuma la chiave di chi ospita |

Nella via A la rotta chiama `gate.forward('chat', body, [who.id])` e, **senza una chiave del chiamante, rifiuta** (402 con «collega la tua
chiave di OpenRouter», che il pannello mostra col pulsante del collegamento già fatto in T364): mai `withServerKey`. È la regola di oggi
(«si paga con la propria o con quella del server, mai con un'altra»), senza il secondo ramo.

Nella via B la stessa rotta, montata dal plugin di Vite, sceglie il varco dal modello: Gemini a `GeminiGate`, Claude ad `AnthropicGate` se c'è
la chiave di Anthropic, altrimenti OpenRouter con la chiave del server. Il pannello è lo stesso: cambia solo chi risponde.

**Il testo libero del giocatore** (la domanda, i commenti del suo XML) è testo del viandante: la rotta chiede a OpenRouter anche
`provider.zdr: true` (solo endpoint che non conservano niente, come per Jev, ADR-0204). Google e Anthropic hanno endpoint a ritenzione zero
su OpenRouter; se un modello non ne ha, OpenRouter rifiuta e il pannello lo dice. Letto il 30/11 (A2, `/api/v1/endpoints/zdr`): Sonnet, Haiku e Opus
5.5 hanno la ritenzione zero su due endpoint dei cinque (Vertex e Bedrock), così una richiesta con `zdr` va solo lì; non provata con una chiamata.

## 4. I modelli

Prezzi di `src/kernel/ai/prices.ts` (dollari per milione di token, ingresso / uscita / letti dalla cache).

| Modello | Prezzo | Sull'elenco di OpenRouter (`OPENROUTER_MODELS`) | Ruolo proposto |
|---|---|---|---|
| Gemini 3.8 Flash | 0,75 / 3,75 / 0,075 (dall'1/1/2027 1,50 / 7,50) | sì | **predefinito**: legge le immagini a prezzo fisso, scrive XML bene (è lo Scultore dei mobili) |
| Gemini 3.1 Flash-Lite | 0,25 / 1,50 / 0,025 | sì | non proposto: troppo debole per ragionare su una traccia |
| Gemini 4 Argon | 2 / 10 (dall'1/12 4 / 20) | sì | non proposto: costa come Opus dopo l'1/12 |
| Claude Haiku 5.5 | 0,10 / 0,50 / 0,01 | sì dal T627, `maxTokens` 32 000 | il più economico, per le domande semplici («che fa questa riga?») |
| Claude Sonnet 5.5 | 2 / 10 / 0,10 | sì dal T627, `maxTokens` 32 000 | **il mezzo** |
| Claude Opus 5.5 | 4 / 20 / 0,20 | sì, `maxTokens` 32 000 | **il forte**: le strutture e i programmi lunghi (è lo Scultore delle strutture) |
| Claude Fable 5.1 | 2,5 volte Opus | sì | no: l'editor non ne ha bisogno |

Il pannello mostra la scelta con il prezzo stimato della richiesta prima di mandarla (§ 6) e quello detto da OpenRouter dopo (`usage.cost`,
`reportedCost` di `src/kernel/ai/openrouter.ts`).

## 5. Gli allegati, misurati

Quattro modelli del seme compilati e girati come nell'editor (seme 1, la taglia della classe), e quattro grandezze di schermo. Token del solo
allegato, contati dal fornitore: Gemini con `countTokens` (3.8 Flash e 3.1 Flash-Lite contano uguale; per le immagini anche a risoluzione
`MEDIUM` e `LOW`), Claude con `count_tokens` (Sonnet e Haiku 5.5 contano uguale; tolti i 9 token del messaggio vuoto). «Stima» è
`estimateTokens`. Tutte le righe sono nell'appendice; qui le tre che contano.

| Allegato | barile (20³, 77 passi) Gemini / Claude | quercia (9 235 passi) Gemini / Claude | fucina (100 × 100 × 80, 618 passi) Gemini / Claude |
|---|---:|---:|---:|
| foto 3/4 | 1 074 (bassa 253) / 58 | 1 081 (bassa 271) / 210 | 1 090 (bassa 257) / 963 (larga 849 px), 123 (285 px) |
| quattro lati | 1 065 (bassa 253) / 178 | 1 084 (bassa 253) / 410 | 1 084 (bassa 253) / 483 |
| codice intero | 1 295 / 1 617 | 1 774 / 2 177 | **25 899 / 40 585** (88 KB) |
| codice: il nodo del passo | 33 / 29 | 12 / 15 | 181 / 342 |
| traccia per nodo (testo, ADR-0118) | 1 703 / 1 859 | 2 364 / 2 462 | 2 791 / 3 059 |
| `DebugState` al passo 20, intero / ridotto | 2 919 → 1 303 / 3 601 → 1 505 | 2 796 → 1 027 / 3 464 → 1 226 | 8 980 → 4 066 / 11 975 → 5 492 |
| `DebugState` alla fine, intero / ridotto | 3 668 → 1 892 / 4 382 → 2 190 | 4 319 → 2 314 / 4 927 → 2 588 | 13 919 → 8 419 / 16 761 → 10 071 |
| `DebugMatches` di un nodo | — | 42 / 60 | 41 / 59 |
| voxel in testo (pianta, alzati, sezioni) | 740 / 1 221 | 2 680 / 4 265 | 4 798 / 8 820 |

| Screenshot del laboratorio | Gemini (media, bassa) | Claude |
|---|---:|---:|
| scrivania 1280 × 800 | 1 093 (523, 274) | 1 336 |
| scrivania 1920 × 1080 | 1 101 (528, 265) | 2 693 |
| telefono 1170 × 2532 (390 × 844 a 3×) | 1 079 (545, 265) | 3 824 |
| telefono ridotto a 585 × 1266 | 1 079 (545, 265) | 968 |

| Prompt fisso | Gemini | Claude |
|---|---:|---:|
| nucleo dello Scultore (`prompts/agents/sculptor.md`) | 3 395 | 4 631 |
| sezione del Mobiliere (`sculptor/joiner.md`) | 672 | 888 |
| sezione dell'Architetto (`sculptor/architect.md`) | 6 296 | 8 353 |

Che cosa dicono:

- **Un'immagine su Gemini costa sempre ≈ 1 080 token** (la risoluzione alta, predefinita), che sia un barile di 171 × 214 px o uno schermo
  di 1920 × 1080; a `MEDIA_RESOLUTION_LOW` ≈ 260, a `MEDIUM` ≈ 530. **Su Claude costa l'area** (circa larghezza × altezza / 750): 58 token il
  barile, 963 la fucina larga 849 px, 3 824 lo schermo del telefono. Per Claude conviene la foto stretta (fino a 384 px: la fucina a 285 × 288, 123 token); per
  Gemini la risoluzione bassa basta a una foto 3/4 a cartone (tinte piatte, contorni), provato nel task A6 (§ 15: le stesse risposte). La risoluzione si chiede solo
  sulla via diretta di Google (`generationConfig.mediaResolution`); su OpenRouter non si sceglie: nessun endpoint di Gemini 3.8 Flash né di Claude 5.5 ha un parametro per
  la risoluzione delle immagini (letti il 30/11, A2), e l'immagine arriva a Google alla risoluzione predefinita (≈ 1 080 token); il conto su
  OpenRouter lo conferma la prova (§ 15).
- **La foto batte i voxel in testo** in ogni caso misurato su Claude (58 contro 1 221 il barile, 963 contro 8 820 la fucina) e su Gemini dalla
  quercia in su; sul barile e sulla persona i voxel costano meno (740 e 949 contro ≈ 1 100), ma la foto a risoluzione bassa vince sempre. I voxel in testo servono quando la domanda è su posizioni esatte («perché a
  z = 12 c'è un buco?»): il pannello li offre come «dati esatti», non al posto della foto. Così è la regola dell'autore, «voxel se pesa
  meno», con il conto fatto dal fornitore: la scelta automatica prende il più leggero dei due per il modello scelto, la casella lo cambia.
- **Lo screenshot non conviene**: su Gemini costa quanto una foto ma la foto mostra solo il modello, più grande; su Claude costa da 1,4 a 4 volte
  la foto più grande, e il codice in un'immagine si legge peggio che in testo (per i token e per l'esattezza: un `#12` o una lettera vicina a
  un'altra, su un telefono a 390 px di larghezza, è un'ipotesi). Codice in testo + foto costano su Claude quanto lo schermo più piccolo (il barile: 1 617 + 58 contro
  1 336) e meno di ogni altro (fino a 3 824 il telefono), e dicono di più. Una cattura vera della pagina vuole poi il canvas WebGL letto dopo il disegno
  (`preserveDrawingBuffer`) e il DOM disegnato in un canvas: codice in più per un allegato peggiore. Sul telefono a 3× un PNG vero della
  pagina pesa megabyte, vicino al corpo che i varchi prendono (`MAX_BODY`, 2 MB).
- **Il codice di una struttura è grande**: la fucina ha 110 righe ma 88 KB (le `union` con decine di lettere, i modelli delle regole): 26 mila
  token su Gemini, 41 mila su Claude. Per le strutture la porzione (il nodo del passo: 181 / 342) e lo stato ridotto tolgono più di metà del prezzo di
  una domanda (su Opus da 0,32 a 0,14 $, § 6).
- **Lo stato ridotto** del debugger (solo i nodi che hanno agito, senza campi vuoti; `compact` nello script) è metà dell'intero e non perde
  niente di ciò che un modello legge; diventa una funzione del debugger (`compactState`, task A3). La traccia in testo (ADR-0118) costa
  quanto lo stato ridotto ma è già scritta per un lettore: per «tutta la corsa» basta lei, per «questo passo» lo stato.
- **La stima del browser sta sempre sopra**: `estimateTokens` dà da 1,04 (i voxel, su Claude) a 2,9 volte (il codice della fucina, su
  Gemini) il conto vero. Come tetto va bene; come prezzo mostrato prima dell'invio no: il pannello la divide per il rapporto misurato per
  fornitore e forma (misurati: il codice 1,4-1,9 su Claude e 1,5-2,9 su Gemini, il JSON 1,6-1,7 e 1,9-2,3, i voxel 1,0-1,4 e 1,9-2,1) e le immagini le conta con le regole di sopra.

## 6. Quanto costa una domanda

Con i token misurati, una sezione dell'editor e la domanda stimate a 1 100 token, e un'uscita di 2 000 token (un modello piccolo) o 3 000
(una struttura: spiegazione e sostituzioni). Senza la cache; con quella di Claude (il nucleo e la sezione letti a un decimo dalla seconda
domanda) la struttura su Sonnet scende di ≈ 2,5 centesimi.

| Domanda | Ingresso Gemini / Claude | Gemini 3.8 Flash | Haiku 5.5 | Sonnet 5.5 | Opus 5.5 |
|---|---:|---:|---:|---:|---:|
| barile: codice intero + foto + stato ridotto alla fine | 9 400 / 10 500 | 0,015 $ | 0,002 $ | 0,041 $ | 0,082 $ |
| fucina: codice intero + foto + stato ridotto alla fine | 46 200 / 65 700 | 0,046 $ | 0,008 $ | 0,161 $ | 0,323 $ |
| fucina: il nodo del passo + foto stretta + stato ridotto al passo | 16 100 / 20 000 | 0,023 $ | 0,004 $ | 0,070 $ | 0,140 $ |

Il ragionamento (`reasoning`) conta come uscita: il pannello lo chiede basso (`effort: low`) per le domande e medio per «correggi», e il
tetto `max_tokens` della rotta (8 000) tiene il costo massimo di una risposta: 0,03 $ su Flash, 0,16 $ su Opus.

**Perché non l'XML intero in uscita**: una struttura riscritta tutta sono 40 mila token di Claude, oltre il tetto di Opus (32 000) e 0,80 $
di uscita; un modello piccolo 1 600 token, accettabile. Da qui la forma della risposta del § 8.

## 7. Il prompt

- **Il ruolo**: il nucleo dello Scultore (`universe/prompts/agents/sculptor.md`) e la sezione del suo mestiere
  (`universe/prompts/agents/sculptor/<mestiere>.md`), scelta dal server con `specialtyOf` dalla classe e dalla taglia che il pannello dice
  (ADR-0239): chi scrive i modelli del gioco è chi meglio li legge. Il server li legge dal seme (`bundledFiles`), non da un universo: l'editor
  sta fuori dai mondi, e un universo può aver riscritto i suoi prompt. Niente principi della quarta parete (`COUNCIL_PRINCIPLES`): il
  laboratorio è fuori dal mondo, e la regola 0 riguarda i contenuti del mondo, non un programma che il giocatore scrive.
- **La sezione dell'editor** (nuova, `universe/prompts/agents/sculptor/editor.md`, in inglese come ogni prompt): che cosa sono gli allegati
  e i campi di `DebugState` e `DebugMatches` (una riga ciascuno), le due semantiche (`ours`, `mj`: ciò che è una corrispondenza dipende
  da lei, ADR-0308), che le righe sono quelle del testo allegato, la forma della risposta (§ 8), e che risponde nella lingua della domanda.
- **L'ordine**: sistema (nucleo, mestiere, editor: fissi, quindi in cache: su Claude coi segni `cache_control` di OpenRouter, `cacheSystem`
  in `OPENROUTER_MODELS`; su Gemini la cache implicita), poi la domanda e gli allegati, ognuno sotto un titolo (`## Program`, `## Lines 16-16
  of the program`, `## Debugger state at step 20`, `## Photo`), il codice coi numeri di riga solo dove la domanda parla di righe.
- **La storia**: niente conversazione lunga. Ogni domanda rimanda il codice di adesso, e della volta prima solo la domanda e la spiegazione
  (non gli allegati): una conversazione intera rimanderebbe ogni volta codice e foto vecchi (domanda 5).
- **Il prompt sta nel server**: il browser manda la domanda, gli allegati e la classe, mai un testo di sistema. Così la rotta non è un
  accesso generico ai modelli con la chiave di chi paga (anche se è la propria, è un'altra superficie), e il prompt si migliora senza una
  build.

## 8. L'applicazione delle modifiche

**La risposta** è JSON (`response_format` con uno schema, che `chatRequest` lascia passare):

```json
{ "say": "La regola della riga 44 non trova mai il legno: …", "edits": [ { "find": "<one in=\"W\" out=\"B\"/>", "replace": "<one in=\"WW\" out=\"WB\"/>" } ], "program": null }
```

- `edits`: sostituzioni di testo esatto (come gli strumenti di modifica degli agenti), non numeri di riga, che si spostano alla prima
  modifica; un `find` deve stare una volta sola nel testo di adesso. `program`: il programma intero, ammesso solo se il codice allegato è
  intero e sotto 4 000 token stimati; altrimenti la rotta lo toglie.
- **Nell'editor**: la risposta si applica a una copia del testo **di quando la domanda è partita**; se nel frattempo l'utente l'ha cambiato,
  si riapplica al testo nuovo, e le sostituzioni che non trovano più il loro `find` si mostrano come non applicabili. Il risultato è un
  **diff a pezzi** (le righe tolte e messe): ogni pezzo si accetta o si scarta, «Accetta
  tutto», «Scarta». Prima di accettare l'editor **compila** il risultato (`compileMjx`) e lo dice accanto al diff: «compila», o l'errore con la
  riga. Accettato, il testo entra come un passo solo dell'annullamento (`execCommand('insertText')` sulla textarea o un'istantanea «↶ Annulla
  l'assistente»), poi la corsa di sempre (T519 rifà solo ciò che è cambiato) e la bozza della barra (ADR-0169, punto 4) lo tiene.
- **Correggi**: se ciò che si è accettato non compila o non passa il controllo della carta (`modelErrors`, i motivi della barra), un pulsante
  rimanda l'errore e le righe vicine con una domanda fatta («It does not compile: … Fix it.»), a pagamento come ogni domanda: mai da solo.
- **Niente si applica senza l'utente**: l'assistente propone, il giocatore sceglie. Il testo della risposta si mostra come testo (mai
  `innerHTML`), le sostituzioni nel diff come codice.

## 9. I laboratori dei giocatori (ADR-0169)

- **Solo con l'interruttore**: la rotta risponde solo con `laboratori` acceso (come `handmadeHandler`), e solo a un account (o, senza
  account, da questa macchina, il viandante del sito: ADR-0169, punto 6). Nessun interruttore suo: senza la chiave collegata il pannello mostra
  solo il pulsante del collegamento.
- **La build resta senza modelli**: nella pagina c'è solo una `fetch` a `/api/assistant`; né `GeminiAiModels` né un adattatore entrano
  nel `dist/` dei laboratori (il controllo sulla build di ADR-0169, punto 2, si allunga alla rotta: un test lo dice).
- **La frase che cambia**: «per un giocatore i laboratori non costano crediti» diventa «non costano niente finché non si chiede
  all'assistente, e allora paga la sua chiave». Le carte, i fork, la bozza e il salvataggio non cambiano; la carta di un altro si può
  aprire e allegare (il suo codice va al modello con la chiave di chi chiede, come un testo che si copia).
- **Il SoundLab e la sandbox 3D**: fuori da questo task. Il pannello è dell'editor; il SoundLab ha un altro linguaggio (`<sound>`, il
  Musicista) e verrebbe dopo, con la sezione del Musicista al posto di quella del mestiere.

## 10. Il telefono

- Il pannello sotto l'editor nello stesso posto della barra del debugger (T520), a tutta larghezza sotto 800 px; il diff a una colonna.
- Gli allegati si preparano nel worker (la foto dal worker del debugger o da quello delle corse, che hanno la griglia), mai sul thread della
  pagina: la foto della fucina a 849 px e il suo PNG sono decine di millisecondi.
- Nessuna immagine più larga di 1024 px (Claude conta l'area); su Gemini la risoluzione bassa se il task A6 dice che basta.

## 11. La sicurezza

Le superfici nuove, per il task A1 e il registro (`docs/sicurezza/registro.md`, una voce per ciò che i test non chiudono):

1. **La chiave**: la rotta non la manda mai al browser, non la scrive in un log; paga solo `[who.id]`, mai il server (`withServerKey`) in
   produzione. Test: senza chiave 402, con la chiave di un altro mai.
2. **Il corpo rifatto**: il server costruisce `messages` da campi nominati (`prompt`, `class`, `size`, `semantics`, `code`, `part`,
   `photo`, `state`, `voxels`, `error`, `previous`) con un tetto ciascuno (domanda 2 000 caratteri, codice 200 KB, foto un PNG fino a 1024
   px e 1 MB letto dalla sua intestazione, stato del debugger rifatto dai campi di `DebugState`, 64 KB); un campo in più si scarta. Il modello
   solo dall'elenco della rotta, `max_tokens` riscritto, `provider.zdr` e `data_collection: 'deny'` sempre.
3. **Il ritmo** (regola 8e): un ritmo per account come `heavy` (qualche domanda di fila, poi una ogni 10 secondi) più quello delle chiamate per
   chiave che `OpenRouterGate` ha già (`CALL_PACE`); un tetto di domande al giorno per account se l'autore sceglie la via C.
4. **Le rotte** (regole 8b, 8h): `POST /api/assistant` passa da `gate` (l'identità dal server, `callerOf`), entra nell'elenco delle rotte del
   server di produzione e nella sua CSP (stessa origine: niente di nuovo), con `laboratori` spento risponde 404.
5. **Ciò che torna**: la risposta del modello è testo non fidato. `say` si mostra come testo; `edits` e `program` diventano codice solo dopo il
   sì dell'utente e passano dal compilatore e, per salvare una carta, dal controllo del server di sempre (`programCheck`, regola 8g): un XML
   ostile non arriva a nessuno senza i controlli che ha già una carta scritta a mano. Un'iniezione nei commenti della carta di un altro può
   piegare la risposta, non saltare il diff.
6. **La privacy**: la domanda e il codice del giocatore vanno solo a endpoint a ritenzione zero; il server non tiene né la domanda né la
   risposta (solo il costo, per il saldo della via C).

## 12. La catena dei task

| Task | Che cosa | Dipende | Provider, sforzo, stima | Browser |
|---|---|---|---|---|
| **A1** | La rotta `POST /api/assistant`: il corpo rifatto, il prompt del server (nucleo, mestiere, sezione dell'editor), la via A in produzione e la via B nel plugin di Vite, `zdr`, i tetti, il ritmo, l'elenco del server di produzione; test (anche `tests/sicurezza/`); ADR che aggiorna ADR-0169 | domande 1, 2 | claude · high · 3 % | no |
| **A2** | Sonnet 5.5 e Haiku 5.5 nell'elenco di OpenRouter (la guida `docs/guide/nuovo-modello.md`: ids fissi, endpoint letti, `zdr`, `response_format`, la risoluzione delle immagini) | domanda 2 | claude · medium · 1 % | no |
| **A3** | Gli allegati, puri: `compactState` nel debugger, la foto 3/4 e i voxel di un passo nei worker, la porzione (selezione o nodo), i token stimati per fornitore coi rapporti del § 5, il corpo della richiesta; test sui tetti e sulle grandezze | A1 | claude · high · 2,5 % | no |
| **A4** | Il pannello nell'editor: la domanda, le caselle con token e prezzo, il modello, il collegamento della chiave, la risposta, il costo detto; il telefono | A3 | claude · high · 3 % | sì |
| **A5** | Le modifiche: lo schema, le sostituzioni sul testo che è cambiato, il diff a pezzi, accetta e scarta, la compilazione prima, l'annullamento, «Correggi» | A4 | claude · high · 3 % | sì |
| **A6** | La prova pagata: dieci domande vere su tre modelli del seme (un mobile, un albero, una struttura) e tre modelli dell'IA; quante sostituzioni si applicano e compilano, il costo vero contro la stima, Gemini a risoluzione bassa contro alta; tetto 2 $ | A5 | claude · medium · 0,5 % + ≤ 2 $ | sì |
| (A7) | Solo se la domanda 1 dice C: l'assistente coi crediti del sito sulla chiave del server, il saldo addebitato dal server con la commissione, il tetto al giorno | A1, domanda 1 | claude · high · 3 % | no |

In tutto ≈ 13 % senza A7. A1 e A2 si possono fare in parallelo; A3 non tocca la pagina e si può fare con A2.

## 13. Le domande, col consiglio

Anche in [`docs/pipeline/domande/T521.md`](../pipeline/domande/T521.md).

1. **Chi paga?** A: solo la chiave di OpenRouter del giocatore (e, da soli sul PC, le chiavi dell'autore); B: anche i crediti del sito,
   sulla chiave del server con la commissione (il task A7, dopo); C: la chiave del server per tutti, col suo tetto. **Consiglio: A ora, B
   quando i pagamenti saranno accesi in produzione.**
2. **Quali modelli?** A: Gemini 3.8 Flash predefinito, Opus 5.5 «forte», e Sonnet 5.5 e Haiku 5.5 aggiunti all'elenco di OpenRouter (task
   A2); B: solo ciò che l'elenco ha oggi (Flash, Flash-Lite, Argon, Opus, Fable). **Consiglio: A.**
3. **Lo screenshot del laboratorio?** A: non si cattura la pagina; al suo posto il codice in testo e la foto 3/4 (o i voxel), che costano
   meno e si leggono meglio (§ 5); B: una cattura vera della pagina, codice e vista insieme. **Consiglio: A.**
4. **Come si applicano le modifiche?** A: sostituzioni di testo con un diff a pezzi da accettare, il programma intero solo per i programmi
   piccoli; B: sempre il programma intero, accettato o scartato tutto. **Consiglio: A** (una struttura intera supera il tetto di Opus).
5. **Quanta memoria della conversazione?** A: la domanda e la spiegazione di prima, il codice sempre quello di adesso; B: la conversazione
   intera; C: nessuna. **Consiglio: A.**

## 14. Le misure, per rifarle

`npx vite-node lab/scripts/assistente-token.ts -- --root H:/projects/rune --json lab/out/assistente-token.json` (con `--offline` solo i byte e
la stima). Le chiavi (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY` e `ANTHROPIC_WORKSPACE_ID`) dal `.env` della radice, mai stampate; `countTokens` e
`count_tokens` non generano e non costano. Lo screenshot è un'immagine sintetica della grandezza detta: i token dipendono solo dalle sue
dimensioni, i byte non sono quelli di una pagina vera.

### Appendice: tutte le misure (29/11/2026)

Token del solo allegato; Claude: Sonnet 5.5 e Haiku 5.5 contano uguale, Gemini 3.8 Flash e 3.1 Flash-Lite pure.

| modello | allegato | byte | stima | Gemini | Gemini media | Gemini bassa | Claude |
|---|---|---:|---:|---:|---:|---:|---:|
| barile | foto 3/4 171×214 | 2352 | — | 1074 | 547 | 253 | 58 |
| barile | quattro lati 612×214 | 5748 | — | 1065 | 521 | 253 | 178 |
| barile | codice intero | 3150 | 2233 | 1295 | — | — | 1617 |
| barile | codice: il nodo #12 (riga 44) | 54 | 41 | 33 | — | — | 29 |
| barile | traccia per nodo (testo) | 3135 | 2022 | 1703 | — | — | 1859 |
| barile | traccia con le differenze (testo) | 5364 | 3834 | 3325 | — | — | 3486 |
| barile | `DebugState` al passo 20 | 6455 | 5999 | 2919 | — | — | 3601 |
| barile | `DebugState` al passo 20, ridotto | 2695 | 2338 | 1303 | — | — | 1505 |
| barile | `DebugState` alla fine | 7621 | 7292 | 3668 | — | — | 4382 |
| barile | `DebugState` alla fine, ridotto | 3969 | 3528 | 1892 | — | — | 2190 |
| barile | voxel in testo | 2481 | 1426 | 740 | — | — | 1221 |
| person | foto 3/4 219×268 | 3555 | — | 1111 | 547 | 271 | 82 |
| person | quattro lati 786×274 | 11019 | — | 1065 | 521 | 253 | 292 |
| person | codice intero | 2729 | 2002 | 1314 | — | — | 1469 |
| person | codice: il nodo #21 (riga 38) | 45 | 34 | 27 | — | — | 25 |
| person | traccia per nodo (testo) | 3190 | 2039 | 1860 | — | — | 1999 |
| person | traccia con le differenze (testo) | 5058 | 3618 | 3276 | — | — | 3413 |
| person | `DebugState` al passo 20 | 7096 | 6666 | 3448 | — | — | 4147 |
| person | `DebugState` al passo 20, ridotto | 3625 | 3127 | 1824 | — | — | 2099 |
| person | `DebugState` alla fine | 7525 | 7156 | 3720 | — | — | 4444 |
| person | `DebugState` alla fine, ridotto | 4024 | 3507 | 2007 | — | — | 2321 |
| person | voxel in testo | 2734 | 1675 | 949 | — | — | 1581 |
| quercia | foto 3/4 357×436 | 10995 | — | 1081 | 547 | 271 | 210 |
| quercia | quattro lati 936×316 | 28038 | — | 1084 | 521 | 253 | 410 |
| quercia | codice intero | 4059 | 3114 | 1774 | — | — | 2177 |
| quercia | codice: il nodo #5 (riga 20) | 25 | 20 | 12 | — | — | 15 |
| quercia | traccia per nodo (testo) | 4086 | 2712 | 2364 | — | — | 2462 |
| quercia | traccia con le differenze (testo) | 4282 | 2999 | 2839 | — | — | 2665 |
| quercia | `DebugState` al passo 20 | 6269 | 5747 | 2796 | — | — | 3464 |
| quercia | `DebugState` al passo 20, ridotto | 2197 | 1871 | 1027 | — | — | 1226 |
| quercia | `DebugState` alla fine | 8557 | 8158 | 4319 | — | — | 4927 |
| quercia | `DebugState` alla fine, ridotto | 4746 | 4203 | 2314 | — | — | 2588 |
| quercia | `DebugMatches` del nodo #5 | 115 | 97 | 42 | — | — | 60 |
| quercia | voxel in testo | 11348 | 5724 | 2680 | — | — | 4265 |
| struttura-fucina | foto 3/4 849×856 | 24996 | — | 1090 | 530 | 257 | 963 |
| struttura-fucina | foto 3/4 285×288 | 5613 | — | 1090 | 530 | 257 | 123 |
| struttura-fucina | quattro lati 1034×354 | 23535 | — | 1084 | 521 | 253 | 483 |
| struttura-fucina | codice intero | 87728 | 75242 | 25899 | — | — | 40585 |
| struttura-fucina | codice: il nodo #7 (riga 16) | 673 | 698 | 181 | — | — | 342 |
| struttura-fucina | traccia per nodo (testo) | 5857 | 3905 | 2791 | — | — | 3059 |
| struttura-fucina | traccia con le differenze (testo) | 6033 | 3986 | 3413 | — | — | 3527 |
| struttura-fucina | `DebugState` al passo 20 | 22438 | 20230 | 8980 | — | — | 11975 |
| struttura-fucina | `DebugState` al passo 20, ridotto | 10356 | 8864 | 4066 | — | — | 5492 |
| struttura-fucina | `DebugState` alla fine | 29946 | 28073 | 13919 | — | — | 16761 |
| struttura-fucina | `DebugState` alla fine, ridotto | 18864 | 16687 | 8419 | — | — | 10071 |
| struttura-fucina | `DebugMatches` del nodo #7 | 114 | 96 | 41 | — | — | 59 |
| struttura-fucina | voxel in testo | 17689 | 9191 | 4798 | — | — | 8820 |
| schermo | scrivania 1280×800 | 44490 | — | 1093 | 523 | 274 | 1336 |
| schermo | scrivania 1920×1080 | 82248 | — | 1101 | 528 | 265 | 2693 |
| schermo | telefono 1170×2532 | 129690 | — | 1079 | 545 | 265 | 3824 |
| schermo | telefono ridotto 585×1266 | 40599 | — | 1079 | 545 | 265 | 968 |
| prompt | `prompts/agents/sculptor.md` | 12074 | 6338 | 3395 | — | — | 4631 |
| prompt | `prompts/agents/sculptor/joiner.md` | 2415 | 1228 | 672 | — | — | 888 |
| prompt | `prompts/agents/sculptor/architect.md` | 20842 | 11814 | 6296 | — | — | 8353 |

## 15. La prova pagata (2/12/2026, T631)

Tredici domande vere su tre modelli del seme (il barile, un mobile; la quercia, un albero; `struttura-fucina`, una struttura di 88 KB) e tre
modelli dell'IA (Gemini 3.8 Flash, Sonnet 5.5, Opus 5.5), fatte come le fa l'editor e mandate coi corpi della rotta attraverso i varchi veri
sulle chiavi dell'autore (la via B): `lab/scripts/assistente-prova.ts` (`--dry` dice solo le stime). Più una domanda dal pannello nel browser.
**Speso in tutto 0,67 $** (0,56 la prima corsa, 0,10 la seconda delle domande di Gemini, 0,006 il browser), entro il tetto di 2 $.

**La prima cosa che la prova ha trovato**: al ragionamento predefinito Gemini 3.8 Flash pensa ≈ 7 900 token su ogni domanda che chiede una
modifica; il tetto della rotta (`ASSISTANT_MAX_TOKENS`, 8 192) conta anche i pensieri, così la risposta si fermava a ≈ 300 token, JSON tagliato:
il pannello la mostrava come una spiegazione grezza, senza modifiche, a 0,036 $ (tre volte la stima). Con `thinkingLevel: low` (e
`reasoning.effort: low` su OpenRouter, solo per Gemini) le stesse domande rispondono intere, con le sostituzioni, a 0,005-0,026 $.

| # | Modello del seme | Modello · allegati | Token in / out | Costo | Stima del pannello | Sostituzioni | Pezzi che compilano | Il risultato |
|---|---|---|---:|---:|---:|---|---:|---|
| 1 | barile | Flash · codice, foto | 7 454 / 414 | 0,0071 $ | 0,0131 $ | 1 applicata | 2/2 | compila; più alto e il terzo cerchio |
| 1b | barile | Flash · lo stesso, foto a risoluzione bassa | 6 633 / 450 | 0,0067 $ | 0,0131 $ | 1 applicata | 2/2 | compila; la stessa modifica |
| 1c | barile | Flash · lo stesso, via OpenRouter | 7 668 / 437 | 0,0074 $ | 0,0131 $ | 1 applicata | 2/2 | compila; risponde in 5 s |
| 2 | barile | Sonnet · codice, foto | 8 723 / 1 425 | 0,0352 $ | 0,0372 $ | 2 applicate | 2/2 | compila |
| 3 | barile | Flash · codice, nodo, stato al passo 20 | 7 801 / 167 | 0,0065 $ | 0,0132 $ | — (spiegazione) | — | giusta: la riga, `on="W"`, le 218 celle |
| 4 | quercia | Flash · codice, foto, stato alla fine | 10 725 / 609 | 0,0103 $ | 0,0150 $ | 3 applicate | 4/4 | compila |
| 4b | quercia | Flash · lo stesso, risoluzione bassa | 9 915 / 498 | 0,0093 $ | 0,0150 $ | 1 applicata | 3/3 | compila; la stessa diagnosi |
| 5 | quercia | Opus · codice, foto, stato alla fine | 12 609 / 1 646 | 0,0909 $ | 0,0876 $ | 3 applicate | 3/3 | compila; la diagnosi coi numeri dello stato (10 259 F su 30 220 V) |
| 6 | quercia | Sonnet · codice, foto, la domanda di prima | 10 473 / 993 | 0,0346 $ | 0,0393 $ | 1 applicata | 1/1 | compila; due radici `T` |
| 7 | barile rotto (`</sequenza>`) | Flash · codice, errore («Correggi») | 6 383 / 82 | 0,0051 $ | 0,0123 $ | 1 applicata | 1/1 | compila |
| 8 | fucina | Flash · codice intero (88 KB), foto | 34 346 / 147 | 0,0263 $ | 0,0484 $ | 1 applicata | 1/1 | compila; `steps` del camino da 16 a 20 |
| 8b | fucina | Flash · lo stesso, risoluzione bassa | 33 513 / 174 | 0,0258 $ | 0,0484 $ | 1 applicata | 1/1 | compila; la stessa |
| 9 | fucina | Opus · nodo del passo, foto, stato al passo 20 | 16 339 / 889 | 0,0932 $ | 0,1438 $ | 1 applicata | 1/1 | compila; trova il camino senza il codice intero |
| 10 | fucina | Sonnet · nodo, foto, stato al passo 20 | 16 335 / 3 755 | 0,0752 $ | 0,0719 $ | — (spiegazione) | — | l'ordine di costruzione, lunga |
| B | barile (del laboratorio) | Flash dal pannello · codice, foto | — | 0,0055 $ | 0,0074 $ | 1 applicata | 1/1 | accettata, compilata, girata |

Le righe di Gemini sono quelle col ragionamento basso (la seconda corsa); quelle col ragionamento predefinito sono nella prima corsa
(`lab/out/assistente-prova.json`, non nel repository). «Pezzi che compilano»: ogni pezzo del diff compilato da solo sul testo di partenza,
come il pannello (`validateMjx`, con la scatola della classe: la fucina non ha `size` sulla radice).

Che cosa dicono:

- **Le sostituzioni**: 15 su 15 si applicano (nessun `find` assente o ambiguo), tutti i 18 pezzi compilano, ogni testo finale compila; anche
  Opus con la sola porzione (riga 9) ricostruisce il `find` esatto di una riga che non aveva. Nessuna risposta ha mandato il programma intero.
- **Gemini a risoluzione bassa contro alta**: la foto costa 252-270 token invece di 1 073-1 089 (sulla via diretta, `mediaResolution`), e le
  risposte dicono la stessa cosa (1b, 4b, 8b): le modifiche vengono dal codice, la foto conferma la forma. La risoluzione bassa diventa la
  predefinita sulla via diretta (`ASSISTANT_MEDIA_RESOLUTION`). Su OpenRouter non si sceglie, e la prova lo conferma: 7 668 token d'ingresso
  contro 7 454 della via diretta ad alta, la foto conta come a Google alla risoluzione predefinita (il resto è l'involucro della chat).
- **Il costo vero contro la stima**: l'ingresso stimato è giusto su Flash per un modello piccolo (7 455 contro 7 454) e sta sopra del 44 %
  sulla fucina (49 554 contro 34 346: il codice di una struttura ha il rapporto 2,9 del § 5, la stima usa 2,0, che resta un tetto); su Claude
  da −6 % a +28 %. L'errore grande era l'**uscita**: Flash scrive 80-610 token, non 2 000; Claude 900-1 650 per le modifiche e fino a
  3 750 per una spiegazione lunga. Le uscite attese diventano per fornitore (`EXPECTED_OUTPUT` in `lab/editor/assistantlogic.ts`): Flash 600,
  Claude 1 500 e 2 500 per una struttura. Rifatte le stime con queste, il prezzo detto prima sta fra −15 % e +50 % del conto su ogni riga (prima fra −4 % e +140 % sulle righe
  di Gemini): sopra c'è solo l'ingresso delle strutture (8, 9), che resta un tetto, sotto Opus che scrive più del previsto (5).
- **I modelli**: Flash basta alle modifiche puntuali e costa da un quinto a un decimo di Sonnet; Opus e Sonnet ragionano meglio sui numeri dello
  stato (5) e scrivono spiegazioni più lunghe; nel browser Flash ha messo il terzo cerchio «nell'aria» (`on="B"`), che sporge dal barile: una
  modifica che compila non è per forza quella voluta, e il diff a pezzi serve a questo.
- **Il tempo**: la via diretta di Google ha risposto in 30-110 s (anche col ragionamento basso), OpenRouter con lo stesso modello in 5 s, Claude
  in 9-35 s. Da guardare in una prova futura; il pannello aspetta finché la rotta risponde.
