// T754: a client and the server weave the same complex from the same set. The client reads the module through `playerFiles` (rule 8f, a
// field leaves only if named), so whatever the weaving reads of the manifest must reach it: the shares of the storeys of the universe's premises
// (`premises.storeyShares`, ADR-0365) do, the other premises (bounds of the Council's proofs) and the premises of the undergrounds do not.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { buildComplex, complexModules, moduleFiles, type ComplexModule } from '../src/kernel/complex';
import { Validator } from '../src/kernel/validator';
import { playerFiles } from '../src/session/files';

const server = complexModules(bundledFiles);
const shown = playerFiles(bundledFiles);
const client = complexModules(shown);
const of = (list: ComplexModule[], setting: string) => list.find((m) => m.setting === setting)!;

describe('i complessi del client sono quelli del server (T754)', () => {
  it('il client riceve dalle premesse solo le quote dei piani, e il validatore lo prende com’è', () => {
    const m = of(server, 'aurora');
    expect(m.premises?.storeyShares).toBeDefined();
    const manifest = JSON.parse(shown[`${m.dir}manifest.json`]);
    expect(manifest.premises).toEqual({ storeyShares: m.premises!.storeyShares });
    expect(manifest.underPremises).toBeUndefined();
    expect(of(client, 'aurora').premises).toEqual({ storeyShares: m.premises!.storeyShares });
    expect(new Validator({ check: () => undefined } as never).parseManifest(`${m.dir}manifest.json`, shown[`${m.dir}manifest.json`]).errors).toEqual([]);
    // A module without premises says none to the client either.
    for (const mm of server.filter((x) => !x.premises)) expect(JSON.parse(shown[`${mm.dir}manifest.json`]).premises, mm.setting).toBeUndefined();
  });

  it('lo stesso complesso di aurora, dallo stesso set e dallo stesso seme, ha gli stessi voxel', () => {
    const s = of(server, 'aurora');
    const c = of(client, 'aurora');
    for (const seed of [1, 2]) {
      const a = buildComplex(s, moduleFiles(bundledFiles, s.dir), 'lot', seed);
      const b = buildComplex(c, moduleFiles(shown, c.dir), 'lot', seed);
      expect([b.grid.X, b.grid.Y, b.grid.Z], `seme ${seed}`).toEqual([a.grid.X, a.grid.Y, a.grid.Z]);
      expect(b.grid.alphabet, `seme ${seed}`).toEqual(a.grid.alphabet);
      expect(Buffer.from(b.grid.cells).equals(Buffer.from(a.grid.cells)), `seme ${seed}`).toBe(true);
      expect(b.info.buildings.map((x) => x.storeys), `seme ${seed}`).toEqual(a.info.buildings.map((x) => x.storeys));
    }
  }, 120_000);
});
