# B-1315 · tools_wie_go ist rot: der Schnappschuss nennt noch älter_als statt older_than

- **Domäne:** DEV
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** WN1
- **Projekt:** WZN
- **Erstellt:** 2026-12-05
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Klasse A, Claude, 2026-12-05
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Commit 81f66862c (#930) hat den Schlüssel von `plan_digest` auf `older_than` geändert; `tests/data/go-tools.json` nennt noch `älter_als`. `tools_wie_go` in `rust/tools/crates/k3c-workbench/tests/tool_liste.rs` ist damit auf `main` rot.

## Ziel

Der Test ist wieder grün.

## Beteiligte und Zielgruppen

Alle Sessions mit Änderungen in `rust/tools`.

## Anforderungen

Der Schnappschuss nennt `older_than`.

## Nicht-Ziele

Änderungen am Tool.

## Regeln und Einschränkungen

- **Bereich:** `rust/tools/crates/k3c-workbench/tests/data/go-tools.json`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

nicht relevant, reine Testdaten.

## Ausnahme- und Fehlerfälle

nicht relevant, reine Testdaten.

## Akzeptanzkriterien

- **AC-01** `cargo test -p k3c-workbench --test tool_liste` ist grün.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
