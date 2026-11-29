# LM5.1 · Prüfen statt rendern, Zeitlimit

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** lm5/1-pruefen-statt-rendern
- **Abhängig von:** –
- **Tickets:** B-1303
- **Kriterien:** AC-01

## Ziel

Vorschläge zu Figuren erscheinen ohne volles Rendern; volles Rendern hat genug Zeit.

## Kontext

B-1303. `paperassets/set.rs` (`probiere`, `pruefe_entwurf`), `paperassets/cli.rs`, `batch.rs`, `revise/run.rs`.

## Erlaubte Dateien

- `rust/tools/crates/k3c-studio/**`
- `tools/k3c-studio/frontend/**`
- `docs/standards/paper-mcp.md`

## Nicht-Ziele

Renderer beschleunigen.

## Schritte

1. Prüfen und Felder vergleichen statt rendern.
2. Zeitlimit und Hinweis beim Speichern.

## Fertig, wenn

- [ ] AC-01: Tests belegen B-1303/AC-01 bis AC-03; `check_run task:check:diff` grün.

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

AC-01 geprüft: `task check:diff` grün. B-1303/AC-01 in `revise/tests.rs` (kein Ausgabe-Ordner), AC-02 bestehende Vorschlags- und Frontend-Tests, AC-03 `paperassets_tests.rs` (Limit 720 s) und `Redraw.test.tsx` (Hinweis).
Kein eigenes Review: DEV, unter 150 Zeilen, kein neuer Shell-, Pfad- oder Eingabe-Code. Am Monarchen im Studio nicht nachgestellt.
