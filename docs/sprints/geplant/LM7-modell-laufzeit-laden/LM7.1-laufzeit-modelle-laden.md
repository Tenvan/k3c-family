# LM7.1 · Laufzeit-Download und Modell-Liste

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** lm7/1-laufzeit-modelle-laden
- **Abhängig von:** –
- **Tickets:** B-1308
- **Kriterien:** B-1308/AC-01 bis AC-05

## Ziel

llama.cpp und die Gemma-Modelle lassen sich im Studio per Klick laden (B-1308/AC-01 bis AC-05).

## Kontext

Vorbild orgaCapture: `crates/oc-models/src/runtime.rs` (Release b12776, SHA-256), `catalog.json` (Gemma 3), `app/src-tauri/src/downloads.rs` (Download, Entpacken, Laufzeit eintragen).

## Erlaubte Dateien

`rust/tools/crates/k3c-studio/src/localmodels/{mod,downloads,runtime,runtime_tests}.rs`, `rust/tools/crates/k3c-studio/local-models.json`, `rust/tools/crates/k3c-assetkit/src/model_download{,_tests}.rs`, `tools/k3c-studio/frontend/src/settings/{ModelsPage,ModelTables,useModels}.tsx/ts`, `ModelsPage.test.tsx`, `tools/k3c-studio/frontend/src/api/{typesModels,mockModels}.ts`, `tools/k3c-studio/frontend/src/assets/redraw/RedrawPanel.tsx`

## Nicht-Ziele

B-1308 › Nicht-Ziele.

## Schritte

1. Hosts github.com, githubusercontent.com im Modell-Download.
2. `runtime.rs`: Varianten, Entpacken mit `tar.exe`, Ordner ersetzen.
3. `downloads.rs`: Laufzeit-Ids, Installieren nach dem Laden, Status `runtimes`.
4. `local-models.json` mit Gemma 3.
5. Karte „Laufzeit“ mit Varianten.

## Fertig, wenn

AC-01 bis AC-05 belegt, `check:diff` grün.

## Prüfen

`task tools-rust:test -- -p k3c-studio -p k3c-assetkit`, `task k3c-studio:vitest`, `task check:diff`.

## Ergebnis

2026-11-30: umgesetzt. AC-01/AC-02: `runtime_tests.rs` (Laden, Entpacken aus Unterordner, ZIP weg; Archiv ohne Programm lässt alte Laufzeit stehen; `K3C_LLAMA_DIR` lehnt ab). AC-03: `liste_hat_gemma_mit_passender_mmproj`. AC-04: `erlaubt_github_releases`. AC-05: Vitest `B-1308/AC-05`. Windows-`tar.exe` mit echtem ZIP von Hand geprüft. Review (Sonnet): nach Entpack-Fehler wird das ZIP verworfen, zweite Variante gesperrt, Meldung „nicht installiert“ für Modelle bleibt; offen gelassen: Abbrechen während des Entpackens (wenige Sekunden) installiert trotzdem. `check:diff` grün (266 s). AC-06 (echter Download) offen für 🧑.
