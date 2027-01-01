# Backlog

Offene und eingeplante Tickets, eine Zeile pro Ticket; erledigte und verworfene stehen in [`archiv/README.md`](archiv/README.md).
Jedes Ticket ist eine eigene Datei nach [`../vorlagen/ticket.md`](../vorlagen/ticket.md) und eine Spec (SDD, siehe
[`../arbeitsweise.md`](../arbeitsweise.md)). Anlegen und ändern nur über k3c-workbench (`plan_create`, `plan_set`);
`task test` prüft Dateien und beide Index-Dateien.

## Offen

| Nr. | Domäne | Typ | Prio | Status | Sprint | Titel |
|---|---|---|---|---|---|---|
| [B-908](B-908-pages-bausatz.md) | PLAT | Idee | mittel | eingeplant | NW13 | Die Präsentationsseite zeigt das gemalte Spiel und den heutigen Weg zum Bauen |
| [B-1174](B-1174-balancing-rechenmodell-startwerte.md) | SIM | Idee | niedrig | eingeplant | BAL11 | Balancing rechnet Startwerte vor und wählt die Schrittweite aus der Empfindlichkeit |
| [B-1285](B-1285-abnahme-ru40-sim-balance-gen.md) | CLI | Schuld | mittel | eingeplant | BAL11 | Nach Aufhebung der Sperre laufen Simulation und Balancing einmal über alle Welten |
| [B-1568](B-1568-rust-von-1-99-auf-1-101.md) | INF | Schuld | niedrig | eingeplant | RUP1 | Spiel und Werkzeuge bauen mit Rust 1.101 |
| [B-1591](B-1591-eigene-gegner-je-welt.md) | PAP | Idee | hoch | eingeplant | TI7 | Eigene Gegner je Welt |

## Archiv

Erledigte und verworfene Tickets liegen in [`archiv/`](archiv/), ihre Zeilen in
[`archiv/README.md`](archiv/README.md) (nur auf Nachfrage lesen). Ändert ein Ticket seinen Status auf `erledigt` oder
`verworfen`, verschiebt k3c-workbench Datei und Zeile dorthin, beim Zurücksetzen zurück.
