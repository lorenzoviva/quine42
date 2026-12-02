// Work in steps (T650): a long piece of the kernel's work (a complex's form: its seeds, its dressings, its buildings furnished) as a generator
// that yields between its steps. Who runs it at once drains it (`drain`, the browser's worker, the tests, the tools); the world's process gives
// every step a turn of its event loop (`TurnRunner` in src/session/host.ts, ADR-0110), so the watcher hears the ticks between two steps and a
// silence is one step, never the whole form. What a yield receives back is how long the work stood still (ms): a clock that measures the
// work's own time adds it to its deadline, so the turns given to the world never take a seed from the form.

/** A piece of work in steps: it yields between them, is told how long it waited, and returns what it made. */
export type Steps<T> = Generator<void, T, number | undefined>;

/** Runs every step at once, as the work did before it had steps. */
export function drain<T>(steps: Steps<T>): T {
  for (let r = steps.next(); ; r = steps.next(0)) if (r.done) return r.value;
}

