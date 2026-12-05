# WN1.3 · Review und Abnahme WN1

- **Status:** offen
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wn1/3-review
- **Abhängig von:** WN1.1, WN1.2
- **Tickets:** B-1221, B-1223, B-1242
- **Kriterien:** alle

## Ziel

WN1 ist abgenommen und per PR auf `main`.

## Kontext

Review durch einen getrennten Reviewer-Agenten, nicht durch den Schreiber.

## Erlaubte Dateien

- `docs/sprints/**`

## Nicht-Ziele

Keine Sim-, Balance- oder Gen-Läufe.

## Schritte

1. `task check`, `task check:dev` nacheinander.
2. Diff gegen `origin/main` prüfen.
3. Abnahme, PR mit Auto-Merge.

## Fertig, wenn

- [ ] Alle Kriterien mit Nachweis, PR offen.

## Prüfen

```bash
task check
```

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
