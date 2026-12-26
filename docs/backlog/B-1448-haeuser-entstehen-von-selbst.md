# B-1448 · Häuser entstehen mit der Hub-Stufe von selbst, niemand kauft sie

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW17
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-26 🧑 im Gespräch
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Heute kauft man jedes Haus im Hub an einem Bauplatz und baut es in bis zu fünf Stufen aus. Alle Häuser der Oberfläche samt Stufen kosten zusammen 381 Gold, die Hub-Stufen 2 bis 5 nur 126 Gold, dazu jeweils Material (`data/buildings.json`, `data/hub.json`).

## Ziel

Wie in Kingdom Two Crowns baut man Burg, Mauern und Türme aus, und der Ort drumherum wächst von selbst.

## Beteiligte und Zielgruppen

Beide Spieler am PC und Fernseher.

## Anforderungen

- Ein Haus steht fertig da, sobald seine Hub-Stufe erreicht ist und es bis zur äußersten Mauer Platz hat (🧑 2026-12-26). Kein Bauplatz, kein Preis, kein Handwerker.
- Das gilt für Werkstatt, Bogner, Lager, Taverne, Kaserne, Heilplatz, Schmiede und Rüstkammer, unter Tage für die dort erlaubten.
- **Ausgebaut werden nur Hub, Mauern und Türme** (🧑 2026-12-26). Alle Häuser steigen von selbst mit der Hub-Stufe ihrer Ebene, auch die Baumschule.
- Einmal gekauft, ohne Ausbaustufen, werden weiter Baumschule (steht im Wald) und Treppen. Das Schiff behält seine Bauabschnitte, es ist das Ziel der Insel und kein Haus.
- Waren an den Häusern (Werkzeug, Bogen, Schwert, Rüstung) kosten wie bisher.
- Fehlt ein Haus, fehlt auch seine Wirkung, etwa das Truppen-Limit der Kaserne. Vorhandene Truppen und Material bleiben.
- Das Spielziel „Alles ausbauen“ zählt nur noch, was man kaufen oder ausbauen kann.

## Nicht-Ziele

Neue Preise für Hub, Mauern und Türme (erst nach einer Messung), neue Bilder, Bauwerk des Einsiedlers.

## Regeln und Einschränkungen

Nur mit `native_rules`. Ersetzt Kauf und Einzelausbau der Häuser in `materialien-gebaeude.md` § 3 und § 4 und `wirtschaft.md`. Simulationen sind gesperrt: Die Wirkung auf Gold und Tempo wird nicht gemessen, sondern im Abnahme-Ticket vermerkt.

- **Bereich:** `data/buildings.json`, `rust/crates/k3c-sim/src/{building,economy,hub,island,state,dev,enemies,unit}/**`, `rust/crates/k3c-balance/src/**`, `rust/crates/k3c-game/src/{hud,props,menu}/**`, `docs/rules/{materialien-gebaeude,wirtschaft}.md`
- **Abhängig von:** B-1437
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Der Spieler zahlt den letzten Schritt zur Hub-Stufe 2. Die Burg wächst, Taverne, Kaserne und Lager stehen da, soweit Platz ist. Das Lager hat gleich Stufe 2.

## Ausnahme- und Fehlerfälle

- Alter Spielstand: Gebaute Häuser bekommen die Hub-Stufe, angefangene Zahlungen kommen als Gold und Material zurück, Regale bleiben. Ein Lager, das schon höher ausgebaut war, verliert kein Material.
- Beide Spieler zahlen gleichzeitig an der Burg: Die Häuser erscheinen einmal.
- Häuser aus Ruinen des Levels werden nicht mehr repariert, sie sind Kulisse.

## Akzeptanzkriterien

- **AC-01** Test: Nach jedem Hub-Ausbau stehen genau die freigeschalteten Häuser mit Platz fertig da, ohne Gold oder Material zu kosten, in allen vier Welten.
- **AC-02** Test: Ausbaubar sind nur Hub, Mauern und Türme; jedes Haus und die Baumschule haben immer die Hub-Stufe ihrer Ebene. Waren lassen sich weiter kaufen, auch von zwei Spielern gleichzeitig.
- **AC-03** Test: Ein alter Spielstand mit gebauten, halb bezahlten und ausgebauten Häusern lädt ohne Verlust von Gold, Material, Regalen und Truppen.
- **AC-04** Test: „Alles ausbauen“ ist erreichbar, auch wenn ein Haus keinen Platz hat.
- **AC-05** Beobachtung: Ralf erlebt den Ausbau wie in K2C.
- **AC-06** Test: Kein Gegner wählt ein Haus als Ziel, und kein Angriff, auch kein Flächenangriff, nimmt einem Haus HP.

## Offene Fragen

keine. Entschieden (🧑 2026-12-26): Häuser sind unzerstörbar, Gegner greifen nur Mauern, Türme, Burg und Leute an. Die Kosten der Häuser entfallen zunächst ersatzlos.

## Notizen

2026-12-26: Vorgabe von Ralf im Gespräch. Kosten aus `data/buildings.json` zusammengezählt: 4 Werkstatt, 4 Bogner, 2 × 60 Lager, je 76 Taverne, Kaserne und Heilplatz, 10 Schmiede, 15 Rüstkammer.
