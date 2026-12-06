# WK3 · SIM · Tiefe Ebenen: Verteidigung unten, Ausrüstung von oben, freie Erzadern

- **Status:** geplant
- **Projekt:** NAC
- **Domäne:** SIM
- **Reife:** Entwurf
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude

## Ausgangslage

Aus WIR bleiben die Regeln für die unteren Ebenen offen: Was dort stehen darf (B-1196), woher Ausrüstung kommt (B-1197, B-1209) und wann Erzadern abbaubar sind (B-1198). Ticket-Pfade nennen teils Go (`engine/sim`); es gilt `rust/crates/k3c-sim`. Die Reihenfolge folgt den Abhängigkeiten der Tickets.

## Ziel

Untere Ebenen tragen nur Verteidigung, Bogner und Besorger holen Ausrüstung sichtbar von oben, Erzadern sind erst nach dem Freiräumen abbaubar. Am Ende sichtbar: ein Bürger läuft sichtbar die Treppe hinauf, holt einen Bogen und kommt zurück; eine zugestellte Ader lässt sich erst nach dem Hauen der Felsen abbauen.

## Beteiligte und Zielgruppen

Spieler am PC (Stufen und Minen); Claude setzt um; 🧑 nimmt nachträglich ab.

## Anforderungen

B-1196, B-1197, B-1198, B-1209 › Akzeptanzkriterien (ohne Abnahmen 🧑).

Geplante Sessions:
- WK3.1 B-1196 Gebäude nach Tiefe einschränken (`data/hub.json`, `data/buildings.json`).
- WK3.2 B-1197 Ausrüstung von oben oder von abgelegten Stücken holen.
- WK3.3 B-1198 Erzadern freiräumen (`k3c-level`, Biom `mine`).
- WK3.4 B-1209 Besorger laufen sichtbar über die Treppe (Sim-Weg und Zeichnen in `k3c-game`).
- WK3.5 Review.

## Nicht-Ziele

Handwerker, Gürtel, Reparatur (WK1); Wald (WK4); Sim, Balance, Gen.

## Regeln und Einschränkungen

Entscheidung 013 und 003 (Stufen laufen im selben Takt, Wechsel je Spieler). Level-Generierung deterministisch über `k3c-rng`. Spielstand: alte Stände müssen laden. Der Besorger-Weg wird in der Sim gerechnet, das Spiel zeichnet nur.

- **Bereich:** `rust/crates/k3c-sim/src/hub/**`, `rust/crates/k3c-sim/src/building/**`, `rust/crates/k3c-sim/src/unit/**`, `rust/crates/k3c-sim/src/island/**`, `rust/crates/k3c-sim/src/state/**`, `rust/crates/k3c-sim/src/world/**`, `rust/crates/k3c-level/src/**`, `rust/crates/k3c-data/src/**`, `rust/crates/k3c-game/src/actors/**`, `data/hub.json`, `data/buildings.json`, `data/biomes/mine.json`, `docs/rules/stufen.md`, `testdata/rust/**`
- **Abhängig von:** WK1 (B-1194, B-1208)
- **Braucht 🧑:** Abnahme
- **Sperre:** golden, spielstand

## Beispiele

Produzierendes Gebäude in Ebene 2 gesetzt → abgelehnt mit Hinweis; Turm dort → erlaubt. Ader mit Fels im Weg → Abbau gesperrt, bis der Fels weg ist.

## Ausnahme- und Fehlerfälle

Kein Lager oder kein Weg nach oben → Besorger wartet, kein Absturz. Stufe ohne Treppe → Weg gilt als versperrt, Log und kein Fehler.

## Akzeptanzkriterien

- **AC-01** Je Gebäudeart ist die erlaubte Ebene festgelegt und wird beim Bauen geprüft (B-1196, Test).
- **AC-02** Bewaffnung in unteren Ebenen kommt von oben oder von abgelegten Stücken (B-1197, Test).
- **AC-03** Erzadern sind erst nach freiem Weg zum Hub abbaubar (B-1198, Test).
- **AC-04** Besorger laufen über die Treppe hin und zurück, das Spiel zeichnet den Weg (B-1209, Test der Sim).
- **AC-05** `task check:diff` grün, Review ohne schwere Befunde.

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
