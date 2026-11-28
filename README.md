# DeskFlex – med Flex

Pausappen från **MPAI**. Flex säger till när det är dags att resa sig och visar tre korta övningar i 2D och 3D. Allt körs lokalt och ingen data lämnar datorn.

## Testa och ladda ner

- **Webbversionen:** https://nomarcus.github.io/DeskFlex/
- **Windows (installationsprogram):** https://github.com/Nomarcus/DeskFlex/releases/latest/download/DeskFlex-Setup.exe
- **Windows (portabel exe):** https://github.com/Nomarcus/DeskFlex/releases/latest/download/DeskFlex.exe
- **Alla filer och versioner:** https://github.com/Nomarcus/DeskFlex/releases

Releasen innehåller:

- `DeskFlex-Setup-x.y.z.exe`: rekommenderas. Installerar för din användare utan adminrättigheter, lägger DeskFlex i Start-menyn och kan avinstalleras under *Inställningar → Appar*.
- `DeskFlex.exe`: portabel version, en fil som startas direkt utan installation.

Första gången visar Flex en välkomstskärm. Där väljer du hur ofta du vill bli påmind (var 20–60:e minut, eller 1–3 gånger per dag på fasta tider) och om appen ska starta med Windows. Sedan ligger DeskFlex i systemfältet vid klockan. När det är dags tittar Flex diskret fram i hörnet av skärmen (Open / Snooze). Under samtal och möten väntar han. Appen finns på svenska och engelska och följer datorns språk. Det går att byta med EN/SV. Är huvudet fullt finns **Rensa huvudet**: en omstart på 90 sekunder, som en dator (stäng av, rensa cachen, starta om, fulladdad). Behöver du energi finns **Puls**: två minuters tabata light (4 rörelser, 20 sekunder arbete och 10 sekunder vila), i lagom tempo så att man inte blir svettig. Bland övningarna finns ögonvila där man blundar eller tittar ut genom fönstret, och ett pip säger till när det är dags att titta tillbaka.

## Utveckla

```bash
cd DeskFlex
npm install
claude
```

Prova till exempel:
- `/ny-ovning Hip circles, standing, for the lower back`
- `/bygg-exe`
- "Gör Flex hårtofs större"

## Kommandon

| | |
|---|---|
| `npm run dev` | Webbversionen på http://localhost:5173 |
| `npm run build:win` | `dist/DeskFlex.exe` |
| `npm run build:setup` | + `dist/DeskFlex-Setup-<version>.exe` (kräver [NSIS](https://nsis.sourceforge.io): `winget install NSIS.NSIS`) |
| `npm run release` | Allt, även Mac och Linux |
| `npm run set-version -- 1.3.0` | Ny version överallt |

Hur man släpper en ny version och signerar exe-filen står i [`PUBLICERA.md`](PUBLICERA.md). Arkitekturen, övningsformatet och designreglerna finns i [`CLAUDE.md`](CLAUDE.md).

## Kontakt

Frågor, idéer eller buggar: **marcus.mpai@gmail.com** (MPAI – Marcus Petersson AI). Adressen finns också under fliken *Om* i appen.
