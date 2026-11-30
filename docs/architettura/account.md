# L'account Firebase

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **L'account** (ADR-0082, T44b): in multigiocatore, se il server ha `FIREBASE_PROJECT_ID` nel `.env`, si entra con Firebase Auth
  (Google o anonimo; `src/session/login.ts`, Firebase caricato con `import()`, le impostazioni web da `GET /api/account`): l'ID token va
  nel `join`, il server lo verifica (`firebase-admin` in `server/account.ts`, `SessionOptions.verify`) e il viandante è l'uid
  (`accountWanderer` in `src/session/account.ts`); token falso o scaduto → `refusal`. L'anonimo (`welcome.anonymous`,
  `SessionServer.isAnonymous`, `kernel.isAnonymous`) usa il meccanismo unico dei crediti di ADR-0081: 0 crediti non ricaricabili,
  escluso dalle spese comuni, richieste personali gestite con i modelli locali (`MockAiModels` a crediti esauriti); legandosi a Google
  (pannello `P`, «Lega a Google») smette di essere anonimo (`setAnonymous`), tiene lo stesso uid e viandante e può ricevere crediti.
  `QUINE_MASTER` (uid) è il master `me` degli universi fatti prima degli account. Senza `FIREBASE_PROJECT_ID` (sviluppo, test) vale l'id di
  oggi; in singola nessun account.
- **Il verificatore a inviti** (ADR-0194, T366; ADR-0184 § 8): per chi ospita senza Firebase, `QUINE_ACCOUNT=inviti` e `QUINE_SEGRETO_INVITI`
  (almeno 32 caratteri; il server di produzione non parte senza, né con Firebase insieme). Un'identità è un token `qid1.<{id, exp}>.<firma>`
  (HMAC-SHA256 con una chiave derivata dal segreto, confronto a tempo costante; `signIdentity`, `readIdentity` in `server/invites.ts`) per un id
  `inv-` e 16 lettere casuali, che il verificatore di Firebase rifiuta come uid (`refusedUid`): un account e un invito non condividono mai un
  viandante. Vale se l'id è nel libro delle identità (`universes/.identities.json`, `IdentityBook`: quando, da dove, se revocata; mai un token) e
  non è revocato; un libro illeggibile non fa entrare nessuno. Nasce da un invito usato senza identità (`redeem` risponde `identity`, una volta),
  scade in 30 giorni e si rinnova a ogni ingresso (`POST /api/account`, `accountHandler`); il browser la tiene in `localStorage → quine:identity`
  (`signInWithIdentity` in `src/session/login.ts`; `GET /api/account` dice `{ invites: true }`). Il padrone del server è `inv-owner`:
  `npm run inviti -- padrone` (`tools/inviti/cli.ts`, sulla macchina del server, col `.env`) lo fa o lo rifà e stampa il link
  `…/site/profilo.html#accesso=<token>`; `elenco` e `revoca <id>` per il resto. Togliere un ospite revoca l'identità nata da un invito di
  quell'universo; quella nata altrove resta. `whoAsks` dice `account: 'invito'`, il profilo del sito «SU INVITO».
- **Account Firebase e anonimi, il verificatore a inviti**: `QUINE_ACCOUNT=inviti`: identità `inv-…` firmate, 30 giorni rinnovati, il libro delle revoche, il padrone con `npm run inviti`, ADR-0194
