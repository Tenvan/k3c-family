# WK1 · SIM · Handwerker und Ausrüstung: Gürtel, Bürger, Kombinationen, Reparatur

- **Status:** erledigt
- **Projekt:** NAC
- **Domäne:** SIM
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude

## Ausgangslage

WIR ist geschlossen. WK2 hat die Spielwünsche zu Bürgern und Handwerkern umgesetzt; offen sind der Werkzeuggürtel, der Handwerker, Reparatur, die Grundfigur Bürger samt Kombinationen und die Rüstungsabholung. Die Ticket-Specs stammen aus der Go-Zeit (Pfade `engine/sim`); es gilt `rust/crates/k3c-sim` (Go ist entfernt). Die übrigen WIR-Tickets liegen in WK3 bis WK6, die Abnahmen in NW1.

## Ziel

Ein Bürger mit Werkzeuggürtel ist Handwerker und erledigt alle Arbeiten; Berufe entstehen aus dem Bürger durch Ausrüstung; Reparatur und Rüstungsabholung folgen den Regeln. Am Ende sichtbar: nach dem Rufen fällen Handwerker Bäume, Kämpfer holen ihre Ausrüstung am Gebäude, Tests belegen jede Regel.

## Beteiligte und Zielgruppen

Spieler am PC; Claude setzt um; 🧑 nimmt die Spielregeln danach am PC ab (Spec-Freigaben der Tickets liegen vor).

## Anforderungen

Tickets B-1255, B-1205, B-1206, B-1208, B-1193, B-1194, B-1195, B-1199, B-1200 › Akzeptanzkriterien (ohne die Abnahmen 🧑). Pfade der Tickets in Go-Form (`engine/sim/data.go`) lesen sich als Rust-Pendant in `rust/crates/k3c-sim`, `k3c-data`.

Geplante Sessions (Reihenfolge nach Abhängigkeit):
- WK1.1 B-1255 Nach dem Rufen fällen Handwerker Bäume (Problem hoch, zuerst mit Test, der den Fehler vorführt).
- WK1.2 B-1205 Kämpfer holen die Rüstung am Gebäude; B-1206 Preise, Regalgrößen, Herstellzeiten in `data/buildings.json`.
- WK1.3 B-1208 Bogner nur ganz oben, Truppen-Limit für die ganze Insel; B-1193 Werkzeugmacher stellt den Gürtel her.
- WK1.4 B-1194 Handwerker mit Gürtel; B-1195 Reparatur kostet ein Grundmaterial und zwei Gold.
- WK1.5 B-1199 Grundfigur Bürger; B-1200 fünf Kombinationen.
- WK1.6 Review.

Bei jeder Session zuerst prüfen, was WK2 schon erledigt hat; Erledigtes wird mit Verweis geschlossen, nicht doppelt gebaut.

## Nicht-Ziele

Sim, Balance, Gen (Abnahme-Ticket B-1290 in NW1); tiefe Ebenen (WK3); Grafik der Figuren (B-1201 in WK5); Wald (WK4).

## Regeln und Einschränkungen

Entscheidung 013: Logik und Test in `rust/crates/k3c-sim`, das Spiel zeichnet nur. Deterministisch, Zufall nur über `k3c-rng`, keine Iteration über `HashMap` ohne feste Reihenfolge. Jede Mechanik mit 2 Spielern. Werte gehören nach `data/`, nicht in den Code. Spielstand-Format: alte Stände müssen laden (Migration oder Vorgabe).

- **Bereich:** `rust/crates/k3c-sim/src/unit/**`, `rust/crates/k3c-sim/src/building/**`, `rust/crates/k3c-sim/src/state/**`, `rust/crates/k3c-sim/src/economy/**`, `rust/crates/k3c-sim/src/hub/**`, `rust/crates/k3c-sim/src/world/**`, `rust/crates/k3c-sim/src/island/**`, `rust/crates/k3c-data/src/**`, `data/buildings.json`, `data/troops.json`, `data/economy.json`, `data/hub.json`, `docs/rules/buerger.md`, `testdata/rust/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme (Spielregeln am PC, Tickets B-1202 und B-1203 in NW1)
- **Sperre:** golden, spielstand

## Beispiele

Spieler ruft (barkt) mit Hämmern und einem Handwerker im Lager → der Handwerker geht zum nächsten markierten Baum und fällt ihn. Ein Bürger holt am Werkzeugmacher einen Gürtel → er ist Handwerker.

## Ausnahme- und Fehlerfälle

Kein Baum markiert → der Handwerker bleibt untätig, kein Fehler. Gürtel fehlt im Lager → der Bürger bleibt Bürger. Reparatur ohne Grundmaterial oder Gold → abgelehnt, nichts wird abgezogen. Golden-Dateien ändern sich nur, wenn die Session das im Ergebnis begründet.

## Akzeptanzkriterien

- **AC-01** Nach dem Rufen fällt ein Handwerker einen markierten Baum (Test, B-1255).
- **AC-02** Ausrüstung wird am Gebäude geholt, Werte stehen in `data/buildings.json` (B-1205, B-1206).
- **AC-03** Bogner nur ganz oben, Truppen-Limit zählt die ganze Insel (B-1208).
- **AC-04** Werkzeuggürtel, Handwerker und Reparaturkosten nach Ticket (B-1193, B-1194, B-1195).
- **AC-05** Nur `citizen` als Grundfigur, die fünf Kombinationen laufen in der Sim (B-1199, B-1200).
- **AC-06** `task check:diff` grün, Review ohne schwere Befunde.

## Offene Fragen

keine (autonom entschieden: Aufteilung des WIR-Nachlaufs auf WK1, WK3 bis WK6 und NW1)

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| WK1.1 | `WK1.1-faellen-tests.md` | Umsetzung | autonom | fertig |
| WK1.2 | `WK1.2-doku-abgleich.md` | Umsetzung | autonom | fertig |
| WK1.3 | `WK1.3-review.md` | Umsetzung | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-12-06: AC-01 bis AC-06 durch WK1.1 bis WK1.3 belegt (Tests, check:diff grün). Spielregeln am PC prüft 🧑 in NW1 (B-1202, B-1203). B-1255 nicht reproduzierbar. Gürtelpreis bleibt im Code (Golden).
