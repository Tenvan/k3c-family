# B-1311 · Workbench-Tests scheitern an einem cmd-AutoRun des Rechners

- **Domäne:** DEV
- **Typ:** Problem
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** WN3
- **Projekt:** WZN
- **Erstellt:** 2026-11-30
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Klasse A, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

`task check:diff` und `cargo test -p k3c-workbench` scheitern auf Ralfs Rechner in `taskrun::tests::erfolg_und_fehler` und `app::tasks::tests::fuenf_commands`: `HKLM\Software\Microsoft\Command Processor\AutoRun` ruft `%USERPROFILE%\startup.cmd` auf, dessen Ausgabe („rem echo startup.cmd executed.“) landet in der erwarteten stdout der cmd-Läufe (gefunden in LM8.1, 2026-11-30).

## Ziel

Die Workbench-Tests und Task-Läufe sind unabhängig von einem cmd-AutoRun des Rechners.

## Beteiligte und Zielgruppen

🧑 und Claude bei `check:diff`.

## Anforderungen

- cmd-Aufrufe der Workbench (`taskrun`, `app::tasks`) starten mit `cmd /d` (AutoRun aus) oder ohne cmd.
- Tests prüfen das Verhalten unabhängig vom AutoRun.

## Nicht-Ziele

AutoRun auf dem Rechner ändern (Sache von 🧑).

## Regeln und Einschränkungen

Shell-Code: Reviewer vor dem Commit.

- **Bereich:** `rust/tools/crates/k3c-workbench/src/taskrun/**`, `rust/tools/crates/k3c-workbench/src/app/tasks*.rs`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

AutoRun gibt eine Zeile aus → Test sieht nur „hallo“.

## Ausnahme- und Fehlerfälle

nicht relevant: reine Testrobustheit.

## Akzeptanzkriterien

- **AC-01** `cargo test -p k3c-workbench taskrun` und `fuenf_commands` grün mit gesetztem AutoRun, der etwas ausgibt.

## Offene Fragen

keine

## Notizen

Fundstelle: LM8.1-Ergebnis.
