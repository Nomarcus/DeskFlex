---
description: Bygg DeskFlex för Windows (installationsprogram + portabel exe)
---

1. Kör `npm install` om `node_modules` saknas.
2. Kör `npm run build:setup`. Det bygger `dist/DeskFlex.exe` och `dist/DeskFlex-Setup-<version>.exe`. Saknas NSIS skriver skriptet hur man installerar det (Windows: `winget install NSIS.NSIS`). Om Marcus bara vill ha exe-filen räcker `npm run build:win`, och om han ber om Mac eller Linux kör du `npm run release`.
3. Rapportera sökvägarna och filstorlekarna.
4. Säg om bygget blev signerat eller inte (det står på sista raden). Osignerat betyder att SmartScreen varnar första gången (*Mer information → Kör ändå*). Hänvisa till `PUBLICERA.md`.
