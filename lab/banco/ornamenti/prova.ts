// The trial of the ornaments of the houses with the real models (T836, ADR-0459), on the queue of the subscription and never on the APIs: the worlds of
// T743 are read, never written (`mondi-t743/universes`), their lists asked with the game's own task (`library.props`), then a few houses sculpted as the
// regeneration asks them, before (no signs: `ornaments: []`) and after, with the same Sculptor and the same Artist.
//
//   npm run abbonamento -- --coda lab/out/coda-ornamenti                                   # who serves the queue, in another shell
//   npx vite-node lab/banco/ornamenti/prova.ts -- elenchi [orichalcum neapolis]            # → lab/banco/ornamenti/<world>.json
//   npx vite-node lab/banco/ornamenti/prova.ts -- case [--solo orichalcum] [--casa casa-comune] [--giri prima,dopo]   # → lab/out/ornamenti/<world>/<house>-<round>.{xml,json}
//   npx vite-node lab/banco/ornamenti/prova.ts -- confronto                                # the two of a house side by side, blind: of which world are they?
//   npx vite-node lab/banco/ornamenti/prova.ts -- foto                                     # no call: → docs/catture/T836/<world>-<house>.png, the table

import fs from 'node:fs';
import path from 'node:path';
import { Council } from '../../../src/kernel/agents/council';
import { checkProgram, dwellingOf, sculpt, views, type SculptRequest, type SculptResult } from '../../../src/kernel/agents/sculptor';
import { QueueAiModels } from '../../../src/kernel/ai/subscription';
import type { CallRecord } from '../../../src/kernel/ai/usage';
import { MemoryChunks } from '../../../src/kernel/chunks';
import { Kernel } from '../../../src/kernel/kernel';
import { ORNAMENTS_FILE, ornamentsFor, ornamentsOf } from '../../../src/kernel/ornaments';
import { REGEN_EFFORT, REGEN_MODEL, regenSculptors } from '../../../src/kernel/regenerate';
import { memoryStore } from '../../../src/kernel/repo';
import type { FileMap } from '../../../src/kernel/types';
import { prepareUniverse } from '../../../src/kernel/universes';
import { bundledFiles } from '../../../src/kernel/bundle';
import { PROPS_FILE } from '../../../src/kernel/worldprops';
import { compileMjx, mjxIncludes } from '../../../src/mj/model';
import { boxOf, classOf } from '../../../src/mj/classes';
import { cartoonRender, render, type Picture } from '../../../src/mj/photo';
import { instanceSeed } from '../../../src/kernel/rng';
import { runMjx } from '../../../src/mj/run';
import { diskQueueFetch } from '../../../server/subscriptionQueue';
import { png } from '../../scripts/png';

const WORLDS = 'H:/projects/rune/.claude/worktrees/mondi-t743/universes';
const QUEUE = path.resolve('lab/out/coda-ornamenti');
const OUT = path.resolve('lab/out/ornamenti');
const HERE = path.resolve('lab/banco/ornamenti');
const SHOTS = path.resolve('docs/catture/T836');
const argv = process.argv.slice(2).filter((a) => a !== '--');
const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);

/** The houses of the trial: those of the lots small (Medium) and one that grows by rules, by the words of their worlds. */
const HOUSES: Record<string, Array<Pick<SculptRequest, 'nome' | 'taglia' | 'dwelling'> & { short: string; id?: string }>> = {
  orichalcum: [
    { short: 'casa-comune', id: 'casa-comune-medium-6bc94129', nome: '', taglia: 'medium', dwelling: true },
    { short: 'officina', nome: 'un’officina di fabbro e calderaio con la forgia a mantice a vapore', taglia: 'medium' },
    { short: 'cappella', nome: 'una cappella di quartiere di mattoni col campanile basso', taglia: 'medium' },
    { short: 'casa-operaia', id: 'struttura-una-casa-operaia-a-due-piani-d', nome: '', taglia: undefined, dwelling: true },
  ],
  neapolis: [
    { short: 'casa-comune', id: 'casa-comune-medium-7a22ad3c', nome: '', taglia: 'medium', dwelling: true },
    { short: 'trattoria', nome: 'una trattoria di quartiere con la sala da pranzo', taglia: 'medium' },
  ],
};

function filesOfWorld(name: string): FileMap {
  const out: FileMap = {};
  const root = path.join(WORLDS, name);
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name), rel = path.relative(root, p).replace(/\\/g, '/');
      if (e.isDirectory()) {
        if (e.name !== '.git' && rel !== 'maps') walk(p);
      } else out[rel] = fs.readFileSync(p, 'utf8');
    }
  };
  walk(root);
  const { files } = prepareUniverse(out, bundledFiles);
  // The lists the trial asked, kept beside it.
  const kept = path.join(HERE, `${name}.json`);
  if (fs.existsSync(kept)) {
    const { props, ornaments } = JSON.parse(fs.readFileSync(kept, 'utf8')) as { props: unknown[]; ornaments: unknown[] };
    if (props) files[PROPS_FILE] = JSON.stringify({ props }, null, 1) + '\n';
    if (ornaments) files[ORNAMENTS_FILE] = JSON.stringify({ ornaments }, null, 1) + '\n';
  }
  return files;
}

const queue = () => new QueueAiModels({ provider: 'claude', fetchImpl: diskQueueFetch(QUEUE), poll: 1000, timeout: 60 * 60_000, parallel: 2, model: REGEN_MODEL, effort: REGEN_EFFORT });
const tokens = (rs: CallRecord[]) => ({ calls: rs.length, input: rs.reduce((n, r) => n + (r.prompt ?? 0), 0), cached: rs.reduce((n, r) => n + (r.cached ?? 0), 0), output: rs.reduce((n, r) => n + (r.output ?? 0), 0) });

async function lists(names: string[]) {
  for (const name of names) {
    const files = filesOfWorld(name);
    delete files[ORNAMENTS_FILE];
    const ai = queue(), records: CallRecord[] = [];
    Object.defineProperty(ai, 'name', { value: 'differita' });
    const k = await Kernel.boot({ files, store: memoryStore(), ai, chunks: new MemoryChunks() });
    const listen = k.ai.onCall;
    k.ai.onCall = (r: CallRecord) => (records.push(r), listen?.(r));
    const t0 = Date.now();
    const target = files[PROPS_FILE] ? 'ornaments' : 'world';
    const done = await k.enrich({ key: `props:${target}`, genre: 'props', target, distance: Infinity, want: 1, weight: 1 } as never);
    const out = { ...(k.files[PROPS_FILE] ? JSON.parse(k.files[PROPS_FILE]) : {}), ...(k.files[ORNAMENTS_FILE] ? JSON.parse(k.files[ORNAMENTS_FILE]) : {}) };
    console.log(name, target, done, `${Math.round((Date.now() - t0) / 1000)} s`, JSON.stringify(tokens(records)), k.shortfalls.list().filter((s) => s.agent === 'artist').map((s) => s.reason).join(' | '));
    console.log((out.ornaments ?? []).map((o: { key: string; name: string; places: string[]; on: string[]; look: string; part?: string }) => `  ${o.key} «${o.name}» [${o.places}] [${o.on}] ${o.part ?? ''}\n    ${o.look}`).join('\n'));
    fs.writeFileSync(path.join(HERE, `${name}.json`), JSON.stringify(out, null, 1) + '\n');
  }
}

/** The request of a house, as `requestOf` words one of the library. */
function requestFor(files: FileMap, h: (typeof HOUSES)[string][number]): SculptRequest {
  const index = JSON.parse(files['models/index.json']) as Record<string, { name?: string }>;
  const nome = h.nome || index[h.id!]?.name || h.short;
  return { id: h.id ?? `struttura-prova-${h.short}`, nome, aspetto: `${nome}: a building one enters, with the door at the front`, classe: 'structure', ...(h.taglia ? { taglia: h.taglia } : {}), ...(h.dwelling ? { dwelling: true } : {}) };
}

async function houses(names: string[], rounds: string[]) {
  const jobs: Array<() => Promise<void>> = [];
  for (const name of names) {
    const files = filesOfWorld(name);
    for (const h of HOUSES[name].filter((x) => !opt('casa') || opt('casa')!.split(',').includes(x.short)))
      for (const round of rounds) {
        const base = path.join(OUT, name, `${h.short}-${round}`);
        if (fs.existsSync(`${base}.json`)) continue;
        jobs.push(async () => {
          const req = requestFor(files, h);
          const said: string[] = [], records: CallRecord[] = [];
          const ai = queue();
          ai.onCall = (r: CallRecord) => void records.push(r);
          const c = new Council(ai, () => ({ files, palette: {}, catalog: [] }));
          const say = c.say.bind(c);
          c.say = ((...a: Parameters<typeof say>) => (said.push(`${a[0]} ${a[1]}: ${a[2]}`), say(...a))) as typeof c.say;
          const ornaments = round === 'prima' ? [] : ornamentsFor(ornamentsOf(files), { id: req.id, dwelling: dwellingOf(req), large: !h.taglia });
          const t0 = Date.now();
          let r: SculptResult | undefined, error: string | undefined;
          try {
            r = await sculpt(c, { ...req, ornaments }, regenSculptors(REGEN_MODEL));
          } catch (e) {
            error = (e as Error).message;
          }
          fs.mkdirSync(path.dirname(base), { recursive: true });
          if (r) fs.writeFileSync(`${base}.xml`, r.xml);
          fs.writeFileSync(`${base}.json`, JSON.stringify({ nome: req.nome, taglia: h.taglia ?? 'large', signs: ornaments.map((o) => o.key), score: r?.score, seeds: r?.seeds, calls: r?.calls, seconds: Math.round((Date.now() - t0) / 1000), ...(error ? { error } : {}), tokens: tokens(records), said }, null, 1) + '\n');
          console.log(name, h.short, round, r?.score ?? 'niente', error ?? '', `${Math.round((Date.now() - t0) / 1000)} s`, JSON.stringify(tokens(records)));
        });
      }
  }
  const run = async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) await j();
  };
  await Promise.all([run(), run()]);
}

/**
 * The blind question of the task («l'Artista guarda se il tema si riconosce»): the two sheets of a house, in an order nobody is told, with the theme of
 * their world and not a word on the signs. The votes of `model.judge` are not of one group: after, it is asked of the signs too.
 */
async function compare(names: string[]) {
  const ai = queue();
  const rows: Array<Record<string, unknown>> = [];
  for (const name of names) {
    const files = filesOfWorld(name);
    for (const [i, h] of HOUSES[name].entries()) {
      const sheet = (round: string) => {
        const f = path.join(OUT, name, `${h.short}-${round}.xml`);
        if (!fs.existsSync(f)) return undefined;
        const xml = fs.readFileSync(f, 'utf8');
        return views(checkProgram(xml, classOf('structure')!, h.taglia, mjxIncludes(xml, (x) => files[`models/${x}`])));
      };
      const pair = [sheet('prima'), sheet('dopo')];
      if (!pair[0] || !pair[1]) continue;
      const turned = i % 2 === 0;
      const text = await ai.text({
        agent: 'artist',
        task: 'model.judge',
        system: 'You are the art director of a voxel game seen from above in 3/4. You judge models from their photographs, severely and in few words.',
        prompt: `The theme of the world:
${files['prompts/theme.md']}

Two models of the same building, each from four sides (front, right, back, left): the first image is A, the second is B. Building: ${requestFor(files, h).nome}.
For each, 0-10: how much one tells at a glance, from the game's view, that it is of this world and not of any other ("world"), and how good a model it is ("model"). Then in one sentence why.`,
        schema: { type: 'OBJECT', properties: { a_world: { type: 'INTEGER' }, a_model: { type: 'INTEGER' }, b_world: { type: 'INTEGER' }, b_model: { type: 'INTEGER' }, why: { type: 'STRING' } }, required: ['a_world', 'a_model', 'b_world', 'b_model', 'why'] },
        images: turned ? [pair[1], pair[0]] : [pair[0], pair[1]],
        model: REGEN_MODEL,
      } as never);
      const v = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as Record<string, number | string>;
      const [before, after] = turned ? ['b', 'a'] : ['a', 'b'];
      const row = { world: name, house: h.short, before: { world: v[`${before}_world`], model: v[`${before}_model`] }, after: { world: v[`${after}_world`], model: v[`${after}_model`] }, after_is: after.toUpperCase(), why: v.why };
      rows.push(row);
      console.log(JSON.stringify(row));
    }
  }
  fs.writeFileSync(path.join(HERE, 'confronto.json'), JSON.stringify(rows, null, 1) + '\n');
}

/** Pictures one beside the other, bottom aligned. */
function row(pics: Picture[]): Picture {
  const gap = 12, w = pics.reduce((n, p) => n + p.w + gap, gap), h = Math.max(...pics.map((p) => p.h)) + 2 * gap;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([120, 150, 90, 255], i * 4);
  let x0 = gap;
  for (const p of pics) {
    // The photograph is clear where nothing is: the ground shows through, its shadow over it.
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        const s = (y * p.w + x) * 4, t = ((h - gap - p.h + y) * w + x0 + x) * 4, a = p.data[s + 3] / 255;
        for (let c = 0; c < 3; c++) data[t + c] = Math.round(p.data[s + c] * a + data[t + c] * (1 - a));
      }
    x0 += p.w + gap;
  }
  return { w, h, data };
}
const stacked = (rows: Picture[]): Picture => {
  const w = Math.max(...rows.map((r) => r.w)), h = rows.reduce((n, r) => n + r.h, 0);
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([120, 150, 90, 255], i * 4);
  let y0 = 0;
  for (const r of rows) {
    for (let y = 0; y < r.h; y++) data.set(r.data.subarray(y * r.w * 4, (y + 1) * r.w * 4), (y0 + y) * w * 4);
    y0 += r.h;
  }
  return { w, h, data };
};

function photos(names: string[]) {
  fs.mkdirSync(SHOTS, { recursive: true });
  console.log('| Mondo | Casa | Giro | Voto | Segni chiesti | Semi | Chiamate | Tempo | Token in uscita |\n|---|---|---|---|---|---|---|---|---|');
  for (const name of names) {
    const files = filesOfWorld(name);
    for (const h of HOUSES[name]) {
      const rows: Picture[] = [];
      for (const round of ['prima', 'dopo']) {
        const base = path.join(OUT, name, `${h.short}-${round}`);
        if (!fs.existsSync(`${base}.json`)) continue;
        const e = JSON.parse(fs.readFileSync(`${base}.json`, 'utf8'));
        console.log(`| ${name} | ${h.short} (${e.taglia}) | ${round} | ${e.score ?? '—'} | ${e.signs.join(', ') || '—'} | ${e.seeds ?? (e.taglia === 'large' ? 4 : 1)} | ${e.tokens.calls} | ${e.seconds} s | ${e.tokens.output} |`);
        if (!fs.existsSync(`${base}.xml`)) continue;
        const xml = fs.readFileSync(`${base}.xml`, 'utf8');
        const m = compileMjx(xml, { ...(/\ssize="/.test(xml) ? {} : { size: boxOf(classOf('structure')!, h.taglia) }), files: mjxIncludes(xml, (f) => files[`models/${f}`]) });
        const opts = cartoonRender(h.taglia ? 3 : 2);
        const shot = (seed: number, view: number) => render(runMjx(m, instanceSeed(seed), { deadline: 20_000 }).grid, m.program.palette, view, opts);
        // The first seed from the front and from the right, then the other seeds of the street from the front.
        rows.push(row([shot(1, 0), shot(1, 1), shot(1, 2), shot(2, 0), shot(3, 0)]));
      }
      if (rows.length) fs.writeFileSync(path.join(SHOTS, `${name}-${h.short}.png`), png(stacked(rows)));
    }
  }
}

async function main() {
  const names = opt('solo')?.split(',') ?? argv.slice(1).filter((a) => a in HOUSES);
  const all = names.length ? names : Object.keys(HOUSES);
  if (argv[0] === 'elenchi') await lists(all);
  else if (argv[0] === 'case') await houses(all, (opt('giri') ?? 'prima,dopo').split(','));
  else if (argv[0] === 'confronto') await compare(all);
  else photos(all);
  process.exit(0);
}
void main();
