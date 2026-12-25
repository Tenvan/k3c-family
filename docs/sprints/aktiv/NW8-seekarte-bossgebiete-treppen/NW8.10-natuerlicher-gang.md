# NW8.10 · Natürlicher Gang der Leute

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** PAP
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw8
- **Abhängig von:** –
- **Tickets:** B-1420
- **Kriterien:** AC-13

## Ziel

Stehen, gehen, schnell gehen, laufen: Die Leute zeigen, was sie gerade tun.

## Kontext

Haltungen rechnet `tools/paint/assets/folk/gait.ts` (`gang`, `lauf`), die Phase folgt dem Weg in `actors/painted.rs › stride`, die Bewegung wählt `actors/figures.rs › troop_want`.

## Erlaubte Dateien

- `tools/paint/assets/folk/**`
- `rust/crates/k3c-game/src/{actors,art}/**`

## Nicht-Ziele

Simulation, Gegner, Pferde.

## Schritte

1. Gangart je Figur malen, Lauf leichter machen.
2. Bewegung nach Tempo wählen, weiche Übergänge.
3. Film aus dem Spiel, getrenntes Review.

## Fertig, wenn

- [x] AC-13: Tests und Film in der Vorschau.

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`docs/arbeitsweise.md` › Tempo im Lauf).
Review-Session statt dessen: `task check`, `task check:dev` (nacheinander) und das Abnahme-Ticket des Sprints anlegen.
Sim-, Balance- und Gen-Läufe (`sim_test`, Balancing, `gen:paper` samt Golden) nur, wenn diese Session das
betroffene Feature entwickelt; sonst laufen sie im Abnahme-Ticket (`docs/arbeitsweise.md` › Sim, Balance und Gen).
Manuelle Prüfungen (Browser, Xbox, TV) nur, wenn diese Datei sie nennt und 🧑 sie für diesen Lauf freigegeben hat.

## Ergebnis

Umgesetzt 2026-12-24.

- AC-13 geprüft: `actors/walk_tests.rs`, `actors/halt_tests.rs`, `folk/gait.test.ts` (jede Figur und Gangart, stehender Fuß höchstens zwei Bildpunkte); Filme F605 bis F613.
- Ursache: Beim Bummeln lief das Blatt des Sprints in Zeitlupe, dazu rechnete der Schritt mit einer anderen Lage als das Bild.
- Getrenntes Review: 10 Befunde behoben, vor allem rutschte die Figur beim Anhalten rückwärts.
- Speicher: 54,1 MiB für sieben Figuren, vorher 43,0.
- Offen für die Abnahme: Anhalten und Losgehen, Trupp hinter langsamem König, zu zweit.
