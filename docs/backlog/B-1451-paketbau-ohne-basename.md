# B-1451 · Der Paketbau scheitert aus der Workbench, weil basename fehlt

- **Domäne:** DEV
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW12
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Klasse A, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

`check_run task:build` endet mit Exit 201: `"basename": executable file not found in $PATH`. Der Paketschritt in `rust/Taskfile.yml` (`rust:game:dist`) ruft `basename`, das nur in der Git-Bash im Pfad liegt. Aus der Git-Bash läuft derselbe Bau durch.

## Ziel

`task build` läuft aus Workbench, PowerShell und Git-Bash gleich.

## Beteiligte und Zielgruppen

Ralf und Claude beim Bauen.

## Anforderungen

- Den Ordnernamen ohne externes Programm bestimmen, mit `/` und `\` als Trenner.

## Nicht-Ziele

Umbau des Paketschritts.

## Regeln und Einschränkungen

–

- **Bereich:** `rust/Taskfile.yml`
- **Abhängig von:** –
- **Braucht 🧑:** nein
- **Größe:** S
- **Sperre:** –

## Beispiele

Aus `public/grafik/gemalt` wird `gemalt`, der Ordner bleibt stehen.

## Ausnahme- und Fehlerfälle

Ein leerer Name darf nie zum Löschen führen.

## Akzeptanzkriterien

- **AC-01** `check_run task:build` endet mit Exit 0, `public/grafik/gemalt` bleibt im Paket.

## Offene Fragen

keine

## Notizen

Gefunden 2026-12-26 beim Abschluss von NW17.
