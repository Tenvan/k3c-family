# GM3 · CLI · Klang der gemalten Welt: Musik nach Tageszeit, Warnung, leiser Kampf, lebendige Umgebung

- **Status:** erledigt
- **Projekt:** GML
- **Domäne:** CLI
- **Reife:** bereit
- **Tickets:** B-1338
- **Start-Commit:** c8dc0788a
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23

## Ausgangslage

GM2 zeigt die gemalte Welt, der Ton stammt noch aus der alten Fassung: 8-Bit-Musik, harte Wechsel, keine Umgebung.

## Ziel

Ralf hört die Tageszeit, bevor er auf den Himmel schaut, und wird vor dem Angriff gewarnt. Am Ende sichtbar: Mitschnitt „Ein Tag im Spiel“ (K164) in der Vorschau und der Ton im Spiel selbst.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

B-1338 › Anforderungen.

## Nicht-Ziele

Musik für Tiefe, Boss, Sieg und Feste; neue Effekte je Zauber und Gegner.

## Regeln und Einschränkungen

Entscheidung 015. Alle Stücke entstehen aus Code.

- **Bereich:** `rust/crates/k3c-game/src/audio/**`, `rust/crates/k3c-platform/src/**`, `rust/crates/k3c-data/src/**`, `data/sounds.json`, `public/audio/**`, `tools/soundpaint/**`
- **Abhängig von:** GM2
- **Braucht 🧑:** –
- **Sperre:** taskfile

## Beispiele

Dämmerung: Die Laute klingt aus, Harfe und Grillen setzen ein.

## Ausnahme- und Fehlerfälle

Fehlende Datei oder kein Tongerät: Meldung im Log, das Spiel läuft weiter.

## Akzeptanzkriterien

- **AC-01** Musik je Tageszeit, Warnung, Kampf und Entwarnung zu den festgelegten Zeiten (B-1338/AC-01).
- **AC-02** Umgebungspegel folgen Ort und Tageszeit ohne Sprung, die Pause dämpft (B-1338/AC-02).
- **AC-03** Lautheit im Zielwert, keine Übersteuerung, Schleifen ohne Knacken (B-1338/AC-03).
- **AC-04** Dekodieren blockiert den Takt nicht (B-1338/AC-04).
- **AC-05** Mitschnitt „ein Tag im Spiel“ steht in der Vorschau (B-1338/AC-05).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| GM3.1 | `GM3.1-musik-warnung-umgebung.md` | Umsetzung | autonom | fertig |
| GM3.2 | `GM3.2-review.md` | Review | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

- 2026-12-23: AC-01 bis AC-05 erfüllt, Nachweise in GM3.1 und GM3.2; fünf Review-Befunde behoben.
- Neu: Sprints GM4 (Film, Menü, Anzeige) und GM5 (Gegner, Effekte) mit B-1339 bis B-1343.
- Abnahme-Ticket: keins, das Projekt GML bekommt am Ende genau eins.
