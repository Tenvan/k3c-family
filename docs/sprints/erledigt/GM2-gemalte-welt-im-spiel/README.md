# GM2 · CLI · Gemalte Welt im Spiel: Licht, Wald, Wasser, König, Volk und Bauten

- **Status:** erledigt
- **Projekt:** GML
- **Domäne:** CLI
- **Reife:** bereit
- **Tickets:** B-1334, B-1335, B-1336, B-1337
- **Start-Commit:** bb020caeb
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23

## Ausgangslage

GM1 liefert die Vorschau mit den von Ralf gewählten Vorbildern. Das Spiel zeigt noch Papierschnitt.

## Ziel

Ralf startet das Spiel und reitet als gemalter König durch den gemalten Wald, mit Licht zur Tageszeit und Spiegelung im Fluss. Am Ende sichtbar: Spielbilder und Filme im Teil „Im Spiel“ der Vorschau und das Spiel selbst.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Claude und seine Maler liefern die Blätter.

## Anforderungen

B-1334 bis B-1337 › Anforderungen.

## Nicht-Ziele

Gegner, Zauber, Klang, Menü, Anzeige und Trailer (folgen in den nächsten Sprints von GML).

## Regeln und Einschränkungen

Entscheidung 015. Alter Code der Darstellung darf ersetzt werden (🧑 2026-12-23).

- **Bereich:** `tools/paint/**`, `rust/crates/{k3c-platform,k3c-data,k3c-rig,k3c-game}/**`, `data/{look,painted}.json`, Taskfiles, CI
- **Abhängig von:** GM1
- **Braucht 🧑:** –
- **Sperre:** taskfile

## Beispiele

Vorschau S1 (Abend) neben dem Spielbild S89.

## Ausnahme- und Fehlerfälle

Fehlt die gemalte Grafik, bleibt der Papierschnitt mit einer Meldung im Log.

## Akzeptanzkriterien

- **AC-01** Dasselbe Stück zweimal gemalt ist bitgleich (B-1334/AC-01).
- **AC-02** Der Schlüssel ändert sich nur für die Gruppe mit geänderter Quelle (B-1334/AC-02).
- **AC-03** Zusätze passen in der Bildzahl zu ihrer Bewegung (B-1334/AC-03).
- **AC-04** `task gen:gemalt` läuft durch, ein zweiter Lauf malt nichts (B-1334/AC-04).
- **AC-05** Die Szene entsteht in der Reihenfolge der Vorbilder, ohne Blätter bleibt der Papierschnitt (B-1335/AC-01).
- **AC-06** Strahlen, Lampen und Wasser wirken auf der Grafikkarte (B-1335/AC-02).
- **AC-07** Gefällte Bäume kippen, die Walddichte springt nicht (B-1335/AC-03).
- **AC-08** Kein Helligkeitssprung zwischen aufeinanderfolgenden Bildern (B-1335/AC-04).
- **AC-09** Spielbilder aller Tageszeiten stehen in der Vorschau (B-1335/AC-05).
- **AC-10** Gangart nach Tempo, Bild nach Strecke (B-1336/AC-01).
- **AC-11** Fenster leuchten, Mauern enden bündig, Papierbild als Rückfall (B-1336/AC-02).
- **AC-12** Film des Königs und Bild des Lagers stehen in der Vorschau (B-1336/AC-03).
- **AC-13** Pfeiltasten sind Standard (B-1337/AC-01).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| GM2.1 | `GM2.1-malbibliothek-und-welt.md` | Umsetzung | autonom | fertig |
| GM2.2 | `GM2.2-figuren-und-bauten.md` | Umsetzung | autonom | fertig |
| GM2.3 | `GM2.3-review.md` | Review | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

- 2026-12-23: AC-01 bis AC-13 erfüllt, Nachweise in GM2.1 bis GM2.3; neun Review-Befunde behoben.
- Neu: Sprint GM3 (Klang) mit B-1338.
- Abnahme-Ticket: keins, das Projekt GML bekommt am Ende genau eins (Gen läuft in CI und Bau von selbst).
- Version: v0.25.0 vorgeschlagen (Minor, gemalte Oberwelt); gesetzt erst nach Bestätigung durch 🧑.
