// The forms of a world made in a process of their own (T658, ADR-0340). A program of MarkovJunior runs for seconds (a common house 2 s, the
// dressing of a block of a complex 50 s, in steps of up to 5): in the world's own process every step was a silence of the ticks, the steps of
// who walked waited and came in a burst, and the wanderer was put back. Now the world only asks; the server starts, beside each world, a
// process of forms from the same program, as bare as the world's (`server/worldHost.ts`), and passes the requests on. That process makes
// the forms in order, what is short between two steps of a complex, with the ground of a complex (`complexGround`), and writes it in the universe's folder of forms
// (`formsDisk.ts`), which the world only reads: what comes back over the channel is the name of the file, the bytes only where there is no
// folder. A world that opens again finds there what was made before. Until a form has come it is not there, as in the browser: its entity
// blocks by its radius (rule 10 does not invent the voxels).
//
// Not a thread of the world's process: under Node's permission model a thread allowed (`--allow-worker`) may be started with permissions of
// its own, and a world that broke out of its sandbox would have the disk (seen on Node 22, T658).
//
// A process of forms that dies (its memory, a fault) fails the form it was making, as a worker of the browser that stops does (T296); the
// others are asked again. After `MAX_DEATHS` the world makes its programs itself again, a turn each (`TurnRunner`).

import { complexGround, formKey, runFormSteps, type FormRequest, type FormResult, type FormRunner } from '../kernel/forms';
import { drain } from '../kernel/steps';
import { decodeForm, encodeForm, formName, type DiskForms } from './formsDisk';

/** Processes of forms that may die before a world gives up on them and makes its programs itself. */
export const MAX_DEATHS = 3;

/** A form to make. */
export interface FormAsk {
  id: number;
  q: FormRequest;
}

/** A form made: the name of its file in the folder of forms, or its bytes (`encodeForm`, base64) where there is no folder; or why not. */
export interface FormMade {
  id: number;
  file?: string;
  data?: string;
  error?: string;
}

/** A form as the world takes it: the result, or why not. */
export interface FormAnswer {
  id: number;
  result?: FormResult;
  error?: string;
}

/** The process of forms as the world sees it: it asks, it hears, it hears that it stopped. */
export interface FormsLink {
  ask(m: FormAsk): void;
  onAnswer(fn: (m: FormAnswer) => void): void;
  onStop(fn: (why: string) => void): void;
}

/**
 * The work of a process of forms: what the world asks. Kept in `disk` (finished only: a form the clock cut is half a model and goes only to who
 * asked), and answered with the name of the file; without a folder, with its bytes. A form already in the folder is not made again. A complex
 * goes a step at a time (`runFormSteps`: a seed, a dressing, a building), and between two of its steps what is short goes first, in the
 * order asked: a person or a thing asked while a block is being woven (50 s) waits one of its steps, not the block.
 */
export function serveForms(reply: (m: FormMade) => void, disk?: DiskForms, turn: (fn: () => void) => void = setImmediate): (m: FormAsk) => void {
  const short: FormAsk[] = [];
  const long: FormAsk[] = [];
  let weaving: { m: FormAsk; key: string; steps: ReturnType<typeof runFormSteps> } | undefined;
  let queued = false;
  const fail = (m: FormAsk, e: unknown) => reply({ id: m.id, error: e instanceof Error ? e.message : String(e) });
  const done = (m: FormAsk, key: string, made: FormResult, finished: boolean) => {
    const ground = complexGround(m.q, made);
    const result: FormResult = ground ? { ...made, ground } : made;
    if (finished && disk?.write(key, result)) return reply({ id: m.id, file: formName(key) });
    reply({ id: m.id, data: encodeForm(result).toString('base64') });
  };
  /** One piece of work: a short form whole, else a step of the complex under way, else the next complex begun. */
  const pump = () => {
    queued = false;
    const m = short.shift();
    if (m) {
      try {
        const key = formKey(m.q);
        if (disk?.has(key)) reply({ id: m.id, file: formName(key) });
        else {
          const { model: _model, finished, ...made } = drain(runFormSteps(m.q));
          done(m, key, made, finished);
        }
      } catch (e) {
        fail(m, e);
      }
    } else if (weaving) {
      const w = weaving;
      try {
        const r = w.steps.next(0);
        if (r.done) {
          weaving = undefined;
          const { model: _model, finished, ...made } = r.value;
          done(w.m, w.key, made, finished);
        }
      } catch (e) {
        weaving = undefined;
        fail(w.m, e);
      }
    } else {
      const c = long.shift();
      if (c)
        try {
          const key = formKey(c.q);
          if (disk?.has(key)) reply({ id: c.id, file: formName(key) });
          else weaving = { m: c, key, steps: runFormSteps(c.q) };
        } catch (e) {
          fail(c, e);
        }
    }
    if (short.length || long.length || weaving) later();
  };
  const later = () => {
    if (queued) return;
    queued = true;
    turn(pump);
  };
  return (m) => {
    if (!m || typeof m.id !== 'number' || !m.q || typeof m.q !== 'object') return;
    (m.q.complex ? long : short).push(m);
    later();
  };
}

/** What the world hears back, read: the file of the folder by its name (never a path), or the bytes. Undefined for anything else. */
export function readMade(m: FormMade, disk?: Pick<DiskForms, 'readName'>): FormResult | undefined {
  if (typeof m.file === 'string') return disk?.readName(m.file);
  if (typeof m.data === 'string') return decodeForm(Buffer.from(m.data, 'base64'));
  return undefined;
}

/**
 * A world's forms asked of its process of forms (`link` gives the channel to one; called again after one stopped), which answers what is short
 * first (`serveForms`); `idle` waits for all. Without one (none at all, or `MAX_DEATHS`), `fallback`.
 */
export class RemoteForms implements FormRunner {
  private current?: FormsLink;
  private waiting = new Map<number, { q: FormRequest; done: (r: FormResult) => void; fail: (e: Error) => void }>();
  private asked = 0;
  deaths = 0;
  private idlers: Array<() => void> = [];

  constructor(
    private link: () => FormsLink | undefined,
    private fallback: FormRunner & { idle?(): Promise<void> },
    /** A process of forms stopped (T658): said on the console of who hosts. */
    private onDeath?: (why: string, deaths: number) => void,
  ) {}

  /** Whether the forms are made in a process of forms now. */
  get remote(): boolean {
    return this.deaths < MAX_DEATHS;
  }

  run(q: FormRequest): Promise<FormResult> {
    const l = this.live();
    if (!l) return this.fallback.run(q);
    const id = ++this.asked;
    return new Promise<FormResult>((done, fail) => {
      this.waiting.set(id, { q, done, fail });
      try {
        l.ask({ id, q });
      } catch (e) {
        // Something of the request does not cross (it should all be data): this form fails, nothing else.
        this.settle({ id, error: e instanceof Error ? e.message : String(e) });
      }
    });
  }

  /** Once all that was asked has come (or failed), here and in the fallback. */
  async idle(): Promise<void> {
    if (this.waiting.size) await new Promise<void>((r) => this.idlers.push(r));
    await this.fallback.idle?.();
  }

  private live(): FormsLink | undefined {
    if (this.current) return this.current;
    if (this.deaths >= MAX_DEATHS) return undefined;
    let l: FormsLink | undefined;
    try {
      l = this.link();
    } catch {
      l = undefined;
    }
    if (!l) {
      this.deaths = MAX_DEATHS;
      return undefined;
    }
    const mine = l;
    this.current = mine;
    mine.onAnswer((m) => {
      if (this.current === mine) this.settle(m);
    });
    mine.onStop((why) => this.stopped(mine, why));
    return mine;
  }

  private settle(m: FormAnswer): void {
    if (!m || typeof m.id !== 'number') return;
    const w = this.waiting.get(m.id);
    if (!w) return;
    this.waiting.delete(m.id);
    if (m.result && !m.error) w.done(m.result);
    else w.fail(new Error(m.error ?? 'la forma non è arrivata'));
    this.wake();
  }

  private wake(): void {
    if (!this.waiting.size) this.idlers.splice(0).forEach((r) => r());
  }

  /**
   * It stopped: the form it was likely making fails (the first complex asked of those waiting, the long work; if none, the first asked), the others
   * are asked again (of a new one, or of the fallback).
   */
  private stopped(l: FormsLink, why: string): void {
    if (this.current !== l) return;
    this.current = undefined;
    this.deaths++;
    try {
      this.onDeath?.(why, this.deaths);
    } catch {
      /* only words */
    }
    const pending = [...this.waiting.entries()];
    this.waiting.clear();
    const at = Math.max(0, pending.findIndex(([, w]) => !!w.q.complex));
    const [lost] = pending.splice(at, 1);
    lost?.[1].fail(new Error(`il processo delle forme si è fermato: ${why}`));
    for (const [, w] of pending) this.run(w.q).then(w.done, w.fail);
    this.wake();
  }
}
