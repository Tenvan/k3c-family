# TI1.2 · Gemalte Welt aus der Tabelle, Zustand je Ebene

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** ti1/2-welt-aus-der-tabelle
- **Abhängig von:** TI1.1
- **Tickets:** B-1346
- **Kriterien:** AC-03, AC-04, AC-05, AC-06

## Ziel

Die gemalte Welt zeichnet jede Ebene aus ihrer Datei, der Wald ist die erste Zeile und sieht unverändert aus.

## Kontext

`rust/crates/k3c-game/src/world/painted/`: `PaintedWorld` wird `levels: BTreeMap<String, LevelArt>`, `Broken` je Ebene, `Woods` je Spieler und Ebene (sonst „fallen“ beim Wechsel alle Bäume). `ground.rs` und `art/painted.rs` stehen bei 349 Zeilen und werden geteilt (Grenze 400). Himmel, Sterne, Wolken, Burg werden Zeilenarten. Lichtarten Abschnitt 1.3 des Plans. Der Sammler der Zeichenbefehle steht in `painted_world_tests.rs`.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/world/**`
- `rust/crates/k3c-game/src/art/**`
- `data/painted/forest.json`
- `rust/crates/k3c-data/src/painted*.rs`

## Nicht-Ziele

Laden und Freigeben (TI1.3); Höhle (TI1.4, TI1.5).

## Schritte

1. Vor dem Umbau Prüfsumme der Waldzüge (Art, Stück, Reihe, Lage, Deckkraft; 4 Stunden × 2 Orte) als Test.
2. Schichten, Licht, Verschattung (`trees`, `openings`) aus der Tabelle; Stücke nach Namen nachschlagen.
3. Ereignistönung fragt `has_sky`.
4. Tests `painted_world`, `woods`, `heaven` in einer Schleife über alle Ebenen.

## Fertig, wenn

- [ ] AC-03 bis AC-06: Tests in `k3c-game` grün.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
