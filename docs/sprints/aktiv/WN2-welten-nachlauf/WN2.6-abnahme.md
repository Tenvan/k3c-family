# WN2.6 · Review und Abnahme WN2

- **Status:** offen
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wn2/6-abnahme
- **Abhängig von:** WN2.5
- **Tickets:** B-1318
- **Kriterien:** alle

## Ziel

WN2 ist abgenommen und per PR auf `main`.

## Kontext

Review durch einen getrennten Reviewer-Agenten.

## Erlaubte Dateien

- `docs/sprints/**`

## Nicht-Ziele

Keine Sim-, Balance- oder Gen-Läufe.

## Schritte

1. `task check`, `task check:dev` nacheinander.
2. Abnahme, PR mit Auto-Merge.

## Fertig, wenn

- [ ] Alle Kriterien mit Nachweis.

## Prüfen

```bash
task check
```

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
