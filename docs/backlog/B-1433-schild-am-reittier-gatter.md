# B-1433 · Vor jedem Reittier-Gatter zeigt ein Schild Preis und Stärken des Tieres

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** TI5
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Vor dem Kauf der Reittiere soll jeweils ein zur Umgebung passendes Schild im Boden stecken, dass den Preis und die Features des Tieres anzeigt. Gleiches bei Gebäuden, ein kleines Info-Schild neben dem Gebäude, zeigt einen schicken Popup mit Infos zum Gebäude.“

## Ziel

Vor dem Kauf ist klar, was das Tier kostet und was es besser kann.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Vor jedem Gatter steckt ein Schild im Boden, das zur Umgebung passt: Holz im Wald, dazu eine eigene Machart je Welt und je Tiefe.
- Bleibt ein Monarch davor stehen, zeigt die Tafel aus B-1432 Name, Preis, Tempo, Ausdauer und die eigene Fähigkeit des Tieres, im Vergleich zum eigenen Reittier.
- Der Preis ist schon aus der Entfernung auf dem Schild zu lesen.
- Wer das Tier schon hat, sieht „Gehört dir“ statt des Preises.

## Nicht-Ziele

Preise und Fähigkeiten festlegen (B-1423).

## Regeln und Einschränkungen

Baut auf B-1432 und B-1423 auf. Werte nur aus `data/mounts.json`.

- **Bereich:** `rust/crates/k3c-game/src/{hud,props,art}/**`, `tools/paint/assets/**`, `data/painted-packs.json`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Vor dem Höllenhund im Eisenstollen steckt eine genietete Eisentafel: 80 Gold, zieht eine Glutspur.

## Ausnahme- und Fehlerfälle

Zwei Monarchen mit verschiedenen Tieren: Jeder sieht den Vergleich mit seinem eigenen.

## Akzeptanzkriterien

- **AC-01** Test: Jedes Gatter hat ein Schild, Preis und Fähigkeit stammen aus den Daten.
- **AC-02** Test: Zu zweit zeigt jede Bildhälfte den Vergleich mit dem eigenen Tier.
- **AC-03** 🧑 Ralf gefallen die Schilder in allen Welten und Tiefen.

## Offene Fragen

keine

## Notizen

Bestand am 2026-12-24: Das Gatter zeigt ein Preisschild „Reittier“ nur mit Münzen, ohne Namen und Stärken des Tieres (`rust/crates/k3c-game/src/props/plan_sites_gate.rs`). Preis, Reichweite und Tier stehen in `World::mount_gate` aus `data/mounts.json`, der Kauf in `rust/crates/k3c-sim/src/mounts/buy.rs`.

Skizzen vom 2026-12-25 (Fassung 2, Ralf sieht sie noch an): B656 große Schilder mit Preis, B660 Tafel am Höllenhund, B661 unten Schimmel. Malquellen `.work/schilder/{macharten,popup,gatter,tiere}.ts` (nicht eingecheckt).

- Großes Schild rund 110 Pixel hoch, der Preis leuchtet auch nachts. Im Eisenstollen steht ein eisernes Gatter mit Kohlentrog statt des Holzgatters.
- Balken für Tempo und Ausdauer, ein Hufeisen markiert das eigene Pferd. `data/mounts.json` hat für die neuen Tiere noch keine Werte, die Skizze zeigt Platzhalter.
- Preis über der Größe des Beutels: Das Schild sagt dann, dass der Beutel zu klein ist. Mit 100 Gold Startbeutel (B-1391 ff., NW9) betrifft das nur noch künftige höhere Preise.
- In der Mine steht kein Gatter, das Schild dort in B656 ist nur ein Beispiel.
