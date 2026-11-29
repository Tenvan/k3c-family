# LM1.2 · Einstellungsseite Lokale Modelle

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** lm1/2-einstellungsseite
- **Abhängig von:** LM1.1
- **Tickets:** B-1297
- **Kriterien:** AC-02

## Ziel

Das Studio hat die Seite „Einstellungen › Lokale Modelle“ (B-1297).

## Kontext

Design `docs/decisions/005/mockup-modelle-einstellungen.html`. Modellsuche und Prozesslauf als Vorbild: `rust/tools/crates/k3c-workbench/src/playtest/vision.rs`, `capability.rs`; geprüfte Downloads: `rust/tools/crates/k3c-assetkit/src/net.rs`, `import_download.rs`. Gemeinsamen Code nach `k3c-kit`.

## Erlaubte Dateien

- `tools/k3c-studio/frontend/**`
- `rust/tools/crates/k3c-studio/**`
- `rust/tools/crates/k3c-kit/**`
- `rust/tools/crates/k3c-assetkit/**`
- `rust/tools/crates/k3c-workbench/src/playtest/**`

## Nicht-Ziele

Überarbeiten mit Modell (LM2); Download-Liste füllen (offene Frage in B-1297).

## Schritte

1. Backend-Tests, dann Modellliste, Standardwahl, Download, Löschen, Hinzufügen, Testlauf.
2. Seite nach Design mit Mock-Backend.

## Fertig, wenn

- [ ] AC-02: Tests belegen B-1297/AC-01 bis AC-04; `check_run task:check:dev` grün. AC-05 bleibt manuelle Abnahme.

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

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
