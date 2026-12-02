/// <reference types="vitest" />
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv, searchForWorkspaceRoot } from 'vite';
import { GeminiGate, geminiProxy } from './server/geminiProxy';
import { TypeSafeGate, typesafeProxy } from './server/typesafeProxy';
import { OpenRouterGate, openrouterProxy, worldsPayWith } from './server/openrouterProxy';
import { compatibleEndpoint } from './server/compatibleModels';
import { AnthropicGate, anthropicProxy, anthropicSettings, worldsAnthropic } from './server/anthropicProxy';
import { hideUniverses } from './server/hidden';
import { securityHeaders } from './server/csp';
import { universeStore, universesPerAccount } from './server/universeStore';
import { newSecret } from './server/access';
import { sessionServer, getActiveWorld, expelFrom, tellKeys, tellPace, tellPrivate, wanderersIn, askCampaign } from './server/session';
import { accountRoute, accountSettings } from './server/account';
import { stripeRoute, stripeSettings } from './server/stripe';
import { queueWanted, subscriptionQueue } from './server/subscriptionQueue';
import { wandererRoute } from './server/wanderer';
import { testWorkers } from './server/testWorkers';
import { walletRoute } from './server/wallet';
import { grantCapOf, paymentsOf, platformFeeOf } from './server/ledger';
import { videoFolder, videoRoute } from './server/video';
import { betaGuide, guidePage, labsOn, labsPage } from './server/betaGuide';
import { handmadeRoute } from './server/handmade';
import { assistantRoute, seedPromptsFrom } from './server/assistant';
import { inlineChecker } from './server/programCheck';
import { siteSkins } from './server/skins';
import { serverPath } from './server/folders';

export default defineConfig(({ mode }) => {
  // '' prefix: read every variable, but only server-side. Nothing without VITE_ reaches the client.
  const env = loadEnv(mode, process.cwd(), '');
  const universesDir = path.resolve(process.cwd(), 'universes');
  // Accounts (T44b): on only with FIREBASE_PROJECT_ID, or with the invites' (QUINE_ACCOUNT=inviti, ADR-0194); the browser asks /api/account how to sign in.
  const accounts = accountSettings(env, universesDir);
  // The only holder of the key (T123): models on a list, a daily cap; the route for the browser, `direct()` for the worlds of many.
  const gemini = new GeminiGate({ apiKey: env.GEMINI_API_KEY, dailyCap: env.GEMINI_TETTO_GIORNALIERO, universesDir, ledgerFile: serverPath(universesDir, 'geminiSpend') });
  // The only holder of TypeSafe's key (T348, ADR-0157): Jev's fixed versions, a daily cap; the route for the browser, `direct()` for the worlds.
  const typesafe = new TypeSafeGate({ apiKey: env.TYPESAFE_KEY, dailyCap: env.TYPESAFE_TETTO_GIORNALIERO, ledgerFile: serverPath(universesDir, 'typesafeSpend') });
  // How the worlds of this process prove themselves to the store (T120, ADR-0102): only in memory, a new one at every start.
  const internal = newSecret();
  // The only holder of the keys of OpenRouter (T363, ADR-0197): the players' in memory, the server's from `.env` with its cap; the worlds hear who holds one.
  // Alone on this machine (T364) a key linked from here is also kept beside the universes, as .env keeps the server's: never in production.
  // The compatible endpoint of who hosts (T369, ADR-0336): only from the environment of this process, never from a universe or a client.
  const compatible = compatibleEndpoint(env);
  if (compatible) console.log(compatible.describe());
  const openrouter = new OpenRouterGate({ apiKey: env.OPENROUTER_API_KEY, dailyCap: env.OPENROUTER_TETTO_GIORNALIERO, ledgerFile: serverPath(universesDir, 'openrouterSpend'), keysFile: path.join(serverPath(universesDir, 'keys'), 'openrouter.json'), ...(compatible ? { compatible } : {}) });
  openrouter.onChange = (keys) => void tellKeys(keys);
  // The only holder of the key of Anthropic for the game (T585, ADR-0291): models on a list, a daily cap; the route for the browser, `direct()` for the worlds.
  const anthropic = new AnthropicGate({ ...anthropicSettings(env), ledgerFile: serverPath(universesDir, 'anthropicSpend') });
  return {
    // Universes live next to the kernel, each a git repository of its own (ignored by the kernel's).
    // The multiplayer games (T38): each world in a process of its own (T127, ADR-0110), clients over /api/session.
    // The subscriptions' queue (T68): the slow requests on disk until a process using the CLIs serves them; off unless asked (ADR-0106).
    plugins: [
      // The pages' policy, on every answer (T132, ADR-0111).
      securityHeaders(accounts.config),
      // Before the routes: what lives in universes/ reaches a browser only through the routes below (T130, ADR-0109).
      hideUniverses(process.cwd(), universesDir),
      geminiProxy(gemini),
      typesafeProxy(typesafe),
      anthropicProxy(anthropic),
      // The worlds go through OpenRouter with the players' keys where who hosts gave its key, or has none of Google (worldsPayWith): the lobby offers the link there.
      openrouterProxy(openrouter, { accounts, internal }, () => openrouter.serverKey || !gemini.available),
      // The cards a master brings before the start (T295): their programs checked here, as the handmade cards' (only this machine listens).
      universeStore(universesDir, { accounts, internal, quota: universesPerAccount(env.QUINE_UNIVERSI_PER_ACCOUNT), checker: inlineChecker(), labs: () => labsOn(process.cwd()), worlds: { inWorld: wanderersIn, expel: expelFrom, tellWorld: tellPrivate, tellPace, campaign: askCampaign } }),
      accountRoute(accounts),
      // Without payments (the open beta, ADR-0189) not even here: the game and the site see what the production server would show.
      paymentsOf(env) !== 'off' && stripeRoute({
        settings: stripeSettings(env),
        accounts,
        universesDir,
        getActiveWorld,
      }),
      // The site's profile page (T102): the account's wanderer, their profile and credits.
      wandererRoute({ accounts, universesDir, getActiveWorld }),
      // The site's credits page (T105): the account's balance and their lines of the two ledgers.
      walletRoute({ accounts, universesDir, getActiveWorld, platformFee: platformFeeOf(env) }),
      // The handmade cards (T293, ADR-0161): only with `laboratori` in site/beta.json, read at every request; the programs checked here (only this machine listens).
      handmadeRoute({ accounts, universesDir, labs: () => labsOn(process.cwd()), checker: inlineChecker() }),
      // The editor's assistant (T626, ADR-0322): the player's key of OpenRouter, and for whoever is on this machine without one the author's keys (way B).
      assistantRoute({ accounts, labs: () => labsOn(process.cwd()), openrouter, prompts: () => seedPromptsFrom(process.cwd()), author: { gemini, anthropic } }),
      sessionServer(accounts, gemini.direct(), internal, { universesDir, grantCap: grantCapOf(env, !!accounts?.verify), platformFee: platformFeeOf(env) }, Number(env.QUINE_MONDO_MEMORIA) || undefined, Number(env.QUINE_MONDI_MASSIMI) || undefined, typesafe.direct(), () => worldsPayWith(openrouter, { gemini: gemini.available, accounts: !!accounts?.verify }), () => worldsAnthropic(anthropic)),
      subscriptionQueue(serverPath(path.resolve(process.cwd(), 'universes'), 'queue'), { enabled: queueWanted(env) }),
      // The site's videos, from the same folder as in production (T244, ADR-0131), and the instructions of the beta: what is off never reaches the build.
      videoRoute({ folder: videoFolder(env), accounts }),
      betaGuide(process.cwd()),
      // The site's skins, each a folder of site/skins/ (T283, ADR-0145).
      siteSkins(process.cwd()),
    ],
    // Writing a universe must not reload the page (dev server watches the project folder).
    // In a worktree of the pipeline node_modules is a junction to another folder (T44c): wasmoon's glue.wasm is served
    // from its real path, outside the root, so it must be allowed too.
    // No CORS (V-029): the game and the site are of this origin, and by default Vite lets a page on any other port of this machine read the project's files.
    preview: { cors: false },
    server: { cors: false, port: 5173, watch: { ignored: ['**/universes/**'] }, fs: { allow: [searchForWorkspaceRoot(process.cwd()), realModules()], deny: FS_DENY } },
    // wasmoon is UMD: pre-bundled, the browser can import it in dev (its glue.wasm comes by URL, `wasmUri`).
    optimizeDeps: { include: ['wasmoon'] },
    // The MarkovJunior lab has its dedicated pages: the sandbox (/lab/3d/), the model editor (/lab/editor/), the SoundLab (/lab/suono/)
    // and the bench of worn things (/lab/indossati/, T289). Built, the first three are the players' labs (T294, ADR-0169): without the
    // developers' tools, served by the production server only with `laboratori` on.
    build: {
      rollupOptions: {
        input: {
          main: path.resolve('index.html'),
          lab3d: path.resolve('lab/3d/index.html'),
          labEditor: path.resolve('lab/editor/index.html'),
          labSuono: path.resolve('lab/suono/index.html'),
          labIndossati: path.resolve('lab/indossati/index.html'),
          site: path.resolve('site/index.html'),
          sessioni: path.resolve('site/sessioni.html'),
          carte: path.resolve('site/carte.html'),
          notizie: path.resolve('site/notizie.html'),
          siteProfilo: path.resolve('site/profilo.html'),
          sitePagamenti: path.resolve('site/pagamenti.html'),
          siteIa: path.resolve('site/ia.html'),
          ...guidePage(process.cwd()),
          // The site's entry page of the labs for the players, only with `laboratori` on (T294).
          ...labsPage(process.cwd()),
        },
      },
    },
    // The session's tests boot several kernels each: with the whole suite in parallel they take longer than the default 5 s,
    // and a `beforeEach` that boots one takes longer than the default 10 s of a hook even on an idle machine (T118).
    // Under the pipeline at most one worker per physical core (T118, ADR-0088); by hand vitest's default.
    // The forms on disk (ADR-0108): each test file has its own modules, and would pay its first boot; only here, never in the game or on the server.
    // Every temporary folder of a run lives in one that goes away with it (T177).
    test: { environment: 'node', include: ['tests/**/*.test.ts', 'lab/**/*.test.ts'], globalSetup: ['tests/setup/suite-temp.ts'], setupFiles:['tests/setup/forms-disk.ts', 'tests/setup/relief-memo.ts', 'tests/setup/reach-wide.ts'], testTimeout: 60000, hookTimeout: 60000, ...testWorkers(process.env) },
  };
});

/** Vite's own list (setting it replaces it), universes/ and the programs of the worlds: also for what asks for a file without passing from the middlewares (T130). */
const FS_DENY = ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/universes/**', '**/.quine-mondo/**'];

/** Where node_modules really is (a junction in the pipeline's worktrees). */
function realModules(): string {
  const dir = path.resolve(process.cwd(), 'node_modules');
  try {
    return fs.realpathSync(dir);
  } catch {
    return dir;
  }
}
