# KN1.2 · Die Nacht-Warnung nennt die Gegner-Namen der Welt

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** kn1/2-gegner-namen-der-welt
- **Abhängig von:** –
- **Tickets:** B-1320
- **Kriterien:** AC-02

## Ziel

Spieler lesen vor der Nacht die Gegner-Namen ihrer Welt (z. B. Ninja, Samurai).

## Kontext

B-1320. Wertesatz zur Laufzeit `World.vals.enemies[..].name` (`rust/crates/k3c-sim/src/state/shared.rs`, `types_world.rs`), Welt-Daten `data/worlds/sengoku.json` › overrides.enemies. Dämmerungs-Warnung `rust/crates/k3c-game/src/hud/kampf.rs`, gefüllt in `hud/state.rs`. Entscheidung autonom (offene Frage „wo?“): Die Dämmerungs-Warnung nennt eine Zeile mit den Welt-Namen der Gegnerarten, die die Welt umbenennt; ohne umbenannte Arten keine Zeile. Können die Arten der kommenden Welle ohne Sim-Änderung bestimmt werden, nur diese.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/hud/**`
- `rust/crates/k3c-game/src/menu/texts*.rs`

## Nicht-Ziele

Sim-Änderungen, Boss-Namen (B-1323).

## Schritte

1. Test: HUD-Zustand liefert die Welt-Namen.
2. Zeile in der Warnung zeichnen, beide Ansichten.
3. `task check:diff`.

## Fertig, wenn

- [ ] AC-02: Test: Der angezeigte Gegner-Name kommt aus dem Wertesatz der Welt.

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

AC-02 umgesetzt und geprüft: `hud/foes.rs`, Zeile „Gegner der Nacht: …“ je Bildhälfte unter den Events, nur umbenannte Arten der kommenden Welle; Tests `hud/foes_tests.rs` (5, darunter Sengoku mit 2 Spielern). Abweichung: Wald zeigt nur „Ninja“, „Samurai“ (Höhle, Elite ab Welle 6) nur dort. Risiko: Höhlenwellen sind nicht an die Nacht gebunden; Banner kann vier Zeilen hoch werden (nicht visuell geprüft). 🧑 prüft im Spiel: Lesbarkeit in Sengoku bei Dämmerung, Banner gegen Boss-Leiste.
