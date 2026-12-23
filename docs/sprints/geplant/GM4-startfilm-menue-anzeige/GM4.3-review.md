# GM4.3 · Review und Abnahme

- **Status:** offen
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** gm4/3-review
- **Abhängig von:** GM4.1, GM4.2
- **Tickets:** B-1339, B-1340, B-1341
- **Kriterien:** alle

## Ziel

Unabhängiges Review des Sprints, Abnahme und PR gegen `main`.

## Kontext

Diff `origin/main...sprint/gm4`. Schwerpunkt: Übergänge Film, Menü und Spiel, zwei Spieler, Lesbarkeit.

## Erlaubte Dateien

- `rust/crates/**`
- `tools/**`
- `docs/sprints/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. Diff lesen, schwere Befunde beheben.
2. Prüfungen auf dem Stand des Sprints.
3. Abnahme eintragen, PR.

## Fertig, wenn

- [ ] Alle Kriterien nachgewiesen, PR offen.

## Prüfen

`task check`, danach `task rust:test`.

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
