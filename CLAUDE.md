# DeskFlex – med Flex

Pausapp för kontorsarbetare. Var 20–90:e minut säger maskoten **Flex** till att man ska resa sig, och sedan visar han tre korta övningar i helskärm. Produkten ägs av **MPAI – Marcus Petersson AI** och distribueras främst som Windows-app (installationsprogram + portabel exe).

- Svara på **svenska**.
- **Appen finns på engelska och svenska.** Varje ny eller ändrad text ska finnas på BÅDA språken, alltid:
  - Gränssnittstexter ligger i ordboken `L = {en:{…}, sv:{…}}` högst upp i skriptet. Använd `t('nyckel', {platshållare})` i JS och `data-t="nyckel"` i statisk HTML.
  - Övningar har sin svenska text i fältet `sv: ['Namn', ['steg 1','steg 2','steg 3']]` direkt i `EX`-posten.
  - Systemfältet (`desktop.js`) hämtar texterna via `window.DF.t`. Installationsprogrammet har `LangString` för båda språken.
  - Språket är `S.lang` (`auto`/`en`/`sv`). `auto` följer datorns språk. EN/SV-knappen sitter i sidhuvudet och på välkomstskärmen, och ett byte laddar om sidan.
- Marcus är systemutvecklare. Var konkret och visa hellre än att förklara.
- Kontakt i appen (fliken Om/About, `CONTACT`), i README och i Windows "Appar": **marcus.mpai@gmail.com**.

## Struktur

```
web/index.html          Hela appen i en fil: HTML, CSS och JS. Det här redigerar man.
web/sw.js, manifest     PWA (offline och "installera som app" i webbläsaren)
desktop/desktop.js      Skrivbordsskalet: systemfält, popup vid paus, autostart, lagring
desktop/neutralino.config.json   Fönster, exe-metadata (MPAI) och ikon
desktop/icons/          app.png (exe- och fönsterikon), tray.png
installer/deskflex.nsi  Windows-installationsprogrammet (NSIS, per användare, ingen admin)
scripts/build-desktop.mjs        Bygger exe, installationsprogram och Mac/Linux från web/index.html
scripts/sign.mjs        Kodsignering (gör inget om inget certifikat är satt)
scripts/set-version.mjs Sätter versionen på alla ställen
.github/workflows/release.yml    CI: bygger allt, och publicerar en release när versionen är ny
PUBLICERA.md            Hur man släpper en ny version och signerar
index.html, .nojekyll   GitHub Pages (main, root) → skickar vidare till web/
```

## Git

- Allt läggs direkt på **`main`**. Marcus vill inte ha grenar eller PR:er.
- Webbversionen publiceras automatiskt på https://nomarcus.github.io/DeskFlex/ när `main` pushas.
- Ny Windows-release: `npm run set-version -- x.y.z`, commit och push till `main`. GitHub Actions ser det nya versionsnumret, skapar taggen `vx.y.z` och publicerar på https://github.com/Nomarcus/DeskFlex/releases/latest. Utan ny version byggs bara artefakter.

## Kommandon

| | |
|---|---|
| `npm install` | En gång |
| `npm run dev` | Kör webbversionen på http://localhost:5173 |
| `npm run build:win` | Bygger `dist/DeskFlex.exe` (en fil, ingen installation) |
| `npm run build:setup` | + `dist/DeskFlex-Setup-<version>.exe` (kräver NSIS) |
| `npm run build:all` | Bygger även för Mac och Linux |
| `npm run release` | Allt ovan |
| `npm run set-version -- 1.3.0` | Ny version i package.json, neutralino.config.json, index.html och sw.js |

Första bygget hämtar Neutralino-binärer (~20 MB) till `desktop/bin/`. Bygget stoppar om versionerna inte stämmer överens.

## Designregler (bryt inte dessa)

- **Stil:** säkerhetskort, som i flygplan, eller en kontorsmanual. Papper `--card`, bläck `--ink` och **en** signalfärg `--hi` (#ff5a1f). Typsnitten är Archivo (kondenserad, `font-stretch:62%`) och IBM Plex Mono för etiketter.
- **Inget AI-standardutseende:** inga emojis, inga färgövergångar, inga rundade "SaaS-kort" och ingen onödig text.
- **Startsidan får plats på EN skärm utan skroll** (1440×900, 1280×720, 390×844, 375×667). Status och START BREAK ligger alltid högst upp.
- **Övningsvyn är helskärm.** Figuren fyller ca 2/3 av ytan och texten står bredvid (under på mobil).
- **Orange = den kroppsdel som jobbar**, streckad kontur = startläget och orange pilar = rörelsen.
- **Man ska fatta direkt.** Första starten visar en välkomstskärm (`showWelcome()`, sparas som `df_welcomed`) med Flex i 3D (`WAVE3`, kontorsstolen bredvid, kameran sveper in; 2D är bara reserv). Flex pratbubbla på startsidan säger alltid vad som händer härnäst. Skriv korta, konkreta texter på engelska.
- **Flikar:** Timer, Exercises/Övningar och About/Om (version, integritet, kontakt, språk, "visa välkomstskärmen igen").
- När en helskärmsvy är öppen är sidan bakom `inert` och fokus tas bort. Annars klickar Enter på "Start break" igen.
- **Tangentbord i helskärmsvyerna:** knappen med `data-enter` = Enter, `data-esc` = Esc och `data-space` = mellanslag. Ge nya vyer samma attribut.

## Flex (maskoten)

Tecknad men naturligt proportionerad gubbe: huvudet sitter fritt ovanför axlarna (2D skala 1.08, 23 px ovanför nacken; 3D skala 1.16), sluttande axlar, långa ben (2D lår 38, smalben 37), en lockig hårtofs, mörka ovala ögon med glans, ögonbryn, liten näsa och ett öppet leende. **Inga rosa kinder.** Runda vantar och stora skor.

- I 3D ligger ansiktsdetaljerna exakt på huvudets sfär (`onS()`/`face()` i `rig()`), så att inget sjunker in eller svävar.
- När `hi` innehåller `eyes` öppnas ögonen: vitt öga med orange iris, så att blickriktningen syns.
- Rutnätsväggen i 3D står långt bak (z −4.5) och är svag, så att den inte stör figuren.

Han ritas på två sätt:

- **2D (SVG)**: `makeFig()` med `frontGeo()` för framifrån och `sideGeo()` för från sidan. Används i övningskorten och som reserv.
- **3D (three.js r128)**: `r3()` → `rig()` med toon-shading och svarta konturer (inverted hull). Används i övningsvyn och snurrar på startsidan.

## Övningar – så fungerar datan

Varje övning finns på **två** ställen. Lägg till på båda:

1. **`EX`-listan (2D + texter)**
   `{id, name, area, seated|view:'side', frame, hi, secs, seg, keys, arrows, steps, sv, away}`
   - `sv`: svenskt namn och svenska steg (obligatoriskt).
   - `pulse: 1` (området `Pulse`): rörelse för "tabata light". `secs` = arbetstid (20 s). Följer två pulsövningar på varandra visas en vila på 10 s (`showRest()`) med nästa rörelse. Tick vid 3-2-1, låg ton = vila, pip = kör. Tempot ska vara lagom, så att man kan prata och inte blir svettig.
   - `away: 1`: användaren tittar inte på skärmen (blundar, tittar ut genom fönstret …). När tiden är slut hörs två tydliga pip, även om Ljud är av. Övningsvyn visar en ruta med "Ett pip säger till när du ska titta tillbaka", och stegen ska också säga det.
   - `area`: Neck | Shoulders | Back | Arms | Legs | Pulse | Reset | Eyes | Breath
   - `frame`: `head` | `upper` | `full` (kamerazoom)
   - `hi`: delar som blir orange: `neck` `shoulders` `arms` `torso` `legs` `eyes`
   - `seg`: sekunder per nyckelbild. `keys` interpoleras i en loop.
   - **2D framifrån**: `tilt` (huvudlutning, grader, − = vänster), `turn` (−1..1), `nod` (+ = ner), `sh` (axlar upp, px), `lean` (sidböj, − = vänster), `la/ra` (arm från hängande, 90 = rakt ut, 180 = upp, − = över kroppen), `lb/rb` (armbåge), `ll/rl` (ben ut), `lk/rk` (knä), `lt/rt` (lårlängd, 0.3 = sittande, 0.35 = knä mot betraktaren), `ls/rs` (smalbenslängd), `rise` (px upp), `ex/ey` (blick −1..1), `shut` (1 = blundar; orange ögonlock när `hi` har `eyes`)
   - **2D från sidan** (tittar åt höger): `nod`, `tuck` (px bakåt), `lean` (+ framåt), `a` (axel, 90 = rakt fram, − = bakåt), `b` (armbåge), `w` (handled, + = fingrar upp), `kx` (smalben från lodrätt, 84 = rakt fram), `th` (lårlyft), `ft` (fot, + = tår upp)
   - **2D-pilar** (figurkoordinater: höft ≈ 100,118, nacke 100,74, huvud ≈ 100,57; vinklar 0 = höger, 90 = ner): `{t:'arc',c,r,a:[från,till],both}`, `{t:'ell',c,rx,ry,a}`, `{t:'line',p:[x1,y1,x2,y2],both}`

2. **`EX3[id]` (3D)**: `{keys, cam, arr}`
   - **3D-parametrar**: `hX` (nick, + = ner), `hY` (vrid), `hZ` (lutning, + = vänster), `tuck` (m), `sX` (+ framåt), `sY` (vrid bål), `sZ` (sidböj, + = vänster), `sh`/`shZ` (m), `laZ/raZ` (arm ut åt sidan, 90 = vågrät, 170 = upp, − = över kroppen), `laX/raX` (från hängande: + = framåt. När armen pekar uppåt: + = bakåt), `leX/reX` (armbåge), `leZ/reZ` (armbåge i armens plan), `lw/rw` (handled), `ltX/rtX` (lår fram), `ltZ/rtZ` (lår ut), `lkX/rkX` (knä), `lft/rft` (fot, + = tår upp), `rise` (tåhävning), `ex/ey`, `shut` (1 = blundar)
   - `SEAT3` och `UP0` är färdiga baslägen.
   - `cam`: `{t: ankare, d: avstånd i m, az: grader (0 = framifrån, ≈ −70 = från sidan så att Flex tittar åt höger som i 2D), el, o:[x,y,z]}`
   - Ankare: `head neck chest pelvis body knees lSh rSh lEl rEl lHand rHand lKnee rKnee lHeel rHeel`
   - `arr`: `{t:'arc', c: ankare, o, ax:'x'|'y'|'z', r, a:[från,till], both, at: nyckelindex}`. För `ax`: x → 0 = fram, 90 = upp; y → 0 = höger, 90 = fram; z → 0 = höger, 90 = upp. `{t:'line', c, o1, o2, both, at}`
   - **Svåra armställningar** (t.ex. händerna mot varandra): räkna fram vinklarna numeriskt. Överarmen = `Rx(−aX)·Rz(∓aZ)`, underarmen = `Rx(−eX)·Rz(∓eZ)` i överarmens ram. Längder: överarm 0.28, underarm 0.25, axel (±0.178, 0.418, 0) i bålens ram.

**Rensa huvudet (Reset):** `startReset()` kör alltid samma fyra steg i ordningen `RESET` (90 s), som en dator som startas om: Stänger av (dubbelsuck, blundar, pip) → Rensar cachen (skaka loss) → Startar om (stor sträckning) → Fulladdad (stå stadigt, bestäm EN nästa sak). Övningarna har `reset: 1`. Bandet visar fasen (`rsPhase`) och ett batteri med 1–4 fyllda celler, och slutskärmen stämplar "100%". Passet startas med knappen Rensa/Clear head på startsidan, på pausskärmen och i systemfältet. Det är ett fast ritual, så det behöver inte 7 varianter.

**Pulspass:** `startPulse()` tar 4 olika Pulse-rörelser (`pickPulse()`), alltså ungefär 2 minuter. Det startas med knappen Puls/Pulse på startsidan, med "Puls i stället" på pausskärmen och med "Pulspaus" i systemfältet. Vanliga pauser (`pickRoutine`) tar inte med Pulse.

`pickRoutine()` slumpar 3 olika områden (ibland byts det sista mot Breath) och tar i första hand övningar som inte finns bland de 24 senaste (`df_recent`, `fresh()`, `remember()`). Fler övningar per område ger alltså mer variation. Sikta på minst 7 per område.

## Timern – regler som är lätta att bryta

- Datum är **lokala** (`dayKey()`), inte UTC.
- Appen poppar **aldrig** upp en paus direkt vid start eller efter viloläge. Ligger `nextAt` i det förflutna, eller har det gått mer än 5 minuter mellan två tick, startar ett nytt intervall.
- Arbetstiderna (`whStart`/`whEnd`, mån–fre) styr både timern och tidkortets kolumner.
- Två sorters schema: var `S.interval` minut (`S.perDay = 0`), eller `S.perDay` = 1–3 pauser per dag på fasta tider utspridda över arbetsdagen (`daySlots()`). 08–17 ger 1× = 14:00 och 2× = 11:00 + 14:00. `schedule()` utan argument väljer rätt, och `schedule(10)` skjuter upp 10 minuter.
- Efter start eller viloläge körs `resync()`. En fast tid som missats med mindre än en timme kommer tillbaka om 5 minuter.

## Skrivbordsappen (Neutralino)

`desktop.js` laddas före appskriptet och kopplar in sig via de här krokarna i `web/index.html`:
`window.DF` (start/toggle/paused/status/toast), `DF_DESKTOP`, `DF_NOTIFY`, `DF_SHOW` (visa, maximera, överst), `DF_DONE` (pausen stängd: göm fönstret igen om det var gömt), `DF_AUTOSTART` (get/set, bara Windows), `DF_PERSIST` (backup av inställningar), `DF_THREE_URL` (lokal three.js), `DF_NO_SW`.

- **Flex tittar fram (peek):** när det är dags och DeskFlex inte är aktivt fönster startar `DF_PEEK()` en andra process av samma exe med `--url=/index.html#peek` och `--window-*` (400×140, kantlös, inte i aktivitetsfältet, alltid överst, nere till höger). Den tar inte fokus. Svaret (`open`/`snooze`/`skip`) skrivs till storage-nyckeln `peekAction`, och huvudprocessen läser den när peek-processen avslutas (`spawnedProcess`). `index.html` i peek-läge visar bara `peekMode()`.
- **Stör inte i möten:** används mikrofonen (Windows `CapabilityAccessManager\ConsentStore\microphone`, `LastUsedTimeStop = 0`) visas ingenting. Appen kollar igen efter 2 minuter.
- Peek-processen måste ha `--window-use-saved-state=false` och egna min-mått. Annars tar den huvudfönstrets sparade storlek.
- Stänger man fönstret göms det bara, och appen ligger kvar i systemfältet. Menyn visar status ("Next break at 14:35") och Open / Start a break now / Pause / Quit.
- **En instans:** startar man appen igen visas den som redan körs, och den nya avslutas (hjärtslag i Neutralino storage).
- Backupen av inställningarna (`DF_PERSIST`) skrivs direkt med en tidsstämpel (`df_t`). Vid start vinner den nyaste kopian av localStorage och backupen, och backupen skrivs inte förrän `restore()` har kört.
- Hörnrutan får språket via adressen (`#peek-sv`).
- `DF_HIDDEN` sätts när fönstret göms i systemfältet. Då pausar 2D- och 3D-animationerna (`idle()`), så att appen inte drar ström i bakgrunden.
- `DF_OPEN(url)` öppnar mailto- och webblänkar i systemets standardprogram (`os.open`).
- Data (storage, WebView-data) ligger i användarens app-datamapp (`dataLocation`/`storageLocation: "system"`), aldrig bredvid exe-filen. Loggning är avstängd.
- "Start with Windows" väljs på välkomstskärmen och i inställningarna. Det skrivs till `HKCU\…\Run` med `--hidden` och kräver inga adminrättigheter. Avinstallationen tar bort det.
- `nativeAllowList` är så snäv som möjligt. Lägg bara till de API:er som faktiskt används.
- Osignerad exe ger en SmartScreen-varning. Se `PUBLICERA.md` för hur man signerar.

## Innan du säger att något är klart

- Ingen skroll på startsidan i storlekarna ovan.
- Nya eller ändrade övningar ser rätt ut i **både** 2D och 3D. Ta helst skärmdumpar med Playwright, och kolla särskilt riktningar och tecken.
- Inga fel i konsolen.
- Ändrar du `desktop.js`, konfigurationen eller installationsprogrammet ska du köra `npm run release` och se att allt byggs. Linux-exen kan startas i Xvfb för att testa skalet. `--test-peek` utlöser en paus direkt via peek-vägen, och med `xwininfo` och `xdotool` kan du se och klicka i fönstren.
