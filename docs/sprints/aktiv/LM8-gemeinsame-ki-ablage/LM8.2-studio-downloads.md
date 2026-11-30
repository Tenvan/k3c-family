# LM8.2 · Studio-Downloads in die gemeinsame Ablage, Herkunft und alte Ablage

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** lm8/2-studio-downloads
- **Abhängig von:** LM8.1
- **Tickets:** B-1310
- **Kriterien:** AC-01

## Ziel

Die Downloads des Studios schreiben in die gemeinsame Ablage (Laufzeit versioniert unter `runtimes\llama.cpp\<tag>-<variante>\`, Modelle unter `<Art>\<HF-Repo>\`), die Seite zeigt beide Pfade mit Herkunft und meldet die alte Ablage.

## Kontext

Spec: B-1310. Baut auf LM8.1 auf (`llm::Env`, Auflösung in `k3c-kit`).

- `k3c-studio/src/localmodels/downloads.rs`: Ziel heute `models_root/<folder>/<file>`, ZIP unter `models_root`, Laufzeit nach `runtime_dir`.
- `runtime.rs`: `LLAMA_TAG`, Varianten, `install` entpackt nach `<dir>.neu` und ersetzt.
- `folder.rs`: Ordnerwechsel verschiebt alles; aus `%LOCAL_AI_HOME%\models` darf nichts verschoben werden.
- Katalog `local-models.json`: mmproj-Dateien heißen heute umbenannt, künftig wie in der URL.
- Oberfläche: `tools/k3c-studio/frontend/src/settings/{ModelsPage,ModelFolder}.tsx`, Typen `api/typesModels.ts`, Mock `api/mockModels.ts`.

## Erlaubte Dateien

- `rust/tools/crates/k3c-studio/src/localmodels/**`
- `rust/tools/crates/k3c-studio/local-models.json`
- `tools/k3c-studio/frontend/src/settings/**`
- `tools/k3c-studio/frontend/src/api/typesModels.ts`
- `tools/k3c-studio/frontend/src/api/mockModels.ts`

## Nicht-Ziele

Automatischer Umzug der alten Ablage; Oberfläche für den Laufzeit-Ordner.

## Schritte

1. Tests für Download-Ziele (Modell im Repo-Ordner, Laufzeit versioniert) und die Meldung alter Ablage schreiben (rot).
2. `downloads.rs`, `runtime.rs`, `folder.rs` und `mod.rs` umstellen, Katalog-Namen anpassen.
3. Status um Herkunft und Hinweise erweitern, Seite und Mock nachziehen.
4. Gezielte Tests, dann `check:diff`.

## Fertig, wenn

- [ ] AC-01: Test: Studio-Download landet in der neuen Ablage, `vision/llama` entsteht nicht (B-1310/AC-04).
- [ ] AC-01: Test: alte Ablage wird gemeldet, nichts gelöscht (B-1310/AC-05).

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`cargo test -p k3c-studio localmodels`).

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
