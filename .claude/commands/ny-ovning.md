---
description: Lägg till en ny övning (2D + 3D) för Flex
argument-hint: [övningens namn och vad den tränar]
---

Lägg till en ny övning i DeskFlex: $ARGUMENTS

1. Läs avsnittet "Övningar" i CLAUDE.md. Hitta en befintlig övning i `EX` och `EX3` som liknar den nya och använd den som mall.
2. Lägg till posten i `EX` i `web/index.html`: id, engelskt namn, area, seated eller `view:'side'`, frame, hi, secs, seg, keys, arrows, tre korta steps på engelska och samma sak på svenska i `sv: ['Namn', [steg]]`. Stegen ska vara konkreta och utan utfyllnad. Tittar användaren bort från skärmen sätter du `away: 1` och skriver i sista steget att ett pip säger till.
3. Lägg till `EX3[id]` med keys, cam och arr. Välj den kameravinkel där rörelsen syns tydligast.
4. Verifiera. Ta skärmdumpar av övningen i både 2D-kortet och 3D-vyn och kolla att leder och pilar går åt rätt håll.
5. Svara kort på svenska: vad som lades till och hur det ser ut (bifoga skärmdumpen om du tog en).
