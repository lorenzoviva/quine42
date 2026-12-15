// T428 (ADR-0219): the buildings drawn as small as furniture. For every universe given (a folder of `universes/`), the entries of the library of
// the classes `building` and `structure` that the world wears (the modules, the common houses of the lots, the structures of the plans on disk),
// run at seed 1 as the game runs them (`Forms.request`, bare, `runForm`) and measured against the box of their class at their size (`classFit`):
//   npx vite-node lab/scripts/edifici-piccoli.ts -- universes/neapolis universes/aurora …   [--tutti] [--soglia 0.6] [--ripara]
// `--tutti` lists every entry, not only those under the threshold (the share of the class's side and height they reach). Without calls.
// `--ripara` writes in the universe the density that shows every small one at its class's measure (`vpt` in `models/index.json`, `classFit.fit`,
// the same program drawn larger) and commits it in the universe's repository: a repair without calls, until the regeneration of the models
// sculpts them again (`npm run genera -- <universo> --rigenera modelli --tipi <id,…>`). Without it, nothing is written.
// It found neapolis's small common house and newsstand, handmade programs of T273 at 25 × 25 × 24 voxels: under one tile on a lot of 4 × 4.
// T572: a house of a small lot (class `building`, a common house of the lots under 5 or a dwelling by its name) is also **stretta** when its
// footprint is under the one the Sculptor's checks want (`SMALL_DWELLING`, `smallDwellingFit`), however tall: neapolis's common house
// sculpted again by the regeneration `a1`, 28 × 22 voxels in its 50 × 50 box; `--ripara` gives it the density that shows that footprint.
// T651 (ADR-0334): a structure is also **piccola sul lotto** when its footprint is under the threshold of the lot it stands on (a lot of a
// structure, 5 or more on its longer side), whatever its class says: neapolis's forno of Ortensia, a Medium of 2.3 tiles on the houses of
// 5 × 5 of its Genesis's «Quartiere dei Condomini», among common houses of 5.9. `--ripara` gives it the density that fills its least lot.
// T717 (ADR-0374, from T675 and T700): every building one enters is also measured for its habitable floor on the ground storey reached on
// foot from the door (`habitableFloor`, `habitableErrors`: at least 9 tiles² and 3 tiles wide inside), and for miniature storeys (two or
// more bands of windows lower than a person, 1.5 tiles) and a miniature door (the leaf `open` takes away lower than a person).
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { habitableFloor, habitablePartsOf, MODELS_INDEX, runForm, vptOf, walkIn } from '../../src/kernel/forms';
import { commonHouseModel } from '../../src/kernel/modeldirector';
import { classOf, isDwelling, landmarkClassOf, partVoxels, tilesOf } from '../../src/mj/classes';
import { classFit, habitableErrors, smallDwellingFit } from '../../src/mj/check';
import type { Grid3, PaletteEntry } from '../../src/mj/engine';
import type { ChunkStore } from '../../src/kernel/chunks';
import { oddLot, SMALL_LOT } from '../../src/kernel/stamps';
import { takeGeneration } from '../../server/generation';

const args = process.argv.slice(2).filter((a) => a !== '--');
const all = args.includes('--tutti');
const repair = args.includes('--ripara');
const at = args.indexOf('--soglia');
const threshold = at >= 0 ? Number(args[at + 1]) : 0.6;
const dirs = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--soglia');
const CLASSES = ['building', 'structure'];
/** A person stands 1.5 tiles tall (`person`, 1 × 0.75 × 1.5): a storey or a door lower than that is a miniature's (T675). */
const PERSON = classOf('person')!.tiles[2];
const r2 = (v: number) => Math.round(v * 100) / 100;
const it = (v: number) => r2(v).toFixed(2).replace('.', ',');
const t = (v: readonly number[]) => v.map((x) => r2(x)).join(' × ');

/** The vertical bands of windows (T675): heights of voxels whose palette name says a window or glass, grouped where they touch. */
function windowBands(g: Pick<Grid3, 'X' | 'Y' | 'Z' | 'cells' | 'alphabet'>, palette: Record<string, PaletteEntry>): number {
  const glass = g.alphabet.map((c) => {
    const p = palette[c];
    return !!p && !p.hidden && /vetr|finestr|glass|window|obl[oò]|persian|vetrat/i.test(String(p.name ?? ''));
  });
  if (!glass.some(Boolean)) return 0;
  const XY = g.X * g.Y;
  const zs = new Set<number>();
  for (let i = 0; i < g.cells.length; i++) if (glass[g.cells[i]]) zs.add(Math.floor(i / XY));
  let bands = 0;
  let last = -10;
  for (const z of [...zs].sort((a, b) => a - b)) {
    if (z - last > 2) bands++;
    last = z;
  }
  return bands;
}

let repaired = 0;
for (const d of dirs) {
  const dir = path.resolve(d);
  // Gate of ADR-0143 (T709): never write to a universe whose multiplayer world is lit or another generation holds its lock.
  const held = repair ? takeGeneration(path.dirname(dir), path.basename(dir)) : undefined;
  if (held && 'error' in held) {
    console.log(`errore: ${held.error} — 0 passi in questa esecuzione`);
    process.exit(1);
  }
  try {
    const git = (...a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 });
    const tracked = git('ls-files', '-z').split('\0').filter(Boolean);
    const files: Record<string, string> = {};
    for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = await fs.readFile(path.join(dir, p), 'utf8');
    const up = prepareUniverse(files, bundledFiles);
    const none: ChunkStore = { async load() { return undefined; }, async save() {}, async clear() {} };
    const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks: none });
    // Who wears what: the modules, the common houses of the lots, the structures of the plans on disk.
    const worn = new Map<string, string[]>();
    const wear = (id: string | undefined, who: string) => id && worn.set(id, [...(worn.get(id) ?? []), who]);
    for (const m of k.modules.values()) wear(m.manifest.appearance?.model, `modulo ${m.manifest.id}`);
    const house = k.commonHouse();
    if (house) for (const c of ['structure', 'building']) wear(commonHouseModel(house, c), `casa comune (lotti ${c === 'building' ? 'sotto 5' : 'da 5'})`);
    // The lots the structures of the plans stand on (T651), largest first as `claimSizes` gives them out, with their environment.
    const onLots = new Map<string, Array<{ w: number; h: number; layout: string; place: string }>>();
    const maps = await fs.readdir(path.join(dir, 'maps')).catch(() => [] as string[]);
    for (const f of maps.filter((f) => f.endsWith('.json'))) {
      const rec = JSON.parse(await fs.readFile(path.join(dir, 'maps', f), 'utf8'));
      const at = /_(-?\d+)_(-?\d+)\.json$/.exec(f);
      let lots: Array<{ w: number; h: number }> = [];
      if (at && rec.plan?.structures?.length)
        try {
          lots = k.structureLotSizes(Number(at[1]), Number(at[2]), rec.plan);
        } catch {
          lots = [];
        }
      (rec.plan?.structures ?? []).forEach((s: string | { concept: string; size?: string }, i: number) => {
        const concept = typeof s === 'string' ? s : s.concept;
        const id = k.structureModelOf(concept, typeof s === 'string' ? undefined : (s.size as never));
        wear(id, `struttura «${concept}» (${f.replace(/\.json$/, '')})`);
        const lot = lots[i];
        if (lot && Math.max(lot.w, lot.h) >= SMALL_LOT) onLots.set(id, [...(onLots.get(id) ?? []), { ...lot, layout: String(rec.plan.layout), place: at ? `${at[1]},${at[2]}` : f }]);
      });
    }
    console.log(`\n## ${path.basename(dir)}`);
    // The environments with buildings neither a small house's nor one that holds a Large (T651): those the validator refuses today.
    for (const [lid, def] of Object.entries(k.content.layouts)) {
      const odd = k.validator.validateEnvironment(lid, def, k.palette, k.sampleDrafts(), k.strata).find((e) => /edifici di/.test(e));
      if (odd) console.log(`- ambiente **${lid}** («${def.name}»): ${/edifici di ([^:]*?) caselle/.exec(odd)?.[1] ?? '?'}, né casetta né Grande`);
    }
    const fits: Record<string, number> = {};
    const rows: string[] = [];
    for (const [id, info] of Object.entries(k.forms.models())) {
      if (!CLASSES.includes(info.class) || /^(corona-|schermo-|circuito-|part-)/.test(id) || !worn.has(id)) continue;
      const req = k.forms.request(id, 1, undefined, { bare: true });
      if (!req) continue;
      const vpt = req.vpt ?? vptOf(info);
      let fit;
      let floor;
      let parts;
      let windows = 0;
      try {
        const r = runForm(req);
        fit = classFit(r.grid, r.palette, vpt, tilesOf(classOf(info.class)!, info.size), threshold);
        const walk = walkIn(r.grid, r.palette, vpt, req.base ?? 0, r.model.actions, req.seed);
        floor = habitableFloor(walk, vpt, req.base ?? 0);
        parts = habitablePartsOf(walk, vpt, partVoxels(vpt).storey.clear, req.base ?? 0);
        windows = windowBands(r.grid, r.palette);
      } catch (e) {
        console.log(`- ${id}: non gira (${(e as Error).message})`);
        continue;
      }
      const who = worn.get(id)!;
      // A house of a small lot (T572): the common house of the lots under 5, or a building whose name says a dwelling, as the Sculptor is asked.
      const house = info.class === 'building' && (who.some((w) => w.startsWith('casa comune (lotti sotto')) || isDwelling(String(info.name ?? '')));
      const narrow = house && !fit.small ? smallDwellingFit(fit, vpt) : undefined;
      // On its lot (T651): the footprint against the least side of the lots of a structure it stands on; the density that fills that side with
      // its box (`entryTiles`, what `claimSizes` measures), never sparser than now.
      const lots = onLots.get(id) ?? [];
      const least = lots.length ? Math.min(...lots.map((l) => Math.min(l.w, l.h))) : 0;
      const box = k.forms.entryTiles(id);
      const lotShare = least ? Math.max(fit.tiles[0], fit.tiles[1]) / least : 1;
      const onLot = !fit.small && !narrow?.narrow && least > 0 && lotShare < threshold && !!box;
      const lotFit = onLot ? Math.max(4, Math.min(vpt, Math.ceil((Math.max(box![0], box![1]) * vpt) / least - 1e-9))) : vpt;
      // Habitable floor and miniature storeys/door (T675, T717): built landscape nobody enters (fountains, wells, kiosks) is not flagged.
      const landmark = !!landmarkClassOf(String(info.name ?? id.replace(/^(struttura|obj)-/, '').replace(/-/g, ' ')));
      const underFloor = !landmark && habitableErrors(floor, vpt).length > 0;
      const storey = windows >= 2 ? fit.tiles[2] / windows : undefined;
      const miniStoreys = !landmark && storey !== undefined && storey < PERSON;
      const door = parts.doors.length ? Math.max(...parts.doors.map((x) => x.height)) / vpt : undefined;
      const miniDoor = !landmark && door !== undefined && door < PERSON;
      if (fit.small) fits[id] = fit.fit;
      else if (narrow?.narrow) fits[id] = narrow.fit;
      else if (onLot && lotFit < vpt) fits[id] = lotFit;
      if (!all && !fit.small && !narrow?.narrow && !onLot && !underFloor && !miniStoreys && !miniDoor) continue;
      const flags = [
        fit.small && '**piccolo**',
        narrow?.narrow && '**stretto**',
        onLot && '**piccola sul lotto**',
        underFloor && '**sotto la soglia**',
        miniStoreys && '**piani in miniatura**',
        miniDoor && '**porta in miniatura**',
      ].filter(Boolean);
      const lotText = lots.length ? `sui lotti ${[...new Set(lots.map((l) => `${l.w}×${l.h}${oddLot(l.w, l.h) ? ' (né casetta né Grande)' : ''} di «${l.layout}» (${l.place})`))].slice(0, 4).join(', ')}, ${Math.round(lotShare * 100)} % del lato più corto` : '';
      const fixText = fit.small
        ? `alla misura della classe a vpt ${fit.fit}`
        : narrow?.narrow
          ? `impronta da casa a vpt ${narrow.fit}`
          : onLot
            ? `alla misura del lotto a vpt ${lotFit}`
            : '';
      const wornText = `lo indossano: ${who.slice(0, 4).join('; ')}${who.length > 4 ? ` e altri ${who.length - 4}` : ''}`;
      const note = [...flags, lotText, fixText, landmark ? 'non si entra' : '', wornText].filter(Boolean).join('; ');
      rows.push(
        `| \`${id}\` (${info.class}${info.size ? ` ${info.size}` : ''}, vpt ${vpt}, «${(info.name ?? '').replace(/\|/g, '/')}», ${info.author ?? '?'}) | ${t(fit.tiles)} (${Math.round(fit.side * 100)} % lato, ${Math.round(fit.height * 100)} % h su ${t(fit.box)}) | ${it(floor.floor)} caselle² | ${it(floor.side)} caselle | ${miniStoreys ? `${windows} file (${it(storey!)} caselle)` : '—'} | ${miniDoor ? `${it(door!)} caselle` : '—'} | ${note.replace(/\|/g, '/')} |`,
      );
    }
    if (rows.length) {
      console.log('\n| voce | scatola (classe) | pavimento | largo | piani in miniatura | porta in miniatura | stato e note |');
      console.log('|---|---|---|---|---|---|---|');
      for (const row of rows) console.log(row);
    }
    const ids = Object.keys(fits);
    if (!repair || !ids.length) continue;
    // The index as it is on the disk (a universe of before keeps its own field names until a load migrates it: the entry is found by its id).
    const file = path.join(dir, MODELS_INDEX);
    const index = JSON.parse(await fs.readFile(file, 'utf8')) as Record<string, Record<string, unknown>>;
    for (const id of ids) if (index[id]) index[id] = { ...index[id], vpt: fits[id] };
    await fs.writeFile(file, `${JSON.stringify(index, null, 1)}\n`);
    git('add', '--', MODELS_INDEX);
    git('-c', 'user.name=Kernel', '-c', 'user.email=kernel@rune.local', 'commit', '-q', '-m', `riparazione (T428, T572, T651): ${ids.map((id) => `${id} a vpt ${fits[id]}`).join(', ')}, alla misura della classe o del lotto`);
    repaired += ids.length;
    console.log(`riparato: ${ids.map((id) => `${id} → vpt ${fits[id]}`).join(', ')} (commit ${git('rev-parse', '--short', 'HEAD').trim()})`);
  } finally {
    held?.release();
  }
}
if (repair) console.log(`finito — ${repaired} passi in questa esecuzione`);
process.exit(0);
