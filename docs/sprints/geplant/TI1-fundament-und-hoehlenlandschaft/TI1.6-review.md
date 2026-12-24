# TI1.6 · Review und Abnahme

- **Status:** offen
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** ti1/6-review
- **Abhängig von:** TI1.1, TI1.2, TI1.3, TI1.4, TI1.5
- **Tickets:** B-1346, B-1347, B-1348, B-1349
- **Kriterien:** alle

## Ziel

Unabhängiges Review des Sprints, Abnahme und PR gegen `main`.

## Kontext

Diff `origin/main...sprint/ti1`. Schwerpunkt: Wald unverändert (Vorschau S1 bis S3), zwei Spieler in zwei Ebenen, Speicher und Ruckler beim Wechsel.

## Erlaubte Dateien

- `rust/crates/**`
- `tools/**`
- `data/**`
- `docs/sprints/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. Diff lesen, schwere Befunde beheben.
2. Wald gegen S1 bis S3 vergleichen.
3. Abnahme eintragen, Abnahme-Ticket nur, wenn der Sprint Läufe braucht, PR.

## Fertig, wenn

- [ ] Alle Kriterien nachgewiesen, `check:diff` grün, PR offen.

## Prüfen

`task check`, danach `task rust:test`.

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
