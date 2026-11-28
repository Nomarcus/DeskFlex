#!/usr/bin/env node
// Sätter versionen på alla tre ställen: package.json, desktop/neutralino.config.json och web/index.html.
//   npm run set-version -- 1.3.0
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const v = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(v || '')) { console.error('Användning: npm run set-version -- 1.3.0'); process.exit(1); }
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const edit = (rel, fn) => { const p = path.join(ROOT, rel); fs.writeFileSync(p, fn(fs.readFileSync(p, 'utf8'))); console.log('  ' + rel); };
const json = (s) => s.replace(/("version":\s*")[^"]+(")/, `$1${v}$2`);
edit('package.json', json);
edit('desktop/neutralino.config.json', json);
edit('web/index.html', (s) => s.replace(/const VERSION='[^']+'/, `const VERSION='${v}'`));
edit('web/sw.js', (s) => s.replace(/deskflex-v?[\w.]+(?=')/, `deskflex-${v}`));
execSync('npm install --package-lock-only --ignore-scripts --no-audit --no-fund', { cwd: ROOT, stdio: 'ignore' });
console.log('  package-lock.json');
console.log('Version ' + v);
