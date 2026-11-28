# DeskFlex – med Blip

Pausapp för kontorsarbetare. Var 20–90:e minut säger maskoten **Blip** till att man ska resa sig, och sedan visar han tre korta övningar i helskärm. Produkten ägs av **MPAI – Marcus Petersson AI**.

- Svara på **svenska**. Appens gränssnitt är på **engelska**.
- Marcus är systemutvecklare. Var konkret och visa hellre än att förklara.

## Struktur

```
web/index.html          Hela appen i en fil: HTML, CSS och JS. Det här redigerar man.
web/sw.js, manifest     PWA (offline och "installera som app" i webbläsaren)
desktop/desktop.js      Skrivbordsskalet: systemfält, popup vid paus, autostart, lagring
desktop/neutralino.config.json   Fönster, exe-metadata (MPAI) och ikon
desktop/icons/          app.png (exe- och fönsterikon), tray.png
scripts/build-desktop.mjs        Bygger dist/DeskFlex.exe från web/index.html
```

## Kommandon

| | |
|---|---|
| `npm install` | En gång |
| `npm run dev` | Kör webbversionen på http://localhost:5173 |
| `npm run build:win` | Bygger `dist/DeskFlex.exe` (en fil, ingen installation) |
| `npm run build:all` | Bygger även för Mac och Linux |

Första bygget hämtar Neutralino-binärer (~20 MB) till `desktop/bin/`.

## Designregler (bryt inte dessa)

- **Stil:** säkerhetskort, som i flygplan, eller en kontorsmanual. Papper `--card`, bläck `--ink` och **en** signalfärg `--hi` (#ff5a1f). Typsnitten är Archivo (kondenserad, `font-stretch:62%`) och IBM Plex Mono för etiketter.
- **Inget AI-standardutseende:** inga emojis, inga färgövergångar, inga rundade "SaaS-kort" och ingen onödig text.
- **Startsidan får plats på EN skärm utan skroll** (1440×900, 1280×720, 390×844, 375×667). Status och START BREAK ligger alltid högst upp.
- **Övningsvyn är helskärm.** Figuren fyller ca 2/3 av ytan och texten står bredvid (under på mobil).
- **Orange = den kroppsdel som jobbar**, streckad kontur = startläget och orange pilar = rörelsen.

## Blip (maskoten)

Tecknad gubbe med stort huvud (2D skala 1.24, 3D 1.28), en lockig hårtofs, stora ögon med glans, rosa kinder (`--cheek`), runda vantar och stora skor. Han ritas på två sätt:

- **2D (SVG)**: `makeFig()` med `frontGeo()` för framifrån och `sideGeo()` för från sidan. Används i övningskorten och som reserv.
- **3D (three.js r128)**: `r3()` → `rig()` med toon-shading och svarta konturer (inverted hull). Används i övningsvyn och snurrar på startsidan.

## Övningar – så fungerar datan

Varje övning finns på **två** ställen. Lägg till på båda:

1. **`EX`-listan (2D + texter)**
   `{id, name, area, seated|view:'side', frame, hi, secs, seg, keys, arrows, steps}`
   - `area`: Neck | Shoulders | Back | Arms | Legs | Eyes | Breath
   - `frame`: `head` | `upper` | `full` (kamerazoom)
   - `hi`: delar som blir orange: `neck` `shoulders` `arms` `torso` `legs` `eyes`
   - `seg`: sekunder per nyckelbild. `keys` interpoleras i en loop.
   - **2D framifrån**: `tilt` (huvudlutning, grader, − = vänster), `turn` (−1..1), `nod` (+ = ner), `sh` (axlar upp, px), `lean` (sidböj, − = vänster), `la/ra` (arm från hängande, 90 = rakt ut, 180 = upp, − = över kroppen), `lb/rb` (armbåge), `ll/rl` (ben ut), `lk/rk` (knä), `lt/rt` (lårlängd, 0.3 = sittande, 0.35 = knä mot betraktaren), `ls/rs` (smalbenslängd), `rise` (px upp), `ex/ey` (blick −1..1)
   - **2D från sidan** (tittar åt höger): `nod`, `tuck` (px bakåt), `lean` (+ framåt), `a` (axel, 90 = rakt fram, − = bakåt), `b` (armbåge), `w` (handled, + = fingrar upp), `kx` (smalben från lodrätt, 84 = rakt fram), `th` (lårlyft), `ft` (fot, + = tår upp)
   - **2D-pilar** (figurkoordinater: höft ≈ 100,118, nacke 100,74, huvud ≈ 100,57; vinklar 0 = höger, 90 = ner): `{t:'arc',c,r,a:[från,till],both}`, `{t:'ell',c,rx,ry,a}`, `{t:'line',p:[x1,y1,x2,y2],both}`

2. **`EX3[id]` (3D)**: `{keys, cam, arr}`
   - **3D-parametrar**: `hX` (nick, + = ner), `hY` (vrid), `hZ` (lutning, + = vänster), `tuck` (m), `sX` (+ framåt), `sY` (vrid bål), `sZ` (sidböj, + = vänster), `sh`/`shZ` (m), `laZ/raZ` (arm ut åt sidan, 90 = vågrät, 170 = upp, − = över kroppen), `laX/raX` (från hängande: + = framåt. När armen pekar uppåt: + = bakåt), `leX/reX` (armbåge), `leZ/reZ` (armbåge i armens plan), `lw/rw` (handled), `ltX/rtX` (lår fram), `ltZ/rtZ` (lår ut), `lkX/rkX` (knä), `lft/rft` (fot, + = tår upp), `rise` (tåhävning), `ex/ey`
   - `SEAT3` och `UP0` är färdiga baslägen.
   - `cam`: `{t: ankare, d: avstånd i m, az: grader (0 = framifrån, ≈ −70 = från sidan så att Blip tittar åt höger som i 2D), el, o:[x,y,z]}`
   - Ankare: `head neck chest pelvis body knees lSh rSh lEl rEl lHand rHand lKnee rKnee lHeel rHeel`
   - `arr`: `{t:'arc', c: ankare, o, ax:'x'|'y'|'z', r, a:[från,till], both, at: nyckelindex}`. För `ax`: x → 0 = fram, 90 = upp; y → 0 = höger, 90 = fram; z → 0 = höger, 90 = upp. `{t:'line', c, o1, o2, both, at}`
   - **Svåra armställningar** (t.ex. händerna mot varandra): räkna fram vinklarna numeriskt. Överarmen = `Rx(−aX)·Rz(∓aZ)`, underarmen = `Rx(−eX)·Rz(∓eZ)` i överarmens ram. Längder: överarm 0.28, underarm 0.25, axel (±0.178, 0.418, 0) i bålens ram.

`pickRoutine()` slumpar 3 övningar från olika områden (Breath ingår inte).

## Skrivbordsappen (Neutralino)

`desktop.js` laddas före appskriptet och kopplar in sig via de här krokarna i `web/index.html`:
`window.DF` (start/toggle/paused/toast), `DF_NOTIFY`, `DF_SHOW` (visa, maximera, överst), `DF_PERSIST` (backup av localStorage till `.storage/` bredvid exe-filen), `DF_THREE_URL` (lokal three.js), `DF_NO_SW`.

- Stänger man fönstret göms det bara, och appen ligger kvar i systemfältet (Open / Start break now / Pause / Quit).
- "Start with Windows" skrivs till `HKCU\…\Run` med `--hidden`. Det kräver inga adminrättigheter.
- Exe-filen är **osignerad**, så SmartScreen varnar (*Mer information → Kör ändå*). För företag behövs ett kodsigneringscertifikat.

## Innan du säger att något är klart

- Ingen skroll på startsidan i storlekarna ovan.
- Nya eller ändrade övningar ser rätt ut i **både** 2D och 3D. Ta helst skärmdumpar med Playwright, och kolla särskilt riktningar och tecken.
- Inga fel i konsolen.
