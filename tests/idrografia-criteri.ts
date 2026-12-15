// T701 (ADR-0370): the criteria of the hydrography (docs/design/idrografia.md § 8.1), checked on a sheet from outside the code that makes it
// (`sheetErrors` is the kernel's own check: these read the sheet as a place would, with the samples it was made from).
//   14. no level rises downstream;
//   15. every river arrives somewhere (the sea, a lake, a river, the edge of the sheet, or where it dries): never a ring, never a stub;
//   17. the fronts are the same from the two sides of every side of every place.
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { WORLD_THEMES } from '../src/kernel/themes';
import { DRY_SHARE, SHEET_PLACES, frameOf, mirrorFront, placeWater, sheetFrame, startCells, type HydroPremises, type HydroSamples, type HydroSheet, type Side, type SheetFrame, type WaterFront } from '../src/kernel/hydro';

/** The eight seeds of the criteria. */
export const SEEDS = [1337, 2024, 7, 42, 99, 123456, 31415, 271828] as const;

export type Nature = 'hills' | 'true' | 'archipelago';

/** The seed's files with another seed and nature (and theme), as a Genesis of that setting would leave them: no call, no place made. */
export function worldFiles(nature: Nature, seed: number, theme?: (typeof WORLD_THEMES)[number]['id']): Record<string, string> {
  const cfg = JSON.parse(bundledFiles['universe.json']!);
  const said = nature === 'archipelago' ? { geography: 'archipelago', relief: 'true' } : nature === 'true' ? { geography: 'continent', relief: 'true' } : { geography: 'continent' };
  const files: Record<string, string> = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, seed, nature: { ...cfg.nature, ...said } }, null, 2) + '\n' };
  if (theme) files['prompts/theme.md'] = WORLD_THEMES.find((t) => t.id === theme)!.text;
  return files;
}

export async function world(nature: Nature, seed: number, theme?: (typeof WORLD_THEMES)[number]['id']): Promise<Kernel> {
  return Kernel.boot({ files: worldFiles(nature, seed, theme), store: memoryStore(), ai: new MockAiModels() });
}

const xy = (n: number, c: number): [number, number] => [c % n, Math.floor(c / n)];

/** Criterion 14: the places where the water of a sheet lies higher downstream. None in a sheet the kernel made. */
export function rises(sheet: HydroSheet): string[] {
  const out: string[] = [];
  const levelAt = new Map<number, number>();
  sheet.rivers.forEach((rv) => rv.cells.forEach((c, k) => levelAt.set(c, rv.level[k])));
  for (const lake of sheet.lakes) for (const c of lake.cells) levelAt.set(c, lake.level);
  sheet.rivers.forEach((rv, id) => {
    for (let k = 1; k < rv.cells.length; k++) if (rv.level[k] > rv.level[k - 1]) out.push(`il fiume ${id} sale alla cella ${rv.cells[k]}`);
    const last = rv.level[rv.level.length - 1];
    if (last < sheet.sea) out.push(`il fiume ${id} finisce sotto il mare`);
    if ((rv.end === 'lake' || rv.end === 'river') && (levelAt.get(rv.to) ?? Infinity) > last) out.push(`il fiume ${id} sale entrando in ${rv.end}`);
    if (rv.from === 'lake' && (levelAt.get(rv.source) ?? -Infinity) < rv.level[0]) out.push(`il fiume ${id} sale uscendo dal lago`);
    if (rv.from === 'inflow' && sheet.inflows[rv.source].level < rv.level[0]) out.push(`il fiume ${id} sale entrando nel foglio`);
  });
  sheet.lakes.forEach((lake, id) => {
    if (lake.spill >= 0 && levelAt.has(lake.spill) && levelAt.get(lake.spill)! > lake.level) out.push(`il lago ${id} versa in salita`);
  });
  return out;
}

/** Criterion 15: the rivers that arrive nowhere, the rings, the stubs. `samples` and `open` as the sheet was made with. */
export function lost(sheet: HydroSheet, samples: HydroSamples, open: readonly boolean[] = [true, true, true, true]): string[] {
  const out: string[] = [];
  const { n, per } = frameOf(sheet);
  const riverAt = new Map<number, number>(), lakeAt = new Map<number, number>();
  sheet.lakes.forEach((lake, id) => lake.cells.forEach((c) => lakeAt.set(c, id)));
  sheet.rivers.forEach((rv, id) => {
    rv.cells.forEach((c, k) => {
      if (riverAt.has(c)) out.push(`la cella ${c} è di due fiumi`);
      if (lakeAt.has(c)) out.push(`la cella ${c} è di un fiume e di un lago`);
      if (samples.sea[c]) out.push(`il fiume ${id} passa sul mare`);
      riverAt.set(c, id);
      if (!k) return;
      const [ax, ay] = xy(n, rv.cells[k - 1]), [bx, by] = xy(n, c);
      if (Math.max(Math.abs(ax - bx), Math.abs(ay - by)) !== 1) out.push(`il fiume ${id} salta dalla cella ${rv.cells[k - 1]} alla ${c}`);
      if (Math.floor(ax / per) !== Math.floor(bx / per) && Math.floor(ay / per) !== Math.floor(by / per)) out.push(`il fiume ${id} passa per l'angolo di quattro luoghi`);
    });
  });
  const onSide = (c: number, side: Side) => (side === 0 ? c % n === 0 : side === 1 ? c % n === n - 1 : side === 2 ? c < n : c >= n * n - n);
  sheet.rivers.forEach((rv, id) => {
    const last = rv.cells[rv.cells.length - 1];
    // Where it arrives.
    if (rv.end === 'sea') {
      if (!samples.sea[rv.to]) out.push(`il fiume ${id} dice mare dove non c'è`);
    } else if (rv.end === 'lake') {
      if (!lakeAt.has(rv.to)) out.push(`il fiume ${id} dice lago dove non c'è`);
    } else if (rv.end === 'river') {
      if (!riverAt.has(rv.to) || riverAt.get(rv.to) === id) out.push(`il fiume ${id} entra in nessun fiume`);
    } else if (rv.end === 'edge') {
      if (rv.side === undefined || !onSide(last, rv.side) || !open[rv.side]) out.push(`il fiume ${id} esce da un lato chiuso o non suo`);
    } else if (rv.end !== 'dry') out.push(`il fiume ${id} non arriva`);
    // Where it starts: never a stub.
    if (rv.from === 'spring') {
      if (rv.q[0] < sheet.premises.stream) out.push(`il fiume ${id} nasce senza la portata di un ruscello`);
    } else if (rv.from === 'lake') {
      const lake = sheet.lakes[lakeAt.get(rv.source) ?? -1];
      if (!lake || lake.terminal || lake.spill !== rv.cells[0]) out.push(`il fiume ${id} nasce da un lago che non versa lì`);
    } else if (sheet.inflows[rv.source]?.cell !== rv.cells[0]) out.push(`il fiume ${id} nasce da un ingresso che non c'è`);
    // While it runs it carries a share of a stream (what dries, ends).
    if (rv.q.some((q, k) => k > 0 && q < sheet.premises.stream * DRY_SHARE - 0.05)) out.push(`il fiume ${id} corre senza acqua`);
    // Never a ring: down the rivers it joins, one ends elsewhere.
    const seen = new Set<number>([id]);
    for (let cur = rv; cur.end === 'river'; ) {
      const next = riverAt.get(cur.to)!;
      if (seen.has(next)) {
        out.push(`il fiume ${id} gira in un anello`);
        break;
      }
      seen.add(next);
      cur = sheet.rivers[next];
    }
  });
  return out;
}

/** The waters of a sheet on the start of its band (the kernel keeps it clear), and the lakes beside it: none. */
export function onStart(sheet: HydroSheet): string[] {
  const f = frameOf(sheet);
  const start = new Set(startCells(f));
  const beside = new Set<number>();
  for (const c of start) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) beside.add(c + dy * f.n + dx);
  const out: string[] = [];
  sheet.rivers.forEach((rv, id) => {
    if ([...rv.cells, ...(rv.dry ?? []), ...(rv.delta ?? []).flatMap((b) => b.slice(1, -1))].some((c) => start.has(c))) out.push(`il fiume ${id} passa sulla partenza`);
  });
  sheet.lakes.forEach((lake, id) => {
    if (lake.cells.some((c) => beside.has(c))) out.push(`il lago ${id} tocca la partenza`);
  });
  return out;
}

const frontKey = (f: WaterFront): string => `${f.side}|${f.at}|${f.width}|${f.level}|${f.out}|${f.kind}`;

/** The gates of a place as the layout draws them, from the edge alone: both places of a side say the same one. */
function gatesOf(cx: number, cy: number, S: number): number[] {
  const along = (a: number, b: number, c: number) => 2 + ((Math.abs(a * 73856093) ^ Math.abs(b * 19349663) ^ (c * 83492791)) % (S - 4));
  return [along(cx, cy, 1) * S, along(cx + 1, cy, 1) * S + S - 1, along(cx, cy, 2), (S - 1) * S + along(cx, cy + 1, 2)];
}

/**
 * Criterion 17: the sides of the places of a sheet whose fronts differ from the two places they part, and how many fronts there are.
 * `beyond`, the sheets beside it (by side): the sides on the sheet's edge are compared with their places too.
 */
export function unequalFronts(sheet: HydroSheet, beyond: Partial<Record<Side, HydroSheet>> = {}, gated = false): { fronts: number; unequal: string[] } {
  const f = frameOf(sheet);
  const unequal: string[] = [];
  let fronts = 0;
  const water = (s: HydroSheet, cx: number, cy: number) => placeWater(s, cx, cy, gated ? gatesOf(cx, cy, f.place) : undefined);
  const sheetAt = (cx: number, cy: number): HydroSheet | undefined => {
    if (cx < f.px0) return beyond[0];
    if (cx >= f.px0 + SHEET_PLACES) return beyond[1];
    if (cy < f.py0) return beyond[2];
    if (cy >= f.py0 + SHEET_PLACES) return beyond[3];
    return sheet;
  };
  for (let cy = f.py0; cy < f.py0 + SHEET_PLACES; cy++)
    for (let cx = f.px0; cx < f.px0 + SHEET_PLACES; cx++) {
      const here = water(sheet, cx, cy)!;
      fronts += here.fronts.length;
      for (const side of [0, 1, 2, 3] as Side[]) {
        const [nx, ny] = side === 0 ? [cx - 1, cy] : side === 1 ? [cx + 1, cy] : side === 2 ? [cx, cy - 1] : [cx, cy + 1];
        const other = sheetAt(nx, ny);
        const there = other ? water(other, nx, ny) : undefined;
        if (!there) continue;
        const mine = here.fronts.filter((w) => w.side === side).map((w) => frontKey(mirrorFront(w))).sort();
        const theirs = there.fronts.filter((w) => w.side === (side ^ 1)).map(frontKey).sort();
        if (mine.join(';') !== theirs.join(';')) unequal.push(`${cx},${cy} lato ${side}: ${mine.join(';')} ≠ ${theirs.join(';')}`);
      }
    }
  return { fronts, unequal };
}

/** Samples of a made-up world: `at` says of every cell of the world (in cells, from the world's origin) its level, its sea, its rain. */
export function madeUp(frame: SheetFrame, seaLevel: number, at: (gx: number, gy: number) => { elev: number; sea?: boolean; rain?: number }): HydroSamples {
  const { n } = frame;
  const elev = new Int16Array(n * n), sea = new Uint8Array(n * n), rain = new Float32Array(n * n);
  const gx0 = frame.x0 / frame.cell, gy0 = frame.y0 / frame.cell;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = at(gx0 + x, gy0 + y);
      elev[y * n + x] = v.elev;
      sea[y * n + x] = v.sea ? 1 : 0;
      rain[y * n + x] = v.rain ?? 1;
    }
  return { frame, seaLevel, elev, sea, rain };
}

export const frameAt = (i: number, j: number, premises: Pick<HydroPremises, 'cell'>, place = 18): SheetFrame => sheetFrame(0, i, j, place, premises.cell);

/** What the tables of the study count on a sheet. */
export function counted(sheet: HydroSheet) {
  const ends: Record<string, number> = {};
  for (const rv of sheet.rivers) ends[rv.end] = (ends[rv.end] ?? 0) + 1;
  return {
    rivers: sheet.rivers.length,
    ends,
    cells: sheet.rivers.reduce((s, r) => s + r.cells.length, 0),
    lakes: sheet.lakes.length,
    salt: sheet.lakes.filter((l) => l.terminal).length,
    dug: sheet.lakes.filter((l) => l.dug).length,
    widest: Math.max(0, ...sheet.lakes.map((l) => l.cells.length)),
    deepest: Math.max(0, ...sheet.lakes.map((l) => l.depth)),
  };
}
