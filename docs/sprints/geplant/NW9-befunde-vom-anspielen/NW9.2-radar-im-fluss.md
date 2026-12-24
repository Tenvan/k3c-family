# NW9.2 · Radar im Fluss

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw9
- **Abhängig von:** NW9.1
- **Tickets:** B-1387, B-1395
- **Kriterien:** AC-03, AC-10

## Ziel

Das Radar ist wieder da, und Adern fallen auf.

## Kontext

`hud/radar.rs` liefert die Marken, `drawworld.rs` › `draw_radar` zeichnet die alte Leiste, `drawlean.rs` die knappe Anzeige ohne Radar. Gemalte Zeichen: `gemalt/anzeige/karte`.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/hud/**`
- `rust/crates/k3c-game/src/props/**`
- `tools/paint/assets/**`
- `data/painted/**`
- `data/painted-packs.json`

## Nicht-Ziele

Neue Aufklärungsregeln.

## Schritte

1. Fehlende Radar-Zeichen und die Adern malen.
2. Radar in der knappen Anzeige je Bildhälfte zeichnen.
3. Adern mit Schein und Zustand zeichnen.

## Fertig, wenn

- [ ] AC-03, AC-10: Tests und Bilder in der Vorschau.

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

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
