// The time of the forms (T532, A1-7 of T500's chain, ADR-0277): every program of the seed's library, as the game makes it (`Forms.request`:
// its box, its cellar, the files it reads, `runForm`'s limits), runs within a ceiling in our semantics and with the switch of the original's
// on (`compileMjx(…, { semantics: 'mj' })`, ADR-0263). The programs are today's: under the original's semantics some never end because of
// what they say (a rule whose match changes nothing, a `path` that always succeeds), which the migration to the contract 0.11 rewrites
// (A1-8, § 6.2 of docs/design/markov-allineamento.md); those are named here, with the reason, and must stop at their time. One that ends
// after the migration leaves the list. The site's lights, a program on a `Stepper` ticked at every frame (ADR-0164), cost little a tick in
// either semantics. The measures behind the ceilings: lab/banco/conformita/prestazioni.md (`lab/scripts/prestazioni-mj.ts`).

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { FormCache, Forms, InlineRunner, MODEL_TIME, type FormRequest, type ModelInfo } from '../src/kernel/forms';
import { Stepper, run, type Grid3, type Program3 } from '../src/mj/engine';
import { compileMjx } from '../src/mj/model';
import { FORM_RUN_LIMITS } from '../src/mj/run';
import type { Semantics } from '../src/mj/random';
import { PROGRAM as LIGHTS } from '../site/skins/futuristica/lights-mj';
import { MAZE_PROGRAM } from '../site/skins/futuristica/program';
import { STATES, letteringSurface, restingStates } from '../site/skins/futuristica/surface';

/** What a form of the library may take, in either semantics: half the game's time (the slowest of the seed take under a tenth of it). */
const CEILING = MODEL_TIME / 2;
/** The time a program that does not end is given here, and how far past it the engine may stop (a step is checked against the time). */
const SHORT = 400;
const PAST = 1_000;

/**
 * The seed's programs that under the original's semantics do not end, for what they say: the reason, per program and seed. A rule whose
 * input fits where its output writes what is there is a match for the original (ADR-0268, `d7`), so an `all` with `k*` → `kk` (a cell
 * spreads to the cells beside it, also those that already have it) always finds one, and a `prl` with `g` → `g` puts one at every step; a
 * `path` is done whenever a start is reached, even drawing nothing (ADR-0274), and without `steps` it is asked again for ever.
 */
const NOT_ENDING: Record<string, string> = {
  'banco#1': 'all k* → kk',
  'banco#2': 'all k* → kk',
  'barile#1': 'all k* → kk',
  'barile#2': 'all k* → kk',
  'building#1': 'all k/* → k/k',
  'building#2': 'all k/* → k/k',
  'contadina#1': 'all ad → aa, con due regole che non cambiano niente',
  'credenza#1': 'all k* → kk',
  'credenza#2': 'all k* → kk',
  'fattoria#1': 'path da v a P senza steps, che riesce sempre',
  'fattoria#2': 'path da v a P senza steps, che riesce sempre',
  'furniture#1': 'all k* → kk',
  'furniture#2': 'all k* → kk',
  'letto#1': 'all k* → kk',
  'letto#2': 'all k* → kk',
  'monument#1': 'all k* → kk',
  'monument#2': 'all k* → kk',
  'pozzo#1': 'all k* → kk',
  'pozzo#2': 'all k* → kk',
  'structure#1': 'all k* → kk',
  'structure#2': 'all k* → kk',
  'struttura-fortino#1': 'prl g → g',
  'struttura-fortino#2': 'prl g → g',
};

const SEEDS = [1, 2];
const index = JSON.parse(bundledFiles['models/index.json']) as Record<string, ModelInfo>;
const forms = new Forms(new InlineRunner(new FormCache()));
forms.load(bundledFiles);
/** The programs of the library that make a form (not the sounds, not the tilesets). */
const ids = Object.keys(index)
  .filter((id) => {
    const xml = bundledFiles[`models/${id}.xml`];
    return xml !== undefined && index[id].class !== 'sound' && !/<sound\b/.test(xml) && !/^\s*<tileset\b/.test(xml.replace(/<!--[\s\S]*?-->/g, ''));
  })
  .sort();

/** A form of the library run as `runForm` runs it, with a semantics and a time. */
function form(id: string, seed: number, semantics: Semantics, deadline: number): { ms: number; finished: boolean; steps: number } {
  const q = forms.request(id, seed) as FormRequest;
  const m = compileMjx(q.xml, { ...(q.size ? { size: q.size } : {}), ...(typeof q.base === 'number' ? { base: q.base } : {}), ...(q.files ? { files: q.files, ...(q.model ? { self: q.model } : {}) } : {}), semantics });
  const t0 = performance.now();
  const r = run(m.program as Program3, seed, 5_000_000, FORM_RUN_LIMITS, { deadline: Math.min(deadline, q.tempo ?? MODEL_TIME) });
  return { ms: performance.now() - t0, finished: r.finished, steps: r.steps };
}

describe('il tempo delle forme (T532)', () => {
  it('la libreria ha i programmi che il tetto misura', () => {
    expect(ids.length).toBeGreaterThan(90);
    for (const k of Object.keys(NOT_ENDING)) expect(ids, k).toContain(k.split('#')[0]);
  });

  it('nella nostra semantica ogni forma del seme finisce entro metà del tempo del gioco', () => {
    const wrong: string[] = [];
    for (const id of ids)
      for (const seed of SEEDS) {
        const r = form(id, seed, 'ours', MODEL_TIME);
        if (!r.finished || r.ms > CEILING) wrong.push(`${id}#${seed}: ${Math.round(r.ms)} ms, ${r.finished ? 'finisce' : 'non finisce'}`);
      }
    expect(wrong).toEqual([]);
  }, 600_000);

  it("con l'interruttore acceso ogni forma che finisce sta nello stesso tetto, e quelle che non finiscono sono quelle che sappiamo e si fermano al loro tempo", () => {
    const wrong: string[] = [];
    for (const id of ids)
      for (const seed of SEEDS) {
        const key = `${id}#${seed}`;
        const known = NOT_ENDING[key];
        const r = form(id, seed, 'mj', known ? SHORT : MODEL_TIME);
        if (known) {
          // It is stopped by its time, and soon after it: then it is a program that does not end, not a slow one.
          if (r.finished) wrong.push(`${key} finisce (${r.steps} passi): non è più fra quelli che non finiscono (${known})`);
          else if (r.ms > SHORT + PAST) wrong.push(`${key} si ferma a ${Math.round(r.ms)} ms, col tempo di ${SHORT}`);
        } else if (!r.finished || r.ms > CEILING) wrong.push(`${key}: ${Math.round(r.ms)} ms, ${r.steps} passi, ${r.finished ? 'finisce' : 'non finisce'}`);
      }
    expect(wrong).toEqual([]);
  }, 600_000);
});

describe('il passo persistente delle pagine (T532)', () => {
  /** The lights of the lettering on its grid, with a border of '.' all round (as lights-mj.ts makes it). */
  function lettering(): Grid3 {
    const s = letteringSurface();
    const X = s.X + 2;
    const Y = s.Y + 2;
    const cells = new Uint8Array(X * Y);
    const rest = restingStates(s);
    for (let y = 0; y < s.Y; y++) cells.set(rest.subarray(y * s.X, (y + 1) * s.X), (y + 1) * X + 1);
    return { X, Y, Z: 1, cells, alphabet: [...STATES], log: [], epoch: 0 };
  }
  const palette = (codes: string) => Object.fromEntries([...codes.slice(1)].map((c) => [c, {}]));

  it.each(['ours', 'mj'] as const)('le luci della scritta, un tick ogni fotogramma (%s): meno di un millisecondo a tick', (semantics) => {
    const st = new Stepper(lettering(), { palette: palette(STATES), program: LIGHTS, ...(semantics === 'mj' ? { semantics } : {}) }, 7);
    for (let t = 0; t < 50; t++) st.tick(16);
    const t0 = performance.now();
    for (let t = 0; t < 500; t++) st.tick(16);
    expect((performance.now() - t0) / 500).toBeLessThan(1);
  });

  it.each(['ours', 'mj'] as const)('il labirinto di una pagina larga (%s): cresce e si risolve a meno di due millisecondi a tick', (semantics) => {
    const CODES = '.BWASP';
    const [X, Y] = [301, 67];
    const cells = new Uint8Array(X * Y).fill(CODES.indexOf('B'));
    cells[(X >> 1) - ((X >> 1) % 2) + ((Y >> 1) - ((Y >> 1) % 2)) * X] = CODES.indexOf('W');
    const st = new Stepper({ X, Y, Z: 1, cells, alphabet: [...CODES], log: [], epoch: 0 }, { palette: palette(CODES), program: MAZE_PROGRAM, ...(semantics === 'mj' ? { semantics } : {}) }, 3);
    const perTick = Math.round((Math.ceil(X / 2) * Math.ceil(Y / 2)) / 40);
    let ticks = 0;
    const t0 = performance.now();
    while (st.advance(perTick) === perTick && ticks < 10_000) ticks++;
    const ms = (performance.now() - t0) / (ticks + 1);
    // The maze is done: every room carved and the longest way drawn.
    expect(st.grid.cells.includes(CODES.indexOf('P'))).toBe(true);
    expect(ms).toBeLessThan(2);
  });
});
