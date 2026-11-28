#!/usr/bin/env node
// Bygger skrivbordsappen (Neutralino) från web/index.html.
//   npm run build:win    ->  dist/DeskFlex.exe                     (Windows, en fil, ingen installation)
//   npm run build:setup  ->  + dist/DeskFlex-Setup-<version>.exe   (installationsprogram, kräver NSIS)
//   npm run build:all    ->  + dist/DeskFlex-mac-*, dist/DeskFlex-linux-x64
//   npm run release      ->  allt ovan
// Fungerar på Windows, macOS och Linux. Kräver Node 18+ och `npm install` (+ NSIS för --setup).
// Signerar exe-filerna om ett certifikat är konfigurerat, se scripts/sign.mjs.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { sign, signingConfigured } from './sign.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WEB = path.join(ROOT, 'web');
const DESK = path.join(ROOT, 'desktop');
const RES = path.join(DESK, 'resources');
const NM = path.join(ROOT, 'node_modules');
const OUT = path.join(ROOT, 'dist');
const ALL = process.argv.includes('--all');
const SETUP = process.argv.includes('--setup');

// Versionen finns på tre ställen. Ändra med: npm run set-version -- 1.3.0
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const cfgVersion = JSON.parse(fs.readFileSync(path.join(DESK, 'neutralino.config.json'), 'utf8')).version;
const appVersion = (fs.readFileSync(path.join(WEB, 'index.html'), 'utf8').match(/const VERSION='([^']+)'/) || [])[1];
if (cfgVersion !== VERSION || appVersion !== VERSION) {
  console.error(`Versionerna stämmer inte: package.json ${VERSION}, neutralino.config.json ${cfgVersion}, index.html ${appVersion}.\nKör: npm run set-version -- ${VERSION}`);
  process.exit(1);
}

const neu = (...args) => execFileSync(process.execPath, [path.join(NM, '@neutralinojs/neu/bin/neu.js'), ...args], { cwd: DESK, stdio: 'inherit' });
const cp = (a, b) => { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); };
const step = (t) => console.log('\n› ' + t);

if (!fs.existsSync(path.join(NM, '@neutralinojs/neu'))) {
  console.error('Kör "npm install" först.');
  process.exit(1);
}

// 1. Neutralino-binärer + klientbibliotek (hämtas bara första gången)
const VENDOR = path.join(DESK, 'vendor', 'neutralino.js');
if (!fs.existsSync(path.join(DESK, 'bin', 'neutralino-win_x64.exe')) || !fs.existsSync(VENDOR)) {
  step('Hämtar Neutralino-binärer (första gången)…');
  fs.mkdirSync(path.join(RES, 'js'), { recursive: true });
  neu('update');
  cp(path.join(RES, 'js', 'neutralino.js'), VENDOR);
}

// 2. Resurser som bäddas in i exe-filen
step('Förbereder resurser…');
fs.rmSync(RES, { recursive: true, force: true });
cp(VENDOR, path.join(RES, 'js', 'neutralino.js'));
cp(path.join(NM, 'three/build/three.min.js'), path.join(RES, 'js', 'three.min.js'));
cp(path.join(DESK, 'desktop.js'), path.join(RES, 'js', 'desktop.js'));
cp(path.join(DESK, 'icons', 'app.png'), path.join(RES, 'icons', 'app.png'));
cp(path.join(DESK, 'icons', 'tray.png'), path.join(RES, 'icons', 'tray.png'));
cp(path.join(NM, '@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2'), path.join(RES, 'fonts', 'archivo.woff2'));
cp(path.join(NM, '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2'), path.join(RES, 'fonts', 'plex-400.woff2'));
cp(path.join(NM, '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff2'), path.join(RES, 'fonts', 'plex-600.woff2'));
fs.writeFileSync(path.join(RES, 'fonts', 'fonts.css'),
  '@font-face{font-family:"Archivo";font-style:normal;font-weight:100 900;font-stretch:62% 125%;src:url(archivo.woff2) format("woff2-variations"),url(archivo.woff2) format("woff2")}\n' +
  '@font-face{font-family:"IBM Plex Mono";font-style:normal;font-weight:400;src:url(plex-400.woff2) format("woff2")}\n' +
  '@font-face{font-family:"IBM Plex Mono";font-style:normal;font-weight:600;src:url(plex-600.woff2) format("woff2")}\n');

// index.html: offline-typsnitt, lokala ikoner och skrivbordsskalet före appskriptet
let html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
html = html
  .replace(/<link rel="preconnect"[^>]*>\n?/g, '')
  .replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="fonts/fonts.css">')
  .replace('<link rel="manifest" href="manifest.webmanifest">\n', '')
  .replace('<link rel="icon" href="icon.svg" type="image/svg+xml">', '<link rel="icon" href="icons/app.png">')
  .replace('<link rel="apple-touch-icon" href="icon-192.png">\n', '');
const marker = '<script>\n(()=>{';
if (html.split(marker).length !== 2) throw new Error('Hittar inte appskriptets början i web/index.html');
html = html.replace(marker, '<script src="js/neutralino.js"></script>\n<script src="js/desktop.js"></script>\n' + marker);
fs.writeFileSync(path.join(RES, 'index.html'), html);

// 3. Bygg (resurserna bäddas in, en fil per plattform)
step('Bygger…');
fs.rmSync(path.join(DESK, 'dist'), { recursive: true, force: true });
neu('build', '--release', '--embed-resources');

// 4. Kopiera ut till dist/
const built = path.join(DESK, 'dist', 'deskflex');
fs.mkdirSync(OUT, { recursive: true });
const EXE = path.join(OUT, 'DeskFlex.exe');
cp(path.join(built, 'deskflex-win_x64.exe'), EXE);
if (signingConfigured()) { step('Signerar DeskFlex.exe…'); sign(EXE); }
const made = ['dist/DeskFlex.exe'];
if (ALL) {
  for (const [from, to] of [['deskflex-mac_arm64', 'DeskFlex-mac-arm64'], ['deskflex-mac_x64', 'DeskFlex-mac-x64'], ['deskflex-linux_x64', 'DeskFlex-linux-x64']]) {
    cp(path.join(built, from), path.join(OUT, to));
    fs.chmodSync(path.join(OUT, to), 0o755);
    made.push('dist/' + to);
  }
}
// 5. Installationsprogram (NSIS)
if (SETUP) {
  step('Bygger installationsprogrammet…');
  const makensis = [
    process.env.MAKENSIS,
    'C:\\Program Files (x86)\\NSIS\\makensis.exe',
    'C:\\Program Files\\NSIS\\makensis.exe',
  ].find((p) => p && fs.existsSync(p)) || 'makensis';
  const ico = path.join(DESK, '.tmp', 'app.ico');
  const png2icons = createRequire(import.meta.url)('png2icons');
  fs.mkdirSync(path.dirname(ico), { recursive: true });
  fs.writeFileSync(ico, png2icons.createICO(fs.readFileSync(path.join(DESK, 'icons', 'app.png')), png2icons.BICUBIC, 0, true, true));
  const setup = path.join(OUT, `DeskFlex-Setup-${VERSION}.exe`);
  const defs = [`-DVERSION=${VERSION}`, `-DEXE=${EXE}`, `-DICON=${ico}`, `-DOUTFILE=${setup}`];
  if (signingConfigured()) defs.push(`-DSIGNCMD="${process.execPath}" "${path.join(ROOT, 'scripts', 'sign.mjs')}" "%1"`);
  try {
    execFileSync(makensis, ['-V2', '-INPUTCHARSET', 'UTF8', ...defs, path.join(ROOT, 'installer', 'deskflex.nsi')], { stdio: 'inherit' });
  } catch (e) {
    if (e.code === 'ENOENT') {
      console.error('\nHittar inte NSIS (makensis). Installera det:\n  Windows: winget install NSIS.NSIS\n  macOS:   brew install makensis\n  Linux:   sudo apt install nsis');
      process.exit(1);
    }
    throw e;
  }
  made.push(`dist/DeskFlex-Setup-${VERSION}.exe`);
}

console.log('\n✓ Klart (v' + VERSION + (signingConfigured() ? ', signerad' : ', osignerad') + '): ' + made.join(', '));
