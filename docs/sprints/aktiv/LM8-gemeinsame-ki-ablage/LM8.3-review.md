# LM8.3 · Review LM8

- **Status:** offen
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** lm8/3-review
- **Abhängig von:** LM8.2
- **Tickets:** B-1310
- **Kriterien:** AC-01, AC-02

## Ziel

Sprint LM8 ist geprüft, abgenommen (ohne die Abnahme am Rechner) und als PR gegen `main` offen.

## Kontext

Diff `origin/main...sprint/lm8` lesen; Spec B-1310, Sessions LM8.1 und LM8.2.

## Erlaubte Dateien

- `rust/tools/crates/k3c-kit/src/llm/**`
- `rust/tools/crates/k3c-studio/src/localmodels/**`
- `rust/tools/crates/k3c-workbench/src/playtest/**`

## Nicht-Ziele

Neue Funktionen; Sim-, Balance- und Gen-Läufe.

## Schritte

1. `task check`, dann `task check:dev`.
2. Diff lesen, schwere Befunde beheben.
3. Abnahme in die Sprint-README, PR öffnen.

## Fertig, wenn

- [ ] AC-01: `task check` und `task check:dev` grün.
- [ ] AC-02: offen für 🧑 (Abnahme am Rechner).

## Prüfen

```bash
task check
task check:dev
```

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
