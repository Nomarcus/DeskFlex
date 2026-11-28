#!/usr/bin/env node
// Bygger skrivbordsappen (Neutralino) från web/index.html.
//   npm run build:win   ->  dist/DeskFlex.exe            (Windows, en enda fil)
//   npm run build:all   ->  + dist/DeskFlex-mac-*, dist/DeskFlex-linux-x64
// Fungerar på Windows, macOS och Linux. Kräver bara Node 18+ och `npm install`.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WEB = path.join(ROOT, 'web');
const DESK = path.join(ROOT, 'desktop');
const RES = path.join(DESK, 'resources');
const NM = path.join(ROOT, 'node_modules');
const OUT = path.join(ROOT, 'dist');
const ALL = process.argv.includes('--all');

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
cp(path.join(built, 'deskflex-win_x64.exe'), path.join(OUT, 'DeskFlex.exe'));
const made = ['dist/DeskFlex.exe'];
if (ALL) {
  for (const [from, to] of [['deskflex-mac_arm64', 'DeskFlex-mac-arm64'], ['deskflex-mac_x64', 'DeskFlex-mac-x64'], ['deskflex-linux_x64', 'DeskFlex-linux-x64']]) {
    cp(path.join(built, from), path.join(OUT, to));
    fs.chmodSync(path.join(OUT, to), 0o755);
    made.push('dist/' + to);
  }
}
console.log('\n✓ Klart: ' + made.join(', '));
