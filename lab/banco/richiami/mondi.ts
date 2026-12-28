// The worlds of T743, read and never written (T854).
import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../../src/kernel/bundle';
import type { FileMap } from '../../../src/kernel/types';
import { prepareUniverse } from '../../../src/kernel/universes';

const WORLDS = 'H:/projects/rune/.claude/worktrees/mondi-t743/universes';

export function filesOf(name: string): FileMap {
  const out: FileMap = {};
  const root = path.join(WORLDS, name);
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name), rel = path.relative(root, p).split(path.sep).join('/');
      if (e.isDirectory()) {
        if (e.name !== '.git' && rel !== 'maps') walk(p);
      } else out[rel] = fs.readFileSync(p, 'utf8');
    }
  };
  walk(root);
  return prepareUniverse(out, bundledFiles).files;
}
