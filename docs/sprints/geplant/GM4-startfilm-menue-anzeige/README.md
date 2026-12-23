# GM4 · CLI · Startfilm, Menü auf lebender Welt und lebendige Anzeige

- **Status:** geplant
- **Projekt:** GML
- **Domäne:** CLI
- **Reife:** bereit
- **Tickets:** B-1339, B-1340, B-1341
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23

## Ausgangslage

Die Welt ist gemalt (GM2) und klingt lebendig (GM3), der Start zeigt aber noch ein Papier-Menü, und die Anzeige besteht aus Kästen.

## Ziel

Ralf startet das Spiel, sieht einen Film aus der echten Welt, landet ohne Schnitt im Menü und spielt mit einer Anzeige, die Freude macht. Am Ende sichtbar: Film und Bilder im Teil „Im Spiel“ der Vorschau und das Spiel selbst.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

B-1339, B-1340 und B-1341 › Anforderungen.

## Nicht-Ziele

Gemalte Gegner und Effekte (GM5), neue Menüfunktionen.

## Regeln und Einschränkungen

Entscheidung 015. Ohne gemalte Grafik bleiben Papier-Menü und volle Anzeige.

- **Bereich:** `rust/crates/k3c-game/src/{game,menu,hud,art,view,local}/**`, `tools/lettering/**`, `tools/paint/assets/hud/**`, `public/schrift/**`
- **Abhängig von:** GM3
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

Start, Taste nach zehn Sekunden: Blende, Hauptmenü vor der Burg am Morgen.

## Ausnahme- und Fehlerfälle

Start mit `--seed`, `--load`, Messung oder Aufnahme: kein Film.

## Akzeptanzkriterien

- **AC-01** Der Film dauert 50 bis 75 Sekunden und geht ohne Schwarz in die Kulisse über (B-1339/AC-01).
- **AC-02** Eine Taste führt zur Kulisse, das Menü nimmt erst sichtbar Eingaben an (B-1339/AC-02).
- **AC-03** Der König ist in jeder Einstellung außer am Portal im Bild (B-1339/AC-03).
- **AC-04** Der Schalter in den Optionen bleibt gespeichert, `--film` wird geprüft (B-1339/AC-04).
- **AC-05** Bilder und Film stehen in der Vorschau (B-1339/AC-05).
- **AC-06** Keine Menüseite deckt die Welt ganz zu, Texte überlappen nicht (B-1340/AC-01).
- **AC-07** Hauptmenü mit fünf Einträgen, Testing und Lizenzen in den Optionen (B-1340/AC-02).
- **AC-08** Die Schriften sind byte-genau aus dem Code erzeugt (B-1340/AC-03).
- **AC-09** Halb durchsichtige Schrift behält ihre Farbe (B-1340/AC-04).
- **AC-10** Alle Menüseiten stehen in der Vorschau (B-1340/AC-05).
- **AC-11** Dauerhaft sichtbar ist nur der Beutel, alles andere blendet nach festen Zeiten (B-1341/AC-01).
- **AC-12** Elemente der Anzeige überlappen in keiner Fenstergröße (B-1341/AC-02).
- **AC-13** „Lage der Insel“ enthält jeden entfallenen Wert (B-1341/AC-03).
- **AC-14** Speicher je Bild bleibt unter der Obergrenze (B-1341/AC-04).
- **AC-15** Bilder und Film der Anzeige stehen in der Vorschau (B-1341/AC-05).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| GM4.1 | `GM4.1-startfilm-und-menue.md` | Umsetzung | autonom | offen |
| GM4.2 | `GM4.2-lebendige-anzeige.md` | Umsetzung | autonom | offen |
| GM4.3 | `GM4.3-review.md` | Review | autonom | offen |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
