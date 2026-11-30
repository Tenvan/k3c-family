# LM8.1 · Auflösung in k3c-kit, Workbench und Studio darauf

- **Status:** in Arbeit
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** lm8/1-aufloesung-kit
- **Abhängig von:** –
- **Tickets:** B-1310
- **Kriterien:** AC-01

## Ziel

`k3c-kit` löst Modell- und Laufzeit-Wurzel nach `local-ai.md` auf (Einstellung → `LOCAL_AI_HOME` → Repo-Standard), listet Modelle nach Repo-Ordnern und findet llama.cpp unter `runtimes\llama.cpp\<tag>-<variante>\`; Workbench und Studio nutzen nur noch diese Auflösung.

## Kontext

Spec: B-1310 (Anforderungen, Beispiele, Notizen › Umsetzungsentscheidungen). Konvention: `C:\WORKSPACE\corporated-ai-rules\docs\standards\local-ai.md`.

- `rust/tools/crates/k3c-kit/src/llm/mod.rs`: `models_root`, `list`, `runtime_dir`, `runtime` lesen heute nur `models/ordner.json` und `K3C_LLAMA_DIR`.
- Aufrufer: `k3c-studio/src/localmodels/*.rs`, `k3c-studio/src/app/mod.rs`, `k3c-workbench/src/playtest/{vision,capability,transcribe}.rs`, `k3c-workbench/src/app/playtest.rs`.
- Fallstrick: Tests dürfen die echte `LOCAL_AI_HOME` nicht sehen, darum geht die Umgebung als Wert (`llm::Env`) in jede Funktion.

## Erlaubte Dateien

- `rust/tools/crates/k3c-kit/src/llm/**`
- `rust/tools/crates/k3c-workbench/src/playtest/**`
- `rust/tools/crates/k3c-workbench/src/app/playtest.rs`
- `rust/tools/crates/k3c-studio/src/localmodels/**`
- `rust/tools/crates/k3c-studio/src/app/mod.rs`
- `rust/tools/crates/k3c-studio/src/revise/**`
- `.gitignore`

## Nicht-Ziele

Downloads, Ordnerwechsel und Oberfläche des Studios (LM8.2).

## Schritte

1. Tests in `k3c-kit` für die drei Stufen, Repo-Ordner mit gleichnamigem mmproj und die Laufzeit-Wahl schreiben (rot).
2. `llm::Env`, Auflösung, Liste und Laufzeit-Wahl umsetzen, Meldung alter Ablage als Funktion.
3. Workbench und Studio auf die neue Schnittstelle umstellen, Whisper `whisper\ggml-large-v3.bin` bevorzugen.
4. `task tools-rust:test` gezielt, dann `check:diff`.

## Fertig, wenn

- [ ] AC-01: Tests der Auflösung über alle drei Stufen grün (B-1310/AC-01).
- [ ] AC-01: Tests für Repo-Ordner mit mmproj grün (B-1310/AC-02).
- [ ] AC-01: Test der Laufzeit aus `runtimes\llama.cpp\<tag>-<variante>` grün, Workbench nutzt dieselbe Auflösung (B-1310/AC-03).

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`cargo test -p k3c-kit llm`).

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
