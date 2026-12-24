// `npm run contratto` (T771, ADR-0417): writes the tables of docs/architettura/contratto.md from the registry of the Contract.
//
//   npm run contratto                       # writes the tables between their marks
//   npm run contratto -- --controlla        # writes nothing: fails if the document is not what it would write (the test does the same)
//   npm run contratto -- --riferimento      # prints the reference of the API as the Engineer reads it at every call
//   npm run contratto -- --json             # prints the whole registry as data, for a page or another tool
//   npm run contratto -- --usi [<cartella>] # prints who calls every function: the seed, and the modules the universes of a folder wrote
//   npm run contratto -- --parole           # prints the expressions of the kernel that list words of a world (the ratchet)

import fs from 'node:fs';
import path from 'node:path';
import { engineerReference, LUA_PRIMITIVES } from '../../src/kernel/contract';
import { luaCode, luaUses, ROOT, seedLua } from './codice';
import { kernelWordLists } from './parole';
import { CONTRACT_DOC, contractJson, renderContract } from './tabelle';

const args = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string): boolean => args.includes(`--${n}`);

/** The Lua the universes of a folder wrote themselves: every `logic.lua` of a module the seed does not have. */
function universesLua(dir: string, seed: ReadonlySet<string>): string[] {
  const out: string[] = [];
  const each = (d: string): void => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.') || e.name === 'maps') continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) each(p);
      else if (e.name === 'logic.lua' && !seed.has(path.basename(path.dirname(p)))) out.push(luaCode(fs.readFileSync(p, 'utf8')));
    }
  };
  each(path.resolve(dir));
  return out;
}

if (flag('riferimento')) console.log(engineerReference());
else if (flag('json')) console.log(JSON.stringify(contractJson(), null, 1));
else if (flag('parole')) {
  const lists = kernelWordLists();
  const byFile = new Map<string, number>();
  for (const l of lists) byFile.set(l.file, (byFile.get(l.file) ?? 0) + 1);
  console.log(`${lists.length} espressioni in ${byFile.size} file\n`);
  for (const [f, n] of [...byFile].sort((a, b) => b[1] - a[1])) console.log(`${String(n).padStart(4)}  ${f}`);
} else if (flag('usi')) {
  const seed = seedLua();
  const dir = args[args.indexOf('--usi') + 1];
  const theirs = dir && !dir.startsWith('--') ? universesLua(dir, new Set(seed.keys())) : undefined;
  console.log(`| Funzione | Per | Usi nel seme |${theirs ? ` Usi negli universi (${theirs.length} moduli) |` : ''}\n|---|---|---:|${theirs ? '---:|' : ''}`);
  for (const p of LUA_PRIMITIVES) {
    const inSeed = [...seed.values()].reduce((n, code) => n + luaUses(code, p.name), 0);
    console.log(`| \`${p.name}\` | ${p.for} | ${inSeed} |${theirs ? ` ${theirs.reduce((n, code) => n + luaUses(code, p.name), 0)} |` : ''}`);
  }
} else {
  const file = path.join(ROOT, CONTRACT_DOC);
  const before = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const after = renderContract(before);
  if (flag('controlla')) {
    if (before !== after) {
      console.error(`${CONTRACT_DOC} non è aggiornato: lancia \`npm run contratto\``);
      process.exit(1);
    }
    console.log(`${CONTRACT_DOC} è aggiornato`);
  } else if (before === after) console.log(`${CONTRACT_DOC}: niente da cambiare`);
  else {
    fs.writeFileSync(file, after);
    console.log(`${CONTRACT_DOC}: tabelle riscritte`);
  }
}
