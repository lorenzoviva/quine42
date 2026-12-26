// The Scenografo furnishes the buildings the Sculptor writes (T410, ADR-0214; `docs/design/scenografo.md` § 10.2), the way of data: it
// does not draw, it chooses for each kind of room of a type of building which pieces of the library's furniture go there and how many.
// It receives what the kernel measures of the building made (the plan of its interior, `interiorPlan`: storeys, door, the parts one
// lives in, the rooms with their kind and the area under them, the place of the animals), seed by seed, never its program; it answers
// with rules (`InteriorRule`), which the kernel places on every seed through the guard (`furnishWithRules`). One answer for the type,
// as a model is one program (rule 11); what the kernel cannot use goes back once with the reason (rule 2).

import type { Schema } from '../ai/models';
import { BODY_R, habitablePartsOf, stepOf } from '../forms';
import { interiorRooms, INTERIOR_LIMITS, readRules, ROOM_KINDS, ROOM_LEAST, type InteriorRule, type RoomsOf } from '../furnish';
import { ANIMAL_AREAS, type InteriorPlan } from '../interior';
import { areasOf } from '../../mj/areas';
import { partVoxels } from '../../mj/classes';
import type { Council } from './council';
import type { Role } from '../distributions';

export const INTERIOR_TASK = 'interior.design';

/** A piece of the catalogue as the Scenografo reads it: its id, its name, its size in tiles at the building's density. */
export interface CataloguePiece {
  id: string;
  name: string;
  size: [number, number, number];
}

/** A seed of the building measured by the kernel: what the Scenografo is told of it. */
export interface MeasuredSeed {
  seed: number;
  plan: InteriorPlan;
  /** What the building says of its rooms (T592: a complex's record, the function of every room), so the rules may say it. */
  of?: RoomsOf;
}

/** The functions of the rooms of a request's seeds (T592): what the schema offers the rules (`InteriorRule.use`), none for a building without them. */
export const roomUsesOf = (seeds: readonly MeasuredSeed[]): string[] => [...new Set(seeds.flatMap((s) => (s.of ? interiorRooms(s.plan, undefined, undefined, s.of).flatMap((r) => (r.use ? [r.use] : [])) : [])))].sort();

/** A stratum under the ground the Scenografo may furnish a cellar for (T479, ADR-0253). */
export interface StratumOption {
  /** Canonical key used in `InteriorRule.stratum` (e.g. `clay`, `bedrock`, `aquifer`). */
  key: string;
  /** Name in the language of the world. */
  name: string;
  description?: string;
  /** True when a loaded building of this type currently stands over this stratum. */
  underBuilding?: boolean;
}

export interface InteriorDesignRequest {
  /** Its id in the library and what the people would call it. */
  model: string;
  name: string;
  /** The box of the building in voxels and its density. */
  box: [number, number, number];
  vpt: number;
  seeds: MeasuredSeed[];
  catalogue: CataloguePiece[];
  /** The strata of the world, when the building has a cellar (T479, ADR-0253). */
  strata?: StratumOption[];
}

export interface InteriorDesign {
  rules: InteriorRule[];
  /** Calls made: one, two when the first answer went back. */
  calls: number;
  /** The model that wrote it (T818), where its route says it. */
  by?: string;
}

/** The schema of the answer: the ids of the catalogue as an enum, so a model that keeps to the schema names only what exists. */
export function interiorSchema(ids: readonly string[], strata?: readonly string[], uses?: readonly string[]): Schema {
  return {
    type: 'OBJECT',
    properties: {
      rules: {
        type: 'ARRAY',
        description: `at most ${INTERIOR_LIMITS.rules} rules; the first that matches a room decides`,
        items: {
          type: 'OBJECT',
          properties: {
            storey: { type: 'INTEGER', description: '0 the ground storey, 1 the one above…; left out, every storey (leave it out for the cellar)' },
            area: { type: 'STRING', description: 'the area of the ground under the room, as the request names it; left out, every area' },
            room: { type: 'STRING', enum: [...ROOM_KINDS], description: `hall the largest room of its storey, room another of at least ${ROOM_LEAST} tiles², small the others, cellar the floor under the ground its stair reaches (only a rule that names it furnishes it); left out, every room above the ground` },
            ...(strata?.length ? { stratum: { type: 'STRING', enum: [...strata], description: 'only for room "cellar": the stratum the cellar is dug into (put specific stratum rules before a general cellar fallback rule); left out, any stratum' } } : {}),
            ...(uses?.length ? { use: { type: 'STRING', enum: [...uses], description: 'the function of the room, as the request names it (a kitchen, a bedroom, the tavern…); left out, any room' } } : {}),
            furniture: { type: 'ARRAY', items: { type: 'STRING', ...(ids.length ? { enum: [...ids] } : {}) }, description: 'ids of the list; for each piece one of them at random' },
            count: { type: 'INTEGER', description: `how many pieces, 1 to ${INTERIOR_LIMITS.count}` },
          },
          required: ['furniture', 'count'],
        },
      },
    },
    required: ['rules'],
  };
}

const n1 = (v: number) => (Math.round(v * 10) / 10).toFixed(1);

/** The catalogue as the instructions say it (the bench's `prompt-dati.md`, `@@CATALOGO@@`). */
export function catalogueText(catalogue: readonly CataloguePiece[]): string {
  const lines = catalogue.map((c) => `- \`${c.id}\`: ${c.name}, ${n1(c.size[0])} × ${n1(c.size[1])} tiles, ${n1(c.size[2])} tall`);
  return `## The furniture of the world\n${lines.join('\n') || '(none)'}`;
}

/**
 * What the kernel tells the Scenografo of a building, seed by seed (the bench's `descrivi`, T303): its box, the body's measures, and for every
 * seed the storeys reached, the door, the parts one lives in, the rooms as the rules see them, the areas of the ground, the animals.
 */
export function describeBuilding(req: Pick<InteriorDesignRequest, 'name' | 'box' | 'vpt' | 'seeds' | 'strata'>): string {
  const { vpt, box } = req;
  const body = Math.round(2 * BODY_R * vpt);
  const lines = [
    `Building: ${req.name} (${n1(box[0] / vpt)} × ${n1(box[1] / vpt)} tiles, box ${box.join(' × ')} voxels, ${vpt} voxels a tile; x left to right, y from the back to the front where the door is, z up).`,
    `A body needs a passage ${body} voxels wide, a person is ${Math.ceil(1.5 * vpt)} tall, a step is ${stepOf(vpt)}. The program of the building is one for every seed: what follows changes from seed to seed, and your choice must serve all of them.`,
  ];
  for (const { seed, plan } of req.seeds) {
    const { X, Y } = plan;
    const parts = habitablePartsOf(plan.walked, vpt, partVoxels(plan.partsVpt).storey.clear, plan.base);
    const areas = areasOf(plan.built, plan.palette, vpt, plan.base);
    const rooms = interiorRooms(plan, areas, undefined, req.seeds.find((x) => x.seed === seed)?.of);
    const above = plan.storeys.filter((p) => !p.cellar);
    const cellar = plan.storeys.filter((p) => p.cellar).reduce((s, p) => s + p.area, 0);
    lines.push('', `Seed ${seed}:`);
    lines.push(`- storeys one reaches on foot (z of the floor, covered tiles²): ${above.map((p) => `z=${p.z} (${n1(p.area)})`).join(', ') || 'none'}${cellar ? `; a cellar of ${n1(cellar)} tiles² under the ground, reached by its stair (rooms of kind cellar)` : ''}`);
    if (plan.door) lines.push(`- the door: x=${plan.door.x}, y=${plan.door.y} (tile ${Math.floor(plan.door.x / vpt)}, ${Math.floor(plan.door.y / vpt)})`);
    lines.push(`- habitable parts (kernel): ${parts.storeys.length} storeys reached; rooms ${parts.rooms.map((r) => `z=${r.z} side ${r.room} ceiling ${r.clear}`).join(', ') || 'none'}; doors ${parts.doors.map((d) => `${d.width} × ${d.height}`).join(', ') || 'none'}`);
    lines.push('- rooms (where a body stands, cut at the narrow passages; a hall is the largest of its storey, c. the cellar; tiles x0,y0 → x1,y1):');
    const count = new Map<number, number>();
    for (const r of rooms) {
      const n = (count.get(r.storey) ?? 0) + 1;
      count.set(r.storey, n);
      let x0 = X, y0 = Y, x1 = 0, y1 = 0;
      const heads: number[] = [];
      const z0 = plan.storeys[r.at].z;
      for (const i of r.cells) {
        const x = i % X, y = Math.floor(i / X);
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
        let z = z0;
        while (z < plan.Z && plan.built.cells[i + z * X * Y] === 0) z++;
        heads.push(z >= plan.Z ? Infinity : z - z0);
      }
      heads.sort((a, b) => a - b);
      const ceiling = heads[Math.floor(heads.length / 2)];
      const where = [x0 / vpt, y0 / vpt, (x1 + 1) / vpt, (y1 + 1) / vpt].map((v) => Math.round(v * 10) / 10).join(',');
      const at = r.kind === 'cellar' ? `c.${n}: the cellar (z=${z0})` : `${r.storey}.${n}: storey ${r.storey} (z=${z0})`;
      lines.push(`  ${at}, ${r.kind === 'small' ? 'small room' : r.kind}${r.use ? ` (${r.use})` : ''}, ${n1(r.tiles)} tiles², ceiling ${ceiling === Infinity ? 'open sky' : ceiling}, area ${r.area ?? '—'}, ${where}`);
    }
    const named = Object.entries(areas).map(([a, ts]) => `${a} ${ts.length} (${ts.slice(0, 24).map(([x, y]) => `${x},${y}`).join(' ')}${ts.length > 24 ? ' …' : ''})`);
    lines.push(`- areas of the ground (tiles of ${vpt} × ${vpt}): ${named.join('; ') || 'none'}`);
    const animals = Object.keys(areas).filter((a) => ANIMAL_AREAS.test(a));
    lines.push(`- the animals stand on: ${animals.length ? `${animals.join(', ')}: their floor stays free` : 'no area of animals'}`);
  }
  const hasCellarRoom = req.seeds.some((s) => s.plan.storeys.some((p) => p.cellar));
  if (hasCellarRoom && req.strata?.length) {
    lines.push(
      '',
      'Strata under the ground (for the cellar: furnish by stratum with "room": "cellar" and "stratum": "<key>" before a general "room": "cellar" fallback; e.g. a cool cellar in clay holds barrels and provisions, one carved in bedrock holds shelves or a crypt, one near an aquifer holds jars and cisterns):',
    );
    for (const s of req.strata)
      lines.push(`- \`${s.key}\` (${s.name})${s.underBuilding ? ' [under this building]' : ''}${s.description ? `: ${s.description}` : ''}`);
  }
  return lines.join('\n');
}

/**
 * Asks the Scenografo for the interior of a type of building (`interior.design`): the catalogue in the instructions, the building in the
 * prompt. An answer without a rule the kernel can use goes back once with the reason; undefined if the second has none either.
 */
export async function designInterior(council: Council, req: InteriorDesignRequest, opts: { chi?: string } = {}): Promise<InteriorDesign | undefined> {
  const ids = req.catalogue.map((c) => c.id);
  const known = new Set(ids);
  const hasCellarRoom = req.seeds.some((s) => s.plan.storeys.some((p) => p.cellar));
  const strataKeys = hasCellarRoom && req.strata?.length ? req.strata.map((s) => s.key) : [];
  const knownStrata = strataKeys.length ? new Set(strataKeys.map((s) => s.toLowerCase())) : undefined;
  const system = catalogueText(req.catalogue);
  const description = describeBuilding(req);
  // The functions of the rooms (T592): a complex says them, and the rules may name them (`use`).
  const uses = roomUsesOf(req.seeds);
  const data = { model: req.model, catalogue: ids, ...(strataKeys.length ? { strata: strataKeys } : {}), rooms: req.seeds.flatMap((s) => interiorRooms(s.plan, undefined, undefined, s.of).map((r) => ({ storey: r.storey, kind: r.kind, area: r.area, tiles: r.tiles, ...(r.use ? { use: r.use } : {}) }))) };
  let by: string | undefined;
  let prompt = `${description}\n\nFurnish this building.`;
  for (let calls = 1; calls <= 2; calls++) {
    const answer = await council.ask<unknown>('scenographer', INTERIOR_TASK, prompt, interiorSchema(ids, strataKeys, uses), { system, data, onAnswered: (m) => (by = m), ...(opts.chi ? { chi: opts.chi } : {}) });
    const { rules, unknown } = readRules(answer, (id) => known.has(id), knownStrata ? (s) => knownStrata.has(s) : undefined);
    if (rules.length) {
      council.say('scenographer', 'propone', `interni di «${req.name}»: ${rules.length} regole, ${[...new Set(rules.flatMap((r) => r.furniture))].join(', ')}`, undefined, INTERIOR_TASK);
      return { rules, calls, ...(by ? { by } : {}) };
    }
    const why = `no rule the kernel can use: every rule needs ids of the list and a count from 1 to ${INTERIOR_LIMITS.count}${unknown.length ? `; not in the list: ${unknown.join(', ')}` : ''}`;
    council.say('kernel', 'scarta', `interni di «${req.name}»: ${why}`, 'scenographer', INTERIOR_TASK);
    prompt = `${description}\n\nFurnish this building.\n\nYour answer before could not be used: ${why}. Answer again.`;
  }
  return undefined;
}

/** The interiors by role at the Genesis (T663, ADR-0347): one call a role the world uses. */
export const ROLE_INTERIOR_TASK = 'genesis.interiors';
/** The interior of a role the enrichment writes, when a role the world uses has none (T666, ADR-0350). */
export const LIBRARY_INTERIORS_TASK = 'library.interiors';

/** The schema of a role's interior: a type's, without the area of the ground (there is no building to name one by). */
export function roleInteriorSchema(ids: readonly string[]): Schema {
  const schema = interiorSchema(ids);
  const item = (schema.properties!.rules as Schema).items as Schema;
  const { area: _a, ...properties } = item.properties!;
  return { ...schema, properties: { ...schema.properties, rules: { ...(schema.properties!.rules as Schema), items: { ...item, properties } } } };
}

/** What the Scenografo is told of a role: what goes on in its buildings, and the kinds of room every building of it has. */
export interface RoleInteriorRequest {
  role: Role;
  /** What the role is (`ROLE_NOTE`), in the internal language. */
  note: string;
  catalogue: CataloguePiece[];
}

/**
 * Asks the Scenografo for the interior of every building of a role (`genesis.interiors`, T663): no building to measure, so the rules say rooms
 * by their kind and storey, never an area of the ground; the catalogue in the instructions as for a type. What the kernel cannot use goes back
 * once with the reason; undefined if the second answer has none either.
 */
export async function designRoleInterior(council: Council, req: RoleInteriorRequest, opts: { chi?: string; task?: string } = {}): Promise<InteriorDesign | undefined> {
  const task = opts.task ?? ROLE_INTERIOR_TASK;
  const ids = req.catalogue.map((c) => c.id);
  const known = new Set(ids);
  const system = catalogueText(req.catalogue);
  const ask = [
    `Every building of the role «${req.role}» (${req.note}) in this world: the kernel builds many of them, each different, seed by seed, and furnishes them all with your rules.`,
    `You do not see a building: write the rules by the kind of room ("room": hall the largest room of its storey, room another of at least ${ROOM_LEAST} tiles², small the others, cellar the floor under the ground when a building has one) and by the storey (0 the ground storey), never by an area. The first rule that matches a room decides; a room no rule matches stays bare. Keep the passages free: a few pieces a room.`,
    'Furnish the buildings of this role.',
  ].join('\n\n');
  let prompt = ask;
  for (let calls = 1; calls <= 2; calls++) {
    const answer = await council.ask<unknown>('scenographer', task, prompt, roleInteriorSchema(ids), { system, data: { role: req.role, catalogue: ids }, ...(opts.chi ? { chi: opts.chi } : {}) });
    const { rules, unknown } = readRules(answer, (id) => known.has(id));
    // A rule of a role names no area nor stratum: there is no building, nor lot, to know them by.
    const kept = rules.map(({ area: _a, stratum: _s, ...r }) => r);
    if (kept.length) {
      council.say('scenographer', 'propone', `interni di ogni «${req.role}»: ${kept.length} regole, ${[...new Set(kept.flatMap((r) => r.furniture))].join(', ')}`, undefined, task);
      return { rules: kept, calls };
    }
    const why = `no rule the kernel can use: every rule needs ids of the list and a count from 1 to ${INTERIOR_LIMITS.count}${unknown.length ? `; not in the list: ${unknown.join(', ')}` : ''}`;
    council.say('kernel', 'scarta', `interni di ogni «${req.role}»: ${why}`, 'scenographer', task);
    prompt = `${ask}\n\nYour answer before could not be used: ${why}. Answer again.`;
  }
  return undefined;
}
