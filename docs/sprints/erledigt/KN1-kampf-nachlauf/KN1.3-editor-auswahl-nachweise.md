# KN1.3 · Wetter, Reittier, Figur im Studio sind nachgewiesen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** kn1/3-editor-auswahl-nachweise
- **Abhängig von:** –
- **Tickets:** B-1003
- **Kriterien:** AC-03

## Ziel

Die Auswahl von Wetter, Reittier und Figur im Studio ist durch Tests belegt, B-1003 ist bis auf Sichtprüfungen abgeschlossen.

## Kontext

B-1003 ist mit SI7.1/RU70 weitgehend im Studio umgesetzt: `rust/tools/crates/k3c-studio/src/world/catalog.rs` (picks, set_pick, Prüfung), `world/edit.rs`, UI `tools/k3c-studio/frontend/src/world/WorldPick.tsx`, Speichern `useWorld.ts`. Offen: `WorldPick.test.tsx` prüft nur die Anzeige; Nachweis, dass ein neuer Katalog-Eintrag ohne Codeänderung erscheint; `check_pick` lehnt `standard` beim Reittier nicht ab, `rust/crates/k3c-data/src/mounts.rs` schon (vermutet, zuerst Test).

## Erlaubte Dateien

- `rust/tools/crates/k3c-studio/src/world/**`
- `tools/k3c-studio/frontend/src/world/**`

## Nicht-Ziele

Neue Felder in der Welt-Datei.

## Schritte

1. Vitest: eine Wahl löst das Speichern aus, ungültiger Bestandswert ist markiert.
2. Rust-Test: Listen aus den Katalogen; `standard` beim Reittier (Test zuerst, dann beheben).
3. `check_run task:check:dev`, `task check:diff`.

## Fertig, wenn

- [ ] AC-03: Tests belegen B-1003/AC-01 bis AC-03; `task:check:dev` grün.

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

AC-03 umgesetzt und geprüft: `catalog.rs` lehnt Reittier und Einsiedler für die Welt `standard` mit der Meldung der Engine ab und bietet dort keine Auswahl an (`catalog_tests.rs`); `WorldPick.test.tsx` belegt, dass eine Wahl speichert und ein ungültiger Wert markiert wird (4 Tests grün). Studio-Tests grün; zwei Asset-Tests (`revise::whole_tests`) flackerten unter Last mit „Permission denied“ in `.git`, einzeln grün (Muster von B-1324). B-1003 AC-01 bis AC-03 damit belegt.
