# GM1.2 · Review und Abnahme

- **Status:** offen
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** gm1/2-review
- **Abhängig von:** GM1.1
- **Tickets:** B-1331, B-1332
- **Kriterien:** alle

## Ziel

Unabhängiges Review des Sprints, Abnahme und PR gegen `main`.

## Kontext

Diff `origin/main...sprint/gm1`. Schwerpunkt: Pfad- und Origin-Prüfung, gleichzeitige Schreiber, Verlust von Fassungen.

## Erlaubte Dateien

- `tools/preview/**`
- `docs/sprints/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. Diff lesen, schwere Befunde beheben lassen.
2. `task check` und `task check:dev` nacheinander.
3. Abnahme eintragen, PR mit Auto-Merge.

## Fertig, wenn

- [ ] Alle Kriterien nachgewiesen, PR offen.

## Prüfen

`task check`, danach `task check:dev`.

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
