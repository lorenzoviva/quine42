# Il self-hosting: l'immagine e la guida

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **La regola 8h per intero**, col suo «come» (il nucleo, [`AGENTS.md`](../../AGENTS.md#regole-inviolabili), ne tiene la norma): 8h. **In pubblico solo il server di produzione** (ADR-0112): `server/production.ts`, senza Vite, serve `dist/` e le rotte del suo elenco, senza `/api/gemini`, `/api/typesafe` né `/api/coda`; non parte senza verificatore (Firebase, o `QUINE_ACCOUNT=inviti` con `QUINE_SEGRETO_INVITI`, mai i due insieme, ADR-0194), segreto del webhook (o `QUINE_PAGAMENTI=spenti`, detto: niente rotte di Stripe, commissione 0, ADR-0189), `QUINE_ORIGINI` e, con una chiave, il suo tetto (`productionProblems`); una route nuova si aggiunge lì, un'intestazione nuova anche; prima della porta d'ingresso solo il controllo di salute `/healthz`, che dice `ok` e nient'altro. `npm run dev` non si espone. Il pacchetto per chi ospita (ADR-0203): l'immagine non contiene `.env`, segreti né universi (`.dockerignore`), il server vi gira come `node`, compose pubblica la porta solo su `127.0.0.1` se non è detto, l'esempio del `.env` non ha valori veri, l'etichetta è la versione del kernel controllata sul codice.
- **Il pacchetto** (ADR-0203, T367): il server di produzione (ADR-0112) consegnato a chi ospita. `Dockerfile` a tre stadi su `node:22-bookworm-slim`:
  la build (`npm ci`, `npm run build`, `npm run build:server`), le dipendenze di esecuzione (`npm ci --omit=dev`: il server importa solo
  `firebase-admin`), ciò che gira (git, tini, `dist/`, `dist-server/`, `site/beta.json`, i due script). Gli universi in un volume su
  `/app/universes`; dentro il container `QUINE_HOST=0.0.0.0`, la porta `QUINE_PORTA`, `PORT` o 8080; `HEALTHCHECK` su `/healthz` (ADR-0189).
  `KERNEL_VERSION` (argomento di build) deve essere la versione di `package.json` o la build si ferma; diventa le etichette `quine42.kernel` e
  `org.opencontainers.image.version`. `npm run immagine` (`tools/produzione/immagine.mjs`) etichetta `quine42:X.Y.Z` e `quine42:X.Y`, mai `latest`.
- **Chi gira**: `quine-avvio` (`tools/produzione/immagine/avvio.sh`) parte da root solo per dare a `node` la cartella degli universi (un volume
  nuovo di Fly o Railway è di root), poi `exec setpriv` a `node`. Il comando del padrone (ADR-0194) è `inviti` nell'immagine
  (`tools/produzione/immagine/inviti.sh` → `node dist-server/inviti.mjs`, che `buildServer` costruisce da `tools/inviti/cli.ts`), anch'esso come `node`.
- **Compose** (`docker-compose.yml`): `quine` col `.env` come `env_file`, la porta su `QUINE_PUBBLICA_SU:QUINE_PUBBLICA_PORTA` (predefiniti
  `127.0.0.1:8080`), il volume `universi`, l'immagine `quine42:${QUINE_KERNEL}` (richiesta); i profili `tunnel` (Cloudflare Tunnel con nome,
  `CLOUDFLARE_TUNNEL_TOKEN`), `tunnel-rapido` (trycloudflare.com) e `backup` (un `tar` del volume in `./backup/`, a server fermo).
- **`.env.example`**: ogni variabile, vuote chiavi, segreti e token, la open beta detta (`QUINE_PAGAMENTI=spenti`, `QUINE_ACCOUNT=inviti`); com'è,
  `productionProblems` chiede solo `QUINE_SEGRETO_INVITI`. `.dockerignore` tiene fuori `.env` e ogni `.env.*` tranne l'esempio, gli universi, le
  build, `node_modules`, `.git`, le cartelle degli agenti, `backup/`.
- **La guida** per chi ospita: [`docs/self-hosting.md`](../self-hosting.md) (la fiducia, il contratto e gli aggiornamenti, il `.env`, il padrone,
  PC di casa, VM o VPS, Railway senza template, Fly, il pacchetto Node, `/healthz`, il backup e il ripristino, lo spegnimento). I test sono
  `tests/sicurezza/pacchetto.test.ts` (i file) e `produzione.test.ts` (il comando degli inviti costruito), V-043.
