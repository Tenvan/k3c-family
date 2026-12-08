# NW1.4 · Gegner-Name der Welt in der Wellen-Ankündigung

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** nw1/4-gegner-namen-hud
- **Abhängig von:** NW1.3
- **Tickets:** B-1320
- **Kriterien:** AC-01

## Ziel

Die Wellen-Ankündigung zeigt den Gegner-Namen der Welt (`enemies.<art>.name`) in beiden Spielerhälften (B-1320).

## Kontext

WN2.3 setzt Namen je Welt (z. B. Ninja); das Spiel zeigt nur Boss-Namen aus `bosses.json`. Ort der Anzeige autonom entschieden: Ankündigung der Welle im HUD. Folgt NW1.3 wegen gleichem Ordner.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/hud/**`

## Nicht-Ziele

Skins (B-994), neue Sim-Logik.

## Schritte

1. Test: angezeigter Name stammt aus dem Wertesatz der Welt.
2. Name in die Ankündigung einbauen.
3. Gezielte Tests.

## Fertig, wenn

- [ ] AC-01: Test grün.
- [ ] AC-02 bleibt bei 🧑 (Sichtprüfung).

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

AC-01 bereits umgesetzt (KN1, #936): `hud/foes.rs` (`night_foes`) nennt die umbenannten Gegner-Namen der Welt in der Dämmerungs-Warnung, `foes_tests.rs` belegt Name aus dem Wertesatz, Zeile unter den Events, ohne kommende Welle keine Zeile, Elite, je Bildhälfte eigene Stufe. Geprüft: `cargo test -p k3c-game --lib hud::` grün (inkl. foes_tests). Kein neuer Code in dieser Session. Offen: Sichtprüfung (AC-02) bei 🧑.
