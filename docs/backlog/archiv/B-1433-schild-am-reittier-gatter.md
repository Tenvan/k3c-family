# B-1433 · Vor jedem Reittier-Gatter zeigt ein Schild Preis und Stärken des Tieres

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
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

Stand 2026-12-30: Jedes Reittier-Gatter hat ein Schild mit Preis, die Tafel zeigt Bild, Vorteil, Tempo und Ausdauer im Vergleich zum eigenen Pferd (AC-01, AC-02 mit Tests). Sieben Macharten: vier Welten, Höhle, Eisenstollen, Kristallhöhle. Review abgearbeitet. Offen: AC-03 durch 🧑.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: gatter). Befunde daraus werden neue Tickets.
