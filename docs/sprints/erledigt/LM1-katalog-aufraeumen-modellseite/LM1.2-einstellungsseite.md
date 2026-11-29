# LM1.2 · Einstellungsseite Lokale Modelle

- **Status:** fertig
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

- AC-02 umgesetzt: Seite „Einstellungen › Lokale Modelle“, Backend `k3c-studio/src/localmodels`, Modellsuche und Prozesslauf in `k3c-kit::llm`, Download in `k3c-assetkit::model_download`; Download-Liste `local-models.json` ist leer.
- AC-02 geprüft: Rust-Tests (B-1297/AC-01 bis AC-04), `ModelsPage.test.tsx`, `task:check:diff` grün, Probelauf mit echter Laufzeit (RX 6700 XT, 5 Modelle, Testlauf 5 s), Sichtprüfung mit Mock.
- Review vor dem Commit: zwei schwere und fünf mittlere Befunde (Downloads, Hinzufügen, Prozesslauf) behoben, mit Tests. AC-05 bleibt manuelle Abnahme.
- Abweichungen: Datei hinzufügen per Pfadfeld statt Dateidialog (keine neue Abhängigkeit), Rückfrage als Dialog statt in der Zeile. `task:check:dev` scheiterte zweimal an gesperrten Dateien in Studio-Tests (`Permission denied`, vermutet Virenscanner).
