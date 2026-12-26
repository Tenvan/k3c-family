# B-1443 · Der Paketbau räumt Daten weg, die es im Repo nicht mehr gibt

- **Domäne:** INF
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW5
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-26 Klasse A, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

`task build` kopiert `data/` mit `tools/sync` ins Paket, löscht dort aber nichts. In `dist/k3c-game/data` liegen darum noch `bottle.json` und `worlds/rom.json`, die es im Repo nicht mehr gibt. Eine entfernte Welt bleibt so im Paket sichtbar.

## Ziel

Das Paket enthält genau die Daten des Repos.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler, die das Paket starten.

## Anforderungen

- `game:dist` räumt unter `data/` des Pakets jede Datei, die es im Repo nicht gibt, und nennt sie.
- Die Paketprüfung meldet fremde Dateien unter `data/`.

## Nicht-Ziele

Spielstände, Berichte und Aufzeichnungen im Paketordner anfassen.

## Regeln und Einschränkungen

Gelöscht wird nur unter `<Paket>/data`.

- **Bereich:** `rust/Taskfile.yml`, `tools/rustpaket/**`, `tools/sync/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** taskfile

## Beispiele

`rom.json` liegt aus einem alten Bau im Paket. Nach `task build` ist sie weg, die Ausgabe nennt sie.

## Ausnahme- und Fehlerfälle

Fehlt `data/` im Paket, legt der Bau es an wie bisher.

## Akzeptanzkriterien

- **AC-01** Test: Eine fremde Datei unter `data/` des Pakets wird entfernt und genannt, Spielstände daneben bleiben.
- **AC-02** Test: Die Paketprüfung meldet eine fremde Datei unter `data/`.

## Offene Fragen

keine

## Notizen

Gefunden beim Bildvergleich zu NW14 (2026-12-26).
