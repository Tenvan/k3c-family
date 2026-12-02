# LM9.2 · Review LM9

- **Status:** in Arbeit
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** lm9/2-review
- **Abhängig von:** LM9.1
- **Tickets:** B-1313
- **Kriterien:** AC-01, AC-02

## Ziel

Sprint LM9 ist geprüft, abgenommen (ohne die Abnahme am Rechner) und als PR gegen `main` offen.

## Kontext

Diff `origin/main...sprint/lm9` lesen; Spec B-1313, Session LM9.1.

## Erlaubte Dateien

- `rust/tools/crates/k3c-studio/src/revise/**`
- `rust/tools/crates/k3c-studio/src/app/revise.rs`
- `tools/k3c-studio/frontend/src/api/**`
- `tools/k3c-studio/frontend/src/assets/redraw/**`

## Nicht-Ziele

Neue Funktionen; Sim-, Balance- und Gen-Läufe.

## Schritte

1. `task check`, dann `task check:dev`.
2. Diff lesen, schwere Befunde beheben.
3. Abnahme-Ticket anlegen, Abnahme in die Sprint-README, PR öffnen.

## Fertig, wenn

- [ ] AC-01: `task check` und `task check:dev` grün.
- [ ] AC-02: offen für 🧑 (Abnahme im Studio, B-1313/AC-06).

## Prüfen

```bash
task check
task check:dev
```

## Ergebnis

–
