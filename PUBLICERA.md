# Publicera DeskFlex för Windows

## 1. Släpp en ny version

```bash
npm run set-version -- 1.3.0
git commit -am "DeskFlex 1.3.0"
git push
```

GitHub Actions (`.github/workflows/release.yml`) ser att versionen är ny, skapar taggen `v1.3.0` och publicerar en release med:

| Fil | Till vem |
|---|---|
| `DeskFlex-Setup-1.3.0.exe` | Alla. Installerar per användare utan admin, och syns i Start-menyn och under *Appar*. Tyst installation: `/S` |
| `DeskFlex.exe` | Den som vill köra appen utan att installera |
| `DeskFlex-mac-*`, `DeskFlex-linux-x64` | Mac och Linux |
| `DeskFlex-Setup.exe` | Samma installationsprogram utan versionsnummer, för den fasta länken `releases/latest/download/DeskFlex-Setup.exe` |
| `SHA256SUMS.txt` | Kontrollsummor |

Pushar du utan ny version byggs allt ändå, och filerna sparas som en artefakt på körningen. Webbversionen på https://nomarcus.github.io/DeskFlex/ uppdateras vid varje push till `main`.

## 2. Testa på en riktig Windows-dator innan du delar länken

- [ ] Installationsprogrammet startar och installerar utan att fråga efter adminrättigheter.
- [ ] Välkomstskärmen visas. "Got it" startar nedräkningen.
- [ ] Flex ligger i systemfältet. Menyn visar "Next break at …".
- [ ] När man stänger fönstret göms det bara, och en avisering säger att appen fortfarande körs.
- [ ] Startar man appen en gång till visas fönstret igen. Det får inte bli två ikoner i systemfältet.
- [ ] Sätt intervallet till 20 min och jobba i ett annat fönster. Flex ska titta fram nere till höger utan att ta fokus (du kan fortsätta skriva), och han ska inte synas i aktivitetsfältet.
- [ ] **Snooze** stänger rutan. **Open** öppnar pausen, och fönstret göms igen efter "Back to work".
- [ ] Under ett Teams-samtal ska Flex inte visa sig. Efter samtalet kommer han inom 2 minuter.
- [ ] "2×/day" ger pauser kl. 11:00 och 14:00 (med arbetstid 08–17).
- [ ] "Start with Windows": logga ut och in igen. Appen ska starta dold i systemfältet.
- [ ] Avinstallera under *Inställningar → Appar*. Autostarten ska försvinna.

## 3. Signera (tar bort SmartScreen-varningen)

En osignerad exe ger varningen *"Windows skyddade datorn"*, och användaren måste klicka på *Mer information → Kör ändå*. För att bli av med den behövs ett kodsigneringscertifikat.

**Så funkar det idag:** sedan juni 2023 lämnas certifikat inte ut som lösa .pfx-filer. Nyckeln ligger i en USB-token eller i en molntjänst. Välj en tjänst med molnsignering, så att GitHub Actions kan signera automatiskt:

- **Azure Trusted Signing** (Microsoft). Billigast och integrerat med `signtool`, men kräver verifiering av företaget.
- **OV-certifikat med molnsignering**, till exempel SSL.com eSigner, Certum SimplySign eller DigiCert KeyLocker.

Koppla in leverantörens verktyg via miljövariabeln `DESKFLEX_SIGN_CMD`. `%1` byts ut mot filen:

```bash
DESKFLEX_SIGN_CMD='signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 /dlib … /dmdf … %1' npm run build:setup
```

Har du en .pfx (ett äldre certifikat, eller ett eget för test) räcker det att sätta `DESKFLEX_PFX_BASE64` och `DESKFLEX_PFX_PASSWORD` som *secrets* på GitHub. Bygget signerar då `DeskFlex.exe`, installationsprogrammet och avinstallationsprogrammet. Sista raden i byggloggen säger om bygget blev signerat eller osignerat.

Även signerade filer kan få en varning de första veckorna, tills Microsoft har sett tillräckligt många nedladdningar.

## 4. Fler sätt att sprida appen (valfritt)

- **winget**: när releasen finns ute, kör `wingetcreate new <länk till DeskFlex-Setup-x.y.z.exe>`. Installationstypen är `nullsoft`. Sedan kan man installera med `winget install MPAI.DeskFlex`.
- **Microsoft Store**: tar emot vanliga installationsprogram (.exe) om de är signerade och kan installeras tyst (`/S` fungerar).
- **Företag** (Intune eller GPO): `DeskFlex-Setup-x.y.z.exe /S`, avinstallation med `"%LOCALAPPDATA%\Programs\DeskFlex\Uninstall DeskFlex.exe" /S`.
