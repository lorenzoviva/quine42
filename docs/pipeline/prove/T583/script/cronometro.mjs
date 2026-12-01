// Lancia un comando e dice quanto ci ha messo. Uso: node cronometro.mjs <cwd> <log> <comando> [argomenti…]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const [cwd, log, cmd, ...args] = process.argv.slice(2);
const t0 = process.hrtime.bigint();
const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', env: { ...process.env, GRAPHIFY_BACKEND: 'none' }, maxBuffer: 1 << 28 });
const s = Number(process.hrtime.bigint() - t0) / 1e9;
fs.writeFileSync(log, (r.stdout ?? '') + (r.stderr ?? ''));
const tail = ((r.stdout ?? '') + (r.stderr ?? '')).split('\n').filter((l) => /Rebuilt|nodes|cache|error|Error/.test(l) && !/AST extraction:/.test(l)).slice(-4).join('\n');
console.log(`${s.toFixed(1)} s, uscita ${r.status}\n${tail}`);
