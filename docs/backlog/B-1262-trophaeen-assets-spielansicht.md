# B-1262 · Trophäen-Assets an die Spielansicht binden

- **Domäne:** CLI
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** WN2
- **Projekt:** WZN
- **Erstellt:** 2026-11-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-05
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

`data/paper.json` ordnet `trophaeen` Papierschnitt-Assets zu (`public/grafik/objekte/trophaee-*`), aber `k3c-data/src/paper.rs` liest das Feld nicht; Seekarte (`hud/drawsea*.rs`) und Spielstand-Vorschau (`menu/saves_preview.rs`) zeichnen Formen.

## Ziel

Seekarte und Vorschau zeigen die Trophäen-Assets.

## Beteiligte und Zielgruppen

Spieler (2 Spieler); Ralf prüft am PC (B-1263).

## Anforderungen

Zuordnung aus `data/paper.json` › `trophaeen`; fehlt ein Asset, bleibt die gezeichnete Form.

## Nicht-Ziele

Neue Assets, Spielstand-Format.

## Regeln und Einschränkungen

Frame-Budget 60 Hz; Sim unberührt.

- **Bereich:** `rust/crates/k3c-data/src/**`, `rust/crates/k3c-game/src/**`, `data/paper.json`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Abgeschlossene Insel → ihr Andenken erscheint als Papierschnitt-Asset.

## Ausnahme- und Fehlerfälle

Asset nicht geladen → gezeichnete Form wie heute.

## Akzeptanzkriterien

- **AC-01** Test: Die Zuordnung wird gelesen und löst je Trophäe auf das Asset auf, mit Rückfall ohne Asset.
- **AC-02** Seekarte und Spielstand-Vorschau nutzen das Asset (Test über die Zeichenliste); Sichtprüfung 🧑.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
