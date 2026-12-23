// T739 (ADR-0412): prepares the universe of the proof of the stations in the browser: the one of the trains (lab/banco/treno/prepara.mjs: the
// hills of the seed 42, the railway with its service, the motor car and the carriage of the tests), with the names of three lines in its
// reserve, so the signs and the boards of the platforms have one. No call to a model.
//
//   node lab/banco/stazioni/prepara.mjs <cartella dell'universo da creare> [--partita single|multiplayer]
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const [dir, ...rest] = process.argv.slice(2);
execFileSync(process.execPath, [path.join(here, '../treno/prepara.mjs'), ...(dir ? [dir] : []), ...rest], { stdio: 'inherit' });
const file = path.join(dir, 'world/names.json');
const read = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { names: [] };
read.names = [...(read.names ?? []), ...['Linea dei Mirti', 'Linea del Guado', 'Linea delle Cave'].map((name) => ({ name, kind: 'line' }))];
writeFileSync(file, JSON.stringify(read, null, 2) + '\n');
const git = (...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=prova', '-c', 'user.email=prova@localhost', ...a], { stdio: ['ignore', 'pipe', 'pipe'] });
git('add', '-A');
git('commit', '-q', '-m', 'la prova delle stazioni (T739): i nomi delle linee');
