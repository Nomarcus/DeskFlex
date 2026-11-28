#!/usr/bin/env node
// Signs a Windows .exe with a code-signing certificate (Authenticode).
//   node scripts/sign.mjs <file.exe>
//
// Does nothing (exit 0) unless signing is configured, so unsigned builds keep working.
//
// A) Any signing tool (cloud signing from SSL.com, Certum, DigiCert, Azure Trusted Signing …):
//   DESKFLEX_SIGN_CMD       command to run, %1 is replaced by the quoted file path, e.g.
//                           signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 /a %1
//
// B) A .pfx file (older certificates, or your own for testing):
//   DESKFLEX_PFX            path to the .pfx file            (or)
//   DESKFLEX_PFX_BASE64     the .pfx as base64 (handy for GitHub secrets)
//   DESKFLEX_PFX_PASSWORD   its password
//   DESKFLEX_TIMESTAMP      timestamp server (default http://timestamp.digicert.com, "none" to skip)
//
// Uses signtool.exe on Windows if it is on PATH, otherwise osslsigncode (Linux/macOS/CI).
import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function signingConfigured() {
  return !!(process.env.DESKFLEX_SIGN_CMD || process.env.DESKFLEX_PFX || process.env.DESKFLEX_PFX_BASE64);
}

function has(cmd) {
  try { execFileSync(process.platform === 'win32' ? 'where' : 'which', [cmd], { stdio: 'ignore' }); return true; } catch { return false; }
}

export function sign(file) {
  if (!signingConfigured()) return false;
  if (process.env.DESKFLEX_SIGN_CMD) {
    execSync(process.env.DESKFLEX_SIGN_CMD.split('%1').join(JSON.stringify(file)), { stdio: 'inherit' });
    return true;
  }
  let pfx = process.env.DESKFLEX_PFX;
  let tmp = null;
  if (!pfx) {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dfsign-'));
    pfx = path.join(tmp, 'cert.pfx');
    fs.writeFileSync(pfx, Buffer.from(process.env.DESKFLEX_PFX_BASE64, 'base64'));
  }
  const pass = process.env.DESKFLEX_PFX_PASSWORD || '';
  const ts = process.env.DESKFLEX_TIMESTAMP || 'http://timestamp.digicert.com';
  try {
    if (process.platform === 'win32' && has('signtool')) {
      const args = ['sign', '/f', pfx, '/p', pass, '/fd', 'SHA256', '/d', 'DeskFlex'];
      if (ts !== 'none') args.push('/tr', ts, '/td', 'SHA256');
      execFileSync('signtool', [...args, file], { stdio: 'inherit' });
    } else if (has('osslsigncode')) {
      const out = file + '.signed';
      const args = ['sign', '-pkcs12', pfx, '-pass', pass, '-h', 'sha256', '-n', 'DeskFlex'];
      if (ts !== 'none') args.push('-ts', ts);
      execFileSync('osslsigncode', [...args, '-in', file, '-out', out], { stdio: ['ignore', 'ignore', 'inherit'] });
      fs.renameSync(out, file);
    } else {
      throw new Error('Hittar varken signtool eller osslsigncode för att signera.');
    }
  } finally {
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
  }
  return true;
}

// CLI use (also called by NSIS for the setup and the uninstaller)
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) { console.error('Användning: node scripts/sign.mjs <fil.exe>'); process.exit(1); }
  if (sign(file)) console.log('Signerad: ' + path.basename(file));
}
