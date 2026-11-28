// The fourth trial of the modular structures (T559): the sources are the rich static models of the bench's confirmation round
// (`lab/banco/conferma/`, T173: Claude Opus 5.5 using MarkovJunior as a CAD, judged in `giudizio.md`), not a universe's library. A model
// of the bench is a program file and a target (class, size, cellar): here it becomes the files of a library of one entry, with the parts
// of the seed it imports, as the bench runs it (`lab/banco/misure.ts`), and then a source of T557 (`loadBenchSource`, caricatore.ts).
//
// The models of the bench are at 20 voxels a tile, with storeys of 34-36 voxels from slab to slab: caricatore.ts fits them to the bays of
// T522-T557 (32 × 32 × 32 voxels at 16 a tile), one storey to a bay.
//
// No calls: the models are on the disk, run by the game's own code.

import fs from 'node:fs';
import path from 'node:path';
import { withSize } from '../../../src/kernel/agents/sculptor';
import { modelSize } from '../../../src/kernel/modeldirector';
import { classOf, densityOf, scaledTiles, TILE } from '../../../src/mj/classes';
import { mjxIncludes } from '../../../src/mj/model';
import { FormCache, Forms, InlineRunner } from '../../../src/kernel/forms';
import { BERSAGLI } from '../../banco/bersagli';
import type { Bersaglio } from '../../banco/misure';

/** A model of the confirmation round: its folder under lab/banco/conferma, the target it was drawn for. */
export interface BenchModel {
  /** `moderna/1`, `locanda/1/seconda`. */
  at: string;
  target: Bersaglio;
  xml: string;
}

const seedModel = (f: string) => {
  const p = path.resolve('universe/models', f);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : undefined;
};

export function benchModel(at: string, root = path.resolve('lab/banco/conferma')): BenchModel {
  const target = BERSAGLI.find((b) => b.id === at.split('/')[0]);
  if (!target) throw new Error(`${at}: nessun bersaglio così`);
  return { at, target, xml: fs.readFileSync(path.join(root, at, 'modello.xml'), 'utf8') };
}

/** The id of a bench model in its library of one: `conferma-moderna-1`. */
export const benchId = (at: string) => `conferma-${at.replace(/\/seconda$/, '-2a').replace(/\//g, '-')}`;

/** The files of a library that holds the bench model as the bench runs it: the class's box, the bench's density, the parts it imports. */
export function benchFiles(m: BenchModel): Record<string, string> {
  const b = m.target;
  const cls = classOf(b.classe), tiles = cls && scaledTiles(cls, b.taglia);
  const before = b.vpt ? { vpt: b.vpt } : tiles && !b.gioco ? { vpt: b.taglia ? densityOf(tiles) : TILE } : {};
  const info = { class: b.classe, ...modelSize(b), ...before, ...(b.sotto ? { cellar: b.sotto } : {}), name: `${b.nome} (${m.at})` };
  const id = benchId(m.at);
  // The box first (the bench writes it with withSize, from a probe of the library).
  const probe = new Forms(new InlineRunner(new FormCache()));
  probe.load({ [`models/${id}.xml`]: '<sequence values="B"/>', 'models/index.json': JSON.stringify({ [id]: info }) });
  const q = probe.request(id, 1)!;
  const xml = withSize(m.xml, q.size!);
  const parts = Object.fromEntries(Object.entries(mjxIncludes(xml, seedModel)).map(([f, t]) => [`models/${f}`, t]));
  return { ...parts, [`models/${id}.xml`]: xml, 'models/index.json': JSON.stringify({ [id]: info }) };
}
