# TI1 · SRV, CLI, PAP · Fundament der Ebenen und Höhlenlandschaft

- **Status:** geplant
- **Projekt:** TIE
- **Domäne:** SRV, CLI, PAP
- **Reife:** bereit
- **Tickets:** B-1346, B-1347, B-1348, B-1349
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-24

## Ausgangslage

Gemalt ist nur die Oberwelt. Der Shader reicht für die Tiefen fast aus, waldgebunden ist der Rust-Teil darüber; alle Blätter laden beim Start.

## Ziel

Jede Ebene kommt aus Daten und einem eigenen Paket, die Höhle beweist es. Am Ende sichtbar: Ralf reitet aus dem Wald in eine gemalte Höhle mit Lichtbahn und zurück, ohne Ruckler; die Gegner dort sind noch Papier.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

B-1346, B-1347, B-1348, B-1349 › Anforderungen.

## Nicht-Ziele

Gegner und Bosse (TI3), Orte, Rohstoffe und Klang (TI2), die Ebenen darunter.

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung, die Simulation bleibt unberührt. Erst nach dem Merge von GM4 beginnen (gleiche Dateien). Ist die Messung beim Ebenenwechsel verfehlt, wird dort nachgebessert, bevor eine zweite Ebene beginnt. Änderungen an `tools/paint/core` und `assets/shared` sind nur hier erlaubt. Halb fertige Ebenen sind in `main` erlaubt, in weitergegebenen Fassungen nicht (E5).

- **Bereich:** `data/painted.json`, `data/painted/**`, `data/look.json`, `data/sizes.json`, `rust/crates/k3c-data/src/**`, `rust/crates/k3c-game/src/**`, `rust/crates/k3c-platform/src/**`, `tools/{paint,preview,rustpaket,sync}/**`
- **Abhängig von:** GM4
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

Ein Spieler in der Höhle, einer im Wald: beide Hälften gemalt, 60 Hz.

## Ausnahme- und Fehlerfälle

Höhlendaten kaputt: Die Höhle ist Papier, der Wald bleibt gemalt.

## Akzeptanzkriterien

- **AC-01** Die Farbtafeln des Walds sind vor und nach der Teilung gleich. (B-1346/AC-01)
- **AC-02** Unbekannte Reihe, unbekannte Lichtart oder leere Schichtliste nennt Datei und Feld. (B-1346/AC-02)
- **AC-03** Die Prüfsumme der Zeichenbefehle des Walds für vier Stunden an zwei Orten ist vor und nach dem Umbau gleich. (B-1346/AC-03)
- **AC-04** Eine kaputte Höhlendatei lässt den Wald gemalt. (B-1346/AC-04)
- **AC-05** Die Lichtquelle wechselt nur bei einer Stärke unter 0,02. (B-1346/AC-05)
- **AC-06** Ebenen ohne Himmel tönt ein Ereignis nicht wie den Himmel, in der Höhle nur das Lichtloch. (B-1346/AC-06)
- **AC-07** Nie liegen mehr als zwei Ebenenpakete geladen, nach der Frist ist das verlassene frei. (B-1347/AC-01)
- **AC-08** Je Bild werden höchstens 8 MiB hochgeladen. (B-1347/AC-02)
- **AC-09** Gemeinsam ≤ 600, Landschaft je Ebene ≤ 80, drei Gegner ≤ 60, Miniboss ≤ 25, Endboss ≤ 35, Ebene ≤ 200, Gemeinsam mit zwei Ebenen ≤ 1.050, Einzelblatt ≤ 16 MiB; die heutigen Überschreitungen (Wald, Monarch, Waldhäuptling) stehen als feste Ausnahmen mit ihrem Wert darin. (B-1347/AC-03)
- **AC-10** Das schlechteste Bild beim Ebenenwechsel dauert höchstens 16,7 ms, der Grafikspeicher bleibt unter 1,1 GiB. (B-1347/AC-04)
- **AC-11** Kommt der Spieler vor dem Paket an, bleibt nur seine Hälfte in der Blende und zeigt kein Papierbild. (B-1347/AC-05)
- **AC-12** Die Landschaft der Höhle braucht höchstens 80 MiB. (B-1348/AC-01)
- **AC-13** Mindestens drei Schichten liegen hinter dem Weg. (B-1348/AC-02)
- **AC-14** Ein Bild je Schicht steht in der Vorschau. (B-1348/AC-03)
- **AC-15** König, Bürger und Gegner heben sich vor den Farbtafeln aller vier Ebenen ab; das Bild steht in der Vorschau. (B-1348/AC-04)
- **AC-16** Der Knoten `tree` in der Höhle bleibt eine Wurzel und wird nicht als Waldbaum gezeichnet. (B-1349/AC-01)
- **AC-17** Fenster und Fackeln sind unter Tage zu jeder Stunde gleich hell. (B-1349/AC-02)
- **AC-18** Der Treffermoment jedes Wesens kommt aus dem Manifest. (B-1349/AC-03)
- **AC-19** Die drei Endbosse ohne Papierblatt sind eingetragen und zeigen ohne Blatt den Ersatz. (B-1349/AC-04)
- **AC-20** `data/sizes.json` hat für alle 20 Wesen der Tiefen eine Zeile, die Größen steigen von klein über stärker zu Boss. (B-1349/AC-05)
- **AC-21** Die Paketprüfung verlangt die Gruppe der Höhle. (B-1349/AC-06)
- **AC-22** Die Höhle steht zu Tag, Abend und Nacht in der Vorschau. (B-1349/AC-07)

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| TI1.1 | `TI1.1-datei-je-ebene.md` | Umsetzung | autonom | offen |
| TI1.2 | `TI1.2-welt-aus-der-tabelle.md` | Umsetzung | autonom | offen |
| TI1.3 | `TI1.3-pakete-und-vorladen.md` | Umsetzung | autonom | offen |
| TI1.4 | `TI1.4-blaetter-der-hoehle.md` | Umsetzung | autonom | offen |
| TI1.5 | `TI1.5-hoehle-im-spiel.md` | Umsetzung | autonom | offen |
| TI1.6 | `TI1.6-review.md` | Review | autonom | offen |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
