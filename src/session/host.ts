// A multiplayer universe on the server (T38, ADR-0058): its repository opened through the universe store, the
// kernel booted headless (as in the tests: no DOM, programs run inline), the Council straight on Gemini with no
// public route (`gemini`, from server/geminiProxy.ts; or the local models), and the world ticking at 60 Hz whether or not anyone is connected.
// It runs in the world's own process (src/session/worldProcess.ts, T127, ADR-0110), built with Vite so the kernel's imports work as in the browser.

import { Kernel } from '../kernel/kernel';
import { InlineRunner, type FormRequest, type FormResult, type FormRunner } from '../kernel/forms';
import { bundledFiles } from '../kernel/bundle';
import { memoryStore } from '../kernel/repo';
import { MockAiModels } from '../kernel/ai/mock';
import { GeminiAiModels } from '../kernel/ai/gemini';
import { JevDecisionModels, type DecisionModels } from '../kernel/ai/decisions';
import { OpenRouterAiModels, OpenRouterDecisionModels } from '../kernel/ai/openrouter';
import { AnthropicAiModels, withClaude } from '../kernel/ai/anthropic';
import type { AiModels } from '../kernel/ai/models';
import type { KeyHolders, KeyPolicy, Ledger } from '../kernel/credits';
import { readConfig } from '../kernel/universe';
import { INTERNAL_HEADER, prepareUniverse, UniverseChunks, UniverseClient } from '../kernel/universes';
import { BRANCH, SessionServer } from './server';
import type { Verifier } from './account';
import type { Steps } from '../kernel/steps';
import type { WandererPlace } from '../kernel/wandererIds';

const DT = 1 / 60;
/** At most this many ticks to catch up after a pause of the process: the world does not run ahead in bursts. */
const CATCH_UP = 5;
const BEAT_MS = 1000;
/** A silence of the ticks this long is said on the server's console (T656). */
export const STALL_MS = 1000;

/**
 * What held the world's turn the longest since it was last read (T656): a step of a form, or a tick of the world. The world's timer reads it
 * when it finds a silence, to say on the console what the silence was.
 */
export class Slices {
  private top?: { what: string; ms: number };
  note(what: string, ms: number): void {
    if (!this.top || ms > this.top.ms) this.top = { what, ms };
  }
  /** The longest since the last call, then forgotten. */
  take(): { what: string; ms: number } | undefined {
    const t = this.top;
    this.top = undefined;
    return t;
  }
}

/** A program's name for the console: the comment it starts with (`<!-- name: … -->`), or its first tag. */
const programName = (xml: string): string => (/^\s*<!--\s*([^:>]{1,60})/.exec(xml)?.[1] ?? /<([a-z]+)/i.exec(xml)?.[1] ?? 'programma').trim();

/**
 * The programs one for each turn of the event loop, not all those a tick asks for in a row: only the ticks' timer tells the watcher the world is
 * alive (ADR-0110), and it must find a way in between two programs. So a silence is at most one program (MAX_FORM_TIME), never the sum of a burst.
 * As with the browser's workers, a form may be pending across ticks. A form in steps (T650: a complex, its seeds, its dressings, its buildings
 * furnished; a block took 40 s in one go and the watcher killed the world at 45) has a turn for each step, and each step is told how long it
 * waited (`Steps`): a silence is one step, and the turns given to the world are not the complex's time.
 */
export class TurnRunner implements FormRunner {
  private last: Promise<unknown> = Promise.resolve();

  constructor(
    private inner: FormRunner = new InlineRunner(),
    /** Where each turn says how long it held the world (T656). */
    private slices?: Slices,
  ) {}

  run(q: FormRequest): Promise<FormResult> {
    const turn = this.last.then(() => new Promise<void>((r) => setImmediate(r))).then(() => (this.inner.steps ? this.stepped(this.inner.steps(q), q) : this.timed(q, () => this.inner.run(q))));
    this.last = turn.catch(() => undefined);
    return turn;
  }

  private timed<T>(q: FormRequest, fn: () => T): T {
    const t0 = performance.now();
    try {
      return fn();
    } finally {
      this.slices?.note(`la forma «${q.model ?? programName(q.xml)}»`, performance.now() - t0);
    }
  }

  /** Every step of a form in a turn of its own; what the next step is told is how long it waited for its turn. */
  private stepped(steps: Steps<FormResult>, q: FormRequest): Promise<FormResult> {
    return new Promise<FormResult>((done, fail) => {
      let left = performance.now();
      const step = () => {
        let r: IteratorResult<void, FormResult>;
        try {
          r = this.timed(q, () => steps.next(performance.now() - left));
        } catch (e) {
          return fail(e);
        }
        if (r.done) return done(r.value);
        left = performance.now();
        setImmediate(step);
      };
      step();
    });
  }

  /** Once all that was asked has run. */
  async idle(): Promise<void> {
    for (let seen; seen !== this.last; ) {
      seen = this.last;
      await seen;
    }
  }
}

export interface UniverseHost {
  name: string;
  session: SessionServer;
  /** Saves what it can and waits for the disk. */
  stop(): Promise<void>;
}

/** The kernel's `councilHeld`, never throwing into the world's timer (rule 7). */
function safeHeld(kernel: Kernel): string | undefined {
  try {
    return kernel.councilHeld();
  } catch (e) {
    return `non si sa: ${(e as Error).message}`;
  }
}

/**
 * The route of the Council's models as the server gave them to this world (T656), for the console: never a key, only which ways it has. Without
 * any, the local models: the reason is the server's `.env` (or `?offline`), and that is what who hosts needs to read.
 */
export function councilRoute(o: { offline?: boolean; gemini?: unknown; openrouter?: { policy: KeyPolicy }; anthropic?: unknown }, routed: boolean, claude: boolean): string {
  if (o.offline) return 'modelli locali (partita offline)';
  const ways = [
    ...(o.openrouter ? [`OpenRouter (${o.openrouter.policy.server ? 'la chiave del server' : 'le chiavi dei giocatori'})`] : o.gemini ? ['Gemini (la chiave del server)'] : []),
    ...(claude ? ['Anthropic (la chiave del server)'] : []),
  ];
  if (routed || claude) return ways.join(' e ');
  // The variables are not named here: a world's program never names a key (V-002, V-040, V-050); the guide for who hosts does.
  return 'modelli locali: il server non dà al mondo nessuna chiave dei modelli (di Google, di OpenRouter o di Anthropic, nel .env di chi ospita) né giocatori con una chiave di OpenRouter';
}

/** How long a world that stops waits for its commits to reach the disk. */
const FLUSH_MS = 2500;

/**
 * Opens a multiplayer universe and starts its world. `base` is the address of this same server (the store is its HTTP
 * route); `gemini` is the `fetch` that spends the key, which stays in the server: without it, the local models. A universe that does not exist, or is a game alone, is not opened: alone the
 * kernel stays in the browser.
 */
export async function openUniverse(opts: {
  name: string;
  base: string;
  offline?: boolean;
  gemini?: typeof fetch;
  typesafe?: typeof fetch;
  /**
   * OpenRouter over the channel (T363, ADR-0197): the `fetch` that names who may pay and hears whose key answered, with the policy (the
   * wanderers' keys, the host's) and who holds a key now. It comes before Gemini: a server that wants the players to pay has no key of Google.
   */
  openrouter?: { fetch: typeof fetch; policy: KeyPolicy; keys?: KeyHolders };
  /**
   * Claude on the direct route over the channel (T585, ADR-0291): with no key of Google's, or where who hosts prefers it, Claude's calls go there
   * (beside OpenRouter's or Google's models), or every call where there are no others.
   */
  anthropic?: { fetch: typeof fetch; fable: boolean; preferred: boolean };
  verify?: Verifier;
  masterUid?: string;
  private?: boolean;
  pace?: unknown;
  token?: string;
  ledger?: Ledger;
  grantCap?: number;
  platformFee?: number;
  server?: string;
  restore?: string;
  /** Where the wanderers stood when the world before this one died (T650): given back to who comes in. */
  places?: unknown;
  /** The world turns: its tick and where its wanderers stand (T650), once a second. */
  onBeat?: (tick: number, places: Record<string, WandererPlace>) => void;
  wasmUri?: string;
  /**
   * Who makes the forms (T658, ADR-0340): the world's process asks its process of forms, with its own turns (`turns`) for when there is none.
   * Not said: the world makes them itself, a turn each.
   */
  forms?: (turns: TurnRunner) => FormRunner & { idle(): Promise<void> };
}): Promise<UniverseHost | { error: string }> {
  // The world reads and writes its universe whole: the store knows it by a token good for this universe only (T120, ADR-0102, ADR-0110).
  const client = await UniverseClient.connect(opts.name, opts.base, opts.token ? { [INTERNAL_HEADER]: opts.token } : {});
  if (!client) return { error: 'nessun archivio degli universi' };
  // The world kept dying on what came after this commit: the universe goes back to it, with a commit that says so.
  if (opts.restore) await client.checkout(opts.restore).catch(() => null);
  const snap = await client.load();
  if (!snap.exists || !snap.files) return { error: `l'universo «${opts.name}» non esiste` };
  if (readConfig(snap.files).config.game?.mode !== 'multiplayer') return { error: `«${opts.name}» è una partita in singola` };
  // A universe of an older contract is ported first (T307a), then takes the seed: one commit says both.
  const up = prepareUniverse(snap.files, bundledFiles);
  if (Object.keys(up.changes).length) await client.commit(up.changes, `${up.applied.length ? `migrazione ${up.applied.map((a) => a.split(':')[0]).join(', ')}; ` : ''}aggiornamento dal kernel: ${up.updated.slice(0, 6).join(', ') || 'seme'}${up.updated.length > 6 ? '…' : ''}`, 'kernel');
  const ai = readConfig(up.files).config.ai;
  const openrouter = !opts.offline ? opts.openrouter : undefined;
  const settings = { textModel: ai.textModel, limits: { text: ai.maxText }, thinking: ai.thinking, timeout: (ai.timeout ?? 120) * 1000 };
  const anthropic = !opts.offline ? opts.anthropic : undefined;
  const routed: AiModels | undefined = openrouter
    ? new OpenRouterAiModels({ ...settings, fetchImpl: openrouter.fetch, endpoint: 'openrouter:' })
    : !opts.offline && opts.gemini
      ? new GeminiAiModels({ ...settings, fetchImpl: opts.gemini })
      : undefined;
  const claude = anthropic ? new AnthropicAiModels({ ...settings, fetchImpl: anthropic.fetch, endpoint: 'anthropic:', fable: anthropic.fable }) : undefined;
  const models: AiModels = withClaude(routed, claude, { google: !openrouter && !opts.offline && !!opts.gemini, preferred: anthropic?.preferred === true, fable: anthropic?.fable === true }) ?? new MockAiModels();
  // The closed decisions (ADR-0157): Jev through the server's gate over the channel (through OpenRouter where the world is on it, D52); without
  // it the local models, which answer with the rule.
  const decisions: DecisionModels | undefined = openrouter ? new OpenRouterDecisionModels({ fetchImpl: openrouter.fetch, endpoint: 'openrouter:' }) : !opts.offline && opts.typesafe ? new JevDecisionModels({ fetchImpl: opts.typesafe, endpoint: 'typesafe:' }) : undefined;
  const slices = new Slices();
  const turns = new TurnRunner(undefined, slices);
  const runner = opts.forms?.(turns) ?? turns;
  const kernel = await Kernel.boot({ files: up.files, seed: bundledFiles, store: memoryStore(), ai: models, decisions, forms: runner, chunks: new UniverseChunks(client), backend: client, past: snap.log ?? [], wasmUri: opts.wasmUri, ledger: opts.ledger, grantCap: opts.grantCap, platformFee: opts.platformFee, server: opts.server });
  // A bench of the Forge of mechanics works in slices (T788, rule 8g): between two of them the world's own ticks have their turn, so the watcher
  // hears them through a case, a trial, a whole request in turns.
  kernel.benchTurn = () => new Promise<void>((r) => setImmediate(r));
  // Private or not, by value (ADR-0194): an anonymous guest is the master's to pay for only in a private universe (ADR-0188).
  kernel.privateWorld = opts.private === true;
  // Whose keys pay (T363, ADR-0197): the policy and who holds a key, by value; the kernel sorts the turn of the commons for every call.
  if (openrouter) {
    kernel.setKeyPolicy(openrouter.policy);
    if (openrouter.keys) kernel.setKeys(openrouter.keys);
    (routed as OpenRouterAiModels).keyPayers = (chi) => kernel.keyPayersFor(chi);
    (decisions as OpenRouterDecisionModels).keyPayers = (chi) => kernel.keyPayersFor(chi);
  }
  // The pace by value too (T373): a world that starts again while the master holds it does not plan a place.
  kernel.applyPace(opts.pace, true);
  // A world that starts again after a death (T650): who comes in stands where the last beat had them, not where the last save did.
  if (opts.places) kernel.keepPlaces(opts.places);
  const session = new SessionServer(kernel, { verify: opts.verify, masterUid: opts.masterUid });
  // The master's branch waits on disk while the server is down (T42b).
  const branch = await client.readBranch(BRANCH).catch(() => null);
  if (branch) session.restoreBranch(branch);
  // What the boot asked for runs before the world says it is open: until then nobody is watching its silence, and the slowest programs (seconds each) are
  // those of the campus, here at every start unless the process of forms has them on disk (T658).
  await runner.idle();
  // Which models the Council has (T656): said once on the console of who hosts, since without a key the world goes quietly to the local ones.
  console.log(`[mondo ${opts.name}] il Concilio: ${councilRoute(opts, !!routed, !!claude)}`);
  let held: string | undefined;
  let last = performance.now();
  let owed = 0;
  let beat = 0;
  const timer = setInterval(() => {
    const now = performance.now();
    // From here, not from a timer of its own: the watcher hears that the ticks turn.
    if (now - beat >= BEAT_MS) {
      beat = now;
      opts.onBeat?.(kernel.ticks, kernel.wandererPlaces());
      // Why the Council does nothing by itself (T656): a line when it stops, when the reason changes and when it starts again.
      const why = safeHeld(kernel);
      if (why !== held) {
        if (why) console.warn(`[mondo ${opts.name}] il Concilio è fermo: ${why}`);
        else if (held) console.log(`[mondo ${opts.name}] il Concilio riprende`);
        held = why;
      }
    }
    // A silence (T656): said on the console with what held the turn longest, since the steps of who walks wait through it and the server puts them back.
    if (now - last >= STALL_MS) {
      const top = slices.take();
      console.warn(`[mondo ${opts.name}] fermo ${((now - last) / 1000).toFixed(1)} s${top && top.ms >= 100 ? `: il turno più lungo è stato ${top.what}, ${(top.ms / 1000).toFixed(1)} s` : ''}`);
    }
    // What the catch-up does not simulate is given back to who walked through it, and to the clock (T656, `SessionServer.stalled`).
    const due = owed + (now - last) / 1000;
    owed = Math.min(due, CATCH_UP * DT);
    last = now;
    if (due > owed) session.stalled(due - owed);
    while (owed >= DT) {
      owed -= DT;
      const t0 = performance.now();
      try {
        session.tick(DT);
      } catch (e) {
        // The kernel is the floor (rule 7): what escapes it is logged, the world goes on.
        kernel.log('sessione', `tick fallito: ${(e as Error).message}`);
      }
      slices.note('un tick del mondo', performance.now() - t0);
    }
  }, 1000 * DT);
  return {
    name: opts.name,
    session,
    async stop() {
      clearInterval(timer);
      kernel.saveState();
      kernel.saveUsage();
      const until = performance.now() + FLUSH_MS;
      while (client.pending > 0 && performance.now() < until) await new Promise((r) => setTimeout(r, 25));
      client.close();
    },
  };
}
