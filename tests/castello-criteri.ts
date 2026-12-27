// What a castle must be for whoever walks it (T837), read from the voxels a complex is made of: from the land outside, on foot, through the gate, the
// court, every storey of every building, the way on the walls, the tops of the towers and of the keep. Shared by the test and by the bench
// (lab/banco/castello/semi.ts).

import { groundOfForm, walkIn } from '../src/kernel/forms';
import type { ComplexResult } from '../src/kernel/complex';

const BAY = 32;

/**
 * The bays of a castle nobody arrives at on foot, none if it holds: the rooms of its plan, the landings of its stairs, the bays of the terraces and
 * the tops of the towers its record says. The walk starts outside the lot (`walkIn`), so it comes in by the gate: the proof that a door gives on the
 * land outside is `outsideDoors`.
 */
export function castleWalk(r: ComplexResult): string[] {
  const { grid, palette, info } = r;
  const base = info.under?.base ?? 0;
  const g = { X: grid.X, Y: grid.Y, Z: grid.Z, cells: grid.cells, alphabet: grid.alphabet };
  const walked = walkIn(g, palette, 16, base, [], 1, { jumps: false, ground: groundOfForm(g, palette, 16, base) });
  const seen = new Set<string>();
  for (const c of walked.celle) if (c.z >= base) seen.add(`${Math.floor(c.x / BAY)},${Math.floor(c.y / BAY)},${Math.floor((c.z - base) / info.storey)}`);
  const lost: string[] = [];
  for (const b of info.record.bays) {
    // Where a body stands: the rooms, the stairs, the terraces a stair leads to, the tops of the towers, the court.
    const stands = b.tags.some((t) => ['room', 'stairwell', 'terrace', 'portico', 'yard', 'garden', 'street', 'lane', 'outdoor-stair'].includes(t));
    // Not the wells of the stairs, nor the slab of a pitched roof, nor over the passage of the gate.
    if (!stands || /nucleo-(cima|piano)|torrino|scala-esterna|portone/.test(b.brick) && b.cell.split(',').some((v, k) => k > 0 && v !== '0')) continue;
    if (b.tags.includes('roof') && !walkedRoof(r, b.at)) continue;
    if (!seen.has(b.at.join(','))) lost.push(`${b.at.join(',')} ${b.brick}`);
  }
  return lost;
}

/** Whether a bay of a roof is a terrace one walks (the plan says whose), not the slab under a pitched one. */
function walkedRoof(r: ComplexResult, at: readonly number[]): boolean {
  return r.info.plan!.terraces.some((t) => t.owner !== 'none' && t.bays.some((b) => b.join(',') === at.join(',')));
}
